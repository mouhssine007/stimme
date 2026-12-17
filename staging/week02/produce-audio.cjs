const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {parseEnv}=require('node:util');
const root=__dirname;
const config=parseEnv(fs.readFileSync(path.join(root,'../week01/.env.tts'),'utf8'));
const publicEnv=parseEnv(fs.readFileSync(path.join(root,'../../.env'),'utf8'));
const base=publicEnv.EXPO_PUBLIC_CONTENT_BASE_URL.replace(/\/+$/,'');
const output=path.join(root,'release');
const edition=process.env.STIMME_WEEK02_EDITION||'v1';
const cache=path.join(root,'.cache');
const receiptPath=path.join(root,'audio-report.json');
const hash=input=>crypto.createHash('sha256').update(input).digest('hex');
const normalize=text=>text.normalize('NFC').replace(/\s+/g,' ').trim();
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const write=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');};
const plan=read(path.join(root,'../week01/AUDIO_MANIFEST.json'));
const files=fs.readdirSync(path.join(root,'authoring')).sort();
const docs=files.map(file=>read(path.join(root,'authoring',file)));
const existing=new Map(plan.entries.filter(e=>e.status==='existing').map(e=>[key(e.lines,e.speed),e.r2Path]));
const jobs=new Map();
const segments=new Map();
const measurements={};
const spent={};
function audioPaths(value, keys=new Set()){
 if(value&&typeof value==='object')for(const [field,entry] of Object.entries(value)){
  if(field==='audio'&&typeof entry==='string')keys.add(entry);
  else audioPaths(entry,keys);
 }
 return keys;
}
function key(lines,speed){return JSON.stringify([speed,lines.map(({voice,text})=>[voice,normalize(text)])]);}
function add(target,lines,speed='slow'){
 const signature=key(lines,speed);
 if(!jobs.has(signature)){
  const digest=hash(signature).slice(0,24);
  jobs.set(signature,{lines,speed,file:'audio/a1/week02/v1/'+digest+'.mp3',existing:existing.get(signature)});
 }
 const job=jobs.get(signature);
 job.targets??=[];
 job.targets.push(target);
}
const narrator=text=>[{text,voice:'narrator'}];
function roles(lines){
 const voices=new Map();
 return lines.map(line=>{
  if(line.speaker==='Narrator')return {text:line.de,voice:'narrator'};
  if(!voices.has(line.speaker))voices.set(line.speaker,voices.size===0?'A':'B');
  return {text:line.de,voice:voices.get(line.speaker)};
 });
}
for(const doc of docs){
 const l=doc.learning;
 l.words?.forEach(w=>add(w,narrator([w.article,w.de].filter(Boolean).join(' '))));
 l.sounds?.forEach(s=>{
  s.words.forEach(w=>add(w,narrator(w.de)));
  add(s,narrator(s.words.map(w=>w.de).join('. ')));
 });
 l.blocks?.forEach(b=>b.examples?.forEach(e=>add(e,narrator(e.de))));
 l.reviews?.forEach(r=>add(r,narrator(r.de)));
 l.tracks?.forEach(t=>{add(t,roles(t.sourceLines),'natural');delete t.sourceLines;});
 l.passages?.forEach(p=>add(p,narrator(p.paragraphs.map(x=>x.de).join(' ')),'natural'));
 if(l.speaking?.lines){
  const lines=roles(l.speaking.lines);
  add(l.speaking,lines,'natural');
  l.speaking.lines.forEach((line,i)=>add(line,[lines[i]]));
 }
 for(const q of [...(l.practice??[]),...l.mastery.questions]){
  if(q.tts){add(q,narrator(q.tts));delete q.tts;}
  if(q.sourceLines){add(q,roles(q.sourceLines),'natural');delete q.sourceLines;}
 }
}
const publicAudio=async file=>{
 try{const r=await fetch(base+'/'+file,{method:'HEAD',signal:AbortSignal.timeout(15000)});return r.ok && r.headers.get('content-type')?.includes('audio');}catch{return false;}
};
function duration(file){const n=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file],{encoding:'utf8'}));assert(n>0.25,file);return n;}
const reserve=Number(process.env.STIMME_MAX_CONCURRENCY||4);
async function parallel(items,fn){
 let at=0,error;
 await Promise.all(Array.from({length:reserve},async()=>{while(!error&&at<items.length){const item=items[at++];try{await fn(item);}catch(e){error=e;}}}));
 if(error)throw error;
}
async function prepare(){
 fs.mkdirSync(cache,{recursive:true});
 await parallel([...jobs.values()].filter(x=>x.existing),async j=>{if(!await publicAudio(j.existing))j.existing=undefined;});
 const contentPaths=new Map();
 for(const j of jobs.values()){
  if(j.existing)continue;
  const pilot=j.lines.length===1&&j.speed==='natural'&&({'A:Wer ist das?':'day009-anna','B:Das ist mein Bruder.':'day009-lukas'})[j.lines[0].voice+':'+j.lines[0].text];
  if(pilot){
   j.pilot=path.join(root,'samples',pilot+'.mp3');
   if(fs.existsSync(j.pilot))continue;
   delete j.pilot;
  }
  j.segmentKeys=j.lines.map(line=>{
   const text=normalize(line.text);
   const voice=config['VOICE_'+line.voice.toUpperCase()];
   assert(voice);
   const body={text,model_id:config.TTS_MODEL,language_code:'de',voice_settings:{speed:j.speed==='slow'?0.85:1}};
   const digest=hash(JSON.stringify(['elevenlabs',voice,body]));
   segments.set(digest,{voice,body});
   return digest;
  });
 }
 const pending=[...segments].filter(([digest])=>!fs.existsSync(path.join(cache,digest+'.pcm')));
 const estimate=pending.reduce((total,[,segment])=>total+Array.from(segment.body.text).length,0);
 const past=fs.readdirSync(cache).filter(n=>n.endsWith('.charge.json')).reduce((sum,n)=>sum+read(path.join(cache,n)).cost,0);
 const budget=30000;
 assert(estimate+past+13<=budget,'Credit cap would be exceeded');
 console.log(JSON.stringify({jobs:jobs.size,reused:[...jobs.values()].filter(j=>j.existing).length,segments:segments.size,pending:pending.length,conservativeCredits:estimate,past,budget}));
 if(process.argv.includes('--plan'))return;
 await parallel(pending,async([digest,{voice,body}])=>{
  const file=path.join(cache,digest+'.pcm');
  const prior=path.join(root,'../week01/.work',digest+'.pcm');
  if(fs.existsSync(prior)&&fs.statSync(prior).size>2400){fs.copyFileSync(prior,file);return;}
  let response;
  for(let retry=0;retry<4;retry++){
   response=await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(voice)+'?output_format=pcm_24000',{
    method:'POST',headers:{'Content-Type':'application/json','xi-api-key':config.ELEVENLABS_API_KEY},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)
   });
   if(response.status!==429)break;
   await new Promise(resolve=>setTimeout(resolve,(retry+1)*3500));
  }
  if(!response.ok)throw Error('ElevenLabs '+response.status+' '+(await response.json()).detail?.status);
  const reported=response.headers.get('character-cost');
  const cost=reported===null?Array.from(body.text).length:Number(reported);
  assert(Number.isFinite(cost)&&cost>=0);
  write(path.join(cache,digest+'.charge.json'),{cost,verified:reported!==null});
  const bytes=Buffer.from(await response.arrayBuffer());
  assert(bytes.length>2400&&bytes.length%2===0,'Invalid PCM for '+body.text);
  let peak=0;
  for(let i=0;i<bytes.length;i+=2)peak=Math.max(peak,Math.abs(bytes.readInt16LE(i)));
  assert(peak>1000,'Silent PCM for '+body.text);
  fs.writeFileSync(file,bytes);
  spent[digest]=cost;
  if(Object.keys(spent).length%25===0)console.log('Generated '+Object.keys(spent).length+' unique segments');
 });
 for(const j of jobs.values()){
  let file=j.existing;
  if(file){
   const local=path.join(cache,hash(file)+'.mp3');
   if(!fs.existsSync(local)){
    const response=await fetch(base+'/'+file,{signal:AbortSignal.timeout(20000)});
    assert(response.ok,file);
    fs.writeFileSync(local,Buffer.from(await response.arrayBuffer()));
   }
   measurements[file]=duration(local);
  }else{
   file=j.file;
   const local=path.join(output,file);
   if(!fs.existsSync(local)){
    fs.mkdirSync(path.dirname(local),{recursive:true});
    if(j.pilot) fs.copyFileSync(j.pilot,local);
    else {
     const parts=j.segmentKeys.map(k=>fs.readFileSync(path.join(cache,k+'.pcm')));
     const silence=Buffer.alloc(j.speed==='slow'?9600:12000);
     const input=Buffer.concat(parts.flatMap((p,i)=>i?[silence,p]:[p]));
     execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','80k','-f','mp3',local+'.tmp'],{input,stdio:['pipe','pipe','pipe']});
     fs.renameSync(local+'.tmp',local);
    }
   }
   const digest=hash(fs.readFileSync(local));
   if(contentPaths.has(digest))file=contentPaths.get(digest);
   else contentPaths.set(digest,file);
   measurements[file]??=duration(local);
  }
  for(const target of j.targets)target.audio=file;
 }
 const week='test/curriculum/a1/week02/'+edition;
 for(const doc of docs){
  doc.audioDurations=Object.fromEntries([...audioPaths(doc)].sort().map(file=>[file,measurements[file]]));
  write(path.join(output,week,doc.id+'.json'),doc);
 }
 const charge=fs.readdirSync(cache).filter(n=>n.endsWith('.charge.json')).map(n=>read(path.join(cache,n)));
 write(receiptPath,{newFiles:contentPaths.size,reusedFiles:[...new Set([...jobs.values()].map(j=>j.existing).filter(Boolean))],verifiedCredits:13+charge.filter(c=>c.verified).reduce((total,c)=>total+c.cost,0),estimatedExtraCredits:charge.filter(c=>!c.verified).reduce((total,c)=>total+c.cost,0),measurements});
}
prepare().catch(e=>{console.error(e.message);process.exitCode=1});

