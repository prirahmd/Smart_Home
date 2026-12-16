# Panduan Demo, Deployment & Troubleshooting Presentasi

Dokumen ini menjadi panduan cepat untuk **deployment ke URL publik**, **urutan skenario demo presentasi**, dan **rencana cadangan (Demo Mode)** saat presentasi berlangsung.

---

## 1. Cara Deploy Web App ke URL Publik (Bisa Dibuka di HP Mana Saja)

### Opsi A — Firebase Hosting (Direkomendasikan, 1 Ekosistem dengan Database)
1. Login Firebase CLI sekali saja:
   ```powershell
   npx firebase-tools login
   ```
2. Build & deploy langsung ke `https://smart-home-uno-d23c0.web.app`:
   ```powershell
   npm run deploy:firebase
   ```

### Opsi B — Vercel (Otomatis Deploy Setiap Push GitHub)
1. Buka https://vercel.com/new → impor repositori GitHub **`prirahmd/Smart_Home`**.
2. Di menu **Environment Variables**, masukkan ke-7 variabel `VITE_FIREBASE_*` dari file `.env` lokal Anda.
3. Klik **Deploy** (konfigurasi `vercel.json` sudah siap pakai).

---

## 2. Checklist H-1 & Pra-Demo (5 Menit Sebelum Presentasi)

- [ ] **Laptop A (Hardware):**
  - Pastikan Arduino UNO sudah ter-upload `arduino/smart_home_uno/smart_home_uno.ino`.
  - Pastikan **Serial Monitor Arduino IDE tertutup**.
  - Jalankan `cd bridge && npm start` → pastikan muncul `[Serial] Arduino siap menerima perintah.`
- [ ] **Laptop B / HP (Web App):**
  - Buka Web App (URL publik atau `http://localhost:5173`).
  - Pastikan sakelar **Demo Mode** dalam posisi **OFF** dan badge status kanan atas berwarna hijau (**`Online`**).
- [ ] **Tanpa Hardware (Latihan / Pengujian Mandiri):**
  - Jalankan Virtual Arduino Simulator di terminal: `cd bridge && npm run simulate`.
  - Badge Web App otomatis berubah hijau (**`Online`**) dan bisa diuji interaktif lewat tombol keyboard `g`, `p`, `r`, `m`, `t`.

---

## 3. Urutan Skenario Presentasi Demo (±3–5 Menit)

1. **Perkenalan & Status Koneksi:**
   - Tunjukkan 3 area maket & dashboard *mobile-first* di HP dengan badge hijau **`Online`**.
2. **Demo Area Depan (Bel Pintu & LCD 16x2):**
   - Tekan **Tombol Hijau** (Tamu) → Buzzer berbunyi 2x pelan → Banner hijau *"Ada Tamu di Depan Pintu!"* muncul di HP.
   - Klik *Quick Reply* **`"Tunggu sebentar"`** → Teks langsung tampil di LCD 16x2 maket.
   - Tekan **Tombol Kuning** (Kurir) → Buzzer 3x cepat → Banner kuning *"Ada Kurir Paket!"* muncul → Kirim pesan kustom (tunjukkan penghitung `0/32` & filter emoji) → Klik **Reset LCD** kembali ke tampilan suhu.
3. **Demo Area Dalam (Ruang Tengah):**
   - Tunjukkan pembacaan **Suhu (°C)** & **Kelembapan (%)** dari DHT11.
   - Gerakkan tangan di depan **PIR** atau tepuk tangan (1x nyala, 2x mati) saat mode **`AUTO`**.
   - Tunjukkan *override* manual **`ON`** / **`OFF`** dari HP, lalu kembalikan ke **`AUTO`**.
4. **Demo Area Jemuran (Anti-Hujan):**
   - Teteskan sedikit air ke sensor air `A0` → Status HP berubah menjadi **"Hujan – Kanopi Menutup"** dan Servo SG90 menutup kanopi otomatis.
   - Tunjukkan *override* manual **`BUKA`** / **`TUTUP`** dari HP, lalu kembalikan ke **`AUTO`**.
5. **Demo Log Aktivitas & Deteksi Offline:**
   - Tunjukkan daftar **Log Aktivitas Singkat** (`HH:MM:SS`) di bagian bawah dashboard.
   - *(Opsional)* Hentikan skrip Bridge (`Ctrl+C`) selama >10 detik → tunjukkan badge otomatis berubah merah menjadi **`Perangkat Offline`**.

---

## 4. Rencana Darurat Saat Presentasi (Troubleshooting Cepat)

| Kendala Saat Demo | Solusi Instan |
| :--- | :--- |
| **Internet/Wi-Fi kampus mati atau sangat lambat** | Klik sakelar **`Demo Mode`** di pojok kanan atas Web App → seluruh fitur dashboard tetap bisa didemonstrasikan secara interaktif menggunakan Panel Simulasi. |
| **Bridge gagal membuka port COM** | Tutup Arduino IDE (Serial Monitor sering mengunci port COM), cabut-pasang kabel USB, lalu jalankan `npm run ports` di folder `bridge/`. |
| **Layar LCD menyala biru/hijau tapi teks kosong** | Putar potensiometer kontras biru di belakang modul I2C LCD, atau cek alamat I2C (`0x27` vs `0x3F`) menggunakan `arduino/calibration_test/calibration_test.ino`. |
| **Kanopi servo bergetar atau mentok** | Sesuaikan `CANOPY_OPEN_ANGLE` & `CANOPY_CLOSED_ANGLE` menggunakan sketsa `calibration_test.ino` (`S15`, `S90`, dll.). |
