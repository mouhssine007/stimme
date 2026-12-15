import type {ReactNode} from 'react'
import {Pressable,View} from 'react-native'
import {Image} from 'expo-image'
import {useSQLiteContext} from 'expo-sqlite'
import {useTranslation} from 'react-i18next'
import {media} from '@/components/journey/LibraryKit'
import {useLibraries} from '@/stores/libraryStore'
import type {Entry} from '@/schemas/libraries'
import {LockBadge,requestAccess} from './access'

type Story=Extract<Entry,{kind:'stories'}>
export function StoryCover({entry,open,children}:{entry:Story,open:(e:Entry)=>void,children:ReactNode}){
 const db=useSQLiteContext(),{t}=useTranslation()
 const enter=()=>{
 const story=useLibraries.getState().collections.stories?.items.find(item=>item.id===entry.id)
 if(story?.kind==='stories')open(story)
 }
 return <Pressable accessibilityRole="button" accessibilityLabel={entry.title} onPress={()=>requestAccess(db,t,entry,enter)}>
 <View>
 <Image source={media(entry.thumbnail||entry.cover)} style={{aspectRatio:0.78,width:'100%'}}/>
 <LockBadge entry={entry}/>
 </View>
 {children}
 </Pressable>
}
