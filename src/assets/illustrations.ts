import type { ImageSource } from 'expo-image';

/**
 * Production illustration registry (docs/ASSET_MANIFEST.md).
 *
 * Every illustrated slot in the UI is addressed by its manifest ID. Until an
 * asset is delivered, `source` stays undefined and the slot renders a
 * placeholder with the same size, placement and composition. Production art
 * is never cropped from the design boards.
 *
 * When a file is delivered, add it here, e.g.
 *   source: require('../../assets/illustrations/heidelberg/home-hero.webp'),
 */
export type IllustrationId =
  | 'FR-01'
  | 'FR-02'
  | 'FR-03'
  | 'FR-04'
  | 'FR-05'
  | 'FR-06'
  | 'WC-01'
  | 'WC-02'
  | 'WC-03'
  | 'WC-04'
  | 'WC-05'
  | 'WC-06'
  | 'CA-01';

export type IllustrationEntry = {
  /** Target file name from the manifest. */
  file: string;
  /** Master size to deliver, shown on dev placeholders. */
  master: string;
  /** Transparent character art (Fritz) vs. full-bleed scene. */
  kind: 'character' | 'scene';
  source?: ImageSource;
  /**
   * Temporary low-resolution stand-in cut from an owner-supplied preview
   * image (assets/illustrations/_preview). Never ships: replace with the
   * full-size production file before release.
   */
  preview?: boolean;
};

export const ILLUSTRATIONS: Record<IllustrationId, IllustrationEntry> = {
  'FR-01': { file: 'fritz-welcome.webp', master: '1080×1080', kind: 'character' },
  'FR-02': {
    file: 'fritz-studying.webp',
    master: '1080×1080',
    kind: 'character',
    source: require('../../assets/illustrations/_preview/fritz-studying.webp'),
    preview: true,
  },
  'FR-03': { file: 'fritz-listening.webp', master: '1080×1080', kind: 'character' },
  'FR-04': { file: 'fritz-speaking.webp', master: '1080×1080', kind: 'character' },
  'FR-05': { file: 'fritz-celebrating.webp', master: '1080×1080', kind: 'character' },
  'FR-06': { file: 'fritz-encouraging.webp', master: '1080×1080', kind: 'character' },
  'WC-01': { file: 'onboarding/willkommen.webp', master: '1080×1350', kind: 'scene' },
  'WC-02': { file: 'onboarding/journey.webp', master: '1080×1350', kind: 'scene' },
  'WC-03': { file: 'onboarding/goal.webp', master: '1080×810', kind: 'scene' },
  'WC-04': {
    file: 'heidelberg/home-hero.webp',
    master: '1290×1080',
    kind: 'scene',
    source: require('../../assets/illustrations/_preview/home-hero.webp'),
    preview: true,
  },
  'WC-05': { file: 'heidelberg/map-week-01.webp', master: '1080×1620', kind: 'scene' },
  'WC-06': { file: 'heidelberg/learn-header.webp', master: '1080×432', kind: 'scene' },
  'CA-01': {
    file: 'categories/cat-foundations.webp',
    master: '480×480',
    kind: 'scene',
    source: require('../../assets/illustrations/_preview/cat-foundations.webp'),
    preview: true,
  },
};
