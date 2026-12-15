import { useAudioPlayer } from 'expo-audio';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { useCallback, useLayoutEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, GermanText } from '@/components/ui';
import { VoiceManager } from '@/features/fritz/VoiceManager';
import { letterExamples } from '@/features/curriculum/soundLab';
import { C, Sheet } from './ModuleKit';
import { engineLabels } from './engineLabels';
import type { StudyProps } from './Study';

// German letter names, rendered locally with Piper de_DE-thorsten-medium.
export const clips: Record<string, number> = {
  'A': require('../../../assets/audio/alphabet/01.wav'),
  'B': require('../../../assets/audio/alphabet/02.wav'),
  'C': require('../../../assets/audio/alphabet/03.wav'),
  'D': require('../../../assets/audio/alphabet/04.wav'),
  'E': require('../../../assets/audio/alphabet/05.wav'),
  'F': require('../../../assets/audio/alphabet/06.wav'),
  'G': require('../../../assets/audio/alphabet/07.wav'),
  'H': require('../../../assets/audio/alphabet/08.wav'),
  'I': require('../../../assets/audio/alphabet/09.wav'),
  'J': require('../../../assets/audio/alphabet/10.wav'),
  'K': require('../../../assets/audio/alphabet/11.wav'),
  'L': require('../../../assets/audio/alphabet/12.wav'),
  'M': require('../../../assets/audio/alphabet/13.wav'),
  'N': require('../../../assets/audio/alphabet/14.wav'),
  'O': require('../../../assets/audio/alphabet/15.wav'),
  'P': require('../../../assets/audio/alphabet/16.wav'),
  'Q': require('../../../assets/audio/alphabet/17.wav'),
  'R': require('../../../assets/audio/alphabet/18.wav'),
  'S': require('../../../assets/audio/alphabet/19.wav'),
  'T': require('../../../assets/audio/alphabet/20.wav'),
  'U': require('../../../assets/audio/alphabet/21.wav'),
  'V': require('../../../assets/audio/alphabet/22.wav'),
  'W': require('../../../assets/audio/alphabet/23.wav'),
  'X': require('../../../assets/audio/alphabet/24.wav'),
  'Y': require('../../../assets/audio/alphabet/25.wav'),
  'Z': require('../../../assets/audio/alphabet/26.wav'),
  'Ä': require('../../../assets/audio/alphabet/27.wav'),
  'Ö': require('../../../assets/audio/alphabet/28.wav'),
  'Ü': require('../../../assets/audio/alphabet/29.wav'),
  'ß': require('../../../assets/audio/alphabet/30.wav'),
};

export function Alphabet({ lesson, language }: StudyProps) {
  const ui = engineLabels[language];
  const first = lesson.id === 'a1-day-001';
  const letters = Array.from(new Set(lesson.alphabet));
  const basic = letters.filter(x => !['Ä','Ö','Ü','ß'].includes(x));
  const special = letters.filter(x => !basic.includes(x));
  const [selected, select] = useState(letters[0]!);
  const [error, fail] = useState(false);
  const player = useAudioPlayer(null);
  const stop = useCallback(() => player.pause(), [player]);
  useLayoutEffect(() => {
    const listener = player.addListener('playbackStatusUpdate', status => {
      if (status.didJustFinish) VoiceManager.releaseMedia(stop);
    });
    return () => { listener.remove(); VoiceManager.releaseMedia(stop); };
  }, [player,stop]);
  const play = (letter: string) => {
    select(letter);
    fail(false);
    try {
      if (!VoiceManager.claimMedia(stop)) return;
      player.replace(clips[letter]!);
      player.play();
    } catch { VoiceManager.releaseMedia(stop); fail(true); }
  };
  const tile = (letter: string) => {
    const active = selected === letter;
    return <Pressable key={letter} accessibilityRole="button" accessibilityState={{ selected: active }}
      accessibilityLabel={ui.play + ' · ' + letter} disabled={!clips[letter]} onPress={() => play(letter)}
      style={({pressed}) => [s.tile,active && s.active,pressed && {opacity:0.75}]}>
      <GermanText center variant="headline" style={[s.letter, active && s.white]}>{letter}</GermanText>
      <Volume2 size={13} color={active ? '#F7D994' : C.gold} />
    </Pressable>;
  };
  return <>
    <Sheet>
      <AppText variant="headline" style={s.heading}>{ui.alphabet}</AppText>
      <AppText variant="small">{ui.tapLetter}</AppText>
      {first && <AppText center variant="small">{ui.labModel}</AppText>}
      <Pressable style={s.preview} onPress={() => play(selected)} disabled={!clips[selected]}
        accessibilityRole="button" accessibilityLabel={ui.replay + ' · ' + selected}>
        <GermanText center variant="display" style={s.large}>{selected === 'ß' ? 'ß' : selected + ' ' + selected.toLowerCase()}</GermanText>
        {!!lesson.alphabetNames[selected] && <GermanText center>[{lesson.alphabetNames[selected]}]</GermanText>}
        <View style={s.play}><Volume2 color="#FFF9EB" size={23} /></View>
      </Pressable>
      {first && <View style={s.row}>
        <AppText>{ui.labInWord}</AppText>
        <GermanText variant="label">{letterExamples[selected]}</GermanText>
      </View>}
      {error && <AppText tone="danger">{ui.unavailable}</AppText>}
      <View style={s.grid}>{basic.map(tile)}</View>
      <AppText variant="small" tone="secondary">{lesson.alphabetExplanation[language]}</AppText>
    </Sheet>
    {special.map((letter,i) => {
      const pattern = lesson.pronunciation.find(x => x.pattern === letter.toLowerCase());
      return <Sheet key={letter}>
        {(i === 0 || letter === 'ß') && <AppText variant="headline" style={s.heading}>{letter === 'ß' ? ui.sharpS : ui.umlauts}</AppText>}
        <View style={s.row}>
          <View style={{width:76}}>{tile(letter)}</View>
          <View style={{flex:1,gap:5}}>
            {first && letter === 'ß' ? <AppText>{ui.labEszett}</AppText> : pattern && <AppText>{pattern.explanation[language]}</AppText>}
            {pattern && <GermanText variant="label">{pattern.examples.join('  ·  ')}</GermanText>}
          </View>
        </View>
      </Sheet>;
    })}
  </>;
}

const s = StyleSheet.create({
  heading:{color:C.green,fontSize:22,lineHeight:32},
  preview:{direction:'ltr',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:20,
    backgroundColor:C.paperDeep,borderRadius:18,paddingVertical:8},
  play:{borderRadius:23,width:46,height:46,backgroundColor:C.wine,alignItems:'center',justifyContent:'center'},
  large:{fontSize:36,lineHeight:52,color:C.green},
  row:{flexDirection:'row',gap:12,alignItems:'center'},
  grid:{direction:'ltr',flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:6},
  tile:{minWidth:45,width:'14.5%',minHeight:59,justifyContent:'center',alignItems:'center',paddingVertical:5,
    borderRadius:13,borderWidth:1,borderColor:C.line,backgroundColor:'#FFFDF6'},
  active:{backgroundColor:C.green,borderColor:C.gold},
  letter:{color:C.green,fontSize:22,lineHeight:30},
  white:{color:'#FFF9EB'},
});
