import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Modal, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { borders, colors, radii, spacing } from '@/theme';
import { AnimatedFritz } from './AnimatedFritz';
import type { FritzState } from './FritzMascot';

type Props = {
  visible: boolean;
  fritz: FritzState;
  title: string;
  body?: string;
  children?: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  onRequestClose: () => void;
};

/** Centered companion card. No ads, no registration; fades unless reduced motion is on. */
export function WelcomeModal({
  visible,
  fritz,
  title,
  body,
  children,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  onRequestClose,
}: Props) {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <AnimatedFritz restPose={fritz} size={112} />
          <AppText variant="headline" center accessibilityRole="header">
            {title}
          </AppText>
          {body ? (
            <AppText tone="secondary" center>
              {body}
            </AppText>
          ) : null}
          {children}
          <View style={styles.actions}>
            <PrimaryButton label={primaryLabel} onPress={onPrimary} />
            {secondaryLabel && onSecondary ? <SecondaryButton label={secondaryLabel} onPress={onSecondary} /> : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  card: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: borders.hairline,
    borderColor: colors.accentGold,
    padding: spacing.xl,
    gap: spacing.lg,
    alignItems: 'center',
  },
  actions: { alignSelf: 'stretch', gap: spacing.sm },
});
