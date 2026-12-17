import { useState, useEffect } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  LogOut,
} from 'lucide-react';

export function ProfileView({
  user,
  onUpdateDisplayName,
  onUpdatePassword,
  onLogout,
}) {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName || '');
  }, [user?.displayName]);

  const handleSaveName = async (e) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setNameFeedback({
        type: 'error',
        text: 'Nama minimal terdiri dari 2 karakter.',
      });
      return;
    }

    setSavingName(true);
    setNameFeedback(null);
    try {
      const res = await onUpdateDisplayName(trimmed);
      if (res.ok) {
        setNameFeedback({
          type: 'success',
          text: 'Nama tampilan berhasil diperbarui.',
        });
      } else {
        setNameFeedback({
          type: 'error',
          text: res.error || 'Gagal memperbarui nama.',
        });
      }
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword.trim()) {
      setPasswordFeedback({
        type: 'error',
        text: 'Masukkan kata sandi saat ini terlebih dahulu.',
      });
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordFeedback({
        type: 'error',
        text: 'Kata sandi baru minimal 6 karakter.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'Konfirmasi kata sandi tidak cocok.',
      });
      return;
    }

    setSavingPassword(true);
    setPasswordFeedback(null);
    try {
      const res = await onUpdatePassword(currentPassword, newPassword);
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPasswordFeedback({
          type: 'success',
          text: 'Kata sandi berhasil diperbarui.',
        });
      } else {
        setPasswordFeedback({
          type: 'error',
          text: res.error || 'Gagal memperbarui kata sandi.',
        });
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Ubah Nama Pengguna -> Sky Blue */}
      <section className="animate-card-in card-sky rounded-3xl p-5 text-white">
        <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/10" />

        <div className="relative mb-3.5 flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
            <User className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Ubah Nama Pengguna
            </h3>
            <p className="text-[11px] font-medium text-white/85">
              Nama yang tampil di halaman beranda
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="relative space-y-3">
          <input
            type="text"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (nameFeedback) setNameFeedback(null);
            }}
            placeholder="Masukkan nama tampilan..."
            maxLength={40}
            className="w-full rounded-2xl bg-white/95 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-white/80"
          />

          {nameFeedback && (
            <div
              className={`animate-banner-in flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-bold ${
                nameFeedback.type === 'success'
                  ? 'bg-white/25 text-white backdrop-blur-sm'
                  : 'bg-rose-500/90 text-white'
              }`}
            >
              {nameFeedback.type === 'success' ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{nameFeedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingName || !displayName.trim()}
            className="shadow-soft w-full cursor-pointer rounded-full bg-white py-2.5 text-xs font-bold text-[#2E94E0] transition hover:bg-white/95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingName ? 'Menyimpan...' : 'Simpan Nama'}
          </button>
        </form>
      </section>

      {/* Ubah Kata Sandi -> Periwinkle Indigo */}
      <section className="animate-card-in card-indigo rounded-3xl p-5 text-white">
        <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/10" />

        <div className="relative mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Ubah Kata Sandi</h3>
              <p className="text-[11px] font-medium text-white/85">
                Minimal 6 karakter untuk keamanan akun
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            aria-label={
              showPasswords ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
            }
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30"
          >
            {showPasswords ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        <form onSubmit={handleSavePassword} className="relative space-y-2.5">
          <input
            type={showPasswords ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (passwordFeedback) setPasswordFeedback(null);
            }}
            placeholder="Kata sandi saat ini"
            autoComplete="current-password"
            className="w-full rounded-2xl bg-white/95 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-white/80"
          />
          <input
            type={showPasswords ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (passwordFeedback) setPasswordFeedback(null);
            }}
            placeholder="Kata sandi baru"
            autoComplete="new-password"
            className="w-full rounded-2xl bg-white/95 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-white/80"
          />
          <input
            type={showPasswords ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (passwordFeedback) setPasswordFeedback(null);
            }}
            placeholder="Konfirmasi kata sandi baru"
            autoComplete="new-password"
            className="w-full rounded-2xl bg-white/95 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition outline-none placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-white/80"
          />

          {passwordFeedback && (
            <div
              className={`animate-banner-in flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-bold ${
                passwordFeedback.type === 'success'
                  ? 'bg-white/25 text-white backdrop-blur-sm'
                  : 'bg-rose-500/90 text-white'
              }`}
            >
              {passwordFeedback.type === 'success' ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{passwordFeedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={
              savingPassword ||
              !currentPassword.trim() ||
              !newPassword.trim() ||
              !confirmPassword.trim()
            }
            className="shadow-soft w-full cursor-pointer rounded-full bg-white py-2.5 text-xs font-bold text-[#5D5CA3] transition hover:bg-white/95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingPassword ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
          </button>
        </form>
      </section>

      {/* Keluar Akun -> Warm Coral-Orange */}
      <section className="animate-card-in card-coral rounded-3xl p-5 text-white">
        <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/10" />

        {!confirmLogout ? (
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="shadow-soft relative flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white py-3 text-xs font-bold text-[#D96B27] transition hover:bg-white/95 active:scale-95"
          >
            <LogOut className="h-4 w-4" />
            Keluar Akun
          </button>
        ) : (
          <div className="animate-banner-in relative space-y-3 text-center">
            <p className="text-xs font-bold text-white">
              Yakin ingin keluar dari akun?
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                disabled={loggingOut}
                className="cursor-pointer rounded-full bg-white/20 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/30 active:scale-95"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                disabled={loggingOut}
                className="shadow-soft cursor-pointer rounded-full bg-white py-2.5 text-xs font-bold text-[#D96B27] transition hover:bg-white/95 active:scale-95 disabled:opacity-50"
              >
                {loggingOut ? 'Keluar...' : 'Ya, Keluar'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
