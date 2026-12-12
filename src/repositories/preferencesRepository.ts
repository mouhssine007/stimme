import type { SQLiteDatabase } from 'expo-sqlite';
import type { PreferencesRepository } from './types';

export function createPreferencesRepository(db: SQLiteDatabase): PreferencesRepository {
  return {
    async get(key) {
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM user_preferences WHERE key = ?', key);
      return row?.value ?? null;
    },
    async set(key, value) {
      await db.runAsync(
        `INSERT INTO user_preferences (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        key,
        value,
        Date.now(),
      );
    },
  };
}
