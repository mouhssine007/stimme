const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),cp=require('child_process'),crypto=require('crypto');
const {audioPlan,cover}=require('./audio-plan.json');
const media='media/speak/cafe/cafe-001/v1/',base='test/speak/cafe-001/v1/libraries/';
const at=p=>path.join(__dirname,p),read=p=>fs.readFileSync(at(p)),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const root='release/',list=[];
function put(p,b,type){
 if(!Buffer.isBuffer(b))b=Buffer.from(JSON.stringify(b,null,2)+'\n');
 fs.mkdirSync(path.dirname(at(root+p)),{recursive:true});
 if(!fs.existsSync(at(root+p)))fs.writeFileSync(at(root+p),b,{flag:'wx'});
 assert.equal(hash(read(root+p)),hash(b));
 list.push({p,type,sha:hash(b)});
}
const decode=p=>cp.execFileSync('ffmpeg',['-v','error','-xerror','-i',at(p),'-ar','24000','-ac','1','-f','s16le','-']);
const probe=p=>JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,channels,duration','-of','json',at(p)])).streams[0];
const parts=[];let credits=0;
for(const [i,a] of audioPlan.entries()){
 const data=read(a.audio),info=probe(a.audio);
 assert(info.channels===1&&info.codec_name==='mp3'&&Number(info.duration)>0);
 if(a.sha256)assert.equal(hash(data),a.sha256);
 const pcm=decode(a.audio);let peak=0;
 for(let j=0;j<pcm.length;j+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(j)));
 assert(peak>200&&peak<32768,a.audio+' peak '+peak);
 if(i<16)parts.push(pcm,Buffer.alloc(24000));
 if(!a.reuseCandidate){
 const cost=JSON.parse(read(a.audio+'.json')).credits;
 assert(cost!==null);credits+=Number(cost);
 put(a.audio,data,'audio/mpeg');
 }
}
const full=media+'dialogue.mp3';
if(!fs.existsSync(at(full)))cp.execFileSync('ffmpeg',['-v','error','-n','-f','s16le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k',at(full)],{input:Buffer.concat(parts.slice(0,-1))});
const durationSeconds=Number(probe(full).duration);
put(full,read(full),'audio/mpeg');
assert.equal(hash(read(cover)),require('./audio-plan.json').coverSHA256);
put(cover,read(cover),'image/png');
const publishedAt=fs.statSync(at(full)).mtime.toISOString();
const topic={...require('./test/libraries/conversations/v1/1.json')[0],audio:full,durationSeconds,status:'published',publishedAt};
const words=require('./vocabulary.json').map((w,i)=>({...w,audio:audioPlan[i+16].reuseCandidate||audioPlan[i+16].audio,publishedAt,status:'published'}));
const scripts=path.resolve(__dirname,'../../../../scripts');
const load=new Function('require','__dirname',fs.readFileSync(path.join(scripts,'validate-libraries.cjs'),'utf8').split('const { streams,')[0]+';return load')(require,scripts);
const {pageSchema,feedSchema,validateFeed}=load('schemas/libraries');
const feeds=[];
for(const stream of ['vocabulary','conversations']){
 const feed=feedSchema.parse(require('./test/libraries/'+stream+'/latest.json'));
 const items=pageSchema.parse(stream==='vocabulary'?words:[topic]);
 validateFeed(feed,items);
 put(base+stream+'/v1/1.json',items,'application/json');
 feeds.push([base+stream+'/latest.json',feed]);
}
for(const [p,f] of feeds)put(p,f,'application/json');
fs.writeFileSync(at('release-files.json'),JSON.stringify(list,null,2));
console.log({credits,durationSeconds,files:list.length});
