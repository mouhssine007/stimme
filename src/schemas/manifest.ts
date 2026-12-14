/**
 * Curriculum manifest: the single source of truth for which lessons exist and
 * are playable (spec section 16). Lessons absent from the manifest are shown
 * as "content not yet available", never as playable.
 */
import { z } from 'zod';
import { isAssessmentDay, weekOfDay } from '@/features/curriculum/framework';

export const ManifestLessonEntry = z.object({
  id: z.string().regex(/^a1-day-\d{3}$/),
  day: z.number().int().min(1).max(70),
  week: z.number().int().min(1).max(10),
  kind: z.enum(['lesson', 'assessment']),
  contentVersion: z.string().min(1),
  /** Path relative to the content base URL, e.g. curriculum/v1/a1/week-01/x.json */
  path: z.string().min(1),
  sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  /** Present when the lesson ships inside the app binary. */
  bundled: z.boolean().default(false),
  /**
   * Publication status. Only `published` lessons are ever playable. `draft`
   * entries (and development fixtures) are treated exactly like a missing
   * lesson: the day shows "Coming soon".
   */
  status: z.enum(['published', 'draft']).default('published'),
  /** Lesson ids that must be completed before this one unlocks (besides day order). */
  prerequisites: z.array(z.string().regex(/^a1-day-\d{3}$/)).default([]),
});

export const CurriculumManifestSchema = z.object({
  manifestVersion: z.string().min(1),
  schemaVersion: z.string().regex(/^1\.\d+\.\d+$/),
  generatedAt: z.iso.datetime(),
  level: z.literal('A1'),
  catalog: z.object({ path: z.string().regex(/^[\w.-]+(?:\/[\w.-]+)*\.json$/).refine(p => !p.split('/').includes('..')), contentVersion: z.string().trim().min(1) }).optional(),
  totalDays: z.literal(70),
  lessons: z.array(ManifestLessonEntry).refine(entries =>
    new Set(entries.map(e => e.day)).size === entries.length &&
    entries.every(e => e.week === weekOfDay(e.day) && e.id === 'a1-day-' + String(e.day).padStart(3, '0')
      && e.kind === (isAssessmentDay(e.day) ? 'assessment' : 'lesson')), 'Inconsistent A1 slots'),
});

export type CurriculumManifest = z.infer<typeof CurriculumManifestSchema>;
export type ManifestLesson = z.infer<typeof ManifestLessonEntry>;
