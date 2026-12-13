/**
 * Versioned SQLite migrations (spec section 26). Append only: never edit a
 * shipped migration, add a new one. The applied version is PRAGMA user_version.
 */
export type Migration = { version: number; name: string; sql: string };

export const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    sql: `
CREATE TABLE IF NOT EXISTS content_manifests (
  level TEXT PRIMARY KEY NOT NULL,
  manifest_version TEXT NOT NULL,
  json TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('bundled','remote')),
  fetched_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS cached_lessons (
  lesson_id TEXT NOT NULL,
  content_version TEXT NOT NULL,
  json TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('bundled','remote')),
  cached_at INTEGER NOT NULL,
  PRIMARY KEY (lesson_id, content_version)
);

CREATE TABLE IF NOT EXISTS vocabulary_index (
  vocabulary_id TEXT PRIMARY KEY NOT NULL,
  first_lesson_id TEXT NOT NULL,
  german TEXT NOT NULL,
  article TEXT,
  plural TEXT,
  part_of_speech TEXT NOT NULL,
  meaning_en TEXT NOT NULL,
  meaning_ar TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_vocabulary_german ON vocabulary_index (german);

CREATE TABLE IF NOT EXISTS lesson_progress (
  lesson_id TEXT PRIMARY KEY NOT NULL,
  content_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('not_started','in_progress','completed')),
  completed_activity_ids TEXT NOT NULL DEFAULT '[]',
  resume_position TEXT,
  completed_at INTEGER,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_words (
  vocabulary_id TEXT PRIMARY KEY NOT NULL,
  saved_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE IF NOT EXISTS flashcard_reviews (
  flashcard_id TEXT PRIMARY KEY NOT NULL,
  vocabulary_id TEXT NOT NULL,
  review_state TEXT NOT NULL,
  step_index INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  next_review_at INTEGER NOT NULL,
  last_reviewed_at INTEGER,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_flashcards_due ON flashcard_reviews (next_review_at);

CREATE TABLE IF NOT EXISTS flashcard_review_log (
  id TEXT PRIMARY KEY NOT NULL,
  flashcard_id TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('remembered','need_review')),
  reviewed_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS assessment_attempts (
  attempt_id TEXT PRIMARY KEY NOT NULL,
  assessment_id TEXT NOT NULL,
  objective_score INTEGER,
  maximum_objective_score INTEGER,
  skill_results TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('in_progress','completed')),
  started_at INTEGER NOT NULL,
  completed_at INTEGER
);

CREATE TABLE IF NOT EXISTS study_sessions (
  session_id TEXT PRIMARY KEY NOT NULL,
  activity_type TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
  occurred_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_preferences (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('upsert','delete')),
  payload TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (entity, entity_id)
);
`,
  },
  { version: 2, name: 'learning_records', sql: `
CREATE TABLE IF NOT EXISTS learning_records (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL, updated_at INTEGER NOT NULL);
` },
];

export const LATEST_SCHEMA_VERSION = migrations[migrations.length - 1]?.version ?? 0;

/** Migrations that still need to run, in order. Pure, so it is unit tested. */
export function pendingMigrations(currentVersion: number, all: Migration[] = migrations): Migration[] {
  const sorted = [...all].sort((a, b) => a.version - b.version);
  sorted.forEach((m, i) => {
    if (m.version !== i + 1) throw new Error(`Migration versions must be contiguous from 1 (found ${m.version})`);
  });
  return sorted.filter((m) => m.version > currentVersion);
}
