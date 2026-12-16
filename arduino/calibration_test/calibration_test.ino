/*
 * Smart Home Control - Sketsa Kalibrasi & Unit Test Hardware (Arduino UNO)
 * ========================================================================
 * Gunakan sketsa ini di Laptop A SEBELUM meng-upload firmware utama
 * untuk memastikan seluruh sensor, alamat LCD I2C, dan sudut Servo SG90 pas.
 *
 * Buka Serial Monitor (9600 baud, Line ending: Newline):
 *   - Otomatis scan alamat I2C LCD saat boot (0x27 / 0x3F)
 *   - Menampilkan pembacaan real-time DHT11, PIR, Suara, Tombol, & Sensor Air (A0) tiap 1 detik
 *   - Ketik perintah di Serial Monitor:
 *       S0 .. S180 -> Gerakkan Servo SG90 ke sudut tertentu (mis. S15 atau S105)
 *       L1 / L0    -> Nyalakan / Matikan LED (D9)
 *       B1         -> Tes pola Buzzer Tamu (2x pelan)
 *       B2         -> Tes pola Buzzer Kurir (3x cepat)
 */

#include <Wire.h>
#include <DHT.h>
#include <Servo.h>

#define PIN_DHT        2
#define PIN_PIR        3
#define PIN_SOUND      4
#define PIN_BTN_GUEST  5
#define PIN_BTN_PARCEL 6
#define PIN_BUZZER     7
#define PIN_LED        9
#define PIN_SERVO      10
#define PIN_WATER      A0

DHT dht(PIN_DHT, DHT11);
Servo testServo;

unsigned long lastPrint = 0;
String inputBuf = "";

void scanI2C() {
  Serial.println(F("=== SCAN ALAMAT I2C (LCD 16x2 pada A4/A5) ==="));
  byte count = 0;
  for (byte addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.print(F("  Ditemukan perangkat I2C di alamat: 0x"));
      if (addr < 16) Serial.print('0');
      Serial.println(addr, HEX);
      count++;
    }
  }
  if (count == 0) {
    Serial.println(F("  [PERINGATAN] Tidak ada perangkat I2C terdeteksi! Cek kabel SDA(A4)/SCL(A5)/VCC/GND."));
  }
  Serial.println(F("============================================="));
}

void beep(int times, int durationMs) {
  for (int i = 0; i < times; i++) {
    digitalWrite(PIN_BUZZER, HIGH);
    delay(durationMs);
    digitalWrite(PIN_BUZZER, LOW);
    delay(durationMs);
  }
}

void processCmd(String cmd) {
  cmd.trim();
  cmd.toUpperCase();
  if (cmd.length() == 0) return;

  if (cmd.startsWith("S")) {
    int angle = constrain(cmd.substring(1).toInt(), 0, 180);
    testServo.write(angle);
    Serial.print(F("[SERVO] Sudut diatur ke: "));
    Serial.print(angle);
    Serial.println(F(" derajat"));
  } else if (cmd == "L1") {
    digitalWrite(PIN_LED, HIGH);
    Serial.println(F("[LED] NYALA"));
  } else if (cmd == "L0") {
    digitalWrite(PIN_LED, LOW);
    Serial.println(F("[LED] MATI"));
  } else if (cmd == "B1") {
    Serial.println(F("[BUZZER] Pola Tamu (2x pelan)"));
    beep(2, 320);
  } else if (cmd == "B2") {
    Serial.println(F("[BUZZER] Pola Kurir (3x cepat)"));
    beep(3, 130);
  } else {
    Serial.println(F("[INFO] Perintah valid: S0..S180, L1, L0, B1, B2"));
  }
}

void setup() {
  Serial.begin(9600);
  Wire.begin();
  dht.begin();

  pinMode(PIN_PIR, INPUT);
  pinMode(PIN_SOUND, INPUT);
  pinMode(PIN_BTN_GUEST, INPUT_PULLUP);
  pinMode(PIN_BTN_PARCEL, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED, OUTPUT);

  testServo.attach(PIN_SERVO);
  testServo.write(15);

  delay(500);
  Serial.println(F("\n--- SMART HOME HARDWARE CALIBRATION TEST ---"));
  scanI2C();
  Serial.println(F("Ketik S15 / S90 / S105 (Servo), L1/L0 (LED), B1/B2 (Buzzer)"));
}

void loop() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n') {
      processCmd(inputBuf);
      inputBuf = "";
    } else if (c != '\r') {
      inputBuf += c;
    }
  }

  unsigned long now = millis();
  if (now - lastPrint >= 1000) {
    lastPrint = now;
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    int pir = digitalRead(PIN_PIR);
    int sound = digitalRead(PIN_SOUND);
    int btnGuest = (digitalRead(PIN_BTN_GUEST) == LOW) ? 1 : 0;
    int btnParcel = (digitalRead(PIN_BTN_PARCEL) == LOW) ? 1 : 0;
    int water = analogRead(PIN_WATER);

    Serial.print(F("DHT: "));
    if (isnan(t)) Serial.print(F("ERR")); else Serial.print(t, 1);
    Serial.print(F("C / "));
    if (isnan(h)) Serial.print(F("ERR")); else Serial.print((int)h);
    Serial.print(F("% | PIR: "));
    Serial.print(pir);
    Serial.print(F(" | SOUND: "));
    Serial.print(sound);
    Serial.print(F(" | BTN_G: "));
    Serial.print(btnGuest);
    Serial.print(F(" | BTN_P: "));
    Serial.print(btnParcel);
    Serial.print(F(" | WATER(A0): "));
    Serial.println(water);
  }
}
