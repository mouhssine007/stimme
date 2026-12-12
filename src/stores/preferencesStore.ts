import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';
import {
  DEFAULT_PREFERENCES,
  parseStoredPreferences,
  type Preferences,
} from '@/features/onboarding/preferences';

type State = {
  hydrated: boolean;
  prefs: Preferences;
  db: SQLiteDatabase | null;
  hydrate: (db: SQLiteDatabase) => Promise<void>;
  /** Local-first write; state updates immediately. */
  update: (patch: Partial<Preferences>) => Promise<void>;
};

export const usePreferencesStore = create<State>((set, get) => ({
  hydrated: false,
  prefs: DEFAULT_PREFERENCES,
  db: null,
  hydrate: async (db) => {
    const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM user_preferences');
    set({ db, prefs: parseStoredPreferences(rows), hydrated: true });
  },
  update: async (patch) => {
    const { db, prefs } = get();
    set({ prefs: { ...prefs, ...patch } });
    if (!db) return;
    const now = Date.now();
    await db.withTransactionAsync(async () => {
      for (const [key, value] of Object.entries(patch)) {
        await db.runAsync(
          `INSERT INTO user_preferences (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          key,
          JSON.stringify(value ?? null),
          now,
        );
      }
    });
  },
}));
