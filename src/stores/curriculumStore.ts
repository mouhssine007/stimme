import { create } from 'zustand';
import type { LessonRepository, CurriculumRepository } from '@/repositories/types';
import type { Lesson } from '@/schemas/lesson';
import type { CurriculumManifest } from '@/schemas/manifest';

type State = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  manifest: CurriculumManifest | null;
  /** Locally available lessons only (bundled or already cached). No full download at startup. */
  lessons: Record<string, Lesson>;
  failures: Record<string, string>;
  loadWeek: (week: number, repo: LessonRepository) => Promise<void>;
  load: (repo: CurriculumRepository & LessonRepository) => Promise<void>;
};

export const useCurriculumStore = create<State>((set, get) => ({
  status: 'idle',
  manifest: null,
  lessons: {},
  failures: {},
  loadWeek: async (week, repo) => {
    const manifest = get().manifest;
    if (!manifest) return;
    const entries = manifest.lessons.filter(e => e.week === week && !get().lessons[e.id]);
    await Promise.all(entries.map(async entry => {
      const result = await repo.getLesson(entry.id).catch(() => null);
      if (get().manifest !== manifest) return;
      if (result?.ok) set(s => ({ lessons: { ...s.lessons, [entry.id]: result.value } }));
      else set(s => ({ failures: { ...s.failures, [entry.id]: result?.error.kind ?? 'network' } }));
    }));
  },
  load: async (repo) => {
    if (get().status === 'loading' || get().status === 'ready') return;
    set({ status: 'loading' });
    try {
      const manifest = await repo.getLocalManifest();
      const lessons: Record<string, Lesson> = {};
      for (const entry of manifest.lessons.filter((l) => l.bundled)) {
        const r = await repo.getLesson(entry.id);
        if (r.ok) lessons[entry.id] = r.value;
      }
      set({ status: 'ready', manifest, lessons });
      // Remote manifest refresh is progressive and never blocks the UI.
      void repo.refreshManifest().then(async (r) => {
        if (!r.ok || r.source !== 'remote') return;
        const fresh = r.value;
        const kept: Record<string, Lesson> = {};
        for (const entry of fresh.lessons) {
          const local = get().lessons[entry.id];
          if (local && manifest.lessons.some(old => old.id === entry.id && old.contentVersion === entry.contentVersion)) {
            kept[entry.id] = local;
          }
        }
        set({ manifest: fresh, lessons: kept, failures: {} });
        await get().loadWeek(1, repo);
      });
    } catch {
      set({ status: 'error' });
    }
  },
}));
