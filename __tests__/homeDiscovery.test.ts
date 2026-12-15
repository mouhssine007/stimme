import { discoveryRows } from '../src/features/home/discovery';
import type { Collection } from '../src/repositories/libraries';
import en from '../src/localization/en/common.json';
import ar from '../src/localization/ar/common.json';
// Arabic adds CLDR plural forms next to the shared base key.
const plainKey = (k: string) => !/_(zero|one|two|few|many|other)$/.test(k);

// Metadata only. These fixtures are never imported by the app.
function batch(kind: string, count: number, format?: string) {
  return {
    items: Array.from({ length: count }, (_, i) => ({
      id: String(i),
      publishedAt: new Date(i * 1000).toISOString(),
      kind,
      format,
      status: 'published',
    })),
  } as unknown as Collection;
}
test('latest rows separate podcasts and assisted activities, exclude other formats and drafts', () => {
  const podcasts = batch('podcasts', 8, 'podcast');
  Object.assign(podcasts.items[7]!, { format: 'culture' });
  Object.assign(podcasts.items[6]!, { status: 'draft' });
  const rows = discoveryRows({
    podcasts,
    assisted: batch('assisted', 1),
    conversations: batch('conversations', 2),
    shadowing: batch('shadowing', 1),
  });
  expect(rows.map((r) => r.items.length)).toEqual([0, 6, 1, 3]);
  expect(rows[1].items[0]?.id).toBe('5');
  expect(rows[2].items[0]?.kind).toBe('assisted');
  expect(rows.map((r) => r.filter)).toEqual(['', 'podcast', 'assisted', '']);
});
test('bounded newest-first selection leaves cached order intact', () => {
  const stories = batch('stories', 12);
  expect(discoveryRows({ stories })[0].items.map((x) => x.id)).toEqual(['11', '10', '9', '8', '7', '6']);
  expect(stories.items[0]?.id).toBe('0');
  expect(discoveryRows({}).every((row) => !row.items.length)).toBe(true);
});
test('English and Arabic Home keys match', () => {
  expect(Object.keys(en.home).sort()).toEqual(Object.keys(ar.home).filter(plainKey).sort());
  for (const row of discoveryRows({})) expect(ar.home[row.label]).toMatch(/[ء-ي]/);
});
