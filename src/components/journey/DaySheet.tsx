import { dayPlan } from '@/features/curriculum/framework';
import { LessonReader } from './LessonReader';
import X from 'lucide-react-native/icons/x';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, GermanText, Icon } from '@/components/ui';
import type { JourneyDay } from '@/features/curriculum/journey';
import type { Lesson } from '@/schemas/lesson';
import { colors, radii, spacing } from '@/theme';

type Props = {
  day: JourneyDay | null;
  lesson?: Lesson;
  language: 'en' | 'ar';
  onClose: () => void;
  sections: string[];
  version?: string;
  onSaved: () => void;
};

/** Checkpoint details: real lesson data for published days, honest status otherwise. */
export function DaySheet({ day, lesson, language, onClose, sections, version, onSaved }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  if (!day) return null;

  const hint =
    day.state === 'completed'
      ? t('learn.completedHint')
      : day.state === 'available'
        ? t('learn.readyHint')
        : day.state === 'locked'
          ? t('learn.lockedHint', { day: day.day - 1 })
          : t('learn.unpublishedHint');

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('learn.close')} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.grabber} />
        <View style={styles.headRow}>
          <View style={styles.flex}>
            <AppText variant="caption" tone="secondary">
              {t('learn.week', { week: day.week })} · {t(`learn.state.${day.state}`)}
            </AppText>
            <AppText variant="headline">
              {day.kind === 'assessment'
                ? `${t('learn.dayN', { day: day.day })} · ${t('learn.assessmentShort')}`
                : t('learn.dayN', { day: day.day })}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('learn.close')}
            onPress={onClose}
            hitSlop={8}
            style={styles.close}
          >
            <Icon icon={X} size="md" color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
          {!lesson && <AppText variant="title">{dayPlan[day.day - 1]![language]}</AppText>}
          {lesson ? (
            <>
              <GermanText variant="title">{lesson.title.de}</GermanText>
              <AppText variant="small" tone="secondary">
                {lesson.title[language]} · {t('learn.minutes', { count: lesson.durationMinutes })}
              </AppText>
              <AppText variant="label" style={styles.sectionLabel}>
                {t('learn.inThisLesson')}
              </AppText>
              <AppText variant="body">{lesson.objectives[language]}</AppText>
              <View style={styles.chips}>
                {lesson.schedule.map((s) => (
                  <View key={s.section} style={styles.chip}>
                    <AppText variant="caption">
                      {t(`learn.section.${s.section}`)} · {t('learn.minutes', { count: s.minutes })}
                    </AppText>
                  </View>
                ))}
              </View>
            </>
          ) : null}
          {lesson && version && (day.current || day.state === 'completed') ? (
            <LessonReader lesson={lesson} version={version} language={language} sections={sections}
              started={day.inProgress} review={day.state === 'completed'} exam={day.kind === 'assessment'}
              onSaved={onSaved} onClose={onClose} />
          ) : (
            <View style={styles.hint}><AppText variant="small">{hint}</AppText></View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    maxHeight: '78%',
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderColor: colors.accentGold,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  flex: { flex: 1 },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  body: { marginTop: spacing.md },
  bodyContent: { gap: spacing.sm, paddingBottom: spacing.sm },
  sectionLabel: { marginTop: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  hint: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hintReady: { backgroundColor: colors.sage, borderColor: colors.sage },
});
