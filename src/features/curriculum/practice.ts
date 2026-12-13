import type { Lesson } from '@/schemas/lesson';

export type Responses = Record<string, number>;
export function results(lesson: Lesson, answers: Responses) {
  const questions = lesson.exercises.multipleChoice;
  const answered = questions.filter(q => Number.isInteger(answers[q.id]) && q.options[answers[q.id]!] !== undefined);
  const missed = answered.filter(q => q.correctIndex !== answers[q.id]);
  return { correct: answered.length - missed.length, total: questions.length, missed, ready: answered.length === questions.length };
}

export function reviewSchedule(offsets: number[], previous: number, remembered: boolean, now: number) {
  const step = remembered ? Math.min(previous + 1, offsets.length - 1) : 0;
  const due = new Date(now);
  due.setDate(due.getDate() + offsets[step]!);
  return { step, due: due.getTime() };
}

export function nextPart(lesson: Lesson, finished: readonly string[]) {
  return lesson.schedule.findIndex(part => !finished.includes(part.section));
}
