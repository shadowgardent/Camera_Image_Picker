# 📸 Camera & Image Picker — Expo React Native

แอปกล้องถ่ายรูปและเลือกรูปภาพ สร้างด้วย **Expo SDK 57** + **React Native 0.86** พร้อมระบบ Permission UX ที่สมบูรณ์, ฟิลเตอร์ 3 แบบ, Preview/Retake/Remove, และจำลองการ Upload

---

## 📋 สารบัญ

- [ฟีเจอร์](#-ฟีเจอร์)
- [สถาปัตยกรรม](#-สถาปัตยกรรม)
- [Permission UX Flow](#-permission-ux-flow)
- [ฟิลเตอร์](#-ฟิลเตอร์-3-แบบ)
- [File Validation](#-file-validation)
- [URI ชั่วคราว vs ไฟล์ที่ Upload](#-uri-ชั่วคราว-vs-ไฟล์ที่-upload)
- [การติดตั้ง](#-การติดตั้ง)
- [โครงสร้างโปรเจกต์](#-โครงสร้างโปรเจกต์)
- [เทคโนโลยีที่ใช้](#-เทคโนโลยีที่ใช้)

---

## ✨ ฟีเจอร์

| ฟีเจอร์ | รายละเอียด |
|---------|-----------|
| 📷 **ถ่ายรูป** | ถ่ายรูปด้วย `CameraView` รองรับสลับกล้องหน้า/หลัง |
| 🖼️ **เลือกจากคลัง** | เลือกรูปจาก Photo Library ด้วย `expo-image-picker` |
| 🎨 **ฟิลเตอร์ 3 แบบ** | ปกติ, ขาวดำ, สดใส — เลือกได้ทั้งตอนถ่ายและตอน Preview |
| ✂️ **ครอปรูป** | ครอปรูปก่อนเลือก (allowsEditing) |
| 👁️ **Preview** | แสดงตัวอย่างรูปก่อน upload |
| 🔄 **Retake / Choose again** | ถ่ายใหม่หรือเลือกรูปใหม่ได้ |
| 🗑️ **Remove** | ลบรูปออกจาก draft |
| 🔐 **Permission UX** | ขอ permission ตามบริบท ไม่ขอตอนเปิดแอป |
| ⬆️ **จำลอง Upload** | จำลองการ upload พร้อม loading indicator |
| 📱 **Action Sheet** | "ถ่ายรูป / เลือกจากคลัง / ยกเลิก" |

---

## 🏗️ สถาปัตยกรรม

```
src/
├── app/
│   ├── _layout.tsx          # Root layout (ThemeProvider + Tabs)
│   ├── index.tsx            # หน้า Home
│   ├── camera.tsx           # 📸 หน้า Camera (ฟีเจอร์หลัก)
│   └── explore.tsx          # หน้า Explore
├── components/
│   ├── app-tabs.tsx         # Tab navigator (Native)
│   ├── app-tabs.web.tsx     # Tab navigator (Web)
│   ├── themed-text.tsx      # Text component ที่รองรับ Theme
│   ├── themed-view.tsx      # View component ที่รองรับ Theme
│   └── ...
├── constants/
│   └── theme.ts             # Colors, Spacing, Fonts
└── hooks/
    ├── use-theme.ts         # Hook สำหรับ theme colors
    └── use-color-scheme.ts  # Hook สำหรับ dark/light mode
```

### หน้า Camera (`camera.tsx`) มี 3 สถานะหลัก:

```
┌─────────────────┐
│   Empty State   │ ← ยังไม่มีรูป → แสดงปุ่ม "เพิ่มรูป"
│  (เริ่มต้น)      │
└────────┬────────┘
         │ กด "เพิ่มรูป"
         ▼
┌─────────────────┐
│  Action Sheet   │ ← ถ่ายรูป / เลือกจากคลัง / ยกเลิก
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌────────┐ ┌──────────┐
│ Camera │ │ Gallery  │
│  View  │ │  Picker  │
└───┬────┘ └────┬─────┘
    │           │
    └─────┬─────┘
          ▼
┌─────────────────┐
│  Preview Mode   │ ← แสดงรูป + ฟิลเตอร์ + ปุ่ม Actions
│  (ตัวอย่างรูป)   │
└─────────────────┘
```

---

## 🔐 Permission UX Flow

> **หลักการสำคัญ:** ไม่ขอ Permission ตอนเปิดแอป ขอเมื่อผู้ใช้เข้าใจบริบทและเริ่มใช้ฟีเจอร์

```
ผู้ใช้กด "เพิ่มรูป"
  → อธิบายว่าต้องใช้รูปทำอะไร (ผ่าน UI)
  → แสดง Action Sheet
    │
    ├─ "ถ่ายรูป" → ขอ Camera Permission
    │   ├─ ✅ Granted → เปิด CameraView ทันที
    │   ├─ ❌ Denied + canAskAgain=true → แสดงปุ่ม "อนุญาต" ให้ลองใหม่
    │   └─ 🚫 Denied ถาวร (canAskAgain=false) → ปุ่ม "เปิดการตั้งค่า" + ทางเลือกข้าม
    │
    ├─ "เลือกจากคลัง" → ขอ Media Library Permission
    │   ├─ ✅ Granted → เปิด Image Picker
    │   ├─ ❌ Denied + canAskAgain=true → ขอใหม่อัตโนมัติ
    │   └─ 🚫 Denied ถาวร → Alert พร้อมปุ่มเปิด Settings
    │
    └─ "ยกเลิก" → ปิด Action Sheet (ข้อมูลฟอร์มเดิมยังอยู่)
```

### `canAskAgain` เปลี่ยน UX อย่างไร?

| `canAskAgain` | UX |
|---------------|-----|
| `true` | แสดงปุ่ม "อนุญาต" — ระบบจะแสดง dialog ขอ permission อีกครั้ง |
| `false` | แสดงปุ่ม "เปิดการตั้งค่า" — ผู้ใช้ต้องไปเปิดเองในหน้า Settings ของแอป |

---

## 🎨 ฟิลเตอร์ 3 แบบ

| # | ฟิลเตอร์ | Icon | CSS Filter | รายละเอียด |
|---|----------|------|-----------|-----------|
| 1 | **ปกติ** (Normal) | 📷 | ไม่มี | ภาพต้นฉบับ ไม่ปรับแต่ง |
| 2 | **ขาวดำ** (B&W) | 🌑 | `grayscale(1)` | แปลงเป็นภาพขาวดำ |
| 3 | **สดใส** (Vivid) | 🌈 | `saturate(1.8) contrast(1.15)` | เพิ่มความอิ่มสีและคอนทราสต์ |

- สามารถเลือกฟิลเตอร์ได้ **ตอนถ่ายรูป** (ในหน้ากล้อง) และ **ตอน Preview** (หลังถ่าย/เลือกแล้ว)
- ฟิลเตอร์ใช้ CSS filter property ผ่าน `expo-image`

---

## 🔍 File Validation

### Client-side (ทำในแอป)
- ✅ จำกัดประเภทไฟล์: `mediaTypes: ['images']` — รับเฉพาะรูปภาพ
- ✅ จำกัดขนาดไฟล์: ไม่เกิน **10MB**
- ✅ บีบอัดคุณภาพ: `quality: 0.8`
- ✅ อนุญาตครอป: `allowsEditing: true`

### Server-side (ทำที่ Backend — แนะนำ)
- ⚠️ ตรวจ **MIME type** จริง (อย่าเชื่อเพียง file extension จาก client)
- ⚠️ ตรวจ **ขนาดไฟล์** ซ้ำ
- ⚠️ สแกนไฟล์หาโค้ดอันตราย

> **เพราะเหตุใด backend ต้อง validate รูปซ้ำ?**
>
> Client-side validation สามารถถูก bypass ได้ง่าย ผู้ไม่หวังดีสามารถส่ง request ตรงไปยัง API โดยไม่ผ่านแอป file extension อาจไม่ตรงกับ MIME type จริง (เช่น ไฟล์ `.jpg` ที่จริงๆ เป็น `.exe`) ดังนั้น backend จึงต้องเป็นด่านสุดท้ายในการตรวจสอบความถูกต้องของไฟล์

---

## 💾 URI ชั่วคราว vs ไฟล์ที่ Upload

| | URI ชั่วคราว (Local) | ไฟล์ที่ Upload แล้ว (Server) |
|---|---|---|
| **ที่เก็บ** | Cache ในเครื่อง | Server/Cloud Storage |
| **อายุ** | หายเมื่อล้าง cache หรือลบแอป | ถาวร จนกว่าจะลบ |
| **เข้าถึง** | เฉพาะเครื่องนี้ | จากทุกอุปกรณ์ |
| **ความเร็ว** | เร็วมาก (อ่านจากเครื่อง) | ขึ้นอยู่กับ network |
| **การใช้งาน** | เหมาะสำหรับ draft / preview | เหมาะสำหรับข้อมูลถาวร |

> **ควรเก็บรูปไว้ที่ใดเมื่อผู้ใช้ยังไม่ submit form?**
>
> เก็บ URI ชั่วคราวไว้ใน state ของ form (draft) ยังไม่ต้อง upload จนกว่าผู้ใช้จะกด submit เพื่อประหยัด bandwidth และ storage ในกรณีที่ผู้ใช้เปลี่ยนใจ

---

## 🚀 การติดตั้ง

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- Android Studio / Xcode (สำหรับ emulator) หรือ Expo Go app

### ขั้นตอน

```bash
# 1. Clone โปรเจกต์
git clone https://github.com/shadowgardent/Camera_Image_Picker.git
cd Camera_Image_Picker

# 2. ติดตั้ง dependencies
npm install

# 3. รันแอป
npx expo start
```

### รันบนแพลตฟอร์มต่างๆ

```bash
# Android
npx expo start --android

# iOS
npx expo start --ios

# Web
npx expo start --web
```

> **หมายเหตุ:** ฟีเจอร์กล้องต้องทดสอบบนอุปกรณ์จริงหรือ emulator ที่รองรับกล้อง ไม่สามารถใช้กล้องบน Web browser ได้อย่างเต็มที่

---

## 📁 โครงสร้างโปรเจกต์

```
Camera_Image_Picker/
├── assets/
│   └── images/
│       └── tabIcons/
│           ├── home.png          # ไอคอน Home tab
│           ├── camera.png        # ไอคอน Camera tab
│           └── explore.png       # ไอคอน Explore tab
├── src/
│   ├── app/
│   │   ├── _layout.tsx          # Root layout + Theme
│   │   ├── index.tsx            # Home screen
│   │   ├── camera.tsx           # 📸 Camera screen (main feature)
│   │   └── explore.tsx          # Explore screen
│   ├── components/
│   │   ├── app-tabs.tsx         # Bottom tabs (Native)
│   │   ├── app-tabs.web.tsx     # Bottom tabs (Web)
│   │   ├── themed-text.tsx      # Themed Text component
│   │   └── themed-view.tsx      # Themed View component
│   ├── constants/
│   │   └── theme.ts             # Design tokens
│   └── hooks/
│       └── use-theme.ts         # Theme hook
├── app.json                     # Expo config
├── package.json                 # Dependencies
├── tsconfig.json                # TypeScript config
└── README.md                    # 📄 This file
```

---

## 🛠️ เทคโนโลยีที่ใช้

| เทคโนโลยี | เวอร์ชัน | หน้าที่ |
|-----------|---------|--------|
| **Expo SDK** | 57 | Framework หลัก |
| **React Native** | 0.86 | Mobile UI Framework |
| **React** | 19.2 | UI Library |
| **TypeScript** | 6.0 | Type Safety |
| **expo-camera** | 57.x | `CameraView` + `useCameraPermissions` |
| **expo-image-picker** | 57.x | `launchImageLibraryAsync` + permission |
| **expo-image** | 57.x | Image component พร้อม filter |
| **expo-router** | 57.x | File-based routing + Tabs |
| **react-native-safe-area-context** | 5.x | Safe area insets |

---

## 📝 API ที่ใช้ (Expo SDK 57)

### expo-camera
```tsx
import { CameraView, useCameraPermissions } from 'expo-camera';

const [permission, requestPermission] = useCameraPermissions();
const cameraRef = useRef<React.ComponentRef<typeof CameraView>>(null);

// ถ่ายรูป
const photo = await cameraRef.current?.takePictureAsync({ quality: 0.8 });

// สลับกล้อง
<CameraView facing="back" />  // หรือ "front"
```

### expo-image-picker
```tsx
import * as ImagePicker from 'expo-image-picker';

// ขอ permission
const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
// permission.granted, permission.canAskAgain

// เลือกรูป
const result = await ImagePicker.launchImageLibraryAsync({
  mediaTypes: ['images'],     // SDK 57: ใช้ array ของ string literal
  allowsEditing: true,
  quality: 0.8,
});

if (!result.canceled) {
  const asset = result.assets[0];
  // asset.uri, asset.fileSize, asset.width, asset.height
}
```

---

## ✅ Definition of Done

- [x] แอปไม่ crash เมื่อปฏิเสธ Permission
- [x] ไม่ขอ Permission ก่อนผู้ใช้เริ่มฟีเจอร์
- [x] ผู้ใช้ยกเลิก Camera/Picker แล้วข้อมูลฟอร์มเดิมยังอยู่
- [x] รูปมี Preview และ Remove/Replace action
- [x] อธิบายได้ว่า URI ชั่วคราวต่างจากไฟล์ที่ upload แล้วอย่างไร
- [x] มีฟิลเตอร์ 3 แบบ (ปกติ, ขาวดำ, สดใส)
- [x] Action Sheet "ถ่ายรูป / เลือกจากคลัง / ยกเลิก"
- [x] รองรับ Permission denied + เปิด Settings เมื่อถามซ้ำไม่ได้
- [x] Client-side file validation (ขนาด ≤ 10MB, เฉพาะ images)

---

## 📄 License

MIT License — ดูไฟล์ [LICENSE](LICENSE)
