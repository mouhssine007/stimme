import manifest from '../content/bootstrap/manifest.json';
import {
  DEFAULT_PREFERENCES,
  localDateKey,
  parseStoredPreferences,
  shouldShowDailyWelcome,
} from '@/features/onboarding/preferences';
import { pickDailyIndex, recommendNext } from '@/features/home/recommendation';
import { isAssessmentDay, weekOfDay } from '@/features/curriculum/framework';
import { CurriculumManifestSchema } from '@/schemas/manifest';

const lessons = CurriculumManifestSchema.parse(manifest).lessons;

describe('preferences', () => {
  it('defaults to a fresh, unregistered learner', () => {
    expect(parseStoredPreferences([])).toEqual(DEFAULT_PREFERENCES);
    expect(DEFAULT_PREFERENCES.onboardingCompleted).toBe(false);
    expect(DEFAULT_PREFERENCES.companionEnabled).toBe(true);
  });

  it('round-trips stored JSON values and ignores corrupt rows', () => {
    const p = parseStoredPreferences([
      { key: 'onboardingCompleted', value: 'true' },
      { key: 'dailyGoal', value: '30' },
      { key: 'motivations', value: '["study","goethe"]' },
      { key: 'learnerName', value: '{broken' },
      { key: 'startingPoint', value: '"b2"' },
    ]);
    expect(p.onboardingCompleted).toBe(true);
    expect(p.dailyGoal).toBe(30);
    expect(p.motivations).toEqual(['study', 'goethe']);
    expect(p.learnerName).toBeNull();
    expect(p.startingPoint).toBeNull(); // B2 is not a selectable V1 path
  });

  it('uses the local calendar date', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('Fritz daily welcome', () => {
  const ready = { ...DEFAULT_PREFERENCES, onboardingCompleted: true, fritzFirstWelcomeSeen: true };
  it('shows at most once per local day', () => {
    expect(shouldShowDailyWelcome(ready, '2026-12-12')).toBe(true);
    expect(shouldShowDailyWelcome({ ...ready, lastDailyWelcomeDate: '2026-12-12' }, '2026-12-12')).toBe(false);
    expect(shouldShowDailyWelcome({ ...ready, lastDailyWelcomeDate: '2026-12-11' }, '2026-12-12')).toBe(true);
  });
  it('respects the Settings toggle and the first welcome', () => {
    expect(shouldShowDailyWelcome({ ...ready, companionEnabled: false }, 'x')).toBe(false);
    expect(shouldShowDailyWelcome({ ...ready, fritzFirstWelcomeSeen: false }, 'x')).toBe(false);
    expect(shouldShowDailyWelcome({ ...ready, onboardingCompleted: false }, 'x')).toBe(false);
  });
});

describe('recommendation (deterministic, real data only)', () => {
  it('starts Day 1 for a new learner', () => {
    expect(recommendNext({ inProgressLessonIds: [], dueCards: 0 }, lessons, new Set())).toEqual({
      kind: 'start_lesson',
      lessonId: 'a1-day-001',
    });
  });
  it('prefers resuming, then due reviews', () => {
    expect(recommendNext({ inProgressLessonIds: ['a1-day-001'], dueCards: 5 }, lessons, new Set()).kind).toBe(
      'continue_lesson',
    );
    expect(recommendNext({ inProgressLessonIds: [], dueCards: 5 }, lessons, new Set())).toEqual({
      kind: 'review_cards',
      due: 5,
    });
  });
  it('never recommends unavailable content', () => {
    expect(recommendNext({ inProgressLessonIds: ['a1-day-009'], dueCards: 0 }, lessons, new Set(['a1-day-001']))).toEqual({
      kind: 'await_content',
    });
  });
  it('daily index is stable within a day and in range', () => {
    expect(pickDailyIndex('2026-12-12', 22)).toBe(pickDailyIndex('2026-12-12', 22));
    expect(pickDailyIndex('2026-12-12', 22)).toBeLessThan(22);
    expect(pickDailyIndex('2026-12-12', 0)).toBe(-1);
  });
});

describe('A1 framework', () => {
  it('every seventh day is an assessment', () => {
    expect([7, 14, 70].every(isAssessmentDay)).toBe(true);
    expect(isAssessmentDay(1)).toBe(false);
    expect(weekOfDay(1)).toBe(1);
    expect(weekOfDay(70)).toBe(10);
  });
});
