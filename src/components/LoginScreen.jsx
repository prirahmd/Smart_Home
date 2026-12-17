import { useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldAlert,
} from 'lucide-react';

export function LoginScreen({ onLogin, lockRemainingSec = 0 }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isLocked = lockRemainingSec > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLocked || submitting) return;

    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      setError('Nama pengguna minimal 3 karakter.');
      return;
    }
    if (!password.trim()) {
      setError('Masukkan kata sandi terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const result = await onLogin({
        username: cleanUsername,
        password,
        rememberMe,
      });
      if (!result.ok) {
        setError(result.error || 'Nama pengguna atau kata sandi salah.');
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F2F7FC] px-4 py-10">
      <div className="animate-card-in shadow-card w-full max-w-md rounded-3xl bg-white p-6 sm:p-8">
        {/* Branding Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="shadow-soft mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-[#4FB3F6]/15 p-2">
            <img
              src="/icon.png"
              alt="Ikon Rumah Pintar"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#1E2433]">
            Rumah Pintar
          </h1>
          <p className="mt-1 text-xs font-medium text-[#6E7A8A]">
            Masuk dengan nama pengguna dan kata sandi
          </p>
        </div>

        {/* Form Masuk */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-username"
              className="mb-1.5 block text-xs font-semibold text-[#1E2433]"
            >
              Nama Pengguna
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#9BA6B5]">
                <User className="h-4 w-4" />
              </div>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Masukkan nama pengguna..."
                autoFocus
                autoComplete="username"
                disabled={isLocked || submitting}
                className="w-full rounded-[14px] bg-[#F2F7FC] py-3 pr-4 pl-10 text-sm font-medium text-[#1E2433] transition outline-none placeholder:text-[#9BA6B5] focus:bg-white focus:ring-2 focus:ring-[#4FB3F6] disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold text-[#1E2433]"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#9BA6B5]">
                <Lock className="h-4 w-4" />
              </div>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Masukkan kata sandi..."
                autoComplete="current-password"
                disabled={isLocked || submitting}
                className="w-full rounded-[14px] bg-[#F2F7FC] py-3 pr-11 pl-10 text-sm font-medium text-[#1E2433] transition outline-none placeholder:text-[#9BA6B5] focus:bg-white focus:ring-2 focus:ring-[#4FB3F6] disabled:cursor-not-allowed disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isLocked || submitting}
                aria-label={
                  showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                }
                className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3.5 text-[#9BA6B5] transition hover:text-[#6E7A8A] disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={isLocked || submitting}
              className="h-4 w-4 rounded border-slate-300 accent-[#4FB3F6]"
            />
            <span className="text-xs font-medium text-[#6E7A8A]">
              Ingat saya di perangkat ini
            </span>
          </label>

          {(error || isLocked) && (
            <div
              role="alert"
              className="animate-banner-in flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-xs font-semibold text-rose-600"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>
                {isLocked
                  ? `Terkunci sementara (${lockRemainingSec} dtk). Coba lagi setelah hitung mundur selesai.`
                  : error}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLocked || submitting || !username.trim() || !password.trim()}
            className="shadow-soft flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#4FB3F6] py-3 text-sm font-bold text-white transition hover:bg-[#3aa4ec] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {submitting ? 'Memeriksa...' : 'Masuk'}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] leading-relaxed font-medium text-[#9BA6B5]">
          Akses khusus penghuni. Hubungi pemilik rumah untuk mendapatkan nama
          pengguna dan sandi.
        </p>
      </div>
    </div>
  );
}
