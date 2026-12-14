import { Image } from 'expo-image';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Bookmark from 'lucide-react-native/icons/bookmark';
import Star from 'lucide-react-native/icons/star';
import { AppText, GermanText } from '@/components/ui';
import { env } from '@/config/env';
import { useLanguageStore } from '@/stores/languageStore';
import { useLibraries, mark } from '@/stores/libraryStore';
import { keyOf, type Entry } from '@/schemas/libraries';
import { libraryLabels } from './libraryLabels';
import { Track } from './AudioTools';

export function useCopy() {
  const lang = useLanguageStore((s) => s.language);
  return { lang, t: libraryLabels[lang] };
}
export const gold = '#A16C20',
  green = '#133F2A',
  paper = '#FFF9ED';
export const media = (path: string) =>
  path.startsWith('https:')
    ? path
    : (env.contentBaseUrl?.replace(/\/+$/, '') ??
        (env.contentManifestUrl ? new URL(env.contentManifestUrl).origin : '')) +
      '/' +
      path;
export const clock = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
export const title = (e: Entry) =>
  e.kind === 'vocabulary' ? [e.article, e.de].filter(Boolean).join(' ') : e.title;

export function Pill({ label, on, press }: { label: string; on?: boolean; press: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      style={[s.pill, on && { backgroundColor: green, borderColor: green }]}
      onPress={press}
    >
      <AppText center variant="small" style={{ color: on ? paper : green }}>
        {label}
      </AppText>
    </Pressable>
  );
}
export function Choices<T extends string>({
  values,
  current,
  choose,
  label,
}: {
  values: readonly T[];
  current: string;
  choose: (v: T) => void;
  label: (v: T) => string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
      {values.map((x) => (
        <Pill key={x} on={current === x} press={() => choose(x)} label={label(x)} />
      ))}
    </ScrollView>
  );
}
export function Save({ entry }: { entry: Entry }) {
  const db = useSQLiteContext(),
    key = keyOf(entry);
  const saved = useLibraries((s) => s.marks[key]?.saved);
  const { t } = useCopy();
  const Glyph = entry.kind === 'vocabulary' ? Star : Bookmark;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? t.unsave : t.save}
      hitSlop={5}
      style={{ padding: 7 }}
      onPress={() => mark(db, key, { saved: !saved })}
    >
      <Glyph color={gold} fill={saved ? '#EDBD54' : 'transparent'} size={22} />
    </Pressable>
  );
}
export type Word = Extract<Entry, { kind: 'vocabulary' }>;
export function WordRow({ word, open }: { word: Word; open: () => void }) {
  const { lang } = useCopy();
  return (
    <View style={[s.card, s.row]}>
      <View style={{ width: 3, height: 34, borderRadius: 4, backgroundColor: '#E7AD39' }} />
      <Pressable style={{ flex: 1 }} onPress={open}>
        <GermanText variant="headline" style={s.title}>
          {title(word)}
        </GermanText>
        <AppText variant="small">{word[lang]}</AppText>
        <View style={[s.row, { flexWrap: 'wrap' }]}>
          {word.plural && (
            <GermanText variant="small" style={s.tag}>
              {word.plural}
            </GermanText>
          )}
          <AppText variant="caption">{word.part?.[lang]}</AppText>
        </View>
      </Pressable>
      {word.audio && <Track compact path={word.audio} />}
      <Save entry={word} />
    </View>
  );
}
export function Artwork({ path, height, ratio }: { path: string; height?: number; ratio?: number }) {
  return (
    <Image source={media(path)} cachePolicy="memory-disk" style={{ width: '100%', height, aspectRatio: ratio, borderRadius: 15 }} />
  );
}
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  card: {
    padding: 11,
    gap: 7,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#DFCAA4',
    backgroundColor: 'rgba(255,250,238,0.93)',
    boxShadow: '0 3px 5px #72471D19',
  },
  pill: {
    justifyContent: 'center',
    minHeight: 39,
    paddingHorizontal: 15,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#DBBC86',
    backgroundColor: paper,
  },
  title: { fontSize: 21, lineHeight: 28, color: green },
  tag: { backgroundColor: '#FAE6B7', borderRadius: 11, paddingHorizontal: 9, overflow: 'hidden' },
  hero: { fontSize: 36, lineHeight: 48, color: green },
  stack: { gap: 12 },
  scene: { width: '48%', height: 105, borderRadius: 16 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: green,
    borderRadius: 18,
    paddingHorizontal: 10,
    gap: 6,
  },
});
