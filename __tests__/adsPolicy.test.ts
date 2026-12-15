import en from '../src/localization/en/common.json'
import ar from '../src/localization/ar/common.json'
import {eligible,hour,initial,RewardEntitlementService} from '../src/components/ads/policy'
import type {SQLiteDatabase} from 'expo-sqlite'

const today='2026-12-15'
const now=100*hour
const normal={...initial,last:now-180000,day:today,actions:2,sessions:4}
test('completion limits, midnight and shared cooldown',()=>{
 const ok=(patch:Partial<typeof initial>)=>eligible({...normal,...patch},'interstitial',now,today)
 expect(ok({})).toBe(true)
 expect(ok({actions:1})).toBe(false)
 expect(ok({last:now-179999})).toBe(false)
 expect(ok({count:8})).toBe(false)
 expect(ok({day:'yesterday',count:8})).toBe(true)
})
test('app open skips first sessions and respects four hours',()=>{
 const ok=(patch:Partial<typeof initial>)=>eligible({...normal,...patch},'appOpen',now,today)
 expect(ok({sessions:3})).toBe(false)
 expect(ok({open:now-4*hour+1})).toBe(false)
 expect(ok({open:now-4*hour})).toBe(true)
})
test('reward scope, duplicate events, offline reopen, expiry and renewal',async()=>{
 const rows=new Map<string,string>()
 const db={getFirstAsync:async(_:string,k:string)=>rows.has(k)?{payload:rows.get(k)}:null,runAsync:jest.fn(async(_:string,k:string,v:string)=>rows.set(k,v))} as unknown as SQLiteDatabase
 const a=new RewardEntitlementService(db)
 const clock=jest.spyOn(Date,'now').mockReturnValue(now)
 try{
 expect(await a.read('stories','a')).toBeNull()
 const [g,h]=await Promise.all([a.earn('stories','a','tx'),a.earn('stories','a','tx')])
 expect(g).toEqual(h)
 expect(db.runAsync).toHaveBeenCalledTimes(1)
 const b=new RewardEntitlementService(db)
 expect(await b.read('stories','a')).toEqual(g)
 expect(await b.read('podcasts','a')).toBeNull()
 expect(await b.read('stories','b')).toBeNull()
 expect(g.expires).toBe(now+24*hour)
 clock.mockReturnValue(g.expires)
 expect(await b.earn('stories','a','tx')).toEqual(g)
 expect((await b.earn('stories','a','tx2')).expires).toBe(now+48*hour)
 }finally{clock.mockRestore()}
})
test('ad labels have exact Arabic parity',()=>{
 expect(Object.keys(ar.ads)).toEqual(Object.keys(en.ads))
})
