import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { type ReactNode, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, GermanText, Icon } from '@/components/ui';
import { ModuleArt } from './ModuleArt';
import { engineLabels, type Label, type Language } from './engineLabels';
import type { ModuleType } from '@/schemas/learning';

/** Module names in German: part of the learning identity, identical in every UI language. */
export const GERMAN_TITLES: Record<ModuleType, string> = {
  orientation: 'Orientierung', vocabulary: 'Wortschatz', grammar: 'Grammatik', pronunciation: 'Aussprache',
  listening: 'Hören', reading: 'Lesen', speaking: 'Sprechen', writing: 'Schreiben', exercises: 'Übungen',
  recall: 'Wiederholung', mastery: 'Lernkontrolle',
};

type FrameProps = {
  section: ModuleType; language: Language; back: string; onBack: () => void; children: ReactNode;
};

export function ModuleFrame({ section, language, back, onBack, children }: FrameProps) {
  const { width } = useWindowDimensions();
  const ui = engineLabels[language];
  const icon = Math.min(128, width * 0.33);
  return (
    <SafeAreaView edges={['left','right','top']} style={[s.page, { direction: language === 'ar' ? 'rtl' : 'ltr' }]}>
      <Image source={require('../../../assets/backgrounds/bg-parchment.webp')} style={StyleSheet.absoluteFill} accessible={false} />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <View style={s.landscape}><ModuleArt name="landscape" width={width} height={150} /></View>
          <Image source={require('../../../assets/decor/leaves-top.png')} style={s.leaves} contentFit="contain" accessible={false} />
          <Pressable style={s.back} accessibilityRole="button" accessibilityLabel={back} onPress={onBack} hitSlop={8}>
            <Icon icon={ArrowLeft} size="md" color="#244638" directional />
            <AppText variant="label" style={s.backText} numberOfLines={1}>{ui[section]}</AppText>
          </Pressable>
          <View style={s.titleRow}>
            <ModuleArt name={section} width={icon} height={icon * 0.78} />
            <View style={s.titles}>
              <AppText accessibilityRole="header" variant="display" style={s.title} adjustsFontSizeToFit numberOfLines={2}>{ui[section]}</AppText>
              <GermanText variant="headline" style={s.german}>{GERMAN_TITLES[section]}</GermanText>
            </View>
          </View>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Segments<T extends Label>({ language, options, children }: {
  language: Language; options: readonly T[]; children: (value: T) => ReactNode;
}) {
  const [current, select] = useState<T>(options[0]!);
  const ui = engineLabels[language];
  return <>
    <View style={s.tabs} accessibilityRole="tablist">
      {options.map(key => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: key === current }}
        onPress={() => select(key)} style={[s.tab, key === current && s.chosen]}>
        <AppText center variant="label" style={[s.tabText, key === current && s.white]}>{ui[key]}</AppText>
      </Pressable>)}
    </View>
    {children(current)}
  </>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F5F0E4' },
  content: { gap: 14, paddingHorizontal: 14, paddingBottom: 40, maxWidth: 740, alignSelf: 'center', width: '100%' },
  header: { marginHorizontal: -14, paddingHorizontal: 14, minHeight: 230 },
  landscape: { position: 'absolute', top: 0, start: 0, end: 0, alignItems: 'center', opacity: 0.95 },
  leaves: { position: 'absolute', top: 40, start: -6, end: -6, height: 90 },
  back: { minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  backText: { color: '#244638', fontSize: 16 },
  titleRow: { marginTop: 54, flexDirection: 'row', gap: 12, alignItems: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontSize: 30, lineHeight: 38, color: '#1F2B25' },
  german: { color: '#244638', fontSize: 20, lineHeight: 26 },
  tabs: { flexDirection: 'row', borderRadius: 26, borderWidth: 1, borderColor: '#DCC69C', backgroundColor: '#FFF9EE', padding: 3,
    shadowColor: '#7A5A2A', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  tab: { flex: 1, minHeight: 46, paddingVertical: 7, paddingHorizontal: 3, justifyContent: 'center', borderRadius: 22 },
  tabText: { fontSize: 14, lineHeight: 20, color: '#244638' },
  chosen: { backgroundColor: '#244638' },
  white: { color: '#FFF9EE' },
});
