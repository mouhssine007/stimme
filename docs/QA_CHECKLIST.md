# QA_CHECKLIST

| Check | Command | Last result |
|---|---|---|
| TypeScript | `npm run typecheck` | ✅ 2026-12-12 |
| ESLint | `npm run lint` | ✅ 2026-12-12 |
| Unit tests | `npm test` | ✅ 21/21 2026-12-12 |
| Content schema validation | `npm test -- content` | ✅ Day 1 |
| Expo Doctor | `npm run doctor` | ⚠️ 1 warning (Appwrite SDK New Architecture metadata) |
| Android JS bundle | `npx expo export --platform android` | ✅ |
| Android development build on device | `npx expo run:android` / EAS | ⏳ Phase 2 |
| Navigation tests | — | ⏳ Phase 2 |
| Localization coverage (EN/AR key parity) | — | ⏳ add script in Phase 2 |
| RTL visual review on device | — | ⏳ Phase 2 |
| Progress persistence, migration upgrade tests | — | ⏳ Phase 3 |
| Auth, sync | — | ⏳ Phase 5 |
| Audio playback, recording | — | ⏳ Phase 4 |
| Ad consent | — | ⏳ Phase 6 |

Never mark a check passed without running it.
