import {useEffect,useState,useCallback,useSyncExternalStore} from 'react'
import {View,Text} from 'react-native'
import {useFocusEffect} from 'expo-router'
import {useTranslation} from 'react-i18next'
import type {NativeAd} from 'react-native-google-mobile-ads'
import {VoiceManager} from '@/features/fritz/VoiceManager'
import {AppText} from '@/components/ui'
import {useAds,sdk,request,units,enabled,track} from './manager'

function useVisible(){
 const [focused,focus]=useState(false)
 useFocusEffect(useCallback(()=>{focus(true);return ()=>focus(false)},[]))
 const ready=useAds(s=>s.ready&&s.foreground&&!s.busy)
 const recording=useSyncExternalStore(VoiceManager.observeRecording,()=>VoiceManager.recording)
 return focused&&ready&&!recording
}
type Props={placement:string}
// Mounted only while visible, so its loaded/failed state starts fresh each time.
export function AdaptiveBanner({placement}:Props){
 const visible=useVisible()
 return visible&&sdk&&enabled.banner?<Banner placement={placement}/>:null
}
function Banner({placement}:Props){
 const [failed,fail]=useState(false)
 const [width,measure]=useState(0)
 const [loaded,load]=useState(false)
 useEffect(()=>{if(width>=320)track('banner',placement,'requested')},[width,placement])
 if(!sdk||failed)return null
 return <View style={{alignItems:'center',marginVertical:loaded?16:0,overflow:'hidden'}} onLayout={e=>measure(Math.floor(e.nativeEvent.layout.width))}>
 {width>=320&&<sdk.BannerAd width={width} key={width} unitId={units.banner} size={sdk.BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={request}
 onAdLoaded={()=>{load(true);track('banner',placement,'loaded')}} onAdFailedToLoad={()=>{fail(true);track('banner',placement,'failed')}} onAdImpression={()=>track('banner',placement,'displayed')}/>}
 </View>
}
export function PremiumNativeAd({placement}:Props){
 const visible=useVisible()
 const [ad,setAd]=useState<NativeAd>()
 const {t}=useTranslation()
 useEffect(()=>{
 if(!sdk||!visible||!enabled.native)return
 let alive=true,current:NativeAd|undefined
 track('native',placement,'requested')
 const api=sdk
 void api.NativeAd.createForAdRequest(units.native,{...request,startVideoMuted:true}).then(a=>{
 if(!alive){a.destroy();return}
 current=a
 a.addAdEventListener(api.NativeAdEventType.IMPRESSION,()=>track('native',placement,'displayed'))
 track('native',placement,'loaded')
 setAd(a)
 }).catch(()=>track('native',placement,'failed'))
 return ()=>{alive=false;setAd(undefined);current?.destroy()}
 },[visible,placement])
 if(!sdk||!ad||!visible)return null
 const {NativeAdView,NativeAsset,NativeAssetType:T,NativeMediaView}=sdk
 return <NativeAdView nativeAd={ad} style={{padding:12,borderWidth:1,borderColor:'#bb9355',borderRadius:16,backgroundColor:'#fff6e4',marginVertical:18}}>
 <AppText variant="caption" style={{marginHorizontal:26,marginBottom:6}}>{t('home.advertisement')}</AppText>
 <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
 <NativeMediaView style={{width:124,height:124}}/>
 <View style={{flex:1,gap:6}}>
 <NativeAsset assetType={T.HEADLINE}><Text style={{fontSize:16,color:'#103c2c',fontWeight:'700'}}>{ad.headline}</Text></NativeAsset>
 {!!ad.advertiser&&<NativeAsset assetType={T.ADVERTISER}><Text style={{color:'#514537'}}>{ad.advertiser}</Text></NativeAsset>}
 {!!ad.callToAction&&<NativeAsset assetType={T.CALL_TO_ACTION}><Text style={{textAlign:'center',backgroundColor:'#134433',color:'white',padding:9,borderRadius:10}}>{ad.callToAction}</Text></NativeAsset>}
 </View></View></NativeAdView>
}
export const AdBannerSlot=PremiumNativeAd
