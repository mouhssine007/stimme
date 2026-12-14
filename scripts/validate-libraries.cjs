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
    const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    // Only project-owned TS is compiled. Release payloads are parsed as JSON.
    new Function('exports', 'require', result.outputText)(out, (key) =>
      key.startsWith('@/')
        ? load(key.slice(2))
        : key.startsWith('.')
          ? load(path.join(path.dirname(name), key))
          : require(key),
    );
  }
  return modules.get(file);
}

const { streams, feedSchema, validateFeed, pageSchema } = load('schemas/libraries');
const root = path.resolve(process.argv[2] || '.', 'libraries');
const words = new Set(),
  refs = new Set(),
  media = new Set();
let count = 0;
function read(file) {
  const data = fs.readFileSync(file, 'utf8');
  assert(!/<[^>]+>/.test(data), 'Replace placeholders in ' + file);
  return JSON.parse(data);
}
function scan(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value)) {
    if (key === 'wordIds') item.forEach((x) => refs.add(x));
    if (['cover', 'audio'].includes(key)) {
      assert(
        /^https:\/\//.test(item) ||
          (/^media\//.test(item) && !item.includes('..') && fs.existsSync(path.join(root, '..', item))),
        'Missing ' + item,
      );
      media.add(item);
    }
    scan(item);
  }
}
for (const stream of streams) {
  const folder = path.join(root, stream);
  if (!fs.existsSync(folder)) continue;
  const feed = feedSchema.parse(read(path.join(folder, 'latest.json')));
  assert.equal(feed.stream, stream);
  const rows = [];
  for (let i = 1; i <= feed.pages; i++)
    rows.push(...pageSchema.parse(read(path.join(folder, 'v' + feed.version, i + '.json'))));
  scan(validateFeed(feed, rows));
  if (stream === 'vocabulary') rows.forEach((x) => words.add(x.id));
  console.log(stream, rows.length);
  count++;
}
assert(count, 'No libraries found');
refs.forEach((id) => assert(words.has(id), 'Missing word ' + id));
console.log('Checked feeds', count, 'Media references', media.size);
