# Day 1 audio handoff

No audio or URLs are supplied. `PLACEHOLDER_AUDIO` is a documentation marker. Produce the approved German scripts externally, then replace each marker with the actual media path or remove the optional field. Do not leave an unplayable listening or dictation question.

## Delivery contract

- All playable fields below accept a nonempty string. Prefer an unencoded R2 key under `audio/a1/day-001/<file>` as described in `docs/R2_STORAGE_STRUCTURE.md`. `VoiceManager.resolve` adds `EXPO_PUBLIC_CONTENT_BASE_URL` and encodes each segment. Avoid empty segments, dot segments, colons, percent signs, question marks and backslashes. Absolute HTTPS references also work. No lesson-relative resolution or local asset registration by name.
- Remote key and device cache path correspond directly for relative references. The cache is `Paths.document/audio/a1/day-001/<file>`. Absolute HTTPS references map to `Paths.document/audio/remote/<hash>.<ext>`. Existing local files win. Change the key when bytes change. A new lesson version alone does not refresh cached audio.
- MP3 with MIME `audio/mpeg` is the existing storage convention. The absolute URL cache recognizes mp3, wav, m4a, ogg and aac suffixes, defaulting to mp3. This is filename handling only. Zod does not verify codecs, sample rate, loudness, MIME or device decoding. Test the final encode on Android and iOS.
- No naming rule is enforced. Below are suggested filenames under the shared folder, never assigned URLs. Use stable ASCII IDs, unique across the lesson, and zero-padded indices for children without IDs. Add a revision suffix for changed files. The template includes no real speaker, duration, voice settings or cue boundaries.
- Unless explicitly indicated, there is no duration, transcript, speaker or timing property beyond the text identified in the table. Duration comes from the player. `learning.mastery.durationSeconds` times the whole assessment. It does not describe a recording.

## Field inventory

Paths below start inside `learning` except the two legacy rows. The same Task and Question types are reused in assessment. A row with a task ID applies to its exam counterpart using the exam task's own ID.

|Path|Identifier and suggested filename|Script, speakers and playback|
|---|---|---|
|`sounds[].audio`|sound.id • sound-{id}.mp3|target, compact and full practice player|
|`sounds[].contrastAudio`|sound.id • contrast-{id}.mp3|contrast, compact player|
|`sounds[].words[].audio`|sound.id and position • sound-{id}-word-{nn}.mp3|word.de, compact|
|`words[].audio`|word.id • word-{id}.mp3|article if applicable plus de, compact in vocabulary and reading word list|
|`tracks[].audio`|track.id • track-{id}.mp3|transcript.de, optional speakers[] and cues[], full player on audio tab and timed transcript when cues exist|
|`passages[].audio`|passage.id • passage-{id}.mp3|ordered paragraphs[].de, full player, no paragraph timings|
|`speaking.audio`, `mastery.speaking.audio`|task.id • speaking-{id}.mp3|whole model or prompt agreed with producer, full player in practice. No transcript link enforced|
|`speaking.lines[].audio`, `mastery.speaking.lines[].audio`|task.id and position • speaking-{id}-line-{nn}.mp3|line.de, line.speaker, compact role-play player when line is shown. Do not rely on role-play during an exam|
|`writing.audio`, `mastery.writing.audio`|task.id • writing-{id}.mp3|accepted by Task, no Notebook player|
|`writing.lines[].audio`, `mastery.writing.lines[].audio`|task.id and position • writing-{id}-line-{nn}.mp3|line.de and speaker accepted, no Notebook playback|
|`practice[].audio`, `tracks[].questions[].audio`, `mastery.questions[].audio`|question.id • question-{id}.mp3|full player. No dedicated transcript or speaker. de is visible context, so keep dictation solutions out of it. Required for listening and dictation types|
|`reviews[].audio`|review.id • review-{id}.mp3|de, compact review player|
|Root `listening[].audio.url` with type file|listening.id • listening-{id}.mp3|transcript.de, optional positive audio.durationSeconds, full module player or guided play button|
|Root `listening[].audio.text` with type tts|listening.id • no file until produced|locale and text required. Script and transcript only. No synthesized playback, filename, URL or duration|

`localization.audioLanguage`, `audioStatus` and `integrationStatus` are metadata. Examples, grammar blocks, legacy dialogue, legacy flashcards and individual reading paragraphs have no standalone audio property. No lesson field configures Google AI Studio voices, gender, character voice assignment or generation prompts. Keep those production notes outside the JSON.

## Timing and review

`tracks[].cues[]` accepts `{start,end,de,speaker?}` in seconds. Start must be nonnegative, end positive. Manually verify start < end, ascending nonoverlapping intervals, final end within measured duration and consistency with transcript and speaker labels. The timed transcript highlights start inclusive to end exclusive. It does not automatically loop a sentence. Provide a translated transcript separately for the selected support language.

`src/components/journey/AudioTools.tsx` provides compact play/pause or full play/pause, restart, seek and 1×, 0.75× and 0.5× playback. Repetition is manual. No per-item repeat count or automatic shadowing delay. `src/features/fritz/VoiceManager.ts` coordinates playback and downloads on demand. Verify first play online, repeat offline, pause, restart, failure state and cue alignment. Learner recordings are local responses, separate from curriculum media. Fritz voice lines and UI effects are also outside the lesson schema.
