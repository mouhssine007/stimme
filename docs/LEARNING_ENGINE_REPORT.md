# Learning engine report (2026-12-13)

Continues the uncommitted Codex work (journey components, `src/schemas/learning.ts`, `engine.ts`). Nothing was committed. No educational content and no fixture data was added: the only sample JSON is in `docs/content-examples/` and uses `<placeholder>` text.

## What exists now (reusable for all 70 days and later levels)
| Module | Renderer | Notes |
|---|---|---|
| Lesson overview | `LessonOverviewScreen` | real duration (sum of schedule), objectives, module timeline with Available / Completed / **Coming soon** (empty modules are not openable), real progress, Start / Continue / Review, "Mark section complete" → section / lesson / milestone completion |
| Wortschatz | `Study.tsx › Vocabulary` | illustrated card, article colours, plural, part of speech, IPA, audio, EN + AR meaning, examples, save, flashcards with Again/Good/Easy scheduling, practice (article choice + translation generated from the word's own data) |
| Grammatik | `Grammar.tsx` | dynamic blocks, horizontal-scroll tables, colour-coded parts, mistakes, Fritz guidance |
| Aussprache | `Study.tsx › Pronunciation` | IPA, syllables + stress, instructions, minimal pairs, normal/slow audio, record + playback; no pronunciation score |
| Hören | `Skills.tsx › ListeningRoom`, `AudioTools.tsx › Track` | play/pause, seek, time, speed, replay, R2 download-once cache, cue highlighting, transcript tab, questions; errors and missing audio handled; no waveform |
| Lesen | `Study.tsx › Reading` | categories, text size, paragraph translations, vocabulary lookup, narration, questions; German LTR |
| Sprechen | `Skills.tsx › Speaking` | roles, bubbles, recording + playback, model answers, rubric, self-assessment; no score |
| Schreiben | `Skills.tsx › Notebook` | instructions, objectives, starters, hints, form fields, word count, draft saved in SQLite, model answer only after submit, "Not assessed" |
| Übungen | `ExerciseSession` + `QuestionCard` | 19 types, one at a time with progress, first attempt stored, retry, EN/AR explanations, Fritz reactions |
| Wiederholung | `ReviewDeck` | due queue, reveal, Again/Hard/Good/Easy, persistent history (`flashcard_reviews`, `flashcard_review_log`), next date, empty state, session summary |
| Lernkontrolle / weekly | `Assessment` | intro, per-skill sections (Hören/Lesen/Schreiben/Sprechen), optional timer, navigation, real progress, score, skill results, Not assessed, revision list, retry, pass mark, "not an official Goethe result" |
| Completion | `Completion.tsx › CompletionCard` | section, lesson, review, weekly, mastery, A1 milestone; shows only recorded values |

Scheduling (documented, deterministic): `reviewSchedule` in `features/curriculum/practice.ts` + `rateCard` in `repositories/practiceRepository.ts`. Steps follow `reviewOffsetsDays` (default 1·3·7·14·30 days). Again → step 0; Good → next step; Easy → skips one step; Hard → repeats the current step.

## Changed in this session
- `src/schemas/lesson.ts`: v1.1 superset (legacy blocks optional with empty defaults, `illustration`, `prerequisites`, per-module schedule sections, `assessment` optional).
- `src/schemas/learning.ts`: `ignorePunctuation`.
- `src/schemas/manifest.ts`: `status` (draft/published), `prerequisites`.
- `src/features/curriculum/engine.ts`: availability, `completeModule`, `lessonMinutes`, grading verdicts (alternatives, punctuation, capitalization), `assessmentOutcome`, `legacyQuestions`, `legacyMastery`, `wordCount`.
- `src/features/curriculum/journey.ts`: drafts → Coming soon, prerequisites → locked.
- New: `src/components/journey/Completion.tsx`, `ExerciseSession.tsx`, `src/assets/moduleIllustrations.ts`.
- Rewritten: `QuestionCard.tsx`, `Assessment.tsx` (also fixes the lint error), `ReviewDeck.tsx`, `Study.tsx › Vocabulary`.
- Edited: `LessonOverviewScreen.tsx`, `LessonReader.tsx`, `ModuleBody.tsx`, `ModuleFrame.tsx` (German module names), `ModuleArt.tsx`, `Skills.tsx`, `AppText.tsx` / `GermanText.tsx` (render nothing for empty text).
- Localization: about 70 new `engine.*` keys and 4 `learn.section.*` keys in EN and AR.
- Docs: `CONTENT_SCHEMA.md` (v1.1 + import steps), `ASSET_MANIFEST.md` §12, `content-examples/*.json`, this report. Tests: `__tests__/engine.test.ts`.

## Test results (automated only)
- `npx tsc --noEmit`: pass
- `npx expo lint`: pass, 0 problems
- `npx jest`: 11 suites, 142 tests pass (22 new: every exercise type example validates, schema compatibility with Day 1, availability, section completion, grading, assessment outcome, drafts and prerequisites)

**Not done: device testing and screenshots.** Nothing in this session ran on a phone or emulator: layouts on small Android screens, RTL rendering, recording permissions, audio playback/caching, keyboard handling and screen readers still need a device pass. Screenshots of every module therefore do not exist yet.

## Remaining limitations
1. Module illustrations MOD-01…10 are not delivered; the fallback is a crop of the reference sheet `module-art.png` (see ASSET_MANIFEST §12).
2. No recorded audio exists; every audio slot shows "No audio / script only" until R2 files are referenced.
3. Writing and speaking are never auto-evaluated (by design). `requireHumanReview` keeps a result pending; there is no reviewer workflow yet.
4. The lesson and manifest schemas are still A1-specific (`level: "A1"`, ids `a1-day-NNN`, 70 slots). The renderers are level-agnostic; A2+ needs only a wider id/level rule and a manifest per level.
5. Review queue is per lesson (opened from the lesson); a global cross-lesson review screen (Library/Home) is not built.
6. Development-only fixtures were not created, on request ("don't fill data"). The dev route `app/module-preview.tsx` previews modules with the published Day 1 only.

## Missing audio requirements (format)
MP3 (or AAC), mono, 44.1 kHz, −16 LUFS, trimmed silence; path `audio/a1/week-NN/<lesson-id>/<item-id>.mp3`; referenced by the relative path in `words[].audio`, `sounds[].audio / contrastAudio`, `tracks[].audio` (+ `cues` timings in seconds for highlighting), `passages[].audio`, `speaking.lines[].audio`, `reviews[].audio`, and question `audio` (required for `listening` and `dictation`). Slow versions are not needed: playback speed is adjustable in the player.
