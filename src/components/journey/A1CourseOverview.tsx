import { useCurriculumStore } from '@/stores/curriculumStore';
import { useRepositories } from '@/hooks/useRepositories';
import Lock from 'lucide-react-native/icons/lock';
import Check from 'lucide-react-native/icons/check';
import Map from 'lucide-react-native/icons/map';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, GermanText, Icon } from '@/components/ui';
import { units, A1_TOTAL_DAYS } from '@/features/curriculum/framework';
import type { JourneyWeek } from '@/features/curriculum/journey';
import { shadows } from '@/theme';
import { Artwork } from './Artwork';

const green = '#244638';
const gold = '#967341';
type Props = {
  weeks: JourneyWeek[];
  language: 'en' | 'ar';
  onWeek: (week: number) => void;
  onMap: () => void;
};

function Progress({ count, total }: { count: number; total: number }) {
  const value = Math.round(100 * count / total);
  return (
    <View style={s.progress} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: count }}>
      <View style={s.track}><View style={[s.fill, { width: `${value}%` }]} /></View>
      <AppText variant="caption">{value}%</AppText>
    </View>
  );
}

function WeekCard({ week, language, onWeek }: Pick<Props, 'language' | 'onWeek'> & { week: JourneyWeek }) {
  const { t } = useTranslation();
  const unit = units[week.week - 1]!;
  const count = week.days.filter(d => d.state === 'completed').length;
  const published = week.days.filter(d => d.state !== 'unpublished').length;
  const current = week.days.some(d => d.current);
  const complete = count === week.days.length;
  const status = !published ? t('learn.soon') : published < week.days.length ? t('learn.partial') : t('learn.published');
  return (
    <Pressable accessibilityRole="button" onPress={() => onWeek(week.week)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}>
      <View style={s.seal}><AppText variant="headline" style={s.number}>{week.week}</AppText></View>
      <View style={[s.card, current && s.active]}>
        <View style={s.art}><Artwork week={week.week} /></View>
        <View style={s.details}>
          <AppText variant="caption" style={s.kicker}>{t('learn.week', { week: week.week })} · {unit[language]}</AppText>
          <GermanText editorial style={s.heading}>{unit.de}</GermanText>
          <AppText variant="caption">{unit.description[language]}</AppText>
          <View style={s.meta}>
            <AppText variant="caption">{t('learn.days', { from: week.from, to: week.to })}</AppText>
            <Progress count={count} total={week.days.length} />
          </View>
          <View style={s.meta}>
            <AppText variant="caption" style={s.status}>{status}</AppText>
            <Icon icon={complete ? Check : current ? ChevronRight : Lock} directional={current} size="sm" color={green} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export function A1CourseOverview({ weeks, language, onWeek, onMap }: Props) {
  const { t } = useTranslation();
  const { content } = useRepositories();
  const { refresh, refreshing, offline } = useCurriculumStore();
  const count = weeks.flatMap(w => w.days).filter(d => d.state === 'completed').length;
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh(content)} />} style={s.page} showsVerticalScrollIndicator={false}>
      <View style={s.hero}>
        <View style={s.castle}><Artwork scene="castle" /></View>
        <View style={s.heroText}>
        <GermanText editorial style={s.brand}>STIMME</GermanText>
        <AppText variant="small">{t('learn.course')}</AppText>
        <AppText variant="caption" style={s.ribbon}>{t('browse.availableDays', { count: weeks.flatMap(w => w.days).filter(d => d.lessonId).length })}</AppText>
        </View>
      </View>
      {offline && <AppText center>{t('browse.offline')}</AppText>}
      <Pressable accessibilityRole="button" onPress={onMap} style={s.map}>
        <Icon icon={Map} size="sm" color={green} />
        <AppText variant="label">{t('learn.map')}</AppText>
        <Progress count={count} total={A1_TOTAL_DAYS} />
      </Pressable>
      <View>
        <View style={s.line} />
        {!weeks.length && <AppText center>{t('browse.empty')}</AppText>}
        {weeks.map(week => <WeekCard key={week.week} week={week} language={language} onWeek={onWeek} />)}
      </View>
      <View style={s.milestone}>
        <View style={s.cap}><Artwork scene="milestone" /></View>
        <View style={s.details}>
          <AppText variant="headline" style={s.heading}>{t(count === A1_TOTAL_DAYS ? 'learn.complete' : 'learn.milestone')}</AppText>
          <AppText variant="small">{t('learn.completedCount', { count })}</AppText>
        </View>
        <View style={s.river}><Artwork scene="river" /></View>
      </View>
      <View style={s.forest}><Artwork scene="forest" /></View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: '#F5F0E4' },
  hero: { minHeight: 116, justifyContent: 'center', backgroundColor: '#FFF5DF' },
  heroText: { paddingStart: 16, paddingEnd: '39%', paddingVertical: 10, gap: 4 },
  castle: { position: 'absolute', end: 0, width: '40%', top: 0, bottom: 0, overflow: 'hidden' },
  brand: { color: green, fontSize: 28, lineHeight: 36, letterSpacing: 1 },
  ribbon: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, backgroundColor: '#863D40', color: '#FFF8E7', borderRadius: 18 },
  map: { minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { position: 'absolute', start: 24, top: 0, bottom: 0, width: 2, backgroundColor: green },
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 4, paddingStart: 7, paddingEnd: 10, gap: 7 },
  pressed: { opacity: 0.8 },
  seal: { width: 36, height: 36, borderRadius: 18, backgroundColor: green, borderColor: gold, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  number: { color: '#FFF9EB', fontSize: 18, lineHeight: 24 },
  card: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 9, gap: 9, borderRadius: 22, backgroundColor: '#FFF9EB', borderWidth: 1, borderColor: '#E1CBA6', ...shadows.card },
  active: { borderColor: gold, borderWidth: 2 },
  art: { width: '25%', aspectRatio: 1.22, overflow: 'hidden', borderRadius: 12 },
  details: { flex: 1, gap: 2 },
  kicker: { color: '#774E1F' },
  heading: { color: green, fontSize: 19, lineHeight: 25 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  status: { color: '#703336', flexShrink: 1 },
  progress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  track: { flex: 1, height: 6, borderRadius: 4, backgroundColor: '#EADDBF', overflow: 'hidden' },
  fill: { height: 6, backgroundColor: green },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, margin: 12, backgroundColor: '#FFF6E2', borderRadius: 18, borderWidth: 1, borderColor: gold },
  cap: { width: 48, height: 40, overflow: 'hidden' },
  river: { width: '23%', height: 44, overflow: 'hidden' },
  forest: { height: 65, overflow: 'hidden' },
});
