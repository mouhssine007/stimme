/**
 * Learner preferences collected in onboarding and edited in Profile.
 * Stored locally (SQLite user_preferences); no registration required.
 */
import { z } from 'zod';

export const DAILY_GOALS = [15, 30, 60, 120, 'flexible'] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];

export const MOTIVATIONS = ['goethe', 'ausbildung', 'employment', 'study', 'integration', 'personal'] as const;
export type Motivation = (typeof MOTIVATIONS)[number];

export const STARTING_POINTS = ['absolute_beginner', 'a1_learner'] as const;
export type StartingPoint = (typeof STARTING_POINTS)[number];

export const PreferencesSchema = z.object({
  onboardingCompleted: z.boolean().default(false),
  learnerName: z.string().trim().max(40).nullable().default(null),
  startingPoint: z.enum(STARTING_POINTS).nullable().default(null),
  dailyGoal: z.union([z.literal(15), z.literal(30), z.literal(60), z.literal(120), z.literal('flexible')]).nullable().default(null),
  motivations: z.array(z.enum(MOTIVATIONS)).default([]),
  fritzFirstWelcomeSeen: z.boolean().default(false),
  companionEnabled: z.boolean().default(true),
  /** Fritz's prerecorded German voice lines (respects silent mode and screen readers). */
  fritzVoiceEnabled: z.boolean().default(true),
  /** Local calendar date (YYYY-MM-DD) of the last daily welcome. */
  lastDailyWelcomeDate: z.string().nullable().default(null),
});

export type Preferences = z.infer<typeof PreferencesSchema>;
export const DEFAULT_PREFERENCES: Preferences = PreferencesSchema.parse({});
export const PREFERENCE_KEYS = Object.keys(DEFAULT_PREFERENCES) as (keyof Preferences)[];

/** Parse stored key/value rows; unknown or corrupt values fall back to defaults. */
export function parseStoredPreferences(rows: { key: string; value: string }[]): Preferences {
  const raw: Record<string, unknown> = {};
  for (const { key, value } of rows) {
    try {
      raw[key] = JSON.parse(value);
    } catch {
      // ignore corrupt value
    }
  }
  const result = PreferencesSchema.safeParse(raw);
  if (result.success) return result.data;
  const merged: Record<string, unknown> = { ...DEFAULT_PREFERENCES };
  for (const key of PREFERENCE_KEYS) {
    const single = PreferencesSchema.shape[key].safeParse(raw[key]);
    if (single.success) merged[key] = single.data;
  }
  return PreferencesSchema.parse(merged);
}

/** Local calendar date key, e.g. 2026-12-12 (not UTC). */
export function localDateKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Spec §14: at most once per local calendar day, only after the first welcome, and only if enabled. */
export function shouldShowDailyWelcome(p: Preferences, today: string): boolean {
  return p.onboardingCompleted && p.fritzFirstWelcomeSeen && p.companionEnabled && p.lastDailyWelcomeDate !== today;
}
