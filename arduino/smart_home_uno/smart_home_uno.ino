/*
 * Smart Home Control - Firmware Arduino UNO
 * =========================================
 * Pemetaan Pin (sesuai PRD):
 *   D2      : Sensor DHT11 (Suhu & Kelembapan)
 *   D3      : Sensor Gerak PIR
 *   D4      : Sensor Suara / Mikrofon (DO)
 *   D5      : Tombol Hijau (Tamu)       [INPUT_PULLUP -> hubungkan ke GND]
 *   D6      : Tombol Kuning (Kurir)     [INPUT_PULLUP -> hubungkan ke GND]
 *   D7      : Active Buzzer
 *   D9      : 2x Lampu LED Ruangan
 *   D10     : Servo Motor SG90 (Kanopi Jemuran)
 *   A0      : Sensor Air / Hujan
 *   A4 & A5 : LCD 16x2 I2C (SDA & SCL)
 *
 * Library Arduino IDE yang perlu di-install:
 *   1. "DHT sensor library" oleh Adafruit (beserta Adafruit Unified Sensor)
 *   2. "LiquidCrystal I2C" oleh Frank de Brabander
 *   3. "Servo" (bawaan Arduino IDE)
 *
 * Protokol USB Serial (9600 baud):
 *   Arduino -> Bridge:
 *     STATE|<temp>|<hum>|<motion:0/1>|<rain:0/1>|<water:0-1023>|<lamp:ON/OFF>|<lampMode:AUTO/MANUAL>|<canopy:OPEN/CLOSED>|<canopyMode:AUTO/MANUAL>
 *     EVENT|GUEST
 *     EVENT|PARCEL
 *   Bridge -> Arduino:
 *     LAMP|ON | LAMP|OFF | LAMP|AUTO
 *     CANOPY|COVER | CANOPY|UNCOVER | CANOPY|AUTO
 *     LCD|<teks maks 32 char ASCII>  (kosong = reset ke standby)
 */

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
#include <Servo.h>

// ===================== KONFIGURASI PIN =====================
#define PIN_DHT           2
#define PIN_PIR           3
#define PIN_SOUND         4
#define PIN_BTN_GUEST     5
#define PIN_BTN_PARCEL    6
#define PIN_BUZZER        7
#define PIN_LED           9
#define PIN_SERVO         10
#define PIN_WATER         A0

// ===================== KALIBRASI HARDWARE =====================
#define DHT_TYPE              DHT11
#define LCD_I2C_ADDR          0x27   // Ganti ke 0x3F jika LCD tidak menampilkan teks

// Sudut Servo SG90 (sesuaikan dengan mekanik kanopi kipas lipat Anda)
#define CANOPY_OPEN_ANGLE     15     // Derajat saat kanopi TERBUKA
#define CANOPY_CLOSED_ANGLE   105    // Derajat saat kanopi TERTUTUP

// Kalibrasi Sensor Air (A0):
// Jika memakai Water Level Sensor merah (nilai NAIK saat basah), set WATER_ACTIVE_HIGH = true.
// Jika memakai modul Rain Sensor FC-37/YL-83 (nilai TURUN saat basah), set WATER_ACTIVE_HIGH = false.
#define WATER_ACTIVE_HIGH     true
#define WATER_THRESHOLD       350    // Ambang batas basah/kering (0 - 1023)

// Durasi & Timeout (ms)
#define DHT_INTERVAL_MS       2000UL
#define STATE_INTERVAL_MS     1000UL
#define PIR_AUTO_OFF_MS       15000UL
#define LCD_MSG_TIMEOUT_MS    20000UL
#define BTN_DEBOUNCE_MS       350UL
#define CLAP_DEBOUNCE_MS      120UL
#define DOUBLE_CLAP_WINDOW_MS 550UL

// ===================== OBJEK HARDWARE =====================
DHT dht(PIN_DHT, DHT_TYPE);
LiquidCrystal_I2C lcd(LCD_I2C_ADDR, 16, 2);
Servo canopyServo;

// ===================== VARIABEL STATE =====================
// Sensor
float temperature = 27.5;
int humidity = 62;
bool motionDetected = false;
bool isRaining = false;
int waterLevel = 0;

// Lampu
enum LampCmd { LAMP_AUTO, LAMP_MANUAL_ON, LAMP_MANUAL_OFF };
LampCmd lampMode = LAMP_AUTO;
bool lampOn = false;
unsigned long lastMotionTime = 0;

// Sensor Suara (1x tepuk = NYALA, 2x tepuk cepat = MATI)
bool lastSoundState = LOW;
unsigned long lastClapTime = 0;
int clapCount = 0;

// Kanopi
enum CanopyCmd { CANOPY_AUTO, CANOPY_MANUAL_COVER, CANOPY_MANUAL_UNCOVER };
CanopyCmd canopyMode = CANOPY_AUTO;
bool canopyClosed = false;

// Bel Pintu & Buzzer Non-Blocking
unsigned long lastGuestBtnTime = 0;
unsigned long lastParcelBtnTime = 0;
int buzzerRemainingBeeps = 0;
unsigned long buzzerIntervalMs = 0;
unsigned long lastBuzzerToggle = 0;
bool buzzerActive = false;

// LCD 16x2
String lcdCustomMessage = "";
unsigned long lcdMessageTime = 0;
bool lcdDirty = true;

// Timer berkala
unsigned long lastDhtRead = 0;
unsigned long lastStateSend = 0;

// Buffer Serial
String serialBuffer = "";

// ===================== HELPER FUNGSI =====================
void startBuzzerPattern(int beeps, unsigned long intervalMs) {
  buzzerRemainingBeeps = beeps * 2; // ON + OFF untuk setiap bunyi
  buzzerIntervalMs = intervalMs;
  buzzerActive = false;
  lastBuzzerToggle = 0;
}

void updateBuzzer(unsigned long now) {
  if (buzzerRemainingBeeps <= 0) {
    digitalWrite(PIN_BUZZER, LOW);
    return;
  }
  if (lastBuzzerToggle == 0 || (now - lastBuzzerToggle >= buzzerIntervalMs)) {
    lastBuzzerToggle = now;
    buzzerActive = !buzzerActive;
    digitalWrite(PIN_BUZZER, buzzerActive ? HIGH : LOW);
    buzzerRemainingBeeps--;
    if (buzzerRemainingBeeps == 0) {
      digitalWrite(PIN_BUZZER, LOW);
      buzzerActive = false;
    }
  }
}

void applyLampOutput(bool on) {
  if (lampOn != on) {
    lampOn = on;
    digitalWrite(PIN_LED, lampOn ? HIGH : LOW);
  }
}

void applyCanopyOutput(bool closed) {
  if (canopyClosed != closed) {
    canopyClosed = closed;
    canopyServo.write(canopyClosed ? CANOPY_CLOSED_ANGLE : CANOPY_OPEN_ANGLE);
  }
}

void renderLcd() {
  lcd.clear();
  if (lcdCustomMessage.length() > 0) {
    String line1 = lcdCustomMessage.substring(0, min(16, (int)lcdCustomMessage.length()));
    String line2 = lcdCustomMessage.length() > 16
      ? lcdCustomMessage.substring(16, min(32, (int)lcdCustomMessage.length()))
      : "";
    lcd.setCursor(0, 0);
    lcd.print(line1);
    lcd.setCursor(0, 1);
    lcd.print(line2);
  } else {
    lcd.setCursor(0, 0);
    lcd.print("Suhu: ");
    lcd.print(temperature, 1);
    lcd.print(" C");
    lcd.setCursor(0, 1);
    lcd.print("Lembap: ");
    lcd.print(humidity);
    lcd.print("%");
  }
  lcdDirty = false;
}

void sendStateToBridge() {
  Serial.print(F("STATE|"));
  Serial.print(temperature, 1);
  Serial.print('|');
  Serial.print(humidity);
  Serial.print('|');
  Serial.print(motionDetected ? 1 : 0);
  Serial.print('|');
  Serial.print(isRaining ? 1 : 0);
  Serial.print('|');
  Serial.print(waterLevel);
  Serial.print('|');
  Serial.print(lampOn ? F("ON") : F("OFF"));
  Serial.print('|');
  Serial.print(lampMode == LAMP_AUTO ? F("AUTO") : F("MANUAL"));
  Serial.print('|');
  Serial.print(canopyClosed ? F("CLOSED") : F("OPEN"));
  Serial.print('|');
  Serial.println(canopyMode == CANOPY_AUTO ? F("AUTO") : F("MANUAL"));
}

void handleSerialCommand(String line) {
  line.trim();
  if (line.length() == 0) return;

  int sep = line.indexOf('|');
  if (sep == -1) return;

  String cmd = line.substring(0, sep);
  String val = line.substring(sep + 1);

  if (cmd == "LAMP") {
    if (val == "ON") {
      lampMode = LAMP_MANUAL_ON;
      applyLampOutput(true);
    } else if (val == "OFF") {
      lampMode = LAMP_MANUAL_OFF;
      applyLampOutput(false);
    } else if (val == "AUTO") {
      lampMode = LAMP_AUTO;
      if (motionDetected) {
        lastMotionTime = millis();
        applyLampOutput(true);
      } else {
        applyLampOutput(false);
      }
    }
    sendStateToBridge();
  } else if (cmd == "CANOPY") {
    if (val == "COVER") {
      canopyMode = CANOPY_MANUAL_COVER;
      applyCanopyOutput(true);
    } else if (val == "UNCOVER") {
      canopyMode = CANOPY_MANUAL_UNCOVER;
      applyCanopyOutput(false);
    } else if (val == "AUTO") {
      canopyMode = CANOPY_AUTO;
      applyCanopyOutput(isRaining);
    }
    sendStateToBridge();
  } else if (cmd == "LCD") {
    // Filter hanya ASCII printable maks 32 karakter
    String clean = "";
    for (unsigned int i = 0; i < val.length() && clean.length() < 32; i++) {
      char c = val.charAt(i);
      if (c >= 32 && c <= 126) {
        clean += c;
      }
    }
    lcdCustomMessage = clean;
    lcdMessageTime = millis();
    lcdDirty = true;
  }
}

void readSerialCommands() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n') {
      handleSerialCommand(serialBuffer);
      serialBuffer = "";
    } else if (c != '\r') {
      if (serialBuffer.length() < 64) {
        serialBuffer += c;
      }
    }
  }
}

// ===================== SETUP =====================
void setup() {
  Serial.begin(9600);

  pinMode(PIN_PIR, INPUT);
  pinMode(PIN_SOUND, INPUT);
  pinMode(PIN_BTN_GUEST, INPUT_PULLUP);
  pinMode(PIN_BTN_PARCEL, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED, OUTPUT);

  digitalWrite(PIN_BUZZER, LOW);
  digitalWrite(PIN_LED, LOW);

  dht.begin();

  canopyServo.attach(PIN_SERVO);
  canopyServo.write(CANOPY_OPEN_ANGLE);
  canopyClosed = false;

  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Smart Home Ready");
  lcd.setCursor(0, 1);
  lcd.print("Menghubungkan...");
  delay(1200);
  lcdDirty = true;
}

// ===================== MAIN LOOP =====================
void loop() {
  unsigned long now = millis();

  // 1. Proses perintah dari Laptop A (Bridge)
  readSerialCommands();

  // 2. Update pola buzzer non-blocking
  updateBuzzer(now);

  // 3. Tombol Bel Pintu (Area Depan)
  if (digitalRead(PIN_BTN_GUEST) == LOW && (now - lastGuestBtnTime > BTN_DEBOUNCE_MS)) {
    lastGuestBtnTime = now;
    startBuzzerPattern(2, 320); // 2x pelan
    Serial.println(F("EVENT|GUEST"));
  }

  if (digitalRead(PIN_BTN_PARCEL) == LOW && (now - lastParcelBtnTime > BTN_DEBOUNCE_MS)) {
    lastParcelBtnTime = now;
    startBuzzerPattern(3, 130); // 3x cepat
    Serial.println(F("EVENT|PARCEL"));
  }

  // 4. Sensor DHT11 tiap 2 detik (Area Dalam)
  if (now - lastDhtRead >= DHT_INTERVAL_MS) {
    lastDhtRead = now;
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (!isnan(t) && !isnan(h)) {
      if (abs(t - temperature) >= 0.1 || (int)round(h) != humidity) {
        temperature = t;
        humidity = (int)round(h);
        if (lcdCustomMessage.length() == 0) {
          lcdDirty = true;
        }
      }
    }
  }

  // 5. Sensor PIR & Sensor Suara (Area Dalam)
  motionDetected = (digitalRead(PIN_PIR) == HIGH);

  bool soundState = (digitalRead(PIN_SOUND) == HIGH);
  if (soundState && !lastSoundState && (now - lastClapTime > CLAP_DEBOUNCE_MS)) {
    clapCount++;
    lastClapTime = now;
  }
  lastSoundState = soundState;

  if (lampMode == LAMP_AUTO) {
    // Cek hasil tepukan tangan setelah jendela double-clap selesai
    if (clapCount > 0 && (now - lastClapTime >= DOUBLE_CLAP_WINDOW_MS)) {
      if (clapCount == 1) {
        applyLampOutput(true);
        lastMotionTime = now; // reset timer auto-off
      } else if (clapCount >= 2) {
        applyLampOutput(false);
      }
      clapCount = 0;
    }

    // Logika PIR (nyala saat ada gerak, mati otomatis 15 detik tanpa gerak)
    if (motionDetected) {
      lastMotionTime = now;
      applyLampOutput(true);
    } else if (lampOn && (now - lastMotionTime >= PIR_AUTO_OFF_MS)) {
      applyLampOutput(false);
    }
  } else {
    clapCount = 0;
  }

  // 6. Sensor Air & Kanopi Servo (Area Jemuran)
  waterLevel = analogRead(PIN_WATER);
  bool detectedRain = WATER_ACTIVE_HIGH
    ? (waterLevel >= WATER_THRESHOLD)
    : (waterLevel <= WATER_THRESHOLD);
  isRaining = detectedRain;

  if (canopyMode == CANOPY_AUTO) {
    applyCanopyOutput(isRaining);
  }

  // 7. Timeout pesan LCD kembali ke tampilan standby suhu
  if (lcdCustomMessage.length() > 0 && (now - lcdMessageTime >= LCD_MSG_TIMEOUT_MS)) {
    lcdCustomMessage = "";
    lcdDirty = true;
  }

  if (lcdDirty) {
    renderLcd();
  }

  // 8. Kirim telemetry STATE tiap 1 detik ke Bridge
  if (now - lastStateSend >= STATE_INTERVAL_MS) {
    lastStateSend = now;
    sendStateToBridge();
  }
}
