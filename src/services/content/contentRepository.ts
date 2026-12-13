import type { SQLiteDatabase } from 'expo-sqlite';
import { LessonSchema, type Lesson } from '@/schemas/lesson';
import { CurriculumManifestSchema, type CurriculumManifest } from '@/schemas/manifest';
import type { CurriculumRepository, LessonRepository, LoadResult } from '@/repositories/types';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { bundledLessons, bundledManifest } from './bundled';

type Config = {
  /** https base for lesson paths in the manifest (R2 delivery domain). */
  contentBaseUrl?: string;
  /** https URL of manifest/latest.json. */
  manifestUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

const issuesOf = (e: { issues: { path: PropertyKey[]; message: string }[] }) =>
  e.issues.slice(0, 10).map((i) => `${i.path.map(String).join('.')}: ${i.message}`);

async function fetchJson(url: string, fetchImpl: typeof fetch, timeoutMs: number): Promise<unknown> {
  if (!url.startsWith('https://')) throw new Error('Remote content must use HTTPS');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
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

  const parsedBundledManifest = CurriculumManifestSchema.parse(bundledManifest);

  async function getLocalManifest(): Promise<CurriculumManifest> {
    const row = await db.getFirstAsync<{ json: string }>(
      "SELECT json FROM content_manifests WHERE level = 'A1'",
    );
    if (row) {
      const cached = CurriculumManifestSchema.safeParse(JSON.parse(row.json));
      if (cached.success) return cached.data;
    }
    return parsedBundledManifest;
  }

  async function refreshManifest(): Promise<LoadResult<CurriculumManifest>> {
    if (!config.manifestUrl) return { ok: true, value: await getLocalManifest(), source: 'cache' };
    try {
      const raw = await fetchJson(config.manifestUrl, fetchImpl, timeoutMs);
      const parsed = CurriculumManifestSchema.safeParse(raw);
      if (!parsed.success) {
        return { ok: false, error: { kind: 'invalid_content', id: 'manifest', issues: issuesOf(parsed.error) } };
      }
      await db.runAsync(
        `INSERT INTO content_manifests (level, manifest_version, json, source, fetched_at)
         VALUES ('A1', ?, ?, 'remote', ?)
         ON CONFLICT(level) DO UPDATE SET manifest_version = excluded.manifest_version,
           json = excluded.json, source = excluded.source, fetched_at = excluded.fetched_at`,
        parsed.data.manifestVersion,
        JSON.stringify(parsed.data),
        Date.now(),
      );
      return { ok: true, value: parsed.data, source: 'remote' };
    } catch (e) {
      return { ok: false, error: { kind: 'network', id: 'manifest', message: (e as Error).message } };
    }
  }

  async function cacheLesson(lesson: Lesson, contentVersion: string, source: 'bundled' | 'remote') {
    await db.runAsync(
      `INSERT OR REPLACE INTO cached_lessons (lesson_id, content_version, json, source, cached_at)
       VALUES (?, ?, ?, ?, ?)`,
      lesson.id,
      contentVersion,
      JSON.stringify(lesson),
      source,
      Date.now(),
    );
    // Keep the de-duplicated vocabulary index in step with cached content.
    for (const v of extractVocabulary(lesson)) {
      await db.runAsync(
        `INSERT OR IGNORE INTO vocabulary_index
           (vocabulary_id, first_lesson_id, german, article, plural, part_of_speech, meaning_en, meaning_ar)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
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
  }

  async function getLesson(lessonId: string): Promise<LoadResult<Lesson>> {
    const manifest = await getLocalManifest();
    const entry = manifest.lessons.find((l) => l.id === lessonId);
    if (!entry) return { ok: false, error: { kind: 'not_available', id: lessonId } };

    const schema = LessonSchema.refine(l => l.id === entry.id && l.day === entry.day && l.week === entry.week,
      'Lesson must match its manifest slot');
    const cached = await db.getFirstAsync<{ json: string }>(
      'SELECT json FROM cached_lessons WHERE lesson_id = ? AND content_version = ?',
      lessonId,
      entry.contentVersion,
    );
    if (cached) {
      const parsed = schema.safeParse(JSON.parse(cached.json));
      if (parsed.success) return { ok: true, value: parsed.data, source: 'cache' };
    }

    const bundled = entry.bundled ? bundledLessons[lessonId] : undefined;
    if (bundled !== undefined) {
      const parsed = schema.safeParse(bundled);
      if (!parsed.success) {
        return { ok: false, error: { kind: 'invalid_content', id: lessonId, issues: issuesOf(parsed.error) } };
      }
      await cacheLesson(parsed.data, entry.contentVersion, 'bundled');
      return { ok: true, value: parsed.data, source: 'bundled' };
    }

    if (!config.contentBaseUrl) return { ok: false, error: { kind: 'not_available', id: lessonId } };
    try {
      const url = `${config.contentBaseUrl.replace(/\/+$/, '')}/${entry.path.replace(/^\/+/, '')}`;
      const parsed = schema.safeParse(await fetchJson(url, fetchImpl, timeoutMs));
      if (!parsed.success) {
        return { ok: false, error: { kind: 'invalid_content', id: lessonId, issues: issuesOf(parsed.error) } };
      }
      await cacheLesson(parsed.data, entry.contentVersion, 'remote');
      return { ok: true, value: parsed.data, source: 'remote' };
    } catch (e) {
      return { ok: false, error: { kind: 'network', id: lessonId, message: (e as Error).message } };
    }
  }

  return { getLocalManifest, refreshManifest, getLesson };
}
