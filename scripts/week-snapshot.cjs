// Build a local validator input only. No network and no deployment commands.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'staging/week01/candidate');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const lessons=Array.from({length:7},(_,i)=>{
 const file='day00'+(i+1)+'/lesson.json',raw=fs.readFileSync(path.join(root,file));
 const {id,day,week,prerequisites=[]}=JSON.parse(raw),sha256=sha(raw);
 return {id,day,week,prerequisites,kind:day===7?'assessment':'lesson',contentVersion:'1.1.0-'+sha256.slice(0,12),path:file,sha256,status:'published',bundled:false};
});
const manifest={manifestVersion:'local-review-'+sha(JSON.stringify(lessons)).slice(0,12),schemaVersion:'1.1.0',generatedAt:new Date().toISOString(),level:'A1',totalDays:70,lessons};
fs.mkdirSync(path.join(root,'manifest'),{recursive:true});
fs.writeFileSync(path.join(root,'manifest/latest.json'),JSON.stringify(manifest,null,2)+'\n');
