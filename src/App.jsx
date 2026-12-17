import { useState, useEffect, useCallback } from 'react';
import {
  Thermometer,
  Droplets,
  Sun,
  CloudRain,
  Home,
  SlidersHorizontal,
  User,
  UserCheck,
  Package,
  Flame,
  X,
  Check,
  Lightbulb,
  Umbrella,
  Activity,
  Monitor,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  signOut,
} from 'firebase/auth';
import { auth } from './firebase';
import { useSmartHome } from './hooks/useSmartHome';
import { Header } from './components/Header';
import { LoginScreen } from './components/LoginScreen';
import { FrontAreaCard } from './components/FrontAreaCard';
import { LivingRoomCard } from './components/LivingRoomCard';
import { LaundryAreaCard } from './components/LaundryAreaCard';
import { DailyMonitoring } from './components/DailyMonitoring';
import { ProfileView } from './components/ProfileView';

const NAV_TABS = [
  { id: 'beranda', label: 'Beranda', Icon: Home },
  { id: 'kontrol', label: 'Kontrol', Icon: SlidersHorizontal },
  { id: 'profil', label: 'Profil', Icon: User },
];

const BANNER_STYLES = {
  guest: {
    wrap: 'bg-[#34B37E]/15 border-[#34B37E]/30',
    iconBg: 'bg-[#34B37E] text-white',
    Icon: UserCheck,
  },
  parcel: {
    wrap: 'bg-[#F7B24B]/20 border-[#F7B24B]/35',
    iconBg: 'bg-[#F7B24B] text-white',
    Icon: Package,
  },
  rain: {
    wrap: 'bg-[#4FB3F6]/15 border-[#4FB3F6]/30',
    iconBg: 'bg-[#4FB3F6] text-white',
    Icon: CloudRain,
  },
  overheat: {
    wrap: 'bg-rose-50 border-rose-200',
    iconBg: 'bg-rose-500 text-white',
    Icon: Flame,
  },
};

const DEFAULT_APP_PASSWORD = (import.meta.env.VITE_APP_PASSWORD || '123456').trim();
const LOCAL_SESSION_KEY = 'smarthome_local_user';
const LOCAL_PASS_KEY = 'smarthome_local_pass';
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30000;

function getStoredLocalPassword() {
  try {
    return localStorage.getItem(LOCAL_PASS_KEY) || DEFAULT_APP_PASSWORD;
  } catch {
    return DEFAULT_APP_PASSWORD;
  }
}

function getStoredLocalUser() {
  try {
    const raw =
      localStorage.getItem(LOCAL_SESSION_KEY) ||
      sessionStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizeUsername(username) {
  return String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
}

function usernameToSyntheticEmail(username) {
  const clean = normalizeUsername(username);
  return clean ? `${clean}@smarthome.local` : '';
}

function mapAuthError(err) {
  const code = err?.code || '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Nama pengguna atau kata sandi salah.';
  }
  if (code === 'auth/invalid-email') {
    return 'Format nama pengguna tidak valid (gunakan huruf atau angka).';
  }
  if (code === 'auth/weak-password') {
    return 'Kata sandi terlalu lemah (minimal 6 karakter).';
  }
  if (code === 'auth/requires-recent-login') {
    return 'Sesi sudah lama. Silakan keluar lalu masuk kembali sebelum mengubah kata sandi.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan. Coba lagi beberapa saat.';
  }
  return 'Gagal memproses permintaan. Silakan coba lagi.';
}

function Dashboard({
  user,
  onUpdateDisplayName,
  onUpdatePassword,
  onLogout,
}) {
  const {
    data,
    history,
    isOnline,
    activeAlert,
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
  } = useSmartHome();

  const [notifOpen, setNotifOpen] = useState(false);

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'kontrol') return 'kontrol';
    }
    return 'beranda';
  });

  const focusLcdInput = useCallback(() => {
    setTimeout(() => {
      const el = document.getElementById('lcd-input');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    }, 120);
  }, []);

  const openLcdReply = useCallback(() => {
    setNotifOpen(false);
    setActiveTab('kontrol');
    focusLcdInput();
  }, [focusLcdInput]);

  const handleOpenNotifications = useCallback(() => {
    setNotifOpen(true);
    markNotificationsRead();
  }, [markNotificationsRead]);

  // Tangani deep-link ?tab=kontrol&reply=1 saat dibuka dari notifikasi bar HP
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('reply') === '1') {
      focusLcdInput();
      window.history.replaceState({}, '', '/');
    }
  }, [focusLcdInput]);

  // Tangani klik notifikasi dari Service Worker maupun desktop Notification
  useEffect(() => {
    const handleNav = (detail) => {
      if (!detail) return;
      if (detail.focusLcd) {
        openLcdReply();
      } else if (detail.tab) {
        setActiveTab(detail.tab);
      }
    };

    const onWindowNav = (e) => handleNav(e.detail);
    const onSwMessage = (e) => {
      if (e.data?.type === 'OPEN_TAB') {
        handleNav(e.data);
      }
    };

    window.addEventListener('smarthome:navigate', onWindowNav);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }

    return () => {
      window.removeEventListener('smarthome:navigate', onWindowNav);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [openLcdReply]);
  const isRaining = data.sensors.is_raining;
  const isLampOn = data.status.lamp === 'ON';
  const isCanopyClosed = data.status.canopy === 'CLOSED';
  const motionDetected = data.sensors.motion_detected;

  const lcdLine1 = data.status.lcd_line1 || '';
  const lcdLine2 = data.status.lcd_line2 || '';
  const isLcdStandby =
    (!lcdLine1 && !lcdLine2 && !data.commands.lcd_message) ||
    (lcdLine1.trim() === 'SELAMAT DATANG' &&
      lcdLine2.trim() === 'Silakan tekan tombol bel');
  const lcdOverviewText = isLcdStandby
    ? 'Selamat Datang'
    : lcdLine1 === 'PESAN PEMILIK' && lcdLine2
      ? lcdLine2
      : lcdLine1 || data.commands.lcd_message || 'Selamat Datang';

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#EFF7FD] pb-24">
      {/* ==================== TAB 1: BERANDA ==================== */}
      {activeTab === 'beranda' && (
        <div key="tab-beranda" className="animate-tab-in">
          <Header
            displayName={user?.displayName}
            isOnline={isOnline}
            unreadCount={unreadNotificationCount}
            notificationPermission={notificationPermission}
            onOpenNotifications={handleOpenNotifications}
            onOpenProfile={() => setActiveTab('profil')}
          />

          <main className="space-y-4 px-4 pt-3">
            {/* 4 Kartu Ringkasan Live Berwarna Pastel (Zero Plain White Cards) */}
            <section
              aria-label="Ringkasan Rumah"
              className="grid grid-cols-2 gap-3"
            >
              {/* 1. Suhu & Kelembapan -> Sky Blue */}
              <div className="animate-card-in card-sky rounded-3xl p-4 text-white">
                <div className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/10" />
                <div className="relative mb-3 flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
                    <Thermometer className="h-4 w-4" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                    <Droplets className="h-3 w-3" />
                    {Math.round(data.sensors.humidity)}%
                  </span>
                </div>
                <p className="relative text-xl font-extrabold tracking-tight text-white">
                  {Number(data.sensors.temperature).toFixed(1)}&deg;C
                </p>
                <p className="relative mt-0.5 text-[11px] font-medium text-white/85">
                  Suhu Ruang Utama
                </p>
              </div>

              {/* 2. Lampu & Sensor Gerak -> Warm Amber */}
              <div className="animate-card-in card-amber rounded-3xl p-4 text-white">
                <div className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/10" />
                <div className="relative mb-3 flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
                    <Lightbulb className="h-4 w-4" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      isLampOn
                        ? 'bg-white text-[#D98218]'
                        : 'bg-white/20 text-white backdrop-blur-sm'
                    }`}
                  >
                    {isLampOn ? 'Nyala' : 'Mati'}
                  </span>
                </div>
                <p className="relative text-sm font-extrabold text-white">
                  Lampu Utama
                </p>
                <p className="relative mt-0.5 flex items-center gap-1 text-[11px] font-medium text-white/90">
                  <Activity className="h-3 w-3 shrink-0" />
                  {motionDetected ? 'Ada Gerakan' : 'Ruangan Kosong'}
                </p>
              </div>

              {/* 3. Kanopi Jemuran & Cuaca -> Mint Teal */}
              <div className="animate-card-in card-mint rounded-3xl p-4 text-white">
                <div className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/10" />
                <div className="relative mb-3 flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
                    <Umbrella className="h-4 w-4" />
                  </div>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                    {isCanopyClosed ? 'Tertutup' : 'Terbuka'}
                  </span>
                </div>
                <p className="relative text-sm font-extrabold text-white">
                  Kanopi Jemuran
                </p>
                <p className="relative mt-0.5 flex items-center gap-1 text-[11px] font-medium text-white/90">
                  {isRaining ? (
                    <CloudRain className="h-3 w-3 shrink-0" />
                  ) : (
                    <Sun className="h-3 w-3 shrink-0" />
                  )}
                  {isRaining ? 'Cuaca Hujan' : 'Cuaca Cerah'}
                </p>
              </div>

              {/* 4. Layar Teras / Pintu Depan -> Periwinkle Indigo */}
              <div className="animate-card-in card-indigo rounded-3xl p-4 text-white">
                <div className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/10" />
                <div className="relative mb-3 flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
                    <Monitor className="h-4 w-4" />
                  </div>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                    {isLcdStandby ? 'Siaga' : 'Aktif'}
                  </span>
                </div>
                <p className="relative text-sm font-extrabold text-white">
                  Layar Teras
                </p>
                <p className="relative mt-0.5 truncate text-[11px] font-medium text-white/90">
                  {lcdOverviewText}
                </p>
              </div>
            </section>

            {/* Monitoring Hari Ini (digabung di Beranda) */}
            <DailyMonitoring history={history} isRaining={isRaining} />
          </main>
        </div>
      )}

      {/* ==================== TAB 2: KONTROL ==================== */}
      {activeTab === 'kontrol' && (
        <main key="tab-kontrol" className="animate-tab-in space-y-4 px-4 pt-5">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#1E2433]">
              Kontrol Perangkat
            </h1>
            <p className="text-xs font-medium text-[#6E7A8A]">
              Atur kanopi, lampu utama &amp; pesan layar teras
            </p>
          </div>

          <div className="space-y-4">
            <FrontAreaCard
              variant="lcd"
              activeAlert={activeAlert}
              lcdMessage={data.commands.lcd_message}
              lcdLine1={data.status.lcd_line1}
              lcdLine2={data.status.lcd_line2}
              onSendLcd={sendLcdMessage}
              onDismissAlert={dismissAlert}
            />

            <LivingRoomCard
              variant="control"
              temperature={data.sensors.temperature}
              humidity={data.sensors.humidity}
              motionDetected={motionDetected}
              lampStatus={data.status.lamp}
              lampCommandMode={data.commands.lamp}
              onLampCommand={sendLampCommand}
            />

            <LaundryAreaCard
              variant="hero"
              isRaining={isRaining}
              waterLevel={data.sensors.water_level}
              canopyStatus={data.status.canopy}
              canopyCommandMode={data.commands.canopy}
              onCanopyCommand={sendCanopyCommand}
            />
          </div>
        </main>
      )}

      {/* ==================== TAB 3: PROFIL ==================== */}
      {activeTab === 'profil' && (
        <main key="tab-profil" className="animate-tab-in space-y-4 px-4 pt-5">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#1E2433]">
              Profil Akun
            </h1>
            <p className="text-xs font-medium text-[#6E7A8A]">
              Kelola informasi akun dan keamanan akses
            </p>
          </div>

          <ProfileView
            user={user}
            onUpdateDisplayName={onUpdateDisplayName}
            onUpdatePassword={onUpdatePassword}
            onLogout={onLogout}
          />
        </main>
      )}

      {/* ==================== HISTORI NOTIFIKASI SHEET ==================== */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/35 backdrop-blur-[2px]"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="animate-tab-in w-full max-w-md rounded-t-3xl bg-[#EFF7FD] p-5 pb-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1E2433]">
                  Histori Notifikasi
                </h2>
                <p className="text-[11px] font-medium text-[#6E7A8A]">
                  {notifications.length} notifikasi tersimpan
                </p>
              </div>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={clearNotifications}
                    className="cursor-pointer rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#6E7A8A] shadow-2xs transition hover:text-rose-500 active:scale-95"
                  >
                    Hapus
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  aria-label="Tutup histori notifikasi"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#6E7A8A] shadow-2xs transition hover:text-[#1E2433] active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {notificationPermission === 'default' && (
              <div className="card-sky mb-4 flex items-center justify-between gap-3 rounded-2xl p-3.5 text-white">
                <p className="text-xs font-semibold">
                  Aktifkan notifikasi agar muncul di bar HP.
                </p>
                <button
                  type="button"
                  onClick={requestNotificationPermission}
                  className="shrink-0 cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#2E94E0] shadow-soft transition active:scale-95"
                >
                  Aktifkan
                </button>
              </div>
            )}

            {notifications.length === 0 ? (
              <p className="rounded-2xl bg-white py-8 text-center text-xs font-medium text-[#9BA6B5]">
                Belum ada notifikasi masuk.
              </p>
            ) : (
              <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-0.5">
                {notifications.map((item) => {
                  const style = BANNER_STYLES[item.kind] || BANNER_STYLES.rain;
                  const ItemIcon = style.Icon;
                  const isDoorbell =
                    item.kind === 'guest' || item.kind === 'parcel';
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={isDoorbell ? openLcdReply : undefined}
                        className={`flex w-full items-start gap-3 rounded-2xl bg-white p-3.5 text-left shadow-2xs transition ${
                          isDoorbell
                            ? 'cursor-pointer hover:bg-white/90 active:scale-[0.99]'
                            : 'cursor-default'
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${style.iconBg}`}
                        >
                          <ItemIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-bold text-[#1E2433]">
                              {item.title}
                            </p>
                            <span className="font-mono-lcd shrink-0 text-[10px] font-medium text-[#9BA6B5]">
                              {item.time}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] font-medium text-[#6E7A8A]">
                            {item.body}
                          </p>
                          {isDoorbell && (
                            <p className="mt-1 text-[11px] font-bold text-[#2E94E0]">
                              Ketuk untuk membalas &rarr;
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ==================== FIXED BOTTOM NAVIGATION ==================== */}
      <nav
        aria-label="Navigasi Utama"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md rounded-t-3xl bg-white px-5 py-3 shadow-[0_-8px_24px_rgba(30,64,110,0.08)]"
      >
        <div className="flex items-center justify-around gap-2">
          {NAV_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-full transition-all duration-200 active:scale-95 ${
                  active
                    ? 'shadow-soft bg-[#4DB4F7] px-5 py-2.5 text-white'
                    : 'px-4 py-2.5 text-[#8CA0B8] hover:text-[#6E7A8A]'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {active && (
                  <span className="text-xs font-bold tracking-tight">
                    {label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [localUser, setLocalUser] = useState(() => getStoredLocalUser());
  const [authReady, setAuthReady] = useState(!auth);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (lockUntil <= Date.now()) return;
    setNow(Date.now());
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= lockUntil) {
        setLockUntil(0);
        setFailedAttempts(0);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockUntil]);

  const currentUser = firebaseUser
    ? {
        displayName:
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'Asyraf',
        username:
          normalizeUsername(
            firebaseUser.email?.split('@')[0] || firebaseUser.displayName || 'asyraf'
          ),
        isFirebase: true,
      }
    : localUser;

  const handleLogin = useCallback(
    async ({ username, password, rememberMe }) => {
      const current = Date.now();
      if (current < lockUntil) {
        return {
          ok: false,
          error: 'Terlalu banyak percobaan gagal. Coba lagi sebentar.',
        };
      }

      const syntheticEmail = usernameToSyntheticEmail(username);
      if (!syntheticEmail) {
        return {
          ok: false,
          error: 'Format nama pengguna tidak valid (gunakan huruf atau angka).',
        };
      }

      // 1. Coba login Firebase Auth dengan synthetic email tersembunyi
      if (auth) {
        try {
          await signInWithEmailAndPassword(auth, syntheticEmail, password);
          setFailedAttempts(0);
          setLockUntil(0);
          return { ok: true };
        } catch (err) {
          const code = err?.code || '';
          if (
            code !== 'auth/operation-not-allowed' &&
            code !== 'auth/configuration-not-found' &&
            code !== 'auth/user-not-found' &&
            code !== 'auth/invalid-credential'
          ) {
            const nextAttempts = failedAttempts + 1;
            setFailedAttempts(nextAttempts);
            if (nextAttempts >= MAX_ATTEMPTS) {
              setLockUntil(current + LOCK_DURATION_MS);
              setNow(current);
              return {
                ok: false,
                error: 'Terlalu banyak percobaan gagal. Terkunci selama 30 detik.',
              };
            }
            return { ok: false, error: mapAuthError(err) };
          }
        }
      }

      // 2. Fallback login akses lokal
      if (String(password || '').trim() === getStoredLocalPassword()) {
        const userObj = {
          displayName: username.trim(),
          username: normalizeUsername(username),
          isFirebase: false,
        };
        try {
          if (rememberMe) {
            localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(userObj));
            sessionStorage.removeItem(LOCAL_SESSION_KEY);
          } else {
            sessionStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(userObj));
            localStorage.removeItem(LOCAL_SESSION_KEY);
          }
        } catch {
          // Abaikan jika storage diblokir
        }
        setLocalUser(userObj);
        setFailedAttempts(0);
        setLockUntil(0);
        return { ok: true };
      }

      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= MAX_ATTEMPTS) {
        setLockUntil(current + LOCK_DURATION_MS);
        setNow(current);
        return {
          ok: false,
          error: 'Terlalu banyak percobaan gagal. Terkunci selama 30 detik.',
        };
      }
      return {
        ok: false,
        error: `Nama pengguna atau kata sandi salah. Sisa percobaan: ${MAX_ATTEMPTS - nextAttempts}`,
      };
    },
    [failedAttempts, lockUntil]
  );

  const handleUpdateDisplayName = useCallback(
    async (newName) => {
      if (firebaseUser && auth?.currentUser) {
        try {
          await updateProfile(auth.currentUser, { displayName: newName });
          setFirebaseUser({ ...auth.currentUser, displayName: newName });
          return { ok: true };
        } catch (err) {
          return { ok: false, error: mapAuthError(err) };
        }
      }

      const updated = { ...(localUser || {}), displayName: newName };
      setLocalUser(updated);
      try {
        if (localStorage.getItem(LOCAL_SESSION_KEY)) {
          localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(updated));
        } else {
          sessionStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(updated));
        }
      } catch {
        // Abaikan error storage
      }
      return { ok: true };
    },
    [firebaseUser, localUser]
  );

  const handleUpdatePassword = useCallback(
    async (currentPassword, newPassword) => {
      if (firebaseUser && auth?.currentUser) {
        try {
          if (auth.currentUser.email) {
            const cred = EmailAuthProvider.credential(
              auth.currentUser.email,
              currentPassword
            );
            await reauthenticateWithCredential(auth.currentUser, cred);
          }
          await updatePassword(auth.currentUser, newPassword);
          return { ok: true };
        } catch (err) {
          return { ok: false, error: mapAuthError(err) };
        }
      }

      if (currentPassword.trim() !== getStoredLocalPassword()) {
        return { ok: false, error: 'Kata sandi saat ini tidak sesuai.' };
      }
      try {
        localStorage.setItem(LOCAL_PASS_KEY, newPassword.trim());
      } catch {
        return { ok: false, error: 'Gagal menyimpan kata sandi baru.' };
      }
      return { ok: true };
    },
    [firebaseUser]
  );

  const handleLogout = useCallback(async () => {
    try {
      if (auth && firebaseUser) {
        await signOut(auth);
      }
    } catch {
      // Abaikan error signOut
    }
    try {
      localStorage.removeItem(LOCAL_SESSION_KEY);
      sessionStorage.removeItem(LOCAL_SESSION_KEY);
    } catch {
      // Abaikan error storage
    }
    setLocalUser(null);
    setFirebaseUser(null);
  }, [firebaseUser]);

  const lockRemainingSec = Math.max(0, Math.ceil((lockUntil - now) / 1000));

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2F7FC]">
        <div className="shadow-soft flex h-12 w-12 items-center justify-center rounded-2xl bg-white p-2">
          <img
            src="/icon.png"
            alt="Memuat..."
            className="h-full w-full animate-pulse object-contain"
          />
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        lockRemainingSec={lockRemainingSec}
      />
    );
  }

  return (
    <Dashboard
      user={currentUser}
      onUpdateDisplayName={handleUpdateDisplayName}
      onUpdatePassword={handleUpdatePassword}
      onLogout={handleLogout}
    />
  );
}
