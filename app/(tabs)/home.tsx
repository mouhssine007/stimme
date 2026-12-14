import { HomeDiscovery } from '@/components/journey/HomeDiscovery';
import { homeStreams } from '@/features/home/discovery';
import { refreshLibrary } from '@/stores/libraryStore';
import { useSQLiteContext } from 'expo-sqlite';
import { useRepositories } from '@/hooks/useRepositories';
import { Track } from '@/components/journey/AudioTools';
import { ModuleArt } from '@/components/journey/ModuleArt';
import { progress as lessonProgress } from '@/features/curriculum/engine';
import { ContentShelf, ToolGrid, isTool } from '@/components/journey/ContentShelf';
import Castle from 'lucide-react-native/icons/castle';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Play from 'lucide-react-native/icons/play';
import UserRound from 'lucide-react-native/icons/user-round';
import { Image, type ImageSource } from 'expo-image';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useId, useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { AdBannerSlot } from '@/components/ads/AdBannerSlot';
import { AnimatedFritz } from '@/components/companion';
import { AppText, GermanText, Icon, Illustration, LanguageSelector } from '@/components/ui';
import { A1_TOTAL_DAYS } from '@/features/curriculum/framework';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { buildJourney } from '@/features/curriculum/journey';
import { pickDailyIndex } from '@/features/home/recommendation';
import { localDateKey } from '@/features/onboarding/preferences';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { colors, fontFamilies, letterSpacings, radii, shadows, spacing } from '@/theme';

/** Layout constants taken from the Home board (dp on a 360–390 dp phone). */
const GREETING_BAND = 49; // greeting on plain parchment, above the picture
const HERO_IMAGE = 139; // the Heidelberg picture, its own block under the header
const FRITZ_SIZE = 184;
const CARD_OVERLAP = 44;
/** How much of Fritz sits behind the journey card (his lower body). */
const FRITZ_TUCK = 32;

/** Owner-supplied Home decor (assets/backgrounds, assets/decor). */
const PARCHMENT = require('../../assets/backgrounds/bg-parchment.webp');
const GOAL_ART = require('../../assets/decor/daily-goal-illustration.png');
const WORD_ART = require('../../assets/decor/word-of-the-day.png');
const DIVIDER = require('../../assets/decor/divider-ornament.png');

const GOLD_SOFT = 'rgba(180, 147, 83, 0.16)';
const IVORY_72 = 'rgba(255, 252, 245, 0.72)';
const IVORY_18 = 'rgba(255, 252, 245, 0.18)';

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const language = useLanguageStore((s) => s.language);
  const prefs = usePreferencesStore((s) => s.prefs);
  const { manifest, lessons } = useCurriculumStore();
  const [revision, bump] = useState(0);
  const stats = useLearnerStats(revision);
  const db = useSQLiteContext();
  const { content } = useRepositories();
  const [pulling, pull] = useState(false);
  const [expanded, expand] = useState(false);
  const [discover, setDiscover] = useState(false);
  const bottom = useRef(0),
    boundary = useRef(Infinity);
  const request = useCallback(
    (force = true) => Promise.all(homeStreams.map((k) => refreshLibrary(db, k, force))),
    [db],
  );
  useEffect(() => {
    if (discover) void request(false);
  }, [discover, request]);
  const reload = async () => {
    pull(true);
    bump((v) => v + 1);
    try {
      await Promise.all([useCurriculumStore.getState().refresh(content), request()]);
    } finally {
      pull(false);
    }
  };

  const completedIds = useMemo(() => new Set(stats?.completedLessonIds ?? []), [stats]);
  const current = useMemo(
    () =>
      manifest && stats
        ? buildJourney(manifest.lessons, completedIds)
            .flatMap((w) => w.days)
            .find((d) => d.current)
        : undefined,
    [manifest, stats, completedIds],
  );
  const nextLesson = current?.lessonId ? lessons[current.lessonId] : undefined;
  const loadWeek = useCurriculumStore((state) => state.loadWeek);
  useEffect(() => {
    if (current && current.week > 1 && !nextLesson) void loadWeek(current.week, content);
  }, [current, nextLesson, loadWeek, content]);

  // Real progress: completed days out of 70. The current day is the next
  // lesson to open, or the day after the last completed one.
  const total = manifest?.totalDays ?? A1_TOTAL_DAYS;
  const fraction = nextLesson ? lessonProgress(nextLesson, stats?.sections?.[nextLesson.id] ?? []) : 0;
  const completed = stats?.completedLessons ?? 0;
  const progress = Math.min(1, completed / total);
  const currentDay = Math.min(current?.day ?? completed + 1, total);

  const dateKey = localDateKey();
  const dailyWord = useMemo(() => {
    const all = (manifest?.lessons ?? []).flatMap((entry) => {
      const lesson = lessons[entry.id];
      return entry.status === 'published' && lesson ? extractVocabulary(lesson) : [];
    });
    const i = pickDailyIndex(dateKey, all.length);
    return i >= 0 ? all[i] : undefined;
  }, [lessons, manifest, dateKey]);

  const detail =
    dailyWord &&
    lessons[dailyWord.lessonId]?.learning?.words?.find(
      (w) => w.de === dailyWord.de && w.article === dailyWord.article,
    );
  const goal = prefs.dailyGoal;
  const openLearn = () =>
    router.navigate({
      pathname: '/(tabs)/learn',
      params: { lesson: nextLesson ? String(nextLesson.day) : '', fromWeek: '' },
    });
  const dayOf = !stats ? '…' : t('home.dayOf', { day: currentDay, total });
  const completedLabel = t('home.progressCaption', { completed, total });

  const { tool } = useLocalSearchParams<{ tool?: string }>();
  if (isTool(tool)) return <ContentShelf section={tool} onExit={() => router.setParams({ tool: '' })} />;
  return (
    <View style={styles.root}>
      <Image source={PARCHMENT} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={() => void reload()}
            progressViewOffset={insets.top}
          />
        }
        onLayout={(e) => {
          bottom.current = e.nativeEvent.layout.height;
          if (bottom.current + 180 >= boundary.current) setDiscover(true);
        }}
        onScroll={
          discover
            ? undefined
            : (e) => {
                if (e.nativeEvent.contentOffset.y + bottom.current + 180 >= boundary.current) setDiscover(true);
              }
        }
        scrollEventThrottle={120}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header on plain parchment: always readable, never over the picture. */}
        <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
          <View style={styles.flex}>
            <AppText style={styles.wordmark} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
              STIMME
            </AppText>
            <AppText
              variant="headline"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontSize: 12, lineHeight: 16, color: colors.primary }}
            >
              {t('home.tagline')}
            </AppText>
          </View>
          <View style={styles.headerActions}>
            <LanguageSelector compact />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.profileShortcut')}
              onPress={() => router.navigate('/(tabs)/profile')}
              hitSlop={4}
              style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}
            >
              <Icon icon={UserRound} size="sm" color={colors.primary} />
            </Pressable>
          </View>
        </View>

        {/* Hero: greeting on parchment, then the Heidelberg picture (WC-04) as its own block; Fritz (FR-03) spans both. */}
        <View style={styles.hero}>
          <View style={styles.heroImage}>
            <Illustration
              id="WC-04"
              style={StyleSheet.absoluteFill}
              contentPosition={{ left: '62%', top: '45%' }}
            />
            <Veil position="top" height={103} />
            <Veil position="bottom" height={22} />
          </View>

          <View style={styles.greeting}>
            <AppText
              variant="display"
              style={styles.greetingTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {prefs.learnerName ? t('home.greetingName', { name: prefs.learnerName }) : t('home.greeting')}
            </AppText>
            <AppText variant="small" style={{ color: colors.primary }} numberOfLines={1} adjustsFontSizeToFit>
              {t('home.subtitle')}
            </AppText>
            <View
              style={{
                height: 2,
                borderRadius: 2,
                width: 48,
                backgroundColor: colors.accentGold,
                marginTop: 2,
              }}
            />
          </View>

          {/* Fritz overlaps the journey card. */}
          <AnimatedFritz restPose="listening" size={FRITZ_SIZE} style={styles.fritz} />
        </View>

        {/* Journey card overlapping the hero. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('home.journeyTitle')}, ${dayOf}, ${completedLabel}`}
          onPress={openLearn}
          style={({ pressed }) => [styles.journey, pressed && styles.pressed]}
        >
          <Image
            source={require('../../assets/illustrations/heidelberg/home-hero.webp')}
            style={{ position: 'absolute', end: 0, top: 0, bottom: 0, width: '43%', opacity: 0.62 }}
            contentPosition="right top"
          />
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" pointerEvents="none">
              <Defs>
                <LinearGradient
                  id="fade"
                  x1={language === 'ar' ? '100%' : '0%'}
                  x2={language === 'ar' ? '0%' : '100%'}
                  y1="0%"
                  y2="0%"
                >
                  <Stop offset="0.57" stopColor={colors.primary} />
                  <Stop offset="1" stopColor={colors.primary} stopOpacity={0.29} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#fade)" />
            </Svg>
          </View>
          <View style={styles.journeyTop}>
            <View style={styles.flex}>
              <AppText variant="caption" style={styles.eyebrow}>
                {(manifest?.level ?? 'A1') + ' · ' + t('home.heroTitle')}
              </AppText>
              <AppText variant="headline" style={styles.journeyTitle} numberOfLines={1} adjustsFontSizeToFit>
                {t('home.journeyTitle')}
              </AppText>
            </View>
            <Icon icon={Castle} size="xl" color={colors.accentGold} />
          </View>
          <View style={styles.journeyDayRow}>
            <AppText variant="small" style={styles.onPrimary}>
              {dayOf}
            </AppText>
            <View style={styles.journeyDayEnd}>
              <AppText variant="caption" style={styles.ivoryMuted}>
                {stats ? Math.round(progress * 100) + '%' : '…'}
              </AppText>
              <Icon icon={ChevronRight} size="md" color={colors.onPrimary} directional />
            </View>
          </View>
          <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: total, now: completed }}
          >
            {progress > 0 ? <View style={[styles.fill, { width: `${progress * 100}%` }]} /> : null}
          </View>
        </Pressable>

        {/* Daily goal and word of the day. */}
        <View style={styles.pair}>
          <View style={styles.tile}>
            <TileHeader art={GOAL_ART} label={t('home.dailyGoal')} />
            <AppText variant="headline" style={styles.tileValue}>
              {goal === 'flexible' || goal === null
                ? t('home.goalFlexible')
                : t('home.goalMinutes', { count: goal })}
            </AppText>
            <AppText variant="small" tone="secondary">
              {stats ? t('home.today', { count: stats.studyMinutesToday }) : '…'}
            </AppText>
            {typeof goal === 'number' && stats && (
              <View style={[styles.track, { backgroundColor: GOLD_SOFT, marginTop: 'auto' }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: colors.primary,
                      width: (Math.min(1, stats.studyMinutesToday / goal) * 100 + '%') as `${number}%`,
                    },
                  ]}
                />
              </View>
            )}
          </View>
          <View style={styles.tile}>
            <Pressable
              disabled={!dailyWord}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={t('home.details')}
              onPress={() => expand((v) => !v)}
            >
              <TileHeader art={WORD_ART} label={t('home.dailyWord')} />
              {dailyWord ? (
                <>
                  <GermanText
                    variant="headline"
                    style={styles.tileValue}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {dailyWord.article ? `${dailyWord.article} ${dailyWord.de}` : dailyWord.de}
                  </GermanText>
                </>
              ) : null}
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppText
                variant="small"
                tone="secondary"
                style={{ flex: 1 }}
                numberOfLines={2}
                adjustsFontSizeToFit
              >
                {dailyWord?.meaning[language]}
              </AppText>
              {detail?.audio && <Track compact buttonSize={34} path={detail.audio} />}
            </View>
          </View>
        </View>
        {expanded && dailyWord && (
          <View style={[styles.tile, { flex: undefined, marginHorizontal: 12, marginTop: 8 }]}>
            <GermanText variant="headline">
              {[dailyWord.article, dailyWord.de].filter(Boolean).join(' ')}
            </GermanText>
            <AppText>{dailyWord.meaning[language]}</AppText>
            {!!dailyWord.plural && <GermanText>{dailyWord.plural}</GermanText>}
            <GermanText>{detail?.ipa}</GermanText>
            {detail?.examples?.map((x, i) => (
              <View key={i}>
                <GermanText>{x.de}</GermanText>
                <AppText>{x[language]}</AppText>
              </View>
            ))}
            <Pressable onPress={() => router.setParams({ tool: 'vocabulary' })}>
              <AppText tone="accent">{t('engine.vocabulary')}</AppText>
            </Pressable>
          </View>
        )}
        <ToolGrid open={(tool) => router.setParams({ tool })} />
        {/* Continue learning. */}
        {nextLesson ? (
          <View style={styles.section}>
            <AppText variant="display" style={styles.sectionTitle}>
              {t('home.continueTitle')}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('home.dayShort', { day: nextLesson.day })}, ${nextLesson.title[language]}`}
              onPress={openLearn}
              style={({ pressed }) => [styles.continueCard, pressed && styles.pressed]}
            >
              {nextLesson.illustration ? (
                <ModuleArt name={nextLesson.illustration} width={80} height={68} />
              ) : (
                <Illustration id="CA-01" style={styles.thumb} />
              )}
              <View style={styles.flex}>
                <AppText variant="title" style={styles.continueDay}>
                  {t('home.dayShort', { day: nextLesson.day })} · {Math.round(fraction * 100)}%
                </AppText>
                <AppText variant="headline" style={styles.continueTitle} numberOfLines={2}>
                  {nextLesson.title[language]}
                </AppText>
              </View>
              <View style={styles.playButton}>
                <Play size={18} color={colors.onPrimary} fill={colors.onPrimary} strokeWidth={1.75} />
              </View>
            </Pressable>
          </View>
        ) : null}

        {/* Planned adaptive banner: Home, at the section boundary after the learning content. */}
        <AdBannerSlot placement="home" />
        <View
          onLayout={(e) => {
            boundary.current = e.nativeEvent.layout.y;
            if (bottom.current + 180 >= boundary.current) setDiscover(true);
          }}
        >
          {discover && <HomeDiscovery retry={() => void request()} />}
        </View>

        <Image source={DIVIDER} style={styles.divider} contentFit="contain" accessible={false} />
      </ScrollView>
      {/* Keeps scrolled content out from under the clock and status icons. */}
      <View style={[styles.statusScrim, { height: insets.top }]} pointerEvents="none" />
    </View>
  );
}

function TileHeader({ art, label }: { art: ImageSource; label: string }) {
  return (
    <View style={styles.tileHeader}>
      <View style={styles.tileIcon}>
        <Image source={art} style={styles.tileArt} contentFit="contain" accessible={false} />
      </View>
      <AppText
        variant="headline"
        style={styles.tileLabel}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {label}
      </AppText>
    </View>
  );
}

/** Parchment veil over the watercolor: keeps the header readable and melts the hero into the page. */
function Veil({ position, height }: { position: 'top' | 'bottom'; height: number }) {
  const gid = useId();
  const top = position === 'top';
  return (
    <Svg
      style={[styles.veil, top ? { top: 0 } : { bottom: 0 }, { height }]}
      preserveAspectRatio="none"
      viewBox="0 0 100 100"
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.background} stopOpacity={top ? 1 : 0} />
          <Stop offset="1" stopColor={colors.background} stopOpacity={top ? 0 : 1} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${gid})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing.xxl },
  flex: { flex: 1 },
  pressed: { opacity: 0.9 },
  veil: { position: 'absolute', left: 0, right: 0 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  wordmark: {
    flexShrink: 1,
    fontFamily: fontFamilies.serifBold,
    fontSize: 26,
    lineHeight: 36,
    letterSpacing: letterSpacings.eyebrow + 1,
    color: colors.primary,
    writingDirection: 'ltr',
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  profileButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accentGold,
  },

  hero: { height: GREETING_BAND + HERO_IMAGE },
  heroImage: { position: 'absolute', top: GREETING_BAND, left: 0, right: 0, bottom: 0 },
  fritz: {
    position: 'absolute',
    start: -26,
    bottom: CARD_OVERLAP - FRITZ_TUCK,
  },
  greeting: {
    position: 'absolute',
    top: 10,
    start: 132,
    end: spacing.lg,
    gap: 2,
  },
  greetingTitle: { color: colors.primary, fontSize: 24, lineHeight: 30 },
  statusScrim: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background },

  journey: {
    overflow: 'hidden',
    marginTop: -CARD_OVERLAP,
    marginHorizontal: 12,
    backgroundColor: colors.primary,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(180, 147, 83, 0.45)',
    paddingHorizontal: spacing.xl,
    paddingTop: 11,
    paddingBottom: 12,
    gap: 6,
    ...shadows.card,
  },
  journeyTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: letterSpacings.eyebrow,
    color: IVORY_72,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  journeyTitle: { color: colors.onPrimary, fontSize: 25, lineHeight: 28 },
  onPrimary: { color: colors.onPrimary },
  ivoryMuted: { color: IVORY_72 },
  journeyDayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  journeyDayEnd: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  track: { height: 6, borderRadius: radii.pill, backgroundColor: IVORY_18, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.accentGold },

  pair: { flexDirection: 'row', gap: spacing.md, marginTop: 11, marginHorizontal: 12 },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    gap: spacing.xs,
    ...shadows.card,
  },
  tileHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 1 },
  tileIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: GOLD_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileArt: { width: 20, height: 20 },
  tileLabel: { flex: 1, fontSize: 15, lineHeight: 22 },
  tileValue: { fontSize: 24, lineHeight: 31 },

  section: { marginTop: 3, marginHorizontal: 12, gap: 7 },
  sectionTitle: { fontSize: 17, lineHeight: 24 },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadows.card,
  },
  thumb: { width: 80, height: 68, borderRadius: radii.md },
  continueDay: { fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  continueTitle: { fontSize: 17, lineHeight: 23 },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  divider: { alignSelf: 'center', width: '62%', aspectRatio: 1080 / 80, marginTop: spacing.xl, opacity: 0.9 },
});
