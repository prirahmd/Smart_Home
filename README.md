# Smart Home Control (Arduino UNO + Firebase + Web App)

Dashboard pemantauan dan kendali maket rumah pintar berbasis web (*mobile-first*) yang terhubung secara *real-time* ke **Arduino UNO** melalui **Firebase Realtime Database**.

## Arsitektur Sistem

```text
[Maket Arduino UNO] <--- USB Serial (9600 baud) ---> [Laptop A: Skrip Bridge (Python/Node.js)]
                                                                    ^
                                                                    | HTTPS / WebSocket
                                                                    v
[Browser HP / PC: Web App] <--- Firebase Web SDK ---> [Firebase Realtime Database]
```

## Fitur Utama
- **Area Depan (Teras):** Notifikasi bel pintu *real-time* (Tamu & Kurir Paket), 4 balasan cepat (*Quick Reply*), pesan kustom ASCII (maks. 32 karakter) ke LCD 16x2, pratinjau LCD 16x2, dan tombol Reset LCD.
- **Area Dalam (Ruang Tengah):** Monitor Suhu (°C) & Kelembapan (%), indikator sensor gerak PIR, status lampu aktual, dan kontrol mode lampu (`ON` / `OFF` / `AUTO`).
- **Area Jemuran (Belakang):** Status cuaca (*Cerah* / *Hujan*), posisi kanopi aktual, dan kontrol kanopi Servo SG90 (`TUTUP` / `BUKA` / `AUTO`).
- **Log Aktivitas & Status Koneksi:** Riwayat 10 kejadian terakhir (`HH:MM:SS`) serta deteksi otomatis `Online` / `Perangkat Offline` (> 10 detik).

## Cara Menjalankan (Web App — Laptop B)

1. Clone repositori ini:
   ```bash
   git clone https://github.com/prirahmd/Smart_Home.git
   cd Smart_Home
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. Siapkan konfigurasi Firebase:
   - Salin `.env.example` menjadi `.env`
   - Isi nilai `VITE_FIREBASE_*` dari pemilik proyek (jangan pernah commit file `.env` ke GitHub).
   - *(Jika `.env` dibiarkan kosong, aplikasi otomatis berjalan dalam Mode Simulasi / Mock Data.)*
4. Jalankan server lokal:
   ```bash
   npm run dev
   ```

## Panduan Kolaborasi Tim
- **Laptop B (Web App):** bekerja di folder `src/`.
- **Laptop A (Arduino & Bridge):**
  - Firmware Arduino UNO: [arduino/smart_home_uno/smart_home_uno.ino](arduino/smart_home_uno/smart_home_uno.ino) (lihat panduan wiring di [arduino/README.md](arduino/README.md)).
  - Skrip Bridge Node.js: [bridge/index.js](bridge/index.js) (lihat panduan instalasi di [bridge/README.md](bridge/README.md)).
- **Kontrak Data Firebase:** lihat [firebase/smarthome-seed.json](firebase/smarthome-seed.json) dan [ROADMAP.md](ROADMAP.md).

### Alur Git Harian
```bash
# Tarik pembaruan terbaru sebelum mulai bekerja
git pull origin main

# Setelah selesai mengedit
git add .
git commit -m "deskripsi singkat perubahan"
git push origin main
```
