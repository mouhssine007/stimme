# ADMOB_PLACEMENTS (Phase 6)

Flags: `bannerAds` off until verified; `rewardedAds`, `interstitialAds`, `appOpenAds` off. Test ads only in development. Planned package: `react-native-google-mobile-ads` (17.6.0 supports RN ≥ 0.86, so Expo SDK 58), with its UMP API; requires a development build.

| Placement | Type | Status |
|---|---|---|
| Home, at a section boundary | Adaptive banner | Planned |
| Grammar / Vocabulary / Speaking / Listening library lists | Optional adaptive banner | Planned, decide per screen |

Never on: splash, onboarding, auth, Fritz welcome, active lessons/exercises, recording, flashcard review, weekly assessments, dictionary sheet, account deletion. No App Open ads. Container collapses on no-fill. UMP consent + privacy options entry in Settings.
