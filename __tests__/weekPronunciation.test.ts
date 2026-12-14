/// <reference types="node" />
import { existsSync, readFileSync } from 'fs';
import { practiceDrills } from '@/features/curriculum/pronunciationPractice';
import { lessonLabCards } from '@/features/curriculum/soundLab';
import { verdict } from '@/features/curriculum/engine';
import { questionSchema } from '@/schemas/learning';
import { LessonSchema, type Lesson } from '@/schemas/lesson';

// The prepared Week 1 lessons with audio (local, Git-ignored). Skipped when they are not present.
const dir = 'staging/week01/.work/publish/';
const list = dir + 'files.json';
const days: string[] = existsSync(list)
  ? (JSON.parse(readFileSync(list, 'utf8')).files as string[]).filter(f => !f.startsWith('day001')).map(f => dir + f) : [];
const load = (p: string) => LessonSchema.parse(JSON.parse(readFileSync(p, 'utf8'))) as Lesson;

(days.length ? describe : describe.skip)('Days 2–7 pronunciation like Day 1', () => {
  test.each(days)('%s has a Sound Lab and twenty valid listening drills', p => {
    const lesson = load(p);
    const cards = lessonLabCards(lesson);
    expect(cards).toHaveLength(lesson.learning!.sounds!.length);
    for (const c of cards) {
      expect(c.steps.en.length).toBeGreaterThan(0);
      expect(c.steps.ar.length).toBe(c.steps.en.length);
      expect(c.examples.length).toBeGreaterThan(0);
    }
    const drills = practiceDrills(lesson);
    expect(drills).toHaveLength(20);
    expect(new Set(drills.map(d => d.question.id)).size).toBe(20);
    expect(new Set(drills.map(d => d.question.type))).toEqual(new Set(['single', 'dictation']));
    for (const { question } of drills) {
      const q = questionSchema.parse(question);
      expect(q.audio).toMatch(/^audio\/a1\/day00\d\/.+\.mp3$/);
      expect(q.prompt.ar).toMatch(/[ء-ي]/);
      expect(q.explanation.ar).toMatch(/[ء-ي]/);
      const answer = q.accepted[0]![0]!;
      expect(verdict(q, [answer])).toBe('correct');
      for (const o of q.options ?? []) if (o !== answer) expect(verdict(q, [o])).toBe('incorrect');
    }
  });
});
