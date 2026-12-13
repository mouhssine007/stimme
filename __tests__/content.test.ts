import day001 from '../content/bootstrap/a1/linguvera-stimme-a1-day-001.json';
import docsDay001 from '../docs/linguvera-stimme-a1-day-001.json';
import manifest from '../content/bootstrap/manifest.json';
import { LessonSchema } from '@/schemas/lesson';
import { CurriculumManifestSchema } from '@/schemas/manifest';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { flashcardId, slugifyGerman, vocabularyId } from '@/utils/ids';

describe('Day 1 content contract', () => {
  it('bundled copy is identical to the supplied reference file', () => {
    expect(day001).toEqual(docsDay001);
  });

  it('validates against LessonSchema', () => {
    const result = LessonSchema.safeParse(day001);
    if (!result.success) console.error(result.error.issues);
    expect(result.success).toBe(true);
  });

  it('schedule adds up to the declared duration', () => {
    const lesson = LessonSchema.parse(day001);
    expect(lesson.schedule.reduce((s, x) => s + x.minutes, 0)).toBe(lesson.durationMinutes);
  });

  it('assessment component points add up to the maximum score', () => {
    const lesson = LessonSchema.parse(day001);
    const total = Object.values(lesson.assessment!.components).reduce((s, x) => s + x, 0);
    expect(total).toBe(lesson.assessment!.maximumScore);
  });

  it('rejects a lesson with an out-of-range multiple-choice answer', () => {
    const broken = structuredClone(day001) as { exercises: { multipleChoice: { correctIndex: number }[] } };
    broken.exercises.multipleChoice[0]!.correctIndex = 9;
    expect(LessonSchema.safeParse(broken).success).toBe(false);
  });

  it('listening audio is TTS script only (no fake durations)', () => {
    const lesson = LessonSchema.parse(day001);
    for (const item of lesson.listening) expect(item.audio.type).toBe('tts');
  });
});

describe('Bootstrap manifest', () => {
  it('validates and only marks bundled lessons that are actually bundled', () => {
    const m = CurriculumManifestSchema.parse(manifest);
    expect(m.lessons.map((l) => l.id)).toEqual(['a1-day-001']);
    expect(m.lessons.every((l) => l.bundled)).toBe(true);
  });
});

describe('Stable content IDs', () => {
  it('folds German characters deterministically', () => {
    expect(slugifyGerman('Tschüss')).toBe('tschuess');
    expect(slugifyGerman('Straße')).toBe('strasse');
    expect(slugifyGerman("Wie geht's?")).toBe('wie-geht-s');
    expect(vocabularyId('Guten Morgen')).toBe(vocabularyId('guten  morgen'));
    expect(flashcardId('Danke', 'Thank you')).toBe('fc:danke:thank-you');
  });

  it('extracts a de-duplicated vocabulary index with unique IDs', () => {
    const vocab = extractVocabulary(LessonSchema.parse(day001));
    const ids = vocab.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(vocab).toHaveLength(16 + 6);
    expect(vocab.find((v) => v.id === 'de:das-buch')).toMatchObject({ article: 'das', plural: 'die Bücher' });
  });
});
