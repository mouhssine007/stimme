# Independent STIMME feeds

Learn keeps the curriculum manifest and its own progress. The seven folders here are authoring templates only. No standalone screen imports lessons. See [schemas](../../src/schemas/libraries.ts), [repository](../../src/repositories/libraries.ts), [store](../../src/stores/libraryStore.ts), [localization](../../src/components/journey/libraryLabels.ts) and [screens](screens/).

| Folder | Content |
| --- | --- |
| conversations | Full recording, individual speaker clips and translated lines, word IDs and practice questions |
| shadowing | Same structure, opens in repeat and record mode |
| podcasts | Full recording, translated transcript, optional timed cues, words and questions. Use format podcast, dialogues, culture or everyday. |
| assisted | Same player, questions first. No format field. |
| stories | Portrait cover, readingMinutes, free access, ordered chapters with stable IDs, translated paragraphs, wordIds and optional recording |
| vocabulary | One canonical ID per word and sense. Put the bare German form in de. Optional article der/die/das, gender masculine/feminine/neuter, plural, localized part, IPA, audio and translated examples. |
| grammar | German topic title, description, artwork, learning.ts grammar blocks and optional questions |

## Stage and validate

1. Copy the relevant template folders into a separate release directory under libraries/. Include the current vocabulary feed whenever wordIds are used. Keep media/ beside libraries/. Replace every angle-bracket value. Delete optional fields without data. Use numbers for seconds and minutes. Change draft to published only after review. Templates intentionally fail validation as supplied.
2. Use lowercase ASCII IDs with digits, underscores or hyphens. Never recycle IDs. Keep a category ID consistent across feeds with identical translations and artwork. All content must belong to a defined category. Use UTC ISO timestamps, A1 for this release and en/ar for localized strings. Write natural Modern Standard Arabic. Translated learning objects also need de. The interface shows the selected translation only and keeps German LTR.
3. Each version is a complete snapshot. Set pages to the number of JSON arrays, numbered from 1, each with 1–50 entries. Use zero pages to intentionally empty a feed. Increment version and change the vN folder together. The app validates and caches the whole snapshot before switching versions, then shows results in batches of 24. Search runs locally. Large feeds require measuring full refresh size.
4. Run `node scripts/validate-libraries.cjs C:/path/to/release`. This checks schemas, local media existence and references. Verify remote HTTPS assets, language quality, recording lengths, unique covers, sound and timing manually. Use `node scripts/validate-content.cjs C:/path/to/course-release` separately for Learn.
5. After approval, upload immutable media first, then all numbered pages, then latest.json per stream. Publish vocabulary before dependent feeds. Under EXPO_PUBLIC_CONTENT_BASE_URL use media/<stream>/<id>/vN/<file>, libraries/<stream>/vN/1.json and libraries/<stream>/latest.json. Serve JSON as application/json. Revalidate latest.json on every request. Never change existing immutable files in place. Roll back using a higher version with the previously approved payload.
6. Reopen the tab or pull to refresh. Test a warm restart without network, then a higher version and a failed page. Check that bookmarks and reading position survive. A missing manifest on first use means unpublished. Cached copies survive failed updates.

## Media and progress

Use separate original watercolors per item, landscape for dialogue and audio, portrait for stories and square or landscape for categories. Prefer compressed WebP or JPEG, with no baked-in labels. Supply a relative media/ key or HTTPS URL. Use MP3 or AAC tested on the target Android build. Keep relative paths unencoded. Supply measured durationSeconds for full tracks and chapter recordings. Cues use seconds from the start with non-overlapping start/end values and German text. Omit cues if unsynchronized. Sentence clips are independent recordings. No scoring is inferred from microphone audio. Background playback is not enabled in this build.

SQLite learning_records stores feed snapshots, bookmarks, chapter pins, completed chapter IDs, selected words and playback positions. Flashcard scheduling uses flashcard_reviews. Media caches are opportunistic and may be evicted. No guaranteed offline download or cross-device sync is implied. Existing Appwrite authentication remains unchanged. No ads or unlock flows are active.
