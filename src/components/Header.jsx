import { Home, Wifi, WifiOff, FlaskConical } from 'lucide-react';

export function Header({ isOnline, isMockMode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Home className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Smart Home Control
            </h1>
            <p className="truncate text-xs text-slate-500">
              Arduino UNO &bull; Firebase Realtime
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isMockMode && (
            <span
              title="File .env belum dikonfigurasi, menggunakan data simulasi"
              className="hidden items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-medium text-violet-700 sm:inline-flex"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Simulasi
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition-colors ${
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
                <Wifi className="h-3.5 w-3.5 hidden sm:block" />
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
