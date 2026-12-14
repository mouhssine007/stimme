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
const root = fs.realpathSync(process.argv[2] || '.');
const media = new Set();
const payloads = new Set();
function local(key) {
  assert(/^[a-zA-Z0-9._/-]+$/.test(key) && !key.split('/').some(x => !x || x === '.' || x === '..'), 'Unsafe path ' + key);
  const file = fs.realpathSync(path.join(root,key));
  assert(file.startsWith(root + path.sep) && fs.statSync(file).isFile() && fs.statSync(file).size, 'Missing file ' + key);
  return file;
}
function read(key, schema, sha) {
  const bytes = fs.readFileSync(local(key));
  if (sha) assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),sha,key);
  const raw = bytes.toString('utf8');
  assert(!/PLACEHOLDER/i.test(raw),'Resolve placeholders in ' + key);
  const input = JSON.parse(raw);
  const parsed = schema.parse(input);
  const ids = new Set();
  function walk(value, target, field) {
    if (typeof value === 'string' && ['audio','contrastAudio','url','illustration','images'].includes(field)) {
      if (['illustration','images'].includes(field) && !/[./]/.test(value)) return;
      local(value);
      media.add(value);
    }
    if (!value || typeof value !== 'object') return;
    if (value.id && value.accepted) {
      assert(!ids.has(value.id),'Duplicate question ID ' + value.id);
      ids.add(value.id);
    }
    for (const k of Object.keys(value)) {
      assert(Object.hasOwn(target,k),'Unsupported field ' + k);
      walk(value[k],target[k],Array.isArray(value) ? field : k);
    }
  }
  walk(input,parsed,'');
  if (key !== 'manifest/latest.json') payloads.add(key);
  return parsed;
}
const manifest = read('manifest/latest.json',CurriculumManifestSchema);
const lessons = new Map();
for (const entry of manifest.lessons) {
  assert(entry.status === 'published' && !entry.bundled && entry.week === 1,'Only remote published Week 1 entries');
  const lesson = read(entry.path, LessonSchema, entry.sha256);
  for (const key of ['id','day','week']) assert.equal(lesson[key],entry[key]);
  assert.deepEqual([...lesson.supportLanguages].sort(),['ar','en']);
  assert.equal(lessonMinutes(lesson),lesson.durationMinutes);
  assert.equal(new Set(lesson.schedule.map(p=>p.section)).size,lesson.schedule.length);
  for (const p of parts(lesson)) assert(moduleAvailable(lesson,p.section),'Unavailable '+p.section+' in '+lesson.id);
  for (const id of entry.prerequisites) assert(manifest.lessons.some(e=>e.id===id && e.day<entry.day),'Invalid prerequisite');
  if (entry.kind === 'assessment') assert(lesson.learning?.mastery && lesson.schedule.some(p=>p.section==='mastery'),'Missing weekly assessment');
  lessons.set(entry.id,lesson);
}
if (manifest.catalog) {
  const catalog = read(manifest.catalog.path,catalogSchema);
  assert.equal(catalog.contentVersion,manifest.catalog.contentVersion);
  for (const item of catalog.items) {
    assert(item.status === 'published','Exclude draft activity '+item.id);
    if (item.kind === 'reference') {
      const lesson = lessons.get(item.lessonId);
      assert(lesson && moduleAvailable(lesson,item.section),'Broken reference '+item.id);
    }
  }
}
console.log(JSON.stringify({mediaFirst:[...media].sort(),jsonSecond:[...payloads],manifestLast:'manifest/latest.json'},null,2));
