import {
  AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus,
  useAudioRecorder, useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

type TrackProps = { transcript?: Transcript; buttonSize?:number; autoplay?:boolean; resume?: number; onPosition?: (seconds:number)=>void; path: string | number; cues?: Cue[]; local?: boolean; compact?: boolean };

export function Track(props: TrackProps) {
  return <TrackButton key={props.path} {...props} />;
}

// Keep lists of words and flashcards free of idle native players.
function TrackButton(props: TrackProps) {
  const [active, activate] = useState(false);
  const ui = engineLabels[useLanguageStore(s => s.language)];
  if (props.compact && !active) return <RoundButton icon={Volume2} size={props.buttonSize??48} label={ui.play} onPress={() => activate(true)} />;
  return <Player {...props} />;
}

function Player({ transcript,buttonSize,autoplay,resume, onPosition, path, cues, local, compact }: TrackProps) {
  const ui = engineLabels[useLanguageStore(s => s.language)];
  const player = useAudioPlayer(null, { updateInterval: onPosition ? 100 : 500 });
  const status = useAudioPlayerStatus(player);
  const [speed, setSpeed] = useState(1);
  const [requested, setLoading] = useState(false);
  const loading = requested && !status.isLoaded;
  const [error, setError] = useState(false);
  const alive = useRef(true);
  const pending = useRef<number | null>(null);
  const generation = useRef(0);
  const stop = useCallback(() => {
    generation.current++;
    pending.current=null;
    if(alive.current) setLoading(false);
    player.pause();
  }, [player]);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; VoiceManager.releaseMedia(stop); };
  }, [stop]);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => { stop(); setError(true); setLoading(false); }, 20000);
    return () => clearTimeout(timer);
  }, [loading, status.isLoaded, stop]);

  const startPlayback = useCallback(async (position: number | null) => {
    if(pending.current!==null&&!status.isLoaded && position!==null){pending.current=position;return;}
    VoiceManager.claimMedia(stop);
    const token=++generation.current;
    setError(false);
    try {
      if (!status.isLoaded) {
        pending.current=position;
        setLoading(true);
        const uri = local || typeof path === 'number' ? path : await VoiceManager.resolve({ kind: 'content', path });
        if (!alive.current || generation.current!==token) return;
        if (!uri) throw Error();
        player.replace(uri);
        if(position!==null)return;
      } else if (position!==null) await player.seekTo(position,0,0);
      if (!alive.current || generation.current!==token) return;
      player.setPlaybackRate(speed);
      player.play();
    } catch {
      if (!alive.current || generation.current!==token) return;
      pending.current=null;
      setError(true);
      setLoading(false);
    }
  },[status.isLoaded,local,path,player,speed,stop]);

  function play(restart: boolean) {
    if (status.playing && !restart) { stop(); return; }
    const rewind=restart || status.didJustFinish || (status.duration>0 && status.currentTime >= status.duration);
    return startPlayback(rewind ? 0 : null);
  }

  const initialPlay = useRef(play);
  useEffect(() => {
    if (compact||autoplay) void initialPlay.current(false);
  }, [compact,autoplay]);

  const duration = status.duration || 0;
  const current = status.currentTime || 0;
  const seek = (position: number) => player.seekTo(Math.max(0, Math.min(duration, position))).catch(() => setError(true));
  const initial=useRef(resume);
  const loaded=status.isLoaded;
  const jump=useCallback((seconds:number)=>{
    initial.current=0;
    void startPlayback(seconds);
  },[startPlayback]);
  useEffect(()=>{
    if(loaded&&pending.current!==null){
      const seconds=pending.current;
      pending.current=null;
      void jump(seconds);
    }
  },[loaded,jump]);
  const timed=useMemo(()=>transcript && verifiedSentences(transcript),[transcript]);
  const last=useRef(resume??0);
  useEffect(()=>{
    if(!duration || !onPosition)return;
    if(initial.current){
      const start=initial.current;
      initial.current=0;
      if(start<duration-1)void player.seekTo(start).catch(()=>setError(true));
      return;
    }
    if(status.didJustFinish||Math.abs(current-last.current)>=5||(!status.playing&&current>0&&last.current!==current)){
      last.current=status.didJustFinish?0:current;
      onPosition(last.current);
    }
  },[duration,current,status.playing,status.didJustFinish,player,onPosition]);
  const width = useRef(1);
  const playIcon = loading ? Download : status.playing ? Pause : Play;
  if (compact) return <View style={{ alignItems: 'center', gap: 4 }}>
    <RoundButton icon={loading ? Download : status.playing ? Pause : Volume2} size={buttonSize??48}
      label={loading ? ui.download : status.playing ? ui.pause : ui.play} onPress={() => void play(false)} disabled={loading} />
    {error && <AppText variant="caption" accessibilityLiveRegion="polite">{ui.downloadError}</AppText>}
  </View>;
  return <View style={{ gap: 8 }}>
    <View style={[a.controls,onPosition&&{gap:4}]}>
      <Pressable accessibilityRole="button" accessibilityLabel={ui.speed + ' ' + speed} style={a.side}
        onPress={() => { const next = speed === 1 ? 0.75 : speed === 0.75 ? 0.5 : 1; setSpeed(next); player.setPlaybackRate(next); }}>
        <AppText variant="label" style={a.sideText}>{speed.toFixed(speed === 1 ? 1 : 2)}×</AppText>
      </Pressable>
      {onPosition&&<Pressable style={a.side} onPress={()=>void seek(current-10)}><GermanText>−10</GermanText></Pressable>}
      <RoundButton icon={playIcon} size={62} label={loading ? ui.download : status.playing ? ui.pause : ui.play}
        onPress={() => void play(false)} disabled={loading} />
      {onPosition&&<Pressable style={a.side} onPress={()=>void seek(current+10)}><GermanText>+10</GermanText></Pressable>}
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

export function Recorder({ onRecorded, limit }: { onRecorded?: (path: string) => void; limit?: number }) {
  const ui = engineLabels[useLanguageStore(s => s.language)];
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [uri, setUri] = useState('');
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const recording = useRef(false);
  useEffect(() => () => {
    if (recording.current) void recorder.stop().catch(() => {}).finally(() => setAudioModeAsync({ allowsRecording: false }));
  }, [recorder]);
  async function toggle() {
    wait(true);
    fail(false);
    try {
      if (recording.current) {
        await recorder.stop();
        recording.current = false;
        await setAudioModeAsync({ allowsRecording: false });
        if (recorder.uri) {
          setUri(recorder.uri);
          onRecorded?.(recorder.uri);
        }
      } else {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) { fail(true); return; }
        VoiceManager.stop();
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: false });
        await recorder.prepareToRecordAsync();
        recorder.record();
        recording.current = true;
      }
    } catch {
      fail(true);
      await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    } finally { wait(false); }
  }
  return <View style={r.box}>
    <RoundButton icon={state.isRecording ? Square : Mic} size={84} color="#863D40" disabled={busy}
      label={state.isRecording ? ui.stop : ui.record} onPress={() => void toggle()} />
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
