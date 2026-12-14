const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('node:assert/strict');
const config=require('node:util').parseEnv(fs.readFileSync('.env','utf8'));
const required=k=>{assert(config[k],k);return config[k]};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const hmac=(k,m)=>crypto.createHmac('sha256',k).update(m).digest();
const host=required('R2_ACCOUNT_ID')+'.r2.cloudflarestorage.com',bucket=required('R2_BUCKET');
assert(/^[a-f0-9]{32}\.r2\.cloudflarestorage\.com$/.test(host)&&/^[a-z0-9-]+$/.test(bucket));
const base=required('EXPO_PUBLIC_CONTENT_BASE_URL').replace(/\/+$/,'');
async function upload({p,type,sha:digest}){
 assert(/^(media\/speak\/cafe|test\/speak)\/cafe-001\/v1\/[a-z0-9/.-]+$/.test(p)&&!p.includes('..'));
 const uri='/'+bucket+'/'+p,body=fs.readFileSync(path.join(__dirname,'release',p));
 assert.equal(sha(body),digest);
 const date=new Date().toISOString().replace(/[-:]|\.\d+/g,''),day=date.slice(0,8),scope=day+'/auto/s3/aws4_request';
 const headers={'content-type':type,host,'if-none-match':'*','x-amz-content-sha256':digest,'x-amz-date':date};
 const names=Object.keys(headers).join(';');
 const canonical=['PUT',uri,'',Object.entries(headers).map(([k,v])=>k+':'+v+'\n').join(''),names,digest].join('\n');
 const key=[day,'auto','s3','aws4_request'].reduce(hmac,'AWS4'+required('R2_SECRET_ACCESS_KEY'));
 const signature=hmac(key,['AWS4-HMAC-SHA256',date,scope,sha(canonical)].join('\n')).toString('hex');
 headers.authorization='AWS4-HMAC-SHA256 Credential='+required('R2_ACCESS_KEY_ID')+'/'+scope+', SignedHeaders='+names+', Signature='+signature;
 const r=await fetch('https://'+host+uri,{method:'PUT',headers,body,redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!r.ok&&r.status!==412)throw Error('PUT '+p+' '+r.status);
 const get=await fetch(base+'/'+p,{signal:AbortSignal.timeout(20000)});
 assert(get.ok&&get.headers.get('content-type')?.startsWith(type),p+' GET '+get.status);
 assert.equal(sha(Buffer.from(await get.arrayBuffer())),digest,p);
 console.log('Verified',p);
}
(async()=>{
 const list=require('./release-files.json');
 assert.equal(list.length,36);
 for(let i=0;i<32;i+=4)await Promise.all(list.slice(i,i+4).map(upload));
 for(const item of list.slice(32))await upload(item);
})().catch(e=>{console.error(e.cause?.code||e.message);process.exitCode=1});
