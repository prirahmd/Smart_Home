import { Wifi, WifiOff, FlaskConical } from 'lucide-react';

export function Header({
  isOnline,
  demoMode,
  isFirebaseConfigured,
  onToggleDemoMode,
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3.5 sm:flex-nowrap sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shadow-soft flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-indigo-600 to-blue-600 p-1.5">
            <img
              src="/logo.png"
              alt="Smart Home Control Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Smart Home Control
            </h1>
            <p className="truncate text-xs font-medium text-slate-500">
              {demoMode
                ? 'Demo Mode • Data Simulasi'
                : 'Arduino UNO • Firebase Realtime'}
            </p>
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-2.5 border-t border-slate-100 pt-2.5 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0">
          {/* Sakelar Demo Mode */}
          <button
            type="button"
            role="switch"
            aria-checked={demoMode}
            disabled={!isFirebaseConfigured}
            onClick={onToggleDemoMode}
            title={
              isFirebaseConfigured
                ? 'Aktifkan atau matikan Demo Mode (simulasi lokal tanpa mengubah Firebase)'
                : 'Demo Mode aktif otomatis karena .env Firebase belum diisi'
            }
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              demoMode
                ? 'border-violet-200 bg-violet-50 text-violet-700'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            } ${!isFirebaseConfigured ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
          >
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span>Demo Mode</span>
            <span
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                demoMode ? 'bg-violet-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                  demoMode ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>

          {/* Badge Status Koneksi */}
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              isOnline
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {isOnline ? (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <Wifi className="hidden h-3.5 w-3.5 sm:block" />
                Online
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5" />
                Perangkat Offline
              </>
            )}
          </span>
        </div>
      </div>
    </header>
  );
}
