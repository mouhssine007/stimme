import { Text, type TextProps } from 'react-native';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, textStyle, type TextVariant } from '@/theme';

type Tone = 'primary' | 'secondary' | 'inverse' | 'accent' | 'danger';

const toneColor: Record<Tone, string> = {
  primary: colors.textPrimary,
  secondary: colors.textSecondary,
  inverse: colors.onPrimary,
  accent: colors.primary,
  danger: colors.danger,
};

export type AppTextProps = TextProps & { variant?: TextVariant; tone?: Tone; center?: boolean };

/**
 * Interface text in the current interface language. Picks the Arabic face
 * automatically when Arabic is active. For German learning content use
 * GermanText, which stays LTR in every interface language.
 */
export function AppText({ variant = 'body', tone = 'primary', center, style, ...rest }: AppTextProps) {
  const isArabic = useLanguageStore((s) => s.language === 'ar');
  // Optional content fields may be empty; render nothing instead of a blank line.
  if (rest.children === '' || rest.children == null) return null;
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        textStyle(variant, isArabic ? 'arabic' : 'latin'),
        { color: toneColor[tone], textAlign: center ? 'center' : 'auto' },
        style,
      ]}
    />
  );
}
