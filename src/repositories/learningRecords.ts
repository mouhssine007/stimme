import type { SQLiteDatabase } from 'expo-sqlite';

export async function readRecord<T>(db: SQLiteDatabase, id: string, fallback: T): Promise<T> {
  const row = await db.getFirstAsync<{ payload: string }>('SELECT payload FROM learning_records WHERE id=?', id);
  return row ? JSON.parse(row.payload) : fallback;
}

export async function writeRecord(db: SQLiteDatabase, id: string, value: unknown) {
  await db.runAsync(`INSERT INTO learning_records(id,payload,updated_at) VALUES(?,?,?)
    ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at`,
    id, JSON.stringify(value), Date.now());
}
