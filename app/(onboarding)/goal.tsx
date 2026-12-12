import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, ChoiceCard, Chip, SectionHeader } from '@/components/ui';
import { OnboardingFrame } from '@/features/onboarding/OnboardingFrame';
import { DAILY_GOALS, MOTIVATIONS, type DailyGoal, type Motivation } from '@/features/onboarding/preferences';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { spacing } from '@/theme';

/** Screen 3: Your learning goal — daily minutes and motivations, stored locally. */
export default function Goal() {
  const { t } = useTranslation();
  const router = useRouter();
  const prefs = usePreferencesStore((s) => s.prefs);
  const update = usePreferencesStore((s) => s.update);
  const [goal, setGoal] = useState<DailyGoal | null>(prefs.dailyGoal);
  const [motivations, setMotivations] = useState<Motivation[]>(prefs.motivations);

  const toggle = (m: Motivation) =>
    setMotivations((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  const finish = async () => {
    if (!goal) return;
    await update({ dailyGoal: goal, motivations, onboardingCompleted: true });
    router.replace('/(tabs)/home');
  };

  return (
    <OnboardingFrame step={3} ctaLabel={t('onboarding.goal.start')} onCta={() => void finish()} ctaDisabled={!goal}>
      <AppText variant="headline" accessibilityRole="header">
        {t('onboarding.goal.title')}
      </AppText>
      <SectionHeader title={t('onboarding.goal.minutesTitle')} />
      <View style={styles.chips} accessibilityRole="radiogroup">
        {DAILY_GOALS.map((g) => (
          <Chip
            key={String(g)}
            label={g === 'flexible' ? t('onboarding.goal.flexible') : t('onboarding.goal.minutes', { count: g })}
            selected={goal === g}
            onPress={() => setGoal(g)}
          />
        ))}
      </View>
      <SectionHeader title={t('onboarding.goal.motivationTitle')} caption={t('onboarding.goal.motivationHint')} />
      <View style={styles.list}>
        {MOTIVATIONS.map((m) => (
          <ChoiceCard
            key={m}
            mode="checkbox"
            title={t(`onboarding.goal.motivation.${m}`)}
            selected={motivations.includes(m)}
            onPress={() => toggle(m)}
          />
        ))}
      </View>
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  list: { gap: spacing.sm },
});
