# STIMME V1 (A1 Edition): Phase 0 report (revised)

Revised 2026-12-12 against the corrected 37-section `docs/STIMME_V1_SPEC.md` and `docs/linguvera-stimme-a1-day-001.json`. This replaces the first report, which was based on an 8-line placeholder spec.

## 1. Repository audit (spec §33, Phase 0)
| Item | Finding |
|---|---|
| Existing repository | No app code; only the spec, the Day 1 JSON, 7 design boards and local env files. Not a git repository. |
| Expo version / dependencies | None before this work. Toolchain: Node 24.18, npm 11.16, Expo CLI 58, OpenJDK 21, Android SDK present. |
| Navigation, screens, backend integration | None existed. |
| Assets | None usable. Boards are composites (≈1.5k px) and must not be cropped (ASSET_MANIFEST). |
| JSON content | Day 1 only (`a1-day-001`, schema 1.0.0, 120 min, EN + AR complete). Audio is TTS script only. |
| Git | Initialized on `main` in this pass; `.env` verified ignored. |
| Spec copies | `docs/STIMME_V1_SPEC.md` is canonical; the root `STIMME_V1_SPEC.md` is the old 8-line text, kept until you approve removing it (D-18). |

## 2. Compatibility verification
| Package | Version | Verified |
|---|---|---|
| Expo SDK | 58.1.3 (React Native 0.88.2, React 19.3.0) | Current stable `latest` on npm |
| react-native-appwrite | 4.0.0 (Dec 2026) | Peer `expo >= 52`, RN `>=0.76.7 <1`; targets Appwrite Cloud server 2.7.x; TablesDB API present; ships a native cookie module, so it needs a **development build** (not Expo Go). Optional peers (notifications, tcp-socket, background-actions) not needed. Expo Doctor flags it "untested on New Architecture" in React Native Directory: to verify on the first device build. |
| react-native-google-mobile-ads | 17.6.0 | Peer RN `>= 0.86` → compatible with SDK 58 (install in Phase 6) |
| Expo modules (router, sqlite, file-system, secure-store, audio, localization, font, image, splash-screen) | 58.x | Installed with `npx expo install` |
| zustand 5, zod 4, i18next 27, react-i18next 18 | — | Installed; typecheck and tests pass |

## 3. Architecture (final)
Offline-first: UI → repositories (`src/repositories/types.ts`) → SQLite/FileSystem locally, Appwrite for user data, R2 for shared content. Guest mode works with no backend configured. Structure follows spec §10 (`app/` routes, `src/` code, `content/bootstrap/` starter content). Details: `SQLITE_SCHEMA.md`, `APPWRITE_SCHEMA.md`, `R2_STORAGE_STRUCTURE.md`, `CONTENT_SCHEMA.md`.

## 4. Scope (spec §6, confirmed)
In: splash, 3-screen onboarding, EN/AR (RTL), guest mode, optional auth, Fritz (6 states), Home, A1 Heidelberg map (70 days), lessons, grammar, vocabulary, dictionary sheet, saved words, flashcards + SRS, listening, speaking + shadowing + recording, reading/writing, weekly assessments, progress, profile/settings, AdMob banners + UMP, offline, account deletion, loading/empty/error states.
Out: A2–B2, full Goethe B2, Stories, Ausbildung, Career, Top-Thema, AI chatbot, social, leaderboards, subscriptions, complex gamification, push notifications.

Screen inventory: `SCREEN_INVENTORY.md`. Navigation: `NAVIGATION_MAP.md`.

## 5. Required assets and configuration
Full list with exact sizes, formats and placements: **`ASSET_MANIFEST.md`** (branding 9, Fritz 6, watercolor scenes 6, category art 10, icons, audio). Configuration still needed: `IMPLEMENTATION_STATUS.md` → Required credentials.

## 6. Genuine blockers
None block Phases 1–2. Blockers for later phases:
1. **Content**: only Day 1 exists. Closed Testing needs days 2–7 (6 lessons + 1 weekly assessment), and the weekly assessment JSON format is not defined yet (CONTENT_SCHEMA gap 4).
2. **Audio**: no recorded German audio; listening and shadowing need either recordings (preferred) or approved device TTS.
3. **Art**: no production illustrations; placeholders are not allowed in the release (spec §6), so Phase 2 screens will use token-based layouts until art arrives.
4. **Appwrite console**: register the Android/Apple platform `com.stimme.mrlazarus`; create the database in Phase 5; new admin key still empty in `.env`.
5. **R2**: bucket, public domain and keys (not blocking; bundled content is used meanwhile).
6. **Icon set decision** (D-09), needed at the start of Phase 2.

## 7. Phases
0 Audit ✅ · 1 Foundation ✅ (see IMPLEMENTATION_STATUS) · 2 Entry and Home · 3 Core A1 learning · 4 Practice modules · 5 Assessment and account · 6 Monetization and quality · 7 Closed Testing RC. Each phase ends with checks and a git checkpoint.
