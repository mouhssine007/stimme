/**
 * Starter content shipped inside the binary so the first lesson works offline
 * without any download (spec section 26). Only manifest entries with
 * `bundled: true` may appear here.
 */
import manifest from '../../../content/bootstrap/manifest.json';
import day001 from '../../../content/bootstrap/a1/linguvera-stimme-a1-day-001.json';

export const bundledManifest: unknown = manifest;

export const bundledLessons: Record<string, unknown> = {
  'a1-day-001': day001,
};
