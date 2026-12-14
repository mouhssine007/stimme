import type { Lesson } from '@/schemas/lesson';

export type LabCard = {
  letter: string;
  /** Mouth diagram. Only vowels with a matching model have one. */
  shape?: { opening: number; width: number; tongueY: number; rounded: boolean };
  examples: { ipa?: string; word: string }[];
  steps: Record<'en'|'ar', string[]>;
  /** Day 1 umlaut cards label their examples short then long. */
  lengths?: boolean;
  /** Recorded model in the lesson (R2 content path); Day 1 uses the local alphabet clips. */
  audio?: string;
  ipa?: string;
};

export const umlauts: LabCard[] = ([
  { letter: 'Ä', shape: { opening: 19, width: 57, tongueY: 95, rounded: false },
    examples: [{ ipa: 'ɛ', word: 'Äpfel' }, { ipa: 'ɛː', word: 'Käse' }],
    steps: {
      en: ['Open your jaw a little more than for a long E.', 'Keep the front of your tongue raised slightly.', 'Leave your lips unrounded. Long Ä can also sound like [eː].'],
      ar: ['افتح فكّك أكثر قليلًا من وضع نطق E الطويلة.', 'ارفع مقدّمة لسانك قليلًا.', 'أبقِ شفتيك من دون تدوير. قد تُنطق Ä الطويلة أيضًا مثل [eː].'],
    } },
  { letter: 'Ö', shape: { opening: 16, width: 25, tongueY: 78, rounded: true },
    examples: [{ ipa: 'œ', word: 'zwölf' }, { ipa: 'øː', word: 'schön' }],
    steps: {
      en: ['Begin with a long E and keep your tongue forward.', 'Round your lips without pulling your tongue back.', 'For short Ö, lower your tongue a little and shorten the sound.'],
      ar: ['ابدأ بنطق E طويلة وأبقِ لسانك في مقدمة الفم.', 'دوّر شفتيك من دون سحب لسانك إلى الخلف.', 'لنطق Ö القصيرة، اخفض لسانك قليلًا واختصر زمن الصوت.'],
    } },
  { letter: 'Ü', shape: { opening: 11, width: 17, tongueY: 67, rounded: true },
    examples: [{ ipa: 'ʏ', word: 'Tschüss' }, { ipa: 'yː', word: 'Tür' }],
    steps: {
      en: ['Start with a long I. Keep your tongue high and forward.', 'Round your lips as for U, keeping your tongue in place.', 'For short Ü, relax your tongue slightly and make a brief sound.'],
      ar: ['ابدأ بنطق I طويلة وارفع لسانك نحو مقدّمة الفم.', 'دوّر شفتيك كما في نطق U مع تثبيت اللسان.', 'لنطق Ü القصيرة، أرخِ لسانك قليلًا واجعل الصوت قصيرًا.'],
    } },
] as LabCard[]).map(card => ({ ...card, lengths: true }));

export function swipeStep(dx: number, dy: number, rtl: boolean) {
  if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0;
  return (dx < 0) !== rtl ? 1 : -1;
}

export const letterExamples: Record<string,string> = {
  A:'Abend', B:'Buch', C:'Café', D:'Danke', E:'Esel', F:'Frau', G:'Guten Tag', H:'Hallo',
  I:'ich', J:'ja', K:'Kind', L:'Lampe', M:'Mann', N:'Name', O:'Oma', P:'Papier',
  Q:'Quelle', R:'Rose', S:'Sie', T:'Tag', U:'Uhr', V:'Vater', W:'wie', X:'Taxi',
  Y:'Yoga', Z:'Zeit', Ä:'Äpfel', Ö:'schön', Ü:'Tür', ß:'heiße',
};

const shapeFor = (target: string) => umlauts.find(c => c.letter === target.trim().toUpperCase())?.shape;

/**
 * Sound Lab cards for a lesson. Day 1 keeps its umlaut models; later days use their own
 * sounds: target, IPA, the lesson's bilingual instructions and the recorded model.
 */
export function lessonLabCards(lesson: Lesson): LabCard[] {
  if (lesson.id === 'a1-day-001') return umlauts;
  return (lesson.learning?.sounds ?? []).map(sound => ({
    letter: sound.target,
    ipa: sound.ipa,
    shape: shapeFor(sound.target),
    examples: (sound.words ?? []).map(w => ({ word: w.de })),
    steps: {
      en: sound.instructions.en.split(/\n+/).filter(Boolean),
      ar: sound.instructions.ar.split(/\n+/).filter(Boolean),
    },
    audio: sound.audio ?? sound.words?.find(w => w.audio)?.audio,
  }));
}
