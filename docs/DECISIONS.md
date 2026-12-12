# DECISIONS

Approved decisions are marked **Approved** (from Soufiane). Reversible technical defaults chosen during implementation are marked **Default** and can be changed.

| ID | Date | Decision | Status |
|---|---|---|---|
| D-01 | 2026-12-12 | React Native + Expo managed workflow + TypeScript strict + Expo Router | Approved |
| D-02 | 2026-12-12 | Appwrite Cloud (`https://fra.cloud.appwrite.io/v1`, project `6b1d6c25000ad7d1e230`) for auth and user data only | Approved |
| D-03 | 2026-12-12 | Cloudflare R2 for shared educational JSON, audio and illustrations | Approved |
| D-04 | 2026-12-12 | Expo SQLite offline-first; guest mode with optional authentication | Approved |
| D-05 | 2026-12-12 | Six tabs: Home, Learn, Speak, Listen, Library, Profile | Approved |
| D-06 | 2026-12-12 | Exactly three onboarding screens; English + Arabic RTL; German content always LTR | Approved |
| D-07 | 2026-12-12 | Included: speaking/shadowing/recording, weekly assessments, AdMob adaptive banners + UMP, six Fritz states. Excluded: Stories, A2–B2, Career, Ausbildung, advanced Goethe | Approved |
| D-08 | 2026-12-12 | App identifier `com.stimme.mrlazarus` (Android package and iOS bundle ID) | Approved |
| D-09 | 2026-12-12 | Icon set: not chosen yet. Default proposal for Phase 2: a licensed open-source outline set (e.g. Lucide via `react-native-svg`) restyled to tokens, until custom icons exist | Pending (Phase 2) |
| D-10 | 2026-12-12 | Expo SDK **58** (expo 58.1.3, React Native 0.88.2, React 19.3.0), the current stable SDK; packages installed with `npx expo install` | Default |
| D-11 | 2026-12-12 | `react-native-appwrite` **4.0.0** (targets Appwrite Cloud server 2.7.x, supports Expo ≥ 52, uses the **TablesDB** API). It ships a native module, so the app runs in a **development build**, not Expo Go | Default |
| D-12 | 2026-12-12 | Editorial serif = **Cormorant Garamond** (spec's first suggestion; the boards' Playfair Display is superseded); UI = Inter; Arabic = Noto Sans Arabic. All OFL 1.1 | Default |
| D-13 | 2026-12-12 | Routes in root `app/`, code in `src/` (spec §10 layout), path alias `@/*` → `src/*` | Default |
| D-14 | 2026-12-12 | Interface language persisted in expo-sqlite's synchronous kv-store (needed before first render to apply RTL); switching LTR↔RTL reloads the app after a confirmation | Default |
| D-15 | 2026-12-12 | Vocabulary/flashcard IDs derived deterministically from German text (`de:<slug>`, `fc:<slug>:<meaning>`) because the v1.0.0 JSON has no IDs. Recommend explicit IDs in future content (CONTENT_SCHEMA §Gaps) | Default |
| D-16 | 2026-12-12 | Feature flags start **off** for every module not yet implemented and verified (spec §29: "only enable after implementation") | Default |
| D-17 | 2026-12-12 | Appwrite admin API key and R2 secrets live only in the local `.env` for developer scripts; app code reads only `EXPO_PUBLIC_*` | Approved |
| D-18 | 2026-12-12 | `docs/STIMME_V1_SPEC.md` is the canonical spec. The root `STIMME_V1_SPEC.md` is the older 8-line instruction text; kept untouched until Soufiane approves removing or replacing it | Pending approval |
