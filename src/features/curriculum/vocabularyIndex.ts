import type { Lesson } from '@/schemas/lesson';
import { vocabularyId } from '@/utils/ids';

export type VocabularyEntry = {
  id: string;
  lessonId: string;
  de: string;
  article?: 'der' | 'die' | 'das';
  plural?: string;
  meaning: { en: string; ar: string };
  partOfSpeech: 'phrase' | 'noun';
};

/**
 * Build the de-duplicated vocabulary index for one lesson from its
 * `vocabulary` (phrases) and `nouns` arrays. Nouns keep article and plural.
 */
export function extractVocabulary(lesson: Lesson): VocabularyEntry[] {
  const byId = new Map<string, VocabularyEntry>();

  for (const v of lesson.vocabulary) {
    const id = vocabularyId(v.de);
    if (!byId.has(id)) {
      byId.set(id, { id, lessonId: lesson.id, de: v.de, meaning: { en: v.en, ar: v.ar }, partOfSpeech: 'phrase' });
    }
  }
  for (const n of lesson.nouns) {
    const id = vocabularyId(`${n.article} ${n.singular}`);
    byId.set(id, {
      id,
      lessonId: lesson.id,
      de: n.singular,
      article: n.article,
      plural: n.plural,
      meaning: n.meaning,
      partOfSpeech: 'noun',
    });
  }
  for (const w of lesson.learning?.words ?? []) {
    const id = vocabularyId([w.article, w.de].filter(Boolean).join(' '));
    byId.set(id, { id, lessonId: lesson.id, de: w.de, article: w.article, plural: w.plural,
      meaning: { en: w.en, ar: w.ar }, partOfSpeech: w.article ? 'noun' : 'phrase' });
  }
  return [...byId.values()];
}
