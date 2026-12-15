# Arabic localization and RTL audit

Date: 2026-12-15. Evidence is split: **Automated** (scripts and jest), **Code review**, **Device** (not performed, see section 7).

## 1. Method
- Compared every key of `src/localization/en/common.json` and `ar/common.json`, including placeholders.
- Compared the second label system (`libraryLabels.ts`, `listenCopy`, `engineLabels`).
- Scanned all screens for hardcoded English (JSX text, `accessibilityLabel`, `placeholder`, `label`, `title`, `Alert` text).
- Scanned every published or staged content file for English/Arabic pairs (missing, empty, copied English, Arabic without Arabic script).
- Compared Arabic terms with the approved glossary.
- Reviewed the RTL setup and physical left/right styles.

## 2. Translation issues found and corrected

| Where | Was | Now | Why |
|-------|-----|-----|-----|
| `home.shadowCard`, `libraryLabels.shadowing`, `speak.subtitle` | الترديد / الترديد المتزامن / تكرار بالمحاكاة (three different terms) | المحاكاة الصوتية | Glossary, one term everywhere |
| `browse.cards`, `engine.front`, `libraryLabels.flashcards/add/remove` | بطاقات المراجعة / بطاقات التذكّر | البطاقات التعليمية | Glossary for Flashcards |
| `home.continueTitle` | تابع التعلّم | متابعة التعلّم | Glossary |
| `profile.statsTitle` | تقدّمك في التعلّم | تقدّم التعلّم | Glossary |
| `engine.reviewed` | البطاقات المراجعة | البطاقات المُراجَعة | Grammar (passive participle) |
| `engine.notAssessedHint` | الكتابة والتحدث | الكتابة والمحادثة | Glossary (Speaking = المحادثة) |
| Minutes, days and due-card strings | `{{count}} دقيقة` for every number ("5 دقيقة") | CLDR plural forms: دقيقة واحدة، دقيقتان، 3–10 دقائق، 11+ دقيقة (same for days and due cards) | Correct Arabic number agreement |

`review cards` (`practice.cards`) was left as بطاقات المراجعة: it names review sessions, not Flashcards.
Already correct and kept: Vocabulary, Grammar, Pronunciation, Listening, Reading, Speaking, Writing, Podcast, Stories, Spaced repetition, Daily goal, Weekly assessment, "Watch an ad to unlock" (شاهد إعلانًا لفتح المحتوى), "Unlock for 24 hours" (فتح المحتوى لمدة 24 ساعة).

## 3. Missing translations
- Interface: **none**. 511 keys in both files, no missing or extra keys, no empty values, every placeholder matches. The only Arabic value without Arabic script is the brand name `STIMME`.
- Hardcoded English labels: **none** found. Two intentional exceptions: the brand accessibility label on the cover and the name "Fritz".
- Known gap: `Assessment.tsx` builds "N questions" and "N tasks" by string replacement from `engineLabels`, so those two labels keep the simple Arabic form (for example "1 أسئلة"). It is a small grammar imperfection, not a missing translation. Fixing it needs moving that screen to i18next plurals; left for approval.

## 4. Educational content verification
Scanned 2,500+ English/Arabic pairs with a script (`en` and `ar` fields).

| Content | Pairs | Missing / empty / copied English |
|---------|-------|---------------------------------|
| Bundled Day 1 (`content/bootstrap`) | 169 | 0 |
| Week 1 candidate, days 1–7 (unpublished, not modified) | 1,748 | 0 |
| Story 001 (staged, test root) | 287 | 0 |
| Podcast v3 | 69 | 0 |
| Café conversation | 220 | 0 |

The scan also flagged 5 + 56 + 1 + 3 items "Arabic mixes Latin words" or "no Arabic script". All are intentional: German examples quoted inside Arabic explanations (for example «Ist hier noch frei?»), German answer keys (`Name → Sara`) and the direction marker `rtl`. German is never replaced by Arabic.
Meaning check against the German: I re-read the story and café translations when they were written, and the scan confirms every German unit has an Arabic partner. I did **not** do a full line-by-line linguistic review of all 1,748 Week 1 pairs in this pass; that needs a native Arabic educator's sign-off before Week 1 is published.
New content: the existing zod schemas already require `en` and `ar` for every localized field, so a feed missing Arabic fails validation and the last valid version stays. A new automated test checks the bundled lesson pairs.

## 5. RTL review (code)
- Direction is applied natively (`I18nManager.allowRTL / forceRTL`, `swapLeftAndRightInRTL`), and the language is read synchronously before first render. Changing the language restarts the JS bundle once, as React Native requires. SQLite, rewarded unlocks, playback positions and cached content are not touched by the switch.
- Layouts use logical properties (`start`, `end`, `marginStart`). Physical `left`/`right` appear only on symmetric full-width overlays (hero scrims, scene images), which look identical in both directions.
- Back arrows are mirrored with `scaleX: -1` in Arabic where an icon is used. German text uses `GermanText` and stays left-to-right inside Arabic screens.
- Arabic numerals: the UI uses Western digits consistently (for example اليوم 3 من 70), including durations and progress.
- No RTL layout defects were found by code review. **Not confirmed on screen**, see section 7.

## 6. Automated results
- `npx jest`: 21 suites, 227 tests passed (29 in `localization.test.ts`).
- New tests: glossary terms, library label parity and terms, Arabic script in every Arabic string, no hardcoded English labels in screens, bundled content has Arabic for every pair, Arabic plural agreement (1, 2, 3–10, 11+), English interpolation.
- Existing parity tests (`homeDiscovery`, `a1Course`) now ignore the Arabic plural suffix keys.
- `npx tsc --noEmit` 0 errors, `npx expo lint` clean.

## 7. Device verification (Galaxy A12, Android 12, dev build, Arabic interface)
Performed on 2026-12-15 by screenshot after the owner switched the phone to Arabic. Screens seen: Stories detail, Home, Learn map, Speak, Listen, Profile, and the rewarded-ad confirmation dialog.
- Layout is mirrored everywhere: titles, back arrows, chevrons and stat cards run right to left; the tab bar order is reversed (Home on the right). German titles and words stay left-to-right and are not reversed. Numbers, durations and percentages read correctly.
- Arabic text rendered without clipping on all screens above.
- **RTL defect found and fixed:** on Listen, the "STIMME" brand sat under the hero picture in Arabic. It is now right-aligned, clear of the picture (re-checked on the phone).
- The rewarded dialog appears in Arabic before the podcast opens (title in German, message فتح المحتوى لمدة 24 ساعة, buttons رجوع and شاهد إعلانًا لفتح المحتوى). I pressed Back; I did not play the ad in Arabic.
- Not seen on screen: a lesson, Vocabulary, Grammar tables, Sound Lab, conversations and shadowing detail, Settings, onboarding, assessments, Fritz messages, offline Arabic, restart in Arabic, language switch back to English. Those remain unverified.
- The Android dev menu button overlaps one row on Profile; it exists only in development builds.
Google's consent and ad interfaces were not modified; they follow the device language through the SDK.

## 8. Remaining limitations
1. Native Arabic educator review of Week 1 and the stories is still recommended before publication.
2. `Assessment.tsx` question/task counts use the generic plural form.
3. Device checks listed as unseen in section 7.
