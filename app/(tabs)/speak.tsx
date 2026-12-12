import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, EditorialHeader, GermanText, PremiumCard, PremiumScreen, SectionHeader } from '@/components/ui';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, spacing } from '@/theme';

/** Speaking content from available lessons. Recording and comparison arrive in Phase 4. */
export default function Speak() {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const lesson = Object.values(useCurriculumStore((s) => s.lessons))[0];

  return (
    <PremiumScreen header={<EditorialHeader title={t('speak.title')} subtitle={t('speak.subtitle')} />}>
      {lesson ? (
        <>
          <AppText tone="secondary">{lesson.speakingInstructions[language]}</AppText>
          <SectionHeader title={t('speak.dialogueTitle')} />
          <PremiumCard>
            {lesson.dialogue.map((line, i) => (
              <View key={i} style={[styles.line, i > 0 && styles.divider]}>
                <AppText variant="caption" tone="accent">
                  {line.speaker}
                </AppText>
                <GermanText variant="body">{line.de}</GermanText>
                <AppText variant="small" tone="secondary">
                  {line[language]}
                </AppText>
              </View>
            ))}
          </PremiumCard>
          <SectionHeader title={t('speak.sentencesTitle')} />
          <PremiumCard>
            {lesson.speaking.map((s, i) => (
              <View key={i} style={[styles.line, i > 0 && styles.divider]}>
                <GermanText variant="body">{s.de}</GermanText>
                <AppText variant="small" tone="secondary">
                  {s[language]}
                </AppText>
              </View>
            ))}
          </PremiumCard>
          <SectionHeader title={t('speak.promptsTitle')} />
          <PremiumCard>
            {lesson.speakingPrompts.map((s, i) => (
              <View key={i} style={[styles.line, i > 0 && styles.divider]}>
                <GermanText variant="body">{s.de}</GermanText>
                <AppText variant="small" tone="secondary">
                  {s[language]}
                </AppText>
              </View>
            ))}
          </PremiumCard>
        </>
      ) : null}
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  line: { gap: 2, paddingVertical: spacing.xs },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
});
