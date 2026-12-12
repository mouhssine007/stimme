import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, EditorialHeader, GermanText, Icon, PremiumCard, PremiumScreen } from '@/components/ui';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, spacing, touchTarget } from '@/theme';

/**
 * Listening items from available lessons. Day 1 has TTS scripts only, so no
 * play button or duration is shown (spec §21). Transcripts start hidden.
 */
export default function Listen() {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const lesson = Object.values(useCurriculumStore((s) => s.lessons))[0];
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <PremiumScreen header={<EditorialHeader title={t('listen.title')} subtitle={t('listen.subtitle')} />}>
      {lesson ? <AppText tone="secondary">{lesson.listeningInstructions[language]}</AppText> : null}
      {lesson?.listening.map((item, i) => {
        const shown = !!open[item.id];
        return (
          <PremiumCard key={item.id}>
            <AppText variant="label">{t('listen.itemTitle', { n: i + 1 })}</AppText>
            <AppText variant="caption" tone="secondary">
              {t('states.scriptOnly')}
            </AppText>
            <AppText variant="label">{t('listen.questions')}</AppText>
            {item.questions.map((q, qi) => (
              <AppText key={qi} variant="small">
                {qi + 1}. {q.question[language]}
              </AppText>
            ))}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: shown }}
              onPress={() => setOpen((o) => ({ ...o, [item.id]: !shown }))}
              style={styles.toggle}
            >
              <Icon icon={shown ? EyeOff : Eye} size="md" color={colors.primary} />
              <AppText variant="label" tone="accent">
                {shown ? t('listen.hideTranscript') : t('listen.showTranscript')}
              </AppText>
            </Pressable>
            {shown ? (
              <View style={styles.transcript}>
                <GermanText variant="body">{item.transcript.de}</GermanText>
                <AppText variant="small" tone="secondary">
                  {item.transcript[language]}
                </AppText>
              </View>
            ) : null}
          </PremiumCard>
        );
      })}
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: touchTarget.min },
  transcript: { gap: spacing.xs, backgroundColor: colors.sage, borderRadius: 8, padding: spacing.md },
});
