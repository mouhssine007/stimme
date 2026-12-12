import * as SplashScreen from 'expo-splash-screen';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, type ReactNode } from 'react';
import { useRepositories } from '@/hooks/useRepositories';
import { devPingAppwrite } from '@/services/appwrite/client';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { usePreferencesStore } from '@/stores/preferencesStore';

/**
 * Holds the native splash until local preferences and bundled starter content
 * are ready. Everything here is local (SQLite + bundle): no network wait.
 */
export function AppGate({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const { content } = useRepositories();
  const hydrated = usePreferencesStore((s) => s.hydrated);
  const hydrate = usePreferencesStore((s) => s.hydrate);
  const loadCurriculum = useCurriculumStore((s) => s.load);
  const curriculumStatus = useCurriculumStore((s) => s.status);
  const ready = hydrated && (curriculumStatus === 'ready' || curriculumStatus === 'error');

  useEffect(() => {
    void hydrate(db);
    void loadCurriculum(content);
  }, [db, content, hydrate, loadCurriculum]);

  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync();
    void devPingAppwrite();
  }, [ready]);

  return ready ? children : null;
}
