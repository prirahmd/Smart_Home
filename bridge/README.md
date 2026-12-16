# Skrip Bridge USB Serial ↔ Firebase (Laptop A)

Skrip Node.js ini menjembatani **Arduino UNO** (via kabel USB Serial `9600 baud`) dengan **Firebase Realtime Database** (`/smarthome`) secara *real-time*.

## Persiapan di Laptop A

1. Pastikan **Node.js (v18+)** sudah terpasang.
2. Masuk ke folder `bridge` lalu install dependensi:
   ```bash
   cd bridge
   npm install
   ```
3. Siapkan konfigurasi `.env`:
   - Salin `.env.example` menjadi `.env` di folder `bridge/`, lalu isi kredensial Firebase (`FIREBASE_API_KEY`, `FIREBASE_DATABASE_URL`, dll.) **atau** cukup taruh file `.env` di root proyek (skrip otomatis membacanya sebagai *fallback*).
4. Colokkan kabel USB **Arduino UNO** yang sudah di-upload [smart_home_uno.ino](../arduino/smart_home_uno/smart_home_uno.ino).
5. *(Opsional)* Cek port COM yang terdeteksi:
   ```bash
   npm run ports
   ```
6. Jalankan Bridge:
   ```bash
   npm start
   ```

> **Catatan:** Jangan buka **Serial Monitor** di Arduino IDE bersamaan saat skrip Bridge sedang berjalan, karena port COM hanya bisa dipakai oleh satu program pada satu waktu.
