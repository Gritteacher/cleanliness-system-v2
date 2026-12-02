// Non-writing live smoke check. Intentionally invalid teacher names stop every
// request before rate-limit claims, report inserts, or storage uploads.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const assets=new URL('../dist/assets/',import.meta.url);
const entry=(await readdir(assets)).find(name=>/^index-.*\.js$/.test(name));
const bundle=await readFile(new URL(entry,assets),'utf8');
const url='https://nefjjpfbhljknbxeqrfd.supabase.co';
assert.ok(bundle.includes(url));
const anon=[...bundle.matchAll(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)].map(m=>m[0]).find(token=>{
 try{const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url'));return claims.role==='anon'&&claims.ref==='nefjjpfbhljknbxeqrfd';}catch{return false;}
});
assert.ok(anon,'Configured public anon key required');
for(const day of ['02','03','04','07','08','01','05','06','09']){
 const form=new FormData();form.set('report',JSON.stringify({id:crypto.randomUUID(),duty_date:`2026-12-${day}`,team_id:'maen',teacher_names:[]}));
 const response=await fetch(url+'/functions/v1/practice-report',{method:'POST',headers:{apikey:anon,Authorization:'Bearer '+anon},body:form});
 const result=await response.json();assert.equal(response.status,400,JSON.stringify(result));
 if(['02','03','04','07','08'].includes(day))assert.match(result.error,/ชื่อครู/);
 else assert.match(result.error,/วันที่/);
}
const admin=await fetch(url+'/functions/v1/practice-admin',{method:'POST',headers:{apikey:anon,Authorization:'Bearer '+anon}});
assert.equal(admin.status,401);
console.log('PASS live non-writing API: all five dates accepted by date validation; four non-duty dates rejected; admin remains protected');
