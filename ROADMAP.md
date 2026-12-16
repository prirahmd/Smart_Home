# Roadmap Proyek Smart Home (Arduino UNO + Firebase + Web App)

Dokumen ini merupakan panduan tahapan pengerjaan proyek **Aplikasi Web Smart Home** agar pengembangan **Laptop A (Hardware Arduino UNO & Skrip Bridge)** dan **Laptop B (Web App Dashboard)** dapat berjalan paralel hingga tahap integrasi dan demo.

---

## Ringkasan Arsitektur & Pembagian Jalur

```text
[Maket Arduino UNO] <--- USB Serial (9600 baud) ---> [Laptop A: Skrip Bridge (Python/Node.js)]
                                                                    ^
                                                                    | Internet (HTTPS / WebSocket)
                                                                    v
[Browser HP / PC: Web App] <--- Firebase Web SDK ---> [Firebase Realtime Database (Cloud)]
```

- **Laptop A (Hardware & Bridge):** Perakitan rangkaian 3 area maket, firmware Arduino UNO (`.ino`), dan skrip Bridge (USB Serial ↔ Firebase).
- **Laptop B (Web App):** Dashboard *mobile-first* berbasis React (Vite), Tailwind CSS, dan Firebase Web SDK v10+.

---

## Fase 0 — Persiapan & Setup Cloud (Hari 1)
*Dikerjakan bersama di awal agar Laptop A dan Laptop B menggunakan kontrak data yang identik.*

- [x] Buat proyek baru di **Firebase Console** (Spark Plan — Gratis).
- [x] Aktifkan **Firebase Realtime Database** dan atur *Database Rules* untuk pengembangan di node `/smarthome`.
- [x] Inisialisasi struktur JSON awal di `/smarthome` sesuai kontrak data Bagian 5 PRD:
  - `/smarthome/meta` (`device_online`, `last_seen`)
  - `/smarthome/sensors` (`temperature`, `humidity`, `motion_detected`, `is_raining`, `water_level`)
  - `/smarthome/status` (`lamp`, `lamp_mode`, `canopy`, `canopy_mode`)
  - `/smarthome/commands` (`lamp`, `canopy`, `lcd_message`, `command_id`)
  - `/smarthome/events` (`last_alert`, `alert_timestamp`)
- [x] Distribusikan kredensial Firebase:
  - **Laptop B:** salin `.env.example` menjadi `.env` dan isi variabel `VITE_FIREBASE_*`.
  - **Laptop A:** siapkan `DATABASE_URL` / kredensial untuk skrip Bridge (bagikan via chat pribadi, jangan disimpan di repo publik).

---

## Fase 1 — Pengembangan Paralel (Hari 2–4)

### Jalur A — Web App Dashboard (Laptop B)
- [x] **1.1 Inisialisasi Proyek:** Setup React (Vite), Tailwind CSS v4, Lucide Icons, Firebase SDK, dan `.env.example`.
- [x] **1.2 Komponen UI Mobile-First:**
  - `Header`: Judul aplikasi & badge `Online` / `Perangkat Offline` (> 10 detik dari `meta/last_seen`).
  - `FrontAreaCard`: Banner notifikasi Tamu/Kurir + *Tandai Dibaca*, pratinjau LCD 16x2, 4 tombol *Quick Reply*, input kustom ASCII (maks. 32 karakter), *Kirim ke LCD*, & *Reset LCD*.
  - `LivingRoomCard`: Monitor Suhu (°C) & Kelembapan (%), status PIR, status lampu aktual, & tombol mode `ON`/`OFF`/`AUTO`.
  - `LaundryAreaCard`: Status cuaca (*Cerah*/*Hujan*), posisi kanopi aktual, & tombol mode `TUTUP`/`BUKA`/`AUTO`.
  - `ActivityLog`: Riwayat 5–10 kejadian terakhir secara real-time (`HH:MM:SS`).
- [x] **1.3 Demo Mode & Panel Simulasi Lengkap:**
  - Tambahkan sakelar toggle **Demo Mode** di header (otomatis aktif jika `.env` kosong).
  - Lengkapi panel simulasi untuk tes bel Tamu, Kurir, Hujan, PIR, status Offline, serta perubahan Suhu & Kelembapan.
- [x] **1.4 Pengujian Mandiri (Web App + Firebase Console):**
  - Uji responsivitas di layar mobile (`360px–430px`) tanpa *horizontal scroll*.
  - Uji perubahan data manual di Firebase Console → pastikan angka & status di Web App berubah dalam `< 1 detik`.

### Jalur B — Hardware Arduino UNO & Skrip Bridge (Laptop A)
- [x] **1.1 Sketsa Kalibrasi & Unit Test Komponen** (`arduino/calibration_test/calibration_test.ino`) — *siap di-upload ke Arduino fisik untuk cek tiap pin:*
  - **Area Depan (Teras):** Tombol Hijau (`D5`), Tombol Kuning (`D6`), Active Buzzer (`D7`), LCD 16x2 I2C (`A4` SDA & `A5` SCL).
  - **Area Dalam (Ruang Tengah):** DHT11 (`D2`), PIR (`D3`), Sensor Suara `DO` (`D4`), 2x LED Putih (`D9`).
  - **Area Jemuran (Belakang):** Sensor Air/Hujan (`A0`), Servo SG90 (`D10`).
- [x] **1.2 Firmware Terpadu Arduino UNO (`.ino`):** (`arduino/smart_home_uno/smart_home_uno.ino`)
  - Bel Pintu: Tombol Hijau → buzzer 2x pelan (`GUEST`), Tombol Kuning → buzzer 3x cepat (`PARCEL`).
  - LCD 16x2: tampilkan pesan balasan dari Web App, lalu kembali ke standby suhu/kelembapan setelah timeout atau perintah reset (`""`).
  - Lampu Ruangan: PIR menyalakan lampu (auto-off 15 detik tanpa gerak), Sensor Suara 1x tepuk nyala / 2x tepuk mati, serta dukungan *override* `ON`/`OFF`/`AUTO`.
  - Kanopi Jemuran: Sensor air basah → Servo menutup otomatis; kering → membuka otomatis (mode `AUTO`), serta dukungan *override* `COVER`/`UNCOVER`/`AUTO`.
  - Protokol Serial `9600 baud` untuk kirim pembacaan sensor/event dan menerima perintah dari Laptop A.
- [x] **1.3 Skrip Bridge (Node.js di Laptop A):** (`bridge/index.js`, `bridge/simulate.js`, `bridge/e2e-test.js`)
  - Membaca data Serial dari Arduino dan menuliskannya ke `/smarthome/sensors`, `/smarthome/status`, dan `/smarthome/events`.
  - Mengirim heartbeat `/smarthome/meta/last_seen` (Unix timestamp ms) setiap 2,5 detik.
  - Memantau `/smarthome/commands` berdasarkan perubahan `command_id` dan meneruskannya ke Arduino via Serial.

---

## Fase 2 — Integrasi End-to-End (Hari 5)
*Seluruh 5 skenario telah lolos uji otomatis live ke Firebase via `npm run test:e2e --prefix bridge` (dan siap diuji interaktif lewat `npm run simulate --prefix bridge` maupun dengan Arduino fisik).*

| No | Skenario Uji | Ekspektasi Hasil | Uji Live Firebase | Uji Fisik Maket |
| :---: | :--- | :--- | :---: | :---: |
| 1 | **Bel Tamu & Kurir** | Tekan tombol fisik `D5`/`D6` → Buzzer berbunyi sesuai pola → Banner notifikasi muncul di Web App `< 1 detik`. | [x] | [ ] |
| 2 | **Balasan LCD 16x2** | Kirim *Quick Reply* atau teks kustom ASCII (≤ 32 karakter) → Tampil rapi 2 baris di LCD fisik → Klik *Reset LCD* kembali ke suhu/kelembapan. | [x] | [ ] |
| 3 | **Kontrol Lampu** | Gerakan PIR / tepuk tangan menyalakan LED saat `AUTO` → Tekan `ON`/`OFF` di Web App untuk *override* → Kembali ke `AUTO`. | [x] | [ ] |
| 4 | **Jemuran Anti-Hujan** | Teteskan air pada sensor `A0` → Status berubah *Hujan* & Servo SG90 menutup kanopi → Uji *override* `BUKA`/`TUTUP`/`AUTO`. | [x] | [ ] |
| 5 | **Deteksi Offline** | Hentikan skrip Bridge / cabut USB Arduino > 10 detik → Badge di Web App berubah menjadi **`Perangkat Offline`**. | [x] | [ ] |

---

## Fase 3 — Perakitan Maket, Kalibrasi & Demo (Hari 6–7)

- [x] **Konfigurasi Deployment Web App:** Siap deploy 1 perintah ke **Firebase Hosting** (`firebase.json`, `.firebaserc`, `npm run deploy:firebase`) maupun **Vercel** (`vercel.json`).
- [x] **Panduan Demo & Troubleshooting Presentasi:** Tersedia lengkap di [DEMO_GUIDE.md](DEMO_GUIDE.md) termasuk rencana darurat **Demo Mode**.
- [ ] **Perakitan Fisik Maket (Hardware):** Pasang seluruh komponen di 3 area (Teras, Ruang Tengah, Jemuran) dengan jalur kabel yang rapi dan aman.
- [ ] **Kalibrasi Sensor & Aktuator Fisik:** Jalankan `arduino/calibration_test/calibration_test.ino` untuk menentukan alamat I2C LCD, ambang sensor air `A0`, sudut Servo SG90, serta sensitivitas potensiometer PIR & Sensor Suara.
- [ ] **Gladi Resik Presentasi:** Uji seluruh alur demo dengan maket fisik mengikuti urutan di [DEMO_GUIDE.md](DEMO_GUIDE.md).
