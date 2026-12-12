# 🎬 Clip Studio Vault — คลังเก็บรายละเอียดและไฟล์คลิป AI (3 ช็อต)

เว็บแอป (**Android PWA / WebAPK**) และโปรเจกต์ **Android APK (Capacitor)** สำหรับจัดเก็บรายละเอียดการสร้างคลิปวิดีโอ AI 3 ช็อต และคลังไฟล์สื่อเมื่อผลิตเสร็จ เก็บข้อมูลไว้ในเครื่อง (`localStorage` + `IndexedDB`) พร้อมเชื่อมโยงจาก **Claude** และ **ทำงานร่วมกันระหว่างแอป Android ↔ หน้าเว็บแอป** (ใช้งานเองได้ฟรี 100%)

## 🔗 ลิงก์ใช้งาน
- **เว็บแอป (เปิดใน Chrome Android แล้วกด "ติดตั้งแอป" ได้เลย):** `https://isaradec16-eng.github.io/clip-studio-vault/`
- **ดาวน์โหลดไฟล์ `.apk` (Build ฟรีบน GitHub Actions):** `https://github.com/isaradec16-eng/clip-studio-vault/actions`
- **คู่มือติดตั้งบน Android & ซิงก์กับเว็บแอป:** [`ANDROID_INSTALL_GUIDE.md`](./ANDROID_INSTALL_GUIDE.md)
- **นโยบายความเป็นส่วนตัว:** `https://isaradec16-eng.github.io/clip-studio-vault/privacy.html`

## ✨ ฟีเจอร์หลัก

1. **🔗 เชื่อมโยงจาก Claude + ตรวจจับการนำเข้าด้วย "ชื่อคลิป"**
   - กดปุ่ม **เชื่อมจาก Claude** เพื่อคัดลอกคำสั่งไปวางใน Claude
   - กดลิงก์จาก Claude เข้าเว็บแอป (`#add?...`, `#data=...`) หรือเข้าแอป Android (`clipvault://add?...`)
   - ตรวจจับชื่อคลิปอัตโนมัติ หากมีชื่อคลิปเดิมอยู่แล้วจะแนะนำ **🔄 อัปเดตรวมเข้าคลิปเดิม** โดยเก็บไฟล์สื่อเดิมไว้ครบ
2. **📋 เก็บรายละเอียดการสร้างคลิปครบทุกช่อง**
   - **ชื่อคลิป (Title)**, **คำอธิบาย (Description)**, **แท็ก (Tags)**, **ลิงก์อ้างอิง/เผยแพร่**
   - **3 ช็อต (ช็อต 1–3):** 📝 บท, 🎙️ พากย์, 🖼️ Prompt ภาพ, 🎬 Prompt Flow (+ ปุ่มคัดลอก 1 คลิก + **✨ Smart Paste**)
   - **CTA** และ **หัวข้อที่แนะนำต่อไป** (+ ปุ่ม **`+ สร้างคลิปนี้`**)
3. **🎬 คลังสื่อที่สร้างเสร็จ (IndexedDB + URL)**
   - **คลิปเต็ม (Full Video)**, **คลิปแยกทั้ง 3 ช็อต**, **ภาพที่เจนได้ (ช็อต 1–3 + ภาพเพิ่มเติมไม่จำกัด)**
4. **🤖 ติดตั้งเป็นแอป Android ฟรี + ทำงานร่วมกับหน้าเว็บแอป**
   - **ติดตั้งผ่าน Chrome 1 คลิก (`📲 ติดตั้งแอป`):** ได้ WebAPK ลงหน้าจอมือถือ ทำงานออฟไลน์ได้ (`sw.js`) และรับแชร์จากแอปอื่นบน Android ได้
   - **Build ไฟล์ `.apk` ฟรีอัตโนมัติ:** ผ่าน `.github/workflows/android-apk.yml` พร้อมต่อยอดสร้าง `.aab` ขึ้น Google Play Store ในอนาคต
   - **ทำงานร่วมกับหน้าเว็บแอป:** ปุ่ม **`📤 ส่งไปแอป / อีกเครื่อง`** (Android Share Sheet) และ **ซิงก์อัตโนมัติผ่าน Supabase ฟรี (ไม่บังคับ)**

## 📁 โครงสร้างไฟล์
- `index.html` — หน้าเว็บแอปหลัก (รันได้ทั้งบน GitHub Pages, Chrome WebAPK และภายในไฟล์ APK)
- `manifest.json`, `sw.js`, `icons/` — ไฟล์ PWA ออฟไลน์, Web Share Target และไอคอน PNG
- `package.json`, `capacitor.config.json`, `scripts/` — คอนฟิกและสคริปต์สร้างโปรเจกต์ Capacitor Android
- `.github/workflows/android-apk.yml` — Workflow สร้างไฟล์ `ClipStudioVault-Android.apk` ฟรีบน GitHub Actions
- `ANDROID_INSTALL_GUIDE.md` — คู่มือติดตั้งใช้งานบน Android ฟรีทั้ง 2 วิธี และวิธีซิงก์กับหน้าเว็บแอป
