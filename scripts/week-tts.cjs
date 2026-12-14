// Node 24 local operator tool. Never imported by Expo. Default mode is strictly offline.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {setTimeout:wait}=require('node:timers/promises');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../staging/week01'),work=path.join(root,'.work'),out=path.join(work,'review');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const plan=read(path.join(root,'AUDIO_MANIFEST.json'));
const args=process.argv.slice(2),mode=args[0]??'plan';
const jobs=plan.entries.filter(x=>x.status==='pending');
const samples=[
 ['a1-day-002-words-4','word'],
 ['a1-day-003-sounds-2-words-0','sound-example'],
 ['a1-day-002-speaking-lines-4','shadowing'],
 ['a1-day-002-speaking','role-play'],
 ['a1-day-007-tracks-0','listening'],
].map(([id,kind])=>{
 const job=jobs.find(x=>x.audioId===id);
 assert(job?.kind===kind,'Review sample selection: '+id);
 return job;
});
function summarize(items){
 const lines=items.flatMap(j=>j.lines.map(l=>({...l,speed:j.speed})));
 const unique=[...new Map(lines.map(l=>[JSON.stringify([l.voice,l.speed,l.text]),l])).values()];
 const count=entries=>entries.reduce((sum,l)=>sum+[...l.text].length,0);
 return {references:items.length,files:new Set(items.map(j=>j.r2Path)).size,
   manifestCharacters:count(items),lines:lines.length,spokenCharacters:count(lines),
   distinctRequests:unique.length,distinctCharacters:count(unique),
   wordsBySpeed:Object.fromEntries(['slow','natural'].map(speed=>[speed,unique.filter(l=>l.speed===speed).reduce((v,l)=>v+l.text.trim().split(/\s+/).length,0)]))};
}
const config={};
const required=k=>{assert(config[k], 'Missing '+k);return config[k]};
const save=(file,data)=>{
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file+'.tmp',Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n');
 fs.renameSync(file+'.tmp',file);
};
const docs={};
for(let day=1;day<=7;day++){
 const rel='day00'+day+'/lesson.json';
 const d=read(path.join(root,'candidate',rel));
 assert.equal(sha(JSON.stringify(d)),plan.sources[d.id],'Text has changed. Revalidate and rebuild audio plan.');
 docs[d.id]={rel,d};
}
for(const j of jobs){
 assert(/^audio\/a1\/day00[1-7]\/[0-9a-f]+\/[a-z0-9.-]+\.mp3$/.test(j.r2Path));
 assert(/^learning\.[a-zA-Z0-9.]+\.audio$/.test(j.field));
 assert(j.lines.every(l=>l.text&&plan.voices[l.voice]));
}
const probe=file=>{
 const n=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file],{encoding:'utf8'}));
 assert(n>0&&Number.isFinite(n));return n;
};
async function request(url,options){
 for(let attempt=0;attempt<5;attempt++){
 const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(90000)});
 if(r.ok)return r;
 if(![429,500,502,503,504].includes(r.status)||attempt===4)throw Error('Service returned HTTP '+r.status);
 const delay=r.headers.get('retry-after');
 const retry=Number(delay)*1000||Date.parse(delay)-Date.now()||0;
 // A long Retry-After means quota is exhausted: stop instead of sleeping silently.
 if(retry>120000)throw Error('Service asked to wait '+Math.round(retry/1000)+'s (HTTP '+r.status+'). Quota likely exhausted; stopping.');
 console.error('HTTP '+r.status+', retry '+(attempt+1)+'/4');
 await wait(Math.min(Math.max(retry,2000*2**attempt),60000)+Math.random()*800);
 }
}
// ElevenLabs path: same cache, markers, logging and pacing as Gemini; returns 24 kHz mono s16le PCM.
async function pcmEleven(line,speed){
 const model=required('TTS_MODEL'),voice=required('VOICE_'+line.voice.toUpperCase());
 const body={text:line.text,model_id:model,language_code:'de',voice_settings:{speed:speed==='slow'?0.85:1}};
 const key=sha(JSON.stringify(['elevenlabs',voice,body])),file=path.join(work,key+'.pcm');
 if(fs.existsSync(file))return fs.readFileSync(file);
 const flag=file+'.request';
 if(fs.existsSync(flag))throw Error('Uncertain previous request. Check ElevenLabs history before removing '+flag);
 fs.writeFileSync(flag,key,{flag:'wx'});
 let response;
 try{response=await request('https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(voice)+'?output_format=pcm_24000',{method:'POST',headers:{'Content-Type':'application/json','xi-api-key':required('ELEVENLABS_API_KEY')},body:JSON.stringify(body)});}
 catch(e){if(/^Service /.test(e.message))fs.unlinkSync(flag);throw e;}
 const bytes=Buffer.from(await response.arrayBuffer());
 const chars=Number(response.headers.get('character-cost'));
 fs.appendFileSync(path.join(work,'usage.jsonl'),JSON.stringify({key,provider:'elevenlabs',model,at:new Date().toISOString(),characters:Number.isFinite(chars)?chars:null,requestId:response.headers.get('request-id')})+'\n');
 assert(bytes.length>2400&&bytes.length%2===0,'No usable PCM returned');
 save(file,bytes);fs.unlinkSync(flag);
 await wait(Math.max(500,Number(config.INTERVAL_MS)||5000));
 return bytes;
}
async function pcm(line,speed){
 if(config.TTS_PROVIDER==='elevenlabs')return pcmEleven(line,speed);
 const model=required('TTS_MODEL'),voice=required('VOICE_'+line.voice.toUpperCase());
 const style='Standard German (de-DE), '+(speed==='slow'?'slow and clearly articulated':'natural conversational pace for beginners');
 const payload={model,input:[{type:'user_input',content:[{type:'text',text:line.text,annotations:[{type:'speech_metadata',style}]}]}],response_format:{type:'audio',mime_type:'audio/l16',sample_rate:24000},generation_config:{speech_config:[{voice}]}};
 const key=sha(JSON.stringify(payload)),file=path.join(work,key+'.pcm');
 if(fs.existsSync(file))return fs.readFileSync(file);
 const flag=file+'.request';
 if(fs.existsSync(flag))throw Error('Uncertain previous request. Check provider history before removing '+flag);
 fs.writeFileSync(flag,key,{flag:'wx'});
 let response;
 try{response=await request('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':required('GEMINI_API_KEY')},body:JSON.stringify(payload)});}
 catch(e){
   // An HTTP error status is a definite refusal (not billed): clear the marker. Timeouts stay uncertain.
   if(/^Service /.test(e.message))fs.unlinkSync(flag);
   throw e;
 }
 const result=await response.json(),usage=result.usage??{};
 const input=usage.total_input_tokens??usage.input_tokens,output=usage.total_output_tokens??usage.output_tokens;
 const cost=input!=null&&output!=null&&config.USD_INPUT_PER_M&&config.USD_OUTPUT_PER_M?(input*Number(config.USD_INPUT_PER_M)+output*Number(config.USD_OUTPUT_PER_M))/1e6:null;
 fs.appendFileSync(path.join(work,'usage.jsonl'),JSON.stringify({key,model,at:new Date().toISOString(),usage,estimatedUSD:cost})+'\n');
 const audio=result.steps?.flatMap(x=>x.content??[]).find(v=>v.type==='audio'&&v.data)??result.output_audio;
 assert(audio?.data&&/^audio\/l16/i.test(audio.mime_type),'No compatible PCM returned');
 const bytes=Buffer.from(audio.data,'base64');assert(bytes.length&&bytes.length%2===0);
 save(file,bytes);fs.unlinkSync(flag);
 await wait(Math.max(1000,Number(config.INTERVAL_MS)||5000));
 return bytes;
}
async function render(job,sample=false){
 const sig=sha(JSON.stringify([job,required('TTS_MODEL'),job.lines.map(x=>required('VOICE_'+x.voice.toUpperCase()))]));
 const file=sample?path.join(work,'samples',job.audioId+'.mp3'):path.join(out,job.r2Path),record=file+'.json';
 if(fs.existsSync(record)&&read(record).sig===sig&&fs.existsSync(file)&&sha(fs.readFileSync(file))===read(record).sha256)return;
 const parts=[];
 for(const line of job.lines){
 if(parts.length)parts.push(Buffer.alloc(14400));
 parts.push(await pcm(line,job.speed));
 }
 fs.mkdirSync(path.dirname(file),{recursive:true});
 execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','80k',file+'.tmp.mp3'],{input:Buffer.concat(parts)});
 const durationSeconds=probe(file+'.tmp.mp3');
 fs.renameSync(file+'.tmp.mp3',file);
 save(record,{sig,sha256:sha(fs.readFileSync(file)),durationSeconds,status:'needs-listening-review'});
}
function prepare(){
 const records=[];
 for(const job of jobs){
 const file=path.join(out,job.r2Path),receipt=read(file+'.json');
 assert.equal(receipt.sha256,sha(fs.readFileSync(file)));
 const durationSeconds=probe(file);
 const d=docs[job.lessonId].d;
 const keys=job.field.split('.').slice(0,-1);
 const obj=keys.reduce((v,key)=>{assert(Object.hasOwn(v,key));return v[key]},d);
 assert(!obj.audio);
 obj.audio=job.r2Path;
 if(job.kind==='exam')Object.assign(obj,{type:'listening',skill:'listening',de:job.questionOnly});
 records.push({...job,status:'needs-listening-review',durationSeconds,sha256:receipt.sha256});
 }
 for(const {rel,d} of Object.values(docs)){
 d.audioStatus='review';
 if(d.day===7)d.learning.mastery.instructions={en:'Answer 22 objective questions. Assess your writing and speaking separately.',ar:'أجب عن 22 سؤالًا موضوعيًا وقيّم الكتابة والمحادثة بشكل منفصل.'};
 save(path.join(out,rel),d);
 }
 fs.cpSync(path.join(root,'candidate/day001-547db40c2e9e'),path.join(out,'day001-547db40c2e9e'),{recursive:true});
 for(const [tool,...extra] of [['week-snapshot',out],['check-week','--root='+out],['validate-content',out]])
 execFileSync(process.execPath,[path.join(__dirname,tool+'.cjs'),...extra]);
 save(path.join(work,'review.json'),records);
 return records;
}
const hmac=(k,m)=>crypto.createHmac('sha256',k).update(m).digest();
async function upload(job){
 const account=required('R2_ACCOUNT_ID'),bucket=required('R2_BUCKET');
 assert(/^[a-f0-9]{32}$/.test(account)&&/^[a-z0-9-]+$/.test(bucket));
 const host=account+'.r2.cloudflarestorage.com',uri='/'+bucket+'/'+job.r2Path;
 const body=fs.readFileSync(path.join(out,job.r2Path));
 assert.equal(sha(body),job.sha256);
 const date=new Date().toISOString().replace(/[-:]|\.\d+/g,''),day=date.slice(0,8),scope=day+'/auto/s3/aws4_request';
 const headers={'content-type':'audio/mpeg',host,'if-none-match':'*','x-amz-content-sha256':job.sha256,'x-amz-date':date};
 const names=Object.keys(headers).join(';');
 const canonical=['PUT',uri,'',Object.entries(headers).map(([k,v])=>k+':'+v+'\n').join(''),names,job.sha256].join('\n');
 const key=[day,'auto','s3','aws4_request'].reduce(hmac,'AWS4'+required('R2_SECRET_ACCESS_KEY'));
 const signature=hmac(key,['AWS4-HMAC-SHA256',date,scope,sha(canonical)].join('\n')).toString('hex');
 headers.authorization='AWS4-HMAC-SHA256 Credential='+required('R2_ACCESS_KEY_ID')+'/'+scope+', SignedHeaders='+names+', Signature='+signature;
 await request('https://'+host+uri,{method:'PUT',headers,body});
}
async function main(){
 if(mode==='plan'){
   console.log(JSON.stringify({offline:true,all:summarize(plan.entries),
     existing:summarize(plan.entries.filter(x=>x.status==='existing')),
     pending:summarize(jobs),samples:summarize(samples),selection:samples.map(x=>x.audioId)},null,2));
   return;
 }
 assert(['samples','generate','prepare','upload'].includes(mode));
 if(mode!=='prepare')Object.assign(config,require('node:util').parseEnv(fs.readFileSync(path.join(root,'.env.tts'),'utf8')));
 fs.mkdirSync(work,{recursive:true});
 const lock=path.join(work,'batch.lock');fs.writeFileSync(lock,String(process.pid),{flag:'wx'});
 try{
 if(mode==='samples'){
 assert.deepEqual(args,['samples','--approve-five'],'Five-sample approval required');
 for(const name of [config.TTS_PROVIDER==='elevenlabs'?'ELEVENLABS_API_KEY':'GEMINI_API_KEY','TTS_MODEL','VOICE_A','VOICE_B','VOICE_NARRATOR'])required(name);
 assert.notEqual(config.VOICE_A,config.VOICE_B,'Choose distinct dialogue voices');
 for(const tool of ['ffmpeg','ffprobe'])execFileSync(tool,['-version']);
 for(const job of samples){
   await render(job,true);
   console.log(job.audioId,probe(path.join(work,'samples',job.audioId+'.mp3')),'s');
 }
 }else if(mode==='generate'){
 assert(args.includes('--approve-paid'),'Explicit paid approval required');
 required(config.TTS_PROVIDER==='elevenlabs'?'ELEVENLABS_API_KEY':'GEMINI_API_KEY');
 const limit=Number(required('BATCH_SIZE'));assert(Number.isSafeInteger(limit)&&limit>0);
 for(const tool of ['ffmpeg','ffprobe'])execFileSync(tool,['-version']);
 let count=0;
 for(const job of jobs){
 const file=path.join(out,job.r2Path);
 const prev=fs.existsSync(file+'.json')?read(file+'.json').sig:null;
 await render(job);
 if(read(file+'.json').sig!==prev&&++count>=limit)break;
 }
 }else if(mode==='prepare')prepare();
 else{
 assert(args.includes('--approve-upload'));
 const approved=read(path.join(work,'approved.json'));
 for(const job of prepare()){
 assert.equal(approved[job.audioId],job.sha256,'Missing listening approval '+job.audioId);
 }
 for(const job of read(path.join(work,'review.json'))){
 const receipt=path.join(work,'uploaded-'+job.sha256+'-'+sha(job.r2Path)+'.json');
 if(fs.existsSync(receipt))continue;
 await upload(job);save(receipt,{path:job.r2Path,status:'uploaded'});
 }
 }
 }finally{fs.unlinkSync(lock)}
}
main().catch(e=>{console.error(e.message,e.cause?.code??e.cause?.message??'');process.exitCode=1});
