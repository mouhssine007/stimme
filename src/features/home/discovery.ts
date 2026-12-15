import type { Entry, Stream } from '@/schemas/libraries';
import type { Collection } from '@/repositories/libraries';

export const homeStreams = ['stories', 'podcasts', 'conversations', 'shadowing'] as const;
export function discoveryRows(collections: Partial<Record<Stream, Collection>>) {
  const recent = (...streams: Stream[]) =>
    streams
      .flatMap((k) => collections[k]?.items ?? [])
      .filter((e) => e.status === 'published' && Date.parse(e.publishedAt) <= Date.now() && (e.kind !== 'podcasts' || e.format === 'podcast'))
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
      .slice(0, 6);
  return [
    { label: 'latestStories', route: '/(tabs)/stories', filter: '', items: recent('stories') },
    { label: 'latestPodcasts', route: '/(tabs)/listen', filter: 'podcast', items: recent('podcasts') },
    { label: 'latestListening', route: '/(tabs)/listen', filter: 'assisted', items: recent('assisted') },
    {
      label: 'latestConversations',
      route: '/(tabs)/speak',
      filter: '',
      items: recent('conversations', 'shadowing'),
    },
  ] as const;
}
export type DiscoveryItem = Exclude<Entry, { kind: 'grammar' | 'vocabulary' }>;
