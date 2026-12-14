const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const scripts=path.resolve(__dirname,'../../../../scripts');
const loader=fs.readFileSync(path.join(scripts,'validate-libraries.cjs'),'utf8').split('const { streams,')[0];
const load=new Function('require','__dirname',loader+';return load')(require,scripts);
const {entrySchema,feedSchema}=load('schemas/libraries');
const {questionSchema,wordSchema}=load('schemas/learning');
const {verdict}=load('features/curriculum/engine');
const topic=require('./conversation.json'),words=require('./vocabulary.json'),questions=require('./questions.json');
const media=path.posix.dirname(topic.cover);
const audioPlan=[];
const hash=p=>createHash('sha256').update(fs.readFileSync(path.join(__dirname,p))).digest('hex');
const lines=topic.lines.map((l,i)=>{
 const audio=media+'/line-'+String(i+1).padStart(2,'0')+'.mp3';
 audioPlan.push({text:l.de,speaker:l.speaker,audio});
 return {...l,audio};
});
assert.equal(lines.length,16);
assert.equal(words.length,15);
assert.equal(questions.length,20);
assert.deepEqual(topic.wordIds,words.map(w=>w.id));
assert.equal(new Set(topic.wordIds).size,15);
assert.equal(new Set(questions.map(q=>q.id)).size,20);
for(const [i,w] of words.entries()){
 wordSchema.parse(w);
 audioPlan.push({text:[w.article,w.de].filter(Boolean).join(' '),speaker:'narrator',
 audio:media+'/word-'+String(i+1).padStart(2,'0')+'.mp3',...(w.de==='bitte'?{reuseCandidate:'audio/a1/day006/2d0017a150511595/word-d006-w07.mp3'}:{})});
}
for(const [i,raw] of questions.entries()){
 const q=questionSchema.parse(raw);
 assert.equal(q.type,i<10?'single':i<14?'blank':i<17?'listening':'sentenceOrder');
 const answer=q.accepted[0][0];
 assert.equal(verdict(q,[answer]),'correct');
 if(q.type==='sentenceOrder'){
  assert.deepEqual(q.options.slice().sort(),answer.split(' ').sort());
  assert(lines.some(l=>l.de.includes(answer)));
 }else for(const option of q.options.filter(o=>o!==answer))assert.equal(verdict(q,[option]),'incorrect');
 if(q.audio)assert.equal(q.audio,lines[[3,11,14][i-14]].audio);
 for(const field of [q.prompt,q.explanation])assert(/[ء-ي]/.test(field.ar)&&!/[ء-ي]/.test(field.en));
}
const draft={...topic,lines,questions};
const check=entrySchema.safeParse(draft);
assert.deepEqual(check.error.issues.map(i=>i.path.join('.')).sort(),['audio','durationSeconds','publishedAt','status']);
for(const stream of ['conversations','vocabulary']){
 const feed=feedSchema.parse({schema:1,stream,version:1,pages:1,categories:[{id:'cafe',title:{en:'At the Café',ar:'في المقهى'},cover:topic.cover}]});
 const dir=path.join(__dirname,'test/libraries',stream);
 fs.mkdirSync(path.join(dir,'v1'),{recursive:true});
 const put=(name,value)=>{
   const p=path.join(dir,name),text=JSON.stringify(value,null,2)+'\n';
   if(fs.existsSync(p))assert.equal(fs.readFileSync(p,'utf8'),text);
   else fs.writeFileSync(p,text,{flag:'wx'});
 };
 put('v1/1.json',stream==='conversations'?[draft]:words);
 put('latest.json',feed);
}
for(const a of audioPlan)if(fs.existsSync(path.join(__dirname,a.audio)))a.sha256=hash(a.audio);
const report={cover:topic.cover,coverSHA256:hash(topic.cover),audioPlan};
const out=path.join(__dirname,'audio-plan.json');
if(!fs.existsSync(out))fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('Validated draft: 16 shared dialogue/shadowing lines, 15 words, 20 graded questions. Release blocked deliberately.',audioPlan.filter(x=>!x.sha256&&!x.reuseCandidate).reduce((n,x)=>n+x.text.length,0),'remaining characters with reuse');
