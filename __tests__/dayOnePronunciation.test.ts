import { dayOneDrills } from '@/features/curriculum/dayOnePronunciation';
import { letterExamples, swipeStep, umlauts } from '@/features/curriculum/soundLab';
import { verdict } from '@/features/curriculum/engine';
import { questionSchema } from '@/schemas/learning';
import type { Lesson } from '@/schemas/lesson';

const clip = (de: string) => ({ de, audio: de + '.mp3' });
const day = {
  id: 'a1-day-001', alphabet: Object.keys(letterExamples),
  learning: {
    words: ['Bis später','Tschüss'].map(clip),
    sounds: [['wie','wohne'],['heiße','mein'],['wie','Sie'],['ich','nicht'],['Deutsch','heute']]
      .map(group => ({ words: group.map(clip) })),
  },
} as unknown as Lesson;

test('Day 1 has twenty bilingual drills in addition to the spoken models', () => {
  const drills = dayOneDrills(day);
  expect(drills).toHaveLength(20);
  expect(new Set(drills.map(d => d.question.id)).size).toBe(20);
  expect(drills.filter(d => d.letter || d.question.audio)).toHaveLength(17);
  expect(drills.filter(d=>d.diagram).map(d=>d.diagram)).toEqual(['Ä','Ü']);
  for (const {question, letter} of drills) {
    const q = questionSchema.parse(question);
    const answers = q.accepted.map(group => group[0]!);
    if (letter) expect(answers[0]?.startsWith(letter)).toBe(true);
    for (const field of [q.prompt, q.explanation]) {
      expect(field.ar).toMatch(/[ء-ي]/);
      expect(field.en).not.toMatch(/[ء-ي]/);
    }
    expect(verdict(q, answers)).toBe('correct');
    for (const option of q.options ?? []) {
      if (!answers.includes(option)) expect(verdict(q, [option])).toBe('incorrect');
    }
    if (q.type === 'multiple') expect(verdict(q, answers.slice(1))).toBe('incorrect');
    if (q.type === 'dictation') expect(verdict(q, ['wei'])).toBe('incorrect');
  }
});

test('alphabet, short and long vowel models and mirrored horizontal navigation', () => {
  expect(day.alphabet.join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜß');
  expect(umlauts.map(c=>c.examples.map(e=>e.ipa))).toEqual([['ɛ','ɛː'],['œ','øː'],['ʏ','yː']]);
  for (const c of umlauts) {
    expect(c.steps.en).toHaveLength(3);
    expect(c.steps.ar).toHaveLength(3);
  }
  expect(swipeStep(-70,10,false)).toBe(1);
  expect(swipeStep(-70,10,true)).toBe(-1);
  expect(swipeStep(70,10,true)).toBe(1);
  expect(swipeStep(50,80,false)).toBe(0);
  expect(swipeStep(20,0,true)).toBe(0);
});

test('no cross-lesson drills or missing clip references', () => {
  expect(dayOneDrills({...day, id: 'a1-day-002'})).toEqual([]);
  expect(dayOneDrills({...day, learning: undefined, alphabet: []})).toEqual([]);
  expect(dayOneDrills({...day, alphabet: []}).some(d => d.letter)).toBe(false);
  const silent = dayOneDrills({...day,learning:{...day.learning!,words:[],sounds:[{...day.learning!.sounds![0]!,words:[]}]}});
  expect(silent).toHaveLength(20);
  for (const {question:q,letter} of silent) {
    questionSchema.parse(q);
    if (!letter) expect(q.prompt.en).not.toMatch(/listen|you hear/i);
  }
});
