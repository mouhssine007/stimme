import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { isRTL, SUPPORTED_LANGUAGES } from '@/localization/languages';
import type { InterfaceLanguage } from '@/repositories/types';
import { useLanguageStore } from '@/stores/languageStore';
import { borders, colors, radii, spacing, touchTarget } from '@/theme';
import { AppText } from './AppText';

/**
 * The single language control used by onboarding, Home and Settings.
 * Switching between LTR and RTL needs a restart; the user confirms first.
 * Learning progress is untouched by a language change.
 */
export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const choose = (next: InterfaceLanguage) => {
    if (next === language) return;
    if (isRTL(next) !== isRTL(language)) {
      Alert.alert(t('language.restartTitle'), t('language.restartBody'), [
        { text: t('language.cancel'), style: 'cancel' },
        { text: t('language.restartConfirm'), onPress: () => void setLanguage(next) },
      ]);
    } else {
      void setLanguage(next);
    }
  };

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('language.label')} style={[styles.row, compact && styles.rowCompact]}>
      {SUPPORTED_LANGUAGES.map((lang) => {
        const selected = lang === language;
        return (
          <Pressable
            key={lang}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => choose(lang)}
            accessibilityLabel={t(`language.${lang}`)}
            hitSlop={compact ? 4 : undefined}
            style={[styles.option, compact && styles.optionCompact, selected && styles.selected]}
          >
            <AppText variant={compact ? 'caption' : 'label'} tone={selected ? 'inverse' : 'primary'} center>
              {compact ? SHORT[lang] : t(`language.${lang}`)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const SHORT: Record<InterfaceLanguage, string> = { en: 'EN', ar: 'ع' };

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  rowCompact: { gap: spacing.xs },
  // Compact: 36 dp circles (hitSlop keeps a 44 dp target), as on the Home board.
  optionCompact: { flex: 0, width: 36, height: 36, minHeight: 36, borderRadius: 18, paddingHorizontal: 0, alignItems: 'center' },
  option: {
    flex: 1,
    minHeight: touchTarget.min,
    borderRadius: radii.pill,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
});
