/** Approved 70-day A1 Heidelberg framework (spec §16). Structure only, not lesson content. */
export const A1_TOTAL_DAYS = 70;
export const DAYS_PER_WEEK = 7;

export const A1_WEEK_THEMES = [
  'foundations',
  'nounsArticles',
  'pronounsVerbs',
  'family',
  'routines',
  'foodShopping',
  'homeDirections',
  'transport',
  'healthLeisure',
  'consolidation',
] as const;

export type WeekTheme = (typeof A1_WEEK_THEMES)[number];

export const weekOfDay = (day: number) => Math.ceil(day / DAYS_PER_WEEK);
/** Every seventh learning day is an assessment. */
export const isAssessmentDay = (day: number) => day % DAYS_PER_WEEK === 0;
