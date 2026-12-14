import type { Lesson } from '@/schemas/lesson';
import { dayOneDrills, type Drill } from './dayOnePronunciation';

type Pair = { en: string; ar: string };
type Clip = { de: string; en: string; ar: string; audio: string; sound?: { target: string; ipa?: string } };

const prompts = {
  word: { en: 'Listen. Which word do you hear?', ar: 'استمع. أيّ كلمة تسمع؟' },
  sound: { en: 'Listen. Which sound is in this word?', ar: 'استمع. أيّ صوت تسمعه في هذه الكلمة؟' },
  write: { en: 'Listen and type the word you hear.', ar: 'استمع واكتب الكلمة التي تسمعها.' },
};
const heard = (c: Clip): Pair => ({ en: `You heard “${c.de}” (${c.en}).`, ar: `سمعت «${c.de}» (${c.ar}).` });
const contains = (c: Clip): Pair => {
  const ipa = c.sound?.ipa ? ` [${c.sound.ipa}]` : '';
  return { en: `“${c.de}” has the sound ${c.sound!.target}${ipa}.`, ar: `في «${c.de}» نسمع الصوت ${c.sound!.target}${ipa}.` };
};

// Stable order so a learner sees the same quiz every time and options are not always first.
function hash(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return h;
}
const mix = <T,>(items: T[], seed: string, key: (x: T) => string) =>
  [...items].sort((a, b) => hash(seed + key(a)) - hash(seed + key(b)));

/**
 * Twenty listening drills for a lesson, using only recordings the lesson already has.
 * Day 1 keeps its hand-written set. Later days build theirs from their own sounds and words:
 * word recognition, sound identification and dictation, all bilingual.
 */
export function practiceDrills(lesson: Lesson, total = 20): Drill[] {
  if (lesson.id === 'a1-day-001') return dayOneDrills(lesson);
  const learning = lesson.learning;
  if (!learning?.sounds?.length) return [];
  const single = (de: string) => /^[\p{L}ß-]+$/u.test(de) && de.length <= 14;
  const soundClips: Clip[] = learning.sounds.flatMap(s => (s.words ?? [])
    .filter(w => w.audio && single(w.de))
    .map(w => ({ de: w.de, en: w.en, ar: w.ar, audio: w.audio!, sound: { target: s.target, ipa: s.ipa } })));
  const seen = new Set(soundClips.map(c => c.de));
  const wordClips: Clip[] = (learning.words ?? [])
    .filter(w => w.audio && single(w.de) && !seen.has(w.de) && (seen.add(w.de), true))
    .map(w => ({ de: w.de, en: w.en, ar: w.ar, audio: w.audio! }));
  const pool = [...soundClips, ...wordClips];
  const targets = [...new Set(learning.sounds.map(s => s.target))];
  if (pool.length < 3) return [];
  const short = lesson.id.replace(/^a1-day-/, 'd');
  const drills: Drill[] = [];
  const push = (c: Clip, prompt: Pair, explanation: Pair, answer: string, options?: string[]) =>
    drills.push({ question: {
      id: `${short}-pr-${String(drills.length + 1).padStart(2, '0')}`, prompt, explanation, audio: c.audio,
      options, type: options ? 'single' : 'dictation', skill: 'listening',
      accepted: [[answer]], caseSensitive: !!options, ignorePunctuation: true,
    } as Drill['question'] });
  const distractors = (c: Clip) =>
    mix(pool.filter(o => o.de.toLowerCase() !== c.de.toLowerCase()), c.de, o => o.de).slice(0, 2).map(o => o.de);

  // 1. Each sound word: which of the day's sounds does it contain?
  if (targets.length >= 2) for (const c of soundClips) {
    const answer = c.sound!.target;
    push(c, prompts.sound, contains(c), answer, mix([answer, ...targets.filter(t => t !== answer).slice(0, 2)], c.de, x => x));
  }
  // 2. Then alternate word recognition and dictation over the day's clips, starting with new words.
  const rest = [...mix(wordClips, lesson.id, c => c.de), ...mix(soundClips, lesson.id, c => c.de)];
  for (let i = 0; drills.length < total && i < rest.length; i++) {
    const c = rest[i]!;
    if (i % 2 === 0) push(c, prompts.word, heard(c), c.de, mix([c.de, ...distractors(c)], c.audio, x => x));
    else push(c, prompts.write, heard(c), c.de);
  }
  return drills.slice(0, total);
}
