import BookOpen from 'lucide-react-native/icons/book-open';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleUserRound from 'lucide-react-native/icons/circle-user-round';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import Headphones from 'lucide-react-native/icons/headphones';
import LibraryBig from 'lucide-react-native/icons/library-big';
import MapIcon from 'lucide-react-native/icons/map';
import Mic from 'lucide-react-native/icons/mic';
import Repeat2 from 'lucide-react-native/icons/repeat-2';
import type { LucideIcon } from 'lucide-react-native';
import { useRouter, type Href } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { FritzMascot } from '@/components/companion';
import {
  AppText,
  GermanText,
  Icon,
  IconButton,
  IllustratedHero,
  LanguageSelector,
  PremiumCard,
  PremiumScreen,
  ProgressBar,
  SectionHeader,
} from '@/components/ui';
import { A1_TOTAL_DAYS, DAYS_PER_WEEK } from '@/features/curriculum/framework';
import { extractVocabulary } from '@/features/curriculum/vocabularyIndex';
import { localDateKey } from '@/features/onboarding/preferences';
import { pickDailyIndex, recommendNext } from '@/features/home/recommendation';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { colors, fontFamilies, radii, spacing, touchTarget } from '@/theme';

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const language = useLanguageStore((s) => s.language);
  const prefs = usePreferencesStore((s) => s.prefs);
  const { manifest, lessons } = useCurriculumStore();
  const stats = useLearnerStats();

  const availableDays = manifest?.lessons.length ?? 0;
  const rec = stats && manifest ? recommendNext(stats, manifest.lessons, new Set()) : null;
  const nextLesson = rec && 'lessonId' in rec ? lessons[rec.lessonId] : undefined;

  const dailyWord = useMemo(() => {
    const all = Object.values(lessons).flatMap(extractVocabulary);
    const i = pickDailyIndex(localDateKey(), all.length);
    return i >= 0 ? all[i] : undefined;
  }, [lessons]);

  const firstListening = Object.values(lessons)[0]?.listening[0];
  const nextAssessmentDay = DAYS_PER_WEEK * (Math.floor((stats?.completedLessons ?? 0) / DAYS_PER_WEEK) + 1);
  const assessmentAvailable = manifest?.lessons.some((l) => l.day === nextAssessmentDay) ?? false;
  const goal = prefs.dailyGoal;

  const shortcuts: { icon: LucideIcon; label: string; href: Href }[] = [
    { icon: MapIcon, label: t('tabs.learn'), href: '/(tabs)/learn' },
    { icon: Mic, label: t('tabs.speak'), href: '/(tabs)/speak' },
    { icon: Headphones, label: t('tabs.listen'), href: '/(tabs)/listen' },
    { icon: LibraryBig, label: t('tabs.library'), href: '/(tabs)/library' },
  ];

  return (
    <PremiumScreen>
      <View style={styles.topBar}>
        <AppText style={styles.brand} accessibilityRole="header">
          {t('app.name')}
        </AppText>
        <View style={styles.topActions}>
          <LanguageSelector compact />
          <IconButton icon={CircleUserRound} label={t('home.profileShortcut')} onPress={() => router.navigate('/(tabs)/profile')} />
        </View>
      </View>

      <View style={styles.greeting}>
        <FritzMascot state="studying" size={56} />
        <View style={styles.flex}>
          <AppText variant="title">
            {prefs.learnerName ? t('home.greetingName', { name: prefs.learnerName }) : t('home.greeting')}
          </AppText>
          <AppText variant="small" tone="secondary">
            {t('home.subtitle')}
          </AppText>
        </View>
      </View>

      <IllustratedHero eyebrow={t('home.heroEyebrow')} title={t('home.heroTitle')} caption={t('home.heroCaption')} compact />

      <PremiumCard>
        <AppText variant="label">{t('home.progressTitle')}</AppText>
        <ProgressBar
          value={(stats?.completedLessons ?? 0) / A1_TOTAL_DAYS}
          accessibilityLabel={t('home.progressTitle')}
        />
        <AppText variant="small" tone="secondary">
          {t('home.progressCaption', { completed: stats?.completedLessons ?? 0, total: A1_TOTAL_DAYS })}
        </AppText>
        <AppText variant="caption" tone="secondary">
          {t('home.availableCaption', { available: availableDays, total: A1_TOTAL_DAYS })}
        </AppText>
      </PremiumCard>

      {nextLesson ? (
        <PremiumCard onPress={() => router.navigate('/(tabs)/learn')} accessibilityLabel={t('home.openJourney')}>
          <AppText variant="caption" tone="secondary">
            {t('home.continueTitle')}
          </AppText>
          <View style={styles.row}>
            <View style={styles.flex}>
              <GermanText variant="title">{nextLesson.title.de}</GermanText>
              <AppText variant="small" tone="secondary">
                {nextLesson.title[language]} · {t('home.dayLabel', { day: nextLesson.day, minutes: nextLesson.durationMinutes })}
              </AppText>
            </View>
            <Icon icon={ChevronRight} color={colors.primary} directional />
          </View>
        </PremiumCard>
      ) : null}

      <View style={styles.columns}>
        <PremiumCard style={styles.column}>
          <AppText variant="caption" tone="secondary">
            {t('home.dailyGoal')}
          </AppText>
          <AppText variant="title">
            {goal === 'flexible' || goal === null ? t('home.goalFlexible') : t('home.goalMinutes', { count: goal })}
          </AppText>
          <AppText variant="small" tone="secondary">
            {t('home.today', { count: stats?.studyMinutesToday ?? 0 })}
          </AppText>
        </PremiumCard>
        <PremiumCard style={styles.column}>
          <AppText variant="caption" tone="secondary">
            {t('home.dailyWord')}
          </AppText>
          {dailyWord ? (
            <>
              <GermanText variant="body">
                {dailyWord.article ? `${dailyWord.article} ${dailyWord.de}` : dailyWord.de}
              </GermanText>
              <AppText variant="small" tone="secondary">
                {dailyWord.meaning[language]}
              </AppText>
            </>
          ) : null}
        </PremiumCard>
      </View>

      <SectionHeader title={t('home.shortcuts')} />
      <View style={styles.shortcuts}>
        {shortcuts.map((s) => (
          <Pressable
            key={s.label}
            accessibilityRole="button"
            accessibilityLabel={s.label}
            onPress={() => router.navigate(s.href)}
            style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
          >
            <Icon icon={s.icon} color={colors.primary} />
            <AppText variant="caption" center numberOfLines={1}>
              {s.label}
            </AppText>
          </Pressable>
        ))}
      </View>

      {firstListening ? (
        <PremiumCard onPress={() => router.navigate('/(tabs)/listen')} accessibilityLabel={t('home.listeningTitle')}>
          <View style={styles.row}>
            <Icon icon={Headphones} color={colors.primary} />
            <View style={styles.flex}>
              <AppText variant="label">{t('home.listeningTitle')}</AppText>
              <AppText variant="small" tone="secondary">
                {t('listen.itemTitle', { n: 1 })}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {t('states.scriptOnly')}
              </AppText>
            </View>
          </View>
        </PremiumCard>
      ) : null}

      <PremiumCard onPress={() => router.navigate('/(tabs)/library')} accessibilityLabel={t('home.reviewTitle')}>
        <View style={styles.row}>
          <Icon icon={Repeat2} color={colors.primary} />
          <View style={styles.flex}>
            <AppText variant="label">{t('home.reviewTitle')}</AppText>
            <AppText variant="small" tone="secondary">
              {stats && stats.dueCards > 0 ? t('home.reviewDue', { count: stats.dueCards }) : t('home.reviewNone')}
            </AppText>
          </View>
        </View>
      </PremiumCard>

      <PremiumCard>
        <View style={styles.row}>
          <Icon icon={ClipboardCheck} color={colors.burgundy} />
          <View style={styles.flex}>
            <AppText variant="label">{t('home.assessmentTitle')}</AppText>
            <AppText variant="small" tone="secondary">
              {t('home.assessmentWeek', { week: nextAssessmentDay / DAYS_PER_WEEK, day: nextAssessmentDay })}
            </AppText>
            {!assessmentAvailable ? (
              <AppText variant="caption" tone="secondary">
                {t('home.assessmentNotAvailable')}
              </AppText>
            ) : null}
          </View>
        </View>
      </PremiumCard>

      {/* Adaptive banner slot (ADMOB_PLACEMENTS): enabled in Phase 6 behind FEATURES.bannerAds. */}
      <View style={styles.footer}>
        <Icon icon={BookOpen} size="sm" color={colors.accentGold} />
        <AppText variant="caption" tone="secondary">
          {t('app.tagline')}
        </AppText>
      </View>
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm },
  brand: { fontFamily: fontFamilies.serifBold, fontSize: 26, lineHeight: 32, color: colors.primary, letterSpacing: 2 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  greeting: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  columns: { flexDirection: 'row', gap: spacing.md },
  column: { flex: 1 },
  shortcuts: { flexDirection: 'row', gap: spacing.sm },
  shortcut: {
    flex: 1,
    minHeight: touchTarget.min + 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xs,
  },
  pressed: { opacity: 0.85 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingTop: spacing.sm },
});
