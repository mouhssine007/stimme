# SQLITE_SCHEMA

Database `stimme.db`, migrations in `src/database/migrations/index.ts`, version tracked with `PRAGMA user_version`, applied by `SQLiteProvider onInit` (WAL mode). Append-only migrations; existing data is never dropped.

| Table | Purpose | Key |
|---|---|---|
| content_manifests | Cached curriculum manifest per level | level |
| cached_lessons | Validated lesson JSON per content version | (lesson_id, content_version) |
| vocabulary_index | De-duplicated vocabulary across lessons | vocabulary_id |
| lesson_progress | Status, completed activity IDs, resume position | lesson_id |
| saved_words | Saved vocabulary (soft delete for sync) | vocabulary_id |
| flashcard_reviews | SRS state per card, `next_review_at` indexed | flashcard_id |
| flashcard_review_log | Append-only review history | id |
| assessment_attempts | Attempts with objective score + per-skill results | attempt_id |
| study_sessions | Aggregated study events (not per-second playback) | session_id |
| user_preferences | Key/value preferences | key |
| sync_queue | Pending remote writes, retry/backoff, one row per entity (UNIQUE entity, entity_id) | id |

Interface language is stored separately in the expo-sqlite kv-store (`interfaceLanguage`) because it must be read synchronously before the first render (D-14).
Version 1 = initial schema (2026-12-12).
