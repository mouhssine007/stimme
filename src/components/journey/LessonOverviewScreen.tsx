import {AdaptiveBanner} from '@/components/ads/AdBannerSlot';
import {action,completion} from '@/components/ads/manager';
import { useFocusEffect } from 'expo-router';
import { VoiceManager } from '@/features/fritz/VoiceManager';
import { ModuleBody } from './ModuleBody';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Clock from 'lucide-react-native/icons/clock';
import Check from 'lucide-react-native/icons/check';
import Bookmark from 'lucide-react-native/icons/bookmark';
import Target from 'lucide-react-native/icons/target';
import { Image } from 'expo-image';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Icon, PrimaryButton, ProgressBar, SecondaryButton } from '@/components/ui';
import { AnimatedFritz } from '@/components/companion';
import { completeModule, completedModules, lessonMinutes, moduleAvailable, modules, progress } from '@/features/curriculum/engine';
import { nextPart } from '@/features/curriculum/practice';
import { readAnswers, saveSection } from '@/repositories/practiceRepository';
import { FritzController } from '@/features/fritz/FritzController';
import { A1_TOTAL_DAYS } from '@/features/curriculum/framework';
import { CompletionCard } from './Completion';
import { readRecord, writeRecord } from '@/repositories/learningRecords';
import type { Lesson } from '@/schemas/lesson';
import type { ModuleType } from '@/schemas/learning';
import { LessonReader } from './LessonReader';
import { ModuleArt } from './ModuleArt';
import { engineLabels, type Language } from './engineLabels';
import { ModuleFrame } from './ModuleFrame';

const green = '#244638';
const wine = '#863D40';
const gold = '#967341';
type Props = {
  initialSection?: string | null;
  lesson: Lesson; language: Language; version: string; sections: string[];
  started: boolean; review: boolean; exam: boolean; onSaved: () => void; onClose: () => void;
};

export function LessonOverviewScreen(props: Props) {
  const { lesson, language, review, sections, onClose, version, onSaved } = props;
  const { t } = useTranslation();
  const ui = engineLabels[language];
  const db = useSQLiteContext();
  const [section, open] = useState<ModuleType | null>(() =>
    props.initialSection && !review
      ? modules(lesson).find(m => m.section === props.initialSection && moduleAvailable(lesson, m.section))?.section ?? null
      : null);
  const [marked, mark] = useState(false);
  const [error, fail] = useState(false);

  const key = 'bookmark:' + lesson.id;
  const { width } = useWindowDimensions();
  const mascot = Math.min(148, width * 0.37);
  const label = t('learn.week', { week: lesson.week });
  const [stored, setStored] = useState(sections);
  const done = completedModules(lesson, stored);
  const fraction = review ? 1 : progress(lesson, stored);
  const [finished, setFinished] = useState<'section' | 'lesson' | 'milestone' | null>(null);
  const [saving, setSaving] = useState(false);
  const completed=useRef(false);
  const [startedAt] = useState(Date.now);
  const order = modules(lesson).filter(m => moduleAvailable(lesson, m.section));
  const following = order.find(m => !done.includes(m.section))?.section;
  async function completeSection(quiet = false) {
    const audioEpoch = VoiceManager.generation;
    if (!section || saving || (quiet && done.includes(section))) return;
    setSaving(true);
    try {
      const ids = completeModule(lesson, stored, section);
      const next = lesson.learning ? order.findIndex(m => !ids.includes(m.section)) : nextPart(lesson, ids);
      await saveSection(db, lesson, version, ids, next, await readAnswers(db, lesson, version), startedAt, lesson.learning ? order[next]?.section ?? null : undefined);
      setStored(ids);
      onSaved();
      fail(false);
      const all = order.every(m => ids.includes(m.section));
      if(!props.exam&&!review){action();completed.current=all;}
      if (quiet) return;
      setFinished(all ? (lesson.day === A1_TOTAL_DAYS ? 'milestone' : 'lesson') : 'section');
      if (audioEpoch === VoiceManager.generation) FritzController.emit(all ? (props.exam ? 'assessmentComplete' : 'lessonComplete') : 'answerCorrect');
    } catch { fail(true); }
    finally { setSaving(false); }
  }
  const close = useCallback(() => {
    VoiceManager.stop();
    if(completed.current){completed.current=false;completion("lesson")}
    open(null);
    setFinished(null);
  }, []);
  useFocusEffect(useCallback(() => {
    if (!section) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
  }, [section,close]));
  const orientation = lesson.schedule.find(p => p.section === 'orientation');
  const [readerKey, closeReader] = useState(0);
  useEffect(() => {
    let active = true;
    void readRecord(db, key, false).then(value => { if (active) mark(value); }).catch(() => fail(true));
    return () => { active = false; };
  }, [key, db]);
  async function bookmark() {
    try {
      await writeRecord(db, key, !marked);
      mark(!marked);
      fail(false);
    } catch { fail(true); }
  }
  // Modules open in place (not as a modal) so the six-tab bar stays visible, as in the reference.
  if (section) return <>
      <ModuleFrame adsAllowed={!props.exam&&!error&&!finished} key={section} section={section} language={language} back={ui.backToLesson} onBack={close}>
        {finished ? <CompletionCard kind={finished} language={language} subtitle={ui[section]} lines={[
          { label: ui.modulesDone, value: `${order.filter(m => done.includes(m.section)).length} / ${order.length}` },
        ]}>
          {finished === 'section' && following && <PrimaryButton label={ui.nextSection}
            onPress={() => { setFinished(null); open(following); }} />}
          <SecondaryButton label={ui.backToLesson} onPress={close} />
        </CompletionCard> : moduleAvailable(lesson, section) ? <>
          <ModuleBody lesson={lesson} language={language} section={section}
            onResult={review ? undefined : (passed) => { if (passed) void completeSection(true); }} />
          {error && <AppText>{t('learn.saveError')}</AppText>}
          {section === 'orientation' && !orientation && !!order.length &&
            <PrimaryButton label={ui.nextSection} onPress={() => open(following ?? order[0]!.section)} />}
          {!review && order.some(m => m.section === section) && !done.includes(section) && section !== 'mastery' &&
            <PrimaryButton label={ui.completeSection} loading={saving} onPress={() => void completeSection()} />}
          {!review && done.includes(section) && <AppText center variant="label" style={s.doneText}>✓ {ui.completed}</AppText>}
        </> : <AppText>{ui.emptyModule}</AppText>}
      </ModuleFrame>
  </>;
  return <SafeAreaView edges={['top','left','right']} style={s.page}>
    <Image source={require('../../../assets/backgrounds/bg-parchment.webp')} style={StyleSheet.absoluteFill} accessible={false} />
    <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
      <View style={s.sky}><ModuleArt name="landscape" width={width} height={Math.min(145,width * 0.35)} /></View>
      <View style={s.nav}>
        <Pressable style={s.back} onPress={onClose} accessibilityRole="button">
          <Icon icon={ArrowLeft} directional color={green} size="md" />
          <AppText variant="headline" style={s.navText}>{label}</AppText>
        </Pressable>
        <Pressable style={s.book} accessibilityRole="button" accessibilityLabel={ui.book}
          accessibilityState={{ selected: marked }} onPress={() => void bookmark()}>
          <Bookmark color={green} fill={marked ? green : 'transparent'} size={22} />
        </Pressable>
      </View>
      {error && <AppText>{t('learn.saveError')}</AppText>}
      <View style={s.hero}>
        <AnimatedFritz size={mascot} restPose="studying" style={{ marginStart: -20, marginEnd: -9 }} reactive={false} />
        <View style={s.flex}>
          <AppText variant="caption" style={s.ribbon}>{lesson.level} · {label} · {t('learn.dayN', { day: lesson.day })}</AppText>
          <AppText variant="display" accessibilityRole="header" style={s.headline}>{lesson.title[language]}</AppText>
          <View style={s.duration}>
            <Icon icon={Clock} size="sm" color={gold} />
            <AppText variant="caption">{lesson.level} · {t('learn.minutes', { count: lessonMinutes(lesson) })}</AppText>
          </View>
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={() => open('orientation')} style={s.objectives}>
        <View style={s.inline}><Icon icon={Target} size="md" color={gold} />
          <AppText variant="headline" style={s.sectionName}>{ui.objectives}</AppText>
          <View style={{ flex: 1 }} />
          {orientation && (
            <AppText variant="caption">{t('learn.minutes', { count: orientation.minutes })}</AppText>
          )}
          <Icon icon={ChevronRight} directional size="sm" color={wine} />
        </View>
        <View style={s.inline}>
          <View style={s.flex}>{lesson.objectives[language].split(/[;؛]/).map((line,i) =>
            <View key={i} style={s.goal}><Check size={14} color={gold} />
              <AppText variant="small" style={s.goalText}>{line.trim()}</AppText>
            </View>)}</View>
          {width >= 350 && <ModuleArt name="orientation" width={87} height={72} />}
        </View>
      </Pressable>
      {modules(lesson).filter(item => item.section !== 'orientation' && moduleAvailable(lesson, item.section)).map(item => {
        const ready = true;
        const complete = review || done.includes(item.section);
        return (
        <Pressable key={item.section} accessibilityRole="button" disabled={!ready}
          accessibilityState={{ disabled: !ready, checked: complete }}
          accessibilityHint={!ready ? ui.comingSoon : complete ? ui.completed : undefined}
          onPress={() => open(item.section)}
          style={({ pressed }) => [s.row, pressed && s.pressed, !ready && s.soon]}>
          <ModuleArt name={item.section} width={Math.min(76, width * 0.18)} height={44} />
          <View style={s.flex}>
            <AppText variant="headline" style={s.sectionName}>{ui[item.section]}</AppText>
            {!ready && <AppText variant="caption" style={s.soonText}>{ui.comingSoon}</AppText>}
            {ready && complete && <AppText variant="caption" style={s.doneText}>{ui.completed}</AppText>}
          </View>
          {!!item.minutes && <AppText variant="caption">{t('learn.minutes', { count: item.minutes })}</AppText>}
          {ready && <View style={[s.arrow, complete && s.checked]}>
            <Icon icon={complete ? Check : ChevronRight} directional={!complete} size="sm" color="#FFF9EB" />
          </View>}
        </Pressable>
      );})}
      <View style={s.bottom}>
        <View style={s.flex}>
          <AppText variant="label">{ui.progress} · {Math.round(fraction * 100)}%</AppText>
          <ProgressBar value={fraction} accessibilityLabel={ui.progress} />
        </View>
        <View style={s.flex}>
          {lesson.learning ? <PrimaryButton disabled={!order.length}
            label={ui[review ? 'review' : props.exam ? 'startExam' : props.started || fraction ? 'continue' : 'start']}
            onPress={() => {
              const first = review ? order[0]?.section : following ?? order[0]?.section;
              if (first) open(first);
            }} /> : <LessonReader key={readerKey} {...props} onClose={() => closeReader(k => k + 1)} />}
        </View>
      </View>
    {!props.exam&&!error&&<AdaptiveBanner placement="lesson"/>}
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F5F0E4' },
  body: { paddingHorizontal: 11, gap: 8, paddingBottom: 20 },
  module: { padding: 16, gap: 14, paddingBottom: 48 },
  sky: { position: 'absolute', top: 0, start: 0 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: '#FFF8E8EF', paddingHorizontal: 10, minHeight: 44, borderRadius: 22 },
  navText: { color: green, fontSize: 18, lineHeight: 24 },
  book: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF8E8EF', alignItems: 'center', justifyContent: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', marginTop: 35, backgroundColor: '#FFF5DFED', borderRadius: 20, paddingVertical: 8, paddingEnd: 8 },
  ribbon: { backgroundColor: wine, color: '#FFFAEF', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  headline: { color: green, fontSize: 25, lineHeight: 31 },
  flex: { flex: 1, gap: 3 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  duration: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 3 },
  objectives: { padding: 12, gap: 7, backgroundColor: '#FFF8E6', borderWidth: 1, borderColor: '#C49D60', borderRadius: 16 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  goalText: { flex: 1, fontSize: 13, lineHeight: 19 },
  row: { minHeight: 61, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#D0AE76',
    borderRadius: 25, paddingVertical: 6, paddingStart: 8, paddingEnd: 10, backgroundColor: '#FFF9EB' },
  pressed: { opacity: 0.72 },
  sectionName: { flexShrink: 1, fontSize: 18, lineHeight: 24, color: green },
  arrow: { backgroundColor: wine, width: 27, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: green },
  soon: { opacity: 0.62, borderStyle: 'dashed' },
  soonText: { color: wine },
  doneText: { color: green },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 20, backgroundColor: '#FFF8E6', borderColor: gold, borderWidth: 1 },
});
