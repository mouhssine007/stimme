// Listen tab in the approved mockup style (screens 1 and 2). Shows only real feed content.
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Clock from 'lucide-react-native/icons/clock';
import Grid from 'lucide-react-native/icons/layout-grid';
import Headphones from 'lucide-react-native/icons/headphones';
import Mic from 'lucide-react-native/icons/mic';
import Play from 'lucide-react-native/icons/play';
import { LockBadge } from '@/components/ads/access';
import { AppText, GermanText } from '@/components/ui';
import type { Entry } from '@/schemas/libraries';
import { gold, green, media, paper, s as kit, useCopy } from './LibraryKit';

export const listenCopy = {
  en: { subtitle: 'Podcasts, dialogues and real German', search: 'Search audio, topics, or keywords…',
    explore: 'Explore by Category', all: 'See all', featured: 'Featured Audio', audio: 'audio', audios: 'audios', min: 'min' },
  ar: { subtitle: 'بودكاست وحوارات وألمانية حقيقية', search: 'ابحث عن مقطع أو موضوع أو كلمة…',
    explore: 'تصفّح حسب الفئة', all: 'عرض الكل', featured: 'مقطع مميّز', audio: 'مقطع', audios: 'مقاطع', min: 'دقيقة' },
};

export function ListenHero({ heading }: { heading: string }) {
  const { lang } = useCopy();
  return (
    <View>
      <Image source={require('../../../assets/illustrations/heidelberg/home-hero.webp')} style={l.scene} />
      <GermanText variant="headline" style={[l.brand, lang === 'ar' && { alignSelf: 'flex-end' }]}>STIMME</GermanText>
      <View style={l.flag}>{['#1C1C1C', '#C0392B', '#E0A82E'].map(c => <View key={c} style={{ height: 3, backgroundColor: c }} />)}</View>
      <View style={[kit.row, { gap: 14, marginTop: 14 }]}>
        <View style={l.badge}><Headphones color="#FFD779" size={30} /></View>
        <View style={{ flex: 1 }}>
          <AppText variant="display" style={l.title}>{heading}</AppText>
          <AppText variant="small" style={{ color: green }}>{listenCopy[lang].subtitle}</AppText>
        </View>
      </View>
    </View>
  );
}

export function KindChips({ kinds, current, choose, label }: {
  kinds: readonly string[]; current: string; choose: (v: string) => void; label: (v: string) => string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={kit.row}>
      {['', ...kinds].map(kind => {
        const on = kind === current;
        const Glyph = !kind ? Grid : kind === 'podcast' ? Mic : Headphones;
        return (
          <Pressable key={kind} accessibilityRole="button" accessibilityState={{ selected: on }}
            onPress={() => choose(kind)} style={[kit.pill, l.chip, on && l.chipOn]}>
            <Glyph color={on ? paper : green} size={18} />
            <AppText variant="small" style={{ color: on ? paper : green }}>{label(kind)}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SectionTitle({ text, seeAll }: { text: string; seeAll?: () => void }) {
  const { lang } = useCopy();
  const Arrow = lang === 'ar' ? ChevronLeft : ChevronRight;
  return (
    <View style={[kit.row, { justifyContent: 'space-between' }]}>
      <AppText variant="display" style={[kit.title, { flexShrink: 1 }]}>{text}</AppText>
      {seeAll && <Pressable accessibilityRole="button" onPress={seeAll} style={[kit.row, { gap: 2, minHeight: 40 }]}>
        <AppText variant="small" style={{ color: green }}>{listenCopy[lang].all}</AppText>
        <Arrow color={green} size={16} />
      </Pressable>}
    </View>
  );
}

export function CategoryCards({ items, choose }: {
  items: { id: string; title: string; count: number; art?: string }[]; choose: (id: string) => void;
}) {
  const { lang } = useCopy();
  const t = listenCopy[lang];
  const Arrow = lang === 'ar' ? ChevronLeft : ChevronRight;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
      {items.map(item => (
        <Pressable key={item.id} accessibilityRole="button" onPress={() => choose(item.id)} style={l.category}>
          {item.art && <Image source={media(item.art)} cachePolicy="memory-disk" contentFit="cover" style={l.categoryArt} />}
          <View style={{ padding: 9, gap: 6, flex: 1, justifyContent: 'space-between' }}>
            <AppText variant="headline" style={l.name}>{item.title}</AppText>
            <View style={[kit.row, { justifyContent: 'space-between' }]}>
              <AppText variant="caption">{item.count} {item.count === 1 ? t.audio : t.audios}</AppText>
              <View style={l.go}><Arrow color={paper} size={16} /></View>
            </View>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function AudioRow({ entry, open, play }: { entry: Entry; open: () => void; play: () => void }) {
  const { lang } = useCopy();
  if (!('cover' in entry) || !('description' in entry)) return null;
  const seconds = 'durationSeconds' in entry ? entry.durationSeconds : 0;
  return (
    <Pressable accessibilityRole="button" onPress={open} style={[kit.card, kit.row, { padding: 8, gap: 10 }]}>
      <View><Image source={media(entry.cover)} cachePolicy="memory-disk" contentFit="cover" style={l.thumb} /><LockBadge entry={entry} compact style={{ start: 4, bottom: 4 }} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <GermanText variant="headline" style={l.name}>{'title' in entry ? entry.title : ''}</GermanText>
        <AppText variant="caption" numberOfLines={2}>{entry.description[lang]}</AppText>
        <View style={[kit.row, { gap: 10 }]}>
          <AppText variant="caption" style={l.level}>{entry.level}</AppText>
          {!!seconds && <View style={[kit.row, { gap: 4 }]}>
            <Clock color={gold} size={14} />
            <AppText variant="caption">{Math.max(1, Math.round(seconds / 60))} {listenCopy[lang].min}</AppText>
          </View>}
        </View>
      </View>
      {'audio' in entry && <Pressable accessibilityRole="button" accessibilityLabel={'title' in entry ? entry.title : undefined}
        onPress={play} style={l.play}><Play color={paper} fill={paper} size={18} /></Pressable>}
    </Pressable>
  );
}

const l = StyleSheet.create({
  scene: { position: 'absolute', top: -14, end: -14, width: '52%', height: 118, borderBottomStartRadius: 60, opacity: 0.95 },
  brand: { letterSpacing: 3, fontSize: 24, lineHeight: 32, color: green, alignSelf: 'flex-start' },
  flag: { width: 34, marginStart: 36 },
  badge: { width: 62, height: 62, borderRadius: 31, backgroundColor: green, borderWidth: 2, borderColor: gold, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 36, lineHeight: 46, color: green },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  chipOn: { backgroundColor: green, borderColor: green },
  category: { width: 132, borderRadius: 17, overflow: 'hidden', borderWidth: 1, borderColor: '#DFCAA4', backgroundColor: paper, boxShadow: '0 3px 5px #72471D19' },
  categoryArt: { width: '100%', height: 100 },
  name: { fontSize: 16, lineHeight: 21, color: green },
  go: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#C29B52', alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 92, height: 76, borderRadius: 12 },
  level: { backgroundColor: '#F1DDAE', borderRadius: 10, paddingHorizontal: 10, overflow: 'hidden', color: green },
  play: { width: 42, height: 42, borderRadius: 21, backgroundColor: green, alignItems: 'center', justifyContent: 'center' },
});
