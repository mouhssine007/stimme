import {AdaptiveBanner} from '@/components/ads/AdBannerSlot';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { createContext, type ComponentRef, type ReactNode, useContext, useLayoutEffect, useRef, useState } from 'react';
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

type TabBar = { labels: string; selected: Label; choose: (key: Label) => void };
const PinnedTabs = createContext<((bar: TabBar | null) => void) | null>(null);

function TabStrip({ bar, language }: { bar: TabBar; language: Language }) {
  const ui = engineLabels[language];
  return <View style={s.tabs} accessibilityRole="tablist">
    {(bar.labels.split('|') as Label[]).map(key => <Pressable key={key} accessibilityRole="tab"
      accessibilityState={{ selected: key === bar.selected }} onPress={() => bar.choose(key)}
      style={[s.tab, key === bar.selected && s.chosen]}>
      <AppText center variant="label" style={[s.tabText, key === bar.selected && s.white]}>{ui[key]}</AppText>
    </Pressable>)}
  </View>;
}

type FrameProps = {
  adsAllowed?:boolean; section: ModuleType; language: Language; back: string; onBack: () => void; children: ReactNode;
};

export function ModuleFrame({ adsAllowed,section, language, back, onBack, children }: FrameProps) {
  const { width } = useWindowDimensions();
  const ui = engineLabels[language];
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [bar, pin] = useState<TabBar | null>(null);
  const icon = Math.min(115, width * 0.31);
  return (
    <SafeAreaView edges={['left','right','top']} style={[s.page, { direction: language === 'ar' ? 'rtl' : 'ltr' }]}>
      <Image source={require('../../../assets/backgrounds/bg-parchment.webp')} style={[StyleSheet.absoluteFill,{opacity:0.55}]} accessible={false} />
      <ScrollView ref={scroll} stickyHeaderIndices={bar ? [1] : []} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <View style={s.landscape}><ModuleArt name="landscape" width={width} height={108} /></View>

          <Pressable style={s.back} accessibilityRole="button" accessibilityLabel={back} onPress={onBack} hitSlop={8}>
            <Icon icon={ArrowLeft} size="md" color="#244638" directional />
            <AppText variant="headline" style={[s.backText,{flexShrink:1}]} numberOfLines={2}>{ui[section]}</AppText>
          </Pressable>
          <View style={s.titleRow}>
            <ModuleArt name={section} width={icon} height={icon * 0.78} />
            <View style={s.titles}>
              <AppText accessibilityRole="header" variant="display" style={s.title} adjustsFontSizeToFit numberOfLines={2}>{ui[section]}</AppText>
              <GermanText variant="headline" style={[s.german, {textAlign: language === 'ar' ? 'right' : 'left'}]}>{GERMAN_TITLES[section]}</GermanText>
            </View>
          </View>
        </View>
        {bar && <View style={s.pin}>
          <TabStrip language={language} bar={{ ...bar, choose: key => {
            scroll.current?.scrollTo({ y: 0, animated: false });
            bar.choose(key);
          } }} />
        </View>}
        <PinnedTabs.Provider value={section === 'mastery' ? null : pin}>
          {children}
        </PinnedTabs.Provider>
        {adsAllowed && bar && (
          (section==='vocabulary' && bar.selected==='learn') ||
          (section==='grammar' && ['explanation','examples'].includes(bar.selected)) ||
          (section==='pronunciation' && ['alphabet','sounds','words'].includes(bar.selected)) ||
          (section==='reading' && bar.selected==='text') ||
          (section==='listening' && bar.selected==='audio') ||
          (section==='speaking' && bar.selected==='model')
        ) && <AdaptiveBanner placement={section}/>}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Segments<T extends Label>({ language, options, children }: {
  language: Language; options: readonly T[]; children: (value: T) => ReactNode;
}) {
  const [current, select] = useState<Label>(options[0]!);
  const pin = useContext(PinnedTabs);
  const labels = options.join('|');
  const selected = options.find(option => option === current) ?? options[0]!;
  useLayoutEffect(() => {
    if (!pin) return;
    pin({ labels, selected, choose: select });
    return () => pin(null);
  }, [pin, labels, selected]);
  return <>
    {!pin && <TabStrip language={language} bar={{ labels, selected, choose: select }} />}
    {children(selected)}
  </>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FFF4DD' },
  content: { gap: 11, paddingHorizontal: 14, paddingBottom: 40, maxWidth: 740, alignSelf: 'center', width: '100%' },
  header: { marginHorizontal: -14, paddingHorizontal: 14, paddingBottom: 3 },
  landscape: { position: 'absolute', top: 0, start: 0, end: 0, alignItems: 'center', opacity: 0.95 },
  back: { minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, backgroundColor: 'rgba(255,249,234,0.94)', paddingHorizontal: 10, borderRadius: 22, maxWidth: '85%' },
  backText: { color: '#244638', fontSize: 16 },
  titleRow: { marginTop: 58, flexDirection: 'row', gap: 12, alignItems: 'center' },
  titles: { flex: 1, gap: 2 },
  title: { fontSize: 29, lineHeight: 39, color: '#1F2B25' },
  german: { color: '#244638', fontSize: 20, lineHeight: 26 },
  pin: { backgroundColor: '#FFF5E1', paddingVertical: 4, zIndex: 5 },
  tabs: { flexDirection: 'row', borderRadius: 26, borderWidth: 1, borderColor: '#DCC69C', backgroundColor: '#FFF9EE', padding: 3,
    shadowColor: '#7A5A2A', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  tab: { flex: 1, minHeight: 46, paddingVertical: 7, paddingHorizontal: 3, justifyContent: 'center', borderRadius: 22 },
  tabText: { fontSize: 14, lineHeight: 20, color: '#244638' },
  chosen: { backgroundColor: '#244638' },
  white: { color: '#FFF9EE' },
});
