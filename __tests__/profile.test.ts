import {finishedStories,profileStats} from '../src/repositories/profileStats';
import {usePreferencesStore} from '../src/stores/preferencesStore';
import type {Collection} from '../src/repositories/libraries';
import type {SQLiteDatabase} from 'expo-sqlite';
import en from '../src/localization/en/common.json';
import ar from '../src/localization/ar/common.json';

const stories={items:[{kind:'stories',id:'a',chapters:[{id:'x'},{id:'y'}]}]} as unknown as Collection;

test('counts only fully completed stories by chapter ID',()=>{
  expect(finishedStories(undefined,{})).toBeUndefined();
  expect(finishedStories(stories,{'stories:a':{done:['x','x','removed']}})).toBe(0);
  expect(finishedStories(stories,{'stories:a':{done:['y','x']}})).toBe(1);
});
test('unrecorded time and reset podcast positions do not invent results',async()=>{
  const db={getFirstAsync: async (query:string)=>query.includes('learning_records')?
    {payload:JSON.stringify({'podcasts:a':{seconds:0}})}:query.includes('study_sessions')?{seconds:null}:{n:4}} as unknown as SQLiteDatabase;
  expect(await profileStats(db,stories)).toEqual({words:4,stories:0,podcasts:undefined,seconds:undefined});
});
test('name, all numeric goals and Fritz preferences survive rehydration',async()=>{
  const values=new Map<string,string>();
  const db={
    getAllAsync:async()=>Array.from(values,([key,value])=>({key,value})),
    runAsync:async(_:string,k:string,v:string)=>values.set(k,v),
    withTransactionAsync:(run:()=>Promise<void>)=>run(),
  } as unknown as SQLiteDatabase;
  const {hydrate,update}=usePreferencesStore.getState();
  await hydrate(db);
  for(const dailyGoal of [15,30,60,120] as const){
    const patch={dailyGoal,learnerName:'اسم',companionEnabled:false,fritzVoiceEnabled:false};
    await update(patch);
    await hydrate(db);
    expect(usePreferencesStore.getState().prefs).toMatchObject(patch);
  }
});
test('profile dictionaries match, including interpolation variables',()=>{
  expect(Object.keys(en.profile).sort()).toEqual(Object.keys(ar.profile).sort());
  for(const key of Object.keys(en.profile) as (keyof typeof en.profile)[]){
    expect(ar.profile[key]).toMatch(/[ء-ي]/);
    expect(ar.profile[key].match(/{{.*?}}/g)?.sort()).toEqual(en.profile[key].match(/{{.*?}}/g)?.sort());
  }
});
