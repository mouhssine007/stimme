import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppText, ChoiceCard, IllustratedHero, SectionHeader } from '@/components/ui';
import { OnboardingFrame } from '@/features/onboarding/OnboardingFrame';
import type { StartingPoint } from '@/features/onboarding/preferences';
import { usePreferencesStore } from '@/stores/preferencesStore';

/** Screen 2: Your German journey — A1 only (no A2–B2 paths in V1). */
export default function Journey() {
  const { t } = useTranslation();
  const router = useRouter();
  const saved = usePreferencesStore((s) => s.prefs.startingPoint);
  const update = usePreferencesStore((s) => s.update);
  const [choice, setChoice] = useState<StartingPoint | null>(saved);

  const next = async () => {
    if (!choice) return;
    await update({ startingPoint: choice });
    router.push('/(onboarding)/goal');
  };

  return (
    <OnboardingFrame step={2} ctaLabel={t('actions.continue')} onCta={() => void next()} ctaDisabled={!choice}>
      <AppText variant="headline" accessibilityRole="header">
        {t('onboarding.journey.title')}
      </AppText>
      <IllustratedHero
        compact
        eyebrow={t('onboarding.journey.heroEyebrow')}
        title="Heidelberg"
        caption={t('onboarding.journey.heroCaption')}
      />
      <AppText tone="secondary">{t('onboarding.journey.body')}</AppText>
      <SectionHeader title={t('onboarding.journey.choose')} />
      <ChoiceCard
        title={t('onboarding.journey.absoluteBeginnerTitle')}
        description={t('onboarding.journey.absoluteBeginnerBody')}
        selected={choice === 'absolute_beginner'}
        onPress={() => setChoice('absolute_beginner')}
      />
      <ChoiceCard
        title={t('onboarding.journey.a1LearnerTitle')}
        description={t('onboarding.journey.a1LearnerBody')}
        selected={choice === 'a1_learner'}
        onPress={() => setChoice('a1_learner')}
      />
    </OnboardingFrame>
  );
}
