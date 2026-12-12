import { useSQLiteContext } from 'expo-sqlite';
import { useMemo } from 'react';
import { env } from '@/config/env';
import { createPreferencesRepository } from '@/repositories/preferencesRepository';
import { createContentRepository } from '@/services/content/contentRepository';

/** Local-first repositories bound to the app database. */
export function useRepositories() {
  const db = useSQLiteContext();
  return useMemo(
    () => ({
      content: createContentRepository(db, {
        contentBaseUrl: env.contentBaseUrl,
        manifestUrl: env.contentManifestUrl,
      }),
      preferences: createPreferencesRepository(db),
    }),
    [db],
  );
}
