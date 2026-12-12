/**
 * Central feature availability. A flag is turned on only after the feature
 * is implemented and verified (spec section 29). Disabled modules must never
 * appear as navigation destinations.
 */
export const FEATURES = {
  a1: true,
  a2: false,
  b1: false,
  b2: false,

  // Practice modules: enabled as each phase ships and is verified.
  grammar: false,
  vocabulary: false,
  flashcards: false,
  listening: false,
  speaking: false,
  weeklyAssessments: false,

  // Excluded from V1.
  stories: false,
  career: false,
  ausbildung: false,
  topThema: false,
  goetheB2: false,

  guestMode: true,
  authentication: false,
  cloudSync: false,

  bannerAds: false,
  rewardedAds: false,
  interstitialAds: false,
  appOpenAds: false,
} as const;

export type FeatureKey = keyof typeof FEATURES;
export const isEnabled = (key: FeatureKey): boolean => FEATURES[key];
