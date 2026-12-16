import {AppState,Platform,TurboModuleRegistry} from 'react-native'
import Constants from 'expo-constants'
import {useEffect} from 'react'
import {usePathname} from 'expo-router'
import {useSQLiteContext,type SQLiteDatabase} from 'expo-sqlite'
import {create} from 'zustand'
import {VoiceManager} from '@/features/fritz/VoiceManager'
import {usePreferencesStore} from '@/stores/preferencesStore'
import {readRecord,writeRecord} from '@/repositories/learningRecords'
import {localDateKey} from '@/features/onboarding/preferences'
import {initial,eligible,hour,RewardEntitlementService} from './policy'
import type {AppOpenAd,InterstitialAd,RewardedAd} from 'react-native-google-mobile-ads'

const config=Constants.expoConfig?.extra?.ads
const allowed=__DEV__||config?.live===true&&config.platform===Platform.OS.toUpperCase()
// Older development clients and Expo Go have no native ad bindings.
export const sdk:typeof import('react-native-google-mobile-ads')|undefined=allowed&&TurboModuleRegistry.get('RNGoogleMobileAdsModule')?
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('react-native-google-mobile-ads'):undefined
const ids=sdk?.TestIds
export const units=__DEV__?{banner:ids?.ADAPTIVE_BANNER,native:ids?.NATIVE,interstitial:ids?.INTERSTITIAL,rewarded:ids?.REWARDED,appOpen:ids?.APP_OPEN}:config?.units
export const enabled={banner:true,native:true,interstitial:true,rewarded:true,appOpen:true}
// Personalization follows the user's UMP consent; the SDK applies it, so no override here.
export const request={}
type Kind='appOpen'|'interstitial'|'rewarded'
type Slot={ad:InterstitialAd|AppOpenAd|RewardedAd,at:number,placement:string,earned?:()=>void,closed?:(ok:boolean)=>void}
export const useAds=create(()=>({ready:false,privacy:false,busy:false,foreground:AppState.currentState==='active',reward:'idle' as 'idle'|'loading'|'loaded'|'failed'}))
const set=useAds.setState
const slots=new Map<Kind,Slot>()
let db:SQLiteDatabase,grants:RewardEntitlementService,caps={...initial},online=false,consent=false,started=false,checking=false,active:Slot|undefined
let init:Promise<unknown>|undefined
let events:Record<string,number>={}
let writes=Promise.resolve()
function save(key:string,data:object){
 const snapshot={...data}
 writes=writes.then(()=>writeRecord(db,'ads:'+key,snapshot)).catch(()=>{})
}
export function track(format:string,placement:string,event:string){
 if(!started)return
 const key=[format,placement,event].join('.')
 events[key]=(events[key]||0)+1
 save('events',events)
}
function day(){return localDateKey(new Date())}
export function action(){if(started&&caps.actions<2){caps.actions++;save('caps',caps)}}
function discard(k:Kind){
 const slot=slots.get(k)
 if(!slot)return
 slots.delete(k)
 slot.ad.destroy()
 if(k==='rewarded')set({reward:'idle'})
}
function preload(k:Kind,placement:string){
 if(!sdk||!enabled[k]||!useAds.getState().ready||active||checking||!useAds.getState().foreground)return
 const prev=slots.get(k)
 if(prev&&Date.now()-prev.at<(k==='appOpen'?4:1)*hour)return
 discard(k)
 const {AdEventType:A,RewardedAdEventType:R}=sdk
 if(k==='rewarded')set({reward:'loading'})
 track(k,placement,'requested')
 try{
 const ad=k==='rewarded'?sdk.RewardedAd.createForAdRequest(units[k],request):k==='appOpen'?sdk.AppOpenAd.createForAdRequest(units[k],request):sdk.InterstitialAd.createForAdRequest(units[k],request)
 const slot:Slot={ad,at:Date.now(),placement}
 slots.set(k,slot)
 const finish=(ok:boolean)=>{
 if(active!==slot&&slots.get(k)!==slot)return
 if(!ok)track(k,slot.placement,'failed')
 if(active===slot){
 active=undefined
 VoiceManager.setFullscreenAd(false)
 set({busy:false})
 slot.closed?.(ok)
 }
 discard(k)
 if(ok&&k!=='rewarded')preload(k,k==='appOpen'?'home':'break')
 if(!ok&&k==='rewarded')set({reward:'failed'})
 }
 const listen=({type,payload}:{type:string,payload?:unknown})=>{
 if(__DEV__&&type===A.ERROR)console.warn('[ads]',k,'error',(payload as Error|undefined)?.message)
 if(type===A.ERROR||type===A.CLOSED){finish(type===A.CLOSED);return}
 if(type===A.LOADED||type===R.LOADED){
 track(k,placement,'loaded')
 if(k==='rewarded')set({reward:'loaded'})
 }
 if(slot!==active)return
 if(type===R.EARNED_REWARD&&slot.earned){
 const fn=slot.earned;slot.earned=undefined;track(k,placement,'completed');fn()
 }
 if(type===A.OPENED){
 track(k,slot.placement,'displayed')
 caps.last=Date.now();caps.actions=0
 if(k==='appOpen')caps.open=caps.last
 if(k==='interstitial'){caps.count=caps.day===day()?caps.count+1:1;caps.day=day()}
 save('caps',caps)
 }
 }
 if(ad instanceof sdk.RewardedAd)ad.addAdEventsListener(listen);else ad.addAdEventsListener(listen)
 ad.load()
 }catch{discard(k);track(k,placement,'failed');if(k==='rewarded')set({reward:'failed'})}
}
function show(k:Kind,placement:string,earned?:()=>void,closed?:(ok:boolean)=>void){
 const slot=slots.get(k),state=useAds.getState()
 if(active||checking||!state.ready||!state.foreground||!VoiceManager.available||VoiceManager.recording||AppState.currentState!=='active')return false
 if(k!=='rewarded'&&!eligible(caps,k,Date.now(),day())){track(k,placement,'limited');return false}
 if(!slot?.ad.loaded||Date.now()-slot.at>=(k==='appOpen'?4:1)*hour){preload(k,placement);return false}
 active=slot;slot.placement=placement;slot.earned=earned;slot.closed=closed
 set({busy:true});VoiceManager.setFullscreenAd(true)
 const fail=()=>{if(active!==slot)return
 active=undefined;discard(k);set({busy:false});VoiceManager.setFullscreenAd(false);track(k,placement,'failed');closed?.(false)}
 try{void slot.ad.show().catch(fail)}catch{fail()}
 return true
}
export function completion(placement:string){action();show('interstitial',placement)}
export function prepareReward(placement:string){preload('rewarded',placement)}
export function unlock(type:string,id:string,callback:(expires:number)=>void){
 let pending:Promise<number>|undefined
 return show('rewarded',type,()=>{
 pending=grants.earn(type,id).then(g=>{track('rewarded',type,'unlocked');return g.expires}).catch(()=>0)
 },ok=>{if(pending)void pending.then(callback);else callback(ok?-1:0)})
}
function refresh(){
 const ready=online&&consent&&!checking
 set({ready})
 if(!ready){for(const [k,s] of slots)if(s!==active)discard(k);return}
 preload('interstitial','break')
 if(caps.sessions>=3)preload('appOpen','home')
}
export async function privacy(options=true){
 if(!sdk||!online||checking||active||!VoiceManager.available||VoiceManager.recording||!useAds.getState().foreground)return false
 checking=true;consent=false;refresh()
 VoiceManager.setFullscreenAd(true)
 try{
 const ump=sdk.AdsConsent
 if(options)await ump.showPrivacyOptionsForm()
 else await ump.gatherConsent()
 const info=await ump.getConsentInfo()
 set({privacy:info.privacyOptionsRequirementStatus==='REQUIRED'})
 if(info.canRequestAds){
 init??=sdk.default().initialize().catch(e=>{init=undefined;throw e})
 await init;consent=true
 }
 return true
 }catch{return false}
 finally{checking=false;VoiceManager.setFullscreenAd(false);refresh()}
}
let route='',startup:Promise<void>|undefined
async function start(database:SQLiteDatabase){
 db=database;grants=new RewardEntitlementService(db)
 caps=await readRecord(db,'ads:caps',{...initial})
 events=await readRecord(db,'ads:events',{})
 caps.sessions++;save('caps',caps);started=true
}
export function useAdLifecycle(){
 const database=useSQLiteContext()
 const path=usePathname()
 const onboarded=usePreferencesStore(s=>s.prefs.onboardingCompleted)
 useEffect(()=>{route=path},[path])
 useEffect(()=>{
 if(!sdk||!onboarded)return
 let alive=true,away=0,unsub:(()=>void)|undefined
 const listener=AppState.addEventListener('change',state=>{
 set({foreground:state==='active'})
 if(state!=='active'){
 if(state==='background')away=!active&&!checking&&route==='/home'&&!VoiceManager.recording?Date.now():0
 return
 }
 if(away&&Date.now()-away>=30000&&route==='/home'&&!VoiceManager.mediaActive)show('appOpen','home')
 away=0
 if(started&&online&&!consent&&route==='/home')void privacy(false)
 else refresh()
 })
 startup??=start(database)
 void startup.then(async()=>{
 const net=(await import('@react-native-community/netinfo')).default
 if(!alive)return
 unsub=net.addEventListener(s=>{
 online=s.isConnected===true&&s.isInternetReachable!==false
 if(online&&!consent)void privacy(false)
 else refresh()
 })
 }).catch(()=>set({ready:false}))
 return ()=>{alive=false;listener.remove();unsub?.();online=false;refresh()}
 },[database,onboarded])
}
