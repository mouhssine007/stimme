import {PrivacyOptions} from '@/components/ads/PrivacyOptions';
import { useCallback, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Share, StyleSheet, Switch, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Settings from 'lucide-react-native/icons/settings';
import Pencil from 'lucide-react-native/icons/pencil';
import Book from 'lucide-react-native/icons/book-open';
import Layers from 'lucide-react-native/icons/layers';
import Headphones from 'lucide-react-native/icons/headphones';
import Cards from 'lucide-react-native/icons/book-marked';
import Clock from 'lucide-react-native/icons/clock';
import Target from 'lucide-react-native/icons/target';
import Voice from 'lucide-react-native/icons/audio-lines';
import Languages from 'lucide-react-native/icons/languages';
import Shield from 'lucide-react-native/icons/shield-check';
import Info from 'lucide-react-native/icons/info';
import Send from 'lucide-react-native/icons/share-2';
import Arrow from 'lucide-react-native/icons/arrow-left';
import Chevron from 'lucide-react-native/icons/chevron-right';
import Down from 'lucide-react-native/icons/chevron-down';
import { AppText, GermanText, Icon, LanguageSelector, TextField } from '@/components/ui';
import { ProfileGate } from '@/components/journey/ProfileGate';
import { A1_TOTAL_DAYS, units, weekOfDay } from '@/features/curriculum/framework';
import { DAILY_GOALS, type Preferences } from '@/features/onboarding/preferences';
import { useLearnerStats } from '@/hooks/useLearnerStats';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { useCurriculumStore } from '@/stores/curriculumStore';
import { useLibraries } from '@/stores/libraryStore';
import { profileStats } from '@/repositories/profileStats';
import { colors, shadows } from '@/theme';

const green='#10392B', cream='#FFF5DE', gold='#966812';
const version=Constants.expoConfig?.version ?? require('../../app.json').expo.version;
type Panel='name'|'fritz'|'language'|'privacy'|'about'|'share';

export default function Profile() {
  const {t,i18n}=useTranslation();
  const {width,fontScale}=useWindowDimensions();
  const inset=useSafeAreaInsets();
  const prefs=usePreferencesStore(s=>s.prefs);
  const update=usePreferencesStore(s=>s.update);
  const manifest=useCurriculumStore(s=>s.manifest);
  const stats=useLearnerStats();
  const db=useSQLiteContext();
  const [extra,setExtra]=useState<Awaited<ReturnType<typeof profileStats>>>();
  const [settings,setSettings]=useState(false);
  const [panel,setPanel]=useState<Panel>();
  const [hint,setHint]=useState(false);
  const [name,setName]=useState('');
  const [error,setError]=useState('');
  const [writing,setWriting]=useState(false);
  const navigate=useCallback((next:boolean,edit=false)=>{
    setSettings(next);
    setName(prefs.learnerName??'');
    setPanel(edit?'name':undefined);
    setError('');
  },[prefs.learnerName]);
  useFocusEffect(useCallback(()=>{
    let live=true;
    void profileStats(db,useLibraries.getState().collections.stories)
      .then(result=>{if(live)setExtra(result)}).catch(()=>{if(live)setExtra(undefined)});
    return ()=>{live=false};
  },[db]));
  useFocusEffect(useCallback(()=>{
    if(!settings)return;
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{navigate(false);return true});
    return ()=>listener.remove();
  },[settings,navigate]));
  async function save(patch:Partial<Preferences>) {
    if(writing)return;
    setWriting(true);
    setError('');
    try{
      await update(patch);
      if('learnerName' in patch)setPanel(undefined);
    }catch{
      await usePreferencesStore.getState().hydrate(db).catch(()=>undefined);
      setError('profile.error');
    }finally{setWriting(false)}
  }
  const days=A1_TOTAL_DAYS;
  const completed=new Set(stats?.completedLessonIds);
  const count=manifest && stats ? manifest.lessons.filter(l=>completed.has(l.id)).length : stats?.completedLessons;
  const pct=count===undefined?undefined:Math.min(100,Math.round(count*100/days));
  const week=weekOfDay(Math.min(days,(count??0)+1));
  const minutes=extra?.seconds===undefined?undefined:Math.floor(extra.seconds/60);
  const time=minutes===undefined?'—':minutes<60?t('profile.minutes',{value:minutes}):t('profile.hours',{value:Math.round(minutes/6)/10});
  const metrics=[
    [Book,'statLessons',count],[Layers,'stories',extra?.stories],
    [Headphones,'podcasts',extra?.podcasts],[Cards,'statWords',extra?.words],
  ] as const;
  const rows=[
    ['name',Pencil,'edit',prefs.learnerName],['fritz',Voice,'fritz'],
    ['language',Languages,'language',t('language.'+(i18n.language==='ar'?'ar':'en'))],
    ['privacy',Shield,'privacy'],['share',Send,'share'],['about',Info,'about',t('profile.version',{value:version})],
  ] as const;
  const large=fontScale>1.18||width<345;
  const slots=large?'46%':'22%';
  return <View style={{flex:1,backgroundColor:cream,paddingTop:inset.top}}>
    <ScrollView key={settings?'settings':'profile'} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      contentContainerStyle={{flexGrow:1,backgroundColor:green}}>
      <View style={{overflow:'hidden',minHeight:settings?68:Math.min(160,width*.35),justifyContent:'space-between'}}>
        {!settings&&<>
          <Image source={require('../../assets/illustrations/heidelberg/home-hero.webp')} style={StyleSheet.absoluteFill} contentPosition="right center"/>
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
            <Defs><LinearGradient id="profile" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={green}/><Stop offset="39%" stopColor={green} stopOpacity=".82"/>
              <Stop offset="75%" stopColor={green} stopOpacity=".12"/><Stop offset="100%" stopColor={green}/>
            </LinearGradient></Defs>
            <Rect width="100%" height="100%" fill="url(#profile)"/>
          </Svg>
        </>}
        <View style={{alignItems:'center',paddingHorizontal:46,paddingVertical:6,backgroundColor:'#0B352A80'}}>
          <GermanText center variant="headline" style={{color:cream,letterSpacing:2,fontSize:23}}>STIMME</GermanText>
          <AppText center variant="small" style={s.light}>{t(settings?'profile.preferencesTitle':'profile.brand')}</AppText>
        </View>
        <Pressable style={[s.action,{position:'absolute',top:4,...(settings?{start:8}:{end:8})}]}
          accessibilityRole="button" accessibilityLabel={t(settings?'profile.back':'profile.preferencesTitle')} onPress={()=>navigate(!settings)}>
          <Icon icon={settings?Arrow:Settings} color={cream} directional={settings}/>
        </Pressable>
        {!settings&&<AppText variant="display" style={s.title}>{t('profile.title')}</AppText>}
      </View>
      {!settings?<><View style={[s.row,{paddingHorizontal:17,paddingBottom:10}]}>
        <ProfileGate size={Math.min(width*.27,118)}/>
        <View style={{flex:1,gap:3}}>
          <AppText variant="headline" style={[s.light,{fontSize:22}]}>{prefs.learnerName||t('profile.guest')}</AppText>
          <AppText variant="small" style={s.light}>{t('profile.role')}</AppText>
          <View style={[s.row,{alignSelf:'flex-start',borderRadius:19,backgroundColor:'#28513C',paddingEnd:9,gap:6}]}>
            <GermanText variant="small" style={s.level}>{manifest?.level??'A1'}</GermanText>
            <AppText style={[s.light,{flexShrink:1}]} variant="small">{t('profile.level')}</AppText>
          </View>
        </View>
        <Pressable accessibilityLabel={t('profile.edit')} accessibilityRole="button" style={s.action} onPress={()=>navigate(true,true)}>
          <Pencil size={21} color={cream}/>
        </Pressable>
      </View>
      <View style={s.sheet}>
        <View style={s.card}>
          <View style={[s.row,{justifyContent:'space-between',flexWrap:'wrap'}]}>
            <AppText variant="headline" style={s.heading}>{t('profile.statsTitle')}</AppText>
            {count!==undefined&&<AppText variant="small">{t('profile.week',{week,total:units.length})}</AppText>}
          </View>
          <View style={s.row}>
            <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{min:0,max:100,now:pct}}>
              <View style={{backgroundColor:green,height:10,width:(pct??0)+'%' as `${number}%`}}/>
            </View>
            <AppText variant="label">{pct===undefined?'…':pct+'%'}</AppText>
          </View>
        </View>
        <View style={s.grid}>
          {metrics.map(([Glyph,label,value])=><View key={label} style={[s.card,{flexBasis:slots,flexGrow:1,alignItems:'center',gap:0,paddingHorizontal:2}]}>
            <Glyph size={21} color={green}/>
            <AppText center variant="headline" style={{fontSize:21}}>{value??'—'}</AppText>
            <AppText center variant="caption">{t('profile.'+label)}</AppText>
          </View>)}
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{expanded:hint}} accessibilityHint={t('profile.info')} style={s.card} onPress={()=>setHint(!hint)}>
          <View style={s.row}><Clock color={green} size={20}/><AppText variant="label" style={{flex:1}}>{t('profile.time')}</AppText>
            <AppText>{time}</AppText><Info size={18} color={gold}/></View>
          {hint&&<AppText variant="small">{t('profile.statsHint')}</AppText>}
        </Pressable>
        <View style={s.card}>
          <View style={s.row}><Target size={28} color={gold}/><View style={{flex:1}}>
            <AppText variant="headline" style={s.heading}>{t('profile.dailyGoal')}</AppText>
            <AppText variant="caption">{t('profile.habit')}</AppText>
          </View></View>
          <View style={s.grid} accessibilityRole="radiogroup" accessibilityLabel={t('profile.goalLabel')}>
            {DAILY_GOALS.map(g=>g==='flexible'?null:<Pressable key={g} accessibilityRole="radio" disabled={writing}
              accessibilityState={{selected:prefs.dailyGoal===g}} onPress={()=>void save({dailyGoal:g})}
              style={[s.goal,{flexBasis:slots},prefs.dailyGoal===g&&s.active]}>
              <AppText center variant="small" style={prefs.dailyGoal===g?s.light:undefined}>{t('profile.minutes',{value:g})}</AppText>
            </Pressable>)}
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={()=>navigate(true)} style={[s.row,s.card]}>
          <Settings color={gold} size={21}/><AppText variant="headline" style={[s.heading,{flex:1}]}>{t('profile.preferencesTitle')}</AppText>
          <Icon icon={Chevron} directional color={green}/>
        </Pressable>
        {!!error&&<AppText tone="danger">{t(error)}</AppText>}
      </View></>:<View style={{flex:1,gap:9,padding:12}}>
        {rows.map(([id,Glyph,label,value])=><View key={id} style={s.card}>
          <Pressable accessibilityRole="button" accessibilityState={id==='share'?{}:{expanded:panel===id}} style={[s.row,{minHeight:37}]}
            onPress={()=>{
              setError('');
              if(id==='share'){
                void Share.share({message:t('profile.message')}).catch(()=>setError('profile.shareError'));
                return;
              }
              if(id==='name')setName(prefs.learnerName??'');
              setPanel(panel===id?undefined:id);
            }}>
            <Glyph size={24} color={id==='share'||id==='about'?gold:green}/>
            <View style={{flex:1}}>
              <AppText variant="headline" style={s.heading}>{t('profile.'+label)}</AppText>
              {!!value&&<AppText variant="small">{value}</AppText>}
            </View>
            {panel===id?<Down size={21} color={green}/>:<Icon icon={Chevron} directional color={green}/>}
          </Pressable>
          {panel===id&&id==='name'&&<>
            <TextField label={t('profile.nameLabel')} value={name} onChangeText={setName} maxLength={40} autoCapitalize="words"/>
            <Pressable accessibilityRole="button" disabled={writing} style={[s.goal,{backgroundColor:green}]} onPress={()=>void save({learnerName:name.trim()||null})}>
              <AppText center style={s.light}>{t('actions.save')}</AppText>
            </Pressable>
          </>}
          {panel===id&&id==='language'&&<LanguageSelector/>}
          {panel===id&&id==='fritz'&&(['companionEnabled','fritzVoiceEnabled'] as const).map(key=>{
            const voice=key==='fritzVoiceEnabled';
            const text=t(voice?'profile.fritzVoice':'profile.companion');
            return <View key={key} style={s.row}>
              <AppText style={{flex:1}}>{text}</AppText>
              <Switch accessibilityLabel={text} disabled={writing||(voice&&!prefs.companionEnabled)}
                trackColor={{true:green,false:colors.border}} thumbColor={cream}
                value={prefs[key]} onValueChange={v=>void save({[key]:v})}/>
            </View>
          })}
          {panel===id&&id==='privacy'&&<><AppText>{t('profile.guestNote')}</AppText><PrivacyOptions/></>}
          {panel===id&&id==='about'&&<AppText>{t('profile.aboutText',{days,weeks:units.length})}</AppText>}
        </View>)}
        {!!error&&<AppText style={s.light}>{t(error)}</AppText>}
        <View style={{alignSelf:'center',marginVertical:6}}><ProfileGate size={74}/></View>
      </View>}
    </ScrollView>
  </View>;
}

const s=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:10},
  grid:{flexDirection:'row',flexWrap:'wrap',gap:6},
  action:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},
  light:{color:cream},
  title:{alignSelf:'flex-start',paddingHorizontal:17,paddingVertical:6,margin:10,borderRadius:24,overflow:'hidden',backgroundColor:'#113929ED',color:cream,fontSize:25,lineHeight:31},
  level:{paddingHorizontal:12,paddingVertical:3,borderRadius:20,overflow:'hidden',backgroundColor:'#966712',color:cream},
  sheet:{backgroundColor:'#F8EEDB',borderTopLeftRadius:26,borderTopRightRadius:26,padding:10,gap:7,flexGrow:1},
  card:{backgroundColor:'#FFF7E7',borderColor:'#E2CDA8',borderWidth:1,borderRadius:15,padding:9,gap:6,...shadows.card},
  heading:{color:green,fontSize:18,lineHeight:25},
  track:{height:10,borderRadius:10,backgroundColor:'#E5D8BC',flex:1,overflow:'hidden'},
  goal:{flexGrow:1,justifyContent:'center',borderWidth:1,borderRadius:11,minHeight:44,borderColor:'#DBC195'},
  active:{backgroundColor:'#885D0E',borderColor:'#B18A39'},
});
