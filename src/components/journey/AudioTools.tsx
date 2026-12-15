import { useNavigation } from 'expo-router';
import {
  AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus,
  useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Download from 'lucide-react-native/icons/download';
import Mic from 'lucide-react-native/icons/mic';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Square from 'lucide-react-native/icons/square';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { RoundButton } from './ModuleKit';
import { AppText, GermanText, Icon } from '@/components/ui';
import { VoiceManager } from '@/features/fritz/VoiceManager';
import { useLanguageStore } from '@/stores/languageStore';
import { engineLabels } from './engineLabels';
import { activeSentence, verifiedSentences, type Transcript } from '@/features/curriculum/transcript';
import { SynchronizedTranscript } from './SynchronizedTranscript';

const time = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
type Cue = { start: number; end: number; speaker?: string; de: string };

type TrackProps = { onEnded?:()=>void; transcript?: Transcript; buttonSize?:number; playIntent?:number; chapter?:boolean; resume?: number; onPosition?: (seconds:number)=>void; path: string | number; cues?: Cue[]; local?: boolean; compact?: boolean;
  /** Lock-screen title. Set only for stories and podcasts: they keep playing with the screen off. */
  background?: string;
};

export function Track(props: TrackProps) {
  return <TrackButton key={props.path} {...props} />;
}

// Keep lists of words and flashcards free of idle native players.
function TrackButton(props: TrackProps) {
  const [intent, activate] = useState<number>();
  const ui = engineLabels[useLanguageStore(s => s.language)];
  if (props.compact && intent===undefined) return <RoundButton icon={Volume2} size={props.buttonSize??48} label={ui.play} onPress={() => activate(VoiceManager.generation)} />;
  return <Player {...props} playIntent={intent??props.playIntent} />;
}

function Player({ onEnded, transcript,buttonSize,playIntent,chapter,resume, onPosition, path, cues, local, compact, background }: TrackProps) {
  const ui = engineLabels[useLanguageStore(s => s.language)];
  const navigation = useNavigation();
  const player = useAudioPlayer(null, { updateInterval: onPosition ? 200 : 500 });
  const status = useAudioPlayerStatus(player);
  const [speed, setSpeed] = useState(1);
  const [requested, setLoading] = useState(false);
  const loading = requested;
  const [error, setError] = useState(false);
  const alive = useRef(true);
  const pending = useRef<{seconds:number; token:number} | null>(null);
  const generation = useRef(0);
  const playing = useRef(false);
  const last = useRef(resume ?? 0);
  const initial = useRef(resume ?? 0);
  const duration = status.duration || 0;
  const loaded = status.isLoaded;
  const current = loaded ? status.currentTime || 0 : resume ?? 0;
  const ended=useRef(onEnded); useLayoutEffect(()=>{ended.current=onEnded},[onEnded]);
  const save = useRef(onPosition);
  useLayoutEffect(() => { save.current = onPosition; }, [onPosition]);

  const persist = useCallback((seconds:number) => {
    if (!save.current || !Number.isFinite(seconds) || seconds < 0 || last.current === seconds) return;
    last.current = seconds;
    save.current(seconds);
  }, []);
  const stop = useCallback(() => {
    ++generation.current;
    pending.current = null;
    if (alive.current) setLoading(false);
    const wasPlaying = playing.current;
    playing.current = false;
    player.pause();
    if (background) { try { player.setActiveForLockScreen(false); } catch { /* already released */ } }
    if (wasPlaying && save.current && player.isLoaded) {
      const position = player.currentTime;
      persist(player.duration > 0 && position >= player.duration ? 0 : position);
    }
  }, [player,persist,background]);

  // Leaving the screen (tab switch, another route on top) stops playback. The app going to the
  // background is not a navigation blur, so screen-off playback is unaffected.
  useEffect(() => navigation.addListener('blur', () => VoiceManager.releaseMedia(stop)), [navigation, stop]);
  // The lock-screen pause button pauses natively; keep the manager in step so nothing resumes by itself.
  const wasPlaying = useRef(false);
  useEffect(() => {
    if (background && wasPlaying.current && !status.playing && playing.current && !status.didJustFinish) VoiceManager.releaseMedia(stop);
    wasPlaying.current = status.playing;
  }, [status.playing, status.didJustFinish, background, stop]);

  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      VoiceManager.releaseMedia(stop);
    };
  }, [stop]);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => { VoiceManager.releaseMedia(stop); setError(true); }, 20000);
    return () => clearTimeout(timer);
  }, [loading, stop]);

  const begin = useCallback(async (seconds:number, token:number) => {
    try {
      const position = player.duration > 0 && seconds >= player.duration ? 0 : seconds;
      if (Math.abs(position-player.currentTime)>0.01) await player.seekTo(position,0,0);
      if (!alive.current || generation.current !== token || !VoiceManager.available) return;
      if (!navigation.isFocused()) { VoiceManager.releaseMedia(stop); return; }
      if (background) {
        await VoiceManager.settled();
        if (!alive.current || generation.current !== token || !VoiceManager.available) return;
        player.setActiveForLockScreen(true, { title: background, artist: 'STIMME' });
      }
      player.setPlaybackRate(speed);
      playing.current = true;
      player.play();
      initial.current = 0;
      setLoading(false);
    } catch {
      if (alive.current && token===generation.current) {
        VoiceManager.releaseMedia(stop);
        setError(true);
      }
    }
  }, [player,speed,stop,navigation,background]);

  const startPlayback = useCallback(async (seconds:number) => {
    if (!navigation.isFocused() || !VoiceManager.claimMedia(stop, false, !!background)) return;
    const token=++generation.current;
    pending.current=null;
    setError(false);
    try {
      if (player.isLoaded) {
        if (playing.current) player.pause();
        playing.current=false;
        await begin(seconds,token);
        return;
      }
      setLoading(true);
      const uri = local || typeof path === 'number' ? path : await VoiceManager.resolve({ kind: 'content', path });
      if (!alive.current || generation.current!==token) return;
      if (!uri) throw Error();
      pending.current={seconds,token};
      player.replace(uri);
    } catch {
      if (!alive.current || generation.current!==token) return;
      VoiceManager.releaseMedia(stop);
      setError(true);
    }
  }, [local,path,player,stop,begin,navigation,background]);

  useEffect(()=>{
    const job=pending.current;
    if(!loaded || !job || job.token!==generation.current)return;
    pending.current=null;
    void begin(job.seconds,job.token);
  },[loaded,begin]);

  function play(restart:boolean) {
    if (playing.current && !restart) { VoiceManager.releaseMedia(stop); return; }
    const position = restart || !onPosition || status.didJustFinish ? 0 : initial.current || (player.isLoaded ? player.currentTime : current);
    void startPlayback(position);
  }

  // Only the explicit press that mounted a lazy player can start it.
  const first = useRef({playIntent,play});
  useEffect(()=>{
    const action=first.current;
    if(action.playIntent===VoiceManager.generation) {
      action.playIntent=undefined;
      action.play(false);
    }
  },[]);

  const seek = async (position:number) => {
    const value=Math.max(0,Math.min(duration,position));
    const token=generation.current;
    try {
      await player.seekTo(value);
      if (alive.current && generation.current===token) persist(value);
    } catch { if (alive.current && token===generation.current) setError(true); }
  };
  const jump=useCallback((seconds:number)=>{void startPlayback(seconds)},[startPlayback]);
  const timed=useMemo(()=>transcript && verifiedSentences(transcript),[transcript]);
  useEffect(()=>{
    if (!playing.current) return;
    if(status.didJustFinish){
      if(playing.current)ended.current?.();
      playing.current=false;
      persist(0);
      VoiceManager.releaseMedia(stop);
    } else if(status.playing && Math.abs(current-last.current)>=5) persist(current);
  },[current,status.playing,status.didJustFinish,persist,stop]);
  const width = useRef(1);
  const playIcon = loading ? Download : status.playing ? Pause : Play;
  if (compact) return <View style={{ alignItems: 'center', gap: 4 }}>
    <RoundButton icon={loading ? Download : status.playing ? Pause : Volume2} size={buttonSize??48}
      label={loading ? ui.download : status.playing ? ui.pause : ui.play} onPress={() => void play(false)} disabled={loading} />
    {error && <AppText variant="caption" accessibilityLiveRegion="polite">{ui.downloadError}</AppText>}
  </View>;
  return <View style={{ gap: 8 }}>
    <View style={[a.controls,onPosition&&!chapter&&{gap:4}]}>
      <Pressable accessibilityRole="button" accessibilityLabel={ui.speed + ' ' + speed} style={a.side}
        onPress={() => { const next = speed === 1 ? 0.75 : speed === 0.75 ? 0.5 : 1; setSpeed(next); player.setPlaybackRate(next); }}>
        <AppText variant="label" style={a.sideText}>{speed.toFixed(speed === 1 ? 1 : 2)}×</AppText>
      </Pressable>
      {onPosition&&!chapter&&<Pressable style={a.side} onPress={()=>void seek(current-10)}><GermanText>−10</GermanText></Pressable>}
      <RoundButton icon={playIcon} size={62} label={loading ? ui.download : status.playing ? ui.pause : ui.play}
        onPress={() => void play(false)} disabled={loading} />
      {onPosition&&!chapter&&<Pressable style={a.side} onPress={()=>void seek(current+10)}><GermanText>+10</GermanText></Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel={ui.replay} style={a.side} disabled={loading} onPress={() => void play(true)}>
        <Icon icon={RotateCcw} size="md" color="#244638" />
      </Pressable>
    </View>
    {error && <AppText center accessibilityLiveRegion="polite">{ui.downloadError}</AppText>}
    <View style={a.seekRow}>
      <GermanText variant="small" style={a.time}>{time(current)}</GermanText>
      <Pressable accessibilityRole="adjustable" accessibilityLabel={ui.seek} style={a.seek} disabled={!duration}
        onLayout={e => { width.current = e.nativeEvent.layout.width; }}
        accessibilityValue={{ min: 0, now: current, max: duration }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => void seek(current + (e.nativeEvent.actionName === 'increment' ? 5 : -5))}
        onPress={e => void seek(duration * e.nativeEvent.locationX / width.current)}>
        <View pointerEvents="none" style={a.track}>
          <View style={[a.fill, { width: `${duration ? Math.min(100, 100 * current / duration) : 0}%` }]} />
        </View>
      </Pressable>
      <GermanText variant="small" style={a.time}>{duration ? time(duration) : '–:––'}</GermanText>
    </View>
    {cues?.map((cue, i) => <GermanText key={i} style={[a.cue, current >= cue.start && current < cue.end && a.cueOn]}>
      {cue.speaker ? cue.speaker + ' · ' : ''}{cue.de}
    </GermanText>)}
    {transcript && <SynchronizedTranscript source={transcript} playing={status.playing}
      active={loaded && timed && !status.didJustFinish ? activeSentence(timed,current) : -1} onSeek={jump}/>}
  </View>;
}

const a = StyleSheet.create({
  controls: { direction: 'ltr', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34 },
  side: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  sideText: { color: '#244638' },
  seekRow: { direction: 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10 },
  time: { width: 40, textAlign: 'center', color: '#3E3A33' },
  seek: { flex: 1, height: 44, justifyContent: 'center' },
  track: { height: 8, backgroundColor: '#E7D7B8', borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: '#244638', borderRadius: 4 },
  cue: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  cueOn: { backgroundColor: '#F5D796' },
});

export function Recorder({ onRecorded, limit, controls }: {
  onRecorded?: (path: string) => void; limit?: number;
  controls?: (mic:React.ReactNode, recording:boolean)=>React.ReactNode;
}) {
  const ui = engineLabels[useLanguageStore(s => s.language)];
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [uri, setUri] = useState('');
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const recording = useRef(false);
  const attempt = useRef(0);
  const cancel = useCallback(() => {
    ++attempt.current;
    if (recording.current) {
      recording.current = false;
      void recorder.stop().catch(() => {}).then(() => setAudioModeAsync({allowsRecording:false})).catch(()=>{});
    }
  }, [recorder]);
  useLayoutEffect(()=>()=>VoiceManager.releaseMedia(cancel),[cancel]);
  async function toggle() {
    if (busy || !VoiceManager.claimMedia(cancel,true)) return;
    const ticket=++attempt.current;
    const valid=()=>attempt.current===ticket && VoiceManager.available;
    wait(true);
    fail(false);
    try {
      if (recording.current) {
        recording.current = false;
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false });
        if (valid() && recorder.uri) {
          setUri(recorder.uri);
          onRecorded?.(recorder.uri);
        }
      } else {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!valid()) return;
        if (!permission.granted) { fail(true); return; }
        await setAudioModeAsync({ allowsRecording:true, playsInSilentMode:false, shouldPlayInBackground:false });
        if (!valid()) { await setAudioModeAsync({allowsRecording:false}); return; }
        await recorder.prepareToRecordAsync();
        if (!valid()) {
          await recorder.stop().catch(()=>{});
          await setAudioModeAsync({allowsRecording:false});
          return;
        }
        recorder.record();
        recording.current = true;
      }
    } catch {
      if (valid()) fail(true);
      await setAudioModeAsync({ allowsRecording:false }).catch(()=>{});
    } finally {
      if (!recording.current && valid()) VoiceManager.releaseMedia(cancel);
      wait(false);
    }
  }
  const mic = <RoundButton icon={state.isRecording ? Square : Mic} size={controls?52:84} color="#863D40" disabled={busy}
      label={state.isRecording ? ui.stop : ui.record} onPress={() => void toggle()} />;
  return <View style={controls ? {gap:5} : r.box}>
    {controls ? controls(mic,busy||state.isRecording) : mic}
    <GermanText variant="label" center style={r.time}>
      {time(state.durationMillis / 1000)}{limit ? ' / ' + time(limit) : ''}
    </GermanText>
    <AppText variant="caption" center>{state.isRecording ? ui.stop : ui.record}</AppText>
    {error && <AppText center>{ui.permission}</AppText>}
    {!!uri && !state.isRecording && <View style={r.mine}><AppText variant="label">{ui.recording}</AppText><Track key={uri} path={uri} local /></View>}
  </View>;
}

const r = StyleSheet.create({
  box: { alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 12, backgroundColor: '#FFF9EB', borderRadius: 22,
    borderWidth: 1, borderColor: '#DCC69C' },
  time: { color: '#3E3A33' },
  mine: { alignSelf: 'stretch', gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#EFE2C6' },
});
