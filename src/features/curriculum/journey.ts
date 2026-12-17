import type { ManifestLesson } from '@/schemas/manifest';
import { A1_TOTAL_DAYS, DAYS_PER_WEEK, isAssessmentDay, weekOfDay } from './framework';

/**
 * Checkpoint state on the A1 Heidelberg map.
 * - completed: lesson finished on this device.
 * - available: published and every earlier day is completed (the current day).
 * - locked: published, but an earlier day is not completed yet.
 * - unpublished: not in the curriculum manifest, so not playable.
 */
export type DayState = 'completed' | 'available' | 'locked' | 'unpublished';

export type JourneyDay = {
  day: number;
  week: number;
  kind: 'lesson' | 'assessment';
  lessonId?: string;
  state: DayState;
  /** The first available day: where the learner is now. */
  current: boolean;
  /** Started on this device but not finished (lesson_progress in_progress). Visual only. */
  inProgress: boolean;
};

export type JourneyWeek = { week: number; from: number; to: number; days: JourneyDay[] };

/** Only a development client explicitly using the matching Week 1 snapshot may preview ahead. */
export function previewWeekOne(version?: string, url?: string) {
  return __DEV__ && !!version && /^week01-[a-f0-9]{12}$/.test(version) &&
    !!url?.split(/[?#]/)[0]?.endsWith('/manifest/' + version + '.json');
}

/**
 * What the learner may see: weeks with at least one published day, and only their published days.
 * Unpublished days and weeks are never shown (no placeholders); published days that are still locked
 * by an earlier lesson stay visible. The full 70-day structure is kept by `buildJourney`.
 */
export function visibleWeeks(weeks: readonly JourneyWeek[]): JourneyWeek[] {
  return weeks
    .map((w) => ({ ...w, days: w.days.filter((d) => d.state !== 'unpublished') }))
    .filter((w) => w.days.length > 0);
}

/** Real states from the manifest and local progress only; nothing is invented. */
export function buildJourney(
  lessons: readonly (Pick<ManifestLesson, 'id' | 'day' | 'kind'> & Partial<Pick<ManifestLesson, 'status' | 'prerequisites'>>)[],
  completedIds: ReadonlySet<string>,
  inProgressIds: ReadonlySet<string> = new Set(),
  preview: boolean | 'published' = false,
): JourneyWeek[] {
  // Drafts are never playable: they render exactly like an unpublished day.
  const byDay = new Map(lessons.filter((l) => (l.status ?? 'published') === 'published').map((l) => [l.day, l]));
  const days: JourneyDay[] = [];
  let allEarlierCompleted = true;
  let currentFound = false;

  for (let day = 1; day <= A1_TOTAL_DAYS; day++) {
    const entry = byDay.get(day);
    const kind = entry?.kind ?? (isAssessmentDay(day) ? 'assessment' : 'lesson');
    let state: DayState;
    if (!entry) state = 'unpublished';
    else if (completedIds.has(entry.id)) state = 'completed';
    else {
      const prerequisitesMet = (entry.prerequisites ?? []).every((id) => completedIds.has(id));
      const previewable = entry.status === 'published' && (preview === 'published' || (preview && day <= DAYS_PER_WEEK));
      state = (allEarlierCompleted && prerequisitesMet) || previewable
        ? 'available' : 'locked';
    }

    const current = state === 'available' && !currentFound;
    if (current) currentFound = true;
    if (state !== 'completed') allEarlierCompleted = false;

    const inProgress = state === 'available' && !!entry && inProgressIds.has(entry.id);
    days.push({ day, week: weekOfDay(day), kind, lessonId: entry?.id, state, current, inProgress });
  }

  return Array.from({ length: A1_TOTAL_DAYS / DAYS_PER_WEEK }, (_, i) => ({
    week: i + 1,
    from: i * DAYS_PER_WEEK + 1,
    to: (i + 1) * DAYS_PER_WEEK,
    days: days.slice(i * DAYS_PER_WEEK, (i + 1) * DAYS_PER_WEEK),
  }));
}
