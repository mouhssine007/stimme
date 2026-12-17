import { catalogSchema } from '@/schemas/catalog';
import type { SQLiteDatabase } from 'expo-sqlite';
import { LessonSchema, type Lesson } from '@/schemas/lesson';
import { CurriculumManifestSchema, type CurriculumManifest } from '@/schemas/manifest';
import type { CurriculumRepository, LessonRepository, LoadResult } from '@/repositories/types';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { bundledLessons, bundledManifest } from './bundled';
import { fetchJson as download } from '../net/fetchJson';

type Config = {
  /** https base for lesson paths in the manifest (R2 delivery domain). */
  contentBaseUrl?: string;
  /** https URL of manifest/latest.json. */
  manifestUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

function cachedJson(json: string): unknown {
  try { return JSON.parse(json); } catch { return null; }
}

const issuesOf = (e: { issues: { path: PropertyKey[]; message: string }[] }) =>
  e.issues.slice(0, 10).map((i) => `${i.path.map(String).join('.')}: ${i.message}`);

async function fetchJson(url: string, fetchImpl: typeof fetch, timeoutMs: number): Promise<unknown> {
  if (!url.startsWith('https://')) throw new Error('Remote content must use HTTPS');
  return download(url, { fetchImpl, timeoutMs, headers: { Accept: 'application/json' } });
}

/**
 * ContentCache-backed curriculum and lesson repository.
 * Resolution order: SQLite cache -> bundled starter content -> R2 (if configured).
 * Every payload is validated with Zod before it is cached or returned.
 */
export function createContentRepository(
  db: SQLiteDatabase,
  config: Config = {},
): CurriculumRepository & LessonRepository {
  const fetchImpl = config.fetchImpl ?? fetch;
  const timeoutMs = config.timeoutMs ?? 10_000;
  // A preview server and production may both publish A1 with different lessons.
  // The existing key is retained for callers without a remote source.
  const manifestCacheKey = config.manifestUrl ? `A1:${config.manifestUrl}` : 'A1';
  const manifestPath = __DEV__ && config.manifestUrl?.startsWith('https://')
    ? new URL(config.manifestUrl).pathname : undefined;

  const parsedBundledManifest = CurriculumManifestSchema.parse(bundledManifest);

  async function getLocalManifest(): Promise<CurriculumManifest> {
    const row = await db.getFirstAsync<{ json: string }>(
      'SELECT json FROM content_manifests WHERE level = ?', manifestCacheKey,
    );
    if (row) {
      const cached = CurriculumManifestSchema.safeParse(cachedJson(row.json));
      if (cached.success) return cached.data;
    }
    return parsedBundledManifest;
  }

  // The catalog is an immutable JSON payload. Its reserved cache key cannot
  // collide with a lesson ID and never creates a progress or vocabulary row.
  async function getCatalog(manifest: CurriculumManifest, localOnly = false) {
    const ref = manifest.catalog;
    if (!ref) return null;
    const row = await db.getFirstAsync<{ json: string }>(
      'SELECT json FROM cached_lessons WHERE lesson_id = ? AND content_version = ?', 'catalog:A1', ref.contentVersion);
    const schema = catalogSchema.refine(c => c.contentVersion === ref.contentVersion && c.items.every(item =>
      item.kind !== 'reference' || item.status === 'draft' ||
      manifest.lessons.some(entry => entry.status === 'published' && entry.id === item.lessonId)));
    const cached = row && schema.safeParse(cachedJson(row.json));
    if (cached?.success) return cached.data;
    if (localOnly) return null;
    if (!config.contentBaseUrl) throw new Error('Missing content origin');
    const catalog = schema.parse(await fetchJson(config.contentBaseUrl.replace(/\/+$/, '') + '/' + ref.path, fetchImpl, timeoutMs));
    await db.runAsync('INSERT OR REPLACE INTO cached_lessons (lesson_id, content_version, json, source, cached_at) VALUES (?, ?, ?, ?, ?)',
      'catalog:A1', ref.contentVersion, JSON.stringify(catalog), 'remote', Date.now());
    return catalog;
  }

  async function refreshManifest(): Promise<LoadResult<CurriculumManifest>> {
    if (!config.manifestUrl) return { ok: true, value: await getLocalManifest(), source: 'cache' };
    try {
      const raw = await fetchJson(config.manifestUrl, fetchImpl, timeoutMs);
      const parsed = CurriculumManifestSchema.safeParse(raw);
      if (!parsed.success) {
        if (manifestPath) console.warn('[curriculum] invalid remote manifest', manifestPath, issuesOf(parsed.error));
        return { ok: false, error: { kind: 'invalid_content', id: 'manifest', issues: issuesOf(parsed.error) } };
      }
      if (manifestPath) console.info('[curriculum] validated remote manifest', manifestPath, parsed.data.manifestVersion,
        parsed.data.lessons.filter(lesson => lesson.status === 'published').length);
      const local = await getLocalManifest();
      if (JSON.stringify(parsed.data) === JSON.stringify(local) && (!local.catalog || await getCatalog(local,true))) return { ok: true, value: local, source: 'remote' };
      // Validate and cache every published lesson before switching the active manifest, so a newly
      // published week only becomes visible once all of its lessons are valid on this device.
      await getCatalog(parsed.data);
      for (const entry of parsed.data.lessons.filter(l => l.status === 'published')) {
        const staged = await resolveLesson(entry.id, parsed.data);
        if (!staged.ok) return staged;
      }
      await db.runAsync(
        `INSERT INTO content_manifests (level, manifest_version, json, source, fetched_at)
         VALUES (?, ?, ?, 'remote', ?)
         ON CONFLICT(level) DO UPDATE SET manifest_version = excluded.manifest_version,
           json = excluded.json, source = excluded.source, fetched_at = excluded.fetched_at`,
        manifestCacheKey, parsed.data.manifestVersion,
        JSON.stringify(parsed.data),
        Date.now(),
      );
      return { ok: true, value: parsed.data, source: 'remote' };
    } catch (e) {
      if (manifestPath) console.info('[curriculum] remote manifest unavailable', manifestPath);
      return { ok: false, error: { kind: 'network', id: 'manifest', message: (e as Error).message } };
    }
  }

  async function cacheLesson(lesson: Lesson, contentVersion: string, source: 'bundled' | 'remote', sourceJson: unknown) {
    // One transaction: a lesson and its vocabulary index rows are stored together or not at all.
    await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT OR REPLACE INTO cached_lessons (lesson_id, content_version, json, source, cached_at)
       VALUES (?, ?, ?, ?, ?)`,
      lesson.id,
      contentVersion,
      JSON.stringify(sourceJson),
      source,
      Date.now(),
    );
    // Keep the de-duplicated vocabulary index in step with cached content.
    for (const v of extractVocabulary(lesson)) {
      await db.runAsync(
        `INSERT INTO vocabulary_index
           (vocabulary_id, first_lesson_id, german, article, plural, part_of_speech, meaning_en, meaning_ar)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(vocabulary_id) DO UPDATE SET
          meaning_en=excluded.meaning_en, meaning_ar=excluded.meaning_ar, plural=excluded.plural, article=excluded.article
          WHERE vocabulary_index.first_lesson_id=excluded.first_lesson_id`,
        v.id,
        v.lessonId,
        v.de,
        v.article ?? null,
        v.plural ?? null,
        v.partOfSpeech,
        v.meaning.en,
        v.meaning.ar,
      );
    }
    });
  }

  async function resolveLesson(lessonId: string, manifest: CurriculumManifest): Promise<LoadResult<Lesson>> {
    const entry = manifest.lessons.find((l) => l.id === lessonId);
    if (!entry || entry.status === 'draft') return { ok: false, error: { kind: 'not_available', id: lessonId } };

    const schema = LessonSchema.refine(l => l.id === entry.id && l.day === entry.day && l.week === entry.week,
      'Lesson must match its manifest slot');
    const cached = await db.getFirstAsync<{ json: string }>(
      'SELECT json FROM cached_lessons WHERE lesson_id = ? AND content_version = ?',
      lessonId,
      entry.contentVersion,
    );
    if (cached) {
      const parsed = schema.safeParse(cachedJson(cached.json));
      if (parsed.success) return { ok: true, value: parsed.data, source: 'cache' };
    }

    const bundled = entry.bundled ? bundledLessons[lessonId] : undefined;
    if (bundled !== undefined) {
      const parsed = schema.safeParse(bundled);
      if (!parsed.success) {
        return { ok: false, error: { kind: 'invalid_content', id: lessonId, issues: issuesOf(parsed.error) } };
      }
      await cacheLesson(parsed.data, entry.contentVersion, 'bundled', bundled);
      return { ok: true, value: parsed.data, source: 'bundled' };
    }

    if (!config.contentBaseUrl) return { ok: false, error: { kind: 'not_available', id: lessonId } };
    try {
      const url = `${config.contentBaseUrl.replace(/\/+$/, '')}/${entry.path.replace(/^\/+/, '')}`;
      const raw = await fetchJson(url, fetchImpl, timeoutMs);
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        return { ok: false, error: { kind: 'invalid_content', id: lessonId, issues: issuesOf(parsed.error) } };
      }
      await cacheLesson(parsed.data, entry.contentVersion, 'remote', raw);
      return { ok: true, value: parsed.data, source: 'remote' };
    } catch (e) {
      return { ok: false, error: { kind: 'network', id: lessonId, message: (e as Error).message } };
    }
  }

  return { getLocalManifest, refreshManifest, getCatalog,
    getLesson: async id => resolveLesson(id, await getLocalManifest()) };
}
