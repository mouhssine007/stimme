import { useAudioPlayer } from 'expo-audio';
import { useCallback, useLayoutEffect, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Play from 'lucide-react-native/icons/play';
import Clock from 'lucide-react-native/icons/clock';
import Mic from 'lucide-react-native/icons/mic';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { AppText, GermanText } from '@/components/ui';
import { VoiceManager } from '@/features/fritz/VoiceManager';
import { swipeStep, type LabCard } from '@/features/curriculum/soundLab';
import { Articulation } from './Articulation';
import { Track } from './AudioTools';
import { C, Sheet, Step, WineButton } from './ModuleKit';
import { engineLabels, type Language } from './engineLabels';

export function SoundLab({ cards, language, audio }: {
  cards: LabCard[]; language: Language; audio: Record<string,number>;
}) {
  const [index, select] = useState(0);
  const [error, fail] = useState(false);
  const ui = engineLabels[language];
  const rtl = language === 'ar';
  const card = cards[index];
  const player = useAudioPlayer(null);
  const stop = useCallback(() => player.pause(),[player]);
  useLayoutEffect(() => {
    const listener = player.addListener('playbackStatusUpdate', status => {
      if (status.didJustFinish) VoiceManager.releaseMedia(stop);
    });
    return () => { listener.remove(); VoiceManager.releaseMedia(stop); };
  }, [player,stop]);
  if (!card) return null;
  const source = card.audio ? undefined : audio[card.letter];
  const play = (speed:number) => {
    if (source == null) return;
    try {
      if (!VoiceManager.claimMedia(stop)) return;
      player.replace(source);
      player.setPlaybackRate(speed,'high');
      player.play();
      fail(false);
    } catch { VoiceManager.releaseMedia(stop); fail(true); }
  };
  const move = (delta:number) => {
    if (!delta || index+delta < 0 || index+delta >= cards.length) return;
    VoiceManager.releaseMedia(stop); fail(false); select(index+delta);
  };
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponder: (_,g) => Math.abs(g.dx)>12 && Math.abs(g.dx)>Math.abs(g.dy)*1.5,
    onPanResponderRelease: (_,g) => move(swipeStep(g.dx,g.dy,rtl)),
  });
  return <Sheet>
    <View {...swipe.panHandlers} style={{gap:10}}>
      <View style={[s.row,{justifyContent:'center'}]}>
        <Mic color={C.gold} size={24}/><AppText variant="headline" style={s.title}>{ui.soundLab}</AppText>
      </View>
      <AppText center>{ui.labIntro}</AppText>
      <View style={s.row}>
        <View style={s.line}/><GermanText center variant="label" style={s.badge}>{index+1} / {cards.length}</GermanText><View style={s.line}/>
      </View>
      <View style={s.row} accessibilityLiveRegion="polite">
        <View style={{alignItems:'center',minWidth:'27%'}}>
          <GermanText center variant="display" style={[s.letter, card.letter.length > 2 && s.longLetter]}>{card.letter}</GermanText>
          {!!card.ipa && <GermanText center variant="label" style={{color:C.wine}}>[{card.ipa}]</GermanText>}
        </View>
        <View style={{flex:1,gap:6}}>
          {card.examples.map(({ipa,word},i) => <View key={word} style={s.example}>
            {card.lengths && <AppText variant="small" style={{color:C.wine}}>{i ? ui.labLong : ui.labShort}</AppText>}
            <GermanText variant="label">{ipa ? `[${ipa}]  ${word}` : word}</GermanText>
          </View>)}
        </View>
      </View>
      {card.shape && <Articulation shape={card.shape} label={!card.shape.rounded ? ui.labOpen : card.shape.tongueY < 72 ? ui.labHigh : ui.labMid}/>}
      <AppText center variant="caption">{ui.labFlow}</AppText>
      {card.steps[language].map((line,i) => <Step key={i} n={i+1}><AppText>{line}</AppText></Step>)}
    </View>
    <AppText center variant="small">{ui.labModel} · {card.letter}</AppText>
    {card.audio ? <Track key={card.audio} path={card.audio}/> : <>
    <View style={s.row}>
      <WineButton label={ui.labListen} icon={Play} tone="green" disabled={source==null} onPress={()=>play(1)}/>
      <WineButton label={ui.slow} icon={Clock} tone="cream" disabled={source==null} onPress={()=>play(0.75)}/>
    </View>
    {(error || source==null) && <AppText tone="danger">{ui.unavailable}</AppText>}
    </>}
    <View style={s.row}>
      <WineButton label={ui.previous} icon={rtl?ChevronRight:ChevronLeft} tone="green" disabled={!index} onPress={()=>move(-1)}/>
      <WineButton label={ui.next} icon={rtl?ChevronLeft:ChevronRight} tone="green" disabled={index===cards.length-1} onPress={()=>move(1)}/>
    </View>
    <View style={[s.row,{justifyContent:'center'}]}>{cards.map((c,i)=>
      <View key={c.letter} style={{width:10,height:10,borderRadius:5,backgroundColor:i===index?C.green:C.line}}/>)}</View>
  </Sheet>;
}

const s = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:8},
  line:{flex:1,height:4,borderRadius:2,backgroundColor:C.line},
  badge:{color:C.paper,backgroundColor:'#86602A',borderRadius:18,paddingHorizontal:18,paddingVertical:4,overflow:'hidden'},
  title:{color:C.green,fontSize:24,lineHeight:34},
  letter:{fontSize:68,lineHeight:92,color:C.green},
  longLetter:{fontSize:40,lineHeight:56},
  example:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:6,paddingHorizontal:10,paddingVertical:5,backgroundColor:C.paperDeep,borderRadius:12},
});
