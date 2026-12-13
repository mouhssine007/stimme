# CONTENT_SCHEMA

Contract: `schemaVersion 1.0.0`, defined by `linguvera-stimme-a1-day-001.json`. Runtime validation: `src/schemas/lesson.ts` (Zod). Manifest: `src/schemas/manifest.ts`.

## Lesson file (as supplied)
Top level: `schemaVersion, id (a1-day-NNN), level "A1", week, day, durationMinutes (120), targetLanguage "de", supportLanguages ["en","ar"], title {de,en,ar}, schedule[{section, minutes}], objectives {en,ar}`.

| Section | Fields | Renderer use |
|---|---|---|
| orientation | explanation{en,ar}, falseFriends[{de,en,ar}], cognates[{de,en,ar}] | Lesson orientation |
| alphabet | alphabet[], alphabetNames{letter: IPA}, alphabetExplanation | Alphabet and pronunciation |
| pronunciation | [{pattern, explanation{en,ar}, example, examples[]}], pronunciationNotes | Pronunciation cards |
| vocabulary | vocabulary[{de,en,ar}] (phrases), vocabularyExplanation, nouns[{article, singular, plural, meaning{en,ar}}] | Vocabulary + index |
| grammar | explanation, sein{pronoun: form}, register, examples[], pronouns[], patternNote | Grammar + conjugation table |
| reading | dialogue[{speaker,de,en,ar}], reading{title, instructions, questions[{question{en,ar}, answer}]} | Reading / conversation |
| listening | listening[{id, transcript{de,en,ar}, answers[], questions[], audio{type:"tts", locale, text}}], listeningInstructions | Listening |
| speaking | speaking[{de,en,ar}], speakingInstructions, speakingPrompts[] | Speaking / shadowing |
| exercises | instructions{…}, sentenceOrder[{tokens, answer}], translation[], correction[{incorrect, answer, feedback}], multipleChoice[{id, question, options, correctIndex, feedback}], writing, writingModel[] | Exercise engine |
| recall | flashcards[{de,en,ar}], recallInstructions, reviewOffsetsDays [1,3,7,14,30] | Active recall + SRS |
| assessment | maximumScore 50, components{…}, thresholds[{min,max,label}], officialGoetheScore false | Daily check scoring |
| meta | audioStatus, integrationStatus, platforms, localization{default, directions, audioLanguage} | Informational |

Validated facts for Day 1 (unit tests): schedule sums to 120 min; assessment components sum to 50; every `correctIndex` is in range; all listening audio is TTS script only.

## Gaps in v1.0.0 (to fix in content, not by inventing app fields)
1. **No IDs** on vocabulary, nouns, flashcards, dialogue lines, sentence-order, translation and correction items. The app derives stable IDs from German text (DECISIONS D-15). Recommend adding `id` to every item in v1.1.0.
2. **Listening questions are open answers** (no options). They will be shown as reveal-and-self-check, not auto-scored multiple choice, unless options are added.
3. **No recorded audio**: `audio.type` is always `"tts"`. Content is labeled script-only; device TTS is optional after testing (spec §21). Recorded files will use `{type:"file", url, durationSeconds}` (already accepted by the schema).
4. Day-level `assessment` block exists in a normal lesson. The weekly assessment (day 7, 14, …) format is **not yet defined**; it needs a sample file (blocker for Phase 5, not Phase 1–4).
5. Translation exercise answers are free text: grading rule (exact, normalized, or self-check) must be decided in Phase 3.
6. Personal example name "Mouhssine" and "Marokko/Casablanca" are fixed in content; fine for V1, flagged for future personalization.

## Manifest (proposed, app-side)
`content/bootstrap/manifest.json` → R2 `stimme/german/manifest/latest.json`:
`{ manifestVersion, schemaVersion, generatedAt, level:"A1", totalDays:70, lessons:[{ id, day, week, kind:"lesson"|"assessment", contentVersion, path, sha256?, bundled }] }`.
The manifest alone decides which days are playable; days not listed render as "content not yet available".

---

# Content contract v1.1.0 (learning engine, 2026-12-13)

v1.1 is a **superset** of v1.0.0. Day 1 (`linguvera-stimme-a1-day-001.json`) validates unchanged. New days can be written "learning-first": the v1.0.0 blocks become optional and the content goes into `learning`. Runtime validation: `src/schemas/lesson.ts` + `src/schemas/learning.ts` (Zod). Format examples (placeholders only, no educational content): `docs/content-examples/`.

## Lesson top level (new or changed in v1.1)
| Field | Type | Notes |
|---|---|---|
| `schemaVersion` | `1.x.y` | use `1.1.0` for new files |
| `illustration` | string, optional | topic illustration ref (registry key or https URL) |
| `prerequisites` | lesson id[] (default `[]`) | extra unlock rule besides day order |
| `schedule[].section` | + `listening`, `speaking`, `writing`, `mastery` | v1.1 lessons can schedule modules one by one; `listeningSpeaking` / `exercises` keep their v1.0.0 meaning |
| `orientation`, `alphabet*`, `pronunciation*`, `vocabulary*`, `nouns`, `grammar`, `dialogue`, `reading`, `listening*`, `speaking*`, `exercises`, `flashcards`, `recallInstructions` | optional | omitted → empty value; a module with no content shows **Coming soon** and is never opened |
| `reviewOffsetsDays` | default `[1,3,7,14,30]` | spaced-repetition ladder |
| `assessment` | optional | v1.0.0 scoring metadata, informational |
| `learning` | object, optional | the v1.1 content blocks below |

## `learning` blocks → renderer
| Block | Shape (abridged) | Module / renderer |
|---|---|---|
| `words[]` | `id, de, en, ar, article?, plural?, part?{en,ar}, ipa?, audio?, illustration?, examples?[{de,en,ar}]` | Wortschatz (learn / flashcards / practice, save, review scheduling) |
| `blocks[]` | `type: rule·tip·mistake·table·diagram·exception·guidance·example, title, body?, rows?[][], parts?[], examples?[], incorrect?` | Grammatik (tables scroll horizontally; `parts` = colour-coded sentence parts; `guidance` shows Fritz) |
| `sounds[]` | `id, target, ipa?, syllables?[], stress? (index), instructions, audio?, contrast?, contrastAudio?, illustration?` | Aussprache (minimal pair = `contrast`) |
| `tracks[]` | `id, title, instructions, audio?, illustration?, speakers?[], cues?[{start,end,de,speaker?}], transcript?, questions?[]` | Hören (cues drive sentence highlighting) |
| `passages[]` | `id, category?, title{de,en,ar}, paragraphs[{de,en,ar}], illustration?, audio?` | Lesen (German always LTR) |
| `speaking` | task + `lines?[{speaker,de,en,ar,audio?}]` | Sprechen |
| `writing` | task | Schreiben |
| `practice[]` | question[] | Übungen (one-at-a-time player) |
| `reviews[]` | `id, kind: vocabulary·grammar, de, en, ar, audio?` | Wiederholung |
| `mastery` | `instructions, durationSeconds?, questions[], writing?, speaking?, retry (true), minimumPercent?, requireHumanReview (false)` | Lernkontrolle / weekly assessment |

**Task** = `id, instructions, objectives?, rubric?[], starters?[], hints?[{de,en,ar}], fields?[] (form labels), model?[{de,en,ar}], correction?, audio?, illustration?`.

## Questions (all 19 exercise types)
`id, type, prompt{en,ar}, instructions?, de?, options?[], prompts?[], images?[], accepted[][], caseSensitive (true), ignorePunctuation (true), explanation{en,ar}, skill (language·listening·reading·writing·speaking), audio?, illustration?`

`accepted` has **one entry per answer slot**, each listing every accepted alternative. Validation rules (enforced by the schema): option types need `options`; answers must be among the options; `boolean` has exactly 2 options; `matching`/`form`/`blanks` need one `prompts` label per slot; `imageMatching` one image per slot; `listening`/`dictation` need `audio`.

| type | UI | grading |
|---|---|---|
| single, boolean, reading, listening (with options) | radio list | exact option |
| multiple | checkboxes | exact set, any order |
| article | der/die/das chips in article colours | exact option |
| plural, conjugation | chips (or text field without options) | exact |
| matching, imageMatching | one chip row per prompt / image | per slot |
| sentenceOrder, wordOrder | token bank → line | joined tokens, punctuation ignored |
| blank, blanks, form, translation, dictation, shortAnswer, correction | LTR text field per slot | typed: trimmed, spaces collapsed, quotes and `. , ! ? ; :` ignored |

German capitalization: case matters by default. An answer that is right except for letter case gets the feedback "check the capital letters" and counts as incorrect. Set `caseSensitive: false` only where case is irrelevant. List every acceptable variant (e.g. with/without article) in `accepted`.

## Manifest entry (new fields)
`status: published | draft` (default published; drafts are never playable and show Coming soon), `prerequisites: lesson id[]`.

## Scoring rules (engine.ts → `assessmentOutcome`)
- Only objective questions are scored. Writing and speaking tasks are always **Not assessed** (no automatic evaluation exists).
- `pending` when `requireHumanReview` is true or there are no objective items: never a pass.
- `passed` / `notPassed` only when `minimumPercent` is set; otherwise the score is `recorded` without a pass claim.
- Every result screen states it is a practice assessment, not an official Goethe-Institut result.

## Import instructions
1. Write the lesson JSON (v1.1, see `docs/content-examples/lesson-learning-first.example.json`), ids `a1-day-NNN`, week/day matching the slot.
2. Run the validator: `npx jest __tests__/engine.test.ts` validates the examples; for a new file run `LessonSchema.parse(json)` (e.g. add it to `__tests__/content.test.ts`).
3. Upload audio to R2 under `audio/a1/week-NN/…` and reference it with the relative path (resolved by VoiceManager, cached on device after first play).
4. Add illustrations to the registry (`src/assets/illustrations.ts` or `moduleIllustrations.ts`) or reference an https URL.
5. Add the manifest entry with `status: "draft"`, test on a device, then switch to `"published"` and bump `contentVersion`.
