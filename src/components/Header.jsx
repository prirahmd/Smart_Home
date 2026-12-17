import { Bell } from 'lucide-react';

export function Header({
  displayName,
  isOnline,
  unreadCount = 0,
  notificationPermission,
  onOpenNotifications,
  onOpenProfile,
}) {
  const showDot = unreadCount > 0 || notificationPermission === 'default';

  return (
    <header className="flex items-center justify-between gap-3 px-4 pt-5 pb-2">
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label="Buka profil akun"
        className="flex min-w-0 cursor-pointer items-center gap-3 text-left transition active:scale-95"
      >
        <div className="shadow-soft flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#4FB3F6]/15 p-1.5">
          <img
            src="/icon.png"
            alt="Ikon Rumah Pintar"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-[#1E2433]">
            Halo, {displayName || 'Asyraf'}
          </h1>
          <p className="truncate text-xs font-medium text-[#6E7A8A]">
            Rumah Pintar
          </p>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-2">
        <span
          className={`shadow-soft inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold ${
            isOnline ? 'text-[#1E2433]' : 'text-[#6E7A8A]'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {isOnline && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34B37E] opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isOnline ? 'bg-[#34B37E]' : 'bg-[#F7B24B]'
              }`}
            />
          </span>
          {isOnline ? 'Terhubung' : 'Terputus'}
        </span>

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Buka histori notifikasi"
          title="Histori Notifikasi"
          className="shadow-soft relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#1E2433] transition hover:text-[#4FB3F6] active:scale-95"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF9F35] px-1 text-[9px] font-extrabold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : (
            showDot && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#EF9F35]" />
            )
          )}
        </button>
      </div>
    </header>
  );
}
