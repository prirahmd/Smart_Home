import { Home, Wifi, WifiOff, FlaskConical } from 'lucide-react';

export function Header({
  isOnline,
  demoMode,
  isFirebaseConfigured,
  onToggleDemoMode,
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:flex-nowrap sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Home className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Smart Home Control
            </h1>
            <p className="truncate text-xs text-slate-500">
              {demoMode
                ? 'Demo Mode • Data Simulasi'
                : 'Arduino UNO • Firebase Live'}
            </p>
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-2 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0">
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
            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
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
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition-colors ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                : 'bg-rose-50 text-rose-700 ring-rose-600/20'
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
