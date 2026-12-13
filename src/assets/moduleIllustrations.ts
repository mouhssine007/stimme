import type { ImageSource } from 'expo-image';

/**
 * Module illustrations (docs/ASSET_MANIFEST.md, section MOD).
 * Destination: assets/illustrations/modules/, transparent WebP, 480 × 480, ≤ ~80 KB.
 *
 * None is delivered yet, so `source` is undefined and ModuleArt falls back to
 * the interim crop of assets/illustrations/module-art.png. When a file arrives,
 * add it here, e.g.
 *   source: require('../../assets/illustrations/modules/module-vocabulary.webp'),
 */
export type ModuleIllustration = { id: string; file: string; subject: string; source?: ImageSource };

export const MODULE_ILLUSTRATIONS: Record<string, ModuleIllustration> = {
  vocabulary: { id: 'MOD-01', file: 'module-vocabulary.webp', subject: 'Illustrated vocabulary cards' },
  grammar: { id: 'MOD-02', file: 'module-grammar.webp', subject: 'Grammar book and fountain pen' },
  pronunciation: { id: 'MOD-03', file: 'module-pronunciation.webp', subject: 'Vintage headphones' },
  listening: { id: 'MOD-04', file: 'module-listening.webp', subject: 'Vintage radio' },
  reading: { id: 'MOD-05', file: 'module-reading.webp', subject: 'Open book' },
  speaking: { id: 'MOD-06', file: 'module-speaking.webp', subject: 'Vintage microphone' },
  writing: { id: 'MOD-07', file: 'module-writing.webp', subject: 'Notebook and fountain pen' },
  exercises: { id: 'MOD-08', file: 'module-exercises.webp', subject: 'Illustrated checklist' },
  recall: { id: 'MOD-09', file: 'module-revision.webp', subject: 'Flashcards and calendar' },
  mastery: { id: 'MOD-10', file: 'module-mastery.webp', subject: 'Antique gold trophy' },
};
