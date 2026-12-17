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

// Publishes Weeks 1 and 2 to the production manifest. Only manifest/latest.json is overwritten.
const signal=()=>AbortSignal.timeout(30000);
async function put(key,body,overwrite){
 assert(/^(curriculum\/a1\/week02\/v2\/a1-day-\d{3}\.json|manifest\/(latest|backup-latest-[a-z0-9]+)\.json)$/.test(key),key);
 assert(!overwrite||key==='manifest/latest.json',key);
 const digest=sha(body),uri='/'+config.R2_BUCKET+'/'+key;
 const date=new Date().toISOString().replace(/[-:]|\.\d+/g,''),day=date.slice(0,8),scope=day+'/auto/s3/aws4_request';
 const headers={'cache-control':key==='manifest/latest.json'?'no-cache':'public, max-age=31536000, immutable','content-type':'application/json',host,...(overwrite?{}:{'if-none-match':'*'}),'x-amz-content-sha256':digest,'x-amz-date':date};
 const names=Object.keys(headers).join(';');
 const canonical=['PUT',uri,'',Object.entries(headers).map(([k,v])=>k+':'+v+'\n').join(''),names,digest].join('\n');
 const secret=[day,'auto','s3','aws4_request'].reduce(hmac,'AWS4'+config.R2_SECRET_ACCESS_KEY);
 const signature=hmac(secret,['AWS4-HMAC-SHA256',date,scope,sha(canonical)].join('\n')).toString('hex');
 headers.authorization='AWS4-HMAC-SHA256 Credential='+config.R2_ACCESS_KEY_ID+'/'+scope+', SignedHeaders='+names+', Signature='+signature;
 const response=await fetch('https://'+host+uri,{method:'PUT',headers,body,signal:signal()});
 if(!response.ok&&response.status!==412)throw Error(key+' R2 PUT '+response.status);
 assert.equal(sha(await get(key+'?v='+digest.slice(0,12))),digest,'Public copy differs: '+key);
}
async function get(key){const r=await fetch(base+'/'+key,{signal:signal()});assert(r.ok,key+' '+r.status);return Buffer.from(await r.arrayBuffer());}
async function main(){
 const source=JSON.parse(await get('test/manifest/a1-week02-v2.json'));
 const old=await get('manifest/latest.json');
 const oldName=JSON.parse(old).manifestVersion;
 fs.writeFileSync(path.join(root,'latest-before-week02.json'),old);
 const copies=[];
 const lessons=[];
 for(const entry of source.lessons){
  const bytes=await get(entry.path),lesson=LessonSchema.parse(JSON.parse(bytes));
  assert(lesson.id===entry.id&&lesson.day===entry.day&&lesson.week===entry.week&&entry.status==='published',entry.id);
  if(entry.week===2){const target=entry.path.replace(/^test\//,'');copies.push([target,bytes]);lessons.push({...entry,path:target});}
  else lessons.push(entry);
 }
 assert.deepEqual(lessons.map(l=>l.day),Array.from({length:14},(_,i)=>i+1));
 const manifest={...source,manifestVersion:'a1-weeks01-02-'+sha(JSON.stringify(lessons)).slice(0,12),generatedAt:new Date().toISOString(),lessons};
 CurriculumManifestSchema.parse(manifest);
 await put('manifest/backup-latest-'+oldName.replace(/[^a-z0-9]/g,'')+'.json',old);
 for(const [key,bytes] of copies)await put(key,bytes);
 await put('manifest/latest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'),true);
 const live=JSON.parse(await get('manifest/latest.json'));
 assert.equal(live.manifestVersion,manifest.manifestVersion);
 console.log('Published',live.manifestVersion,live.lessons.length,'lessons; previous',oldName);
}
main().catch(e=>{console.error(e.message);process.exit(1);});
