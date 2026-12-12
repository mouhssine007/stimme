import type { SQLiteDatabase } from 'expo-sqlite';
import { createContentRepository } from '@/services/content/contentRepository';

/** Minimal in-memory stand-in for the two content tables. */
function fakeDb() {
  const lessons = new Map<string, string>();
  const manifests = new Map<string, string>();
  const db = {
    getFirstAsync: async (sql: string, ...args: string[]) => {
      if (sql.includes('FROM content_manifests')) {
        const json = manifests.get('A1');
        return json ? { json } : null;
      }
      const json = lessons.get(`${args[0]}@${args[1]}`);
      return json ? { json } : null;
    },
    runAsync: async (sql: string, ...args: (string | number)[]) => {
      if (sql.includes('cached_lessons')) lessons.set(`${args[0]}@${args[1]}`, String(args[2]));
      if (sql.includes('content_manifests')) manifests.set('A1', String(args[1]));
      return { changes: 1, lastInsertRowId: 0 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, lessons, manifests };
}

describe('content repository (offline-first)', () => {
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
