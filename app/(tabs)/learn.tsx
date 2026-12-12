import CalendarDays from 'lucide-react-native/icons/calendar-days';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ILLUSTRATIONS } from '@/assets/illustrations';
import { DaySheet } from '@/components/journey/DaySheet';
import { MapSegment } from '@/components/journey/MapSegment';
import { AppText, Icon, Illustration } from '@/components/ui';
import { A1_TOTAL_DAYS, DAYS_PER_WEEK } from '@/features/curriculum/framework';
import { buildJourney, type JourneyDay, type JourneyWeek } from '@/features/curriculum/journey';
import { DAY_ROW_HEIGHT, WEEK_SECTION_HEIGHT, dayRowTop } from '@/features/curriculum/mapGeometry';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import type { Localized } from '@/schemas/lesson';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, radii, shadows, spacing } from '@/theme';

/** Owner decor reused from the Home pack. */
const PARCHMENT = require('../../assets/backgrounds/bg-parchment.webp');
const LEAVES = require('../../assets/decor/leaves-top.png');

/** Header art (WC-06, 1080×432) when delivered; parchment and leaves until then. */
const HEADER_ART_HEIGHT = 150;
const HEADER_TEXT_HEIGHT = 118;

/**
 * Learn: the A1 Heidelberg journey. Ten week sections, seventy day rows,
 * an assessment every seventh day. States come only from the curriculum
 * manifest and local progress (spec §16).
 */
export default function Learn() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const language = useLanguageStore((s) => s.language);
  const { manifest, lessons } = useCurriculumStore();
  const stats = useLearnerStats();
  const [selected, setSelected] = useState<JourneyDay | null>(null);
  const [currentVisible, setCurrentVisible] = useState(true);
  const listRef = useRef<FlatList<JourneyWeek>>(null);

  const completedIds = useMemo(() => new Set(stats?.completedLessonIds ?? []), [stats]);
  const inProgressIds = useMemo(() => new Set(stats?.inProgressLessonIds ?? []), [stats]);
  const weeks = useMemo(
    () => buildJourney(manifest?.lessons ?? [], completedIds, inProgressIds),
    [manifest, completedIds, inProgressIds],
  );
  const titles = useMemo(() => {
    const out: Record<number, Localized | undefined> = {};
    for (const l of Object.values(lessons)) out[l.day] = { en: l.title.en, ar: l.title.ar };
    return out;
  }, [lessons]);

  const hasHeaderArt = !!ILLUSTRATIONS['WC-06'].source;
  const headerHeight = insets.top + HEADER_TEXT_HEIGHT + (hasHeaderArt ? HEADER_ART_HEIGHT : 0);
  const current = useMemo(() => weeks.flatMap((w) => w.days).find((d) => d.current), [weeks]);

  // Scroll offset that puts the current day's row in the upper third of the screen.
  const currentRowTop = current
    ? headerHeight + (current.week - 1) * WEEK_SECTION_HEIGHT + dayRowTop((current.day - 1) % DAYS_PER_WEEK)
    : 0;

  // Show "Back to Day N" whenever the current day's row is out of view,
  // including when the list comes back with a kept scroll position.
  const scrollY = useRef(0);
  const viewportH = useRef(height);
  const updateVisibility = useCallback(() => {
    const y = scrollY.current;
    const visible = !current || (currentRowTop + DAY_ROW_HEIGHT > y + insets.top && currentRowTop < y + viewportH.current);
    setCurrentVisible((v) => (v === visible ? v : visible));
  }, [current, currentRowTop, insets.top]);
  useEffect(updateVisibility, [updateVisibility]);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
      viewportH.current = e.nativeEvent.layoutMeasurement.height;
      updateVisibility();
    },
    [updateVisibility],
  );
  const onListLayout = useCallback(
    (e: LayoutChangeEvent) => {
      viewportH.current = e.nativeEvent.layout.height;
      updateVisibility();
    },
    [updateVisibility],
  );

  const goToCurrent = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: Math.max(0, currentRowTop - height / 3), animated: true });
  }, [currentRowTop, height]);

  const onDayPress = useCallback((day: JourneyDay) => setSelected(day), []);
  const renderItem = useCallback(
    ({ item }: { item: JourneyWeek }) => (
      <MapSegment week={item} width={width} titles={titles} language={language} onDayPress={onDayPress} />
    ),
    [width, titles, language, onDayPress],
  );

  return (
    <View style={styles.root}>
      <Image source={PARCHMENT} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <FlatList
        ref={listRef}
        data={weeks}
        keyExtractor={(w) => String(w.week)}
        renderItem={renderItem}
        getItemLayout={(_, index) => ({
          length: WEEK_SECTION_HEIGHT,
          offset: headerHeight + WEEK_SECTION_HEIGHT * index,
          index,
        })}
        initialNumToRender={2}
        windowSize={5}
        onScroll={onScroll}
        onLayout={onListLayout}
        scrollEventThrottle={100}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={{ height: headerHeight }}>
            <Image source={LEAVES} style={[styles.leaves, { top: insets.top - 6 }]} contentFit="contain" accessible={false} />
            <View style={[styles.titleBlock, { paddingTop: insets.top + spacing.lg }]}>
              <AppText variant="display" style={styles.title} accessibilityRole="header">
                {t('learn.title')}
              </AppText>
              <View style={styles.subtitleRow}>
                <AppText variant="small" style={styles.subtitle} numberOfLines={1}>
                  {t('learn.journeyTitle')}
                </AppText>
                <View style={styles.daysChip}>
                  <Icon icon={CalendarDays} size="sm" color={colors.primary} />
                  <AppText variant="label" style={styles.daysChipText}>
                    {t('learn.daysChip', { count: A1_TOTAL_DAYS })}
                  </AppText>
                </View>
              </View>
            </View>
            {hasHeaderArt ? <Illustration id="WC-06" style={styles.headerArt} /> : null}
          </View>
        }
      />

      {/* Keeps scrolled content out from under the clock and status icons. */}
      <View style={[styles.statusScrim, { height: insets.top }]} pointerEvents="none" />

      {current && !currentVisible ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('learn.backToCurrent', { day: current.day })}
          onPress={goToCurrent}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Icon icon={LocateFixed} size="sm" color={colors.onPrimary} />
          <AppText variant="label" style={styles.backText}>
            {t('learn.backToCurrent', { day: current.day })}
          </AppText>
        </Pressable>
      ) : null}

      <DaySheet
        day={selected}
        lesson={selected?.lessonId ? lessons[selected.lessonId] : undefined}
        language={language}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.88 },
  listContent: { paddingBottom: spacing.xxl + spacing.xl },
  leaves: { position: 'absolute', end: -24, width: 190, height: 53, opacity: 0.9, transform: [{ rotate: '-8deg' }] },
  titleBlock: { height: HEADER_TEXT_HEIGHT, paddingHorizontal: spacing.xl, justifyContent: 'center' },
  title: { fontSize: 42, lineHeight: 50, color: colors.primary },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  subtitle: { flexShrink: 1, color: colors.textPrimary, fontSize: 15 },
  daysChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  daysChipText: { color: colors.primary, fontSize: 13, lineHeight: 18 },
  headerArt: { height: HEADER_ART_HEIGHT, marginHorizontal: spacing.lg, borderRadius: radii.lg },
  statusScrim: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background },
  backButton: {
    position: 'absolute',
    bottom: spacing.lg,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.accentGold,
    ...shadows.card,
  },
  backText: { color: colors.onPrimary, fontSize: 14, lineHeight: 19 },
});
