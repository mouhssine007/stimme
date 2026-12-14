import { useCallback, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { View, Pressable } from 'react-native';
import { GermanText, AppText } from '@/components/ui';
import { keyOf, type Entry } from '@/schemas/libraries';
import { useLibraries, mark, type Mark } from '@/stores/libraryStore';
import { Track, Recorder } from './AudioTools';
import { BlockView } from './Grammar';
import { QuestionCard } from './QuestionCard';
import { Artwork, Pill, Choices, WordRow, Save, s, title, clock, useCopy } from './LibraryKit';
import type { Label } from './libraryLabels';

function Words({ ids, open }: { ids: string[]; open: (e: Entry) => void }) {
  const words = useLibraries((s) => s.collections.vocabulary?.items);
  const { t } = useCopy();
  const selected = words?.filter((x) => ids.includes(x.id)) ?? [];
  return (
    <>
      {selected.length < ids.length && <AppText>{t.offline}</AppText>}
      {selected.map((x) => x.kind === 'vocabulary' && <WordRow key={x.id} word={x} open={() => open(x)} />)}
    </>
  );
}
function Stepper({ at, count, move }: { at: number; count: number; move: (i: number) => void }) {
  const { t } = useCopy();
  return (
    <View style={[s.row, { justifyContent: 'space-between' }]}>
      {at > 0 && <Pill label={t.previous} press={() => move(at - 1)} />}
      <GermanText variant="small">
        {at + 1} / {count}
      </GermanText>
      {at < count - 1 && <Pill label={t.next} press={() => move(at + 1)} />}
    </View>
  );
}
export function LibraryDetail({
  autoplay, entry: e,
  open,
  episodes,
  replace,
  category,
}: {
  autoplay?:boolean; entry: Entry;
  open: (x: Entry) => void;
  episodes: Entry[];
  replace: (x: Entry) => void;
  category?: string;
}) {
  const db = useSQLiteContext(),
    key = keyOf(e),
    { lang, t } = useCopy();
  const state = useLibraries((x) => x.marks[key]) ?? {};
  const onPosition = useCallback((seconds: number) => mark(db, key, { seconds }), [db, key]);
  const change = (patch: Mark) => mark(db, key, patch);
  const [at, move] = useState(0),
    [show, toggle] = useState(false),
    [size, resize] = useState(19);
  const [reading, setReading] = useState(false);
  const transcript = useMemo(() => 'transcript' in e ? {
    text:e.transcript, cues:e.cues, timingsVerified:e.timingsVerified,
  } : undefined,[e]);
  const [tab, select] = useState<Label>(
    e.kind === 'shadowing'
      ? 'shadowing'
      : e.kind === 'assisted'
        ? 'questions'
        : 'lines' in e
          ? 'dialogue'
          : 'transcript',
  );
  const header = (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <GermanText variant="display" style={{ ...s.title, fontSize: 25, lineHeight: 34 }}>
          {title(e)}
        </GermanText>
        <AppText>{e.kind === 'vocabulary' ? e[lang] : e.description[lang]}</AppText>
        <AppText variant="small" tone="accent">
          {[e.level, category, 'durationSeconds' in e ? clock(e.durationSeconds) : null]
            .filter(Boolean)
            .join(' · ')}
        </AppText>
      </View>
      <Save entry={e} />
    </View>
  );
  if (e.kind === 'vocabulary') {
    const gender =
      e.gender ??
      (e.article === 'der'
        ? 'masculine'
        : e.article === 'die'
          ? 'feminine'
          : e.article === 'das'
            ? 'neuter'
            : undefined);
    return (
      <View style={s.card}>
        {header}
        <AppText>{e.part?.[lang]}</AppText>
        {gender && (
          <AppText>
            {t.gender} · {t[gender]}
          </AppText>
        )}
        {e.plural && (
          <View style={s.row}>
            <AppText>{t.plural}</AppText>
            <GermanText>{e.plural}</GermanText>
          </View>
        )}
        <GermanText>{e.ipa}</GermanText>
        {e.audio && <Track path={e.audio} />}
        {e.examples?.map((x, i) => (
          <View key={i} style={s.card}>
            <GermanText>{x.de}</GermanText>
            <AppText>{x[lang]}</AppText>
          </View>
        ))}
        <Pill on label={state.card ? t.remove : t.add} press={() => change({ card: !state.card })} />
      </View>
    );
  }
  if (e.kind === 'stories') {
    const done = state.done ?? [],
      pins = state.pins ?? [];
    const start = (i: number) => {
      setReading(true);
      change({ chapter: e.chapters[i]!.id });
      move(i);
      toggle(false);
    };
    const duration = e.chapters.reduce((n, c) => n + (c.recording?.durationSeconds ?? 0), 0);
    if (reading)
      return (
        <>
          <Pill label={t.chapters} press={() => setReading(false)} />
          <Reader
            key={state.chapter}
            story={e}
            index={e.chapters.findIndex((c) => c.id === state.chapter)}
            open={open}
            change={change}
            state={state}
            size={size}
            resize={resize}
            show={show}
            toggle={toggle}
            start={start}
          />
        </>
      );
    return (
      <>
        <Artwork path={e.cover} height={260} />
        {header}
        <AppText>
          {t.readTime} · {e.readingMinutes} {t.minutes}
          {duration ? '   ' + t.audio + ' · ' + clock(duration) : ''}
        </AppText>
        <Pill
          on
          label={state.chapter ? t.resume : t.read}
          press={() =>
            start(
              Math.max(
                0,
                e.chapters.findIndex((c) => c.id === state.chapter),
              ),
            )
          }
        />
        <AppText variant="headline">{t.chapters}</AppText>
        {e.chapters.map((c, i) => (
          <Pressable key={c.id} style={s.card} onPress={() => start(i)}>
            <GermanText>
              {done.includes(c.id) ? '✓ ' : ''}
              {pins.includes(c.id) ? '★ ' : ''}
              {i + 1}. {c.title}
            </GermanText>
          </Pressable>
        ))}
      </>
    );
  }
  const questions = e.questions.map((q) => <QuestionCard key={q.id} q={q} language={lang} />);
  if (e.kind === 'grammar')
    return (
      <>
        {header}
        {e.blocks.map((block, i) => (
          <BlockView key={i} block={block} language={lang} />
        ))}
        {questions}
      </>
    );
  const dialogue = 'lines' in e;
  const tabs: Label[] = dialogue
    ? ['dialogue', 'shadowing', 'vocabulary', 'practice']
    : ['transcript', 'vocabulary', 'questions'];
  const index = episodes.findIndex((x) => keyOf(x) === key);
  return (
    <>
      {e.kind === 'podcasts' ? <Artwork path={e.cover} ratio={1195 / 1316} />
        : <Artwork path={e.cover} height={dialogue ? 155 : 215} />}
      {header}
      <Choices
        values={tabs.filter((x) => x !== 'vocabulary' || e.wordIds.length)}
        current={tab}
        choose={select}
        label={(x) => t[x]}
      />
      <Track
        path={e.audio}
        autoplay={autoplay} resume={state.seconds}
        onPosition={onPosition}
        transcript={tab === 'transcript' ? transcript : undefined}
      />
      {!dialogue && index >= 0 && episodes.length > 1 && (
        <Stepper at={index} count={episodes.length} move={(i) => replace(episodes[i]!)} />
      )}

      {tab === 'vocabulary' && <Words ids={e.wordIds} open={open} />}
      {(tab === 'practice' || tab === 'questions') && questions}
      {dialogue && (tab === 'dialogue' || tab === 'shadowing') && (
        <>
          <Stepper at={at} count={e.lines.length} move={move} />
          {tab === 'dialogue' && (
            <View style={s.card}>
              <GermanText editorial>{e.lines[at]?.de}</GermanText>
              <Track key={at} path={e.lines[at]!.audio} />
            </View>
          )}
          {e.lines.map((line, i) =>
            i === at || tab === 'dialogue' ? (
              <View key={i} style={[s.card, s.row, at === i && { borderColor: '#B98532' }]}>
                <Track compact path={line.audio} />
                <Pressable onPress={() => move(i)} style={{ flex: 1 }}>
                  <GermanText editorial>
                    {line.speaker} · {line.de}
                  </GermanText>
                  <AppText>{line[lang]}</AppText>
                </Pressable>
              </View>
            ) : null,
          )}
          {tab === 'shadowing' && (
            <>
              <AppText>{t.repeat}</AppText>
              <Recorder key={at} />
            </>
          )}
        </>
      )}
    </>
  );
}

function Reader({
  story,
  index,
  open,
  change,
  state,
  size,
  resize,
  show,
  toggle,
  start,
}: {
  story: Extract<Entry, { kind: 'stories' }>;
  index: number;
  open: (x: Entry) => void;
  change: (p: Mark) => void;
  state: Mark;
  size: number;
  resize: (n: number) => void;
  show: boolean;
  toggle: (v: boolean) => void;
  start: (i: number) => void;
}) {
  const { lang, t } = useCopy(),
    c = story.chapters[index];
  if (!c) return null;
  const pins = state.pins ?? [],
    done = state.done ?? [],
    pinned = pins.includes(c.id),
    // A timed recording is read as the synchronized transcript (line by line, tap to seek).
    timed = c.recording?.cues && {
      text: {
        de: c.paragraphs.map((p) => p.de).join(' '),
        en: c.paragraphs.map((p) => p.en).join(' '),
        ar: c.paragraphs.map((p) => p.ar).join(' '),
      },
      cues: c.recording.cues,
      timingsVerified: true,
    };
  return (
    <View style={s.stack}>
      <GermanText variant="headline">{c.title}</GermanText>
      <View style={s.wrap}>
        {!timed && <Pill on={show} label={t.translation} press={() => toggle(!show)} />}
        {!timed && <Pill label={t.size + ' ' + size} press={() => resize(size >= 25 ? 17 : size + 2)} />}
        <Pill
          on={pinned}
          label={pinned ? t.unpin : t.pin}
          press={() => change({ pins: pinned ? pins.filter((x) => x !== c.id) : [...pins, c.id] })}
        />
      </View>
      {c.recording && <Track path={c.recording.audio} transcript={timed} />}
      {!timed && c.paragraphs.map((p, i) => (
        <View key={i}>
          <GermanText editorial style={{ fontSize: size, lineHeight: size * 1.6 }}>
            {p.de}
          </GermanText>
          {show && <AppText tone="secondary">{p[lang]}</AppText>}
        </View>
      ))}
      <Words ids={c.wordIds} open={open} />
      {c.questions?.map((q) => <QuestionCard key={q.id} q={q} language={lang} />)}
      <Pill
        on
        label={(done.includes(c.id) ? '✓ ' : '') + t.finish}
        press={() => change({ done: Array.from(new Set([...done, c.id])) })}
      />
      <Stepper at={index} count={story.chapters.length} move={start} />
    </View>
  );
}
