import { create } from 'zustand';
import type { LessonRepository, CurriculumRepository } from '@/repositories/types';
import type { Lesson } from '@/schemas/lesson';
import type { CurriculumManifest } from '@/schemas/manifest';

type State = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  manifest: CurriculumManifest | null;
  /** Locally available lessons only (bundled or already cached). No full download at startup. */
  lessons: Record<string, Lesson>;
  load: (repo: CurriculumRepository & LessonRepository) => Promise<void>;
};

export const useCurriculumStore = create<State>((set, get) => ({
  status: 'idle',
  manifest: null,
  lessons: {},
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
      void repo.refreshManifest().then((r) => {
        if (r.ok && r.source === 'remote') set({ manifest: r.value });
      });
    } catch {
      set({ status: 'error' });
    }
  },
}));
