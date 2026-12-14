# Validate and import Day 1

## What to submit

Send a UTF-8 JSON copy of [DAY_001_TEMPLATE.json](DAY_001_TEMPLATE.json) with the approved content. Keep the original template outside production. All strings containing `PLACEHOLDER` (including object keys) must be replaced or the corresponding optional field omitted. All illustrative choices forced by the types are placeholders too. Specifically review article values, option banks, correctIndex, stress, skill, booleans, score components, thresholds, timer and cue/duration numbers. **The 1% minimum is a numeric placeholder, never a recommended pass mark.** Replace it with an approved threshold or omit it for score-only reporting. The sample includes every supported type to show structure. Remove unneeded items. No requirement to use all 19 types in a real lesson.

Keep A1, week 1, day 1, a1-day-001, de, en and ar. Absolute beginner is the editorial target. The template uses the requested 120 minutes. Other lessons may configure their own order and minutes. Review the optional legacy blocks with [the schema guide](CONTENT_SCHEMA.md) before omitting them. A weekly assessment uses another day and manifest entry, never a nested second lesson inside Day 1.

## Standalone preflight

Run this PowerShell block from the project root with project dependencies installed (tested with Node 24). It loads the existing TypeScript validators in memory and reads files only. Default mode checks the template. For real content set `$env:DAY_FILE` to the candidate path first. For example use `$env:DAY_FILE = 'C:\staging\day-001.json'` with your actual file. Clear the variable for template mode. Use only trusted project source.

```powershell
@'
const fs = require('node:fs'), ts = require('typescript'), assert = require('node:assert/strict');
const load = p => {
  const out = {};
  const js = ts.transpileModule(fs.readFileSync('src/'+p+'.ts','utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  new Function('exports','require',js)(out, name => name === './learning' ? load('schemas/learning') :
    name.startsWith('@/') ? load(name.slice(2)) : require(name));
  return out;
};
const {LessonSchema} = load('schemas/lesson'), engine = load('features/curriculum/engine');
const manifest = load('schemas/manifest').CurriculumManifestSchema.parse(require('./content/bootstrap/manifest.json'));
const file = process.env.DAY_FILE || 'docs/content/DAY_001_TEMPLATE.json';
const raw = fs.readFileSync(file,'utf8'), input = JSON.parse(raw), lesson = LessonSchema.parse(input);
const entry = manifest.lessons.find(x => x.day === 1);
for (const key of ['id','day','week']) assert.equal(lesson[key],entry[key]);
const expected = ['pronunciation','vocabulary','grammar','listening','reading','speaking','writing','exercises','recall','mastery'];
assert.deepEqual(lesson.schedule.map(x=>x.section),expected);
assert.deepEqual(engine.modules(lesson).map(x=>x.section),expected);
assert.equal(engine.lessonMinutes(lesson),lesson.durationMinutes);
assert.equal(lesson.durationMinutes,120);
for (const key of expected) assert(engine.moduleAvailable(lesson,key),key);
assert.deepEqual([...lesson.supportLanguages].sort(),['ar','en']);
const ids = new Set();
function walk(x, parsed) {
  if(!x || typeof x !== 'object') return;
  if(x.id){assert(!ids.has(x.id),'Repeated id '+x.id);ids.add(x.id)}
  for(const k of Object.keys(x)){assert(Object.hasOwn(parsed,k),'Unknown key '+k);walk(x[k],parsed[k])}
}
walk(input,lesson);
LessonSchema.parse(JSON.parse(JSON.stringify(lesson)));
const types = load('schemas/learning').exerciseTypes;
if (!process.env.DAY_FILE) {
  assert.deepEqual(lesson.schedule.map(x=>x.minutes),[10,20,20,15,15,10,10,10,5,5]);
  assert.deepEqual(lesson.learning.practice.map(q=>q.type),types);
  for(const q of lesson.learning.practice) assert(engine.grade(q,q.accepted.map(g=>g[0])),q.id);
} else assert(!/PLACEHOLDER/i.test(raw),'Unresolved placeholder');
console.log('OK',file,lesson.id,lesson.durationMinutes,expected.length,'modules');
'@ | rtk node -
```

This is a Day 1 editorial check in addition to Zod. It enforces unique IDs, both languages, requested order and total, available modules, no stripped keys and successful reparsing after cache serialization. Only template mode checks the exact minute split, exercise inventory and first accepted answers. Presence checks do not establish translation quality, answer correctness or playable media. A parse error reports the failing field path. Do not bypass a failed preflight.

### Before approval

1. Confirm both language versions with a German instructor and an Arabic editor. Use natural Modern Standard Arabic. Do not concatenate en and ar. Use German only for German sentences, tokens, unlocalized table cells and visible role labels. Check both language switches after restart. `src/stores/languageStore.ts` updates i18next. `src/localization/direction.ts` persists `interfaceLanguage` in expo-sqlite KV and reloads on a direction change. UI strings live in `src/localization/{en,ar}/common.json`. GermanText and German table rows stay LTR inside RTL. Lesson localization metadata does not override the learner's choice.
2. Check agreement between title, objectives, schedule, assessed skills, vocabulary articles, plural forms, grammar and models. Check array counts, distinct choices, matching labels, order tokens, IPA stress and every accepted variant. Test wrong capitalization and retry. The parser does not verify editorial relationships, sums, prerequisite cycles or timing bounds across fields.
3. Verify both entry points on a clean test profile. Open each section individually and also follow Start Lesson. Keep legacy equivalents for guided pages. Avoid optional empty arrays where they override a fallback. Omitted legacy defaults can contain empty strings or arrays invalid on a second parse. The repository caches parsed JSON, so the preflight explicitly repeats validation.
4. Verify media online and offline per [audio requirements](AUDIO_REQUIREMENTS.md). Check illustration keys or actual supported HTTPS images. Confirm review dates, writing drafts, assessment submission, timeout, result and resume. The timer hides tasks when expired and enables manual submission. A passing score is not a guaranteed unlock condition.

## Manifest and loading

`src/schemas/manifest.ts` requires this structure. Question marks indicate optional input.

```text
manifestVersion: nonempty string, schemaVersion: 1.x.y (numeric x,y)
generatedAt: ISO datetime, level: "A1", totalDays: 70, lessons: ManifestLesson[]
ManifestLesson = {
  id: DayId, day: integer 1..70, week: integer 1..10,
  kind: "lesson"|"assessment", contentVersion: nonempty string, path: nonempty string,
  sha256?: 64 lowercase hex characters, bundled?: boolean=false,
  status?: "draft"|"published"="published", prerequisites?: DayId[]=[]
}
```

Days are unique. Week equals ceiling(day / 7), ID uses three digits, multiples of seven require assessment, all others lesson. The journey filters drafts and checks earlier completion plus manifest prerequisites. Keep lesson and manifest prerequisites consistent. The repository can fetch a draft by ID, so draft is not access control. The loader does not verify sha256.

`src/services/content/bundled.ts` registers the bootstrap manifest and Day 1 only. `src/services/content/contentRepository.ts` reads SQLite `content_manifests` for A1 before bootstrap. `src/stores/curriculumStore.ts` preloads bundled items, refreshes the manifest in the background and loads weeks on demand. For each slot, lookup is `cached_lessons` by ID and contentVersion, then registered bundle if enabled, then HTTPS base plus manifest path. An invalid registered bundle returns an error. Lesson ID, day and week must match. Cache writes also populate `vocabulary_index`. A version bump does not reset learner progress or replace existing vocabulary rows.

## Import after approval only

**Preferred isolated trial with no changes to the shipped fixture**

1. Run the preflight on your real candidate. Use a separate test R2 location and test build configuration. Copy `content/bootstrap/manifest.json` to a staging manifest. Keep the Day 1 identity and kind. Set a new unique contentVersion, fresh manifestVersion and UTC generatedAt, `bundled:false`, `status:"published"` on the private test feed, prerequisites empty. Match the schema version to the submitted 1.x document. Use a new immutable object path when replacing media or cached JSON.
2. Upload verified media first, then the validated JSON under the exact entry path. The current relative path is `curriculum/v1/a1/week-01/linguvera-stimme-a1-day-001.json`. Publish the test manifest last. Point `EXPO_PUBLIC_CONTENT_BASE_URL` at the test HTTPS origin and `EXPO_PUBLIC_CONTENT_MANIFEST_URL` at the test manifest's full HTTPS URL. Do not put credentials in public variables.
3. Restart the test app with the new configuration. Allow refresh to finish, then reopen Week 1 and Day 1. Verify the new title, version and offline reload. Use a separate fresh test installation if existing progress masks the result. Do not clear a learner's data. Keep the production manifest untouched until acceptance.

**Bundled replacement for a later approved release**

Replace `content/bootstrap/a1/linguvera-stimme-a1-day-001.json` and its equality-test reference `docs/linguvera-stimme-a1-day-001.json` together. Update `content/bootstrap/manifest.json` versions and timestamp, retain `bundled:true` and the existing ID and registration. Align any configured remote manifest because it can override the local manifest. Rebuild or reload the test bundle. Run the checks below. Existing tests assume the original fixture, including TTS-only legacy listening, legacy scoring, cards and vocabulary. Review failures against the approved content before release. Do not weaken checks or invent filler to satisfy old fixtures.

```powershell
rtk npx tsc --noEmit
rtk npx expo lint
rtk npx jest --runInBand
```

At export, TypeScript and lint passed and all 142 tests across 11 suites passed on the unchanged project. This validates the current implementation and the separate template preflight. No real replacement, network publication, audio generation or device acceptance test was performed.
