// Debug clients always use Google's sample app. A release requires explicit opt-in.
module.exports = ({config}) => {
  const live = process.env.STIMME_AD_MODE === 'production';
  const ios = process.env.EAS_BUILD_PLATFORM === 'ios';
  const test = {android:'ca-app-pub-3940256099942544~3347511713',ios:'ca-app-pub-3940256099942544~1458002511'};
  const app = live ? {
    android:process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID,
    ios:process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID,
  } : test;
  const env = ios ? 'IOS' : 'ANDROID';
  const units = Object.fromEntries(['banner','native','interstitial','rewarded','appOpen'].map(key=>[
    key,process.env['ADMOB_'+env+'_'+(key==='appOpen'?'APP_OPEN':key.toUpperCase())+'_ID'],
  ]));
  if (!live && process.env.EAS_BUILD_PROFILE === 'production') throw Error('Production ads are not configured.');
  if (live) {
    const appId=ios?app.ios:app.android;
    if (!/^ca-app-pub-\d{16}~\d{10}$/.test(appId||'') || appId.includes('3940256099942544') ||
        new Set(Object.values(units)).size!==5 ||
        !Object.values(units).every(id=>/^ca-app-pub-\d{16}\/\d{10}$/.test(id||'') && id.split('/')[0]===appId.split('~')[0]))
      throw Error('Provide a verified AdMob app ID and all five unique units for '+env);
  }
  return {...config, extra:{...config.extra, ads:{live,platform:env,units:live?units:undefined}},
    plugins:[...config.plugins,['react-native-google-mobile-ads',{
      androidAppId:app.android,iosAppId:app.ios,delayAppMeasurementInit:true,
    }]]};
};
