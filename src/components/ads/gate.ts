import {Alert} from 'react-native'
import type {SQLiteDatabase} from 'expo-sqlite'
import type {TFunction} from 'i18next'
import type {Entry} from '@/schemas/libraries'
import {VoiceManager} from '@/features/fritz/VoiceManager'
import {enabled,prepareReward,unlock,useAds} from './manager'
import {RewardEntitlementService} from './policy'

/** Standalone content that needs the 24 hour rewarded unlock. Curriculum activities are never gated. */
export type Gated=Extract<Entry,{kind:'stories'|'podcasts'|'conversations'|'shadowing'}>
export const gated=(e:Entry):e is Gated=>enabled.rewarded&&(e.kind==='stories'||'lines' in e||e.kind==='podcasts'&&e.format==='podcast')

let version=0
export const snapshot=()=>version
let asking=false
const listeners=new Set<()=>void>()
export const subscribe=(l:()=>void)=>{listeners.add(l);return ()=>{listeners.delete(l)}}
const notify=()=>{version++;listeners.forEach(l=>l())}
export const valid=(g:{at:number,expires:number}|null)=>!!g&&g.at<=Date.now()&&g.expires>Date.now()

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
 const ads=useAds.getState()
 if(!ads.ready||ads.reward!=='loaded'){
 done()
 prepareReward(e.kind)
 Alert.alert(t(ads.ready&&ads.reward!=='failed'?'ads.loading':'ads.failed'))
 return
 }
 Alert.alert(e.title,t('ads.offer'),[
 {text:t('ads.back'),style:'cancel',onPress:done},
 {text:t('ads.watch'),onPress:()=>{
 // The offer dialog still holds window focus for a moment after the button is pressed.
 void VoiceManager.whenAvailable().then(ok=>{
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

