import type { SQLiteDatabase } from 'expo-sqlite';
import { createContentRepository } from '@/services/content/contentRepository';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { bundledManifest, bundledLessons } from '@/services/content/bundled';
import { LessonSchema } from '@/schemas/lesson';
import { catalogSchema } from '@/schemas/catalog';
import catalogTemplate from '../docs/content/CATALOG_TEMPLATE.json';
import weekTemplate from '../docs/content/WEEK_1_MANIFEST_TEMPLATE.json';
import examTemplate from '../docs/content/DAY_007_TEMPLATE.json';
import { CurriculumManifestSchema } from '@/schemas/manifest';
import { buildJourney, visibleWeeks } from '@/features/curriculum/journey';

/** Minimal in-memory stand-in for the two content tables. */
const writes: string[] = [];
async function settleRefresh() {
  while (useCurriculumStore.getState().refreshing) await new Promise(resolve => setTimeout(resolve, 0));
}
function fakeDb() {
  writes.length = 0;
  const lessons = new Map<string, string>();
  const manifests = new Map<string, string>();
  const db = {
    withTransactionAsync: async (run: () => Promise<void>) => run(),
    getFirstAsync: async (sql: string, ...args: string[]) => {
      if (sql.includes('FROM content_manifests')) {
        const json = manifests.get(args[0]!);
        return json ? { json } : null;
      }
      const json = lessons.get(`${args[0]}@${args[1]}`);
      return json ? { json } : null;
    },
    runAsync: async (sql: string, ...args: (string | number)[]) => {
      writes.push(sql);
      if (sql.includes('cached_lessons')) lessons.set(`${args[0]}@${args[1]}`, String(args[2]));
      if (sql.includes('content_manifests')) manifests.set(String(args[0]), String(args[2]));
      return { changes: 1, lastInsertRowId: 0 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, lessons, manifests };
}

describe('content repository (offline-first)', () => {
  it('validates the authoring templates and rejects unresolved categories and missing recordings', () => {
    expect(CurriculumManifestSchema.parse(weekTemplate).lessons).toHaveLength(7);
    expect(LessonSchema.parse(examTemplate).learning?.mastery?.questions.length).toBeGreaterThan(0);
    expect(catalogSchema.parse(catalogTemplate).items).toHaveLength(4);
    expect(catalogSchema.safeParse({ ...catalogTemplate, categories: [] }).success).toBe(false);
    const broken = structuredClone(catalogTemplate);
    broken.items[0]!.task!.lines[0]!.audio = '';
    expect(catalogSchema.safeParse(broken).success).toBe(false);
  });

  it('activates a new lesson and catalog together, survives offline restart and retains the last valid version', async () => {
    const { db, lessons } = fakeDb();
    const store = useCurriculumStore;
    const day = 'a1-day-001';
    let v = 'v1';
    const origin = 'https://example.invalid';
    const manifest = () => ({
      ...weekTemplate, manifestVersion:v, catalog:{ contentVersion:v, path:v + '/catalog.json' },
      lessons:[{ ...weekTemplate.lessons[0], status:'published', contentVersion:v, path:v + '/lesson.json' }],
    });
    const fetchImpl = jest.fn(async (url: string) => {
      const lesson = LessonSchema.parse(bundledLessons[day]);
      if (v === 'offline') throw Error('offline');
      const data = url.endsWith('latest.json') ? manifest() : url.endsWith('catalog.json')
        ? { ...catalogTemplate, contentVersion:v, items:catalogTemplate.items.map(x => ({...x,status:'published'})) }
        : v === 'bad' ? {} : { ...bundledLessons[day] as object, title: { ...lesson.title, en:v } };
      return { ok:true, json:async () => data };
    });
    const repo = createContentRepository(db, { contentBaseUrl:origin, manifestUrl:origin + '/latest.json',
      fetchImpl: fetchImpl as unknown as typeof fetch });
    try {
      await store.getState().refresh(repo);
      expect(store.getState().lessons[day]?.title.en).toBe('v1');
      v = 'v2';
      await store.getState().refresh(repo);
      expect(store.getState().catalog?.contentVersion).toBe('v2');
      expect(store.getState().lessons[day]?.title.en).toBe('v2');
      expect(lessons.has(day + '@v1')).toBe(true);
      v = 'bad';
      await store.getState().refresh(repo);
      expect((await repo.getLocalManifest()).manifestVersion).toBe('v2');
      v = 'offline';
      store.setState(store.getInitialState(), true);
      await store.getState().load(repo);
      expect(store.getState().lessons[day]?.title.en).toBe('v2');
      expect(store.getState().catalog?.items).toHaveLength(4);
    } finally {
      await settleRefresh();
      store.setState(store.getInitialState(), true);
    }
  });

  it('shows a newly published week from the remote manifest alone, and keeps the old weeks if the new one is invalid', async () => {
    const { db } = fakeDb();
    const store = useCurriculumStore;
    const origin = 'https://example.invalid';
    const base = bundledManifest as { lessons: Record<string, unknown>[] };
    const week2 = (broken = false) => ({
      ...(bundledManifest as object), manifestVersion: broken ? 'w2-broken' : 'w2',
      lessons: [...base.lessons.map(l => ({ ...l, bundled: true })),
        { ...base.lessons[0], id: 'a1-day-008', day: 8, week: 2, kind: 'lesson', bundled: false, status: 'published',
          contentVersion: broken ? 'v2' : 'v1', path: 'a1/day-008.json' }],
    });
    let serve: unknown = week2();
    const lessonJson = (broken: boolean) => broken ? {} : { ...(bundledLessons['a1-day-001'] as object), id: 'a1-day-008', day: 8, week: 2 };
    const fetchImpl = jest.fn(async (url: string) => ({ ok: true, status: 200,
      json: async () => url.endsWith('/manifest') ? serve : lessonJson((serve as { manifestVersion: string }).manifestVersion === 'w2-broken') }));
    const repo = createContentRepository(db, { contentBaseUrl: origin, manifestUrl: origin + '/manifest',
      fetchImpl: fetchImpl as unknown as typeof fetch });
    try {
      await store.getState().load(repo);
      await settleRefresh();
      const published = store.getState().manifest!.lessons.filter(l => l.status === 'published').map(l => l.week);
      expect(new Set(published)).toEqual(new Set([1, 2]));
      expect(store.getState().lessons['a1-day-008']?.week).toBe(2);
      // Week 1 stays available, completed progress survives, and no progress table was written.
      const journey = visibleWeeks(buildJourney(store.getState().manifest!.lessons, new Set(['a1-day-001'])));
      expect(journey.map(w => w.week)).toEqual([1, 2]);
      expect(journey[0]!.days[0]!.state).toBe('completed');
      expect(store.getState().lessons['a1-day-001']?.id).toBe('a1-day-001');
      expect(writes.filter(sql => /lesson_progress|study_sessions|flashcard|saved_words|user_preferences|learning_records/.test(sql))).toEqual([]);
      // A later invalid publication must not replace the valid manifest or hide Week 2.
      serve = { ...week2(true), manifestVersion: 'w2-broken' };
      await store.getState().refresh(repo);
      await settleRefresh();
      expect(store.getState().manifest!.manifestVersion).toBe('w2');
      expect(store.getState().lessons['a1-day-008']).toBeDefined();

      const productionUrl = origin + '/production.json';
      const production = createContentRepository(db, {
        manifestUrl: productionUrl,
        fetchImpl: (async () => ({
          ok: true, status: 200, json: async () => ({
            ...(bundledManifest as object), manifestVersion: 'production',
            lessons: base.lessons.map(lesson => ({ ...lesson, bundled: true })),
          }),
        })) as unknown as typeof fetch,
      });
      expect((await production.refreshManifest()).ok).toBe(true);
      expect((await production.getLocalManifest()).manifestVersion).toBe('production');
      const restartedPreview = createContentRepository(db, {
        manifestUrl: origin + '/manifest',
        fetchImpl: (async () => { throw new Error('Offline'); }) as typeof fetch,
      });
      expect((await restartedPreview.refreshManifest()).ok).toBe(false);
      expect((await restartedPreview.getLocalManifest()).manifestVersion).toBe('w2');
      expect(await restartedPreview.getLesson('a1-day-008')).toMatchObject({ ok: true, source: 'cache' });
    } finally {
      await settleRefresh();
      store.setState(store.getInitialState(), true);
    }
  });

  it('recovers a damaged local manifest and lesson from the bundled copy', async () => {
    const { db, manifests, lessons } = fakeDb();
    manifests.set('A1', '{');
    const repo = createContentRepository(db);
    const entry = (await repo.getLocalManifest()).lessons[0]!;
    lessons.set(entry.id + '@' + entry.contentVersion, '{');
    expect(await repo.getLesson(entry.id)).toMatchObject({ ok: true, source: 'bundled' });
  });

  it('restores a remote Day 1 offline and shares overlapping week requests', async () => {
    const { db, manifests, lessons } = fakeDb();
    const manifest = CurriculumManifestSchema.parse(bundledManifest);
    const entry = manifest.lessons[0]!;
    entry.bundled = false;
    manifests.set('A1:https://example.invalid/manifest', JSON.stringify(manifest));
    lessons.set(entry.id + '@' + entry.contentVersion, JSON.stringify(bundledLessons[entry.id]));
    const repo = createContentRepository(db, {
      manifestUrl: 'https://example.invalid/manifest',
      fetchImpl: async () => { throw Error('offline'); },
    });
    const fetchLesson = jest.spyOn(repo, 'getLesson');
    const store = useCurriculumStore;
    try {
      await store.getState().load(repo);
      await Promise.all([store.getState().loadWeek(1, repo), store.getState().loadWeek(1, repo)]);
      expect(fetchLesson).toHaveBeenCalledTimes(1);
      expect(store.getState().lessons[entry.id]?.id).toBe(entry.id);
    } finally {
      await settleRefresh();
      store.setState(store.getInitialState(), true);
    }
  });

  it('serves Day 1 from bundled content, then from the SQLite cache', async () => {
    const { db, lessons } = fakeDb();
    const repo = createContentRepository(db);
    const first = await repo.getLesson('a1-day-001');
    expect(first.ok && first.source).toBe('bundled');
    expect(lessons.size).toBe(1);
    const second = await repo.getLesson('a1-day-001');
    expect(second.ok && second.source).toBe('cache');
  });

  it('never presents a lesson missing from the manifest as available', async () => {
    const { db } = fakeDb();
    const result = await createContentRepository(db).getLesson('a1-day-002');
    expect(result).toEqual({ ok: false, error: { kind: 'not_available', id: 'a1-day-002' } });
  });

  it('works without R2 configuration and without network', async () => {
    const { db } = fakeDb();
    const fetchImpl = jest.fn();
    const repo = createContentRepository(db, { fetchImpl: fetchImpl as unknown as typeof fetch });
    const r = await repo.refreshManifest();
    expect(r.ok).toBe(true);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rejects an invalid remote manifest and keeps the local one', async () => {
    const { db, manifests } = fakeDb();
    const fetchImpl = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ nope: true }) }));
    const repo = createContentRepository(db, {
      manifestUrl: 'https://content.example/stimme/german/manifest/latest.json',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const r = await repo.refreshManifest();
    expect(r.ok).toBe(false);
    expect(manifests.size).toBe(0);
    expect((await repo.getLocalManifest()).lessons[0]?.id).toBe('a1-day-001');
  });

  it('refuses non-HTTPS remote content', async () => {
    const { db } = fakeDb();
    const repo = createContentRepository(db, { manifestUrl: 'http://content.example/latest.json' });
    const r = await repo.refreshManifest();
    expect(r.ok).toBe(false);
  });
});
