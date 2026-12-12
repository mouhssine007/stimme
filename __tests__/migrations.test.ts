import { LATEST_SCHEMA_VERSION, migrations, pendingMigrations } from '@/database/migrations';

describe('SQLite migrations', () => {
  it('runs everything on a fresh install', () => {
    expect(pendingMigrations(0).map((m) => m.version)).toEqual(migrations.map((m) => m.version));
  });

  it('runs nothing when already up to date', () => {
    expect(pendingMigrations(LATEST_SCHEMA_VERSION)).toEqual([]);
  });

  it('rejects gaps in version numbers', () => {
    expect(() => pendingMigrations(0, [{ version: 1, name: 'a', sql: '' }, { version: 3, name: 'c', sql: '' }])).toThrow();
  });

  it('creates every table required by spec section 26', () => {
    const sql = migrations.map((m) => m.sql).join('\n');
    for (const table of [
      'content_manifests',
      'cached_lessons',
      'vocabulary_index',
      'lesson_progress',
      'saved_words',
      'flashcard_reviews',
      'assessment_attempts',
      'study_sessions',
      'user_preferences',
      'sync_queue',
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
  });
});
