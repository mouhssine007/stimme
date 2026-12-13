import exercises from '../docs/content-examples/exercise-types.example.json';
import lessonExample from '../docs/content-examples/lesson-learning-first.example.json';
import weeklyExample from '../docs/content-examples/weekly-assessment.example.json';
import manifestExample from '../docs/content-examples/manifest.example.json';
import {
  answeredCount, assessmentOutcome, completeModule, legacyMastery, legacyQuestions, lessonMinutes,
  moduleAvailable, modules, progress, verdict, wordCount,
} from '@/features/curriculum/engine';
import { buildJourney } from '@/features/curriculum/journey';
import { exerciseTypes, moduleTypes, questionSchema, type Question } from '@/schemas/learning';
import { LessonSchema } from '@/schemas/lesson';
import { CurriculumManifestSchema } from '@/schemas/manifest';
import { bundledLessons } from '@/services/content/bundled';

const day1 = LessonSchema.parse(bundledLessons['a1-day-001']);
const example = LessonSchema.parse(lessonExample);
const q = (over: Partial<Question>): Question => questionSchema.parse({
  id: 'q', type: 'blank', prompt: { en: 'p', ar: 'p' }, explanation: { en: 'e', ar: 'e' }, accepted: [['Das Haus']], ...over,
});

describe('content examples (docs/content-examples)', () => {
  it('cover every exercise type and all validate', () => {
    const parsed = exercises.map(item => questionSchema.parse(item));
    expect(new Set(parsed.map(p => p.type))).toEqual(new Set(exerciseTypes));
  });
  it('learning-first lesson, weekly assessment and manifest validate', () => {
    expect(example.learning?.words).toHaveLength(1);
    expect(LessonSchema.parse(weeklyExample).learning?.mastery?.speaking).toBeDefined();
    expect(CurriculumManifestSchema.parse(manifestExample).lessons[0]!.status).toBe('draft');
  });
});

describe('v1.1 schema compatibility', () => {
  it('Day 1 keeps every v1.0.0 block and gains defaults', () => {
    expect(day1.vocabulary.length).toBeGreaterThan(0);
    expect(day1.prerequisites).toEqual([]);
  });
  it('a learning-first lesson gets empty legacy blocks, not filler', () => {
    expect(example.vocabulary).toEqual([]);
    expect(example.grammar.explanation).toEqual({ en: '', ar: '' });
    expect(example.assessment).toBeUndefined();
  });
  it('still rejects an empty provided list where content is required', () => {
    expect(LessonSchema.safeParse({ ...lessonExample, vocabulary: [] }).success).toBe(false);
  });
});

describe('modules and availability', () => {
  it('splits v1.0.0 combined sections and adds the mastery check', () => {
    expect(modules(day1).map(m => m.section)).toEqual(expect.arrayContaining(['listening', 'speaking', 'writing', 'mastery']));
  });
  it('never duplicates a module scheduled one by one', () => {
    const list = modules(example).map(m => m.section);
    expect(new Set(list).size).toBe(list.length);
    expect(list).toContain('mastery');
  });
  it('marks a module without content unavailable', () => {
    const bare = LessonSchema.parse({ ...lessonExample, learning: {} });
    for (const type of moduleTypes) if (type !== 'orientation') expect(moduleAvailable(bare, type)).toBe(false);
    for (const m of modules(example)) expect(moduleAvailable(example, m.section)).toBe(true);
  });
  it('completes a schedule section only when all its modules are done', () => {
    let ids = completeModule(day1, [], 'listening');
    expect(ids).not.toContain('listeningSpeaking');
    ids = completeModule(day1, ids, 'speaking');
    expect(ids).toContain('listeningSpeaking');
    expect(progress(day1, ids)).toBeCloseTo(2 / modules(day1).length);
  });
  it('uses the real scheduled duration', () => {
    expect(lessonMinutes(day1)).toBe(day1.schedule.reduce((t, p) => t + p.minutes, 0));
  });
});

describe('deterministic grading', () => {
  it('accepts listed alternatives and ignores punctuation and spacing', () => {
    const item = q({ accepted: [['Das Haus', 'Ein Haus']] });
    expect(verdict(item, ['  Ein   Haus. '])).toBe('correct');
    expect(verdict(item, ['„Das Haus“'])).toBe('correct');
  });
  it('keeps German capitalization and reports it separately', () => {
    const item = q({});
    expect(verdict(item, ['das haus'])).toBe('capitalization');
    expect(verdict(q({ caseSensitive: false }), ['das haus'])).toBe('correct');
  });
  it('grades several blanks slot by slot', () => {
    const item = q({ type: 'blanks', prompts: ['a', 'b'], accepted: [['x'], ['y']] });
    expect(verdict(item, ['x', 'y'])).toBe('correct');
    expect(verdict(item, ['y', 'x'])).toBe('incorrect');
    expect(verdict(item, ['x', ''])).toBe('incorrect');
    expect(verdict(item, [])).toBe('empty');
  });
  it('requires exactly the right set for multiple choice', () => {
    const item = q({ type: 'multiple', options: ['a', 'b', 'c'], accepted: [['a'], ['c']] });
    expect(verdict(item, ['c', 'a'])).toBe('correct');
    expect(verdict(item, ['a'])).toBe('incorrect');
    expect(verdict(item, ['a', 'b', 'c'])).toBe('incorrect');
  });
  it('compares ordered tokens without trailing punctuation', () => {
    const item = q({ type: 'sentenceOrder', options: ['b', 'a'], accepted: [['a b.']] });
    expect(verdict(item, ['a b'])).toBe('correct');
  });
  it('converts Day 1 exercises without translation items', () => {
    const list = legacyQuestions(day1);
    expect(list).toHaveLength(day1.exercises.sentenceOrder.length + day1.exercises.correction.length);
    expect(legacyMastery(day1).every(item => verdict(item, item.accepted[0]!) === 'correct')).toBe(true);
  });
});

describe('assessment outcome', () => {
  const items = [q({ id: 'a', skill: 'listening' }), q({ id: 'b', skill: 'reading' })];
  it('never passes without an evaluation', () => {
    expect(assessmentOutcome([], {}, { minimumPercent: 0, writing: true }).status).toBe('pending');
    expect(assessmentOutcome(items, { a: ['Das Haus'], b: ['Das Haus'] }, { minimumPercent: 50, requireHumanReview: true }).status).toBe('pending');
  });
  it('scores objective items only and keeps writing and speaking Not assessed', () => {
    const out = assessmentOutcome(items, { a: ['Das Haus'], b: ['nein'] }, { minimumPercent: 60, writing: true, speaking: true });
    expect(out).toMatchObject({ correct: 1, total: 2, percent: 50, status: 'notPassed' });
    expect(out.skills.find(s => s.skill === 'writing')?.state).toBe('notAssessed');
    expect(out.skills.find(s => s.skill === 'speaking')?.state).toBe('notAssessed');
    expect(out.skills.find(s => s.skill === 'listening')?.state).toBe('scored');
  });
  it('records a score without claiming a pass when no pass mark exists', () => {
    expect(assessmentOutcome(items, { a: ['Das Haus'], b: ['Das Haus'] }).status).toBe('recorded');
    expect(assessmentOutcome(items, { a: ['Das Haus'], b: ['Das Haus'] }, { minimumPercent: 100 }).status).toBe('passed');
  });
  it('counts answered items and words', () => {
    expect(answeredCount(items, { a: ['x'], b: [' '] })).toBe(1);
    expect(wordCount('  Ich  bin\nhier ')).toBe(3);
    expect(wordCount('')).toBe(0);
  });
});

describe('publication states on the journey', () => {
  const entry = (day: number, extra: object = {}) => ({ id: `a1-day-${String(day).padStart(3, '0')}`, day, kind: 'lesson' as const, ...extra });
  it('treats drafts as unpublished (Coming soon)', () => {
    const days = buildJourney([entry(1, { status: 'draft' })], new Set())[0]!.days;
    expect(days[0]!.state).toBe('unpublished');
  });
  it('locks a lesson until its prerequisites are completed', () => {
    const lessons = [entry(1), entry(2, { prerequisites: ['a1-day-005'] })];
    const days = buildJourney(lessons, new Set(['a1-day-001']))[0]!.days;
    expect(days[1]!.state).toBe('locked');
  });
});
