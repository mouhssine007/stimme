import type { SQLiteDatabase } from 'expo-sqlite';
import { results, reviewSchedule, type Responses } from '@/features/curriculum/practice';
import type { Lesson, Trilingual } from '@/schemas/lesson';
import { flashcardId, vocabularyId } from '@/utils/ids';

export async function rateCard(db: SQLiteDatabase, card: Trilingual, offsets: number[], remembered: boolean, rating: 'again'|'hard'|'good'|'easy' = remembered ? 'good' : 'again', stableId?:string) {
  const id = stableId ?? flashcardId(card.de, card.en);
  const now = Date.now();
  let nextDate = 0;
  const result = remembered ? 'remembered' : 'need_review';
  await db.withTransactionAsync(async () => {
    const past = await db.getFirstAsync<{ step_index: number; review_state: string }>(
      'SELECT step_index, review_state FROM flashcard_reviews WHERE flashcard_id=?', id);
    const baseline = past?.review_state === 'remembered' ? past.step_index : -1;
    const delta = rating === 'easy' ? 1 : rating === 'hard' ? -1 : 0;
    const { step, due } = reviewSchedule(offsets, Math.max(-1, baseline + delta), remembered, now);
    nextDate = due;
    await db.runAsync('INSERT INTO learning_records(id,payload,updated_at) VALUES(?,?,?)',
      'rating:' + id + ':' + now, JSON.stringify({ rating, due }), now);
    await db.runAsync(`INSERT INTO flashcard_reviews
      (flashcard_id,vocabulary_id,review_state,step_index,review_count,next_review_at,last_reviewed_at,updated_at)
      VALUES (?,?,?,?,1,?,?,?) ON CONFLICT(flashcard_id) DO UPDATE SET
      review_state=excluded.review_state,step_index=excluded.step_index,review_count=review_count+1,
      next_review_at=excluded.next_review_at,last_reviewed_at=excluded.last_reviewed_at,updated_at=excluded.updated_at`,
      id, stableId ?? vocabularyId(card.de), result, step, due, now, now);
    await db.runAsync('INSERT INTO flashcard_review_log(id,flashcard_id,result,reviewed_at) VALUES (?,?,?,?)',
      `${id}:${now}`, id, result, now);
  });
  return nextDate;
}

export async function saveSection(db: SQLiteDatabase, lesson: Lesson, version: string,
  ids: string[], next: number, answers: Responses, started: number, resume = lesson.schedule[next]?.section ?? null) {
  const now = Date.now();
  const complete = next < 0;
  const score = results(lesson, answers);
  const attempt = `journey:${lesson.id}:${version}`;
  await db.withTransactionAsync(async () => {
    const change = await db.runAsync(
      `INSERT INTO lesson_progress
        (lesson_id,content_version,status,completed_activity_ids,resume_position,completed_at,updated_at)
        VALUES (?,?,?,?,?,?,?) ON CONFLICT(lesson_id) DO UPDATE SET
        content_version=excluded.content_version,status=excluded.status,
        completed_activity_ids=excluded.completed_activity_ids,resume_position=excluded.resume_position,
        completed_at=excluded.completed_at,updated_at=excluded.updated_at
        WHERE lesson_progress.status <> 'completed'`,
      lesson.id, version, complete ? 'completed' : 'in_progress', JSON.stringify(ids),
      resume, complete ? now : null, now);
    if (!change.changes) return;
    const scored = complete && score.ready && score.total > 0;
    await db.runAsync(`INSERT INTO assessment_attempts
      (attempt_id,assessment_id,objective_score,maximum_objective_score,skill_results,status,started_at,completed_at)
      VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(attempt_id) DO UPDATE SET
      objective_score=excluded.objective_score,maximum_objective_score=excluded.maximum_objective_score,
      skill_results=excluded.skill_results,status=excluded.status,completed_at=excluded.completed_at`,
      attempt, lesson.id, scored ? score.correct : null, scored ? score.total : null,
      JSON.stringify(answers), complete ? 'completed' : 'in_progress', started, complete ? now : null);
  });
}

export async function readAnswers(db: SQLiteDatabase, lesson: Lesson, version: string): Promise<Responses> {
  const row = await db.getFirstAsync<{ skill_results: string }>(
    'SELECT skill_results FROM assessment_attempts WHERE attempt_id=?', `journey:${lesson.id}:${version}`);
  return row ? JSON.parse(row.skill_results) : {};
}
