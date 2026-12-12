import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';
import { borders, colors, radii, spacing, touchTarget } from '@/theme';
import { AppText } from './AppText';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  loading?: boolean;
  fullWidth?: boolean;
};

function BaseButton({ label, loading, disabled, fullWidth = true, kind, ...rest }: ButtonProps & { kind: 'primary' | 'secondary' }) {
  const isDisabled = disabled || loading;
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles.pressed,
        isDisabled && (primary ? styles.primaryDisabled : styles.secondaryDisabled),
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.onPrimary : colors.primary} />
      ) : (
        <AppText variant="label" tone={primary ? 'inverse' : 'accent'} center numberOfLines={2}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

/** Deep forest-green pill: the one main action on a screen. */
export const PrimaryButton = (props: ButtonProps) => <BaseButton {...props} kind="primary" />;
/** Outlined pill for secondary actions. */
export const SecondaryButton = (props: ButtonProps) => <BaseButton {...props} kind="secondary" />;

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget.min + 4,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: borders.emphasis, borderColor: colors.primary },
  pressed: { opacity: 0.85 },
  primaryDisabled: { backgroundColor: colors.disabledSurface },
  secondaryDisabled: { borderColor: colors.disabledSurface },
});
