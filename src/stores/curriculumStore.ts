import type { Catalog } from '@/schemas/catalog';
import { create } from 'zustand';
import type { LessonRepository, CurriculumRepository } from '@/repositories/types';
import type { Lesson } from '@/schemas/lesson';
import type { CurriculumManifest } from '@/schemas/manifest';

type Repo = CurriculumRepository & LessonRepository;
type State = {
  catalog: Catalog | null;
  restoring: boolean;
  refreshing: boolean;
  offline: boolean;
  refresh: (repo: Repo) => Promise<void>;
  status: 'idle' | 'loading' | 'ready' | 'error';
  manifest: CurriculumManifest | null;
  /** Locally available lessons only (bundled or already cached). No full download at startup. */
  lessons: Record<string, Lesson>;
  failures: Record<string, string>;
  loadWeek: (week: number, repo: LessonRepository) => Promise<void>;
  load: (repo: CurriculumRepository & LessonRepository) => Promise<void>;
};

// Share requests from Home, Learn and the week sheet for the same manifest.
const pending = new WeakMap<CurriculumManifest, Map<string, Promise<void>>>();

export const useCurriculumStore = create<State>((set, get) => ({
  catalog: null,
  restoring: false,
  refreshing: false,
  offline: false,
  status: 'idle',
  manifest: null,
  lessons: {},
  failures: {},
  loadWeek: async (week, repo) => {
    const manifest = get().manifest;
    if (!manifest) return;
    const requests = pending.get(manifest) ?? new Map<string, Promise<void>>();
    pending.set(manifest, requests);
    const entries = manifest.lessons.filter(e => e.status !== 'draft' && e.week === week && !get().lessons[e.id]);
    await Promise.all(entries.map(({ id }) => {
      const existing = requests.get(id);
      if (existing) return existing;
      const request = repo.getLesson(id).then(result => {
        if (get().manifest !== manifest) return;
        if (result.ok) set(s => {
          const failures = { ...s.failures };
          delete failures[id];
          return { lessons: { ...s.lessons, [id]: result.value }, failures };
        });
        else set(s => ({ failures: { ...s.failures, [id]: result.error.kind } }));
      }).catch(() => {
        if (get().manifest === manifest) set(s => ({ failures: { ...s.failures, [id]: 'network' } }));
      }).finally(() => requests.delete(id));
      requests.set(id, request);
      return request;
    }));
  },
  load: async (repo) => {
    if (get().status === 'loading' || get().status === 'ready') return;
    set({ status: 'loading' });
    try {
      const manifest = await repo.getLocalManifest();
      const catalog = await repo.getCatalog(manifest, true).catch(() => null);
      set({ status: 'ready', manifest, catalog, restoring: true });
      await get().loadWeek(1, repo);
      set({ restoring: false });
      void get().refresh(repo);
    } catch {
      set({ status: 'error' });
    }
  },
  refresh: async repo => {
    if (get().restoring || get().refreshing || get().status === 'loading') return;
    set({ refreshing: true });
    try {
      const result = await repo.refreshManifest();
      if (!result.ok) { set({ offline: true }); return; }
      const fresh = result.value;
      const previous = get();
      if (JSON.stringify(previous.manifest) === JSON.stringify(fresh) && (!fresh.catalog || previous.catalog)) {
        await get().loadWeek(1, repo);
        set({ offline: false });
        return;
      }
      const catalog = await repo.getCatalog(fresh);
      const lessons: Record<string, Lesson> = {};
      for (const entry of fresh.lessons) {
        if (entry.status !== 'published') continue;
        const local = previous.lessons[entry.id];
        if (local && previous.manifest?.lessons.some(old => old.id === entry.id && old.contentVersion === entry.contentVersion)) {
          lessons[entry.id] = local;
        } else if (entry.week === 1) {
          const loaded = await repo.getLesson(entry.id);
          if (!loaded.ok) throw new Error('Incomplete week');
          lessons[entry.id] = loaded.value;
        }
      }
      set({ status: 'ready', manifest: fresh, lessons, catalog, failures: {}, offline: false });
    } catch {
      set({ offline: true });
    } finally {
      set({ refreshing: false });
    }
  },
}));
