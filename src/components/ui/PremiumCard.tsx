import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { borders, colors, radii, shadows, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  tone?: 'surface' | 'sage';
  style?: ViewStyle;
};

/** Ivory card with a thin warm border; compact padding (no oversized cards). */
export function PremiumCard({ children, onPress, accessibilityLabel, tone = 'surface', style }: Props) {
  const cardStyle = [styles.card, tone === 'sage' && styles.sage, style];
  if (!onPress) return <View style={cardStyle}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.card,
  },
  sage: { backgroundColor: colors.successSurface },
  pressed: { opacity: 0.9 },
});
