const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {parseEnv}=require('node:util');
const config=parseEnv(fs.readFileSync(path.resolve(__dirname,'../../../week01/.env.tts'),'utf8'));
const assert=require('node:assert/strict');
const lines=require('./conversation.json').lines;
assert(config.TTS_PROVIDER==='elevenlabs' && config.TTS_MODEL==='eleven_multilingual_v2');
assert(config.VOICE_A && config.VOICE_B && config.VOICE_A!==config.VOICE_B && config.ELEVENLABS_API_KEY);
const dir=path.join(__dirname,'media/speak/cafe/cafe-001/v1');
const save=(file,bytes)=>fs.writeFileSync(file,bytes,{flag:'wx'});
// Match week-tts.cjs PCM fingerprint. Never write to the shared cache.
async function sample(index,role,expected,targetName){
 const voice=config['VOICE_'+role];
 const body={text:expected,model_id:config.TTS_MODEL,language_code:'de',voice_settings:{speed:1}};
 const key=crypto.createHash('sha256').update(JSON.stringify(['elevenlabs',voice,body])).digest('hex');
 const cache=path.resolve(__dirname,'../../../week01/.work',key+'.pcm');
 const target=path.join(dir,targetName||'line-0'+index+'.mp3'),pcm=target+'.pcm',flag=pcm+'.request';
 if(fs.existsSync(target))return console.log('Already saved',index);
 if(!fs.existsSync(pcm)&&fs.existsSync(cache))save(pcm,fs.readFileSync(cache));
 if(!fs.existsSync(pcm)){
  if(!['--two','--approved-cafe'].includes(process.argv[2]))return console.log('Missing',index,expected.length);
  assert(!fs.existsSync(flag),'Check prior request before retry');
  const host='https://api.elevenlabs.io';
  await fetch(host,{method:'HEAD',signal:AbortSignal.timeout(12000)});
  save(flag,key);
  const resp=await fetch(host+'/v1/text-to-speech/'+encodeURIComponent(voice)+'?output_format=pcm_24000',{
    method:'POST',headers:{'Content-Type':'application/json','xi-api-key':config.ELEVENLABS_API_KEY},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
  if(!resp.ok)throw Error('ElevenLabs HTTP '+resp.status+' '+(await resp.json()).detail?.status);
  const bytes=Buffer.from(await resp.arrayBuffer());
  save(pcm,bytes);
  const usage={index,characters:expected.length,credits:resp.headers.get('character-cost')};
  save(target+'.json',JSON.stringify(usage));
  console.log(usage);
 }
 execFileSync('ffmpeg',['-v','error','-n','-f','s16le','-ar','24000','-ac','1','-i',pcm,'-c:a','libmp3lame','-b:a','80k',target]);
}
(async()=>{
 assert.equal(lines[3].de,'Was möchten Sie trinken?');
 assert.equal(lines[4].de,'Ich möchte einen Kaffee, bitte.');
 if(process.argv[2]==='--two'){
   await sample(4,'A',lines[3].de);await sample(5,'B',lines[4].de);return;
 }
 const {audioPlan}=require('./audio-plan.json'),words=require('./vocabulary.json');
 assert.equal(audioPlan.length,31);
 assert.equal(audioPlan.filter(x=>!x.sha256&&!x.reuseCandidate).reduce((n,x)=>n+x.text.length,0),436);
 for(const [i,a] of audioPlan.entries()){
   const w=words[i-16],l=lines[i];
   assert.equal(a.text,l?l.de:[w.article,w.de].filter(Boolean).join(' '));
   const file=path.basename(a.audio);
   if(a.reuseCandidate){
     assert.equal(a.text,'bitte');
     const src=path.resolve(__dirname,'../../../week01/.work/publish',a.reuseCandidate);
     if(!fs.existsSync(path.join(dir,file)))save(path.join(dir,file),fs.readFileSync(src));
     continue;
   }
   if(a.sha256){
     assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,file))).digest('hex'),a.sha256);
     continue;
   }
   await sample(i+1,l?(l.speaker==='Anna'?'A':'B'):'NARRATOR',a.text,file);
 }
})().catch(e=>{console.error(e.cause?.code||e.message);process.exitCode=1});
