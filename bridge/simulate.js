import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, update } from 'firebase/database';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localEnvPath = path.join(__dirname, '.env');
const rootEnvPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(localEnvPath)) dotenv.config({ path: localEnvPath });
if (fs.existsSync(rootEnvPath)) dotenv.config({ path: rootEnvPath, override: false });

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.FIREBASE_DATABASE_URL || process.env.VITE_FIREBASE_DATABASE_URL,
  projectId: process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.databaseURL) {
  console.error('[ERROR] Kredensial Firebase tidak ditemukan di bridge/.env maupun ../.env');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// State Virtual Arduino UNO
const state = {
  temperature: 27.5,
  humidity: 62,
  motionDetected: false,
  isRaining: false,
  waterLevel: 12,
  lamp: 'OFF',
  lampMode: 'AUTO',
  canopy: 'OPEN',
  canopyMode: 'AUTO',
};

let lastCommandId = null;

async function syncStateToFirebase() {
  await update(ref(db, 'smarthome'), {
    'meta/device_online': true,
    'meta/last_seen': Date.now(),
    'sensors/temperature': state.temperature,
    'sensors/humidity': state.humidity,
    'sensors/motion_detected': state.motionDetected,
    'sensors/is_raining': state.isRaining,
    'sensors/water_level': state.waterLevel,
    'status/lamp': state.lamp,
    'status/lamp_mode': state.lampMode,
    'status/canopy': state.canopy,
    'status/canopy_mode': state.canopyMode,
  });
}

console.log('======================================================');
console.log('  VIRTUAL ARDUINO UNO SIMULATOR (LIVE FIREBASE MODE)');
console.log('======================================================');
console.log(`Database : ${firebaseConfig.databaseURL}`);
console.log('Ketik huruf lalu Enter untuk simulasi hardware:');
console.log('  [g] Tekan tombol Hijau (Bel Tamu)');
console.log('  [p] Tekan tombol Kuning (Bel Kurir Paket)');
console.log('  [r] Toggle Hujan / Cerah (Sensor Air A0)');
console.log('  [m] Toggle Gerak PIR (Sensor Gerak D3)');
console.log('  [t] Naik/turunkan suhu acak (DHT11)');
console.log('  [q] Keluar (Perangkat akan Offline di Web App)');
console.log('======================================================\n');

await syncStateToFirebase();
console.log('[Simulator] Online! Badge Web App sekarang seharusnya HIJAU (Online).');

// Heartbeat berkala tiap 2.5 detik
const heartbeat = setInterval(() => {
  update(ref(db, 'smarthome/meta'), {
    device_online: true,
    last_seen: Date.now(),
  }).catch((err) => console.error('[Heartbeat Error]', err.message));
}, 2500);

// Dengarkan perintah dari Web App (/smarthome/commands)
onValue(ref(db, 'smarthome/commands'), async (snapshot) => {
  const cmd = snapshot.val();
  if (!cmd) return;

  const cmdId = cmd.command_id || 0;
  if (lastCommandId !== null && cmdId === lastCommandId) return;
  lastCommandId = cmdId;

  if (cmd.lamp === 'ON') {
    state.lamp = 'ON';
    state.lampMode = 'MANUAL';
  } else if (cmd.lamp === 'OFF') {
    state.lamp = 'OFF';
    state.lampMode = 'MANUAL';
  } else if (cmd.lamp === 'AUTO') {
    state.lampMode = 'AUTO';
    state.lamp = state.motionDetected ? 'ON' : 'OFF';
  }

  if (cmd.canopy === 'COVER') {
    state.canopy = 'CLOSED';
    state.canopyMode = 'MANUAL';
  } else if (cmd.canopy === 'UNCOVER') {
    state.canopy = 'OPEN';
    state.canopyMode = 'MANUAL';
  } else if (cmd.canopy === 'AUTO') {
    state.canopyMode = 'AUTO';
    state.canopy = state.isRaining ? 'CLOSED' : 'OPEN';
  }

  console.log(
    `[Web App -> Virtual Arduino] lamp=${cmd.lamp} | canopy=${cmd.canopy} | lcd="${cmd.lcd_message || ''}"`
  );
  await syncStateToFirebase();
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function shutdown() {
  clearInterval(heartbeat);
  rl.close();
  console.log('\n[Simulator] Mematikan perangkat virtual...');
  try {
    await update(ref(db, 'smarthome/meta'), {
      device_online: false,
      last_seen: Date.now() - 15000,
    });
  } catch {
    // Abaikan error saat keluar
  }
  process.exit(0);
}

rl.on('line', async (input) => {
  const key = input.trim().toLowerCase();
  if (key === 'g') {
    console.log('[Event] Tombol Hijau ditekan -> GUEST');
    await update(ref(db, 'smarthome/events'), {
      last_alert: 'GUEST',
      alert_timestamp: Date.now(),
    });
  } else if (key === 'p') {
    console.log('[Event] Tombol Kuning ditekan -> PARCEL');
    await update(ref(db, 'smarthome/events'), {
      last_alert: 'PARCEL',
      alert_timestamp: Date.now(),
    });
  } else if (key === 'r') {
    state.isRaining = !state.isRaining;
    state.waterLevel = state.isRaining ? 780 : 12;
    if (state.canopyMode === 'AUTO') {
      state.canopy = state.isRaining ? 'CLOSED' : 'OPEN';
    }
    console.log(
      `[Sensor Air] is_raining=${state.isRaining}, water_level=${state.waterLevel}, canopy=${state.canopy}`
    );
    await syncStateToFirebase();
  } else if (key === 'm') {
    state.motionDetected = !state.motionDetected;
    if (state.lampMode === 'AUTO') {
      state.lamp = state.motionDetected ? 'ON' : 'OFF';
    }
    console.log(`[Sensor PIR] motion=${state.motionDetected}, lamp=${state.lamp}`);
    await syncStateToFirebase();
  } else if (key === 't') {
    state.temperature = Number((24 + Math.random() * 10).toFixed(1));
    state.humidity = Math.round(50 + Math.random() * 30);
    console.log(`[DHT11] temp=${state.temperature} C, humidity=${state.humidity}%`);
    await syncStateToFirebase();
  } else if (key === 'q') {
    await shutdown();
  }
});

process.on('SIGINT', shutdown);
