import { useState } from 'react';
import { View } from 'react-native';
import { AppText, GermanText } from '@/components/ui';
import { umlauts } from '@/features/curriculum/soundLab';
import type { Drill } from '@/features/curriculum/dayOnePronunciation';
import { verdict } from '@/features/curriculum/engine';
import { clips } from './Alphabet';
import { Articulation } from './Articulation';
import { Track } from './AudioTools';
import { QuestionCard } from './QuestionCard';
import { Sheet, WineButton } from './ModuleKit';
import { engineLabels, type Language } from './engineLabels';

export function SoundPractice({ drills,language }: {drills:Drill[];language:Language}) {
  const ui = engineLabels[language];
  const [retry,setRetry] = useState<string[]>();
  const [index,select] = useState(0);
  const [answers,save] = useState<Record<string,string[]>>({});
  const round = retry ? drills.filter(d=>retry.includes(d.question.id)) : drills;
  const current = round[index];
  const wrong = round.filter(({question:q})=>verdict(q,answers[q.id]??[])!=='correct');
  function restart(ids?:string[]) {
    save({}); select(0); setRetry(ids);
  }
  if (!current) return <Sheet>
    <AppText center variant="headline">{ui.result}</AppText>
    <GermanText center variant="display">{round.length-wrong.length} / {round.length}</GermanText>
    {!!wrong.length && <WineButton label={ui.labRetry} onPress={()=>restart(wrong.map(d=>d.question.id))}/>}
    <WineButton tone="green" label={ui.practiceAgain} onPress={()=>restart()}/>
  </Sheet>;
  const {question:q,letter,diagram} = current;
  const card = umlauts.find(c=>c.letter===diagram);
  const submitted = answers[q.id];
  return <Sheet>
    <GermanText center variant="label">{index+1} / {round.length}</GermanText>
    <View key={q.id} style={{gap:10}}>
      {letter && <Track path={clips[letter]!}/>}
      {card?.shape && <Articulation shape={card.shape} label={card.shape.rounded?ui.labHigh:ui.labOpen}/>}
      <QuestionCard flat q={q} language={language} value={submitted} submitted={!!submitted}
        onSubmit={answer=>save({...answers,[q.id]:answer})}/>
    </View>
    <View style={{flexDirection:'row',gap:8}}>
      <WineButton tone="cream" label={ui.previous} disabled={!index} onPress={()=>select(index-1)}/>
      <WineButton tone="green" label={index===round.length-1?ui.result:ui.next} disabled={!submitted} onPress={()=>select(index+1)}/>
    </View>
  </Sheet>;
}
