import { buildJourney } from '@/features/curriculum/journey';
import type { ManifestLesson } from '@/schemas/manifest';

const lesson = (day: number, kind: 'lesson' | 'assessment' = 'lesson'): ManifestLesson => ({
  status: 'published',
  prerequisites: [],
  id: `a1-day-${String(day).padStart(3, '0')}`,
  day,
  week: Math.ceil(day / 7),
  kind,
  contentVersion: '1',
  path: `x/${day}.json`,
  bundled: true,
});

describe('buildJourney', () => {
  it('has 10 weeks of 7 days with an assessment every seventh day', () => {
    const weeks = buildJourney([], new Set());
    expect(weeks).toHaveLength(10);
    expect(weeks.every((w) => w.days.length === 7)).toBe(true);
    expect(weeks[0]!.days[6]!.kind).toBe('assessment');
    expect(weeks[9]!.to).toBe(70);
  });

  it('marks only published days as playable; day 1 is current', () => {
    const days = buildJourney([lesson(1)], new Set()).flatMap((w) => w.days);
    expect(days[0]).toMatchObject({ state: 'available', current: true });
    expect(days.slice(1).every((d) => d.state === 'unpublished')).toBe(true);
  });

  it('locks published days until earlier days are completed', () => {
    const days = buildJourney([lesson(1), lesson(2), lesson(3)], new Set()).flatMap((w) => w.days);
    expect(days.slice(0, 3).map((d) => d.state)).toEqual(['available', 'locked', 'locked']);
  });

  it('advances the current day after completion', () => {
    const days = buildJourney([lesson(1), lesson(2)], new Set(['a1-day-001'])).flatMap((w) => w.days);
    expect(days[0]!.state).toBe('completed');
    expect(days[1]).toMatchObject({ state: 'available', current: true });
  });

  it('keeps later published days locked behind an unpublished gap', () => {
    const days = buildJourney([lesson(1), lesson(3)], new Set(['a1-day-001'])).flatMap((w) => w.days);
    expect(days[1]!.state).toBe('unpublished');
    expect(days[2]!.state).toBe('locked');
  });
});

describe('publication-driven visibility', () => {
  const week = (n: number) => Array.from({ length: 7 }, (_, i) => lesson((n - 1) * 7 + i + 1, i === 6 ? 'assessment' : 'lesson'));
  const { visibleWeeks } = jest.requireActual('@/features/curriculum/journey') as typeof import('@/features/curriculum/journey');

  it('shows nothing when nothing is published and never invents placeholders', () => {
    expect(visibleWeeks(buildJourney([], new Set()))).toEqual([]);
  });
  it('shows only the published Week 1 with its seven days', () => {
    const weeks = visibleWeeks(buildJourney(week(1), new Set()));
    expect(weeks).toHaveLength(1);
    expect(weeks[0]!.week).toBe(1);
    expect(weeks[0]!.days).toHaveLength(7);
  });
  it('a newly published Week 2 appears from the manifest alone, with no duplicates', () => {
    const before = visibleWeeks(buildJourney(week(1), new Set()));
    const after = visibleWeeks(buildJourney([...week(1), ...week(2)], new Set()));
    expect(before.map((w) => w.week)).toEqual([1]);
    expect(after.map((w) => w.week)).toEqual([1, 2]);
    expect(new Set(after.map((w) => w.week)).size).toBe(after.length);
  });
  it('a published day locked by an earlier lesson stays visible; unpublished days are hidden', () => {
    const weeks = visibleWeeks(buildJourney([lesson(1), lesson(2), lesson(10)], new Set()));
    expect(weeks.map((w) => w.week)).toEqual([1, 2]);
    expect(weeks[0]!.days.map((d) => [d.day, d.state])).toEqual([[1, 'available'], [2, 'locked']]);
    expect(weeks[1]!.days.map((d) => [d.day, d.state])).toEqual([[10, 'locked']]);
  });
  it('drafts stay hidden and the 70-day structure is kept', () => {
    const draft = { ...lesson(8), status: 'draft' as const };
    expect(visibleWeeks(buildJourney([...week(1), draft], new Set())).map((w) => w.week)).toEqual([1]);
    expect(buildJourney([], new Set())).toHaveLength(10);
  });
  it('keeps completed progress visible when the manifest changes', () => {
    const weeks = visibleWeeks(buildJourney([...week(1), ...week(2)], new Set(['a1-day-001'])));
    expect(weeks[0]!.days[0]!.state).toBe('completed');
    expect(weeks[0]!.days[1]!.state).toBe('available');
  });
});
