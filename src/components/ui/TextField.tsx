import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useLanguageStore } from '@/stores/languageStore';
import { borders, colors, radii, spacing, textStyle, touchTarget } from '@/theme';
import { AppText } from './AppText';

type Props = TextInputProps & { label: string; hint?: string };

export function TextField({ label, hint, style, ...rest }: Props) {
  const isArabic = useLanguageStore((s) => s.language === 'ar');
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        placeholderTextColor={colors.textSecondary}
        maxFontSizeMultiplier={1.6}
        {...rest}
        accessibilityLabel={label}
        style={[textStyle('body', isArabic ? 'arabic' : 'latin'), styles.input, style]}
      />
      {hint ? (
        <AppText variant="caption" tone="secondary">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  input: {
    minHeight: touchTarget.min,
    borderRadius: radii.md,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    textAlign: 'auto',
  },
});
