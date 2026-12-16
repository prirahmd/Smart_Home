# Firmware Arduino UNO (`smart_home_uno.ino`)

## Library yang Wajib Di-install di Arduino IDE
Buka **Sketch → Include Library → Manage Libraries...**, lalu install:
1. **DHT sensor library** by Adafruit *(klik "Install all" agar Adafruit Unified Sensor ikut terpasang)*
2. **LiquidCrystal I2C** by Frank de Brabander
3. **Servo** *(sudah bawaan Arduino IDE)*

## Pemetaan Pin Hardware

| Pin Arduino | Komponen | Keterangan |
| :---: | :--- | :--- |
| `D2` | Sensor DHT11 | Pin DATA (tambahkan pull-up 10kΩ jika sensor bare, modul PCB sudah built-in) |
| `D3` | Sensor Gerak PIR | Pin OUT |
| `D4` | Sensor Suara / Mikrofon | Pin `DO` (Digital Output) |
| `D5` | Tombol Hijau (Tamu) | Hubungkan ke `D5` dan `GND` (`INPUT_PULLUP`) |
| `D6` | Tombol Kuning (Kurir Paket) | Hubungkan ke `D6` dan `GND` (`INPUT_PULLUP`) |
| `D7` | Active Buzzer | Pin positif (+) ke `D7`, negatif (-) ke `GND` |
| `D9` | 2x Lampu LED Ruangan | Gunakan resistor 220Ω untuk tiap LED |
| `D10` | Servo SG90 (Kanopi) | Kabel sinyal (oranye/kuning) ke `D10`, VCC ke 5V, GND ke GND |
| `A0` | Sensor Air / Hujan | Pin Analog Output (`AO` / `S`) |
| `A4` | LCD 16x2 I2C | `SDA` |
| `A5` | LCD 16x2 I2C | `SCL` |

## Kalibrasi Cepat Sebelum Perakitan Permanen
Upload sketsa [calibration_test.ino](calibration_test/calibration_test.ino) terlebih dahulu lalu buka **Serial Monitor (`9600 baud`, Newline)** untuk:
- Otomatis mendeteksi alamat I2C LCD (`0x27` atau `0x3F`).
- Melihat angka mentah sensor air (`A0`) saat kering vs basah.
- Menguji sudut Servo SG90 (`S15`, `S90`, `S105`), LED (`L1`/`L0`), dan Buzzer (`B1`/`B2`).

Setelah nilai pas ditemukan, masukkan ke konstanta di bagian atas [smart_home_uno.ino](smart_home_uno/smart_home_uno.ino):
- `LCD_I2C_ADDR`: default `0x27` (ganti ke `0x3F` jika layar tidak menampilkan teks).
- `CANOPY_OPEN_ANGLE` & `CANOPY_CLOSED_ANGLE`: sesuaikan derajat buka/tutup agar mekanik kanopi kipas lipat tidak macet.
- `WATER_ACTIVE_HIGH` & `WATER_THRESHOLD`:
  - Modul **Water Level merah** (nilai naik saat basah) → `WATER_ACTIVE_HIGH true`.
  - Modul **Rain Sensor FC-37 / YL-83** (nilai turun saat basah) → `WATER_ACTIVE_HIGH false`.
