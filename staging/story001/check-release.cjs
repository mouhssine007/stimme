// Validates the test release with the app's feed rules; then, with --remote, checks what R2 actually serves.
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
const { feedSchema, pageSchema, validateFeed } = load('schemas/libraries');
const { verifiedSentences } = load('features/curriculum/transcript');
const release = path.join(__dirname, 'release'), test = 'test/story-001/v1';
const files = [], media = new Set(), ids = new Set();
const read = key => { files.push(key); return JSON.parse(fs.readFileSync(path.join(release, key), 'utf8')); };
const scan = v => { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
  if (['cover', 'thumbnail', 'audio'].includes(k) && typeof x === 'string') media.add(x); scan(x); } };
const feeds = {};
for (const stream of ['vocabulary', 'stories']) {
  const base = test + '/libraries/' + stream, feed = feedSchema.parse(read(base + '/latest.json')), rows = [];
  for (let n = 1; n <= feed.pages; n++) rows.push(...pageSchema.parse(read(base + '/v' + feed.version + '/' + n + '.json')));
  feeds[stream] = validateFeed(feed, rows).items; scan(feed); scan(rows);
}
feeds.vocabulary.forEach(w => ids.add(w.id));
for (const c of feeds.stories[0].chapters) {
  c.wordIds.forEach(id => { if (!ids.has(id)) throw Error('Missing word ' + id); });
  const r = c.recording;
  if (!verifiedSentences({ cues: r.cues, timingsVerified: true }) || r.cues.at(-1).end > r.durationSeconds + 0.01) throw Error('Bad timing ' + c.id);
}
console.log('valid: words', ids.size, 'stories', feeds.stories.length, 'media', media.size);
if (process.argv.includes('--remote')) (async () => {
  const B = 'https://pub-15a6c44f3f82412f8d22ce0e8574c441.r2.dev/';
  const story = [...media].filter(m => m.startsWith('media/stories/'));
  for (const key of [...files, ...story]) {
    const res = await fetch(B + key, { signal: AbortSignal.timeout(60000) });
    const same = res.ok && Buffer.from(await res.arrayBuffer()).equals(fs.readFileSync(path.join(release, key)));
    console.log(same ? 'match' : 'DIFFERENT ' + res.status, res.headers.get('content-type'), key);
  }
  let missing = 0;
  for (const key of [...media].filter(m => !story.includes(m) && !m.startsWith('https:'))) {
    const res = await fetch(B + key, { method: 'HEAD', signal: AbortSignal.timeout(30000) });
    if (!res.ok) { missing++; console.log('missing', res.status, key); }
  }
  console.log('existing word media missing:', missing);
})();
