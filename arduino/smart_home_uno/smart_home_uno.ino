#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
#include <Servo.h>

// ================= KONFIGURASI PIN =================
// Ubah 0x27 menjadi 0x3F jika LCD kamu pakai alamat 0x3F
LiquidCrystal_I2C lcd(0x27, 16, 2);

#define DHTPIN  2
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

Servo kanopiServo;

const int PIR_PIN    = 3;
const int BTN_TAMU   = 5;
const int BTN_PAKET  = 6;
const int BUZZER_PIN = 7;
const int LED_PIN    = 9;
const int SERVO_PIN  = 10;
const int WATER_PIN  = A0;

// ================= PENGATURAN WAKTU & AMBANG BATAS =================
const unsigned long LAMPU_PIR_TIMEOUT  = 15000; // Lampu PIR mati otomatis 15 dtk tanpa gerak
const unsigned long LCD_ALERT_TIMEOUT  = 5000;  // Notif bel tampil 5 dtk
const unsigned long LCD_CUSTOM_TIMEOUT = 20000; // Pesan kustom balik ke standby setelah 20 dtk
const unsigned long LCD_SCROLL_MS      = 350;   // Kecepatan running text (ms)
const unsigned long TELEMETRY_INTERVAL = 2000;  // Kirim JSON sensor tiap 2 dtk
const unsigned long WATER_INTERVAL     = 300;
const unsigned long SERVO_INTERVAL     = 15;

const int SUDUT_CERAH  = 15;
const int SUDUT_HUJAN  = 165;
const int BATAS_HUJAN  = 250;
const int BATAS_KERING = 200;

// Kalimat standby default LCD
const char* DEFAULT_LCD_LINE1 = "SELAMAT DATANG";
const char* DEFAULT_LCD_LINE2 = "Silakan tekan tombol bel";

// ================= MELODI BEL PINTU (BUZZER PASIF) =================
struct Nada {
  int freq;      // Frekuensi Hz (0 = jeda diam)
  int durasiMs;  // Durasi nada dalam milidetik
};

// Tombol Hijau (Tamu): Bel klasik "Ding - Dong" (E5 -> C5)
const Nada MELODI_TAMU[] = {
  {659, 320},
  {0,   60},
  {523, 550}
};
const byte LEN_TAMU = sizeof(MELODI_TAMU) / sizeof(MELODI_TAMU[0]);

// Tombol Kuning (Paket): Bel notifikasi "Ting - Tong - Ting!" (D5 -> G5 -> C6)
const Nada MELODI_PAKET[] = {
  {587, 130},
  {0,   40},
  {784, 130},
  {0,   40},
  {1047, 320}
};
const byte LEN_PAKET = sizeof(MELODI_PAKET) / sizeof(MELODI_PAKET[0]);

// ================= VARIABEL STATUS =================
char lcdLine1[65] = "SELAMAT DATANG";
char lcdLine2[97] = "Silakan tekan tombol bel";
bool lcdAlertAktif  = false;
bool lcdCustomAktif = false;
unsigned long waktuLcdAlert  = 0;
unsigned long waktuLcdCustom = 0;
unsigned long waktuLcdScroll = 0;
int scrollPos1 = 0, scrollPos2 = 0;
byte jedaAwalScroll = 3;

char serialBuf[128];
byte serialIdx = 0;

// Lampu, Mode Manual/Auto, & PIR
bool lampOn         = false;
bool lampManual     = false; // true = sensor PIR dikunci nonaktif
bool motionDetected = false;
unsigned long waktuGerakTerakhir = 0;

// Tombol & Pemutar Melodi Non-Blocking
bool tamuSebelumnya  = HIGH;
bool paketSebelumnya = HIGH;
unsigned long waktuTombolTerakhir = 0;

const Nada* melodiAktif = NULL;
byte melodiPanjang = 0;
byte melodiIndex   = 0;
unsigned long waktuNadaMulai = 0;

// Sensor Air & Servo
bool sedangHujan     = false;
bool servoManual     = false; // true = sensor air tidak menggerakkan servo
int nilaiAirTerakhir = 0;
int sudutSekarang    = SUDUT_CERAH;
int targetSudut      = SUDUT_CERAH;
unsigned long waktuAirTerakhir   = 0;
unsigned long waktuServoTerakhir = 0;

// DHT11 & Telemetri
unsigned long waktuTelemetriTerakhir = 0;
float suhuTerakhir   = NAN;
float lembapTerakhir = NAN;

// ================= FUNGSI PEMUTAR MELODI BEL =================
void mulaiMelodi(const Nada* melodi, byte panjang) {
  melodiAktif    = melodi;
  melodiPanjang  = panjang;
  melodiIndex    = 0;
  waktuNadaMulai = millis();

  if (melodi[0].freq > 0) tone(BUZZER_PIN, melodi[0].freq);
  else noTone(BUZZER_PIN);
}

void updateMelodi(unsigned long now) {
  if (melodiAktif == NULL) return;

  if (now - waktuNadaMulai >= (unsigned long)melodiAktif[melodiIndex].durasiMs) {
    melodiIndex++;
    if (melodiIndex >= melodiPanjang) {
      noTone(BUZZER_PIN);
      melodiAktif = NULL;
    } else {
      waktuNadaMulai = now;
      if (melodiAktif[melodiIndex].freq > 0) {
        tone(BUZZER_PIN, melodiAktif[melodiIndex].freq);
      } else {
        noTone(BUZZER_PIN);
      }
    }
  }
}

// ================= FUNGSI LCD & RUNNING TEXT =================
void salinTeksBersih(char* dest, size_t maxLen, const char* src, int srcLimit = -1) {
  size_t out = 0;
  int i = 0;
  while (src[i] != '\0' && (srcLimit < 0 || i < srcLimit) && out < maxLen - 1) {
    byte b = (byte)src[i++];
    if (b >= 32 && b <= 126) {
      dest[out++] = (char)b;
    }
  }
  dest[out] = '\0';
}

void cetakBarisScroll(int row, const char* teks, int offset) {
  lcd.setCursor(0, row);
  int len = strlen(teks);

  if (len <= 16) {
    for (int i = 0; i < 16; i++) {
      lcd.print(i < len ? teks[i] : ' ');
    }
  } else {
    int loopLen = len + 4; // Jeda 4 spasi sebelum teks mengulang
    for (int i = 0; i < 16; i++) {
      int idx = (offset + i) % loopLen;
      lcd.print(idx < len ? teks[idx] : ' ');
    }
  }
}

void tampilPesanKustomLCD() {
  scrollPos1 = 0;
  scrollPos2 = 0;
  jedaAwalScroll = 3;
  waktuLcdScroll = millis();
  cetakBarisScroll(0, lcdLine1, 0);
  cetakBarisScroll(1, lcdLine2, 0);
  lcdAlertAktif = false;
}

void resetPesanDefaultLCD() {
  strcpy(lcdLine1, DEFAULT_LCD_LINE1);
  strcpy(lcdLine2, DEFAULT_LCD_LINE2);
  lcdCustomAktif = false;
  tampilPesanKustomLCD();
}

void tampilAlertLCD(const char* baris1, const char* baris2) {
  cetakBarisScroll(0, baris1, 0);
  cetakBarisScroll(1, baris2, 0);
  lcdAlertAktif = true;
  waktuLcdAlert = millis();
}

void updateScrollLCD(unsigned long now) {
  if (lcdAlertAktif) return;

  int len1 = strlen(lcdLine1);
  int len2 = strlen(lcdLine2);
  if (len1 <= 16 && len2 <= 16) return;

  if (now - waktuLcdScroll >= LCD_SCROLL_MS) {
    waktuLcdScroll = now;
    if (jedaAwalScroll > 0) {
      jedaAwalScroll--;
      return;
    }
    if (len1 > 16) {
      scrollPos1 = (scrollPos1 + 1) % (len1 + 4);
      cetakBarisScroll(0, lcdLine1, scrollPos1);
    }
    if (len2 > 16) {
      scrollPos2 = (scrollPos2 + 1) % (len2 + 4);
      cetakBarisScroll(1, lcdLine2, scrollPos2);
    }
  }
}

void aturPesanKustom(const char* teks) {
  if (teks[0] == '\0') {
    resetPesanDefaultLCD();
    return;
  }

  const char* pemisah = strchr(teks, '|');

  if (pemisah != NULL) {
    salinTeksBersih(lcdLine1, sizeof(lcdLine1), teks, (int)(pemisah - teks));
    salinTeksBersih(lcdLine2, sizeof(lcdLine2), pemisah + 1);
    if (lcdLine1[0] == '\0' && lcdLine2[0] == '\0') {
      resetPesanDefaultLCD();
      return;
    }
  } else {
    char hasil[97];
    salinTeksBersih(hasil, sizeof(hasil), teks);

    if (hasil[0] == '\0') {
      resetPesanDefaultLCD();
      return;
    }

    // Selalu tampilkan judul "PESAN PEMILIK" di baris 1 untuk pesan pendek maupun panjang
    strcpy(lcdLine1, "PESAN PEMILIK");
    strcpy(lcdLine2, hasil);
  }

  lcdCustomAktif = true;
  waktuLcdCustom = millis();
  tampilPesanKustomLCD();
}

// ================= FUNGSI JSON TELEMETRI =================
void cetakStringJSON(const char* s) {
  Serial.print('"');
  while (*s) {
    if (*s == '"' || *s == '\\') Serial.print('\\');
    if ((byte)(*s) >= 32) Serial.print(*s);
    s++;
  }
  Serial.print('"');
}

void kirimEventJSON(const char* namaEvent) {
  Serial.print(F("{\"type\":\"event\",\"event\":"));
  cetakStringJSON(namaEvent);
  Serial.println(F("}"));
}

void kirimStatusJSON() {
  Serial.print(F("{\"type\":\"status\",\"temp\":"));
  if (isnan(suhuTerakhir)) Serial.print(F("null"));
  else Serial.print(suhuTerakhir, 1);

  Serial.print(F(",\"hum\":"));
  if (isnan(lembapTerakhir)) Serial.print(F("null"));
  else Serial.print((int)lembapTerakhir);

  Serial.print(F(",\"motion\":"));
  Serial.print(motionDetected ? F("true") : F("false"));

  Serial.print(F(",\"lamp\":"));
  Serial.print(lampOn ? F("true") : F("false"));

  Serial.print(F(",\"lampMode\":"));
  Serial.print(lampManual ? F("\"MANUAL\"") : F("\"AUTO\""));

  Serial.print(F(",\"rain\":"));
  Serial.print(sedangHujan ? F("true") : F("false"));

  Serial.print(F(",\"rainVal\":"));
  Serial.print(nilaiAirTerakhir);

  Serial.print(F(",\"canopy\":"));
  Serial.print(targetSudut == SUDUT_HUJAN ? F("\"CLOSED\"") : F("\"OPEN\""));

  Serial.print(F(",\"canopyMode\":"));
  Serial.print(servoManual ? F("\"MANUAL\"") : F("\"AUTO\""));

  Serial.print(F(",\"lcd1\":"));
  cetakStringJSON(lcdLine1);
  Serial.print(F(",\"lcd2\":"));
  cetakStringJSON(lcdLine2);
  Serial.println(F("}"));
}

// ================= PARSER PERINTAH SERIAL =================
void prosesPerintah(char* cmd) {
  if (strncmp(cmd, "LCD:", 4) == 0) {
    aturPesanKustom(cmd + 4);
    kirimEventJSON("LCD_UPDATED");
    kirimStatusJSON();
  } else if (strcmp(cmd, "LCD_RESET") == 0) {
    resetPesanDefaultLCD();
    kirimEventJSON("LCD_RESET");
    kirimStatusJSON();
  } else if (strcmp(cmd, "LAMP:ON") == 0) {
    lampManual = true;
    lampOn = true;
    motionDetected = false;
    digitalWrite(LED_PIN, HIGH);
    kirimEventJSON("LAMP_ON_APP");
    kirimStatusJSON();
  } else if (strcmp(cmd, "LAMP:OFF") == 0) {
    lampManual = true;
    lampOn = false;
    motionDetected = false;
    digitalWrite(LED_PIN, LOW);
    kirimEventJSON("LAMP_OFF_APP");
    kirimStatusJSON();
  } else if (strcmp(cmd, "LAMP:AUTO") == 0) {
    lampManual = false;
    motionDetected = (digitalRead(PIR_PIN) == HIGH);
    if (motionDetected) {
      lampOn = true;
      waktuGerakTerakhir = millis();
      digitalWrite(LED_PIN, HIGH);
    } else {
      lampOn = false;
      digitalWrite(LED_PIN, LOW);
    }
    kirimEventJSON("LAMP_AUTO");
    kirimStatusJSON();
  } else if (strcmp(cmd, "SERVO:OPEN") == 0) {
    servoManual = true;
    targetSudut = SUDUT_CERAH;
    kirimEventJSON("CANOPY_OPEN_APP");
    kirimStatusJSON();
  } else if (strcmp(cmd, "SERVO:CLOSE") == 0) {
    servoManual = true;
    targetSudut = SUDUT_HUJAN;
    kirimEventJSON("CANOPY_CLOSE_APP");
    kirimStatusJSON();
  } else if (strcmp(cmd, "SERVO:AUTO") == 0) {
    servoManual = false;
    targetSudut = sedangHujan ? SUDUT_HUJAN : SUDUT_CERAH;
    kirimEventJSON("CANOPY_AUTO");
    kirimStatusJSON();
  }
}

void cekSerialMasuk() {
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '\r') continue;

    if (c == '\n') {
      serialBuf[serialIdx] = '\0';
      if (serialIdx > 0) {
        prosesPerintah(serialBuf);
      }
      serialIdx = 0;
    } else if (serialIdx < sizeof(serialBuf) - 1) {
      serialBuf[serialIdx++] = c;
    }
  }
}

// ================= SETUP =================
void setup() {
  Serial.begin(9600);

  pinMode(BTN_TAMU, INPUT_PULLUP);
  pinMode(BTN_PAKET, INPUT_PULLUP);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(PIR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);

  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_PIN, LOW);

  dht.begin();

  kanopiServo.attach(SERVO_PIN);
  kanopiServo.write(SUDUT_CERAH);

  lcd.init();
  lcd.backlight();

  resetPesanDefaultLCD();
  kirimEventJSON("SYSTEM_READY");
}

// ================= LOOP UTAMA =================
void loop() {
  unsigned long now = millis();

  // 0. CEK PERINTAH MASUK, RUNNING TEXT LCD, & MELODI BEL
  cekSerialMasuk();
  updateScrollLCD(now);
  updateMelodi(now);

  // 1. CEK TOMBOL BEL PINTU (MELODI BERBEDA UNTUK TAMU & PAKET)
  bool tamuNow  = digitalRead(BTN_TAMU);
  bool paketNow = digitalRead(BTN_PAKET);

  if (now - waktuTombolTerakhir > 400) {
    if (tamuNow == LOW && tamuSebelumnya == HIGH) {
      waktuTombolTerakhir = now;
      tampilAlertLCD("ADA TAMU!", "Notif Terkirim");
      mulaiMelodi(MELODI_TAMU, LEN_TAMU);
      kirimEventJSON("TAMU");
    } else if (paketNow == LOW && paketSebelumnya == HIGH) {
      waktuTombolTerakhir = now;
      tampilAlertLCD("KURIR PAKET!", "Notif Terkirim");
      mulaiMelodi(MELODI_PAKET, LEN_PAKET);
      kirimEventJSON("PAKET");
    }
  }
  tamuSebelumnya  = tamuNow;
  paketSebelumnya = paketNow;

  // 2. CEK SENSOR AIR (HANYA MENGGERAKKAN SERVO JIKA MODE AUTO)
  if (now - waktuAirTerakhir >= WATER_INTERVAL) {
    waktuAirTerakhir = now;
    nilaiAirTerakhir = analogRead(WATER_PIN);

    if (!sedangHujan && nilaiAirTerakhir >= BATAS_HUJAN) {
      sedangHujan = true;
      if (!servoManual) targetSudut = SUDUT_HUJAN;
      kirimEventJSON("RAIN_DETECTED");
      kirimStatusJSON();
    } else if (sedangHujan && nilaiAirTerakhir < BATAS_KERING) {
      sedangHujan = false;
      if (!servoManual) targetSudut = SUDUT_CERAH;
      kirimEventJSON("WEATHER_CLEAR");
      kirimStatusJSON();
    }
  }

  // 3. GERAK HALUS SERVO NON-BLOCKING
  if (sudutSekarang != targetSudut) {
    if (now - waktuServoTerakhir >= SERVO_INTERVAL) {
      waktuServoTerakhir = now;
      if (sudutSekarang < targetSudut) sudutSekarang += 2;
      else sudutSekarang -= 2;
      sudutSekarang = constrain(sudutSekarang, SUDUT_CERAH, SUDUT_HUJAN);
      kanopiServo.write(sudutSekarang);
    }
  }

  // 4. CEK SENSOR GERAK PIR (NONAKTIF SAAT LAMP MODE MANUAL)
  bool pirNow = (digitalRead(PIR_PIN) == HIGH);

  if (!lampManual) {
    motionDetected = pirNow;

    if (pirNow) {
      waktuGerakTerakhir = now;
      if (!lampOn) {
        lampOn = true;
        digitalWrite(LED_PIN, HIGH);
        kirimEventJSON("LAMP_ON_PIR");
        kirimStatusJSON();
      }
    } else if (lampOn && (now - waktuGerakTerakhir >= LAMPU_PIR_TIMEOUT)) {
      lampOn = false;
      digitalWrite(LED_PIN, LOW);
      kirimEventJSON("LAMP_OFF_PIR");
      kirimStatusJSON();
    }
  } else {
    motionDetected = false;
  }

  // 5. KEMBALIKAN LCD KE PESAN AKTIF SETELAH 5 DETIK ALERT BEL
  now = millis();
  if (lcdAlertAktif && (now - waktuLcdAlert >= LCD_ALERT_TIMEOUT)) {
    tampilPesanKustomLCD();
  }

  // 6. KEMBALIKAN PESAN KUSTOM LCD KE STANDBY DEFAULT OTOMATIS (20 DETIK)
  if (lcdCustomAktif && !lcdAlertAktif && (now - waktuLcdCustom >= LCD_CUSTOM_TIMEOUT)) {
    resetPesanDefaultLCD();
    kirimEventJSON("LCD_TIMEOUT_RESET");
    kirimStatusJSON();
  }

  // 7. BACA DHT11 & KIRIM TELEMETRI JSON KE APLIKASI TIAP 2 DETIK
  if (now - waktuTelemetriTerakhir >= TELEMETRY_INTERVAL) {
    waktuTelemetriTerakhir = now;
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (!isnan(t) && !isnan(h)) {
      suhuTerakhir = t;
      lembapTerakhir = h;
    }
    kirimStatusJSON();
  }
}