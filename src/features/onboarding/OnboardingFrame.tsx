import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, PremiumScreen, PrimaryButton, StepDots } from '@/components/ui';
import { spacing } from '@/theme';

type Props = {
  step: 1 | 2 | 3;
  children: ReactNode;
  ctaLabel: string;
  onCta: () => void;
  ctaDisabled?: boolean;
};

export function OnboardingFrame({ step, children, ctaLabel, onCta, ctaDisabled }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <PremiumScreen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.top}>
        {step > 1 ? (
          <IconButton icon={ArrowLeft} label={t('actions.back')} onPress={() => router.back()} directional />
        ) : (
          <View style={styles.spacer} />
        )}
        <StepDots total={3} current={step} label={t('onboarding.step', { current: step, total: 3 })} />
        <View style={styles.spacer} />
      </View>
      {children}
      <PrimaryButton label={ctaLabel} onPress={onCta} disabled={ctaDisabled} />
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm },
  spacer: { width: 48 },
});
