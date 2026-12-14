import { useCallback, useMemo, useState } from 'react';
import {
  BackHandler,
  Pressable,
  View,
  ScrollView,
  TextInput,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Image } from 'expo-image';
import Search from 'lucide-react-native/icons/search';
import Book from 'lucide-react-native/icons/book-open';
import Layers from 'lucide-react-native/icons/layers';
import Bookmark from 'lucide-react-native/icons/bookmark';
import Landmark from 'lucide-react-native/icons/landmark';
import Headphones from 'lucide-react-native/icons/headphones';
import Arrow from 'lucide-react-native/icons/arrow-left';
import Play from 'lucide-react-native/icons/play';
import { AppText, GermanText, PremiumScreen } from '@/components/ui';
import { textStyle } from '@/theme/typography';
import { keyOf, streams, type Entry, type Stream } from '@/schemas/libraries';
import { useLibraries, refreshLibrary } from '@/stores/libraryStore';
import {
  Artwork,
  Choices,
  Pill,
  Save,
  WordRow,
  clock,
  gold,
  green,
  media,
  paper,
  s,
  title,
  useCopy,
} from './LibraryKit';
import { LibraryDetail } from './LibraryDetail';
import { AudioRow, CategoryCards, KindChips, ListenHero, SectionTitle, listenCopy } from './ListenHome';
import { CardDeck } from './ReviewDeck';
import type { Label } from './libraryLabels';

const tools = ['vocabulary', 'grammar', 'flashcards', 'saved'] as const;
type Tool = (typeof tools)[number];
export const isTool = (x?: string): x is Tool => tools.some((y) => x === y);
const feeds = {
  speak: ['conversations', 'shadowing'],
  listen: ['podcasts', 'assisted'],
  stories: ['stories'],
  grammar: ['grammar'],
  vocabulary: ['vocabulary'],
  saved: streams,
  flashcards: ['vocabulary'],
} as const;
type Shelf = keyof typeof feeds;
const fold = (v: string) => v.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').trim();
const format = (e: Entry) => (e.kind === 'podcasts' ? e.format : e.kind);
export function ToolGrid({ open }: { open: (x: Tool) => void }) {
  const { t } = useCopy();
  return (
    <View style={[s.wrap, { justifyContent: 'space-between', marginVertical: 11, marginHorizontal: 12 }]}>
      {tools.map((x, i) => {
        const Glyph = [Book, Landmark, Layers, Bookmark][i]!;
        return (
          <Pressable
            accessibilityRole="button"
            key={x}
            style={[
              s.card,
              { width: '48%', borderColor: '#D4B37A', gap: 2, paddingHorizontal: 9, paddingVertical: 8 },
            ]}
            onPress={() => open(x)}
          >
            <View style={[s.row, { gap: 6 }]}>
              <Glyph color={gold} size={19} />
              <AppText variant="display" style={{ ...s.title, flex: 1, fontSize: 16, lineHeight: 23 }}>
                {t[x]}
              </AppText>
            </View>
            <AppText variant="caption">{[t.wordsHint, t.grammarHint, t.cardsHint, t.savedHint][i]}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
function CategoryLayout({ horizontal, children }: { horizontal: boolean; children: React.ReactNode }) {
  return horizontal ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
      {children}
    </ScrollView>
  ) : (
    <View style={s.wrap}>{children}</View>
  );
}
function Hero({ section }: { section: Shelf }) {
  const { t } = useCopy();
  return (
    <>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <GermanText variant="headline" style={{ letterSpacing: 3, fontSize: 20, color: green }}>
            STIMME
          </GermanText>
          <View style={s.row}>
            {section === 'listen' && (
              <View
                style={{
                  padding: 8,
                  borderWidth: 1,
                  borderColor: gold,
                  backgroundColor: green,
                  borderRadius: 24,
                }}
              >
                <Headphones color="#FFD779" size={22} />
              </View>
            )}
            <AppText
              numberOfLines={1}
              adjustsFontSizeToFit
              variant="display"
              style={[s.hero, { flexShrink: 1 }]}
            >
              {t[section]}
            </AppText>
          </View>
        </View>
        <Image
          style={[s.scene, section === 'listen' && { width: '43%' }]}
          source={
            section === 'stories'
              ? require('../../../assets/illustrations/heidelberg/journey.png')
              : require('../../../assets/illustrations/heidelberg/home-hero.webp')
          }
        />
      </View>
      {section === 'speak' && (
        <View style={s.banner}>
          <Image
            source={require('../../../assets/illustrations/fritz/fritz-listening.webp')}
            contentFit="contain"
            style={{ width: '35%', height: 116 }}
          />
          <View style={{ flex: 1 }}>
            <AppText variant="display" style={[s.title, { color: paper, fontSize: 23 }]}>
              {t.practiceTitle}
            </AppText>
            <View style={{ height: 2, width: 46, backgroundColor: '#DEB463', marginVertical: 6 }} />
            <AppText tone="inverse" variant="small">
              {t.practiceHint}
            </AppText>
          </View>
        </View>
      )}
    </>
  );
}
type ShelfProps = { section: Shelf; onExit?: () => void };
export function ContentShelf(props: ShelfProps) {
  const { visit, filter, item } = useLocalSearchParams<{ visit?: string; filter?: string; item?: string }>();
  const initial = props.section === 'listen' && (filter === 'podcast' || filter === 'assisted') ? filter : '';
  return <ShelfBody key={props.section + (visit ?? '')} {...props} initial={initial} target={item} />;
}
function ShelfBody({ section, onExit, initial, target }: ShelfProps & { initial: string; target?: string }) {
  const { t, lang } = useCopy(),
    db = useSQLiteContext(),
    { width } = useWindowDimensions();
  const { collections, marks, errors, busy, storageError } = useLibraries();
  const [query, search] = useState(''),
    [level, setLevel] = useState(''),
    [topic, setTopic] = useState(''),
    [kind, setKind] = useState(initial);
  const [mode, setMode] = useState(''),
    [limit, more] = useState(24);
  const [stack, navigate] = useState<Entry[]>(() =>
    feeds[section].flatMap((stream) => collections[stream]?.items ?? []).filter((e) => keyOf(e) === target),
  );
  const [auto, setAuto] = useState(!!target);
  // Episode whose row play button was pressed: it starts playing when opened.
  const [playKey, setPlayKey] = useState<string>();
  const entry = stack[stack.length - 1];
  const sources: readonly Stream[] = feeds[section];
  const refresh = useCallback(() => {
    sources.forEach((x) => void refreshLibrary(db, x));
  }, [db, sources]);
  useFocusEffect(
    useCallback(() => {
      sources.forEach((x) => void refreshLibrary(db, x, false));
    }, [db, sources]),
  );
  const open = (e: Entry) => {
    if ('wordIds' in e || e.kind === 'stories') void refreshLibrary(db, 'vocabulary');
    navigate((old) => [...old, e]);
  };
  const back = useCallback(() => {
    setAuto(false);
    setPlayKey(undefined);
    if (stack.length) navigate((old) => old.slice(0, -1));
    else if (topic) setTopic('');
    else if (onExit) onExit();
    else return false;
    return true;
  }, [stack.length, topic, onExit]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', back);
      return () => sub.remove();
    }, [back]),
  );
  const all = useMemo(
    () =>
      sources
        .flatMap((x) => collections[x]?.items ?? [])
        .filter((e) =>
          section === 'saved'
            ? marks[keyOf(e)]?.saved
            : section === 'flashcards'
              ? marks[keyOf(e)]?.card
              : true,
        )
        .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
    [sources, collections, section, marks],
  );
  const categories = sources.flatMap((x) => collections[x]?.feed.categories ?? []);
  const category = (id: string) => categories.find((c) => c.id === id);
  const levels = Array.from(new Set(all.map((e) => e.level))).sort();
  const kinds = Array.from(new Set(all.map(format)));
  const matches = all.filter(
    (e) =>
      (!level || level === e.level) &&
      (!kind || kind === format(e)) &&
      fold(
        [
          title(e),
          e.kind === 'vocabulary' ? e[lang] : e.description[lang],
          category(e.category)?.title[lang],
        ].join(' '),
      ).includes(fold(query)),
  );
  const topics = Array.from(new Set(matches.map((x) => x.category)));
  const rows = matches.filter((e) => !topic || topic === e.category);
  const saved = rows.filter((e) => marks[keyOf(e)]?.saved);
  const continued = rows.filter((e) => marks[keyOf(e)]?.seconds || marks[keyOf(e)]?.chapter);
  const featured = rows.filter((e) => e.featured);
  const list = mode === 'resume' ? continued : mode === 'saved' ? saved : mode === 'featured' ? featured : rows;
  const loading = sources.some((x) => busy[x]),
    failed = sources.some((x) => errors[x]);
  const episodes = rows.filter((e) => 'transcript' in e);
  const reset = () => {
    search('');
    setTopic('');
    setLevel('');
    setKind('');
    setMode('');
    more(24);
  };
  const active = topic || level || kind || query || mode;
  const unavailable = failed && !all.length;
  const story = section === 'stories',
    audio = section === 'speak' || section === 'listen';
  const grid = width >= 355 ? '31.5%' : '48%';
  const heading = (label: string) => (
    <AppText variant="display" style={s.title}>
      {label}
    </AppText>
  );
  const listen = section === 'listen';
  const browsing = listen && !topic && !query && !kind && !level && !mode;
  function card(e: Entry) {
    const key = keyOf(e),
      state = marks[key];
    if (listen && 'audio' in e)
      return <AudioRow key={key} entry={e} open={() => open(e)} play={() => { setPlayKey(key); open(e); }} />;
    if (e.kind === 'vocabulary') return <WordRow key={key} word={e} open={() => open(e)} />;
    const progress = e.kind === 'stories' ? e.chapters.filter((c) => state?.done?.includes(c.id)).length : 0;
    const info = [
      e.level,
      'durationSeconds' in e
        ? (state?.seconds ? clock(state.seconds) + ' / ' : '') + clock(e.durationSeconds)
        : e.kind === 'stories'
          ? t.chapters + ' ' + (progress ? progress + '/' : '') + e.chapters.length
          : null,
    ]
      .filter(Boolean)
      .join(' · ');
    if (story)
      return (
        <View key={key} style={{ width: grid, borderRadius: 13, overflow: 'hidden', backgroundColor: green }}>
          <Pressable onPress={() => open(e)}>
            <Image source={media((e.kind === 'stories' && e.thumbnail) || e.cover)} style={{ aspectRatio: 0.78, width: '100%' }} />
            <View style={{ padding: 7 }}>
              <GermanText editorial style={{ color: paper, fontSize: 17, lineHeight: 21 }}>
                {e.title}
              </GermanText>
              <AppText variant="caption" tone="inverse">
                {info}
              </AppText>
            </View>
          </Pressable>
          <View style={{ position: 'absolute', end: 4, top: 4, borderRadius: 20, backgroundColor: paper }}>
            <Save entry={e} />
          </View>
        </View>
      );
    return (
      <View key={key} style={[s.card, s.row, { padding: 7 }]}>
        <Pressable onPress={() => open(e)} style={[s.row, { flex: 1 }]}>
          <View style={{ width: '32%' }}>
            <Artwork path={e.cover} height={82} />
            {'audio' in e && (
              <View
                style={{
                  backgroundColor: green,
                  position: 'absolute',
                  bottom: 4,
                  start: 4,
                  padding: 8,
                  borderRadius: 20,
                }}
              >
                <Play size={14} color={paper} fill={paper} />
              </View>
            )}
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <GermanText variant="headline" style={{ fontSize: 18, lineHeight: 23 }}>
              {e.title}
            </GermanText>
            <AppText variant="small">{e.description[lang]}</AppText>
            <AppText variant="caption" tone="accent">
              {info}
            </AppText>
          </View>
        </Pressable>
        <Save entry={e} />
      </View>
    );
  }

  return (
    <PremiumScreen scroll={false} contentStyle={{ paddingHorizontal: 0, paddingBottom: 0, gap: 0 }}>
      {(entry || topic || onExit) && (
        <Pressable
          style={[s.row, { paddingHorizontal: 15, minHeight: 44 }]}
          onPress={back}
          accessibilityLabel={t.back}
        >
          <Arrow color={green} style={{ transform: [{ scaleX: lang === 'ar' ? -1 : 1 }] }} />
          {heading(t[section])}
        </Pressable>
      )}
      <ScrollView
        key={entry ? keyOf(entry) : topic || section}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 14, gap: 13, paddingBottom: 36 }}
        refreshControl={!entry ? <RefreshControl refreshing={loading} onRefresh={refresh} /> : undefined}
      >
        {storageError && <AppText tone="danger">{t.failure}</AppText>}
        {entry ? (
          <LibraryDetail
            autoplay={((auto && keyOf(entry) === target) || playKey === keyOf(entry)) && entry.kind === 'podcasts'}
            entry={entry}
            open={open}
            episodes={episodes}
            replace={(e) => navigate([e])}
            category={categories.find((x) => x.id === entry.category)?.title[lang]}
          />
        ) : (
          <>
            {!topic && !onExit && (listen ? <ListenHero heading={t.listen} /> : <Hero section={section} />)}
            {!!topic && (
              <>
                {!listen && category(topic)?.cover && <Artwork path={category(topic)!.cover!} height={134} />}
                {heading(category(topic)?.title[lang] ?? '')}
              </>
            )}
            {failed && !!all.length && <AppText tone="secondary">{t.offline}</AppText>}
            {section === 'flashcards' && all.length ? (
              <CardDeck
                independent
                language={lang}
                cards={all.flatMap((e) => (e.kind === 'vocabulary' ? [{ ...e, de: title(e) }] : []))}
              />
            ) : (
              <>
                <View style={[s.card, s.row, { borderRadius: 26, paddingVertical: 0 }]}>
                  <Search color={green} size={20} />
                  <TextInput
                    accessibilityLabel={t.search}
                    value={query}
                    onChangeText={search}
                    placeholder={listen ? listenCopy[lang].search : t.search + ' · ' + t[section]}
                    placeholderTextColor="#756451"
                    style={[
                      textStyle('body', lang === 'ar' ? 'arabic' : 'latin'),
                      { flex: 1, minHeight: 46, textAlign: lang === 'ar' ? 'right' : 'left', color: green },
                    ]}
                  />
                </View>
                {listen && !!kinds.length && (
                  <KindChips kinds={kinds} current={kind} choose={setKind} label={(v) => (v ? t[v as Label] : t.all)} />
                )}
                {audio && !listen && !!kinds.length && (
                  <Choices
                    values={['', ...kinds]}
                    current={kind}
                    choose={setKind}
                    label={(v) => (v ? t[v as Label] : t.all)}
                  />
                )}
                {!!levels.length && !browsing && (
                  <Choices
                    values={['', ...levels]}
                    current={level}
                    choose={setLevel}
                    label={(v) => v || t.all}
                  />
                )}
                {browsing && !!topics.length && (
                  <>
                    <SectionTitle text={listenCopy[lang].explore} seeAll={() => setMode('all')} />
                    <CategoryCards choose={setTopic} items={topics.map((id) => {
                      const c = category(id)!, items = matches.filter((e) => e.category === id), first = items[0]!;
                      return { id, title: c.title[lang], count: items.length, art: c.cover ?? ('cover' in first ? first.cover : undefined) };
                    })} />
                    <SectionTitle text={listenCopy[lang].featured} />
                    {card(featured[0] ?? list[0]!)}
                  </>
                )}
                {!listen && !topic &&
                  !!topics.length &&
                  (audio ? (
                    <>
                      {heading(t.topics)}
                      <CategoryLayout horizontal={false}>
                        {topics.map((id) => {
                          const c = category(id)!,
                            items = matches.filter((e) => e.category === id),
                            first = items[0]!;
                          const art = c.cover ?? ('cover' in first ? first.cover : undefined);
                          return (
                            <Pressable
                              key={id}
                              onPress={() => setTopic(id)}
                              style={[s.card, { padding: 5, width: grid }]}
                            >
                              {art && <Artwork path={art} height={73} />}
                              <AppText center variant="headline" style={{ fontSize: 16, lineHeight: 21 }}>
                                {c.title[lang]}
                              </AppText>
                              <AppText center variant="caption">
                                {items.length}
                              </AppText>
                            </Pressable>
                          );
                        })}
                      </CategoryLayout>
                    </>
                  ) : (
                    <Choices
                      values={['', ...topics]}
                      current={topic}
                      choose={setTopic}
                      label={(v) => category(v)?.title[lang] ?? t.all}
                    />
                  ))}
                {!!all.length && !listen && (
                  <Choices
                    values={[
                      '',
                      ...(featured.length ? ['featured'] : []),
                      ...(continued.length ? ['resume'] : []),
                      ...(saved.length && section !== 'saved' ? ['saved'] : []),
                    ]}
                    current={mode}
                    choose={setMode}
                    label={(v) => (v ? t[v as Label] : t.recent)}
                  />
                )}
                {!!list.length && !browsing && (
                  <>
                    {!active && featured[0] && list.length > 1 && (
                      <>
                        {heading(t.featured)}
                        {card(featured[0])}
                      </>
                    )}
                    <View style={[s.row, { justifyContent: 'space-between' }]}>
                      {heading((section === 'vocabulary' ? t.words : t.results) + ' · ' + list.length)}
                      {!!active && <Pill label={t.clear} press={reset} />}
                    </View>
                    <View style={story ? s.wrap : s.stack}>
                      {list
                        .slice(0, limit)
                        .filter((e) => active || list.length === 1 || e !== featured[0])
                        .map(card)}
                    </View>
                    {limit < list.length && <Pill label={t.more} press={() => more(limit + 24)} />}
                  </>
                )}
                {!list.length && (
                  <View style={[s.card, { alignItems: 'center', padding: 24, gap: 12 }]}>
                    <Image
                      source={
                        section === 'listen' || section === 'speak'
                          ? require('../../../assets/decor/compass.png')
                          : require('../../../assets/decor/books-stack.png')
                      }
                      style={{ width: 110, height: 80 }}
                      contentFit="contain"
                    />
                    <AppText variant="display" center style={s.title}>
                      {loading
                        ? t.loading
                        : unavailable
                          ? t.unreachable
                          : active
                            ? t.none
                            : section === 'saved'
                              ? t.noSaved
                              : section === 'flashcards'
                                ? t.flashcards
                                : t.empty}
                    </AppText>
                    {!loading && (!active || unavailable) && (section !== 'saved' || unavailable) && (
                      <AppText center tone="secondary">
                        {unavailable ? t.connect : section === 'flashcards' ? t.noCards : t.emptyHint}
                      </AppText>
                    )}
                    {!loading && (
                      <Pill
                        on
                        label={active && !unavailable ? t.clear : t.retry}
                        press={active && !unavailable ? reset : refresh}
                      />
                    )}
                  </View>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </PremiumScreen>
  );
}
