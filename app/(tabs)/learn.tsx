import { Image } from 'expo-image';
import { useCallback, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { DaySheet } from '@/components/journey/DaySheet';
import { MapSegment } from '@/components/journey/MapSegment';
import { AppText, Illustration } from '@/components/ui';
import { buildJourney, type JourneyDay, type JourneyWeek } from '@/features/curriculum/journey';
import { SEGMENT_ASPECT } from '@/features/curriculum/mapGeometry';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import type { Localized } from '@/schemas/lesson';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, fontFamilies, spacing } from '@/theme';

const HEADER_ASPECT = 432 / 1080;
const COMPASS = require('../../assets/decor/compass.png');

/**
 * Learn: the illustrated A1 Heidelberg journey map. Ten week segments,
 * seventy checkpoints, an assessment every seventh day. States come only
 * from the curriculum manifest and local progress (spec §16).
 */
export default function Learn() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const language = useLanguageStore((s) => s.language);
  const { manifest, lessons } = useCurriculumStore();
  const stats = useLearnerStats();
  const [selected, setSelected] = useState<JourneyDay | null>(null);

  const completedIds = useMemo(() => new Set(stats?.completedLessonIds ?? []), [stats]);
  const weeks = useMemo(() => buildJourney(manifest?.lessons ?? [], completedIds), [manifest, completedIds]);
  const titles = useMemo(() => {
    const out: Record<number, Localized | undefined> = {};
    for (const l of Object.values(lessons)) out[l.day] = { en: l.title.en, ar: l.title.ar };
    return out;
  }, [lessons]);

  const segmentHeight = Math.round(width * SEGMENT_ASPECT);
  const headerHeight = insets.top + Math.round(width * HEADER_ASPECT) + 24;
  const onDayPress = useCallback((day: JourneyDay) => setSelected(day), []);

  const renderItem = useCallback(
    ({ item }: { item: JourneyWeek }) => (
      <MapSegment
        week={item}
        width={width}
        height={segmentHeight}
        titles={titles}
        language={language}
        onDayPress={onDayPress}
      />
    ),
    [width, segmentHeight, titles, language, onDayPress],
  );

  const currentWeekIndex = Math.max(0, weeks.findIndex((w) => w.days.some((d) => d.current)));

  return (
    <View style={styles.root}>
      <FlatList
        data={weeks}
        keyExtractor={(w) => String(w.week)}
        renderItem={renderItem}
        getItemLayout={(_, index) => ({ length: segmentHeight, offset: headerHeight + segmentHeight * index, index })}
        initialScrollIndex={currentWeekIndex > 0 ? currentWeekIndex : undefined}
        initialNumToRender={2}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ height: headerHeight }}>
            {/* Reuses the delivered Heidelberg scene (WC-04) instead of a separate header file. */}
            <Illustration id="WC-04" style={StyleSheet.absoluteFill} contentPosition={{ left: '80%', top: '20%' }} />
            <BottomVeil />
            <TopVeil height={insets.top + 110} />
            <View style={[styles.titleBlock, { paddingTop: insets.top + spacing.md }]}>
              <View style={styles.titleRow}>
                <AppText variant="display" style={styles.title} accessibilityRole="header">
                  {t('learn.title')}
                </AppText>
                <Image source={COMPASS} style={styles.compass} contentFit="contain" accessible={false} />
              </View>
              <AppText variant="small" style={styles.subtitle}>
                {t('learn.subtitle')}
              </AppText>
            </View>
          </View>
        }
      />
      <DaySheet
        day={selected}
        lesson={selected?.lessonId ? lessons[selected.lessonId] : undefined}
        language={language}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}

function BottomVeil() {
  const gid = useId();
  return (
    <Svg style={[styles.veil, styles.bottomVeil]} preserveAspectRatio="none" viewBox="0 0 100 100" pointerEvents="none">
      <Defs>
        <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
          <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${gid})`} />
    </Svg>
  );
}

function TopVeil({ height }: { height: number }) {
  const gid = useId();
  return (
    <Svg style={[styles.veil, { height }]} preserveAspectRatio="none" viewBox="0 0 100 100" pointerEvents="none">
      <Defs>
        <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.background} stopOpacity={0.92} />
          <Stop offset="0.65" stopColor={colors.background} stopOpacity={0.6} />
          <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${gid})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  veil: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottomVeil: { top: undefined, bottom: 0, height: 72 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  compass: { width: 52, height: 52 },
  titleBlock: { paddingHorizontal: spacing.xl, gap: 2 },
  title: { fontFamily: fontFamilies.serifBold, fontSize: 40, lineHeight: 46, color: colors.primary },
  subtitle: { color: colors.textPrimary },
});
