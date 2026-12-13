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
