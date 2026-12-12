import type { SQLiteDatabase } from 'expo-sqlite';
import { pendingMigrations } from './migrations';

export const DATABASE_NAME = 'stimme.db';

/**
 * Run pending migrations. Used as SQLiteProvider's onInit, so screens never
 * see an unmigrated database. Existing local data is preserved: migrations
 * only add structures.
 */
export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (const migration of pendingMigrations(current)) {
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(migration.sql);
      // PRAGMA cannot be parameterized; version is a trusted integer constant.
      await tx.execAsync(`PRAGMA user_version = ${Math.trunc(migration.version)}`);
    });
  }
}
