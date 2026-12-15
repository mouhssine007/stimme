import { VoiceManager } from '@/features/fritz/VoiceManager';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { FritzController } from '@/features/fritz/FritzController';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { localDateKey, shouldShowDailyWelcome } from '@/features/onboarding/preferences';
import { recommendNext, type Recommendation } from '@/features/home/recommendation';
import { loadLearnerStats, type LearnerStats } from '@/repositories/statsRepository';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { spacing } from '@/theme';
import { WelcomeModal } from './WelcomeModal';

/** First welcome (once, after onboarding) and daily welcome (≤ once per local day). */
export function FritzWelcomes() {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useSQLiteContext();
  const prefs = usePreferencesStore((s) => s.prefs);
  const update = usePreferencesStore((s) => s.update);
  const language = useLanguageStore((s) => s.language);
  const { manifest, lessons } = useCurriculumStore();
  const [stats, setStats] = useState<LearnerStats | null>(null);
  const [today] = useState(localDateKey);

  const showFirst = prefs.onboardingCompleted && !prefs.fritzFirstWelcomeSeen;
  const showDaily = shouldShowDailyWelcome(prefs, today);

  // Greet once when a welcome actually appears (daily welcome waits for its data).
  const [audioEpoch] = useState(() => VoiceManager.generation);
  const dailyReady = showDaily && !!stats && !!manifest;
  useEffect(() => {
    if (audioEpoch !== VoiceManager.generation) return;
    if (showFirst) FritzController.emit('welcomeFirst');
    else if (dailyReady) FritzController.emit('welcomeBack');
  }, [showFirst, dailyReady, audioEpoch]);

  useEffect(() => {
    if (!showDaily) return;
    let alive = true;
    void loadLearnerStats(db).then((s) => alive && setStats(s));
    return () => {
      alive = false;
    };
  }, [db, showDaily]);

  if (showFirst) {
    return (
      <WelcomeModal
        visible
        fritz="welcome"
        title={t('fritz.firstTitle')}
        body={t('fritz.firstBody')}
        primaryLabel={t('fritz.firstCta')}
        onPrimary={() => void update({ fritzFirstWelcomeSeen: true, lastDailyWelcomeDate: today })}
        onRequestClose={() => void update({ fritzFirstWelcomeSeen: true, lastDailyWelcomeDate: today })}
      />
    );
  }

  if (!showDaily || !stats || !manifest) return null;

  const rec: Recommendation = recommendNext(stats, manifest.lessons, new Set());
  const recLesson = 'lessonId' in rec ? lessons[rec.lessonId] : undefined;
  const recText =
    rec.kind === 'review_cards'
      ? t('fritz.recReview', { count: rec.due })
      : rec.kind === 'await_content' || !recLesson
        ? t('fritz.recAwait')
        : t(rec.kind === 'continue_lesson' ? 'fritz.recContinue' : 'fritz.recStart', {
            day: recLesson.day,
            title: recLesson.title[language],
          });
  const dismiss = () => void update({ lastDailyWelcomeDate: today });
  const goal = prefs.dailyGoal === 'flexible' || prefs.dailyGoal === null ? null : prefs.dailyGoal;

  return (
    <WelcomeModal
      visible
      fritz={rec.kind === 'await_content' ? 'celebrating' : 'encouraging'}
      title={t('fritz.dailyTitle', { name: prefs.learnerName ? `, ${prefs.learnerName}` : '' })}
      primaryLabel={t('actions.letsGo')}
      onPrimary={() => {
        dismiss();
        router.navigate(rec.kind === 'review_cards' ? '/(tabs)/home?tool=flashcards' : '/(tabs)/learn');
      }}
      secondaryLabel={t('actions.notNow')}
      onSecondary={dismiss}
      onRequestClose={dismiss}
    >
      <View style={styles.block}>
        <AppText variant="label">{t('fritz.dailyStatsTitle')}</AppText>
        <AppText tone="secondary">
          {t('home.progressCaption', { completed: stats.completedLessons, total: 70 })}
        </AppText>
        <AppText tone="secondary">
          {t('home.today', { count: stats.studyMinutesToday })}
          {goal ? ` / ${t('home.goalMinutes', { count: goal })}` : ''}
        </AppText>
        <AppText variant="label">{t('fritz.dailyRecommend')}</AppText>
        <AppText>{recText}</AppText>
      </View>
    </WelcomeModal>
  );
}

const styles = StyleSheet.create({ block: { alignSelf: 'stretch', gap: spacing.xs } });
