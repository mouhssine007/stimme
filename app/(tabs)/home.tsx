import Castle from 'lucide-react-native/icons/castle';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Play from 'lucide-react-native/icons/play';
import UserRound from 'lucide-react-native/icons/user-round';
import { Image, type ImageSource } from 'expo-image';
import { useRouter } from 'expo-router';
import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { AdBannerSlot } from '@/components/ads/AdBannerSlot';
import { FritzMascot } from '@/components/companion';
import { AppText, GermanText, Icon, Illustration, LanguageSelector } from '@/components/ui';
import { A1_TOTAL_DAYS } from '@/features/curriculum/framework';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { pickDailyIndex, recommendNext } from '@/features/home/recommendation';
import { localDateKey } from '@/features/onboarding/preferences';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { colors, fontFamilies, radii, shadows, spacing } from '@/theme';

/** Layout constants taken from the Home board (dp on a 360–390 dp phone). */
const HERO_BODY = 244; // hero height below the status bar
const FRITZ_SIZE = 150;
const CARD_OVERLAP = 44;
/** How much of Fritz sits behind the journey card (his lower body). */
const FRITZ_TUCK = 26;

/** Owner-supplied Home decor (assets/backgrounds, assets/decor). */
const PARCHMENT = require('../../assets/backgrounds/bg-parchment.webp');
const GOAL_ART = require('../../assets/decor/daily-goal-illustration.png');
const WORD_ART = require('../../assets/decor/word-of-the-day.png');
const DIVIDER = require('../../assets/decor/divider-ornament.png');

const GOLD_SOFT = 'rgba(180, 147, 83, 0.16)';
const IVORY_72 = 'rgba(255, 252, 245, 0.72)';
const IVORY_18 = 'rgba(255, 252, 245, 0.18)';
const PARCHMENT_VEIL = 'rgba(245, 240, 228, 0.86)';

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const language = useLanguageStore((s) => s.language);
  const prefs = usePreferencesStore((s) => s.prefs);
  const { manifest, lessons } = useCurriculumStore();
  const stats = useLearnerStats();

  const completedIds = useMemo(() => new Set(stats?.completedLessonIds ?? []), [stats]);
  const rec = stats && manifest ? recommendNext(stats, manifest.lessons, completedIds) : null;
  const nextLesson = rec && 'lessonId' in rec ? lessons[rec.lessonId] : undefined;

  // Real progress: completed days out of 70. The current day is the next
  // lesson to open, or the day after the last completed one.
  const completed = stats?.completedLessons ?? 0;
  const progress = Math.min(1, completed / A1_TOTAL_DAYS);
  const currentDay = Math.min(nextLesson?.day ?? completed + 1, A1_TOTAL_DAYS);

  const dailyWord = useMemo(() => {
    const all = Object.values(lessons).flatMap(extractVocabulary);
    const i = pickDailyIndex(localDateKey(), all.length);
    return i >= 0 ? all[i] : undefined;
  }, [lessons]);

  const goal = prefs.dailyGoal;
  const openLearn = () => router.navigate('/(tabs)/learn');
  const dayOf = t('home.dayOf', { day: currentDay, total: A1_TOTAL_DAYS });
  const completedLabel = t('home.progressCaption', { completed, total: A1_TOTAL_DAYS });

  return (
    <View style={styles.root}>
      <Image source={PARCHMENT} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero: Heidelberg watercolor (WC-04) with Fritz (FR-02) and the greeting. */}
        <View style={{ height: insets.top + HERO_BODY }}>
          <Illustration id="WC-04" style={StyleSheet.absoluteFill} contentPosition={{ left: '62%', top: '40%' }} />
          <Veil position="top" height={insets.top + 92} />
          <Veil position="bottom" height={96} />

          <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
            <AppText style={styles.wordmark} accessibilityRole="header">
              STIMME
            </AppText>
            <View style={styles.headerActions}>
              <LanguageSelector compact />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.profileShortcut')}
                onPress={() => router.navigate('/(tabs)/profile')}
                hitSlop={4}
                style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}
              >
                <Icon icon={UserRound} size="md" color={colors.primary} />
              </Pressable>
            </View>
          </View>

          {/* Fritz stands on the start side; his lower body tucks behind the journey card. */}
          <FritzMascot state="studying" size={FRITZ_SIZE} style={styles.fritz} />

          <View style={styles.greeting}>
            <AppText variant="headline" style={styles.greetingTitle} numberOfLines={2}>
              {prefs.learnerName ? t('home.greetingName', { name: prefs.learnerName }) : t('home.greeting')}
            </AppText>
            <AppText variant="small" style={styles.greetingSubtitle}>
              {t('home.subtitle')}
            </AppText>
          </View>
        </View>

        {/* Journey card overlapping the hero. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('home.journeyTitle')}, ${dayOf}, ${completedLabel}`}
          onPress={openLearn}
          style={({ pressed }) => [styles.journey, pressed && styles.pressed]}
        >
          <View style={styles.journeyTop}>
            <View style={styles.flex}>
              <AppText style={styles.eyebrow}>{t('home.heroEyebrow')}</AppText>
              <AppText variant="title" style={styles.journeyTitle}>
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
                {Math.round(progress * 100)}%
              </AppText>
              <Icon icon={ChevronRight} size="md" color={colors.onPrimary} directional />
            </View>
          </View>
          <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: A1_TOTAL_DAYS, now: completed }}
          >
            {progress > 0 ? <View style={[styles.fill, { width: `${progress * 100}%` }]} /> : null}
          </View>
        </Pressable>

        {/* Daily goal and word of the day. */}
        <View style={styles.pair}>
          <View style={styles.tile}>
            <TileHeader art={GOAL_ART} label={t('home.dailyGoal')} />
            <AppText variant="headline" style={styles.tileValue}>
              {goal === 'flexible' || goal === null ? t('home.goalFlexible') : t('home.goalMinutes', { count: goal })}
            </AppText>
            <AppText variant="small" tone="secondary">
              {t('home.today', { count: stats?.studyMinutesToday ?? 0 })}
            </AppText>
          </View>
          <View style={styles.tile}>
            <TileHeader art={WORD_ART} label={t('home.dailyWord')} />
            {dailyWord ? (
              <>
                <GermanText variant="headline" style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
                  {dailyWord.article ? `${dailyWord.article} ${dailyWord.de}` : dailyWord.de}
                </GermanText>
                <AppText variant="small" tone="secondary" numberOfLines={2}>
                  {dailyWord.meaning[language]}
                </AppText>
              </>
            ) : null}
          </View>
        </View>

        {/* Continue learning. */}
        {nextLesson ? (
          <View style={styles.section}>
            <AppText variant="label" style={styles.sectionTitle}>
              {t('home.continueTitle')}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('home.dayShort', { day: nextLesson.day })}, ${nextLesson.title[language]}`}
              onPress={openLearn}
              style={({ pressed }) => [styles.continueCard, pressed && styles.pressed]}
            >
              <Illustration id="CA-01" style={styles.thumb} />
              <View style={styles.flex}>
                <AppText variant="title" style={styles.continueDay}>
                  {t('home.dayShort', { day: nextLesson.day })}
                </AppText>
                <AppText variant="title" style={styles.continueTitle} numberOfLines={2}>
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
        <View style={styles.adBoundary}>
          <AdBannerSlot placement="home" />
        </View>

        <Image source={DIVIDER} style={styles.divider} contentFit="contain" accessible={false} />
      </ScrollView>
    </View>
  );
}

function TileHeader({ art, label }: { art: ImageSource; label: string }) {
  return (
    <View style={styles.tileHeader}>
      <View style={styles.tileIcon}>
        <Image source={art} style={styles.tileArt} contentFit="contain" accessible={false} />
      </View>
      <AppText variant="caption" style={styles.tileLabel} numberOfLines={2}>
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
          <Stop offset="0" stopColor={colors.background} stopOpacity={top ? 0.92 : 0} />
          <Stop offset={top ? '0.6' : '0'} stopColor={colors.background} stopOpacity={top ? 0.7 : 0} />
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
    fontFamily: fontFamilies.serifBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: 3,
    color: colors.primary,
    writingDirection: 'ltr',
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accentGold,
  },

  fritz: {
    position: 'absolute',
    start: spacing.xs,
    bottom: CARD_OVERLAP - FRITZ_TUCK,
  },
  greeting: {
    position: 'absolute',
    start: FRITZ_SIZE - spacing.sm,
    end: spacing.lg,
    top: '40%',
    backgroundColor: PARCHMENT_VEIL,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  greetingTitle: { color: colors.textPrimary },
  greetingSubtitle: { color: colors.textPrimary },

  journey: {
    marginTop: -CARD_OVERLAP,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(180, 147, 83, 0.45)',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg + 2,
    paddingBottom: spacing.lg + 4,
    gap: spacing.md,
    ...shadows.card,
  },
  journeyTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  eyebrow: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.6,
    color: IVORY_72,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  journeyTitle: { color: colors.onPrimary, fontSize: 25, lineHeight: 30 },
  onPrimary: { color: colors.onPrimary },
  ivoryMuted: { color: IVORY_72 },
  journeyDayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  journeyDayEnd: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  track: { height: 6, borderRadius: radii.pill, backgroundColor: IVORY_18, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.accentGold },

  pair: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg, marginHorizontal: spacing.lg },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.xs,
    ...shadows.card,
  },
  tileHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  tileIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: GOLD_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileArt: { width: 24, height: 24 },
  tileLabel: { flex: 1, fontSize: 13, lineHeight: 16 },
  tileValue: { fontSize: 30, lineHeight: 36 },

  section: { marginTop: spacing.xl, marginHorizontal: spacing.lg, gap: spacing.md },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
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
  thumb: { width: 104, height: 84, borderRadius: radii.md },
  continueDay: { fontSize: 20, lineHeight: 24 },
  continueTitle: { fontSize: 20, lineHeight: 24 },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  adBoundary: { marginTop: spacing.xl },
  divider: { alignSelf: 'center', width: '62%', aspectRatio: 1080 / 80, marginTop: spacing.xl, opacity: 0.9 },
});
