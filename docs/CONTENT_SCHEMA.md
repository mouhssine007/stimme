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
