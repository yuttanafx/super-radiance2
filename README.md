# FESS-07 · สมุดบันทึกผลทดลอง Superradiance (Next.js)

พอร์ตจากไฟล์ HTML เดี่ยว มาเป็นแอป Next.js สำหรับ deploy บน Vercel มีการเปลี่ยนแปลงหลัก 3 อย่าง:

1. **พื้นหลังอนิเมชันแบบกาแล็กซี/รังสีคอสมิก** — วาดด้วย Canvas (`components/GalaxyBackground.tsx`)
   เป็นก้อนเนบิวลาสีอำพัน/ฟ้า/ม่วงไล่เฉดอ่อน-แก่ ลอยเคลื่อนไหวช้า ๆ พร้อมดาวระยิบระยับและเส้นรังสี
   คอสมิกที่พุ่งผ่านเป็นระยะ (โหมดกลางคืน) แทนที่เลเยอร์ควัน CSS เดิม เคารพ `prefers-reduced-motion`
2. **ฐานข้อมูลย้ายไป Firebase (Firestore)** — แทนที่ `window.storage` เดิมด้วย Firestore
   (`lib/firebase.ts`, `lib/entries.ts`) ข้อมูลจะซิงก์แบบเรียลไทม์ข้ามอุปกรณ์
3. **ระบบรหัสผ่านหน้าเว็บ** — มีหน้า `/login`, ตรวจรหัสผ่านผ่าน `/api/login`,
   และ `middleware.ts` จะกันทุกหน้าไว้จนกว่าจะมีคุกกี้ล็อกอินที่ถูกต้อง

## เริ่มต้นใช้งาน

```bash
npm install
cp .env.local.example .env.local
```

แก้ค่าใน `.env.local`:

- `NEXT_PUBLIC_FIREBASE_*` — ก็อปจาก Firebase Console → Project settings → General →
  Your apps → SDK setup and configuration (ต้องสร้างโปรเจกต์ Firebase และเปิดใช้ **Firestore
  Database** ก่อน)
- `SITE_PASSWORD` — รหัสผ่านที่ใช้เข้าเว็บ
- `AUTH_SECRET` — สตริงสุ่มยาว ๆ ใช้เซ็นคุกกี้ล็อกอิน (ตั้งแล้วอย่าเปลี่ยนบ่อย ไม่งั้นทุกคนจะหลุดล็อกอิน)

ตั้งกติกา Firestore ตามตัวอย่างใน `firestore.rules` (วางใน Firebase Console → Firestore →
Rules) — ตอนนี้ collection เปิดสาธารณะและพึ่งรหัสผ่านหน้าเว็บเป็นด่านป้องกันหลัก ถ้าต้องการ
ความปลอดภัยสูงขึ้นให้เพิ่ม Firebase App Check หรือย้าย read/write ไปผ่าน API route ที่ตรวจคุกกี้ก่อน

วางไฟล์วิดีโอ `movera.mp4` ไว้ที่ `public/movera.mp4` (ไฟล์เดิมที่ใช้ในหัวเว็บ)

รันเดฟ:

```bash
npm run dev
```

## Deploy ขึ้น Vercel

1. Push โปรเจกต์นี้ขึ้น GitHub
2. Import เข้า Vercel
3. ใส่ Environment Variables ให้ครบทุกตัวใน `.env.local.example` (ทั้ง Production/Preview)
4. Deploy — Vercel จะ build ด้วย `next build` อัตโนมัติ

## โครงสร้างไฟล์

```
app/
  layout.tsx          root layout + fonts
  globals.css          สไตล์ทั้งหมด (พอร์ตจากไฟล์เดิม)
  page.tsx             หน้าแดชบอร์ดหลัก
  login/page.tsx        หน้าใส่รหัสผ่าน
  api/login/route.ts    ตรวจรหัสผ่าน + เซ็ตคุกกี้
  api/logout/route.ts   ล้างคุกกี้
components/
  GalaxyBackground.tsx  พื้นหลังอนิเมชันกาแล็กซี/รังสีคอสมิก
  RotorPanel.tsx         การ์ดอนิเมชันโรเตอร์ + ปุ่มกลางวัน/กลางคืน
lib/
  firebase.ts            init Firebase app + Firestore
  entries.ts              CRUD ของบันทึก (subscribe/add/delete)
  categories.ts            รายการหมวดหมู่การวัด
  auth.ts                  เซ็น/ตรวจ token คุกกี้ล็อกอิน
middleware.ts              เช็คคุกกี้ก่อนเข้าทุกหน้า
```
