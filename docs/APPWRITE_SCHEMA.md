# APPWRITE_SCHEMA

Appwrite Cloud, endpoint `https://fra.cloud.appwrite.io/v1`, project `6b1d6c25000ad7d1e230`. SDK `react-native-appwrite` 4.0.0 using the **TablesDB** API (tables/rows/columns). Not created yet: schema is applied in Phase 5 by a developer-side script using the admin key from the local `.env`.

## Platforms (console, required before any app request)
Android `com.stimme.mrlazarus`, Apple `com.stimme.mrlazarus`. OAuth scheme `appwrite-callback-6b1d6c25000ad7d1e230` is already in `app.json`.

## Tables (one database, ID → `EXPO_PUBLIC_APPWRITE_DATABASE_ID`)
Row security ON for every table. Table-level permission: `create` for `users`; no table-level read/update/delete. Each row gets `read/update/delete` for `user:<userId>` only. No `any`/guest write anywhere.

| Table | Columns (type, required) | Row ID (idempotency) | Indexes |
|---|---|---|---|
| profiles | userId (string 36, req), displayName (string 80), avatarUrl (url) | `userId` | unique userId |
| user_preferences | userId (req), interfaceLanguage (enum en/ar, req), dailyGoalMinutes (int: 15/30/60/120, 0 = flexible), motivation (enum), companionEnabled (bool), notificationsEnabled (bool) | `userId` | unique userId |
| lesson_progress | userId, lessonId (req), contentVersion (req), status (enum), completedActivityIds (string[]), resumePosition (string 512), completedAt (datetime) | hash(userId + lessonId) | userId; (userId, lessonId) unique |
| saved_words | userId, vocabularyId (req), savedAt (datetime, req) | hash(userId + vocabularyId) | (userId, vocabularyId) unique |
| flashcard_reviews | userId, flashcardId, reviewState (enum), reviewCount (int), nextReviewAt (datetime), lastReviewedAt (datetime) | hash(userId + flashcardId) | (userId, nextReviewAt) |
| assessment_results | userId, assessmentId, attemptId (req), objectiveScore (int), maximumObjectiveScore (int), skillResults (string JSON ≤ 4 KB), assessmentStatus (enum), completedAt | attemptId | (userId, assessmentId) |
| study_sessions | userId, sessionId (req), activityType (enum), durationSeconds (int ≥ 0), occurredAt (datetime) | sessionId | (userId, occurredAt) |

`updatedAt`/`createdAt` use Appwrite's built-in `$createdAt`/`$updatedAt`.
Idempotency: deterministic row IDs + `upsertRow`, so retried sync writes never duplicate. Conflicts: last-writer-wins by `updatedAt`, except `lesson_progress.status` which never moves backwards from `completed` and `completedActivityIds` which is a set union.

## Account deletion (Phase 5)
Appwrite Function (server-side, API key in function env) deletes all rows owned by the user, then the user. Plus an external deletion-request URL for Google Play.
