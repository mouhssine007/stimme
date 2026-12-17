import type { SQLiteDatabase } from 'expo-sqlite';
import { migrations } from '@/database/migrations';
import { saveSection, readAnswers, rateCard } from '@/repositories/practiceRepository';
import { loadLearnerStats } from '@/repositories/statsRepository';
import { LessonSchema } from '@/schemas/lesson';
import { bundledLessons, bundledManifest } from '@/services/content/bundled';
import { createContentRepository } from '@/services/content/contentRepository';
import { CurriculumManifestSchema } from '@/schemas/manifest';

const lesson = LessonSchema.parse(bundledLessons['a1-day-001']);
const sqlite = process.getBuiltinModule('node:sqlite');
const sqliteTest = sqlite ? test : test.skip;

sqliteTest('real in-memory SQLite resumes, schedules reviews, and protects completed work', async () => {
  const database = new sqlite!.DatabaseSync(':memory:');
  for (const migration of migrations) database.exec(migration.sql);
  const db = {
    runAsync: async (sql: string, ...args: (number | string | null)[]) => database.prepare(sql).run(...args),
    getFirstAsync: async (sql: string, ...args: (number | string)[]) => database.prepare(sql).get(...args),
    getAllAsync: async (sql: string, ...args: (number | string)[]) => database.prepare(sql).all(...args),
    withTransactionAsync: async (fn: () => Promise<void>) => {
      database.exec('BEGIN');
      try { await fn(); database.exec('COMMIT'); }
      catch (error) { database.exec('ROLLBACK'); throw error; }
    },
  } as unknown as SQLiteDatabase;

  try {
    const started = Date.now();
    const ids = lesson.schedule.map(s => s.section);
    await saveSection(db, lesson, '1', ids.slice(0, 1), 1, {}, started);
    const stats = await loadLearnerStats(db);
    expect(stats.sections?.[lesson.id]).toEqual([ids[0]]);
    expect(stats.completedLessons).toBe(0);
    const manifest = CurriculumManifestSchema.parse(bundledManifest);
    const slot = manifest.lessons[0]!;
    slot.contentVersion = 'updated';
    slot.bundled = false;
    const repo = createContentRepository(db, {
      contentBaseUrl: 'https://example.invalid', manifestUrl: 'https://example.invalid/latest.json',
      fetchImpl: async url => new Response(JSON.stringify(String(url).endsWith('latest.json')
        ? manifest : bundledLessons[lesson.id])),
    });
    expect((await repo.refreshManifest()).ok).toBe(true);
    expect((await loadLearnerStats(db)).sections?.[lesson.id]).toEqual([ids[0]]);
    // Same manifest URL as the online run: the cached manifest is stored per source.
    const offline = createContentRepository(db, { manifestUrl: 'https://example.invalid/latest.json' });
    expect(await offline.getLesson(lesson.id)).toMatchObject({ ok:true, source:'cache' });
    const answers = Object.fromEntries(lesson.exercises.multipleChoice.map(q => [q.id, q.correctIndex]));
    await saveSection(db, lesson, '1', ids, -1, answers, started);
    await saveSection(db, lesson, '1', [], 0, {}, started);
    expect(await readAnswers(db, lesson, '1')).toEqual(answers);
    expect((await loadLearnerStats(db)).completedLessons).toBe(1);
    expect(database.prepare('SELECT objective_score FROM assessment_attempts').get()?.objective_score)
      .toBe(lesson.exercises.multipleChoice.length);
    await rateCard(db, lesson.flashcards[0]!, lesson.reviewOffsetsDays, true);
    expect((await loadLearnerStats(db)).dueCards).toBe(0);
    expect((await loadLearnerStats(db, new Date(Date.now() + 3 * 86400000))).dueCards).toBe(1);
  } finally {
    database.close();
  }
});
