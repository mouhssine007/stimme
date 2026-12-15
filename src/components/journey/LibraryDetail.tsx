import {AdaptiveBanner} from '@/components/ads/AdBannerSlot';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Book from 'lucide-react-native/icons/book-open';
import Headphones from 'lucide-react-native/icons/headphones';
import Chevron from 'lucide-react-native/icons/chevron-right';
import Star from 'lucide-react-native/icons/star';
import Check from 'lucide-react-native/icons/check';
import { useCallback, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { View, Pressable } from 'react-native';
import { GermanText, AppText } from '@/components/ui';
import { keyOf, type Entry } from '@/schemas/libraries';
import { useLibraries, mark, type Mark } from '@/stores/libraryStore';
import { Track } from './AudioTools';
import { SpeakSession } from './SpeakSession';
import { BlockView } from './Grammar';
import { QuestionCard } from './QuestionCard';
import { Artwork, green, gold, Pill, Choices, WordRow, Save, s, title, clock, useCopy } from './LibraryKit';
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
  onFinished,focusLine,
  playIntent, entry: e,
  open,
  episodes,
  replace,
  category,
}: {
  onFinished?:()=>void;playIntent?:number; entry: Entry;
  focusLine?:()=>void;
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
  const [show, toggle] = useState(false),
    [size, resize] = useState(19);
  const [reading, setReading] = useState(false);
  const transcript = useMemo(() => 'transcript' in e ? {
    text:e.transcript, cues:e.cues, timingsVerified:e.timingsVerified,
  } : undefined,[e]);
  const [tab, select] = useState<Label>(
    e.kind === 'assisted' ? 'questions' : 'transcript',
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
            change={patch=>{change(patch);if(patch.done?.length===e.chapters.length&&done.length<e.chapters.length)onFinished?.()}}
            state={state}
            size={size}
            resize={resize}
            show={show}
            toggle={toggle}
            start={start}
          />
        </>
      );
    const current = e.chapters.findIndex(c => c.id === state.chapter);
    const Arrow = () => <Chevron size={19} color={gold} style={{transform:[{scaleX:lang==='ar'?-1:1}]}} />;
    return (
      <>
        <View style={[s.card,{padding:0,gap:0,overflow:'hidden',borderRadius:21,borderColor:'#D6AF69'}]}>
          <View style={{backgroundColor:'#132A20'}}>
            <Artwork path={e.cover} height={226}/>
            <View pointerEvents="none" style={{position:'absolute',inset:0}}>
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id="storyShade" x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="30%" stopColor="#081811" stopOpacity={0}/>
                    <Stop offset="82%" stopColor="#081811" stopOpacity={0.92}/>
                    <Stop offset="100%" stopColor="#081811"/>
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#storyShade)"/>
              </Svg>
            </View>
            <View style={{position:'absolute',top:12,end:12,borderRadius:24,backgroundColor:'#FFF7E6'}}>
              <Save entry={e}/>
            </View>
            <View style={{marginTop:-89,padding:15,gap:6}}>
              <View style={s.row}>
                <GermanText variant="small" style={{backgroundColor:'#FFDD92',color:'#382108',borderRadius:14,overflow:'hidden',paddingHorizontal:10}}>{e.level}</GermanText>
                <AppText variant="small" style={{color:'#FFEDC4',flex:1}}>{category}</AppText>
              </View>
              <GermanText variant="display" style={{fontSize:29,lineHeight:35,color:'#FFF9E9'}}>{title(e)}</GermanText>
            </View>
          </View>
          <View style={{padding:14,gap:12}}>
            <AppText style={{fontSize:15,lineHeight:22,color:'#413423'}}>{e.description[lang]}</AppText>
            <View style={[s.row,{flexWrap:'wrap',borderTopWidth:1,borderColor:'#EAD8B6',paddingTop:10}]}>
              <Book size={17} color={gold}/>
              <AppText variant="small">{t.readTime} · {e.readingMinutes} {t.minutes}</AppText>
              {!!duration && <><Headphones size={17} color={gold}/><AppText variant="small">{t.audio} · {clock(duration)}</AppText></>}
            </View>
            <Pressable accessibilityRole="button" onPress={()=>{start(Math.max(0,current));focusLine?.();}}
              style={({pressed})=>[s.row,{backgroundColor:pressed?'#23583B':green,borderRadius:26,minHeight:48,justifyContent:'center'}]}>
              <Book size={20} color="#F7D384"/>
              <AppText variant="headline" style={{color:'#FFF9EA',fontSize:19}}>{current>=0?t.resume:t.read}</AppText>
            </Pressable>
          </View>
        </View>
        <View style={s.row}>
          <AppText variant="display" style={s.title}>{t.chapters}</AppText>
          <View style={{height:1,backgroundColor:'#DABB84',flex:1}}/>
          <GermanText variant="headline" style={{fontSize:17,color:gold}}>{e.chapters.length}</GermanText>
        </View>
        <AdaptiveBanner placement="story"/>
        {e.chapters.map((c,i)=>{
          const active=i===current, complete=done.includes(c.id);
          return (
            <Pressable key={c.id} accessibilityRole="button" accessibilityState={{selected:active}}
              style={({pressed})=>[s.card,s.row,{gap:11,borderColor:active?gold:'#E3CCA3',backgroundColor:pressed||active?'#FFF0CF':'#FFFAEE'}]}
              onPress={()=>{start(i);focusLine?.();}}>
              <View style={{width:38,height:38,borderRadius:20,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#DAB16A',backgroundColor:active||complete?green:'#FAEBCB'}}>
                {complete?<Check color="#FFDB89" size={18}/>:<GermanText center variant="headline" style={{color:active?'#FFE1A1':green,fontSize:18}}>{i+1}</GermanText>}
              </View>
              <View style={{flex:1}}>
                <GermanText variant="headline" style={{fontSize:18,lineHeight:24,color:green}}>{c.title}</GermanText>
                {!!c.recording?.durationSeconds && <View style={[s.row,{gap:5}]}>
                  <Headphones size={13} color={gold}/><GermanText variant="caption">{clock(c.recording.durationSeconds)}</GermanText>
                </View>}
              </View>
              {pins.includes(c.id)&&<Star size={16} color={gold} fill="#EDBD54"/>}
              <Arrow/>
            </Pressable>
          );
        })}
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
  if ('lines' in e) return <SpeakSession onFinished={onFinished} entry={e} key={key} resume={state.seconds} onPosition={onPosition}
    focusLine={focusLine} vocabulary={<Words ids={e.wordIds} open={open}/>} practice={questions}/>;
  const tabs: Label[] = ['transcript', 'vocabulary', 'questions'];
  const index = episodes.findIndex((x) => keyOf(x) === key);
  return (
    <>
      {e.kind === 'podcasts' ? <Artwork path={e.cover} ratio={16 / 9} />
        : <Artwork path={e.cover} height={215} />}
      {header}
      <Choices
        values={tabs.filter((x) => x !== 'vocabulary' || e.wordIds.length)}
        current={tab}
        choose={select}
        label={(x) => t[x]}
      />
      <Track
        onEnded={e.kind==="podcasts"&&e.format==="podcast"&&tab!=="questions"?onFinished:undefined}
        path={e.audio} background={e.kind==='podcasts'?e.title:undefined}
        playIntent={playIntent} resume={state.seconds}
        onPosition={onPosition}
        transcript={tab === 'transcript' ? transcript : undefined}
      />
      {e.kind==="podcasts"&&tab==="transcript"&&<AdaptiveBanner placement="podcast"/>}
      {index >= 0 && episodes.length > 1 && (
        <Stepper at={index} count={episodes.length} move={(i) => replace(episodes[i]!)} />
      )}

      {tab === 'vocabulary' && <Words ids={e.wordIds} open={open} />}
      {(tab === 'practice' || tab === 'questions') && questions}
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
  const db = useSQLiteContext();
  const chapterKey = JSON.stringify(['chapter',story.id,c?.id]);
  const [seconds] = useState(()=>useLibraries.getState().marks[chapterKey]?.seconds);
  const savePosition = useCallback((value:number)=>mark(db,chapterKey,{seconds:value}),[db,chapterKey]);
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
      {c.recording && <Track path={c.recording.audio} transcript={timed} chapter background={story.title+' · '+c.title} resume={seconds} onPosition={savePosition} />}
      {!timed && c.paragraphs.map((p, i) => (
        <View key={i}>
          <GermanText editorial style={{ fontSize: size, lineHeight: size * 1.6 }}>
            {p.de}
          </GermanText>
          {show && <AppText tone="secondary">{p[lang]}</AppText>}
        </View>
      ))}
      <Words ids={c.wordIds} open={open} />
      {!c.questions?.length&&<AdaptiveBanner placement="reader"/>}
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
