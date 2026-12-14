import { type ComponentRef, memo, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Languages from 'lucide-react-native/icons/languages';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { AppText, GermanText } from '@/components/ui';
import { type Transcript, verifiedSentences } from '@/features/curriculum/transcript';
import { useLanguageStore } from '@/stores/languageStore';
import { engineLabels } from './engineLabels';
import { C } from './ModuleKit';

function Bar({height, moving}:{height:number; moving:boolean}) {
  const scale = useSharedValue(1);
  useEffect(()=>{
    scale.value = moving ? withRepeat(withTiming(0.3,{duration:180+height*9}),-1,true) : 1;
    return ()=>cancelAnimation(scale);
  },[moving,height,scale]);
  const style=useAnimatedStyle(()=>({transform:[{scaleY:scale.value}]}));
  return <Animated.View style={[s.bar,{height},style]}/>;
}

type Props = {
  source: Transcript;
  active: number;
  playing: boolean;
  onSeek: (seconds:number)=>void;
};
export const SynchronizedTranscript = memo(function SynchronizedTranscript({source,active,playing,onSeek}:Props){
  const lang=useLanguageStore(state=>state.language);
  const ui=engineLabels[lang];
  const cues=verifiedSentences(source);
  const [size,resize]=useState(19);
  const [translated,translate]=useState(false);
  // Lines whose translation was opened one at a time.
  const [opened,open]=useState<ReadonlySet<number>>(new Set());
  const flip=(i:number)=>open(current=>{const next=new Set(current); if(!next.delete(i))next.add(i); return next;});
  const [auto,setAuto]=useState(true);
  const [held,hold]=useState(false);
  const reduced=useReducedMotion();
  // A finger scroll pauses following only for a moment, then the text catches up with the voice.
  const [dragging,drag]=useState(false);
  useEffect(()=>{
    if(!held||dragging) return;
    const timer=setTimeout(()=>hold(false),2500);
    return ()=>clearTimeout(timer);
  },[held,dragging]);
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null);
  const layout=useRef(new Map<number,number>());
  const height=Math.round(Math.min(440,useWindowDimensions().height*0.41));
  const follow=useCallback(()=>{
    const y=layout.current.get(active);
    if(auto && !held && active>=0 && y!==undefined)
      scroll.current?.scrollTo({y:Math.max(0,y-height*0.18),animated:!reduced});
  },[active,auto,held,height,reduced]);
  useEffect(()=>{follow();},[follow]);
  const font={fontSize:size,lineHeight:Math.round(size*1.55)};
  const sub={fontSize:size-2,lineHeight:Math.round(size*1.5)};
  const aligned=cues?.every(c=>!!c[lang]);
  const button=(label:string,press:()=>void,selected=false,caption=label,disabled=false)=>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected,disabled}}
      disabled={disabled} onPress={press} style={[s.button,selected&&s.on,disabled&&s.dim]}>
      <AppText center variant="small" style={{color:selected?C.paper:C.green}}>{caption}</AppText>
    </Pressable>;
  return <View style={{gap:10,direction:lang==='ar'?'rtl':'ltr'}}>
    <View style={s.tools}>
      {button(ui.smallerText,()=>resize(size-2),false,'A−',size<=15)}
      {button(ui.largerText,()=>resize(size+2),false,'A+',size>=29)}
      <Pressable accessibilityRole="button" accessibilityLabel={translated?ui.hideTranscriptTranslation:ui.showTranscriptTranslation}
        accessibilityState={{selected:translated}} onPress={()=>{translate(!translated);open(new Set());}}
        style={[s.button,s.center,translated&&s.on]}>
        <Languages color={translated?C.paper:C.green} size={22}/>
      </Pressable>
      {!!cues && button(ui.autoScroll,()=>{if(!(auto&&held))setAuto(!auto); hold(false);},auto)}
    </View>
    {cues ? <ScrollView ref={scroll} nestedScrollEnabled style={[s.paper,{maxHeight:height}]}
      onScrollBeginDrag={()=>{drag(true); if(auto)hold(true);}} onScrollEndDrag={()=>drag(false)}
      onMomentumScrollBegin={()=>drag(true)} onMomentumScrollEnd={()=>drag(false)} contentContainerStyle={{padding:6}}>
      {cues.map((c,i)=>{
        const on=i===active;
        const shown=!!c[lang]&&(translated||opened.has(i));
        return <View key={c.id??c.start} onLayout={event=>{
          layout.current.set(i,event.nativeEvent.layout.y);
          if(on) follow();
        }} style={[s.line,on&&s.active]}>
          <Pressable onPress={()=>{hold(false); onSeek(c.start);}} accessibilityRole="button" accessibilityHint={ui.seekSentence}
            accessibilityState={{selected:on}} style={{flex:1,gap:4}}>
            {!!(c.speaker||c.speakerId)&&<GermanText variant="caption" style={{color:C.wine}}>{c.speaker||c.speakerId}</GermanText>}
            <GermanText editorial style={[font,{color:on?'#103C29':C.ink,textAlign:'left',writingDirection:'ltr'}]}>{c.de}</GermanText>
            {shown&&<AppText style={sub}>{c[lang]}</AppText>}
          </Pressable>
          <View style={s.wave} accessible={false}>
            {on && [9,18,25,14,8].map(h=><Bar key={h} height={h} moving={playing&&!reduced}/>)}
          </View>
          {!!c[lang]&&!translated&&<Pressable accessibilityRole="button"
            accessibilityLabel={shown?ui.hideTranscriptTranslation:ui.showTranscriptTranslation}
            accessibilityState={{expanded:shown}} onPress={()=>flip(i)} style={[s.reveal,shown&&s.on]}>
            <Languages color={shown?C.paper:C.green} size={18}/>
          </Pressable>}
        </View>;
      })}
    </ScrollView> : <GermanText style={[s.paper,font,{padding:14}]}>{source.text.de}</GermanText>}
    {translated&&!aligned&&<AppText style={[s.paper,sub,{padding:14}]}>{source.text[lang]}</AppText>}
  </View>;
});
const s=StyleSheet.create({
  tools:{flexDirection:'row',flexWrap:'wrap',gap:6},
  button:{minHeight:46,minWidth:46,paddingHorizontal:10,paddingVertical:6,justifyContent:'center',borderWidth:1,borderColor:C.line,borderRadius:23,backgroundColor:C.paper},
  on:{backgroundColor:C.green,borderColor:C.green},dim:{opacity:0.5},center:{alignItems:'center'},
  reveal:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center'},
  paper:{backgroundColor:C.paper,borderColor:C.line,borderWidth:1,borderRadius:18},
  line:{flexDirection:'row',alignItems:'center',minHeight:54,padding:12,gap:6,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.line},
  active:{borderRadius:14,backgroundColor:'#DFEAD5'},
  wave:{width:24,gap:2,flexDirection:'row',alignItems:'center'},
  bar:{backgroundColor:C.green,width:3,borderRadius:2},
});
