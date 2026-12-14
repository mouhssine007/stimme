// Validates the staged story and words against the app schema, and grades every answer with the app engine.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const modules = new Map();
function load(name) {
  const file = path.resolve(__dirname, '../../src', name + '.ts');
  if (!modules.has(file)) {
    const out = {}; modules.set(file, out);
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    new Function('exports', 'require', js.outputText)(out, key => key.startsWith('@/') ? load(key.slice(2)) : key.startsWith('.') ? load(path.join(path.dirname(name), key)) : require(key));
  }
  return modules.get(file);
}
const { entrySchema } = load('schemas/libraries');
const read = name => JSON.parse(fs.readFileSync(path.join(__dirname, name), 'utf8'));
const story = entrySchema.parse(read('story.json'));
const words = read('vocabulary.json').map(w => entrySchema.parse(w));
const { verdict } = load('features/curriculum/engine');
let asked = 0;
for (const c of story.chapters) for (const q of c.questions) {
  asked++;
  const answer = q.accepted.map(group => group[0]);
  if (verdict(q, answer) !== 'correct') throw Error('Wrong key ' + q.id);
}
console.log('valid story,', words.length, 'new words,', asked, 'questions graded correct');
