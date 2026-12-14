**V1 update**  For standalone libraries use [the seven independent feeds](../libraries/README.md). Older catalog and daily extraction instructions below are historical. Learn retains its own manifest.

# STIMME V1 • Week 1 pilot

## Publication boundary

A build containing these changes is required once. After that, publish A1 lessons and standalone activities using the existing R2 origin, without an Android rebuild. Executable code, new section kinds, new levels, changes to the supported JSON contract and bundled files still require an app update. This release does not require 70 days of material.

The existing Day 1 release can run with no catalog. Do not replace the existing manifest with an authoring template. No placeholder, draft, token, personal recording or account data belongs in a public bucket. The checklist below describes a future authorized publication. The validation command never uploads anything.

## Authoring files

- [Week 1 manifest](WEEK_1_MANIFEST_TEMPLATE.json) contains draft slots and a catalog pointer. Keep totalDays at 70 for compatibility with the existing course contract. Include only finished published days, starting with Day 1 in sequence. Remove unpublished slots and omit the catalog pointer until a catalog is ready. For the already published Day 1 retain its actual path, contentVersion and hash from the live manifest. Never change a lesson ID for an edit.
- [Day 1](DAY_001_TEMPLATE.json) shows all accepted fields. For Days 2–6 update the ID, day, objectives, titles, schedule, material and stable question IDs. Reuse [the lesson schema](CONTENT_SCHEMA.md). The current Start button uses module screens for learning-first lessons. Omit unneeded legacy blocks. The preflight in CONTENT_VALIDATION.md is specific to Day 1. Use the release command below for later days.
- [Day 7](DAY_007_TEMPLATE.json) uses the existing mastery schema and manifest kind assessment. Replace numeric examples, including one minute, 60 seconds and the 1% pass mark. Obtain the approved duration, threshold and retry policy. Supply real listening and reading questions. Writing and speaking responses are not automatically graded. Results requiring human review cannot unlock completion until a reviewer workflow exists. For an objective threshold, completion requires passing. Without a threshold, a scored submission is recorded. Do not represent practice as certification.
- [Standalone catalog](CATALOG_TEMPLATE.json) contains four independent authoring examples in items. Keep only the types being published. Every entry needs an ID, category key, localized title, level A1 and explicit published status. Catalog category IDs are stable and titles are localized. IDs use ASCII letters, digits, underscore, period and hyphen. Catalog contentVersion must match the manifest pointer. Replace every PLACEHOLDER, including keys and filenames. Use new paths for changed files.

|Kind|Body and surface|
|---|---|
|speak|Existing Task with instructions, full audio, two or more named speakers and audio for each line. Supply model and rubric for comparison. The Speak tab provides role selection, listening, manual shadowing, recording and playback.|
|listen|Existing Track with playable audio, trilingual transcript and at least one Question. Use single with listening skill for questions tied to the parent track. Optional cues use seconds.|
|library|Existing Passage with title and ordered trilingual paragraphs. Include actual audio and illustration only when available.|
|reference|lessonId and section grammar, vocabulary, reading or recall. The lesson must be published and contain the referenced section. Use this to curate a category without copying educational data.|

The screens also surface published course conversations and tracks. Library lists vocabulary, grammar, reading and review decks from loaded Week 1 lessons. Words use the existing German vocabulary key. Matching German and English review text identifies a scheduled card. Changing either can create a new review identity. Keep stable module and question IDs for edits. Course unlocking remains sequential. Library and standalone practice are browseable independently. A1 is the only selectable level. Search covers visible labels, German words, selected translations, titles and selected text fields. Interface strings are in src/localization/{en,ar}/common.json. German remains LTR. Use one natural support language per field.

## R2 layout and validation

Use a local release directory mirroring bucket keys. The following names except manifest/latest.json are conventions. References determine the actual locations.

```text
manifest/latest.json
curriculum/v1/a1/week-01/day-00N/<version>/lesson.json
catalog/a1/<version>/catalog.json
audio/a1/<version>/<stable-id>.mp3
illustrations/a1/<version>/<stable-id>.webp
```

The existing Day 1 uses day001-547db40c2e9e/lesson.json and media alongside it. This remains valid. Use relative R2 paths for release media. The local checker expects real files for all media, including previously published files, in the release tree. Use letters, numbers, underscores, dots and hyphens within keys. See [audio instructions](AUDIO_REQUIREMENTS.md).

```powershell
rtk node scripts/validate-content.cjs "C:\path\to\release"
rtk npx tsc --noEmit
rtk npx expo lint
rtk npx jest --runInBand
```

1. Build the complete candidate locally. Preserve current published entries. Increment manifestVersion, generatedAt, changed contentVersion values and immutable object keys. Validate the candidate. The checker uses project Zod schemas, rejects templates and drafts, checks local media and any supplied lesson SHA-256, and prints the upload order. Manually verify translation, answer keys, audio, timings and media rights.
2. Back up the live manifest. Upload mediaFirst objects to R2 with the correct audio or image MIME type. Verify public reads against local bytes. Never overwrite immutable keys with different data.
3. Upload jsonSecond objects as application/json. Verify public payloads and checksums. Use long immutable cache headers for versioned files.
4. Publish manifestLast at manifest/latest.json only after those checks. Use a short cache TTL and conditional write against the last known ETag to avoid replacing another release. Verify via the public origin. Roll back by restoring the previous manifest while retaining referenced files.
5. On the test device refresh the Learn overview or use Refresh in Speak, Listen or Library. Test both languages, an interrupted update, offline restart and existing progress. An app launch also initiates a background refresh.

Only EXPO_PUBLIC_CONTENT_BASE_URL and EXPO_PUBLIC_CONTENT_MANIFEST_URL are public delivery settings. Set both HTTPS values in the build environment. Keep all write credentials outside Expo public variables and out of the Android bundle. Use a production delivery hostname before scaling beyond development.

## Caching and limits

The repository stages the catalog and published first-week JSON in SQLite before switching the active manifest. The catalog uses the reserved catalog:A1 key with content_version in cached_lessons. Source JSON is cached before Zod default expansion so omitted blocks remain parseable on restart. The last valid manifest remains available after fetch or validation failure. Commission a new immutable version for every change. Binary media is cached on use, not preloaded. Previously unplayed remote audio requires connectivity. Image disk cache may be evicted. Old cache versions are retained. A signed release or runtime hash verification is not implemented. Use the release validator and trusted HTTPS delivery.

## Closed-test gate

- Day 1 is the only existing published lesson checked here. Await approved Days 2–6, Day 7 assessment, standalone conversation and listening exercise, and final categories and media. Do not use templates as educational content.
- Verify the final Android build with real staging content, English and Arabic, microphone permission, playback, airplane mode, cold launch, upgrade, saved progress and low-memory navigation. Check the Play Console account's current testing, signing, privacy and data disclosure requirements before submitting.
- Appwrite's existing session foundation stays separate from R2. Interactive sign-in and cross-device user-data sync were not completed in this content task. Decide whether the pilot is guest-only before advertising account features.
- Confirm release configuration, version code, signing and build-time public environment. No Android bundle was generated or submitted here. Leave AdMob implementation and consent verification for the final preparation stage.
