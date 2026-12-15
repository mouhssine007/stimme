import { useCallback, useMemo, useState } from 'react';
import { View, Pressable, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Image } from 'expo-image';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { AppText, GermanText, Icon } from '@/components/ui';
import { discoveryRows } from '@/features/home/discovery';
import { keyOf } from '@/schemas/libraries';
import { useLibraries, refreshLibrary } from '@/stores/libraryStore';
import { readRecord } from '@/repositories/learningRecords';
import { requestAccess } from '@/components/ads/access';
import { s, green, useCopy } from './LibraryKit';

// Only illustration windows from the approved board. Text, badges and actions are native.
const windows = {
  storyCard:[45,930,244,170], podcastCard:[350,930,240,164], shadowCard:[658,930,238,163],
  timer:[305,674,145,150], calendar:[42,1305,118,99], crest:[420,20,104,53],
} as const;
export function HomeArt({name,width}:{name:keyof typeof windows; width:number}) {
  const [x,y,w,h]=windows[name];
  const scale=width/w;
  return <View pointerEvents="none" style={{direction:'ltr',width,height:h*scale,overflow:'hidden'}}>
    <Image source={require('../../../assets/illustrations/home-board.png')} accessible={false}
      contentFit="fill" cachePolicy="memory" style={{position:'absolute',start:-x*scale,top:-y*scale,width:941*scale,height:1670*scale}}/>
  </View>;
}

function NewBadge({id}:{id:string}) {
  const db=useSQLiteContext();
  const {t}=useTranslation();
  const mark=useLibraries(state=>state.marks[id]);
  const [fresh,set]=useState(false);
  useFocusEffect(useCallback(()=>{
    let live=true;
    readRecord(db,'discovery:viewed:'+id,false).then(seen=>{if(live)set(!seen)}).catch(()=>set(false));
    return ()=>{live=false;set(false)};
  },[id,db]));
  if (!fresh || mark?.chapter || mark?.seconds || mark?.done?.length || mark?.saved) return null;
  return <View style={{position:'absolute',top:6,start:6,borderRadius:14,backgroundColor:'#A7331C',paddingHorizontal:7}}>
    <AppText variant="caption" style={{color:'#FFF9E9',fontSize:11,lineHeight:18}}>✦ {t('home.newBadge')}</AppText>
  </View>;
}

export function HomeDiscovery({retry}:{retry:()=>void}) {
  const collections=useLibraries(state=>state.collections);
  const busy=useLibraries(state=>state.busy);
  const errors=useLibraries(state=>state.errors);
  const [stories,podcasts,,practice]=useMemo(()=>discoveryRows(collections),[collections]);
  const router=useRouter(), db=useSQLiteContext();
  const {t}=useTranslation(),copy=useCopy();
  const {width,fontScale}=useWindowDimensions();
  const artWidth=Math.min(119,(width-40)/3-14);
  const cards=[
    {name:'storyCard',row:stories,stream:'stories'},
    {name:'podcastCard',row:podcasts,stream:'podcasts'},
    {name:'shadowCard',row:practice,stream:'shadowing'},
  ] as const;
  return <View style={{flexDirection:'row',alignItems:'stretch',marginHorizontal:10,marginVertical:10,gap:8}}>
    {cards.map(({name,row,stream})=>{
      const item=row.items.find(e=>e.kind==='stories'||e.kind==='podcasts'||'lines' in e);
      const failed=!item && (errors[stream] || (stream==='shadowing' && errors.conversations));
      const pending=busy[stream] || (stream==='shadowing' && busy.conversations);
      const open=()=>{
        if(failed) return retry();
        if(item && ('wordIds' in item ? item.wordIds.length : 'chapters' in item && item.chapters.some(c=>c.wordIds.length)))
          void refreshLibrary(db,'vocabulary',false);
        const go=()=>router.navigate({pathname:row.route,params:{visit:String(Date.now()),filter:row.filter,item:item?keyOf(item):''}});
        if(item)requestAccess(db,t,item,go);else go();
      };
      return <Pressable key={name} accessibilityRole="button" onPress={open}
        style={({pressed})=>[s.card,{flex:1,padding:6,paddingTop:18,gap:3,borderRadius:16,borderColor:'#DFB977',
          backgroundColor:pressed?'#F9E4B8':'#FFF5DF',boxShadow:'0 3px 4px #88551B22'}]}>
        <View style={{alignItems:'center'}}><HomeArt name={name} width={artWidth}/></View>
        <AppText variant="headline" numberOfLines={fontScale>1.2?2:1} adjustsFontSizeToFit style={{fontSize:17,lineHeight:22,color:green}}>
          {t('home.'+name)}
        </AppText>
        <View style={{flexDirection:'row',alignItems:'center',gap:1}}>
          <View style={{flex:1}}>
            {item ? <GermanText variant="small" numberOfLines={3} style={{fontSize:13,lineHeight:17,color:green}}>{item.title}</GermanText>
              : <AppText variant="caption">{pending?copy.t.loading:failed?copy.t.retry:copy.t.empty}</AppText>}
          </View>
          {width>=355 && fontScale<=1.15 && <View style={{backgroundColor:'#FFEAC1',borderRadius:12,padding:2}}>
            <Icon icon={ChevronRight} size="sm" color={green} directional/>
          </View>}
        </View>
        {item && <NewBadge key={keyOf(item)} id={keyOf(item)}/>}
      </Pressable>
    })}
  </View>;
}
