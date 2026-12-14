// Offline only. Regenerate after text validation, before any production requests.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../staging/week01');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p)));
const original=read('source/AUDIO_MANIFEST.json');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const entries=[],sources={};
for(let day=1;day<=7;day++){
 const prefix='day00'+day,doc=read('candidate/'+prefix+'/lesson.json'),l=doc.learning;
 sources[doc.id]=hash(doc);
 function add(field,contentId,kind,text,voice='narrator',speed='slow',roles){
 const audioId=doc.id+'-'+field.replace(/^learning\./,'').replace(/\.audio$/,'').replaceAll('.','-');
 const actual=field.split('.').reduce((v,k)=>v?.[k],doc);
 const lines=(day===1&&kind==='listening'&&text.includes(' — ')?text.split(' — '):text.split('\n')).map((line,i)=>({text:line,speaker:roles?.[i]?.speaker??voice,voice:roles?.[i]?.voice??voice}));
 const src=original.find(x=>x.day===day&&x.field===field);
 const fingerprint=hash([lines,speed]).slice(0,16);
 const r2Path=actual??('audio/a1/'+prefix+'/'+fingerprint+'/'+(src?.key.split('/').pop()??audioId+'.mp3'));
 entries.push({audioId,lessonId:doc.id,contentId,field,kind,text,lines,speed,locale:'de-DE',filename:r2Path.split('/').pop(),r2Path,status:actual?'existing':'pending',sourceKey:src?.key,sourceTextRevised:src?src.script!==text:undefined});
 }
 for(const [i,s] of l.sounds.entries()){
 const field='learning.sounds.'+i;
 add(field+'.audio',s.id,'pronunciation',s.words.map(w=>w.de).join('. '));
 s.words.forEach((w,j)=>add(field+'.words.'+j+'.audio',s.id+'-'+j,'sound-example',w.de));
 }
 l.words.forEach((w,i)=>add('learning.words.'+i+'.audio',w.id,'word',[w.article,w.de].filter(Boolean).join(' ')));
 l.reviews.forEach((w,i)=>add('learning.reviews.'+i+'.audio',w.id,'recall',w.de.replace(' / ','. ')));
 l.tracks.forEach((t,i)=>{
 const speakers=t.speakers??[];
 const roles=t.transcript.de.split('\n').map((_,j)=>({speaker:speakers[j%speakers.length]??'narrator',voice:speakers.length>1?(j%2?'B':'A'):'narrator'}));
 if(day===1&&i===1){roles.splice(0,1,...['Emma','Paul','Emma','Paul'].map((speaker,j)=>({speaker,voice:j%2?'B':'A'})));}
 add('learning.tracks.'+i+'.audio',t.id,'listening',t.transcript.de,'narrator','natural',roles);
 });
 l.passages.forEach((p,i)=>add('learning.passages.'+i+'.audio',p.id,'reading',p.paragraphs.map(x=>x.de).join('\n'),'narrator','natural'));
 const lines=l.speaking.lines;
 const roles=lines.map((line,i)=>({speaker:line.speaker,voice:i%2?(day===3?'C':'B'):'A'}));
 add('learning.speaking.audio',l.speaking.id,'role-play',lines.map(x=>x.de).join('\n'),'A','natural',roles);
 lines.forEach((line,i)=>add('learning.speaking.lines.'+i+'.audio',l.speaking.id+'-'+i,'shadowing',line.de,roles[i].voice,'slow',[roles[i]]));
 if(day===7)l.mastery.questions.slice(18).forEach((q,i)=>{
 const split=q.de.lastIndexOf('. ')+1;
 if(!split)throw Error(q.id);
 add('learning.mastery.questions.'+(18+i)+'.audio',q.id,'exam',q.de.slice(0,split),'narrator','natural');
 entries.at(-1).questionOnly=q.de.slice(split+1);
 });
}
const assert=require('node:assert/strict');
assert.equal(new Set(entries.map(e=>e.audioId)).size,entries.length);
assert.equal(entries.filter(e=>e.sourceKey).length,original.length);
for(const e of entries)assert(e.lines.every(l=>l.text.trim()&&l.speaker&&l.voice));
fs.writeFileSync(path.join(root,'AUDIO_MANIFEST.json'),JSON.stringify({sources,voices:{narrator:'Clear adult standard German, careful articulation',A:'Adult standard German, female voice',B:'Adult standard German, male voice',C:'Second distinct adult standard German, female voice'},entries},null,2)+'\n');
console.log('Audio targets',entries.length,'pending',entries.filter(e=>e.status==='pending').length);
