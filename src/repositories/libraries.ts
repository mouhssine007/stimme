import type { SQLiteDatabase } from 'expo-sqlite';
import {
  entrySchema,
  feedSchema,
  pageSchema,
  validateFeed,
  type Stream,
  type Entry,
} from '../schemas/libraries';
import { readRecord, writeRecord } from './learningRecords';

export type Collection = ReturnType<typeof validateFeed>;
// Keep preview feeds isolated from production, including after switching back offline.
function previewRoot(stream: Stream) {
  const preview = process.env.EXPO_PUBLIC_SPEAK_PREVIEW ??
    (process.env.EXPO_PUBLIC_CONTENT_MANIFEST_URL?.endsWith('/manifest/week01-e4ced0002288.json') ? 'cafe-001' : '');
  if (typeof __DEV__ === 'undefined' || !__DEV__ || preview !== 'cafe-001') return '';
  // The story test feed carries its own vocabulary: the café and podcast words plus the story words.
  if (stream === 'stories' || stream === 'vocabulary') return '/test/story-001/v1';
  return stream === 'conversations' ? '/test/speak/cafe-001/v1' : '';
}
function cacheKey(stream: Stream) {
  return 'feed:' + previewRoot(stream) + stream;
}
export async function cached(db: SQLiteDatabase, stream: Stream) {
  const raw = await readRecord<Collection | null>(db, cacheKey(stream), null);
  if (!raw) return;
  const feed = feedSchema.parse(raw.feed);
  if (feed.stream !== stream) throw Error();
  return validateFeed(feed, entrySchema.array().parse(raw.items));
}

async function json(url: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
    if (res.status === 404 && url.endsWith('/latest.json')) return null;
    if (!res.ok) throw Error(String(res.status));
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}
export async function updateFeed(
  db: SQLiteDatabase,
  base: string,
  stream: Stream,
  old?: Collection,
  get = json,
) {
  const root = base.replace(/\/+$/, '') + previewRoot(stream) + '/libraries/' + stream;
  const raw = await get(root + '/latest.json');
  if (raw === null && !old) return;
  const feed = feedSchema.parse(raw);
  if (feed.stream !== stream) throw Error();
  if (old && feed.version <= old.feed.version) return old;
  const items: Entry[] = [];
  for (let page = 1; page <= feed.pages; page++) {
    items.push(...pageSchema.parse(await get(root + '/v' + feed.version + '/' + page + '.json')));
  }
  const next = validateFeed(feed, items);
  await writeRecord(db, cacheKey(stream), next);
  return next;
}
