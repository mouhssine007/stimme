import { useMemo, Fragment } from 'react';
import { FlatList, View, Pressable, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Image } from 'expo-image';
import Play from 'lucide-react-native/icons/play';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { AppText, GermanText, Icon } from '@/components/ui';
import { AdBannerSlot } from '@/components/ads/AdBannerSlot';
import { discoveryRows, homeStreams, type DiscoveryItem } from '@/features/home/discovery';
import { keyOf } from '@/schemas/libraries';
import { useLibraries, refreshLibrary } from '@/stores/libraryStore';
import { s, green, paper, media, clock, useCopy } from './LibraryKit';

export function HomeDiscovery({ retry }: { retry: () => void }) {
  const { collections, busy, errors } = useLibraries();
  const rows = useMemo(() => discoveryRows(collections), [collections]);
  const router = useRouter(),
    db = useSQLiteContext();
  const { t } = useTranslation();
  const pending = homeStreams.some((x) => busy[x]);
  return (
    <>
      {rows.map((row) => {
        const open = (item?: DiscoveryItem) => {
          if (item && ('wordIds' in item ? item.wordIds.length : item.chapters.some((c) => c.wordIds.length)))
            void refreshLibrary(db, 'vocabulary');
          router.navigate({
            pathname: row.route,
            params: { visit: String(Date.now()), filter: row.filter, item: item ? keyOf(item) : '' },
          });
        };
        return (
          <Fragment key={row.label}>
            {!!row.items.length && (
              <View style={{ marginTop: 16 }}>
                <View style={[s.row, { paddingHorizontal: 14 }]}>
                  <AppText accessibilityRole="header" variant="display" style={[s.title, { flex: 1 }]}>
                    {t('home.' + row.label)}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('home.seeAll') + ' ' + t('home.' + row.label)}
                    onPress={() => open()}
                    style={[s.row, { minHeight: 44, gap: 2 }]}
                  >
                    <AppText variant="small">{t('home.seeAll')}</AppText>
                    <Icon icon={ChevronRight} size="sm" directional color={green} />
                  </Pressable>
                </View>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 12, gap: 10, paddingBottom: 6 }}
                  data={row.items}
                  initialNumToRender={3}
                  keyExtractor={keyOf}
                  renderItem={({ item }) =>
                    item.kind === 'grammar' || item.kind === 'vocabulary' ? null : (
                      <Cover entry={item} open={() => open(item)} />
                    )
                  }
                />
              </View>
            )}
            {row.filter === 'podcast' && <AdBannerSlot placement="home-native" />}
          </Fragment>
        );
      })}
      {pending && !rows.some((r) => r.items.length) && (
        <View style={[s.row, { margin: 14 }]}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ height: 114, flex: 1, backgroundColor: '#EBDDCA', borderRadius: 16 }} />
          ))}
        </View>
      )}
      {!pending && homeStreams.some((x) => errors[x]) && (
        <View style={[s.row, { marginHorizontal: 14, marginTop: 12 }]}>
          <AppText variant="small" tone="secondary" style={{ flex: 1 }}>
            {t('home.refreshError')}
          </AppText>
          <Pressable accessibilityRole="button" onPress={retry} style={s.pill}>
            <AppText variant="small">{t('home.tryAgain')}</AppText>
          </Pressable>
        </View>
      )}
      <AdBannerSlot placement="home-bottom" />
    </>
  );
}

function Cover({ entry: e, open }: { entry: DiscoveryItem; open: () => void }) {
  const { width } = useWindowDimensions(),
    { lang, t } = useCopy();
  const mark = useLibraries((state) => state.marks[keyOf(e)]);
  const story = e.kind === 'stories';
  const size = story ? Math.max(126, Math.min(174, width * 0.385)) : Math.min(270, width * 0.67);
  const done = story ? e.chapters.filter((c) => mark?.done?.includes(c.id)).length : 0;
  return (
    <Pressable accessibilityRole="button" onPress={open} style={[s.card, { width: size, padding: 7 }]}>
      <Image
        source={media(e.cover)}
        cachePolicy="memory-disk"
        recyclingKey={keyOf(e)}
        style={{ height: size * (story ? 1.22 : 0.54), borderRadius: 12 }}
      />
      <GermanText variant="headline" numberOfLines={2} style={{ fontSize: 18, lineHeight: 23 }}>
        {e.title}
      </GermanText>
      {!story && (
        <AppText numberOfLines={2} variant="small">
          {e.description[lang]}
        </AppText>
      )}
      <View style={[s.row, { marginTop: 'auto', gap: 5 }]}>
        <GermanText variant="caption" style={s.tag}>
          {e.level}
        </GermanText>
        <AppText variant="caption" style={{ flex: 1 }}>
          {story ? t.chapters + ' ' + (done ? done + '/' : '') + e.chapters.length : clock(e.durationSeconds)}
        </AppText>
        {!story && (
          <View style={{ padding: 8, backgroundColor: green, borderRadius: 20 }}>
            <Play size={14} color={paper} fill={paper} />
          </View>
        )}
      </View>
      {'lines' in e && (
        <AppText variant="caption" tone="accent">
          {t[e.kind]}
        </AppText>
      )}
    </Pressable>
  );
}
