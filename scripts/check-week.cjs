// Local-only release check. Reads candidate files without network or credentials.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');

const modules = new Map();
function load(name) {
  const file = path.resolve(__dirname, '../src', name + '.ts');
  if (!modules.has(file)) {
    const out = {};
    modules.set(file, out);
    const result = ts.transpileModule(fs.readFileSync(file,'utf8'), {
      compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022 },
    });
    // Only project-owned TS is compiled. Release payloads are parsed as JSON.
    new Function('exports','require',result.outputText)(out, key =>
      key.startsWith('@/') ? load(key.slice(2)) :
      key.startsWith('.') ? load(path.join(path.dirname(name),key)) : require(key));
  }
  return modules.get(file);
}
const { CurriculumManifestSchema } = load('schemas/manifest');
const { catalogSchema } = load('schemas/catalog');
const { LessonSchema } = load('schemas/lesson');
const { moduleAvailable, modules: parts, lessonMinutes } = load('features/curriculum/engine');

const {grade,assessmentOutcome}=load('features/curriculum/engine');
const base=path.resolve(__dirname,'../staging/week01');
const original=process.argv.includes('--original');
const root=path.resolve(process.argv.find(x=>x.startsWith('--root='))?.slice(7)||path.join(base,'candidate'));
const all=new Set();
for(let i=original?2:1;i<=7;i++){
 const key='day00'+i;
 const file=original?path.join(base,'source','STIMME_DAY_00'+i+'_STAGING.json'):path.join(root,key,'lesson.json');
 const parsed=LessonSchema.safeParse(JSON.parse(fs.readFileSync(file,'utf8')));
 if(!parsed.success){console.log(key,parsed.error.issues.slice(0,3));process.exitCode=1;continue}
 const d=parsed.data,l=d.learning,m=l.mastery;
 assert.equal(d.day,i);
 assert.equal(lessonMinutes(d),120);
 assert.equal(d.durationMinutes,120);
 assert.equal(parts(d).length,10);
 assert(parts(d).every(x=>moduleAvailable(d,x.section)));
 const qs=[...l.tracks.flatMap(t=>t.questions),...l.practice,...m.questions];
 for(const q of qs){
 assert(!all.has(q.id),q.id);all.add(q.id);
 const ans=q.accepted.map(v=>v[0]);
 for(const [i,choices] of q.accepted.entries())for(const x of choices)assert(grade(q,ans.map((v,k)=>k===i?x:v)),q.id);
 assert(!grade(q,[]));
 if(q.type==='single')assert.equal(q.options.filter(x=>grade(q,[x])).length,1);
 if(q.type.endsWith('Order'))assert.deepEqual(q.options.slice().sort(),ans[0].replace(/[.!?]/g,'').split(' ').sort());
 }
 const rules={...m,writing:!!m.writing,speaking:!!m.speaking};
 const out=assessmentOutcome(m.questions,Object.fromEntries(m.questions.map(q=>[q.id,q.accepted.map(a=>a[0])])),rules);
 if(!original){
 assert.equal(out.status,'passed');assert.equal(out.percent,100);assert.equal(assessmentOutcome(m.questions,{},rules).status,'notPassed');
 assert(out.skills.filter(x=>['speaking','writing'].includes(x.skill)).every(x=>!x.total));
 assert(!m.questions.some(q=>q.de&&l.practice.some(p=>p.de===q.de)),d.id+' repeated stem');
 assert(!l.tracks.some(t=>t.transcript.de===l.passages[0].paragraphs.map(x=>x.de).join('\n')));
 }
 console.log(key,'120 min',qs.length,'objective items',out.status);
}
