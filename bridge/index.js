import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, update } from 'firebase/database';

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

function sanitizeAscii(input) {
  return String(input || '')
    .replace(/[^\x20-\x7E]/g, '')
    .slice(0, 32);
}

// Inisialisasi Firebase
const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);

console.log(`[Firebase] Terhubung ke ${firebaseConfig.databaseURL}`);

const portPath = await resolveSerialPort();
console.log(`[Serial] Membuka ${portPath} @ ${BAUD_RATE} baud...`);

const port = new SerialPort({
  path: portPath,
  baudRate: BAUD_RATE,
  autoOpen: true,
});

const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

let isSerialReady = false;
let lastProcessedCommandId = null;
let lastSentCommands = { lamp: null, canopy: null, lcd_message: null };
let latestCommandSnapshot = null;

function writeToArduino(line) {
  if (!isSerialReady) return;
  port.write(`${line}\n`, (err) => {
    if (err) {
      console.error(`[Serial Write Error] ${err.message}`);
    } else {
      console.log(`[Bridge -> Arduino] ${line}`);
    }
  });
}

port.on('open', () => {
  console.log(`[Serial] Port ${portPath} terbuka. Menunggu Arduino UNO siap (2 detik)...`);
  // Arduino UNO otomatis reset saat koneksi Serial dibuka
  setTimeout(() => {
    isSerialReady = true;
    console.log('[Serial] Arduino siap menerima perintah.');
    update(ref(db, 'smarthome/meta'), {
      device_online: true,
      last_seen: Date.now(),
    }).catch((err) => console.error('[Firebase Meta Error]', err.message));

    if (latestCommandSnapshot) {
      if (latestCommandSnapshot.lamp && ['ON', 'OFF', 'AUTO'].includes(latestCommandSnapshot.lamp)) {
        writeToArduino(`LAMP|${latestCommandSnapshot.lamp}`);
      }
      if (latestCommandSnapshot.canopy && ['COVER', 'UNCOVER', 'AUTO'].includes(latestCommandSnapshot.canopy)) {
        writeToArduino(`CANOPY|${latestCommandSnapshot.canopy}`);
      }
      const cleanMsg = sanitizeAscii(latestCommandSnapshot.lcd_message);
      if (cleanMsg.length > 0) {
        writeToArduino(`LCD|${cleanMsg}`);
      }
    }
  }, 2000);
});

port.on('close', () => {
  isSerialReady = false;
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

  const parts = line.split('|');
  const tag = parts[0];

  try {
    if (tag === 'STATE' && parts.length >= 10) {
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
    } else if (tag === 'EVENT' && parts.length >= 2) {
      const alertType = parts[1];
      if (alertType === 'GUEST' || alertType === 'PARCEL') {
        console.log(`[Arduino -> Firebase] EVENT ${alertType}`);
        await update(ref(db, 'smarthome/events'), {
          last_alert: alertType,
          alert_timestamp: Date.now(),
        });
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
      writeToArduino(`LAMP|${cmd.lamp}`);
    }

    if (
      cmd.canopy &&
      ['COVER', 'UNCOVER', 'AUTO'].includes(cmd.canopy) &&
      (isFirstSync || cmd.canopy !== lastSentCommands.canopy)
    ) {
      lastSentCommands.canopy = cmd.canopy;
      canopyChanged = true;
      writeToArduino(`CANOPY|${cmd.canopy}`);
    }

    if (typeof cmd.lcd_message === 'string') {
      const cleanMsg = sanitizeAscii(cmd.lcd_message);
      const lcdChanged = cleanMsg !== lastSentCommands.lcd_message;
      if (isFirstSync) {
        lastSentCommands.lcd_message = cleanMsg;
        if (cleanMsg.length > 0) {
          writeToArduino(`LCD|${cleanMsg}`);
        }
      } else if (lcdChanged || (!lampChanged && !canopyChanged)) {
        lastSentCommands.lcd_message = cleanMsg;
        writeToArduino(`LCD|${cleanMsg}`);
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
