/**
 * Stable, deterministic IDs for content items that the v1.0.0 JSON does not
 * identify explicitly (vocabulary, flashcards). The same German text always
 * yields the same ID across lessons, which is what de-duplicates them.
 */
const GERMAN_FOLD: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

export function slugifyGerman(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[äöüß]/g, (c) => GERMAN_FOLD[c] ?? c)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const vocabularyId = (german: string) => `de:${slugifyGerman(german)}`;

/** Flashcards are unique per vocabulary ID and meaning (spec section 20). */
export const flashcardId = (german: string, englishMeaning: string) =>
  `fc:${slugifyGerman(german)}:${slugifyGerman(englishMeaning)}`;
