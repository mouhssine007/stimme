import type { ManifestLesson } from '@/schemas/manifest';
import type { LearnerStats } from '@/repositories/statsRepository';

export type Recommendation =
  | { kind: 'continue_lesson'; lessonId: string }
  | { kind: 'start_lesson'; lessonId: string }
  | { kind: 'review_cards'; due: number }
  | { kind: 'await_content' };

/**
 * Deterministic next activity (spec §14: no external AI).
 * Order: resume an unfinished lesson > due reviews > next available lesson > nothing available.
 */
export function recommendNext(
  stats: Pick<LearnerStats, 'inProgressLessonIds' | 'dueCards'>,
  lessons: ManifestLesson[],
  completedIds: ReadonlySet<string>,
): Recommendation {
  const available = new Set(lessons.map((l) => l.id));
  const resume = stats.inProgressLessonIds.find((id) => available.has(id));
  if (resume) return { kind: 'continue_lesson', lessonId: resume };
  if (stats.dueCards > 0) return { kind: 'review_cards', due: stats.dueCards };
  const next = [...lessons].sort((a, b) => a.day - b.day).find((l) => !completedIds.has(l.id));
  if (next) return { kind: 'start_lesson', lessonId: next.id };
  return { kind: 'await_content' };
}

/** Deterministic daily word: same word all day, rotates daily. */
export function pickDailyIndex(dateKey: string, length: number): number {
  if (length <= 0) return -1;
  let h = 0;
  for (const c of dateKey) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % length;
}
