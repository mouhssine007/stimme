import type { SQLiteDatabase } from 'expo-sqlite'
import {readRecord,writeRecord} from '@/repositories/learningRecords'
export const hour=3600000
export const limits={day:8,gap:180000,actions:2,open:4*hour}
export const initial={last:0,open:0,day:'',count:0,actions:0,sessions:0}
export function eligible(c:typeof initial,kind:'appOpen'|'interstitial',now:number,day:string){
 if(now-c.last<limits.gap||c.actions<limits.actions)return false
 return kind==='appOpen'?c.sessions>3&&now-c.open>=limits.open:c.day!==day||c.count<limits.day
}
type Grant={id:string,type:string,at:number,expires:number,transaction?:string}
export class RewardEntitlementService{
 constructor(private db:SQLiteDatabase){}
 private pending=new Map<string,Promise<Grant>>()
 async read(type:string,id:string){
 const grant=await readRecord<Grant|null>(this.db,'ads:access:'+type+':'+id,null)
 return grant?.id===id&&grant.type===type?grant:null
 }
 earn(type:string,id:string,transaction?:string){
 const key='ads:access:'+type+':'+id
 const existing=this.pending.get(key)
 if(existing)return existing
 const job=this.read(type,id).then(async old=>{
 const at=Date.now()
 if(old&&(old.expires>at||(transaction&&old.transaction===transaction)))return old
 const grant={type,id,at,expires:at+24*hour,transaction}
 await writeRecord(this.db,key,grant)
 return grant
 }).finally(()=>this.pending.delete(key))
 this.pending.set(key,job)
 return job
 }
}
