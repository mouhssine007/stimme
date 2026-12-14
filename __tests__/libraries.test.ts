import type { SQLiteDatabase } from 'expo-sqlite';
import { cached, updateFeed } from '../src/repositories/libraries';
import { entrySchema, streams } from '../src/schemas/libraries';
import { libraryLabels } from '../src/components/journey/libraryLabels';
const fs = process.getBuiltinModule('node:fs')!;
const path = process.getBuiltinModule('node:path')!;

const feed = {
  schema: 1,
  version: 1,
  pages: 1,
  stream: 'vocabulary',
  categories: [{ id: 'test', title: { en: 'EN', ar: 'AR' } }],
};
const item = {
  id: 'test',
  kind: 'vocabulary',
  category: 'test',
  status: 'published',
  publishedAt: '2026-01-01T00:00:00Z',
  level: 'A1',
  de: 'DE',
  en: 'EN',
  ar: 'AR',
};
test('failed update keeps last complete snapshot, new version replaces it without touching marks', async () => {
  const data = new Map([['library:marks', '{}']]);
  const db = {
    runAsync: async (_: string, k: string, v: string) => data.set(k, v),
    getFirstAsync: async (_: string, k: string) => (data.has(k) ? { payload: data.get(k) } : null),
  } as unknown as SQLiteDatabase;
  const get = async (url: string) => (url.endsWith('latest.json') ? feed : [item]);
  const first = await updateFeed(db, '', 'vocabulary', undefined, get);
  const second = async (url: string) =>
    url.endsWith('latest.json')
      ? { ...feed, pages: 2, version: 2 }
      : url.endsWith('/2.json')
        ? [{ ...item, id: 'two' }]
        : [item];
  await expect(
    updateFeed(db, '', 'vocabulary', first, async (url) => (url.endsWith('/2.json') ? [] : second(url))),
  ).rejects.toThrow();
  await expect(
    updateFeed(db, '', 'vocabulary', first, async () => {
      throw Error('offline');
    }),
  ).rejects.toThrow();
  expect(await cached(db, 'vocabulary')).toEqual(first);
  const updated = await updateFeed(db, '', 'vocabulary', first, second);
  expect(updated?.items.length).toBe(2);
  expect(await updateFeed(db, '', 'vocabulary', updated, get)).toEqual(updated);
  expect(data.get('library:marks')).toBe('{}');
});
test.each(streams)('%s authoring template supports publication only after replacement', (stream) => {
  const raw = fs.readFileSync(path.join(process.cwd(), 'docs/libraries', stream, 'v1/1.json'), 'utf8');
  expect(entrySchema.safeParse(JSON.parse(raw)[0]).success).toBe(false);
  const filled = raw
    .replaceAll('"<seconds>"', '2')
    .replaceAll('"<minutes>"', '1')
    .replaceAll('<UTC timestamp>', item.publishedAt)
    .replaceAll('<media/path>', 'media/test')
    .replaceAll('<article>', 'das')
    .replaceAll('<gender>', 'neuter')
    .replaceAll('draft', 'published')
    .replace(/<([\w-]+)>/g, '$1');
  const candidate = JSON.parse(filled)[0];
  if (candidate.cues) candidate.cues[0].start = 0;
  expect(entrySchema.parse(candidate).kind).toBe(stream);
  expect(entrySchema.safeParse({ ...candidate, status: 'draft' }).success).toBe(false);
});
test('library localization keys match', () =>
  expect(Object.keys(libraryLabels.en).sort()).toEqual(Object.keys(libraryLabels.ar).sort()));
