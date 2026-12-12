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
  | 'FR-01B'
  | 'FR-02B'
  | 'WC-01'
  | 'WC-02'
  | 'WC-03'
  | 'WC-04'
  | `WC-05-${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10'}`
  | 'WC-06'
  | `CA-${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10'}`;

export type IllustrationEntry = {
  /** Target file name from the manifest. */
  file: string;
  /** Master size to deliver, shown on dev placeholders. */
  master: string;
  /** Transparent character art (Fritz) vs. full-bleed scene. */
  kind: 'character' | 'scene';
  source?: ImageSource;
};

export const ILLUSTRATIONS: Record<IllustrationId, IllustrationEntry> = {
  'FR-01': {
    file: 'fritz-welcome.webp',
    master: '1080×1080',
    kind: 'character',
    source: require('../../assets/illustrations/fritz/fritz-welcome.webp'),
  },
  'FR-02': {
    file: 'fritz-studying.webp',
    master: '1080×1080',
    kind: 'character',
    source: require('../../assets/illustrations/fritz/fritz-studying.webp'),
  },
  'FR-03': {
    file: 'fritz-listening.webp',
    master: '1080×1080',
    kind: 'character',
    source: require('../../assets/illustrations/fritz/fritz-listening.webp'),
  },
  'FR-04': {
    file: 'fritz-speaking.webp',
    master: '1080×1080',
    kind: 'character',
    source: require('../../assets/illustrations/fritz/fritz-speaking.webp'),
  },
  'FR-05': {
    file: 'fritz-celebrating.webp',
    master: '1080×1080',
    kind: 'character',
    source: require('../../assets/illustrations/fritz/fritz-celebrating.webp'),
  },
  'FR-06': {
    file: 'fritz-encouraging.webp',
    master: '1080×1080',
    kind: 'character',
    source: require('../../assets/illustrations/fritz/fritz-encouraging.webp'),
  },
  /**
   * Eyes-closed blink frames, must be pixel-aligned with FR-01 / FR-02.
   * fritz-studying-blink.webp was delivered (2026-12-12) but is not wired:
   * it is drawn at a different scale than FR-02, and FR-02 already has
   * closed, smiling eyes, so there is no open-eye frame to blink from.
   */
  'FR-01B': { file: 'fritz-welcome-blink.webp', master: '1080×1080', kind: 'character' },
  'FR-02B': { file: 'fritz-studying-blink.webp', master: '1080×1080', kind: 'character' },
  'WC-01': { file: 'onboarding/willkommen.webp', master: '1080×1350', kind: 'scene' },
  'WC-02': { file: 'onboarding/journey.webp', master: '1080×1350', kind: 'scene' },
  'WC-03': { file: 'onboarding/goal.webp', master: '1080×810', kind: 'scene' },
  'WC-04': {
    file: 'heidelberg/home-hero.webp',
    master: '1080×608',
    kind: 'scene',
    source: require('../../assets/illustrations/heidelberg/home-hero.webp'),
  },
  'WC-05-01': { file: 'heidelberg/map/map-week-01.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-02': { file: 'heidelberg/map/map-week-02.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-03': { file: 'heidelberg/map/map-week-03.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-04': { file: 'heidelberg/map/map-week-04.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-05': { file: 'heidelberg/map/map-week-05.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-06': { file: 'heidelberg/map/map-week-06.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-07': { file: 'heidelberg/map/map-week-07.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-08': { file: 'heidelberg/map/map-week-08.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-09': { file: 'heidelberg/map/map-week-09.webp', master: '1080×1760', kind: 'scene' },
  'WC-05-10': { file: 'heidelberg/map/map-week-10.webp', master: '1080×1760', kind: 'scene' },
  'WC-06': { file: 'heidelberg/learn-header.webp', master: '1080×432', kind: 'scene' },
  'CA-01': {
    file: 'categories/cat-foundations.webp',
    master: '480×480',
    kind: 'scene',
    source: require('../../assets/illustrations/categories/cat-foundations.webp'),
  },
  'CA-02': { file: 'categories/cat-nouns.webp', master: '480×480', kind: 'scene' },
  'CA-03': { file: 'categories/cat-verbs.webp', master: '480×480', kind: 'scene' },
  'CA-04': { file: 'categories/cat-family.webp', master: '480×480', kind: 'scene' },
  'CA-05': { file: 'categories/cat-routines.webp', master: '480×480', kind: 'scene' },
  'CA-06': { file: 'categories/cat-food.webp', master: '480×480', kind: 'scene' },
  'CA-07': { file: 'categories/cat-home.webp', master: '480×480', kind: 'scene' },
  'CA-08': { file: 'categories/cat-transport.webp', master: '480×480', kind: 'scene' },
  'CA-09': { file: 'categories/cat-health.webp', master: '480×480', kind: 'scene' },
  'CA-10': { file: 'categories/cat-assessment.webp', master: '480×480', kind: 'scene' },
};
