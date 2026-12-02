import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practicePdfOptions } from '../src/utils/practicePdfOptions.js';
import { practicePdfHtml, safePracticePhoto } from '../netlify/functions/utils/practicePdfLayout.mjs';
const base='https://example.supabase.co';
const options=practicePdfOptions({start:'2026-11-02',end:'2026-11-02',teamIds:['maen','yaowaman','nipha','piyarat','phanu']});
const report={id:'test',duty_date:'2026-11-02',team_id:'maen',teacher_name:'ครูตัวอย่าง',teacher_names:['ครูตัวอย่าง','ครูทดสอบ'],created_at:'2026-11-02T12:00:00Z',outcome:'normal',details:'ดูแลนักเรียนเรียบร้อย',photos:[]};
const render=(reports,opts=options)=>practicePdfHtml({options:opts,reports,supabaseUrl:base,regularFont:'',mediumFont:''});
test('export frames fill by cropping, with upper portrait focus and no stretching',()=>{
 const html=render([report]);
 assert.ok(html.includes('object-fit:cover;object-position:50% 50%'));
 assert.ok(html.includes('img[data-orientation="portrait"]{object-position:50% 30%}'));
});
test('four teachers are all preserved directly on the single daily sheet',()=>{
 const names=['ครูตัวอย่างหนึ่ง','ครูตัวอย่างสอง','ครูตัวอย่างสาม','ครูตัวอย่างสี่'];
 const html=render([{...report,teacher_names:names}]);
 assert.ok(!html.includes('ภาคผนวก'));
 for(const name of names)assert.ok(html.includes(`<li>${name}</li>`));
});
test('valid date ranges include each calendar day and sort selected colors consistently',()=>{const value=practicePdfOptions({start:'2026-11-06',end:'2026-11-08',teamIds:['phanu','maen']});assert.deepEqual(value.days,['2026-11-06','2026-11-07','2026-11-08']);assert.deepEqual(value.teamIds,['maen','phanu']);});
test('December exports span months, skip non-duty December dates and show correct hours',()=>{
 const opts=practicePdfOptions({start:'2026-11-30',end:'2026-12-08',teamIds:['maen']});
 assert.deepEqual(opts.days,['2026-11-30','2026-12-02','2026-12-03','2026-12-04','2026-12-07','2026-12-08']);
 const html=render([],opts);assert.ok(html.includes('18.00'));assert.ok(html.includes('08.00–16.00'));
 for(const day of ['01','05','06'])assert.throws(()=>practicePdfOptions({start:`2026-12-${day}`,end:`2026-12-${day}`,teamIds:['maen']}));
});
test('invalid dates, reversed ranges and invalid colors are rejected',()=>{for(const patch of [{start:'2026-11-31'},{start:'2026-11-04',end:'2026-11-02'},{teamIds:[]},{teamIds:['maen','maen']},{teamIds:['unknown']},{end:'bad'}])assert.throws(()=>practicePdfOptions({...options,...patch}));});
test('daily sheet contains all five colors including clearly missing reports',()=>{const html=render([report]);assert.equal((html.match(/class="team-card"/g)||[]).length,5);assert.equal((html.match(/ยังไม่ส่งรายงาน/g)||[]).length,4);assert.ok(html.includes('ครูทดสอบ'));assert.ok(!html.includes('เลขอ้างอิง'));assert.equal((html.match(/class="sheet"/g)||[]).length,1);});
test('filter omits unselected colors and dates',()=>{const opts=practicePdfOptions({start:'2026-11-02',end:'2026-11-02',teamIds:['maen']});const html=render([report,{...report,team_id:'phanu',teacher_name:'ไม่ควรแสดง',teacher_names:['ไม่ควรแสดง']}],opts);assert.equal((html.match(/class="team-card"/g)||[]).length,1);assert.ok(!html.includes('ไม่ควรแสดง'));});
test('long details are explicitly summarized, duplicates labeled and no appendix adds pages',()=>{const long='รายละเอียดเต็มต้องไม่หาย '.repeat(120);const html=render([{...report,details:long},{...report,id:'old',created_at:'2026-11-02T10:00:00Z',details:'รายงานก่อนหน้า'}]);assert.ok(html.includes('ข้อความสรุป · อ่านฉบับเต็มในระบบ'));assert.ok(!html.includes('ภาคผนวก'));assert.ok(html.includes('2 รายงาน'));assert.equal((html.match(/class="sheet"/g)||[]).length,1);});
test('all six photos appear in a grid and full resolution is preferred over thumbnails',()=>{
 const photos=Array.from({length:6},(_,i)=>({full:base+`/storage/v1/object/public/practice-duty-photos/${i}.jpg`,thumbnail:base+`/storage/v1/object/public/practice-duty-photos/${i}.thumb.jpg`}));
 const images=new Map(photos.flatMap(p=>[[p.full,'data:image/jpeg;base64,FULL'],[p.thumbnail,'data:image/jpeg;base64,THUMB']]));
 const html=practicePdfHtml({options,reports:[{...report,photos}],imageData:images,supabaseUrl:base,regularFont:'',mediumFont:''});
 assert.equal((html.match(/src="data:image\/jpeg;base64,FULL"/g)||[]).length,6);assert.ok(html.includes('photos-6'));assert.ok(!html.includes('base64,THUMB'));
});
test('holiday is labeled as canceled, not unreported normal duty',()=>{const opts=practicePdfOptions({start:'2026-11-07',end:'2026-11-07',teamIds:['maen']});assert.ok(render([],opts).includes('งดฝึกซ้อม'));});
test('all user text is escaped and photo URLs are restricted to public practice storage',()=>{assert.equal(safePracticePhoto(base+'/storage/v1/object/public/practice-duty-photos/test.jpg',base),base+'/storage/v1/object/public/practice-duty-photos/test.jpg');for(const url of ['http://127.0.0.1/photo','https://evil.test/photo',base+'/storage/v1/object/public/private/photo','javascript:alert(1)'])assert.equal(safePracticePhoto(url,base),'');const html=render([{...report,details:'<script>alert(1)</script>'}]);assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));});
