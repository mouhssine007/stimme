import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {ActivityIndicator,View,type ViewStyle} from 'react-native'
import Lock from 'lucide-react-native/icons/lock'
import Unlock from 'lucide-react-native/icons/lock-open'
import {useSQLiteContext} from 'expo-sqlite'
import {useFocusEffect} from 'expo-router'
import {useTranslation} from 'react-i18next'
import {AppText} from '@/components/ui'
import {green,paper} from '@/components/journey/LibraryKit'
import type {Entry} from '@/schemas/libraries'
import {prepareReward,useAds,track} from './manager'
import {gated,subscribe,snapshot,valid,requestAccess} from './gate'
import {RewardEntitlementService} from './policy'

export {gated,requestAccess}
export type {Gated} from './gate'

/** Lock or unlock badge for a cover. Renders nothing for free content. */
export function LockBadge({entry,compact,style}:{entry:Entry,compact?:boolean,style?:ViewStyle}){
 const db=useSQLiteContext(),{t}=useTranslation()
 const on=gated(entry),kind=entry.kind,id=entry.id
 const [until,set]=useState<number>()
 const [now,tick]=useState(Date.now)
 const stamp=useSyncExternalStore(subscribe,snapshot)
 const ready=useAds(s=>s.ready&&s.foreground&&!s.busy)
 const focused=useRef(false)
 useFocusEffect(useCallback(()=>{
 if(!on)return
 let alive=true
 focused.current=true
 void new RewardEntitlementService(db).read(kind,id).then(g=>{if(alive)set(valid(g)?g!.expires:0)}).catch(()=>{if(alive)set(0)})
 return ()=>{alive=false;focused.current=false}
 // eslint-disable-next-line react-hooks/exhaustive-deps -- `stamp` re-reads the grant after a reward is earned
 },[db,kind,id,on,stamp]))
 useEffect(()=>{
 if(!until)return
 const clock=setInterval(()=>tick(Date.now()),60000)
 const timer=setTimeout(()=>{set(0);track('rewarded',kind,'expired')},Math.max(0,until-Date.now()))
 return ()=>{clearInterval(clock);clearTimeout(timer)}
 },[until,kind])
 useEffect(()=>{if(on&&focused.current&&ready&&until===0)prepareReward(kind)},[on,ready,until,kind])
 if(!on)return null
 const unlocked=!!until&&until>now
 const Icon=unlocked?Unlock:Lock
 const mins=unlocked?Math.max(0,Math.ceil((until-now)/60000)):0
 const label=t(unlocked?'ads.unlocked':'ads.locked')+(mins?' · ⁦'+Math.floor(mins/60)+':'+String(mins%60).padStart(2,'0')+'⁩':'')
 return <View pointerEvents="none" accessible accessibilityLabel={label} style={[{position:'absolute',start:6,bottom:6,backgroundColor:unlocked?green:'#392608',borderColor:'#dfbb72',borderWidth:1,borderRadius:16,paddingHorizontal:7,paddingVertical:4,flexDirection:'row',alignItems:'center',gap:4,maxWidth:'92%'},style]}>
 {until===undefined?<ActivityIndicator size="small" color={paper}/>:<><Icon size={14} color="#ffdc8c"/>{!compact&&<AppText variant="caption" style={{color:paper,flexShrink:1}}>{label}</AppText>}</>}
 </View>
}
