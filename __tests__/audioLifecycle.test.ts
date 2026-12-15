jest.mock('expo-file-system',()=>({}));
jest.mock('@/config/env',()=>({env:{}}));
jest.mock('expo-audio',()=>({
  setAudioModeAsync:jest.fn(async()=>{}),
  createAudioPlayer:jest.fn(()=>({play:jest.fn(),pause:jest.fn(),replace:jest.fn(),remove:jest.fn()})),
}));
jest.mock('react-native',()=>({
  Platform:{OS:'android'},
  AppState:{currentState:'active',addEventListener:jest.fn(()=>({remove:jest.fn()}))},
  AccessibilityInfo:{isScreenReaderEnabled:jest.fn(async()=>false)},
}));
import {AccessibilityInfo,AppState} from 'react-native';
import {createAudioPlayer,setAudioModeAsync} from 'expo-audio';
import {VoiceManager as audio} from '@/features/fritz/VoiceManager';

let detach:()=>void;
beforeEach(()=>{
  jest.clearAllMocks();
  detach=audio.attach();
});
afterEach(()=>{
  audio.setFullscreenAd(false);
  detach();
  jest.restoreAllMocks();
});
function emit(name:string,value?:string){
  const listener=(AppState.addEventListener as jest.Mock).mock.calls.find(c=>c[0]===name)![1];
  listener(value);
}
test('one foreground owner, pause on blur, no automatic resume and no retained listeners',()=>{
  expect(setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({shouldPlayInBackground:false}));
  const a=jest.fn(),b=jest.fn();
  audio.claimMedia(a);
  audio.claimMedia(b);
  audio.releaseMedia(a);
  expect(a).toHaveBeenCalledTimes(1);
  expect(b).not.toHaveBeenCalled();
  emit('blur');
  expect(b).toHaveBeenCalledTimes(1);
  expect(audio.claimMedia(a)).toBe(false);
  emit('focus');
  emit('change','inactive');
  expect(audio.available).toBe(false);
  emit('change','active');
  expect(createAudioPlayer).not.toHaveBeenCalled();
  detach();
  detach=()=>{};
  for(const result of (AppState.addEventListener as jest.Mock).mock.results)
    expect(result.value.remove).toHaveBeenCalledTimes(1);
});
test('late screen reader result cannot resurrect an effect',async()=>{
  const request=audio.play({kind:'effect',id:'week'},{enabled:true});
  audio.stop();
  expect(await request).toBe(false);
  expect(createAudioPlayer).not.toHaveBeenCalled();
});
test('a late cache response cannot start after background, return, or ad dismissal',async()=>{
  let finish!:(s:string)=>void;
  jest.spyOn(audio,'resolve').mockReturnValue(new Promise<string>(resolve=>{finish=resolve}));
  const request=audio.play({kind:'content',path:'a.mp3'},{enabled:true});
  await Promise.resolve();
  expect(audio.resolve).toHaveBeenCalled();
  emit('change','background');
  emit('change','active');
  audio.setFullscreenAd(true);
  expect(audio.claimMedia(jest.fn())).toBe(false);
  audio.setFullscreenAd(false);
  finish('file:///cached.mp3');
  expect(await request).toBe(false);
  expect(createAudioPlayer).not.toHaveBeenCalled();
});
test('latest rapid play wins and fullscreen stops the player',async()=>{
  const play=()=>audio.play({kind:'effect',id:'week'},{enabled:true});
  expect(await Promise.all([play(),play(),play()])).toEqual([false,false,true]);
  const player=(createAudioPlayer as jest.Mock).mock.results[0]!.value;
  audio.setFullscreenAd(true);
  expect(player.pause).toHaveBeenCalled();
  expect(await play()).toBe(false);
  audio.setFullscreenAd(false);
  expect(player.play).toHaveBeenCalledTimes(1);
  expect(AccessibilityInfo.isScreenReaderEnabled).toHaveBeenCalledTimes(3);
});
test('a background owner survives the screen turning off but nothing else does',()=>{
  const story=jest.fn(),effect=jest.fn();
  expect(audio.claimMedia(story,false,true)).toBe(true);
  emit('blur');
  emit('change','background');
  expect(story).not.toHaveBeenCalled();
  emit('change','active');
  audio.setFullscreenAd(true);
  expect(story).toHaveBeenCalledTimes(1);
  audio.setFullscreenAd(false);
  emit('focus');
  expect(audio.claimMedia(effect)).toBe(true);
  emit('change','background');
  expect(effect).toHaveBeenCalledTimes(1);
});
test('background mode is on only while a story or podcast owns the audio',async()=>{
  const mode=setAudioModeAsync as jest.Mock;
  const story=jest.fn();
  audio.claimMedia(story,false,true);
  await audio.settled();
  expect(mode).toHaveBeenLastCalledWith(expect.objectContaining({shouldPlayInBackground:true,interruptionMode:'doNotMix'}));
  audio.releaseMedia(story);
  await audio.settled();
  expect(mode).toHaveBeenLastCalledWith(expect.objectContaining({shouldPlayInBackground:false}));
  audio.claimMedia(story,false,true);
  audio.claimMedia(jest.fn());
  expect(story).toHaveBeenCalledTimes(2);
  await audio.settled();
  expect(mode).toHaveBeenLastCalledWith(expect.objectContaining({shouldPlayInBackground:false}));
});
test('recording never gets background mode',async()=>{
  audio.claimMedia(jest.fn(),true,true);
  await audio.settled();
  expect(setAudioModeAsync).not.toHaveBeenCalledWith(expect.objectContaining({shouldPlayInBackground:true}));
});
