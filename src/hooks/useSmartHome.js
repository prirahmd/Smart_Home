import { useState, useEffect, useRef, useCallback } from 'react';
import { ref, onValue, update } from 'firebase/database';
import { database, isFirebaseConfigured } from '../firebase';

const DEFAULT_DATA = {
  meta: {
    device_online: true,
    last_seen: Date.now(),
  },
  sensors: {
    temperature: 27.5,
    humidity: 62,
    motion_detected: false,
    is_raining: false,
    water_level: 12,
  },
  status: {
    lamp: 'OFF',
    lamp_mode: 'AUTO',
    canopy: 'OPEN',
    canopy_mode: 'AUTO',
  },
  commands: {
    lamp: 'AUTO',
    canopy: 'AUTO',
    lcd_message: '',
    command_id: Date.now(),
  },
  events: {
    last_alert: 'NONE',
    alert_timestamp: 0,
  },
};

export function sanitizeAscii(input) {
  // Hanya izinkan karakter ASCII cetak standar (0x20 - 0x7E), maksimal 32 karakter
  return input.replace(/[^\x20-\x7E]/g, '').slice(0, 32);
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function useSmartHome() {
  const [data, setData] = useState(DEFAULT_DATA);
  const [now, setNow] = useState(Date.now());
  const [alertDismissedAt, setAlertDismissedAt] = useState(0);
  const [logs, setLogs] = useState(() => [
    {
      id: Date.now(),
      time: formatTime(),
      text: isFirebaseConfigured
        ? 'Terhubung ke Firebase Realtime Database'
        : 'Berjalan dalam Mode Simulasi (Mock Data)',
      type: 'info',
    },
  ]);

  const prevDataRef = useRef(null);
  const mockOnlineRef = useRef(true);

  const appendLog = useCallback((text, type = 'info') => {
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time: formatTime(),
        text,
        type,
      },
      ...prev.slice(0, 9),
    ]);
  }, []);

  // Timer tiap 1 detik untuk mengecek status ONLINE/OFFLINE (selisih > 10 detik)
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      // Di mode simulasi, perbarui heartbeat last_seen jika perangkat disimulasikan online
      if (!isFirebaseConfigured && mockOnlineRef.current) {
        setData((prev) => ({
          ...prev,
          meta: {
            ...prev.meta,
            device_online: true,
            last_seen: Date.now(),
          },
        }));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Deteksi perubahan state untuk mencatat ke Log Aktivitas secara otomatis
  const recordStateChanges = useCallback(
    (next) => {
      const prev = prevDataRef.current;
      if (!prev) {
        prevDataRef.current = next;
        return;
      }

      if (
        next.events?.last_alert !== prev.events?.last_alert ||
        next.events?.alert_timestamp !== prev.events?.alert_timestamp
      ) {
        if (next.events?.last_alert === 'GUEST') {
          appendLog('Tamu menekan bel di depan pintu', 'guest');
        } else if (next.events?.last_alert === 'PARCEL') {
          appendLog('Kurir Paket menekan bel', 'parcel');
        }
      }

      if (next.sensors?.is_raining !== prev.sensors?.is_raining) {
        if (next.sensors?.is_raining) {
          appendLog('Hujan terdeteksi, Kanopi menutup', 'rain');
        } else {
          appendLog('Cuaca kembali cerah', 'info');
        }
      }

      if (next.status?.canopy !== prev.status?.canopy) {
        appendLog(
          next.status?.canopy === 'CLOSED'
            ? 'Kanopi jemuran TERTUTUP'
            : 'Kanopi jemuran TERBUKA',
          'canopy'
        );
      }

      if (next.status?.lamp !== prev.status?.lamp) {
        appendLog(
          next.status?.lamp === 'ON'
            ? 'Lampu ruang tengah NYALA'
            : 'Lampu ruang tengah MATI',
          'lamp'
        );
      }

      if (
        next.sensors?.motion_detected &&
        !prev.sensors?.motion_detected
      ) {
        appendLog('Gerakan terdeteksi di ruang tengah (PIR)', 'motion');
      }

      prevDataRef.current = next;
    },
    [appendLog]
  );

  // Subscribe ke Firebase Realtime Database (/smarthome) jika terkonfigurasi
  useEffect(() => {
    if (!isFirebaseConfigured || !database) return;

    const smartHomeRef = ref(database, 'smarthome');
    const unsubscribe = onValue(
      smartHomeRef,
      (snapshot) => {
        const val = snapshot.val();
        if (val) {
          const merged = {
            meta: { ...DEFAULT_DATA.meta, ...val.meta },
            sensors: { ...DEFAULT_DATA.sensors, ...val.sensors },
            status: { ...DEFAULT_DATA.status, ...val.status },
            commands: { ...DEFAULT_DATA.commands, ...val.commands },
            events: { ...DEFAULT_DATA.events, ...val.events },
          };
          setData(merged);
          recordStateChanges(merged);
        }
      },
      (error) => {
        appendLog(`Gagal sinkronisasi Firebase: ${error.message}`, 'error');
      }
    );

    return () => unsubscribe();
  }, [appendLog, recordStateChanges]);

  // Helper kirim perintah ke /smarthome/commands
  const sendLampCommand = useCallback(
    async (mode) => {
      const commandId = Date.now();
      if (isFirebaseConfigured && database) {
        await update(ref(database, 'smarthome/commands'), {
          lamp: mode,
          command_id: commandId,
        });
      } else {
        setData((prev) => {
          const nextLamp =
            mode === 'ON'
              ? 'ON'
              : mode === 'OFF'
                ? 'OFF'
                : prev.sensors.motion_detected
                  ? 'ON'
                  : 'OFF';
          const next = {
            ...prev,
            commands: {
              ...prev.commands,
              lamp: mode,
              command_id: commandId,
            },
            status: {
              ...prev.status,
              lamp: nextLamp,
              lamp_mode: mode === 'AUTO' ? 'AUTO' : 'MANUAL',
            },
          };
          recordStateChanges(next);
          return next;
        });
      }
      appendLog(`Mode lampu diatur ke ${mode}`, 'lamp');
    },
    [appendLog, recordStateChanges]
  );

  const sendCanopyCommand = useCallback(
    async (mode) => {
      const commandId = Date.now();
      if (isFirebaseConfigured && database) {
        await update(ref(database, 'smarthome/commands'), {
          canopy: mode,
          command_id: commandId,
        });
      } else {
        setData((prev) => {
          const nextCanopy =
            mode === 'COVER'
              ? 'CLOSED'
              : mode === 'UNCOVER'
                ? 'OPEN'
                : prev.sensors.is_raining
                  ? 'CLOSED'
                  : 'OPEN';
          const next = {
            ...prev,
            commands: {
              ...prev.commands,
              canopy: mode,
              command_id: commandId,
            },
            status: {
              ...prev.status,
              canopy: nextCanopy,
              canopy_mode: mode === 'AUTO' ? 'AUTO' : 'MANUAL',
            },
          };
          recordStateChanges(next);
          return next;
        });
      }
      const label =
        mode === 'COVER' ? 'TUTUP' : mode === 'UNCOVER' ? 'BUKA' : 'AUTO';
      appendLog(`Mode kanopi diatur ke ${label}`, 'canopy');
    },
    [appendLog, recordStateChanges]
  );

  const sendLcdMessage = useCallback(
    async (rawMessage) => {
      const cleanMessage = sanitizeAscii(rawMessage);
      const commandId = Date.now();

      if (isFirebaseConfigured && database) {
        await update(ref(database, 'smarthome/commands'), {
          lcd_message: cleanMessage,
          command_id: commandId,
        });
      } else {
        setData((prev) => ({
          ...prev,
          commands: {
            ...prev.commands,
            lcd_message: cleanMessage,
            command_id: commandId,
          },
        }));
      }

      if (cleanMessage === '') {
        appendLog('Layar LCD di-reset ke tampilan standby', 'lcd');
      } else {
        appendLog(`Pesan "${cleanMessage}" dikirim ke LCD`, 'lcd');
      }
    },
    [appendLog]
  );

  const dismissAlert = useCallback(async () => {
    setAlertDismissedAt(data.events.alert_timestamp || Date.now());
    if (isFirebaseConfigured && database) {
      await update(ref(database, 'smarthome/events'), {
        last_alert: 'NONE',
      });
    } else {
      setData((prev) => ({
        ...prev,
        events: {
          ...prev.events,
          last_alert: 'NONE',
        },
      }));
    }
  }, [data.events.alert_timestamp]);

  // --- Fungsi Simulasi khusus Mode Mock (Laptop B tanpa hardware) ---
  const simulateAlert = useCallback(
    (type) => {
      const ts = Date.now();
      setData((prev) => {
        const next = {
          ...prev,
          events: {
            last_alert: type,
            alert_timestamp: ts,
          },
        };
        recordStateChanges(next);
        return next;
      });
    },
    [recordStateChanges]
  );

  const simulateToggleRain = useCallback(() => {
    setData((prev) => {
      const nextRain = !prev.sensors.is_raining;
      const nextCanopy =
        prev.commands.canopy === 'AUTO'
          ? nextRain
            ? 'CLOSED'
            : 'OPEN'
          : prev.status.canopy;
      const next = {
        ...prev,
        sensors: {
          ...prev.sensors,
          is_raining: nextRain,
          water_level: nextRain ? 780 : 12,
        },
        status: {
          ...prev.status,
          canopy: nextCanopy,
        },
      };
      recordStateChanges(next);
      return next;
    });
  }, [recordStateChanges]);

  const simulateToggleMotion = useCallback(() => {
    setData((prev) => {
      const nextMotion = !prev.sensors.motion_detected;
      const nextLamp =
        prev.commands.lamp === 'AUTO'
          ? nextMotion
            ? 'ON'
            : 'OFF'
          : prev.status.lamp;
      const next = {
        ...prev,
        sensors: {
          ...prev.sensors,
          motion_detected: nextMotion,
        },
        status: {
          ...prev.status,
          lamp: nextLamp,
        },
      };
      recordStateChanges(next);
      return next;
    });
  }, [recordStateChanges]);

  const simulateToggleOnline = useCallback(() => {
    mockOnlineRef.current = !mockOnlineRef.current;
    setData((prev) => ({
      ...prev,
      meta: {
        device_online: mockOnlineRef.current,
        last_seen: mockOnlineRef.current ? Date.now() : Date.now() - 15000,
      },
    }));
  }, []);

  const isOnline = now - (data.meta?.last_seen || 0) <= 10000;
  const activeAlert =
    data.events?.last_alert &&
    data.events.last_alert !== 'NONE' &&
    data.events.alert_timestamp !== alertDismissedAt
      ? data.events.last_alert
      : null;

  return {
    data,
    isOnline,
    isMockMode: !isFirebaseConfigured,
    activeAlert,
    logs,
    sendLampCommand,
    sendCanopyCommand,
    sendLcdMessage,
    dismissAlert,
    simulation: {
      simulateAlert,
      simulateToggleRain,
      simulateToggleMotion,
      simulateToggleOnline,
    },
  };
}
