import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, update, push, get, remove } from 'firebase/database';
import { initializeApp as initializeAdminApp, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Muat .env lokal di bridge/ terlebih dahulu, lalu fallback ke ../.env (root Web App)
const localEnvPath = path.join(__dirname, '.env');
const rootEnvPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
}
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath, override: false });
}

const args = process.argv.slice(2);

async function listSerialPorts() {
  const ports = await SerialPort.list();
  if (ports.length === 0) {
    console.log('Tidak ada perangkat Serial/USB yang terdeteksi.');
    return ports;
  }
  console.log('Daftar Port Serial terdeteksi:');
  for (const p of ports) {
    console.log(
      `  - ${p.path} | ${p.manufacturer || 'Unknown'} | ${p.friendlyName || p.pnpId || ''}`
    );
  }
  return ports;
}

if (args.includes('--list-ports')) {
  await listSerialPorts();
  process.exit(0);
}

// Ambil kredensial Firebase (mendukung prefix FIREBASE_* maupun VITE_FIREBASE_*)
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY,
  authDomain:
    process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL:
    process.env.FIREBASE_DATABASE_URL || process.env.VITE_FIREBASE_DATABASE_URL,
  projectId:
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId:
    process.env.FIREBASE_MESSAGING_SENDER_ID ||
    process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.databaseURL) {
  console.error(
    '[ERROR] Kredensial Firebase belum lengkap. Isi bridge/.env (atau ../.env) dengan API_KEY & DATABASE_URL.'
  );
  process.exit(1);
}

const BAUD_RATE = Number(process.env.BAUD_RATE || 9600);
const REQUESTED_PORT = (process.env.SERIAL_PORT || 'AUTO').trim();
const MAX_LCD_CHARS = 96;
const SERIAL_WRITE_DELAY_MS = 150;
const ARDUINO_BOOT_FALLBACK_MS = 2200;

async function resolveSerialPort() {
  if (REQUESTED_PORT && REQUESTED_PORT.toUpperCase() !== 'AUTO') {
    return REQUESTED_PORT;
  }

  const ports = await listSerialPorts();
  const arduinoCandidate = ports.find((p) => {
    const info = `${p.manufacturer || ''} ${p.friendlyName || ''} ${p.pnpId || ''}`.toLowerCase();
    return (
      info.includes('arduino') ||
      info.includes('ch340') ||
      info.includes('cp210') ||
      info.includes('ftdi') ||
      info.includes('usb-serial') ||
      info.includes('usb serial')
    );
  });

  if (arduinoCandidate) {
    return arduinoCandidate.path;
  }

  if (ports.length === 1) {
    return ports[0].path;
  }

  console.error(
    '[ERROR] Tidak dapat mendeteksi port Arduino secara otomatis. Jalankan `npm run ports` lalu isi SERIAL_PORT di bridge/.env.'
  );
  process.exit(1);
}

function sanitizeAscii(input, maxLen = MAX_LCD_CHARS) {
  return String(input || '')
    .replace(/[^\x20-\x7E]/g, '')
    .slice(0, maxLen);
}

function getDateKey(ts = Date.now()) {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const HISTORY_CLIMATE_INTERVAL_MS = Number(
  process.env.HISTORY_CLIMATE_INTERVAL_MS || 60000
);
const HISTORY_CLIMATE_MIN_DEBOUNCE_MS = 15000;
let lastHistoryDateKey = null;
let lastClimateLogTs = 0;
let lastClimateTemp = null;
let lastWeatherRaining = null;

async function recordClimateAndWeatherHistory(temp, hum, isRaining, waterLevel) {
  const now = Date.now();
  const dateKey = getDateKey(now);

  if (dateKey !== lastHistoryDateKey) {
    lastHistoryDateKey = dateKey;
    lastClimateLogTs = 0;
    lastClimateTemp = null;
    lastWeatherRaining = null;
  }

  if (typeof temp === 'number' && Number.isFinite(temp) && temp > 0) {
    if (!bridgeOverheatActive && temp >= OVERHEAT_THRESHOLD_C) {
      bridgeOverheatActive = true;
      sendFcmPush({
        kind: 'overheat',
        title: 'Suhu Ruangan Panas!',
        body: `Suhu mencapai ${temp.toFixed(1)}°C (batas ${OVERHEAT_THRESHOLD_C}°C).`,
        tag: 'smarthome-overheat',
      });
    } else if (bridgeOverheatActive && temp <= OVERHEAT_RESET_C) {
      bridgeOverheatActive = false;
    }

    const shouldLogClimate =
      lastClimateLogTs === 0 ||
      now - lastClimateLogTs >= HISTORY_CLIMATE_INTERVAL_MS ||
      (lastClimateTemp !== null &&
        Math.abs(temp - lastClimateTemp) >= 0.5 &&
        now - lastClimateLogTs >= HISTORY_CLIMATE_MIN_DEBOUNCE_MS);

    if (shouldLogClimate) {
      lastClimateLogTs = now;
      lastClimateTemp = temp;
      await push(ref(db, `smarthome/history/${dateKey}/climate`), {
        ts: now,
        temp: Number(temp.toFixed(1)),
        hum: Number.isFinite(hum) ? Math.round(hum) : 0,
      });
    }
  }

  const rainBool = Boolean(isRaining);
  if (lastWeatherRaining === null || lastWeatherRaining !== rainBool) {
    const wasClear = lastWeatherRaining === false;
    lastWeatherRaining = rainBool;
    await push(ref(db, `smarthome/history/${dateKey}/weather`), {
      ts: now,
      is_raining: rainBool,
      water_level: Number.isFinite(waterLevel) ? waterLevel : 0,
    });
    if (wasClear && rainBool) {
      sendFcmPush({
        kind: 'rain',
        title: 'Hujan Terdeteksi',
        body: 'Sensor hujan mendeteksi hujan di area jemuran.',
        tag: 'smarthome-rain',
      });
    }
  }
}

async function recordDoorbellHistory(alertType) {
  const now = Date.now();
  const dateKey = getDateKey(now);
  await push(ref(db, `smarthome/history/${dateKey}/doorbell`), {
    ts: now,
    type: alertType,
  });

  if (alertType === 'GUEST') {
    sendFcmPush({
      kind: 'guest',
      title: 'Ada Tamu di Pintu',
      body: 'Tombol bel tamu ditekan. Ketuk untuk membalas lewat layar teras.',
      tag: `smarthome-guest-${now}`,
    });
  } else if (alertType === 'PARCEL') {
    sendFcmPush({
      kind: 'parcel',
      title: 'Kurir Paket Datang',
      body: 'Tombol bel kurir ditekan. Ketuk untuk mengirim instruksi ke layar teras.',
      tag: `smarthome-parcel-${now}`,
    });
  }
}

// Inisialisasi Firebase
const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);

console.log(`[Firebase] Terhubung ke ${firebaseConfig.databaseURL}`);

// Inisialisasi Firebase Admin SDK untuk FCM Web Push (opsional jika service-account.json tersedia)
let fcmMessaging = null;
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
  ? path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
  : path.join(__dirname, 'service-account.json');

if (fs.existsSync(serviceAccountPath)) {
  try {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    const adminApp = initializeAdminApp({
      credential: cert(serviceAccount),
    });
    fcmMessaging = getMessaging(adminApp);
    console.log('[FCM] Web Push background aktif (service-account.json terdeteksi).');
  } catch (err) {
    console.warn(`[FCM] Gagal memuat service-account.json: ${err.message}`);
  }
} else {
  console.log('[FCM] service-account.json belum ada — Web Push background nonaktif.');
}

const OVERHEAT_THRESHOLD_C = 35;
const OVERHEAT_RESET_C = 33;
let bridgeOverheatActive = false;

async function sendFcmPush({ kind, title, body, tag }) {
  if (!fcmMessaging) return;
  try {
    const snap = await get(ref(db, 'smarthome/fcm_tokens'));
    const val = snap.val();
    if (!val || typeof val !== 'object') return;

    const entries = Object.entries(val).filter(([, item]) => item && item.token);
    if (entries.length === 0) return;

    const tokens = entries.map(([, item]) => item.token);
    const isDoorbell = kind === 'guest' || kind === 'parcel';

    const response = await fcmMessaging.sendEachForMulticast({
      tokens,
      webpush: {
        headers: {
          Urgency: 'high',
          TTL: '60',
        },
      },
      data: {
        kind: String(kind),
        title: String(title),
        body: String(body),
        tag: String(tag || `smarthome-${kind}`),
        tab: isDoorbell ? 'kontrol' : 'beranda',
        focusLcd: isDoorbell ? '1' : '0',
      },
    });

    console.log(
      `[FCM] Push "${title}" terkirim: ${response.successCount}/${tokens.length}`
    );

    // Bersihkan token yang sudah tidak valid/expired
    response.responses.forEach((res, idx) => {
      if (!res.success) {
        const code = res.error?.code || '';
        if (
          code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-registration-token'
        ) {
          const [key] = entries[idx];
          remove(ref(db, `smarthome/fcm_tokens/${key}`)).catch(() => {});
        }
      }
    });
  } catch (err) {
    console.error(`[FCM Push Error] ${err.message}`);
  }
}

const portPath = await resolveSerialPort();
console.log(`[Serial] Membuka ${portPath} @ ${BAUD_RATE} baud...`);

const port = new SerialPort({
  path: portPath,
  baudRate: BAUD_RATE,
  autoOpen: true,
});

const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

// ================= STATE & ANTREAN SERIAL =================
let isSerialReady = false;
let readyFallbackTimer = null;
let lastProcessedCommandId = null;
let lastSentCommands = { lamp: null, canopy: null, lcd_message: null };
let latestCommandSnapshot = null;

let trackedMotionDetected = false;
let trackedLampMode = 'AUTO';
let lastValidTemp = null;
let lastValidHum = null;

const writeQueue = [];
let isFlushingQueue = false;

function writeToArduino(line) {
  if (!isSerialReady) return;
  writeQueue.push(line);
  if (!isFlushingQueue) {
    flushWriteQueue();
  }
}

function flushWriteQueue() {
  if (!isSerialReady || writeQueue.length === 0) {
    isFlushingQueue = false;
    return;
  }

  isFlushingQueue = true;
  const line = writeQueue.shift();

  port.write(`${line}\n`, (err) => {
    if (err) {
      console.error(`[Serial Write Error] ${err.message}`);
    } else {
      console.log(`[Bridge -> Arduino] ${line}`);
    }
    setTimeout(flushWriteQueue, SERIAL_WRITE_DELAY_MS);
  });
}

function sendLampCommand(lampCmd) {
  if (lampCmd === 'ON') {
    trackedLampMode = 'MANUAL';
    trackedMotionDetected = false;
    writeToArduino('LAMP:ON');
  } else if (lampCmd === 'OFF') {
    trackedLampMode = 'MANUAL';
    trackedMotionDetected = false;
    writeToArduino('LAMP:OFF');
  } else if (lampCmd === 'AUTO') {
    trackedLampMode = 'AUTO';
    writeToArduino('LAMP:AUTO');
  }
}

function sendCanopyCommand(canopyCmd) {
  if (canopyCmd === 'COVER') {
    writeToArduino('SERVO:CLOSE');
  } else if (canopyCmd === 'UNCOVER') {
    writeToArduino('SERVO:OPEN');
  } else if (canopyCmd === 'AUTO') {
    writeToArduino('SERVO:AUTO');
  }
}

function sendLcdCommand(cleanMsg, allowReset = false) {
  if (cleanMsg.length > 0) {
    writeToArduino(`LCD:${cleanMsg}`);
  } else if (allowReset) {
    writeToArduino('LCD_RESET');
  }
}

function markSerialReady(reason) {
  if (isSerialReady) return;
  if (readyFallbackTimer) {
    clearTimeout(readyFallbackTimer);
    readyFallbackTimer = null;
  }

  isSerialReady = true;
  console.log(`[Serial] Arduino siap menerima perintah (${reason}).`);

  update(ref(db, 'smarthome/meta'), {
    device_online: true,
    last_seen: Date.now(),
  }).catch((err) => console.error('[Firebase Meta Error]', err.message));

  if (latestCommandSnapshot) {
    if (
      latestCommandSnapshot.lamp &&
      ['ON', 'OFF', 'AUTO'].includes(latestCommandSnapshot.lamp)
    ) {
      lastSentCommands.lamp = latestCommandSnapshot.lamp;
      sendLampCommand(latestCommandSnapshot.lamp);
    }
    if (
      latestCommandSnapshot.canopy &&
      ['COVER', 'UNCOVER', 'AUTO'].includes(latestCommandSnapshot.canopy)
    ) {
      lastSentCommands.canopy = latestCommandSnapshot.canopy;
      sendCanopyCommand(latestCommandSnapshot.canopy);
    }
    if (typeof latestCommandSnapshot.lcd_message === 'string') {
      const cleanMsg = sanitizeAscii(latestCommandSnapshot.lcd_message);
      lastSentCommands.lcd_message = cleanMsg;
      if (cleanMsg.length > 0) {
        sendLcdCommand(cleanMsg, false);
      }
    }
  }
}

port.on('open', () => {
  console.log(
    `[Serial] Port ${portPath} terbuka. Menunggu Arduino UNO siap (maks ${ARDUINO_BOOT_FALLBACK_MS / 1000} detik)...`
  );
  readyFallbackTimer = setTimeout(() => {
    markSerialReady('timeout boot');
  }, ARDUINO_BOOT_FALLBACK_MS);
});

port.on('close', () => {
  isSerialReady = false;
  isFlushingQueue = false;
  writeQueue.length = 0;
  if (readyFallbackTimer) {
    clearTimeout(readyFallbackTimer);
    readyFallbackTimer = null;
  }
  console.warn('[Serial] Koneksi ke Arduino terputus.');
  update(ref(db, 'smarthome/meta'), {
    device_online: false,
  }).catch(() => {});
});

port.on('error', (err) => {
  console.error(`[Serial Error] ${err.message}`);
});

// Heartbeat berkala tiap 2.5 detik agar Web App tahu perangkat ONLINE
const heartbeatTimer = setInterval(() => {
  if (!isSerialReady) return;
  update(ref(db, 'smarthome/meta'), {
    device_online: true,
    last_seen: Date.now(),
  }).catch((err) => console.error('[Heartbeat Error]', err.message));
}, 2500);

// Membaca baris data dari Arduino UNO -> Firebase
parser.on('data', async (rawLine) => {
  const line = rawLine.trim();
  if (!line) return;

  try {
    if (line.startsWith('{')) {
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        console.log(`[Arduino] ${line}`);
        return;
      }

      if (msg.type === 'status') {
        if (!isSerialReady) {
          markSerialReady('status diterima');
        }

        if (typeof msg.temp === 'number' && Number.isFinite(msg.temp)) {
          lastValidTemp = msg.temp;
        }
        if (typeof msg.hum === 'number' && Number.isFinite(msg.hum)) {
          lastValidHum = Math.round(msg.hum);
        }

        if (typeof msg.lampMode === 'string') {
          trackedLampMode = msg.lampMode === 'MANUAL' ? 'MANUAL' : 'AUTO';
        }
        if (typeof msg.motion === 'boolean') {
          trackedMotionDetected = msg.motion;
        }

        const isLampOn = Boolean(msg.lamp);
        const rainVal =
          typeof msg.rainVal === 'number' && Number.isFinite(msg.rainVal)
            ? msg.rainVal
            : 0;
        const rainBool = Boolean(msg.rain);

        const payload = {
          'meta/device_online': true,
          'meta/last_seen': Date.now(),
          'sensors/motion_detected': trackedMotionDetected,
          'sensors/is_raining': rainBool,
          'sensors/water_level': rainVal,
          'status/lamp': isLampOn ? 'ON' : 'OFF',
          'status/lamp_mode': trackedLampMode,
          'status/canopy': msg.canopy === 'CLOSED' ? 'CLOSED' : 'OPEN',
          'status/canopy_mode': msg.canopyMode === 'MANUAL' ? 'MANUAL' : 'AUTO',
        };

        if (lastValidTemp !== null) {
          payload['sensors/temperature'] = lastValidTemp;
        }
        if (lastValidHum !== null) {
          payload['sensors/humidity'] = lastValidHum;
        }
        if (typeof msg.lcd1 === 'string') {
          payload['status/lcd_line1'] = msg.lcd1;
        }
        if (typeof msg.lcd2 === 'string') {
          payload['status/lcd_line2'] = msg.lcd2;
        }

        await update(ref(db, 'smarthome'), payload);

        await recordClimateAndWeatherHistory(
          lastValidTemp ?? 0,
          lastValidHum ?? 0,
          rainBool,
          rainVal
        );
      } else if (msg.type === 'event') {
        const evt = String(msg.event || '');
        console.log(`[Arduino -> Firebase] EVENT ${evt}`);

        if (evt === 'SYSTEM_READY') {
          markSerialReady('SYSTEM_READY');
        } else if (evt === 'TAMU' || evt === 'GUEST') {
          await update(ref(db, 'smarthome/events'), {
            last_alert: 'GUEST',
            alert_timestamp: Date.now(),
          });
          await recordDoorbellHistory('GUEST');
        } else if (evt === 'PAKET' || evt === 'PARCEL') {
          await update(ref(db, 'smarthome/events'), {
            last_alert: 'PARCEL',
            alert_timestamp: Date.now(),
          });
          await recordDoorbellHistory('PARCEL');
        } else if (evt === 'LAMP_ON_PIR') {
          trackedMotionDetected = true;
          trackedLampMode = 'AUTO';
        } else if (evt === 'LAMP_OFF_PIR') {
          trackedMotionDetected = false;
          trackedLampMode = 'AUTO';
        } else if (evt === 'LAMP_AUTO') {
          trackedLampMode = 'AUTO';
        } else if (evt === 'LAMP_ON_APP' || evt === 'LAMP_OFF_APP') {
          trackedMotionDetected = false;
          trackedLampMode = 'MANUAL';
        } else if (evt === 'LCD_TIMEOUT_RESET' || evt === 'LCD_RESET') {
          lastSentCommands.lcd_message = '';
          await update(ref(db, 'smarthome/commands'), {
            lcd_message: '',
          });
          console.log('[Bridge -> Firebase] lcd_message dikosongkan (standby).');
        }
      }
      return;
    }

    // Fallback protokol pipe (STATE|... dan EVENT|...)
    const parts = line.split('|');
    const tag = parts[0];

    if (tag === 'STATE' && parts.length >= 10) {
      if (!isSerialReady) {
        markSerialReady('STATE diterima');
      }

      const temperature = parseFloat(parts[1]);
      const humidity = parseInt(parts[2], 10);
      const motionDetected = parts[3] === '1';
      const isRaining = parts[4] === '1';
      const waterLevel = parseInt(parts[5], 10);
      const lamp = parts[6] === 'ON' ? 'ON' : 'OFF';
      const lampMode = parts[7] === 'MANUAL' ? 'MANUAL' : 'AUTO';
      const canopy = parts[8] === 'CLOSED' ? 'CLOSED' : 'OPEN';
      const canopyMode = parts[9] === 'MANUAL' ? 'MANUAL' : 'AUTO';

      await update(ref(db, 'smarthome'), {
        'meta/device_online': true,
        'meta/last_seen': Date.now(),
        'sensors/temperature': Number.isFinite(temperature) ? temperature : 0,
        'sensors/humidity': Number.isFinite(humidity) ? humidity : 0,
        'sensors/motion_detected': motionDetected,
        'sensors/is_raining': isRaining,
        'sensors/water_level': Number.isFinite(waterLevel) ? waterLevel : 0,
        'status/lamp': lamp,
        'status/lamp_mode': lampMode,
        'status/canopy': canopy,
        'status/canopy_mode': canopyMode,
      });

      await recordClimateAndWeatherHistory(
        Number.isFinite(temperature) ? temperature : 0,
        Number.isFinite(humidity) ? humidity : 0,
        isRaining,
        Number.isFinite(waterLevel) ? waterLevel : 0
      );
    } else if (tag === 'EVENT' && parts.length >= 2) {
      const alertType = parts[1];
      if (alertType === 'GUEST' || alertType === 'PARCEL') {
        console.log(`[Arduino -> Firebase] EVENT ${alertType}`);
        await update(ref(db, 'smarthome/events'), {
          last_alert: alertType,
          alert_timestamp: Date.now(),
        });
        await recordDoorbellHistory(alertType);
      }
    } else {
      console.log(`[Arduino] ${line}`);
    }
  } catch (err) {
    console.error(`[Firebase Write Error] ${err.message}`);
  }
});

// Mendengarkan perintah dari Web App di /smarthome/commands -> kirim ke Arduino
onValue(
  ref(db, 'smarthome/commands'),
  (snapshot) => {
    const cmd = snapshot.val();
    if (!cmd) return;

    latestCommandSnapshot = cmd;

    if (!isSerialReady) {
      lastProcessedCommandId = cmd.command_id || 0;
      return;
    }

    const commandId = cmd.command_id || 0;
    if (lastProcessedCommandId !== null && commandId === lastProcessedCommandId) {
      return;
    }

    const isFirstSync = lastProcessedCommandId === null;
    lastProcessedCommandId = commandId;

    let lampChanged = false;
    let canopyChanged = false;

    if (
      cmd.lamp &&
      ['ON', 'OFF', 'AUTO'].includes(cmd.lamp) &&
      (isFirstSync || cmd.lamp !== lastSentCommands.lamp)
    ) {
      lastSentCommands.lamp = cmd.lamp;
      lampChanged = true;
      sendLampCommand(cmd.lamp);
    }

    if (
      cmd.canopy &&
      ['COVER', 'UNCOVER', 'AUTO'].includes(cmd.canopy) &&
      (isFirstSync || cmd.canopy !== lastSentCommands.canopy)
    ) {
      lastSentCommands.canopy = cmd.canopy;
      canopyChanged = true;
      sendCanopyCommand(cmd.canopy);
    }

    if (typeof cmd.lcd_message === 'string') {
      const cleanMsg = sanitizeAscii(cmd.lcd_message);
      const lcdChanged = cleanMsg !== lastSentCommands.lcd_message;

      if (isFirstSync) {
        lastSentCommands.lcd_message = cleanMsg;
        if (cleanMsg.length > 0) {
          sendLcdCommand(cleanMsg, false);
        }
      } else if (lcdChanged) {
        const allowReset = Boolean(lastSentCommands.lcd_message) && cleanMsg === '';
        lastSentCommands.lcd_message = cleanMsg;
        sendLcdCommand(cleanMsg, allowReset);
      } else if (cleanMsg.length > 0 && !lampChanged && !canopyChanged) {
        sendLcdCommand(cleanMsg, false);
      }
    }
  },
  (err) => {
    console.error(`[Firebase Listen Error] ${err.message}`);
  }
);

// Tangani keluar dengan rapi (Ctrl+C)
async function shutdown() {
  console.log('\n[Bridge] Menghentikan skrip...');
  clearInterval(heartbeatTimer);
  if (readyFallbackTimer) {
    clearTimeout(readyFallbackTimer);
  }
  writeQueue.length = 0;
  try {
    await update(ref(db, 'smarthome/meta'), { device_online: false });
  } catch {
    // Abaikan error saat keluar
  }
  if (port.isOpen) {
    port.close(() => process.exit(0));
  } else {
    process.exit(0);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);