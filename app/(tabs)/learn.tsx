import {AdaptiveBanner} from '@/components/ads/AdBannerSlot';
import { router, useNavigation, useLocalSearchParams } from 'expo-router';
import { LessonOverviewScreen } from '@/components/journey/LessonOverviewScreen';
import { useRepositories } from '@/hooks/useRepositories';
import { VoiceManager } from '@/features/fritz/VoiceManager';
import { env, isCurriculumPreview } from '@/config/env';
import { AnimatedFritz } from '@/components/companion';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { usePreferencesStore } from '@/stores/preferencesStore';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import { Image } from 'expo-image';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  I18nManager,
  ScrollView,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Lock from 'lucide-react-native/icons/lock';
import BookOpen from 'lucide-react-native/icons/book-open';
import { A1CourseOverview } from '@/components/journey/A1CourseOverview';
import { AppText, Icon } from '@/components/ui';
import { A1_TOTAL_DAYS, units, weekOfDay } from '@/features/curriculum/framework';
import { buildJourney, previewWeekOne, visibleWeeks, type JourneyWeek } from '@/features/curriculum/journey';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, radii, shadows, spacing } from '@/theme';

/** Owner decor reused from the Home pack. */
const PARCHMENT = require('../../assets/backgrounds/bg-parchment.webp');
const LEAVES = require('../../assets/decor/leaves-top.png');

const HEADER_ART_HEIGHT = 96;
const HEADER_TEXT_HEIGHT = 135;
const WEEK_HEIGHT = 125;
const TRAIL_FOOTER = 72;

export default function Learn() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const language = useLanguageStore((s) => s.language);
  const manifest = useCurriculumStore(s => s.manifest);
  const [revision, refresh] = useState(0);
  const stats = useLearnerStats(revision);
  const { lesson: lessonParam, fromWeek, resume } = useLocalSearchParams<{lesson?: string; fromWeek?: string; resume?: string}>();
  const dayNumber = Number(lessonParam);
  const { content } = useRepositories();
  const { lessons, loadWeek, failures } = useCurriculumStore();
  useEffect(() => {
    if (dayNumber && manifest) void loadWeek(weekOfDay(dayNumber), content);
  }, [dayNumber, manifest, loadWeek, content]);
  const [map, showMap] = useState(false);
  const [currentVisible, setCurrentVisible] = useState(true);
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const completedIds = useMemo(() => new Set(stats?.completedLessonIds ?? []), [stats]);
  const inProgressIds = useMemo(() => new Set(stats?.inProgressLessonIds ?? []), [stats]);
  const weeks = useMemo(
    () => visibleWeeks(buildJourney(manifest?.lessons ?? [], completedIds, inProgressIds,
      isCurriculumPreview ? 'published' : previewWeekOne(manifest?.manifestVersion, env.contentManifestUrl))),
    [manifest, completedIds, inProgressIds],
  );
  const openWeek = (id: number) => router.push({ pathname: '/journey/[week]', params: { week: String(id) } });
  const headerHeight = insets.top + HEADER_TEXT_HEIGHT + HEADER_ART_HEIGHT;
  const current = useMemo(() => weeks.flatMap((w) => w.days).find((d) => d.current), [weeks]);

  // Scroll offset that puts the current week card in the upper third of the screen.
  const currentRowTop = current
    ? headerHeight + (current.week - 1) * WEEK_HEIGHT
    : 0;

  // Show "Back to Day N" whenever the current week card is out of view,
  // including when the list comes back with a kept scroll position.
  const scrollY = useRef(0);
  const viewportH = useRef(height);
  const updateVisibility = useCallback(() => {
    const y = scrollY.current;
    const visible = !current || (currentRowTop + WEEK_HEIGHT > y + insets.top && currentRowTop < y + viewportH.current);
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
    listRef.current?.scrollTo({ y: Math.max(0, currentRowTop - height / 3), animated: true });
  }, [currentRowTop, height]);

  const cardWidth = Math.min(220, Math.max(186, width * 0.54));
  const inset = Math.max(16, (width - cardWidth) * 0.27);
  const cardStart = (index: number) => index % 2 ? width - inset - cardWidth : inset;
  const pinX = (index: number) => {
    const x = cardStart(index) + 27;
    return I18nManager.isRTL ? width - x : x;
  };
  const firstIncomplete = weeks.findIndex(w => w.days.some(day => day.state !== 'completed'));
  const guideIndex = firstIncomplete < 0 ? Math.max(0, weeks.length - 1) : firstIncomplete;
  const soundEnabled = usePreferencesStore(s => s.prefs.companionEnabled && s.prefs.fritzVoiceEnabled);
  const playEffect = useCallback((id: 'week' | 'fritz' | 'advance') => {
    void VoiceManager.play({ kind: 'effect', id }, { enabled: soundEnabled }).catch(() => {
      // Navigation remains available if the device cannot play audio.
    });
  }, [soundEnabled]);
  const navigation = useNavigation();
  const previousWeek = useRef(guideIndex);
  useEffect(() => {
    if (navigation.isFocused() && guideIndex > previousWeek.current) playEffect('advance');
    previousWeek.current = guideIndex;
  }, [guideIndex, playEffect, navigation]);
  const mapHeight = weeks.length * WEEK_HEIGHT;
  const trail = weeks.slice(1).map((_, i) => {
    const y = (i + 0.5) * WEEK_HEIGHT;
    const x = pinX(i);
    const next = pinX(i + 1);
    return `M ${x} ${y} C ${x} ${y + 98} ${next} ${y + 27} ${next} ${y + WEEK_HEIGHT}`;
  }).join(' ');

  const day = weeks.find(w => w.week === weekOfDay(dayNumber))?.days.find(d => d.day === dayNumber);
  const entry = manifest?.lessons.find(item => item.id === day?.lessonId);
  const lesson = entry && lessons[entry.id];
  const playable = day?.state === 'available' || day?.state === 'completed';
  if (day && lesson && entry && stats && playable) {
    return <LessonOverviewScreen key={lesson.id + entry.contentVersion + (resume ?? '')} initialSection={resume ? stats.resumePositions?.[lesson.id] : undefined} lesson={lesson} language={language} version={entry.contentVersion}
      started={day.inProgress} review={day.state === 'completed'} exam={day.kind === 'assessment'}
      sections={stats.sections?.[lesson.id] ?? []} onSaved={() => refresh(n => n + 1)}
      onClose={() => {
        if (fromWeek && router.canGoBack()) router.back();
        else {
          router.setParams({ lesson: '', fromWeek: '', resume: '' });
          openWeek(day.week);
        }
      }} />;
  }

  if(dayNumber && (!stats || (day?.lessonId && !lesson && playable))) {
    const failed=day?.lessonId && failures[day.lessonId];
    return <View style={{flex:1,justifyContent:'center',alignItems:'center',gap:20}}>
      <AppText>{t(failed?'learn.unavailable':'learn.loading')}</AppText>
      {failed&&<Pressable onPress={()=>void loadWeek(day!.week,content)}><AppText>{t('learn.retry')}</AppText></Pressable>}
      <Pressable onPress={()=>fromWeek&&router.canGoBack()?router.back():router.setParams({lesson:''})}><AppText>{t('actions.close')}</AppText></Pressable>
    </View>
  }
  const renderWeek = (item: JourneyWeek, index: number) => {
    const unlocked = item.days.some(d => d.current || d.state === 'completed');
    return (
      <View key={item.week} style={{ height: WEEK_HEIGHT, justifyContent: 'center' }}>
        <Pressable accessibilityRole="button" onPress={() => {
          playEffect('week');
          openWeek(item.week);
        }}
          style={[styles.week, { width: cardWidth, marginStart: cardStart(index) }]}>
          <View style={[styles.pin, unlocked && styles.active]}>
            <View style={[styles.tip, unlocked && styles.active]} />
            <Icon icon={unlocked ? BookOpen : Lock} size="md" color={unlocked ? '#FFE19B' : colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="display" style={[styles.weekTitle, language === 'en' && styles.weekLatin]}>{t('learn.week', { week: item.week })}</AppText>
            <AppText variant="small">{t('learn.days', { from: item.from, to: item.to })}</AppText>
            <AppText variant="caption">{units[item.week - 1]![language]}</AppText>
          </View>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <Image source={PARCHMENT} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      {!map ? (
        <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: '#F5F0E4' }}>
          <A1CourseOverview weeks={weeks} language={language} onMap={() => showMap(true)}
            onWeek={id => { playEffect('week'); openWeek(id); }} />
        </View>
      ) : (
      <ScrollView ref={listRef} onScroll={onScroll} onLayout={onListLayout}
        scrollEventThrottle={100} showsVerticalScrollIndicator={false}>
          <Image source={require('../../assets/illustrations/heidelberg/journey.png')}
            style={[styles.landscape, { top: headerHeight - HEADER_ART_HEIGHT, height: mapHeight + HEADER_ART_HEIGHT + TRAIL_FOOTER }]}
            contentFit="fill" accessible={false} />
          <View style={{ height: headerHeight }}>
            <Image source={LEAVES} style={[styles.leaves, { top: insets.top - 6 }]} contentFit="contain" accessible={false} />
            <View style={[styles.titleBlock, { marginTop: insets.top }]}>
              <Pressable accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }} onPress={() => showMap(false)}>
                <AppText variant="label">{t('learn.overview')}</AppText>
              </Pressable>
              <AppText variant="display" style={styles.title} accessibilityRole="header">
                {t('learn.title')}
              </AppText>
              <AppText variant="small" style={styles.subtitle} numberOfLines={1} adjustsFontSizeToFit>
                {t('learn.journeyTitle')} · {t('learn.daysChip', { count: A1_TOTAL_DAYS })}
              </AppText>
            </View>
          </View>
          <View>
            <Svg width={width} height={mapHeight} style={StyleSheet.absoluteFill} pointerEvents="none">
              <Path d={trail} fill="none" stroke="#FFF3CF" strokeWidth={6} strokeOpacity={0.8} />
              <Path d={trail} fill="none" stroke="#302619" strokeWidth={3.5}
                strokeDasharray={[3, 7]} strokeLinecap="round" />
            </Svg>
            {weeks.map(renderWeek)}
            <WeekGuide onPress={() => playEffect('fritz')} index={guideIndex} width={width} gap={width - inset - cardWidth} />
            <View style={{ height: TRAIL_FOOTER }} />
          </View>
      </ScrollView>)}
      {!!weeks.length && <AdaptiveBanner placement="journey"/>}

      {/* Keeps scrolled content out from under the clock and status icons. */}
      <View style={[styles.statusScrim, { height: insets.top }]} pointerEvents="none" />

      {map && current && !currentVisible ? (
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

    </View>
  );
}

function WeekGuide({ index, width, gap, onPress }: { onPress: () => void; index: number; width: number; gap: number }) {
  const enabled = usePreferencesStore(s => s.prefs.companionEnabled);
  const reduced = useReducedMotion();
  const position = useSharedValue(index);
  const size = Math.min(132, gap * 1.18);
  useEffect(() => {
    position.value = reduced || !enabled ? index : withTiming(index, { duration: 1050 });
  }, [index, enabled, reduced, position]);

  const motion = useAnimatedStyle(() => {
    const row = position.value;
    const side = Math.cos(row * Math.PI) * (I18nManager.isRTL ? -1 : 1);
    const arc = Math.abs(Math.sin(row * Math.PI));
    return {
      transform: [
        { translateX: side * (width - gap) / 2 },
        { translateY: row * WEEK_HEIGHT - 40 * arc },
        { rotate: `${side * arc * 24}deg` },
        { scaleX: side > 0 ? -1 : 1 },
      ],
    };
  });
  if (!enabled) return null;
  return (
    <Animated.View style={[{
      position: 'absolute', alignSelf: 'center', top: (WEEK_HEIGHT - size) / 2,
    }, motion]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fritz" onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
        <AnimatedFritz restPose="welcome" size={size} bounce reactive={false} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  week: {
    alignSelf: 'flex-start', flexDirection: 'row',
    alignItems: 'center', gap: 9, paddingVertical: 7, paddingStart: 3, paddingEnd: 9, borderRadius: 24,
    backgroundColor: colors.surface, ...shadows.card,
  },
  pin: {
    width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24,
    backgroundColor: '#ECD4A2', borderColor: colors.accentGold, borderWidth: 2,
  },
  active: { backgroundColor: '#792C30' },
  tip: { position: 'absolute', bottom: -6, width: 16, height: 16, backgroundColor: '#ECD4A2', transform: [{ rotate: '45deg' }] },
  weekLatin: { fontFamily: 'EBGaramond_700Bold_Italic', fontSize: 26, lineHeight: 30 },
  weekTitle: { fontSize: 21, lineHeight: 26 },
  root: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.88 },

  leaves: { position: 'absolute', end: -24, width: 128, height: 36, opacity: 0.9, transform: [{ rotate: '-8deg' }] },
  titleBlock: { height: HEADER_TEXT_HEIGHT, paddingHorizontal: spacing.xl, justifyContent: 'center' },
  title: { fontSize: 38, lineHeight: 46, color: colors.primary },
  subtitle: { color: colors.textPrimary, fontSize: 15, marginEnd: 12 },
  landscape: { position: 'absolute', left: 0, right: 0 },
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
