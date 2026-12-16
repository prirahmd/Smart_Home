import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get, update } from 'firebase/database';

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
  console.error('[ERROR] Kredensial Firebase belum diisi di .env');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const rootRef = ref(db, 'smarthome');

async function run() {
  console.log('Memulai Uji Integrasi End-to-End (Fase 2) terhadap Firebase Live...\n');

  const initialSnap = await get(rootRef);
  assert.ok(initialSnap.exists(), 'Node /smarthome tidak ditemukan di Firebase!');
  const backup = initialSnap.val();

  try {
    // 1. Uji Bel Tamu & Kurir
    const tsGuest = Date.now();
    await update(ref(db, 'smarthome/events'), { last_alert: 'GUEST', alert_timestamp: tsGuest });
    let ev = (await get(ref(db, 'smarthome/events'))).val();
    assert.equal(ev.last_alert, 'GUEST');
    await update(ref(db, 'smarthome/events'), { last_alert: 'PARCEL', alert_timestamp: tsGuest + 1 });
    ev = (await get(ref(db, 'smarthome/events'))).val();
    assert.equal(ev.last_alert, 'PARCEL');
    await update(ref(db, 'smarthome/events'), { last_alert: 'NONE' });
    console.log('✓ Skenario 1: Bel Tamu (GUEST), Kurir (PARCEL) & Reset (NONE) lolos');

    // 2. Uji Pesan LCD ASCII & Reset
    const cmdIdLcd = Date.now();
    await update(ref(db, 'smarthome/commands'), {
      lcd_message: 'Taruh teras saja',
      command_id: cmdIdLcd,
    });
    let cmd = (await get(ref(db, 'smarthome/commands'))).val();
    assert.equal(cmd.lcd_message, 'Taruh teras saja');
    assert.equal(cmd.command_id, cmdIdLcd);
    await update(ref(db, 'smarthome/commands'), { lcd_message: '', command_id: cmdIdLcd + 1 });
    cmd = (await get(ref(db, 'smarthome/commands'))).val();
    assert.equal(cmd.lcd_message, '');
    console.log('✓ Skenario 2: Pesan LCD 16x2 & Reset LCD lolos');

    // 3. Uji Kontrol Lampu (ON / OFF / AUTO)
    for (const mode of ['ON', 'OFF', 'AUTO']) {
      await update(ref(db, 'smarthome/commands'), { lamp: mode, command_id: Date.now() });
      const val = (await get(ref(db, 'smarthome/commands/lamp'))).val();
      assert.equal(val, mode);
    }
    console.log('✓ Skenario 3: Kontrol Lampu (ON / OFF / AUTO) lolos');

    // 4. Uji Jemuran Anti-Hujan & Kontrol Kanopi (COVER / UNCOVER / AUTO)
    await update(ref(db, 'smarthome/sensors'), { is_raining: true, water_level: 780 });
    let rain = (await get(ref(db, 'smarthome/sensors/is_raining'))).val();
    assert.equal(rain, true);
    for (const mode of ['COVER', 'UNCOVER', 'AUTO']) {
      await update(ref(db, 'smarthome/commands'), { canopy: mode, command_id: Date.now() });
      const val = (await get(ref(db, 'smarthome/commands/canopy'))).val();
      assert.equal(val, mode);
    }
    console.log('✓ Skenario 4: Sensor Hujan & Kontrol Kanopi (COVER / UNCOVER / AUTO) lolos');

    // 5. Uji Heartbeat Online & Deteksi Offline (> 10 detik)
    const now = Date.now();
    await update(ref(db, 'smarthome/meta'), { device_online: true, last_seen: now });
    let meta = (await get(ref(db, 'smarthome/meta'))).val();
    assert.ok(Date.now() - meta.last_seen <= 10000);
    await update(ref(db, 'smarthome/meta'), { device_online: false, last_seen: now - 15000 });
    meta = (await get(ref(db, 'smarthome/meta'))).val();
    assert.ok(Date.now() - meta.last_seen > 10000);
    console.log('✓ Skenario 5: Deteksi Online (<=10 dtk) & Offline (>10 dtk) lolos');

    console.log('\nSEMUA 5 SKENARIO INTEGRASI FIREBASE LOLOS 100%!');
  } finally {
    // Kembalikan state bersih seperti semula
    await update(rootRef, {
      meta: backup.meta,
      sensors: backup.sensors,
      status: backup.status,
      commands: backup.commands,
      events: backup.events,
    });
  }

  process.exit(0);
}

run().catch((err) => {
  console.error('\n[GAGAL]', err);
  process.exit(1);
});
