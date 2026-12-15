import {AdaptiveBanner} from '@/components/ads/AdBannerSlot';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Mic from 'lucide-react-native/icons/mic';
import BookOpen from 'lucide-react-native/icons/book-open';
import Target from 'lucide-react-native/icons/target';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { AppText, GermanText } from '@/components/ui';
import type { Entry } from '@/schemas/libraries';
import { green, paper, gold, media, clock, useCopy } from './LibraryKit';
import { Recorder, Track } from './AudioTools';

const tabs = [
  ['dialogue', MessageCircle], ['shadowing', Mic], ['vocabulary', BookOpen], ['practice', Target],
] as const;
type Tab = typeof tabs[number][0];
type Dialogue = Extract<Entry,{kind:'conversations'|'shadowing'}>;

export function SpeakSession({onFinished,entry, vocabulary, practice, resume, onPosition, focusLine}:{
  onFinished?:()=>void;focusLine?:()=>void;
  entry:Dialogue; vocabulary:ReactNode; practice:ReactNode; resume?:number; onPosition:(seconds:number)=>void;
}){
  const {lang,t}=useCopy();
  const {width,height}=useWindowDimensions();
  const [tab,select]=useState<Tab>('shadowing');
  const [index,move]=useState(0);
  const line=entry.lines[index]!;
  const [heard]=useState(()=>new Set<number>());
  const rtl=lang==='ar';
  const shadow=tab==='shadowing';
  return <>
    <View style={styles.hero}>
      <Image source={media(entry.cover)} contentFit="cover" contentPosition="center"
        cachePolicy="memory-disk" style={{height:Math.min(width*0.43,height*0.2)}}/>
      <View style={styles.caption}>
        <GermanText variant="headline" style={styles.title}>{entry.title}</GermanText>
        <AppText variant="small">{entry.description[lang]}</AppText>
        <View style={styles.meta}>
          <GermanText variant="label" style={styles.level}>{entry.level}</GermanText>
          <AppText variant="caption">{t[entry.kind]}</AppText>
          <GermanText variant="small">·  {clock(entry.durationSeconds)}</GermanText>
        </View>
      </View>
      <View accessibilityRole="tablist" style={styles.tabs}>
        {tabs.map(([key,Icon])=>{
          if(key==='vocabulary'&&!entry.wordIds.length)return null;
          const active=key===tab;
          return <Pressable key={key} accessibilityRole="tab" accessibilityState={{selected:active}}
            style={[styles.tab,active&&styles.selected]} onPress={()=>select(key)}>
            <Icon size={21} color={active?green:'#75592D'} strokeWidth={active?2.3:1.7}/>
            <AppText center variant="caption" style={{color:green,fontSize:width<350?11:12,lineHeight:18}}>{t[key]}</AppText>
          </Pressable>;
        })}
      </View>
    </View>
    {shadow && <>
      <View style={styles.focus}>
        <View style={styles.row}>
          <GermanText variant="label" style={{color:gold}}>{line.speaker}</GermanText>
          <GermanText variant="small">{index+1} / {entry.lines.length}</GermanText>
        </View>
        <View style={styles.rail}><View style={{height:4,width:`${100*(index+1)/entry.lines.length}%`,backgroundColor:green}}/></View>
        <GermanText center editorial style={styles.sentence}>{line.de}</GermanText>
        <AppText center style={{color:'#55462F'}}>{line[lang]}</AppText>
        <Track onEnded={()=>{heard.add(index);if(heard.size===entry.lines.length)onFinished?.()}} path={line.audio} key={index}/>
        <Recorder key={'record-'+index} controls={(mic,recording)=><View style={styles.row}>
          {([-1,0,1] as const).map(delta=>{
            if(delta===0)return <View key={0}>{mic}</View>;
            const disabled=recording||!entry.lines[index+delta];
            const Arrow=(delta<0)!==rtl?ChevronLeft:ChevronRight;
            return <Pressable accessibilityRole="button" accessibilityState={{disabled}} key={delta}
              disabled={disabled} onPress={()=>move(index+delta)}
              style={[styles.nav,delta>0&&styles.next,disabled&&{opacity:0.42}]}>
              {delta<0&&<Arrow color={green} size={18}/>}
              <AppText variant="label" style={{color:delta>0?paper:green,flexShrink:1}}>{delta<0?t.previous:t.next}</AppText>
              {delta>0&&<Arrow color={paper} size={18}/>}
            </Pressable>;
          })}
        </View>}/>
      </View>
      <AppText center variant="small">{t.repeat}</AppText>
    </>}
    {tab==='dialogue' && <>
      <View style={styles.focus}>
        <Track onEnded={onFinished} path={entry.audio} resume={resume} onPosition={onPosition}/>
      </View>
      {entry.lines.map((item,i)=><View key={i} style={[styles.line,index===i&&{backgroundColor:'#E9EDD8'}]}>
        <Track compact buttonSize={44} path={item.audio}/>
        <Pressable accessibilityRole="button" accessibilityHint={t.shadowing} style={{flex:1,gap:4}}
          onPress={()=>{move(i);select('shadowing');focusLine?.();}}>
          <GermanText editorial style={{color:green}}>{item.speaker} · {item.de}</GermanText>
          <AppText variant="small">{item[lang]}</AppText>
        </Pressable>
      </View>)}
    </>}
    {tab==='vocabulary'&&vocabulary}
    {tab!=='practice'&&<AdaptiveBanner placement={entry.kind}/>}
    {tab==='practice'&&practice}
  </>;
}

const styles=StyleSheet.create({
  hero:{marginHorizontal:-14,marginTop:-14,backgroundColor:paper},
  caption:{marginTop:-16,borderTopLeftRadius:22,borderTopRightRadius:22,backgroundColor:paper,paddingHorizontal:18,paddingTop:11,gap:3},
  title:{fontSize:24,lineHeight:30,color:green},
  meta:{flexDirection:'row',alignItems:'center',gap:9,flexWrap:'wrap',marginVertical:5},
  level:{borderRadius:12,paddingHorizontal:12,backgroundColor:'#F5D58E',color:green,overflow:'hidden'},
  tabs:{flexDirection:'row',borderBottomWidth:1,borderColor:'#DEC9A0',paddingHorizontal:4},
  tab:{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:9,gap:4,borderBottomWidth:3,borderColor:'transparent'},
  selected:{backgroundColor:'#F4E8CB',borderTopLeftRadius:15,borderTopRightRadius:15,borderColor:green},
  focus:{backgroundColor:paper,borderRadius:20,borderWidth:1,borderColor:'#DCC499',padding:12,gap:7,elevation:2,shadowColor:'#866232'},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  rail:{height:4,borderRadius:2,overflow:'hidden',backgroundColor:'#E9DAB9'},
  sentence:{fontSize:22,lineHeight:30,color:green,marginTop:5},
  nav:{flex:1,minHeight:46,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,borderRadius:23,borderWidth:1,borderColor:'#CDA565'},
  next:{backgroundColor:green,borderColor:green},
  line:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,paddingHorizontal:6,borderBottomWidth:1,borderColor:'#E2D3B4'},
});
