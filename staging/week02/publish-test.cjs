const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {parseEnv}=require('node:util');
const ts=require('typescript');
const root=__dirname, release=path.join(root,'release');
const config=parseEnv(fs.readFileSync(path.join(root,'../../.env'),'utf8'));
const base=config.EXPO_PUBLIC_CONTENT_BASE_URL.replace(/\/+$/,'');
const host=config.R2_ACCOUNT_ID+'.r2.cloudflarestorage.com';
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const hmac=(key,msg)=>crypto.createHmac('sha256',key).update(msg).digest();
const source=path.join(root,'../../src');
const modules=new Map();
function load(key){
 const file=path.join(source,key+'.ts');
 if(!modules.has(file)){
  const exports={};
  modules.set(file,exports);
  const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  new Function('exports','require',result.outputText)(exports,name=>name.startsWith('@/')?load(name.slice(2)):name.startsWith('.')?load(path.join(path.dirname(key),name)):require(name));
 }
 return modules.get(file);
}
const {LessonSchema}=load('schemas/lesson');
const {CurriculumManifestSchema}=load('schemas/manifest');
const {modules:sections, moduleAvailable,lessonMinutes,grade}=load('features/curriculum/engine');
const audioReport=require('./audio-report.json');
const edition=process.env.STIMME_WEEK02_EDITION||'v1';
assert(/^v\d+$/.test(edition));
const week='test/curriculum/a1/week02/'+edition;
const manifestPath='test/manifest/a1-week02-'+edition+'.json';
const media=new Set();
const audio=new Set();
const entries=[];
function stringPaths(value,key,doc){
 if(typeof value==='string'){
  if(key==='audio'){
   assert(doc.audioDurations[value]===audioReport.measurements[value]&&doc.audioDurations[value]>0,'Missing duration '+value);
   audio.add(value);
  }else if(['illustration','optionImages','images'].includes(key))media.add(value);
  return;
 }
 if(Array.isArray(value)){value.forEach(item=>stringPaths(item,key,doc));return;}
 if(value&&typeof value==='object') for(const [field,item] of Object.entries(value))stringPaths(item,field,doc);
}
function noDiscardedFields(value,parsed,key){
 if(!value||typeof value!=='object')return;
 for(const field of Object.keys(value)){
  assert(Object.hasOwn(parsed,field),key+' unsupported field '+field);
  noDiscardedFields(value[field],parsed[field],key);
 }
}
const read=key=>fs.readFileSync(path.join(release,key));
for(let day=8;day<=14;day++){
 const id='a1-day-'+String(day).padStart(3,'0'), key=week+'/'+id+'.json', bytes=read(key), raw=JSON.parse(bytes);
 const lesson=LessonSchema.parse(raw);
 noDiscardedFields(raw,lesson,id);
 assert.equal(lesson.id,id);
 assert.equal(lesson.day,day);
 assert.equal(lesson.week,2);
 assert.equal(lessonMinutes(lesson),120);
 const set=new Set(lesson.schedule.map(x=>x.section));
 assert.equal(set.size,lesson.schedule.length);
 for(const section of sections(lesson))assert(moduleAvailable(lesson,section.section),id+' missing '+section.section);
 const l=lesson.learning;
 const questions=[...(l.practice??[]),...l.tracks?.flatMap(t=>t.questions??[])??[],...l.mastery.questions];
 for(const q of questions){
  assert(grade(q,q.accepted.map(group=>group[0])),id+' ungradable '+q.id);
  assert(!q.audio||!q.de||!q.de.includes('Antwort:'),'Answer leaks into listening prompt');
 }
 for(const group of [l.practice,l.mastery.questions,...l.tracks?.map(t=>t.questions)??[]].filter(Boolean))assert.equal(new Set(group.map(q=>q.id)).size,group.length);
 assert(day<14||l.mastery.questions.filter(q=>q.skill==='listening').length===10);
 stringPaths(raw,'',raw);
 entries.push({id,day,week:2,kind:day===14?'assessment':'lesson',contentVersion:'week02-'+edition,path:key,sha256:sha(bytes),status:'published',prerequisites:lesson.prerequisites});
}
media.add('art/a1/week02/v1/cover.webp');
const signal=()=>AbortSignal.timeout(30000);
async function verifyRemote(key,hash,type){
 const response=await fetch(base+'/'+key,{signal:signal()});
 assert(response.ok,key+' public GET '+response.status);
 assert(response.headers.get('content-type')?.includes(type),key+' unexpected content type');
 const bytes=Buffer.from(await response.arrayBuffer());
 if(hash)assert.equal(sha(bytes),hash,key);
 return bytes;
}
async function upload(key,body,type){
 assert(/^(test\/(curriculum\/a1\/week02\/v\d+\/|manifest\/a1-week02-v\d+\.json$)|audio\/a1\/week02\/v1\/|art\/a1\/week02\/v1\/)[a-z0-9/.-]*$/.test(key)&&!key.includes('..'),key);
 const digest=sha(body);
 const uri='/'+config.R2_BUCKET+'/'+key;
 const date=new Date().toISOString().replace(/[-:]|\.\d+/g,''),day=date.slice(0,8),scope=day+'/auto/s3/aws4_request';
 const headers={'content-type':type,host,'if-none-match':'*','x-amz-content-sha256':digest,'x-amz-date':date};
 const names=Object.keys(headers).join(';');
 const canonical=['PUT',uri,'',Object.entries(headers).map(([k,v])=>k+':'+v+'\n').join(''),names,digest].join('\n');
 const secret=[day,'auto','s3','aws4_request'].reduce(hmac,'AWS4'+config.R2_SECRET_ACCESS_KEY);
 const signature=hmac(secret,['AWS4-HMAC-SHA256',date,scope,sha(canonical)].join('\n')).toString('hex');
 headers.authorization='AWS4-HMAC-SHA256 Credential='+config.R2_ACCESS_KEY_ID+'/'+scope+', SignedHeaders='+names+', Signature='+signature;
 let response=await fetch('https://'+host+uri,{method:'PUT',headers,body,signal:signal()});
 if(!response.ok&&response.status!==412)throw Error(key+' R2 PUT '+response.status);
 await verifyRemote(key,digest,type);
}
async function parallel(items,fn){
 let cursor=0,error;
 await Promise.all(Array.from({length:6},async()=>{while(!error&&cursor<items.length){const item=items[cursor++];try{await fn(item);}catch(e){error=e;}}}));
 if(error)throw error;
}
async function main(){
 const production=await fetch(config.EXPO_PUBLIC_CONTENT_MANIFEST_URL,{signal:signal()});
 assert(production.ok,'Cannot read existing curriculum manifest');
 const current=CurriculumManifestSchema.parse(await production.json());
 const manifest={...current,manifestVersion:'a1-week02-test-'+edition,generatedAt:'2026-12-16T00:00:00.000Z',lessons:[...current.lessons.filter(l=>l.day<8),...entries]};
 CurriculumManifestSchema.parse(manifest);
 for(const entry of entries)for(const dependency of entry.prerequisites)assert(manifest.lessons.some(l=>l.id===dependency),dependency);
 const manifestBytes=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
 const exactHashes=new Set();
 for(const key of audio){
  if(!key.startsWith('audio/a1/week02/'))continue;
  const bytes=read(key);
  assert(bytes.length>1000,key);
  const digest=sha(bytes);
  assert(!exactHashes.has(digest),'Duplicate binary '+key);
  exactHashes.add(digest);
  const file=path.join(release,key);
  const decoded=spawnSync('ffmpeg',['-hide_banner','-i',file,'-af','silencedetect=n=-45dB:d=0.75','-f','null','-'],{encoding:'utf8'});
  assert.equal(decoded.status,0,'Could not decode '+key);
  assert(![...decoded.stderr.matchAll(/silence_duration: ([\d.]+)/g)].some(match=>Number(match[1])>=1.5),'Long silence in '+key);
 }
 console.log('Schema, grading, audio decode and seven schedules passed.');
 await parallel([...media],async key=>{
  const bytes=fs.readFileSync(path.join(root,'media',key));
  if(/^art\/a1\/week02\/v1\/day012-person-[a-d]\.webp$/.test(key))await upload(key,bytes,'image/webp');
  else await verifyRemote(key,sha(bytes),'image/webp');
 });
 console.log('Public images verified:',media.size);
 await parallel([...audio],async key=>{
  if(key.startsWith('audio/a1/week02/'))await upload(key,read(key),'audio/mpeg');
  else await verifyRemote(key,null,'audio');
 });
 console.log('Public audio verified:',audio.size);
 await parallel(entries,entry=>upload(entry.path,read(entry.path),'application/json'));
 await upload(manifestPath,manifestBytes,'application/json');
 fs.mkdirSync(path.dirname(path.join(release,manifestPath)),{recursive:true});
 fs.writeFileSync(path.join(release,manifestPath),manifestBytes);
 console.log(JSON.stringify({manifest:base+'/'+manifestPath,lessons:entries.length,images:media.size,audio:audio.size}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});

