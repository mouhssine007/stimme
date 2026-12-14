import { activeSentence, verifiedSentences } from '@/features/curriculum/transcript';
import { entrySchema } from '@/schemas/libraries';

const text={de:'Test',en:'Test',ar:'اختبار'};
const cues=[{...text,id:'s1',start:0,end:1},{...text,id:'s2',start:1,end:2},{...text,id:'s3',start:3,end:4}];
test('media clock supports jumps, pauses, boundaries and gaps',()=>{
  expect([0,0.999,1,1,3.2,2.1,0.5,4,NaN].map(t=>activeSentence(cues,t))).toEqual([0,0,1,1,2,-1,0,-1,-1]);
});
test('only explicitly verified complete timing sets enable sync',()=>{
  expect(verifiedSentences({text})).toBeUndefined();
  expect(verifiedSentences({text,cues})).toBeUndefined();
  expect(verifiedSentences({text,cues,timingsVerified:true})).toBe(cues);
  expect(verifiedSentences({text,cues:cues.map(c=>({...c,verified:true}))})).toHaveLength(3);
  expect(verifiedSentences({text,cues:[{...cues[0]!,verified:false}],timingsVerified:true})).toBeUndefined();
});
test.each(['podcasts','assisted'])('%s keeps localized metadata and rejects ambiguous time ranges',kind=>{
  const item={kind,format:'podcast',category:'sample',title:'Test',id:'sample',level:'A1',status:'published',
    publishedAt:'2026-01-01T00:00:00Z',cover:'media/test.png',audio:'media/test.mp3',durationSeconds:4,
    transcript:text,description:text,timingsVerified:true,
    questions:[{id:'q1',type:'single',prompt:text,explanation:text,accepted:[['a']],options:['a','b']}]};
  const first={...cues[0]!,speakerId:'a',words:[{de:'Test',start:0,end:0.5}]};
  expect(entrySchema.parse({...item,cues:[first]})).toMatchObject({cues:[first],timingsVerified:true});
  expect(entrySchema.safeParse({...item,cues:[first,{...cues[1],id:'s1'}]}).success).toBe(false);
  expect(entrySchema.safeParse({...item,cues:[first,{...cues[1],start:0.7}]}).success).toBe(false);
  expect(entrySchema.safeParse({...item,cues:[{...first,words:[{de:'Test',start:0,end:2}]}]}).success).toBe(false);
  expect(entrySchema.safeParse({...item,cues:undefined}).success).toBe(true);
});
