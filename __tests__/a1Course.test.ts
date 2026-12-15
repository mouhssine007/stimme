import { dayPlan, units, weekOfDay, isAssessmentDay } from '@/features/curriculum/framework';
import { buildJourney } from '@/features/curriculum/journey';
import { nextPart, results, reviewSchedule } from '@/features/curriculum/practice';
import { CurriculumManifestSchema } from '@/schemas/manifest';
import { LessonSchema } from '@/schemas/lesson';
import { bundledLessons, bundledManifest } from '@/services/content/bundled';
import en from '@/localization/en/common.json';
import ar from '@/localization/ar/common.json';
// Arabic adds CLDR plural forms next to the shared base key.
const plainKey = (k: string) => !/_(zero|one|two|few|many|other)$/.test(k);

const first = LessonSchema.parse(bundledLessons['a1-day-001']);
test('Week 1 preview preserves progress, hides drafts and leaves the next week locked', () => {
  const lessons = Array.from({length:8}, (_,i)=>({
    day:i+1, id:String(i+1), kind:'lesson' as const, prerequisites:i?[String(i)]:[],
    status:i===4?'draft' as const:'published' as const,
  }));
  const done = new Set(['1']);
  const normal = buildJourney(lessons,done);
  const preview = buildJourney(lessons,done,new Set(),true).flatMap(w=>w.days);
  expect(normal[0]!.days[2]!.state).toBe('locked');
  expect(preview.slice(0,8).map(d=>d.state)).toEqual(['completed','available','available','available','unpublished','available','available','locked']);
  expect(preview.filter(d=>d.current).map(d=>d.day)).toEqual([2]);
  expect([...done]).toEqual(['1']);
});
const manifest = CurriculumManifestSchema.parse(bundledManifest);
const entries = dayPlan.map((_, i) => ({
  ...manifest.lessons[0]!, day: i + 1, week: weekOfDay(i + 1),
  id: 'a1-day-' + String(i + 1).padStart(3, '0'),
  kind: isAssessmentDay(i + 1) ? 'assessment' as const : 'lesson' as const,
}));

test('ten units and localized controls', () => {
  expect(entries).toHaveLength(70);
  expect(units).toHaveLength(10);
  expect(Object.keys(ar.practice).filter(plainKey).sort()).toEqual(Object.keys(en.practice).sort());
  expect(Object.keys(ar.learn).filter(plainKey).sort()).toEqual(Object.keys(en.learn).sort());
  expect(CurriculumManifestSchema.safeParse({ ...manifest, lessons: entries }).success).toBe(true);
  expect(CurriculumManifestSchema.safeParse({ ...manifest, lessons: [entries[0], entries[0]] }).success).toBe(false);
});

test.each(entries)('slot $day in week $week supports availability, resume and completion', entry => {
  const plan = dayPlan[entry.day - 1]!;
  expect(plan.ar).toMatch(/[\u0600-\u06ff]/);
  expect(plan.en.length).toBeGreaterThan(3);
  expect(plan.category === 'assessment').toBe(entry.kind === 'assessment');
  const previous = new Set(entries.slice(0, entry.day - 1).map(e => e.id));
  const week = buildJourney(entries, previous, new Set([entry.id]))[entry.week - 1]!;
  expect(week.days).toHaveLength(7);
  expect(week.days[6]!.kind).toBe('assessment');
  expect(week.days[(entry.day - 1) % 7]).toMatchObject({ current: true, inProgress: true, state: 'available' });
  previous.add(entry.id);
  expect(buildJourney(entries, previous).flatMap(w => w.days)[entry.day - 1]!.state).toBe('completed');
  expect(buildJourney([], previous).flatMap(w => w.days)[entry.day - 1]!.state).toBe('unpublished');
});

test('only recorded responses enter objective results', () => {
  expect(results(first, {}).ready).toBe(false);
  const correct = Object.fromEntries(first.exercises.multipleChoice.map(q => [q.id, q.correctIndex]));
  expect(results(first, correct)).toMatchObject({ ready: true, correct: first.exercises.multipleChoice.length });
  expect(nextPart(first, [])).toBe(0);
  expect(nextPart(first, first.schedule.map(s => s.section))).toBe(-1);
});

test('review intervals follow content and reset after a missed card', () => {
  const now = new Date(2026, 0, 7, 12).getTime();
  expect(reviewSchedule([1, 3], 0, true, now).due).toBe(new Date(2026, 0, 10, 12).getTime());
  expect(reviewSchedule([1, 3], 1, false, now).step).toBe(0);
});
