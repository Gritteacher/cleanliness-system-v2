# Clean & Care — Cleanliness System V3

ระบบติดตามการดูแลพื้นที่ของคณะสี โรงเรียนเทพศิรินทร์ นนทบุรี สร้างด้วย React, Vite และ Supabase

## ความสามารถหลัก

- Public Scoreboard แสดงคะแนนรวมและผลรายพื้นที่ที่เผยแพร่แล้ว
- Login ด้วยบัญชี Supabase Auth เดิม และตรวจสิทธิ์จาก `cs_profiles`
- President Workspace บันทึกการเข้าเวรและร่วมประเมินพื้นที่
- Admin Setup เปิดภาคเรียน เพิ่มพื้นที่ จับคู่ห้องกับคณะ และตั้งตารางเวร จ.–ศ.
- Row Level Security แยกสิทธิ์ `anon`, `president` และ `admin`
- รูปภาพเก็บใน private bucket `cs-duty-photos`
- Audit log สำหรับข้อมูลหลักและข้อมูลปฏิบัติงาน

ระบบ V3 ใช้ตารางที่ขึ้นต้นด้วย `cs_` จึงทำงานคู่กับ V2 เดิมได้ระหว่างการย้ายระบบ

## เริ่มต้นพัฒนา

```bash
npm install
npm run dev
```

สร้าง `.env.local` จาก `.env.example` แล้วกำหนด:

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-key
```

## ฐานข้อมูล

Migration หลักอยู่ที่:

```text
supabase/migrations/202608040001_cleanliness_v3_foundation.sql
```

Migration สร้าง 15 ตาราง, RLS policies, helper functions, audit triggers, private Storage bucket, ข้อมูล 5 คณะ และย้ายเฉพาะ identity/role จาก `profiles` เดิม โดยไม่ย้ายข้อมูลรหัสผ่าน

## ลำดับการตั้งค่าครั้งแรก

1. Login ด้วยบัญชี Admin
2. เปิดภาคเรียนในหน้า “จัดการระบบ”
3. เพิ่มพื้นที่ตรวจความสะอาด
4. จับคู่ห้อง/พื้นที่กับแต่ละคณะ
5. ตั้งตารางเวรวันจันทร์–ศุกร์
6. ตรวจหน้า “งานวันนี้” ด้วยบัญชีประธานคณะ

## Build

ต้องมี `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` สำหรับโปรเจกต์นี้ใน environment หรือไฟล์ `.env.local` ที่ไม่ commit ลง Git ก่อน build ใช้เฉพาะ publishable/anon key ห้ามใช้ secret/service_role key

```bash
npm run build
```

ผลลัพธ์อยู่ใน `dist/` พร้อม `build-info.json` สำหรับตรวจสอบไฟล์จริงก่อน deploy ระบบจะหยุด build หากค่าการเชื่อมต่อไม่ครบ ผิดโปรเจกต์ หรือใช้กุญแจที่ไม่ใช่ public key และ Wrangler จะปฏิเสธไฟล์ที่ไม่มีข้อมูลตรวจสอบ รุ่นไม่ตรง หรือไฟล์ถูกเปลี่ยนหลัง build

### Cloudflare production

**ต้อง merge PR เข้า `main` ก่อน release ทุกครั้ง** แล้ว fetch และใช้ checkout ที่สะอาดของ commit ล่าสุดจาก `origin/main` เท่านั้น ห้าม deploy จาก feature branch หรือสำเนาเก่า แม้เลขเวอร์ชันจะเหมือนกัน Wrangler จะตรวจทั้ง source commit, สถานะไฟล์, metadata และไฟล์เว็บจริงก่อนอัปโหลด

สำหรับเครื่องผู้ดูแลที่มีการเข้าสู่ระบบ Netlify เดิมไว้ สามารถนำค่าการเชื่อมต่อเดิมมาใช้เฉพาะใน process ของ build โดยไม่เขียนกุญแจลงไฟล์:

```bash
node --dns-result-order=ipv4first tools/cloudflare-settings.mjs build
npx wrangler deploy
```

เว็บไซต์จริงโฮสต์ที่ Cloudflare Workers (`colorteam-activities`) ตัวช่วยข้างต้นอ่านเฉพาะการตั้งค่าที่มีอยู่เดิมจาก Netlify ไม่ได้ย้ายโฮสต์หรือแก้ข้อมูลฐานข้อมูล

หากใช้ Workers Builds/CI ต้องตั้งทั้งสองค่าใน **Settings > Build > Build variables and secrets** ของช่องทางนั้นด้วย การมี runtime variables/secrets ใน Worker อย่างเดียวไม่ทำให้ Vite เห็นค่าตอน build ห้ามใช้ `--no-build` เพื่อข้ามการตรวจสอบของ Wrangler

หลาย worktree ในเครื่องนี้ชี้ไป Worker เดียวกัน การ deploy จาก worktree ใดก็ตามจะทับเว็บจริงทั้งหมด หากมีหลายแชตกำลังแก้โปรเจกต์ ให้รวมงานเข้า main และเลือก release เพียงครั้งเดียว ไม่ deploy แข่งกันเพื่อแก้อาการที่อีกงานนำไฟล์เก่าขึ้นมาทับ
