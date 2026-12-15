# STIMME final release audit

Date: 2026-12-15. Scope: finish the existing app, fix confirmed problems only, no redesign, no new features.
Evidence levels are kept apart on purpose: **Automated** (jest, tsc, lint), **Device** (Galaxy A12, Android 12, dev build, Google test ads) and **Not verified**.

## 1. Confirmed issues and what was done

| # | Issue | Evidence | Status |
|---|-------|----------|--------|
| 1 | Rewarded unlock lived inside the content (internal unlock screen with its own button) and only stories were gated at the cover. | Code read; user report. | **Fixed.** One shared check (`src/components/ads/gate.ts`, `requestAccess`) now runs before any content opens. The internal gate screen was removed. |
| 2 | "Watch an ad" failed with "try again later" right after the confirmation dialog closed. | Device: rewarded ad had loaded (`rewarded.stories.loaded`), but the app checked window focus too early. | **Fixed.** `VoiceManager.whenAvailable()` waits for focus; the story opens straight after the earned reward. Device: ad played, "Reward granted", cover turned "Unlocked · 24:00", story opened. |
| 3 | Screen-off audio had been disabled by Codex (`enableBackgroundPlayback:false`) and its VoiceManager rewrite stopped all audio on background. | Code read, `docs/AUDIO_BACKGROUND_PLAYBACK.md`. | **Fixed in code, tested by unit tests.** Device test of screen-off playback is **not done** (see section 5). |
| 4 | 3 lint errors and 5 warnings in the AdMob files (setState in effect, impure render call). | `npx expo lint`. | **Fixed.** Lint is clean. |
| 5 | Remote JSON had a 10 s timeout but no retry, no `Retry-After`, no jitter, and two duplicate fetch helpers. | Code read. | **Fixed.** One helper, `src/services/net/fetchJson.ts`, used by both the library feeds and the lesson/manifest repository. |
| 6 | A lesson and its vocabulary-index rows were written without a transaction. | Code read. | **Fixed.** `cacheLesson` writes in one `withTransactionAsync`. |
| 7 | A failed Fritz/audio download could leave a `.part` file. | Code read. | **Fixed.** The partial file is deleted on failure. |

## 2. Rewarded access control

- Gated: stories, podcasts (`format: podcast`), conversations, standalone shadowing. Never gated: curriculum lessons and exercises, vocabulary, assisted audio.
- Lock badge on the library cover or row (`LockBadge`): story covers, podcast rows, conversation and shadowing rows. Podcast, conversation and shadowing rows use an icon-only badge so it fits.
- Flow: tap, rewarded-ad confirmation, voluntary accept, SDK earned reward, ad closes, content opens, unlocked for 24 hours (stored in SQLite as `ads:access:<kind>:<id>`).
- Entry points that call the same check: story cards, library rows, podcast play buttons, the Shadowing hero button, the next/previous episode stepper, Home Story / Podcast / Shadowing shortcuts (Home asks before navigating; the shelf checks again so a forged link cannot bypass it).
- One reward unlocks the whole item (all chapters, all tabs of a conversation).
- Duplicate reward callbacks: the earned callback is consumed once; `earn` shares one in-flight grant per item.
- Automated: `__tests__/rewardAccess.test.ts` (gating matrix, free content passes, unlocked content passes after restart, locked content does not open without a loaded ad, one prompt for repeated taps, a single 24-hour grant) and `__tests__/adsPolicy.test.ts` (expiry, renewal, caps).
- Device: story flow verified end to end (above). Podcast, conversation, shadowing and the Home shortcuts after this refactor are **not yet tapped through on the phone**.

## 3. Audio lifecycle

Existing single manager: `VoiceManager` (one player, a token that cancels stale async work, `claimMedia` / `releaseMedia`, `setFullscreenAd`). Story and podcast tracks ask for background mode only while they own the audio.

- Stops on Back, tab switch (navigation `blur`), leaving the screen, and before any fullscreen ad. It never resumes after an ad.
- Pending playback requests are cancelled by the token; rapid taps replace, they do not stack. Fritz cannot start while educational media owns the channel.
- Lock-screen controls use `player.setActiveForLockScreen`. The manifest has `AudioControlsService`, `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_MEDIA_PLAYBACK`.
- Position is saved on pause, stop, seek and leave, not per frame, and restored without auto-play.
- Automated: `__tests__/audioLifecycle.test.ts` (background owner survives blur and background but stops on a fullscreen ad, normal owners stop, background mode restored, recording never gets background mode).
- **Not verified on device:** screen-off playback beyond 3 minutes, stop on Back and tab switch with real audio, stop before a fullscreen ad, incoming call, audio focus loss, Bluetooth disconnect, headphone removal. These rely on `expo-audio` and Android behaviour and are listed as owed tests.
- Limitation, documented not worked around: AppState cannot tell a locked screen from the app going to the background. The design therefore does not try. Background audio is allowed only for stories and podcasts, and everything else stops.

## 4. Data retrieval and offline behaviour

Architecture kept: bundled content, SQLite cache, content repository, Cloudflare R2, UI.
- Library feeds: cached feed shown first, `latest.json` checked (at most once a minute per stream), pages downloaded only when `version` increases, every page validated with zod before the cache is replaced. A corrupt cache entry is ignored and refetched. A failed refresh keeps the previous content.
- Lessons: cache, then bundled, then R2. The manifest is switched only after the staged lessons validate (last known good is kept).
- Retry policy (new, shared): up to 3 attempts, exponential backoff with full jitter, `Retry-After` honoured and capped at 6 s, 408/429/5xx and network errors retried, other 4xx never, caller abort stops at once. Automated in `__tests__/fetchJson.test.ts`.
- Audio files: downloaded on first use into the document directory, one download per file at a time, 18 s timeout, no bulk download at startup.
- Not implemented, on purpose: ETag/If-None-Match (the `latest.json` check is tiny and the version compare already avoids repeat downloads), a podcast/story audio disk cache (they stream from R2; adding a cache would be a new feature), cache size eviction (the audio cache is small, 19 MB on the test phone).

## 5. Ads

All five formats are in the existing `manager.ts`. Reviewed, no change needed:
- Test IDs only in development; production reads `app.config.js` (`STIMME_AD_MODE=production` needs real IDs and fails the build without them).
- UMP consent gathered before the SDK starts; privacy options appear on the Profile screen when required.
- One fullscreen slot at a time (`active`), audio and Fritz stopped before showing, no auto-resume, App Open is skipped while an ad was just shown (180 s gap shared by all fullscreen ads), App Open only after the 3rd session with a 4 h cooldown, interstitial 8 per day, 2 actions between ads.
- A failed or missing ad never blocks startup or navigation (the preload is fire and forget; failures only set a flag).
- Device: Home and Stories native ads, the story-detail adaptive banner and the rewarded test ad all displayed; the AdMob native validator reported "No implementation issues found". Interstitial and App Open on device: **not verified**.
- Open policy items: real production App ID and unit IDs (not provided, never invented), `app-ads.txt` on the developer website, UMP message configured in the AdMob dashboard, Play Console advertising ID and Data safety declarations.

## 6. Database

- WAL mode on, foreign keys on, versioned migrations that only add structures, transactions for practice, preferences and now lessons. Existing tests cover migrations and practice storage.
- Rewarded grants and ad counters are small JSON rows in `learning_records`. Audio and images stay outside SQLite.
- Not done: an upgrade test from an old installed app version beyond the existing migration unit test.

## 7. Security and privacy

- Only the public `r2.dev` base URL is in the app. `.env` and `staging/**/.env.tts` are git-ignored; no keys found in tracked source (only variable names in `.env.example` and staging scripts that read them from the environment).
- Remote content must be HTTPS (checked for lessons), validated by zod, and never executed.
- Android permissions in the generated manifest: INTERNET, VIBRATE, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS, FOREGROUND_SERVICE, FOREGROUND_SERVICE_MEDIA_PLAYBACK, SYSTEM_ALERT_WINDOW (dev build only), storage (dev build). Microphone, touchscreen and portrait features are `required="false"`.
- Console logging: only configuration and Appwrite ping messages, no personal data.

## 8. Performance (measured on the dev build, Galaxy A12)

| Measure | Result |
|---------|--------|
| App memory with the app in use (dev build with Metro) | 798 MB PSS total (Java heap 34 MB, native heap 268 MB, graphics 81 MB). A dev build is not representative of release. |
| Audio cache on disk | 19 MB (`files`) |
| Image and ad cache | 92 MB (`cache`) |
| SQLite database | 0.6 MB |

**Not measured:** cold and warm startup, time to interactive Home, audio start latency, duplicate request counts, before and after comparisons. Measuring cold start needs the app force-stopped, which would interrupt the phone while it is in use. No numbers are claimed.

## 9. Checks run

- `npx tsc --noEmit`: 0 errors.
- `npx expo lint`: clean.
- `npx jest`: 22 suites, 201 tests passed.
- `npx expo-doctor`: 19 of 20 checks pass. The one failure is the React Native Directory note that `react-native-appwrite` is untested on the New Architecture (pre-existing).
- Content checks: `node staging/story001/check-release.cjs` passes (65 words, 1 story, 22 media files). `scripts/validate-libraries.cjs` still rejects the podcast v3 staging folder because that folder has no vocabulary feed and café word paths use `audio/a1/...`; this is the known limit of that script, not a data fault, and v3 was verified file by file when published.
- Android development build: built and installed earlier today (BUILD SUCCESSFUL, 10 min 40 s). Only JavaScript changed afterwards, so no native rebuild was needed for these fixes.

## 10. Files changed in this pass

Ads and access: `src/components/ads/gate.ts` (new), `access.tsx` (new), `StoryCover.tsx`, `PrivacyOptions.tsx` (was `RewardGate.tsx`), `AdBannerSlot.tsx`, `manager.ts`; wiring in `ContentShelf.tsx`, `ListenHome.tsx`, `HomeDiscovery.tsx`, `LibraryDetail.tsx`, `LessonOverviewScreen.tsx`, `app/(tabs)/profile.tsx`.
Audio: `src/features/fritz/VoiceManager.ts`, `src/components/journey/AudioTools.tsx`, `app.json` (background playback enabled).
Network and data: `src/services/net/fetchJson.ts` (new), `src/repositories/libraries.ts`, `src/services/content/contentRepository.ts`.
Tests: `__tests__/fetchJson.test.ts`, `__tests__/rewardAccess.test.ts`, `__tests__/audioLifecycle.test.ts`, `__tests__/contentRepository.test.ts`.

## 11. Official references

Pointers for the engineering decisions; the pages themselves were not re-fetched in this final pass:
- Expo Audio (`setActiveForLockScreen`, background playback plugin option): docs.expo.dev/versions/v58.0.0/sdk/audio
- Expo SQLite, FileSystem: docs.expo.dev/versions/v58.0.0/sdk/sqlite, `/filesystem`
- React Native Google Mobile Ads: docs.page/invertase/react-native-google-mobile-ads
- AdMob UMP and policies: developers.google.com/admob/android/privacy, support.google.com/admob/answer/6128543
- Android foreground service types and media playback: developer.android.com/develop/background-work/services/fgs/service-types
- Google Play foreground service declaration: support.google.com/googleplay/android-developer/answer/13392821
- Cloudflare R2 public buckets and conditional requests: developers.cloudflare.com/r2

## 12. Remaining blockers and readiness

Blockers before any Play release:
1. Real AdMob App ID and ad unit IDs, supplied by the owner.
2. `app-ads.txt` on the developer website, UMP message in the AdMob dashboard.
3. Play Console: foreground service (media playback) declaration, advertising ID declaration, Data safety form.
4. Device tests still owed: screen-off audio, audio stop on Back / tab switch / before an ad, interstitial and App Open, podcast / conversation / shadowing / Home unlock flows after this refactor, offline start with cached content, restart persistence of unlocks, Arabic RTL pass, call / Bluetooth / headphone interruptions.
5. Startup and responsiveness measurements.

**APK readiness:** the debug APK runs on the test phone with Google test ads. A release APK was not built.
**AAB readiness:** not generated, as instructed. It must not be built until the blockers above are cleared and the owner approves.

## 13. Arabic localization and RTL (summary, details in `docs/ARABIC_LOCALIZATION_AUDIT.md`)

- Interface: 511 keys in English and Arabic, no gaps, placeholders match. Glossary terms corrected (shadowing, flashcards, continue learning, learning progress, speaking). Arabic plural forms added for minutes, days and due cards.
- Content: 2,500+ English/Arabic pairs scanned across bundled Day 1, Week 1 candidate, Story 001, Podcast v3 and the café conversation: no missing, empty or copied-English translations. German stays German.
- Automated: 227 tests pass, including new glossary, hardcoded-string, content and plural tests.
- Device (Arabic mode, Galaxy A12): Stories detail, Home, Learn, Speak, Listen, Profile and the Arabic rewarded dialog looked correct; one RTL overlap on Listen (brand over the hero picture) was fixed and re-checked. **Not verified on device:** lessons, Vocabulary, Grammar tables, Sound Lab, conversation and shadowing detail, restart and offline in Arabic. Native Arabic review of Week 1 is still recommended.

## 14. Publication-driven curriculum visibility

- The Learn overview, the map and the week screen show only weeks that have at least one published day, and inside a week only published days (`visibleWeeks` in `src/features/curriculum/journey.ts`). Unpublished weeks and days, drafts, "Coming soon" labels, and empty module or assessment rows are no longer rendered. The 70-day structure, schemas and routes are unchanged (`buildJourney` still returns 10 weeks of 7 days; the "of 70 days" goal is kept).
- A published day that is locked by an earlier lesson stays visible and locked; an unpublished day is hidden. These are different states.
- Opening a week that is not published (deep link) goes back to the map.
- Discovery without a rebuild: the app reads the R2 manifest (cached in SQLite, refreshed in the background). A manifest that lists Week 2 now makes the app download and validate every published lesson of every week before the manifest is adopted; if any lesson is invalid or the download fails, the previous manifest and weeks stay (all-or-nothing), progress is untouched, and the next refresh retries.
- Stories, Podcasts, Conversations and Shadowing were already publication-driven: only published feed items are listed, and an empty library shows the honest "Nothing published yet" message with no fake cards. Exam preparation is curriculum Week 10 and follows the same rule.
- Automated: 6 new journey tests (nothing published, only Week 1, Week 2 appears from the manifest alone with no duplicates, locked vs unpublished, drafts, progress kept) and 1 repository test (a newly published Week 2 appears from the manifest alone; a later invalid publication does not replace the valid manifest). 234 tests pass.
- Device: the Learn tab showed only Week 1 ("Published days · 7"), no other weeks and no placeholders. The Week 1 detail screen itself was **not** inspected on the phone.
- No remote content or manifest was published.
