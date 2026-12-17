import { useState, useEffect, useRef, useCallback } from 'react';
import { ref, onValue, update } from 'firebase/database';
import { getToken } from 'firebase/messaging';
import {
  database,
  isFirebaseConfigured,
  getMessagingInstance,
} from '../firebase';

const FCM_VAPID_KEY = (import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim();

function hashTokenKey(token) {
  let hash = 5381;
  for (let i = 0; i < token.length; i++) {
    hash = ((hash << 5) + hash + token.charCodeAt(i)) | 0;
  }
  return `dev_${(hash >>> 0).toString(36)}`;
}

export const OVERHEAT_THRESHOLD_C = 35;
export const OVERHEAT_RESET_C = 33;

function createInitialData() {
  const ts = Date.now();
  return {
    meta: {
      device_online: false,
      last_seen: 0,
    },
    sensors: {
      temperature: 27.5,
      humidity: 62,
      motion_detected: false,
      is_raining: false,
      water_level: 0,
    },
    status: {
      lamp: 'OFF',
      lamp_mode: 'AUTO',
      canopy: 'OPEN',
      canopy_mode: 'AUTO',
      lcd_line1: '',
      lcd_line2: '',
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

export function formatLcdFallbackLines(message) {
  const text = String(message || '');
  if (!text) {
    return {
      line1: 'SELAMAT DATANG',
      line2: 'Silakan tekan tombol bel',
    };
  }
  const pipeIdx = text.indexOf('|');
  if (pipeIdx !== -1) {
    return {
      line1: text.slice(0, pipeIdx),
      line2: text.slice(pipeIdx + 1),
    };
  }
  return {
    line1: 'PESAN PEMILIK',
    line2: text,
  };
}

export function sanitizeAscii(input) {
  // Hanya izinkan karakter ASCII cetak standar (0x20 - 0x7E), maksimal 96 karakter (running text)
  return input.replace(/[^\x20-\x7E]/g, '').slice(0, 96);
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function getTodayDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeHistoryNode(raw, dateKey) {
  const sortByTs = (obj) =>
    obj && typeof obj === 'object'
      ? Object.values(obj)
          .filter((item) => item && typeof item.ts === 'number')
          .sort((a, b) => a.ts - b.ts)
      : [];

  return {
    dateKey,
    climate: sortByTs(raw?.climate),
    doorbell: sortByTs(raw?.doorbell),
    weather: sortByTs(raw?.weather),
  };
}

function getInitialNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function useSmartHome() {
  const [data, setData] = useState(() => createInitialData());
  const [history, setHistory] = useState(() => ({
    dateKey: getTodayDateKey(),
    climate: [],
    doorbell: [],
    weather: [],
  }));
  const [now, setNow] = useState(Date.now());
  const [alertDismissedAt, setAlertDismissedAt] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationPermission, setNotificationPermission] = useState(
    getInitialNotificationPermission
  );
  const [logs, setLogs] = useState(() => [
    {
      id: Date.now(),
      time: formatTime(),
      text: isFirebaseConfigured
        ? 'Terhubung ke sistem rumah pintar'
        : 'Sistem rumah pintar belum terhubung',
      type: 'info',
    },
  ]);

  const prevLiveRef = useRef(null);
  const lastNotifiedAlertTsRef = useRef(0);
  const overheatActiveRef = useRef(false);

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

  const registerFcmToken = useCallback(async () => {
    if (
      !isFirebaseConfigured ||
      !database ||
      !FCM_VAPID_KEY ||
      typeof window === 'undefined' ||
      !window.isSecureContext ||
      !('serviceWorker' in navigator) ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    try {
      const messaging = await getMessagingInstance();
      if (!messaging) return;

      const registration =
        (await navigator.serviceWorker.getRegistration('/')) ||
        (await navigator.serviceWorker.register('/sw.js'));
      await navigator.serviceWorker.ready;

      const token = await getToken(messaging, {
        vapidKey: FCM_VAPID_KEY,
        serviceWorkerRegistration: registration,
      });

      if (token) {
        const key = hashTokenKey(token);
        await update(ref(database, `smarthome/fcm_tokens/${key}`), {
          token,
          updated_at: Date.now(),
        });
      }
    } catch {
      // Abaikan jika FCM belum aktif atau token gagal diambil
    }
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    if (!window.isSecureContext) {
      return 'insecure';
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        registerFcmToken();
      }
      return result;
    } catch {
      return Notification.permission;
    }
  }, [registerFcmToken]);

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((item) => (item.read ? item : { ...item, read: true }))
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Daftarkan Service Worker & FCM token agar notifikasi masuk walau app ditutup
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      window.isSecureContext
    ) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(() => {
          if ('Notification' in window && Notification.permission === 'granted') {
            registerFcmToken();
          }
        })
        .catch(() => {});
    }
  }, [registerFcmToken]);

  const triggerAlertNotification = useCallback(
    async ({ kind, title, body, tag }) => {
      setNotifications((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          title,
          body,
          time: formatTime(),
          read: false,
        },
        ...prev.slice(0, 24),
      ]);

      if (
        typeof window === 'undefined' ||
        !('Notification' in window) ||
        Notification.permission !== 'granted'
      ) {
        return;
      }

      const isDoorbell = kind === 'guest' || kind === 'parcel';
      const navData = {
        kind,
        tab: isDoorbell ? 'kontrol' : 'beranda',
        focusLcd: isDoorbell,
      };

      const options = {
        body,
        icon: '/icon.png',
        badge: '/icon.png',
        tag,
        renotify: true,
        silent: false,
        requireInteraction: true,
        vibrate: [300, 120, 300, 120, 300],
        timestamp: Date.now(),
        data: navData,
        ...(isDoorbell
          ? { actions: [{ action: 'reply', title: 'Balas Pesan' }] }
          : {}),
      };

      // Chrome Android & iOS PWA mewajibkan ServiceWorkerRegistration.showNotification()
      if ('serviceWorker' in navigator && window.isSecureContext) {
        try {
          const registration =
            (await navigator.serviceWorker.getRegistration('/')) ||
            (await navigator.serviceWorker.ready);
          if (registration && typeof registration.showNotification === 'function') {
            await registration.showNotification(title, options);
            return;
          }
        } catch {
          // Lanjut ke fallback desktop
        }
      }

      try {
        const notif = new Notification(title, {
          body,
          icon: '/icon.png',
          badge: '/icon.png',
          tag,
        });
        notif.onclick = () => {
          window.focus();
          if (isDoorbell) {
            window.dispatchEvent(
              new CustomEvent('smarthome:navigate', { detail: navData })
            );
          }
          notif.close();
        };
      } catch {
        // Abaikan jika browser memblokir konstruktor Notification secara langsung
      }
    },
    []
  );

  // Timer tiap 1 detik untuk mengecek status ONLINE/OFFLINE (selisih > 10 detik)
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Deteksi perubahan state untuk Log Aktivitas & Notifikasi berbasis edge
  const recordStateChanges = useCallback(
    (next, prevRef) => {
      const prev = prevRef.current;
      if (!prev) {
        prevRef.current = next;
        return;
      }

      // 1. Notifikasi Bel Pintu (hanya saat alert_timestamp berubah)
      const alertType = next.events?.last_alert;
      const alertTs = next.events?.alert_timestamp || 0;
      if (
        (alertType === 'GUEST' || alertType === 'PARCEL') &&
        alertTs > 0 &&
        alertTs !== (prev.events?.alert_timestamp || 0) &&
        alertTs !== lastNotifiedAlertTsRef.current
      ) {
        lastNotifiedAlertTsRef.current = alertTs;
        if (alertType === 'GUEST') {
          appendLog('Tamu menekan bel di depan pintu', 'guest');
          triggerAlertNotification({
            kind: 'guest',
            title: 'Ada Tamu di Pintu',
            body: 'Tombol bel tamu ditekan. Kirim balasan lewat layar teras.',
            tag: `smarthome-guest-${alertTs}`,
          });
        } else {
          appendLog('Kurir Paket menekan bel', 'parcel');
          triggerAlertNotification({
            kind: 'parcel',
            title: 'Kurir Paket Datang',
            body: 'Tombol bel kurir ditekan. Kirim instruksi ke layar teras.',
            tag: `smarthome-parcel-${alertTs}`,
          });
        }
      }

      // 2. Notifikasi Hujan (transisi false -> true)
      if (next.sensors?.is_raining !== prev.sensors?.is_raining) {
        if (next.sensors?.is_raining) {
          appendLog('Hujan terdeteksi, kanopi menutup', 'rain');
          triggerAlertNotification({
            kind: 'rain',
            title: 'Hujan Terdeteksi',
            body: 'Sensor hujan mendeteksi hujan di area jemuran.',
            tag: 'smarthome-rain',
          });
        } else {
          appendLog('Cuaca kembali cerah', 'info');
        }
      }

      // 3. Notifikasi Suhu Panas (>= 35°C, reset hysteresis <= 33°C)
      const temp = Number(next.sensors?.temperature);
      if (Number.isFinite(temp)) {
        if (!overheatActiveRef.current && temp >= OVERHEAT_THRESHOLD_C) {
          overheatActiveRef.current = true;
          appendLog(`Suhu ruangan terlalu panas (${temp.toFixed(1)}°C)`, 'error');
          triggerAlertNotification({
            kind: 'overheat',
            title: 'Suhu Ruangan Panas!',
            body: `Suhu mencapai ${temp.toFixed(1)}°C (batas ${OVERHEAT_THRESHOLD_C}°C).`,
            tag: 'smarthome-overheat',
          });
        } else if (overheatActiveRef.current && temp <= OVERHEAT_RESET_C) {
          overheatActiveRef.current = false;
        }
      }

      if (next.status?.canopy !== prev.status?.canopy) {
        appendLog(
          next.status?.canopy === 'CLOSED'
            ? 'Kanopi jemuran tertutup'
            : 'Kanopi jemuran terbuka',
          'canopy'
        );
      }

      if (next.status?.lamp !== prev.status?.lamp) {
        appendLog(
          next.status?.lamp === 'ON'
            ? 'Lampu ruang utama menyala'
            : 'Lampu ruang utama mati',
          'lamp'
        );
      }

      if (next.sensors?.motion_detected && !prev.sensors?.motion_detected) {
        appendLog('Gerakan terdeteksi di ruang utama', 'motion');
      }

      prevRef.current = next;
    },
    [appendLog, triggerAlertNotification]
  );

  // Subscribe ke Firebase Realtime Database (/smarthome)
  useEffect(() => {
    if (!isFirebaseConfigured || !database) return;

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
          setData(merged);
          recordStateChanges(merged, prevLiveRef);
        }
      },
      (error) => {
        appendLog(`Gagal menyambungkan data: ${error.message}`, 'error');
      }
    );

    return () => unsubscribe();
  }, [appendLog, recordStateChanges]);

  // Subscribe ke histori harian (/smarthome/history/YYYY-MM-DD)
  useEffect(() => {
    if (!isFirebaseConfigured || !database) return;

    const todayKey = getTodayDateKey();
    const historyRef = ref(database, `smarthome/history/${todayKey}`);
    const unsubscribe = onValue(
      historyRef,
      (snapshot) => {
        setHistory(normalizeHistoryNode(snapshot.val(), todayKey));
      },
      (error) => {
        appendLog(`Gagal memuat histori harian: ${error.message}`, 'error');
      }
    );

    return () => unsubscribe();
  }, [appendLog]);

  // Helper kirim perintah ke /smarthome/commands
  const sendLampCommand = useCallback(
    async (mode) => {
      if (!isFirebaseConfigured || !database) return;
      const commandId = Date.now();
      setData((prev) => ({
        ...prev,
        commands: {
          ...prev.commands,
          lamp: mode,
          command_id: commandId,
        },
      }));
      await update(ref(database, 'smarthome/commands'), {
        lamp: mode,
        command_id: commandId,
      });
      const label =
        mode === 'ON' ? 'Nyala' : mode === 'OFF' ? 'Mati' : 'Otomatis';
      appendLog(`Mode lampu diubah ke ${label}`, 'lamp');
    },
    [appendLog]
  );

  const sendCanopyCommand = useCallback(
    async (mode) => {
      if (!isFirebaseConfigured || !database) return;
      const commandId = Date.now();
      setData((prev) => ({
        ...prev,
        commands: {
          ...prev.commands,
          canopy: mode,
          command_id: commandId,
        },
      }));
      await update(ref(database, 'smarthome/commands'), {
        canopy: mode,
        command_id: commandId,
      });
      const label =
        mode === 'COVER' ? 'Tutup' : mode === 'UNCOVER' ? 'Buka' : 'Otomatis';
      appendLog(`Mode kanopi diubah ke ${label}`, 'canopy');
    },
    [appendLog]
  );

  const sendLcdMessage = useCallback(
    async (rawMessage) => {
      const cleanMessage = sanitizeAscii(rawMessage);
      const commandId = Date.now();
      const { line1, line2 } = formatLcdFallbackLines(cleanMessage);

      // Update optimis agar pratinjau langsung selaras dengan layar fisik
      setData((prev) => ({
        ...prev,
        commands: {
          ...prev.commands,
          lcd_message: cleanMessage,
          command_id: commandId,
        },
        status: {
          ...prev.status,
          lcd_line1: line1,
          lcd_line2: line2,
        },
      }));

      if (isFirebaseConfigured && database) {
        await update(ref(database, 'smarthome/commands'), {
          lcd_message: cleanMessage,
          command_id: commandId,
        });
      }

      if (cleanMessage === '') {
        appendLog('Layar teras dikembalikan ke tampilan awal', 'lcd');
      } else {
        appendLog(`Pesan "${cleanMessage}" dikirim ke layar teras`, 'lcd');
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
    }
  }, [data.events.alert_timestamp]);

  const isOnline = now - (data.meta?.last_seen || 0) <= 10000;
  const activeAlert =
    data.events?.last_alert &&
    data.events.last_alert !== 'NONE' &&
    data.events.alert_timestamp !== alertDismissedAt
      ? data.events.last_alert
      : null;

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  return {
    data,
    history,
    isOnline,
    isFirebaseConfigured,
    activeAlert,
    logs,
    notifications,
    unreadNotificationCount,
    markNotificationsRead,
    clearNotifications,
    notificationPermission,
    requestNotificationPermission,
    sendLampCommand,
    sendCanopyCommand,
    sendLcdMessage,
    dismissAlert,
  };
}
