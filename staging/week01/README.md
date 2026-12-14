# Week 1 editorial checkpoint

Local staging only. Nothing under this directory is bundled or published. The original ZIP files are under source/. The unchanged validated Day 1 is candidate/day001-547db40c2e9e/lesson.json (SHA-256 3032d5160b4b16c9d6eb365ca522d2d068bbe8db06022d4f69840d4b9a19717f). The working edition is candidate/day001 through day007. All 97 original Day 1 ID occurrences are retained. The original reading recording must not be used for the new text.

**Do not upload candidate/manifest/latest.json.** It uses published flags only because the existing local release validator requires them. Its paths are local. Before release assign new immutable versioned object paths, revalidate every file and hash, upload reviewed media first and lessons second, and change the live manifest only after separate approval. Never overwrite the old Day 1 objects. Version-specific answers may refer to older stems. Test an upgrade with a copy of learner data before switching editions.

## Editorial audit

The six imported lessons passed basic shape checks but repeated the same sound set and replicated listening in reading and practice in mastery. Even a perfect submission returned pending. The revised edition uses separate situations, texts and assessment items. Words include examples. New and earlier material appear in recall decks with the existing 1, 3, 7, 14 and 30 day review ladder. The app uses meaning-based review keys. Changing a gloss can affect scheduling, so prior rows must be preserved.

| Day | Transfer task | Words | Passage words | Track questions | Practice including reading | Review | Objective test |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Meet a classmate, distinguish arrivals and farewells | 22 | 51 | 7 | 25 | 15 | 5 |
| 2 | Change register at reception, separate origin from home | 18 | 56 | 4 | 16 | 13 | 5 |
| 3 | Register and correct a misheard number | 28 | 61 | 4 | 16 | 15 | 5 |
| 4 | Find a language partner | 19 | 60 | 4 | 16 | 15 | 5 |
| 5 | Take attendance and reply to an absent classmate | 18 | 63 | 4 | 16 | 15 | 5 |
| 6 | Confirm a changed meeting and ask for clarification | 18 | 63 | 4 | 16 | 15 | 5 |
| 7 | Join a study group and handle a new teacher contact | 14 | 71 | 4 | 16 | 15 | 22 |

Day 1 keeps its recorded sound contrasts. Day 2 reviews w and ei in words while adding ß, vowel length and unstressed er. Day 3 focuses on ts and short rounded vowels. Day 4 contrasts sch, sp and tsch. Day 5 adds long ü and final devoicing. Day 6 contrasts back ch, ng and v. Day 7 retrieves ei/ie, both ch sounds and number endings.

## Workload and marking

These are lesson plans, not observed completion times. Allow 120 minutes for a supported beginner working through the production and correction tasks. Fast readers or learners skipping partner practice may finish much sooner. A timed pilot in both interface languages is still needed. The engine exposes the same reading and grammar practice questions in more than one place. Count each item once.

| Days 1–6 | Minutes | Work |
| --- | ---: | --- |
| Pronunciation | 10 | 2 to inspect articulation, 4 to contrast and repeat examples, 4 to record and compare two attempts |
| Vocabulary | 20 | 8 to read and say the examples, 7 for covered recall in both directions, 5 to make and check personal examples |
| Grammar | 20 | 5 to map the table, 5 to reconstruct forms, 7 for the day-specific transfer task, 3 for error repair |
| Listening | 15 | 3 for gist, 4 for details, 4 for questions, 4 for transcript comparison and repetition |
| Reading | 15 | 3 for gist, 5 for a chart, 4 for evidence-based answers, 3 for a closed-text retelling |
| Speaking | 10 | 3 to rehearse, 4 to reverse roles with new details, 3 to record and compare |
| Writing | 10 | 2 to plan, 5 to draft, 3 to check and rewrite |
| Exercises | 10 | New items only. Reconstruct word order, supply forms and correct errors. Retry misses from memory. |
| Recall | 5 | About 20 seconds per card. Rate recall before looking at the reverse. |
| Mastery | 5 | Five unseen items. Four correct are required. |

Day 7 allocates 7/10/10/12/12/8/8/8/5 minutes for the first nine modules and 40 for mastery. Use 22 minutes for independent objective work, 9 for the written message, 6 for speaking with preparation and 3 for self-checking. The 80% threshold requires 18 of 22. The two productive tasks are separate and have no numerical grade. The final four objective items assess written notices until real recordings exist. The audio preparation command converts them into listening questions and removes the answer-bearing text from the displayed stem. Before audio, use an external reader for listening practice. Reading a transcript alone is not listening assessment.

## Local checks from the repository root

```
node scripts/check-week.cjs --original
node scripts/check-week.cjs
node scripts/validate-content.cjs staging/week01/candidate
node scripts/week-tts.cjs plan
```

After any text edit rerun node scripts/week-snapshot.cjs, the two candidate checks, then node scripts/week-audio-plan.cjs. The plan accounts for every original manifest field. Existing Day 1 paths are reused where the target did not change. Existing files have not been independently transcribed. Do not regenerate them blindly.

## Audio operator notes

No credentials are needed for plan. Node 24, ffmpeg and ffprobe are required for the later batch. The operator supplies staging/week01/.env.tts privately. Both it and .work/ are Git-ignored. Never use EXPO_PUBLIC variables. Required settings are GEMINI_API_KEY, TTS_MODEL, VOICE_A, VOICE_B, VOICE_C, VOICE_NARRATOR and BATCH_SIZE. Optional settings are INTERVAL_MS, USD_INPUT_PER_M and USD_OUTPUT_PER_M. Upload additionally requires R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY. Use a staging-only bucket. No credentials or prices are supplied here.

The script targets Gemini Interactions TTS, requesting 24 kHz mono PCM. Confirm the selected model supports this interface. A batch counts finished targets, not billable requests. Dialogue lines can require separate requests. Set provider quotas first. Usage is logged per successful response with an estimated token cost when rates and usage are available. Provider billing is authoritative.

Only after explicit paid approval use the generate mode with --approve-paid. Start with one target and verify language, pronunciation, timing and voice. The local cache keys each utterance by model, voice, speed and text. Throttling and temporary failures use bounded backoff. An unresolved request marker blocks automatic retries after a crash or uncertain response. Reconcile billing before clearing it. Remove a stale lock only after confirming the worker stopped.

After the complete batch, prepare mode measures files, writes JSON references into a separate .work/review copy and reruns validation. Review each audio file and put the approved audioId to SHA-256 mapping in .work/approved.json. The separately gated upload mode with --approve-upload sends only approved audio to R2 with create-only PUTs. No command publishes lessons or a live manifest. Cloud calls, cost estimates and upload behavior remain untested until credentials and approval are provided.
