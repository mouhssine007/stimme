# STIMME podcast authoring contract

Use [PODCAST_PAGE_TEMPLATE.json](PODCAST_PAGE_TEMPLATE.json) as one page containing one episode. [PODCAST_PAGE_SCHEMA.json](PODCAST_PAGE_SCHEMA.json) exports the current Zod input shapes as JSON Schema 2020-12. The root validates a page. Its `$defs` contains `episode`, `manifest` and the separate `vocabulary` entry. Zod trimming, custom refinements and cross-file rules below also apply. Unknown fields are generally stripped. Use UTF-8 JSON and omit absent optional fields instead of using null or empty strings.

**Template only.** All text, IDs, paths, the date, level, duration and intervals are structural placeholders. The only accepted publication status is `published`, even for a locally validated example. Keep this file outside published feeds until all values are replaced. Remove cues and timing flags when alignment is unavailable. No media or vocabulary records accompany the template.

## Feed layout and import

Relative to the configured content base URL, fetch `libraries/podcasts/latest.json` then `libraries/podcasts/v{version}/{page}.json` for pages 1 through pages inclusive. The manifest requires schema (integer 1), stream ("podcasts"), version (positive integer), pages (nonnegative integer), and categories (array). Each category requires id and title {en, ar}, with optional cover. Use unique category IDs. Each page is an array of 1–50 entries. All episodes must belong to the stream, reference an existing category and have unique IDs across pages. Zero pages represents an empty feed.

Keep IDs stable for bookmarks and playback progress. The record key is `podcasts:<id>`. Increment the feed version whenever content changes. The repository downloads all pages for a newer version before replacing the cached SQLite collection. It does not fetch a separate episode file on tap. Preserve older entries in each new snapshot. Stage media first, vocabulary and podcast pages next and their manifests last. Validate a populated release directory locally with `node scripts/validate-libraries.cjs <release-directory>`. Include referenced vocabulary pages and relative media files. The empty authoring template cannot pass this release check without those assets.

## Episode

All text values are trimmed and nonempty. Localized objects require both en and ar. Trilingual objects require de, en and ar. Library identifiers match `^[a-z0-9][a-z0-9_-]*$`.

| Required field | Contract |
|---|---|
| kind, format | "podcasts" and one of "podcast", "dialogues", "culture", "everyday" |
| id, category | Library IDs for episode and category |
| level | A1, A2, B1, B2, C1 or C2 |
| status, publishedAt | "published" and a UTC ISO datetime ending in Z |
| title, description | Single German title string and localized summary |
| cover, audio | One cover image and one complete recording. Each string starts with `media/` or `https://`. Relative paths resolve against the content base, not the feed folder. |
| durationSeconds | Positive number measured from the final recording |
| transcript | Full trilingual transcript, required even with cues |
| questions | At least one question. Unique question IDs per episode. |

Optional fields are featured (boolean), wordIds (library ID array defaulting to []), cues (ordered sentence array), and timingsVerified (boolean). There is no episode speaker registry, per-speaker audio track, separate slow recording, inline vocabulary array or episode-level version field.

## Synchronization and speakers

**Synchronized sentence highlighting is supported** in the Transcript tab. The existing Track player uses actual playback seconds, including after seeking or changing speed. Pausing keeps the current sentence. A gap has no active sentence. Tapping a timed row seeks to its start. The view supports auto-scroll, manual suspension, resuming, text sizing and translation visibility.

Each cue requires start (seconds ≥ 0), end (seconds > start, at most durationSeconds), and de (German sentence). The interval includes start and excludes end. The next start must be at least the previous end. Gaps are allowed. Optional fields are id, speaker, speakerId, en, ar, verified and words. Use stable unique sentence IDs. For multiple speakers alternate labels in the same cues array. The player displays speaker first, falling back to speakerId. Include speaker labels in the full transcript if they must also appear in untimed mode.

Only mark timings verified after checking them against the final audio. Episode timingsVerified=false disables all synchronization. Otherwise each cue must resolve to true via its own verified flag or the episode flag when omitted. One unverified cue disables highlighting for the entire transcript. With missing or unverified timings the player displays the ordinary full transcript. Invalid intervals fail schema validation.

Optional words are an array of {de, start, end, id?}. Use absolute seconds within the parent cue, positive lengths, sorted and nonoverlapping. Word metadata is accepted for future use. Highlighting is sentence-level today. Question, sentence and timed word IDs match `^[\\w.-]+$`.

German remains LTR. Explanations use the selected language. Arabic follows RTL. If any cue lacks the selected translation, the player displays the full translation instead of guessing individual alignments.

## Vocabulary

wordIds resolve against the independent `libraries/vocabulary/` feed. An empty array hides the Vocabulary tab. Each vocabulary entry requires kind "vocabulary", id, category, level, status, publishedAt, de, en and ar. Its category belongs to the vocabulary feed. Optional fields are featured, article (der, die, das), gender (masculine, feminine, neuter), plural, part {en, ar}, ipa, examples (trilingual array), audio and illustration. Store the bare German form in de. The app prepends article. Supply reusable stable IDs and include every referenced entry in the vocabulary snapshot.

## Comprehension and answer checking

Each question requires id, type, prompt {en, ar}, explanation {en, ar} and accepted. Optional fields are instructions {en, ar}, de, options, prompts, images, audio, illustration, skill (listening, reading, speaking, writing or language, default language), caseSensitive and ignorePunctuation (both default true). Options, prompts and images are string arrays. German answer strings are shared across interface languages.

Supported types are single, multiple, boolean, blank, blanks, matching, imageMatching, article, plural, conjugation, sentenceOrder, wordOrder, translation, listening, reading, dictation, shortAnswer, form and correction.

- accepted is a nonempty array of nonempty arrays of strings. Each inner array contains accepted alternatives for one answer slot. For multiple use one group per required selection. All selections must be distinct, order independent and complete.
- single, multiple, boolean, sentenceOrder, wordOrder, article, matching and imageMatching require options. boolean requires exactly two. Options must be unique except for ordering tasks. With options, every accepted string must be an option except for ordering.
- Ordering uses tokens joined by single spaces. Put the complete ordered response in one accepted group. Attach punctuation to the appropriate token.
- matching, form and blanks require one prompts label per accepted slot. imageMatching requires one images entry per slot.
- listening and dictation require their own audio field. A single question with skill listening can refer to the main episode without a separate clip. Shared question media fields accept nonempty strings. Use working media paths for playback. Illustration names must resolve in the existing artwork renderer.
- The engine normalizes Unicode and whitespace. Typed punctuation handling follows ignorePunctuation. Incorrect capitalization can receive distinct feedback. Podcast questions use individual QuestionCard feedback. No episode passing threshold or score weights are defined.

## Source of truth

See src/schemas/libraries.ts, src/schemas/learning.ts, src/repositories/libraries.ts, src/features/curriculum/engine.ts, src/features/curriculum/transcript.ts and src/components/journey/{LibraryDetail,AudioTools,SynchronizedTranscript,QuestionCard}.tsx.
