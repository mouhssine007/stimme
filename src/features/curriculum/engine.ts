/**
 * Data-driven learning engine. Pure functions only (no React, no storage), so
 * every rule here is unit-tested and shared by all 70 days and future levels.
 */
import type { Lesson } from '@/schemas/lesson';
import type { Learning, ModuleType, Question } from '@/schemas/learning';

export type Section = { section: ModuleType; minutes?: number; parent: string };

/** Ordered module list for a lesson, derived only from its schedule and data. */
export function modules(lesson: Lesson): Section[] {
  const list: Section[] = [];
  const scheduled = new Set<string>(lesson.schedule.map(p => p.section));
  const add = (item: Section) => { if (!list.some(m => m.section === item.section)) list.push(item); };
  for (const { section, minutes } of lesson.schedule) {
    const parent = section;
    if (section === 'listeningSpeaking') {
      add({ section: 'listening', parent }); add({ section: 'speaking', parent });
    } else if (section === 'exercises') {
      // v1.0.0 keeps the writing task inside "exercises".
      if (!scheduled.has('writing')) add({ section: 'writing', parent });
      add({ section, minutes, parent });
    } else add({ section, minutes, parent });
  }
  if (!scheduled.has('mastery') && (lesson.learning?.mastery || lesson.exercises.multipleChoice.length)) {
    add({ section: 'mastery', parent: 'mastery' });
  }
  return list;
}

const filled = (text?: { en: string; ar: string }) => !!text?.en.trim() || !!text?.ar.trim();
const some = (...lists: (readonly unknown[] | undefined)[]) => lists.some(l => !!l?.length);

/**
 * Whether a module has real published content. Modules without content are
 * shown as "Coming soon" and never opened as empty screens.
 */
export function moduleAvailable(lesson: Lesson, section: ModuleType): boolean {
  const l: Learning = lesson.learning ?? {};
  const e = lesson.exercises;
  switch (section) {
    case 'orientation': return filled(lesson.orientation.explanation) || filled(lesson.objectives)
      || some(lesson.orientation.cognates, lesson.orientation.falseFriends);
    case 'vocabulary': return some(l.words, lesson.vocabulary, lesson.nouns);
    case 'grammar': return some(l.blocks, lesson.grammar.examples, lesson.grammar.pronouns)
      || filled(lesson.grammar.explanation);
    case 'pronunciation': return some(l.sounds, lesson.pronunciation, lesson.alphabet);
    case 'listening': return some(l.tracks, lesson.listening);
    case 'reading': return some(l.passages, lesson.dialogue, lesson.reading.questions);
    case 'speaking': return !!l.speaking || some(lesson.dialogue, lesson.speaking, lesson.speakingPrompts);
    case 'writing': return !!l.writing || filled(e.writing);
    case 'exercises': return some(l.practice, e.sentenceOrder, e.translation, e.correction);
    case 'recall': return some(l.reviews, lesson.flashcards);
    case 'mastery': return !!l.mastery || some(e.multipleChoice);
  }
}

export function completedModules(lesson: Lesson, stored: string[]) {
  const done = new Set(stored);
  // The first reader used two combined sections. Migrate those markers only once.
  if (!done.has('modules-v2')) {
    for (const part of modules(lesson)) if (done.has(part.parent)) done.add(part.section);
  }
  done.add('modules-v2');
  return [...done];
}

/**
 * Marks one module as finished and, once every module of a schedule section is
 * finished, the schedule section itself (so the guided reader and the journey
 * map see the same progress).
 */
export function completeModule(lesson: Lesson, stored: string[], section: ModuleType) {
  const done = new Set([...completedModules(lesson, stored), section]);
  const parts = modules(lesson);
  for (const parent of new Set(parts.map(p => p.parent))) {
    if (parts.filter(p => p.parent === parent).every(p => done.has(p.section))) done.add(parent);
  }
  return [...done];
}

export function progress(lesson: Lesson, stored: string[]) {
  const ids = completedModules(lesson, stored);
  const parts = modules(lesson);
  return parts.length ? parts.filter(p => ids.includes(p.section)).length / parts.length : 0;
}

/** Real lesson duration: the sum of scheduled minutes, else the declared duration. */
export function lessonMinutes(lesson: Lesson) {
  const sum = lesson.schedule.reduce((total, p) => total + p.minutes, 0);
  return sum || lesson.durationMinutes;
}

const QUOTES = /[„“”«»‚‘’"]/g;
const PUNCTUATION = /[.,!?;:¿¡…]/g;
/** Options are compared as written; typed answers may ignore punctuation. */
const typed = (q: Question) => !q.options || q.type === 'blank' || q.type === 'blanks' || q.type.endsWith('Order');

export function normalize(value: string, q: Pick<Question, 'caseSensitive' | 'ignorePunctuation'> & { options?: string[] }, typedAnswer = true) {
  let v = value.normalize('NFC').replace(/ /g, ' ');
  if (typedAnswer && q.ignorePunctuation !== false) v = v.replace(QUOTES, '').replace(PUNCTUATION, ' ');
  v = v.trim().replace(/\s+/g, ' ');
  return q.caseSensitive === false ? v.toLocaleLowerCase('de') : v;
}

export type Verdict = 'correct' | 'capitalization' | 'incorrect' | 'empty';

/**
 * Deterministic grading. Every entry of `accepted` is one blank / slot, and
 * lists every accepted alternative for it. Case matters by default (German
 * nouns are capitalized); an answer that is right except for letter case is
 * reported as `capitalization`, which still counts as incorrect.
 */
export function verdict(question: Question, response: string[]): Verdict {
  const free = typed(question);
  const norm = (s: string) => normalize(s, question, free);
  const values = response.map(norm);
  if (values.length !== question.accepted.length || values.some(v => !v)) {
    if (question.type === 'multiple' && values.length && values.every(Boolean)) {
      // handled below: multiple choice may select a different number of options
    } else return values.some(Boolean) ? 'incorrect' : 'empty';
  }
  const match = (fold: (s: string) => string) => {
    if (question.type === 'multiple') {
      const chosen = values.map(fold);
      return new Set(chosen).size === chosen.length && chosen.length === question.accepted.length &&
        question.accepted.every(group => group.some(answer => chosen.includes(fold(norm(answer)))));
    }
    return question.accepted.every((group, i) => group.some(answer => fold(norm(answer)) === fold(values[i]!)));
  };
  if (match(s => s)) return 'correct';
  if (question.caseSensitive !== false && free && match(s => s.toLocaleLowerCase('de'))) return 'capitalization';
  return 'incorrect';
}

export function grade(question: Question, response: string[]) {
  return verdict(question, response) === 'correct';
}

export const SKILLS = ['listening', 'reading', 'writing', 'speaking', 'language'] as const;
export type Skill = typeof SKILLS[number];

export function objectiveSummary(questions: Question[], answers: Record<string, string[]>) {
  return SKILLS.map(skill => {
    const items = questions.filter(q => q.skill === skill);
    const correct = items.filter(q => grade(q, answers[q.id] ?? [])).length;
    return { skill, correct, total: items.length };
  });
}

export type SkillResult = { skill: Skill; correct: number; total: number; tasks: number; state: 'scored' | 'notAssessed' | 'none' };
export type AssessmentOutcome = {
  correct: number; total: number; percent: number | null; skills: SkillResult[];
  /**
   * passed / notPassed: objective score against the content's minimumPercent.
   * recorded: scored, but the content defines no pass mark.
   * pending: the result depends on an evaluation that does not exist yet
   * (human review, or no objective items at all). Never a pass.
   */
  status: 'passed' | 'notPassed' | 'recorded' | 'pending';
};

/** Score only what was really evaluated. Writing and speaking stay "Not assessed". */
export function assessmentOutcome(
  questions: Question[], answers: Record<string, string[]>,
  rules: { minimumPercent?: number; requireHumanReview?: boolean; writing?: boolean; speaking?: boolean } = {},
): AssessmentOutcome {
  const summary = objectiveSummary(questions, answers);
  const skills: SkillResult[] = summary.map(s => {
    const tasks = s.total + Number(s.skill === 'writing' && !!rules.writing) + Number(s.skill === 'speaking' && !!rules.speaking);
    return { ...s, tasks, state: s.total ? 'scored' : tasks ? 'notAssessed' : 'none' };
  });
  const correct = summary.reduce((t, s) => t + s.correct, 0);
  const total = questions.length;
  const percent = total ? Math.round((correct / total) * 100) : null;
  let status: AssessmentOutcome['status'];
  if (rules.requireHumanReview || !total) status = 'pending';
  else if (rules.minimumPercent === undefined) status = 'recorded';
  else status = correct * 100 >= rules.minimumPercent * total ? 'passed' : 'notPassed';
  return { correct, total, percent, skills, status };
}

/** Questions answered (every slot filled). */
export function answeredCount(questions: Question[], answers: Record<string, string[]>) {
  return questions.filter(q => answers[q.id]?.length && answers[q.id]!.every(v => v?.trim())).length;
}

export function wordCount(text: string) {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/**
 * v1.0.0 (Day 1) exercises as engine questions, so the old format uses the
 * same player and deterministic grading. Translation items stay self-check
 * (CONTENT_SCHEMA gap 5); multiple choice belongs to the mastery check.
 */
export function legacyQuestions(lesson: Lesson): Question[] {
  const e = lesson.exercises;
  const base = { caseSensitive: true, ignorePunctuation: true, skill: 'language' as const };
  return [
    ...e.sentenceOrder.map((item, i): Question => ({ ...base, id: 'order-' + i, type: 'sentenceOrder',
      prompt: e.instructions.sentenceOrder, options: item.tokens, accepted: [[item.answer]], explanation: e.instructions.sentenceOrder })),
    ...e.correction.map((item, i): Question => ({ ...base, id: 'correction-' + i, type: 'correction',
      prompt: e.instructions.correction, de: item.incorrect, accepted: [[item.answer]], explanation: item.feedback })),
  ];
}

/** v1.0.0 multiple-choice items: they form the Day 1 mastery check. */
export function legacyMastery(lesson: Lesson): Question[] {
  return lesson.exercises.multipleChoice.map((item): Question => ({ id: item.id, type: 'single', prompt: item.question,
    options: item.options, accepted: [[item.options[item.correctIndex]!]], explanation: item.feedback,
    caseSensitive: true, ignorePunctuation: true, skill: 'language' }));
}
