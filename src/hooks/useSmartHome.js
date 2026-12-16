import { useState, useEffect, useRef, useCallback } from 'react';
import { ref, onValue, update } from 'firebase/database';
import { database, isFirebaseConfigured } from '../firebase';

function createInitialData() {
  const ts = Date.now();
  return {
    meta: {
      device_online: true,
      last_seen: ts,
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
      command_id: ts,
    },
    events: {
      last_alert: 'NONE',
      alert_timestamp: 0,
    },
  };
}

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
  const [demoMode, setDemoMode] = useState(!isFirebaseConfigured);
  const [liveData, setLiveData] = useState(() => createInitialData());
  const [demoData, setDemoData] = useState(() => createInitialData());
  const [now, setNow] = useState(Date.now());
  const [alertDismissedAt, setAlertDismissedAt] = useState(0);
  const [logs, setLogs] = useState(() => [
    {
      id: Date.now(),
      time: formatTime(),
      text: isFirebaseConfigured
        ? 'Terhubung ke Firebase Realtime Database'
        : 'Berjalan dalam Demo Mode (.env Firebase belum diisi)',
      type: 'info',
    },
  ]);

  const prevLiveRef = useRef(null);
  const prevDemoRef = useRef(null);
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
      if (demoMode && mockOnlineRef.current) {
        setDemoData((prev) => ({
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
  }, [demoMode]);

  // Deteksi perubahan state untuk mencatat ke Log Aktivitas secara otomatis
  const recordStateChanges = useCallback(
    (next, prevRef) => {
      const prev = prevRef.current;
      if (!prev) {
        prevRef.current = next;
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

      if (next.sensors?.motion_detected && !prev.sensors?.motion_detected) {
        appendLog('Gerakan terdeteksi di ruang tengah (PIR)', 'motion');
      }

      prevRef.current = next;
    },
    [appendLog]
  );

  // Subscribe ke Firebase Realtime Database (/smarthome) jika terkonfigurasi & tidak dalam Demo Mode
  useEffect(() => {
    if (!isFirebaseConfigured || !database || demoMode) return;

    const defaults = createInitialData();
    const smartHomeRef = ref(database, 'smarthome');
    const unsubscribe = onValue(
      smartHomeRef,
      (snapshot) => {
        const val = snapshot.val();
        if (val) {
          const merged = {
            meta: { ...defaults.meta, ...val.meta },
            sensors: { ...defaults.sensors, ...val.sensors },
            status: { ...defaults.status, ...val.status },
            commands: { ...defaults.commands, ...val.commands },
            events: { ...defaults.events, ...val.events },
          };
          setLiveData(merged);
          recordStateChanges(merged, prevLiveRef);
        }
      },
      (error) => {
        appendLog(`Gagal sinkronisasi Firebase: ${error.message}`, 'error');
      }
    );

    return () => unsubscribe();
  }, [appendLog, demoMode, recordStateChanges]);

  // Sakelar Toggle Demo Mode
  const toggleDemoMode = useCallback(() => {
    if (!isFirebaseConfigured) return;
    setDemoMode((prev) => {
      const next = !prev;
      if (next) {
        mockOnlineRef.current = true;
        setDemoData((d) => ({
          ...d,
          meta: { device_online: true, last_seen: Date.now() },
        }));
        appendLog('Demo Mode diaktifkan (menggunakan data simulasi)', 'info');
      } else {
        appendLog('Demo Mode dimatikan (kembali ke Firebase Live)', 'info');
      }
      return next;
    });
  }, [appendLog]);

  const data = demoMode ? demoData : liveData;

  // Helper kirim perintah ke /smarthome/commands
  const sendLampCommand = useCallback(
    async (mode) => {
      const commandId = Date.now();
      if (!demoMode && isFirebaseConfigured && database) {
        await update(ref(database, 'smarthome/commands'), {
          lamp: mode,
          command_id: commandId,
        });
      } else {
        setDemoData((prev) => {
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
          recordStateChanges(next, prevDemoRef);
          return next;
        });
      }
      appendLog(`Mode lampu diatur ke ${mode}`, 'lamp');
    },
    [appendLog, demoMode, recordStateChanges]
  );

  const sendCanopyCommand = useCallback(
    async (mode) => {
      const commandId = Date.now();
      if (!demoMode && isFirebaseConfigured && database) {
        await update(ref(database, 'smarthome/commands'), {
          canopy: mode,
          command_id: commandId,
        });
      } else {
        setDemoData((prev) => {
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
          recordStateChanges(next, prevDemoRef);
          return next;
        });
      }
      const label =
        mode === 'COVER' ? 'TUTUP' : mode === 'UNCOVER' ? 'BUKA' : 'AUTO';
      appendLog(`Mode kanopi diatur ke ${label}`, 'canopy');
    },
    [appendLog, demoMode, recordStateChanges]
  );

  const sendLcdMessage = useCallback(
    async (rawMessage) => {
      const cleanMessage = sanitizeAscii(rawMessage);
      const commandId = Date.now();

      if (!demoMode && isFirebaseConfigured && database) {
        await update(ref(database, 'smarthome/commands'), {
          lcd_message: cleanMessage,
          command_id: commandId,
        });
      } else {
        setDemoData((prev) => ({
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
    [appendLog, demoMode]
  );

  const dismissAlert = useCallback(async () => {
    setAlertDismissedAt(data.events.alert_timestamp || Date.now());
    if (!demoMode && isFirebaseConfigured && database) {
      await update(ref(database, 'smarthome/events'), {
        last_alert: 'NONE',
      });
    } else {
      setDemoData((prev) => ({
        ...prev,
        events: {
          ...prev.events,
          last_alert: 'NONE',
        },
      }));
    }
  }, [data.events.alert_timestamp, demoMode]);

  // --- Fungsi Simulasi khusus Demo Mode ---
  const simulateAlert = useCallback(
    (type) => {
      const ts = Date.now();
      setDemoData((prev) => {
        const next = {
          ...prev,
          events: {
            last_alert: type,
            alert_timestamp: ts,
          },
        };
        recordStateChanges(next, prevDemoRef);
        return next;
      });
    },
    [recordStateChanges]
  );

  const simulateToggleRain = useCallback(() => {
    setDemoData((prev) => {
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
      recordStateChanges(next, prevDemoRef);
      return next;
    });
  }, [recordStateChanges]);

  const simulateToggleMotion = useCallback(() => {
    setDemoData((prev) => {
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
      recordStateChanges(next, prevDemoRef);
      return next;
    });
  }, [recordStateChanges]);

  const simulateToggleOnline = useCallback(() => {
    mockOnlineRef.current = !mockOnlineRef.current;
    setDemoData((prev) => ({
      ...prev,
      meta: {
        device_online: mockOnlineRef.current,
        last_seen: mockOnlineRef.current ? Date.now() : Date.now() - 15000,
      },
    }));
    appendLog(
      mockOnlineRef.current
        ? 'Simulasi perangkat kembali Online'
        : 'Simulasi perangkat Offline (>10 detik)',
      'info'
    );
  }, [appendLog]);

  const simulateSetTemperature = useCallback((temp) => {
    const clamped = Math.min(45, Math.max(15, Math.round(temp * 2) / 2));
    setDemoData((prev) => ({
      ...prev,
      sensors: {
        ...prev.sensors,
        temperature: clamped,
      },
    }));
  }, []);

  const simulateSetHumidity = useCallback((hum) => {
    const clamped = Math.min(95, Math.max(20, Math.round(hum)));
    setDemoData((prev) => ({
      ...prev,
      sensors: {
        ...prev.sensors,
        humidity: clamped,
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
    isFirebaseConfigured,
    demoMode,
    toggleDemoMode,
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
      simulateSetTemperature,
      simulateSetHumidity,
    },
  };
}
