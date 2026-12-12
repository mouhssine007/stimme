import Check from 'lucide-react-native/icons/check';
import Lock from 'lucide-react-native/icons/lock';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, EditorialHeader, GermanText, Icon, PremiumCard, PremiumScreen, ProgressBar } from '@/components/ui';
import { A1_TOTAL_DAYS, A1_WEEK_THEMES, DAYS_PER_WEEK } from '@/features/curriculum/framework';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, spacing } from '@/theme';

/**
 * A1 Heidelberg journey overview. Week structure comes from the approved
 * framework; availability comes only from the curriculum manifest.
 * (The illustrated map and lesson player are Phase 3.)
 */
export default function Learn() {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const { manifest, lessons } = useCurriculumStore();
  const stats = useLearnerStats();
  const availableByDay = new Map((manifest?.lessons ?? []).map((l) => [l.day, l]));

  return (
    <PremiumScreen header={<EditorialHeader title={t('learn.title')} subtitle={t('learn.subtitle')} />}>
      <ProgressBar value={(stats?.completedLessons ?? 0) / A1_TOTAL_DAYS} accessibilityLabel={t('home.progressTitle')} />
      <AppText variant="small" tone="secondary">
        {t('home.availableCaption', { available: availableByDay.size, total: A1_TOTAL_DAYS })}
      </AppText>

      {A1_WEEK_THEMES.map((theme, i) => {
        const week = i + 1;
        const from = i * DAYS_PER_WEEK + 1;
        const to = from + DAYS_PER_WEEK - 1;
        const days = Array.from({ length: DAYS_PER_WEEK }, (_, d) => from + d);
        const weekAvailable = days.some((d) => availableByDay.has(d));
        return (
          <PremiumCard key={theme} tone={weekAvailable ? 'surface' : undefined}>
            <View style={styles.weekHead}>
              <View style={styles.flex}>
                <AppText variant="caption" tone="secondary">
                  {t('learn.week', { week })} · {t('learn.days', { from, to })}
                </AppText>
                <AppText variant="title">{t(`learn.themes.${theme}`)}</AppText>
              </View>
              <Icon icon={weekAvailable ? Check : Lock} color={weekAvailable ? colors.primary : colors.textSecondary} />
            </View>
            {days.map((day) => {
              const entry = availableByDay.get(day);
              const lesson = entry ? lessons[entry.id] : undefined;
              if (!lesson) return null;
              return (
                <View key={day} style={styles.day}>
                  <GermanText variant="body">{lesson.title.de}</GermanText>
                  <AppText variant="small" tone="secondary">
                    {lesson.title[language]} · {t('home.dayLabel', { day, minutes: lesson.durationMinutes })}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {t('learn.daySections')}: {lesson.schedule.map((s) => t(`learn.section.${s.section}`)).join(' · ')}
                  </AppText>
                </View>
              );
            })}
            <AppText variant="caption" tone={weekAvailable ? 'accent' : 'secondary'}>
              {weekAvailable ? t('learn.available') : t('learn.notAvailable')} · {t('learn.assessmentDay', { day: to })}
            </AppText>
          </PremiumCard>
        );
      })}
    </PremiumScreen>
  );
}

const styles = StyleSheet.create({
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  day: { gap: 2, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
