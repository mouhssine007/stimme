import {AdaptiveBanner} from '@/components/ads/AdBannerSlot';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DaySheet } from '@/components/journey/DaySheet';
import { WeekJourneyScreen } from '@/components/journey/MapSegment';
import { buildJourney, previewWeekOne, visibleWeeks } from '@/features/curriculum/journey';
import { env, isCurriculumPreview } from '@/config/env';
import { units } from '@/features/curriculum/framework';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { useRepositories } from '@/hooks/useRepositories';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLanguageStore } from '@/stores/languageStore';

export default function JourneyRoute() {
  const params = useLocalSearchParams<{ week: string; day?: string }>();
  const number = Number(params.week);
  const { width } = useWindowDimensions();
  const { content } = useRepositories();
  const { manifest, lessons, loadWeek, failures } = useCurriculumStore();
  const language = useLanguageStore(s => s.language);
  const [revision, refresh] = useState(0);
  const stats = useLearnerStats(revision);
  useEffect(() => {
    if (units[number - 1]) void loadWeek(number, content);
  }, [number, content, manifest, loadWeek]);
  if (!units[number - 1]) return <Redirect href="/(tabs)/learn" />;
  if (!stats) return <ActivityIndicator style={{ flex: 1 }} />;
  const week = visibleWeeks(buildJourney(manifest?.lessons ?? [], new Set(stats.completedLessonIds),
    new Set(stats.inProgressLessonIds), isCurriculumPreview ? 'published' : previewWeekOne(manifest?.manifestVersion, env.contentManifestUrl))).find(w => w.week === number);
  // A week that is not published yet has no screen: go back to the map instead of showing a placeholder.
  if (!week) return <Redirect href="/(tabs)/learn" />;
  const selected = week.days.find(d => d.day === Number(params.day));
  const lesson = selected?.lessonId ? lessons[selected.lessonId] : undefined;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F5F0E4' }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <WeekJourneyScreen week={week} width={width} lessons={lessons} language={language}
          sections={stats.sections ?? {}} failures={failures} onRetry={() => void loadWeek(number, content)}
          onClose={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/learn')}
          onDayPress={day => day.state === 'available' || day.state === 'completed'
            ? router.dismissTo({ pathname: '/(tabs)/learn', params: { lesson: String(day.day), fromWeek: '' } })
            : router.setParams({ day: String(day.day) })} />
      </ScrollView>
      <AdaptiveBanner placement="week"/>
      <DaySheet day={selected && (!selected.lessonId || lesson) ? selected : null} lesson={lesson}
        version={manifest?.lessons.find(e => e.id === selected?.lessonId)?.contentVersion}
        sections={lesson ? stats.sections?.[lesson.id] ?? [] : []} onSaved={() => refresh(n => n + 1)}
        language={language} onClose={() => router.setParams({ day: '' })} />
    </SafeAreaView>
  );
}
