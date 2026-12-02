// Isolated PostgreSQL/WASM test. No connection to production.
// PGLITE_MODULE=/path/to/@electric-sql/pglite/dist/index.js node tests/decemberPractice.postgres.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {practiceSchedule} from '../src/utils/practiceSchedule.js';
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href);
const db=new PGlite();
try {
 await db.exec(`create role anon; create role authenticated; create schema private; create schema auth;
 create function auth.uid() returns uuid language sql as $$select '00000000-0000-4000-8000-000000000001'::uuid$$;
 create function private.cs_is_admin() returns boolean language sql as $$select true$$;
 create table public.cs_teams(id text primary key); insert into public.cs_teams values ('maen');`);
 const foundation=await readFile(new URL('../supabase/migrations/20261028162355_practice_duty_reports.sql',import.meta.url),'utf8');
 await db.exec(foundation.slice(0,foundation.indexOf('create index')));
 await db.exec(`alter table public.cs_practice_reports add teacher_names text[]; alter table public.cs_practice_reports add updated_at timestamptz default now(); alter table public.cs_practice_reports add deleted_at timestamptz;
 insert into public.cs_practice_reports(id,duty_date,team_id,teacher_name,outcome,details,end_time,confirmed) values ('00000000-0000-4000-8000-000000000002','2026-11-02','maen','ครูเดิม','normal','ข้อมูลเดิม','19:00',true);`);
 await db.exec(await readFile(new URL('../supabase/migrations/20261202092854_december_practice_days.sql',import.meta.url),'utf8'));
 for(const day of ['02','03','04','07','08']){
  const date=`2026-12-${day}`,id=crypto.randomUUID();
  const report={duty_date:date,team_id:'maen',teacher_names:['ครูกรอกเอง','ครูคนที่สอง'],outcome:'normal',details:'ทดสอบเฉพาะบนเครื่อง',action_taken:'',photos:[{}]};
  const {rows}=await db.query(`select * from public.cs_admin_manage_practice_report('create',$1,$2::jsonb)`,[id,JSON.stringify(report)]);
  const schedule=practiceSchedule(date);
  assert.equal(rows[0].start_time,schedule.start?`${schedule.start}:00`:null);assert.equal(rows[0].end_time,`${schedule.end}:00`);
 }
 for(const date of ['2026-12-01','2026-12-05','2026-12-06','2026-12-09','2026-11-07']){
  await assert.rejects(db.query(`insert into public.cs_practice_reports(id,duty_date,team_id,teacher_name,outcome,details,end_time,confirmed) values ($1,$2,'maen','ครูทดสอบ','normal','ทดสอบ','18:00',true)`,[crypto.randomUUID(),date]),/check constraint/);
 }
 await assert.rejects(db.query(`insert into public.cs_practice_reports(id,duty_date,team_id,teacher_name,outcome,details,end_time,confirmed) values ($1,'2026-12-02','maen','ครูทดสอบ','normal','ทดสอบ','20:00',true)`,[crypto.randomUUID()]),/check constraint/);
 assert.equal((await db.query(`select count(*)::int n from public.cs_practice_reports where duty_date='2026-11-02'`)).rows[0].n,1);
 console.log('PASS PostgreSQL: all 5 December dates, manual names, admin RPC times match shared calendar, invalid dates/times rejected, November preserved');
} finally {await db.close();}
