import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Check from 'lucide-react-native/icons/check';
import Lock from 'lucide-react-native/icons/lock';
import Play from 'lucide-react-native/icons/play';
import { useTranslation } from 'react-i18next';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import Svg, { Image as Art } from 'react-native-svg';
import { AppText, GermanText, Icon } from '@/components/ui';
import { dayPlan, units } from '@/features/curriculum/framework';
import type { JourneyDay, JourneyWeek } from '@/features/curriculum/journey';
import { Artwork } from './Artwork';
import type { Lesson } from '@/schemas/lesson';
import { colors, shadows } from '@/theme';
import { DayNode } from './DayNode';

// Only illustration areas from the reference. Labels and statuses are live.
const sheet = require('../../../assets/illustrations/week-art.png');
function Picture({ region }: { region: string }) {
  return (
    <Svg width="100%" height="100%" viewBox={region} preserveAspectRatio="none" pointerEvents="none">
      <Art href={sheet} width={841} height={1870} />
    </Svg>
  );
}

type Props = {
  week: JourneyWeek;
  width: number;
  lessons: Record<string, Lesson>;
  sections: Record<string, string[]>;
  failures: Record<string, string>;
  onRetry: () => void;
  language: 'en' | 'ar';
  onDayPress: (day: JourneyDay) => void;
  onClose: () => void;
};

export function WeekJourneyScreen({ week, width, lessons, sections, failures, onRetry, language, onDayPress, onClose }: Props) {
  const { t } = useTranslation();
  const unit = units[week.week - 1]!;
  const theme = unit[language];
  const latin = language === 'en';
  const bold = latin && styles.bold;
  const regular = latin && styles.regular;
  const artWidth = Math.min(width * 0.34, 146);
  const rail = Math.min(70, width * 0.165);

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.castle}><Picture region="185 56 656 151" /></View>
      <Pressable accessibilityRole="button" onPress={onClose} style={styles.close}>
        <Icon icon={ArrowLeft} directional size="md" color={colors.primary} />
        <AppText variant="headline" style={[bold, styles.closeText]}>{t('actions.close')}</AppText>
      </Pressable>

      <View accessible accessibilityRole="header" style={[styles.header, { paddingStart: artWidth }]}
        accessibilityLabel={t('learn.weekA11y', { week: week.week, from: week.from, to: week.to, theme })}>
        <View style={[styles.book, { width: artWidth }]}><Picture region="0 179 294 307" /></View>
        <AppText variant="caption" style={[regular, styles.unit]}>{t('learn.unit', { week: week.week })}</AppText>
        <AppText variant="display" style={[bold, styles.week]}>{t('learn.week', { week: week.week })}</AppText>
        <GermanText editorial style={styles.theme}>{unit.de}</GermanText>
        <AppText variant="small">{theme}</AppText>
        <View style={styles.dates}>
          <Icon icon={CalendarDays} size="sm" color={colors.primary} />
          <AppText variant="small" style={[regular, styles.date]}>{t('learn.days', { from: week.from, to: week.to })}</AppText>
        </View>
      </View>

      <View style={styles.path}>
        <View style={[styles.line, { start: rail / 2 - 1 }]} />
        {week.days.map((day, index) => {
          const exam = day.kind === 'assessment';
          const done = day.state === 'completed';
          const status = day.inProgress ? t('learn.inProgress') : t(`learn.state.${day.state}`);
          const name = t('learn.dayN', { day: day.day });
          const lesson = day.lessonId ? lessons[day.lessonId] : undefined;
          const missing = day.lessonId && !lesson;
          const failed = day.lessonId && failures[day.lessonId];
          const planned = dayPlan[day.day - 1]!;
          const title = lesson?.title[language] ?? planned[language];
          const detail = missing ? (failed ? t('learn.unavailable') : t('learn.loading')) : title;
          const action = missing ? (failed ? t('learn.retry') : '') : done ? t('learn.review') :
            day.current ? t(day.inProgress ? 'learn.continue' : exam ? 'learn.startExam' : 'learn.start') :
            day.state === 'locked' ? t('learn.state.locked') : '';
          const completed = lesson ? lesson.schedule.filter(part => sections[lesson.id]?.includes(part.section)).length : 0;
          const percent = lesson ? Math.round(100 * completed / lesson.schedule.length) : 0;
          return (
            <Pressable key={day.day} accessibilityRole="button" disabled={!!missing && !failed} onPress={() => missing ? onRetry() : onDayPress(day)}
              accessibilityLabel={[name, detail, status, action].filter(Boolean).join(', ')}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <View style={{ width: rail, alignItems: 'center' }}><DayNode day={day} /></View>
              <View style={[styles.card, exam && styles.exam, day.current && styles.current]}>
                <View style={[styles.thumb, { width: Math.min(65, width * 0.16) }]}>
                  <Artwork week={week.week} lesson={lesson} category={planned.category} exam={exam} />
                </View>
                <View style={styles.labels}>
                  <AppText variant="headline" style={[bold, styles.day, exam && styles.examTitle]}>{name}</AppText>
                  <AppText variant="small" style={[regular, styles.description]}>{detail}</AppText>
                  {!day.lessonId && <AppText variant="caption" style={{ color: '#863D40' }}>{status}</AppText>}
                  {lesson && <AppText variant="caption">{t('learn.minutes', { count: lesson.durationMinutes })} · {action}</AppText>}
                  {missing && failed ? <AppText variant="label">{action}</AppText> : null}
                  {day.current && lesson && (
                    <View style={styles.progress}>
                      <View style={styles.track}><View style={{ width: `${percent}%`, height: 7, backgroundColor: colors.primary }} /></View>
                      <AppText variant="caption">{percent}%</AppText>
                    </View>
                  )}
                </View>
                {day.current && lesson ? (
                  <View style={styles.play}><Play size={14} fill="white" color="white" /></View>
                ) : <Icon icon={done ? Check : Lock} size="sm" color={colors.primary} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.footer}><Picture region="0 1584 841 177" /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, backgroundColor: '#F5F0E4' },
  bold: { fontFamily: 'BodoniModa_700Bold' },
  regular: { fontFamily: 'Manrope_400Regular' },

  castle: { position: 'absolute', top: 0, end: 0, width: '77%', height: 77, overflow: 'hidden' },
  close: { height: 72, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', gap: 5 },
  closeText: { fontSize: 20, lineHeight: 26, color: colors.primary },
  header: {
    marginHorizontal: 17, paddingVertical: 7, paddingEnd: 10, minHeight: 116, justifyContent: 'center',
    borderRadius: 9, borderWidth: 1, borderColor: '#E6C688', backgroundColor: '#FFF9E9', ...shadows.card,
  },
  book: { position: 'absolute', start: -16, top: 0, height: 126, overflow: 'hidden' },
  unit: { color: '#945B10', fontSize: 14, lineHeight: 18 },
  week: { color: '#244638', fontSize: 31, lineHeight: 39 },
  theme: { color: colors.primary, fontSize: 19, lineHeight: 23 },
  dates: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  date: { fontSize: 16, lineHeight: 20 },
  path: { paddingTop: 13, paddingEnd: 12, flexGrow: 1, justifyContent: 'space-evenly' },
  line: { position: 'absolute', top: 0, bottom: -30, width: 2, backgroundColor: '#345337' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  pressed: { opacity: 0.8 },
  card: {
    flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 4,
    paddingStart: 6, paddingEnd: 12, gap: 8, backgroundColor: '#FFFAEB',
    borderRadius: 20, borderWidth: 1, borderColor: '#F3E7CE', ...shadows.card,
  },
  current: { borderColor: '#B57D19', borderWidth: 1.5, minHeight: 73 },
  exam: { borderColor: '#AD7419' },
  thumb: { height: 49, borderRadius: 17, overflow: 'hidden' },
  labels: { flex: 1 },
  day: { color: colors.primary, fontSize: 18, lineHeight: 22 },
  examTitle: { fontSize: 16, lineHeight: 19 },
  description: { fontSize: 13, lineHeight: 19, color: '#323C32' },
  play: { width: 29, height: 29, borderRadius: 15, backgroundColor: '#386C31', alignItems: 'center', justifyContent: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 7, backgroundColor: '#EFE2BD', borderRadius: 5 },
  footer: { width: '100%', height: 72, overflow: 'hidden' },
});
