import {Alert} from 'react-native'
import type {SQLiteDatabase} from 'expo-sqlite'
import type {TFunction} from 'i18next'
import type {Entry} from '@/schemas/libraries'
import {VoiceManager} from '@/features/fritz/VoiceManager'
import {enabled,prepareReward,sdk,unlock,useAds} from './manager'
import {RewardEntitlementService} from './policy'

/** Standalone content that needs the 24 hour rewarded unlock. Curriculum activities are never gated. */
export type Gated=Extract<Entry,{kind:'stories'|'podcasts'|'conversations'|'shadowing'}>
// Without an ad SDK (for example a test APK with no live ad IDs) nothing could ever be unlocked, so nothing is locked.
export const gated=(e:Entry):e is Gated=>enabled.rewarded&&!!sdk&&(e.kind==='stories'||'lines' in e||e.kind==='podcasts'&&e.format==='podcast')

let version=0
export const snapshot=()=>version
let asking=false
const listeners=new Set<()=>void>()
export const subscribe=(l:()=>void)=>{listeners.add(l);return ()=>{listeners.delete(l)}}
const notify=()=>{version++;listeners.forEach(l=>l())}
export const valid=(g:{at:number,expires:number}|null)=>!!g&&g.at<=Date.now()&&g.expires>Date.now()

/** Resolves true once the rewarded ad is loaded, false if its load fails or takes too long. */
function rewardLoaded(timeout=10000){
 return new Promise<boolean>(resolve=>{
 let unsubscribe=()=>{},timer:ReturnType<typeof setTimeout>|undefined
 const check=(expired=false)=>{
 const {ready,reward}=useAds.getState()
 if(reward!=='loaded'&&ready&&reward==='loading'&&!expired)return
 unsubscribe();clearTimeout(timer);resolve(reward==='loaded')
 }
 unsubscribe=useAds.subscribe(()=>check())
 timer=setTimeout(()=>check(true),timeout)
 check()
 })
}

/**
 * The single access check for every way into standalone content (library cards, play buttons,
 * Home shortcuts, episode steppers). Runs `proceed` immediately when the content is free or still
 * unlocked; otherwise asks for the rewarded ad first and only then lets the caller navigate.
 */
export function requestAccess(db:SQLiteDatabase,t:TFunction,e:Entry,proceed:()=>void){
 if(!gated(e)){proceed();return}
 if(asking)return
 asking=true
 const done=()=>{asking=false}
 void new RewardEntitlementService(db).read(e.kind,e.id).catch(()=>null).then(g=>{
 if(valid(g)){done();proceed();return}
 if(!useAds.getState().ready){done();Alert.alert(t('ads.failed'));return}
 // Loads a new ad when the last one failed, was used or went stale; a fresh one is kept.
 prepareReward(e.kind)
 Alert.alert(e.title,t('ads.offer'),[
 {text:t('ads.back'),style:'cancel',onPress:done},
 {text:t('ads.watch'),onPress:()=>{
 // The offer dialog still holds window focus for a moment after the button is pressed.
 void rewardLoaded().then(async loaded=>{
 const ok=loaded&&await VoiceManager.whenAvailable()
 const started=ok&&unlock(e.kind,e.id,expires=>{
 done()
 if(expires>Date.now()){notify();proceed()}
 else if(!expires)Alert.alert(t('ads.failed'))
 })
 if(!started){done();Alert.alert(t('ads.failed'))}
 })
 }}],{cancelable:true,onDismiss:done})
 })
}

