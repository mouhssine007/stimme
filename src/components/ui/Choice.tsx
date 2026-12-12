import type { ReactNode } from 'react';
import Check from 'lucide-react-native/icons/check';
import { Pressable, StyleSheet, View } from 'react-native';
import { borders, colors, radii, spacing, touchTarget } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type ChoiceCardProps = {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  /** radio = single choice, checkbox = multiple. */
  mode?: 'radio' | 'checkbox';
  trailing?: ReactNode;
};

/** Selectable row used by onboarding and settings. */
export function ChoiceCard({ title, description, selected, onPress, mode = 'radio', trailing }: ChoiceCardProps) {
  return (
    <Pressable
      accessibilityRole={mode}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && styles.pressed]}
    >
      <View style={[styles.marker, mode === 'radio' ? styles.radio : styles.checkbox, selected && styles.markerOn]}>
        {selected ? <Icon icon={Check} size="sm" color={colors.onPrimary} /> : null}
      </View>
      <View style={styles.texts}>
        <AppText variant="label">{title}</AppText>
        {description ? (
          <AppText variant="small" tone="secondary">
            {description}
          </AppText>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void };

/** Compact pill option, e.g. daily goal minutes. */
export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
    >
      <AppText variant="label" tone={selected ? 'inverse' : 'primary'} center>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touchTarget.min + 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardSelected: { borderColor: colors.primary, backgroundColor: colors.sage },
  pressed: { opacity: 0.85 },
  texts: { flex: 1, gap: 2 },
  marker: {
    width: 22,
    height: 22,
    borderWidth: borders.emphasis,
    borderColor: colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: { borderRadius: 11 },
  checkbox: { borderRadius: 6 },
  markerOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chip: {
    minHeight: touchTarget.min,
    minWidth: 72,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
});
