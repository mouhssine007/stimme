import type { SQLiteDatabase } from 'expo-sqlite';
import { migrations } from '@/database/migrations';
import { saveSection, readAnswers, rateCard } from '@/repositories/practiceRepository';
import { loadLearnerStats } from '@/repositories/statsRepository';
import { LessonSchema } from '@/schemas/lesson';
import { bundledLessons } from '@/services/content/bundled';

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
