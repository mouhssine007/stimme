const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const scripts=path.resolve(__dirname,'../../../../scripts');
const load=new Function('require','__dirname',fs.readFileSync(path.join(scripts,'validate-libraries.cjs'),'utf8').split('const { streams,')[0]+';return load')(require,scripts);
global.__DEV__=true;
process.env.EXPO_PUBLIC_SPEAK_PREVIEW='cafe-001';
const {cached,updateFeed}=load('repositories/libraries');
const {readRecord,writeRecord}=load('repositories/learningRecords');
const {DatabaseSync}=require('node:sqlite');
const sql=new DatabaseSync(':memory:');
sql.exec('create table learning_records(id text primary key,payload text, updated_at integer)');
const db={getFirstAsync:async(q,...params)=>sql.prepare(q).get(...params),runAsync:async(q,...params)=>sql.prepare(q).run(...params)};
const get=async p=>JSON.parse(fs.readFileSync(path.join(__dirname,'release',p)));
const marks={'conversations:cafe-001':{seconds:6}};
(async()=>{
 await writeRecord(db,'library:marks',marks);
 for(const stream of ['conversations','vocabulary']){
   const feed=await updateFeed(db,'',stream,undefined,get);
   assert.equal(feed.items.length,stream==='conversations'?1:15);
   await assert.rejects(updateFeed(db,'',stream,feed,async()=>{throw Error('offline')}));
   assert.deepEqual(await cached(db,stream),feed);
 }
 const topic=(await cached(db,'conversations')).items[0],words=(await cached(db,'vocabulary')).items;
 assert.deepEqual(topic.wordIds,words.map(w=>w.id));
 assert.equal(topic.lines.length,16);
 assert.equal(topic.questions.length,20);
 for(const x of [...topic.lines,...words,topic.description,...topic.questions.flatMap(q=>[q.prompt,q.explanation])]){
  assert(/[ء-ي]/.test(x.ar)&&!/[ء-ي]/.test(x.en));
 }
 for(const l of topic.lines)assert(fs.existsSync(path.join(__dirname,'release',l.audio)));
 assert.deepEqual(await readRecord(db,'library:marks',{}),marks);
 global.__DEV__=false;
 assert.equal(await cached(db,'conversations'),undefined);
 assert.equal(await cached(db,'vocabulary'),undefined);
 console.log('SQLite, offline snapshot, marks, production isolation, word links and localized text OK');
})().finally(()=>sql.close());
