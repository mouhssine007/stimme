import { create } from 'zustand';
import type { SQLiteDatabase } from 'expo-sqlite';
import { cached, updateFeed, type Collection } from '../repositories/libraries';
import { readRecord, writeRecord } from '../repositories/learningRecords';
import type { Stream } from '../schemas/libraries';
import { env } from '../config/env';

export type Mark = {
  saved?: boolean;
  card?: boolean;
  seconds?: number;
  chapter?: string;
  done?: string[];
  pins?: string[];
};
type State = {
  collections: Partial<Record<Stream, Collection>>;
  marks: Record<string, Mark>;
  busy: Partial<Record<Stream, boolean>>;
  errors: Partial<Record<Stream, boolean>>;
  storageError: boolean;
};
export const useLibraries = create<State>(() => ({
  collections: {},
  marks: {},
  busy: {},
  errors: {},
  storageError: false,
}));
const { getState, setState } = useLibraries;
let ready: Promise<void> | undefined;
let pending = Promise.resolve();
export function mark(db: SQLiteDatabase, key: string, change: Mark) {
  const marks = { ...getState().marks, [key]: { ...getState().marks[key], ...change } };
  setState({ marks });
  pending = pending
    .then(() => writeRecord(db, 'library:marks', marks))
    .catch(() => setState({ storageError: true }));
}
const checked = new Map<Stream, number>();
export async function refreshLibrary(db: SQLiteDatabase, stream: Stream, force = true) {
  if (!force && Date.now() - (checked.get(stream) ?? 0) < 60000) return;
  if (getState().busy[stream]) return;
  setState((s) => ({ busy: { ...s.busy, [stream]: true }, errors: { ...s.errors, [stream]: false } }));
  const put = (value: Collection) => setState((s) => ({ collections: { ...s.collections, [stream]: value } }));
  try {
    ready ??= readRecord(db, 'library:marks', {})
      .then((marks) => setState({ marks }))
      .catch((err) => {
        ready = undefined;
        throw err;
      });
    await ready;
    const old = getState().collections[stream] ?? (await cached(db, stream).catch(() => undefined));
    if (old && old !== getState().collections[stream]) put(old);
    const base =
      env.contentBaseUrl ?? (env.contentManifestUrl ? new URL(env.contentManifestUrl).origin : undefined);
    if (!base) throw Error('origin');
    const next = await updateFeed(db, base, stream, old);
    checked.set(stream, Date.now());
    if (next && next !== old) put(next);
  } catch {
    setState((s) => ({ errors: { ...s.errors, [stream]: true } }));
  } finally {
    setState((s) => ({ busy: { ...s.busy, [stream]: false } }));
  }
}
