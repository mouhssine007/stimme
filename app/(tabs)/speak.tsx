import { PracticeCard, PracticeHeader } from '@/components/ui/Practice';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, GermanText, PremiumScreen } from '@/components/ui';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, spacing } from '@/theme';

/** Speaking content from available lessons. Recording and comparison arrive in Phase 4. */
export default function Speak() {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const lesson = Object.values(useCurriculumStore((s) => s.lessons))[0];

  return (
    <PremiumScreen>
      <PracticeHeader title={t('speak.title')} subtitle={t('speak.subtitle')} speak />
      {lesson ? (
        <>
          <PracticeCard title={t('speak.dialogueTitle')} caption={lesson.title[language]} scene="meeting">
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
          </PracticeCard>
          <PracticeCard title={t('speak.sentencesTitle')} caption={lesson.title[language]} scene="market">
            {lesson.speaking.map((s, i) => (
              <View key={i} style={[styles.line, i > 0 && styles.divider]}>
                <GermanText variant="body">{s.de}</GermanText>
                <AppText variant="small" tone="secondary">
                  {s[language]}
                </AppText>
              </View>
            ))}
          </PracticeCard>
          <PracticeCard title={t('speak.promptsTitle')} caption={lesson.title[language]} scene="cafe">
            {lesson.speakingPrompts.map((s, i) => (
              <View key={i} style={[styles.line, i > 0 && styles.divider]}>
                <GermanText variant="body">{s.de}</GermanText>
                <AppText variant="small" tone="secondary">
                  {s[language]}
                </AppText>
              </View>
            ))}
          </PracticeCard>
          <AppText tone="secondary">{lesson.speakingInstructions[language]}</AppText>
        </>
      ) : null}
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  line: { gap: 2, paddingVertical: spacing.xs },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
});
