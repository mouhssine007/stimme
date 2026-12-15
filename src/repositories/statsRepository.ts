import type { SQLiteDatabase } from 'expo-sqlite';

export type LearnerStats = {
  completedLessons: number;
  resumePositions?: Record<string, string | null>;
  sections?: Record<string, string[]>;
  completedLessonIds: string[];
  inProgressLessonIds: string[];
  studyMinutesToday: number;
  dueCards: number;
  savedWords: number;
  vocabularyCount: number;
};

/** Real local statistics only (spec §15/§27: never fabricate). */
export async function loadLearnerStats(db: SQLiteDatabase, now: Date = new Date()): Promise<LearnerStats> {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [completed, inProgress, study, due, saved, vocab] = await Promise.all([
    db.getAllAsync<{ lesson_id: string }>("SELECT lesson_id FROM lesson_progress WHERE status = 'completed'"),
    db.getAllAsync<{ lesson_id: string; resume_position: string | null; completed_activity_ids: string }>(
      "SELECT lesson_id, resume_position, completed_activity_ids FROM lesson_progress WHERE status = 'in_progress' ORDER BY updated_at DESC",
    ),
    db.getFirstAsync<{ s: number | null }>(
      'SELECT SUM(duration_seconds) AS s FROM study_sessions WHERE occurred_at >= ?',
      midnight,
    ),
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM flashcard_reviews WHERE next_review_at <= ?', now.getTime()),
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM saved_words WHERE deleted_at IS NULL'),
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM vocabulary_index'),
  ]);
  return {
    resumePositions: Object.fromEntries(inProgress.map(row => [row.lesson_id, row.resume_position])),
    sections: Object.fromEntries(inProgress.map(row => {
      try {
        const ids: unknown = JSON.parse(row.completed_activity_ids);
        return [row.lesson_id, Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : []];
      } catch {
        return [row.lesson_id, []];
      }
    })),
    completedLessons: completed.length,
    completedLessonIds: completed.map((r) => r.lesson_id),
    inProgressLessonIds: inProgress.map((r) => r.lesson_id),
    studyMinutesToday: Math.floor((study?.s ?? 0) / 60),
    dueCards: due?.n ?? 0,
    savedWords: saved?.n ?? 0,
    vocabularyCount: vocab?.n ?? 0,
  };
}
