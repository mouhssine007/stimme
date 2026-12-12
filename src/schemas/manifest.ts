/**
 * Curriculum manifest: the single source of truth for which lessons exist and
 * are playable (spec section 16). Lessons absent from the manifest are shown
 * as "content not yet available", never as playable.
 */
import { z } from 'zod';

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
});

export const CurriculumManifestSchema = z.object({
  manifestVersion: z.string().min(1),
  schemaVersion: z.string().regex(/^1\.\d+\.\d+$/),
  generatedAt: z.iso.datetime(),
  level: z.literal('A1'),
  totalDays: z.literal(70),
  lessons: z.array(ManifestLessonEntry),
});

export type CurriculumManifest = z.infer<typeof CurriculumManifestSchema>;
export type ManifestLesson = z.infer<typeof ManifestLessonEntry>;
