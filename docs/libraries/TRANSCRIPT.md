# Verified transcripts

Podcasts and assisted listening keep the required full transcript with de, en and ar strings. Use the existing cues array only for measured media times. Set timingsVerified to true on the episode after reviewing the entire alignment against the final encoded file. Alternatively mark every sentence verified individually. A false episode flag disables synchronization. Missing verification leaves the full transcript readable without seeking or highlighting.

Each cue takes start and end in seconds and de for the exact German sentence. Supply a stable id, preferably unchanged across edits, and optional speakerId or speaker. Use en and ar for sentence translations. If any translation in the selected language is unavailable the player shows the complete translation below the transcript instead of aligning it by guesswork.

Intervals include the start and exclude the end. Keep them in playback order without overlaps, within durationSeconds. Silence may separate sentences. Never scale timing values for playback speed. A changed audio cut needs a fresh alignment review.

Optional words contain de, start, end and optional id. Use absolute seconds within the enclosing sentence. The renderer currently highlights sentences only.

The reusable Track transcript prop accepts text (the full transcript), cues and timingsVerified. Story and shadowing providers can adopt this interface when they have verified alignment. No recording or translation service is called.
