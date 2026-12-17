import { Sun, CloudRain, Umbrella, Droplets } from 'lucide-react';

const CANOPY_MODES = [
  { value: 'UNCOVER', label: 'Buka' },
  { value: 'COVER', label: 'Tutup' },
  { value: 'AUTO', label: 'Otomatis' },
];

export function LaundryAreaCard({
  isRaining,
  waterLevel,
  canopyStatus,
  canopyCommandMode,
  onCanopyCommand,
}) {
  const isClosed = canopyStatus === 'CLOSED';
  const waterPercent = Math.min(
    100,
    Math.max(0, Math.round((Number(waterLevel || 0) / 1023) * 100))
  );

  return (
    <section className="animate-card-in card-mint rounded-3xl p-5 text-white">
      <div className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-white/10" />

      <div className="relative mb-4 flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
            <Umbrella className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white/85">
              Kanopi Jemuran
            </p>
            <h2 className="text-xl font-extrabold tracking-tight text-white">
              {isClosed ? 'Tertutup' : 'Terbuka'}
            </h2>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
          <Droplets className="h-3.5 w-3.5" />
          {isRaining ? 'Basah' : 'Kering'} ({waterPercent}%)
        </span>
      </div>

      <div className="relative mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-white">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 backdrop-blur-sm">
          {isRaining ? (
            <CloudRain className="h-3.5 w-3.5" />
          ) : (
            <Sun className="h-3.5 w-3.5" />
          )}
          {isRaining ? 'Hujan Terdeteksi' : 'Cuaca Cerah'}
        </span>
        <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur-sm">
          Mode: {canopyCommandMode === 'AUTO' ? 'Otomatis' : 'Manual'}
        </span>
      </div>

      <div className="relative grid grid-cols-3 gap-1.5 rounded-2xl bg-white/15 p-1.5 backdrop-blur-sm">
        {CANOPY_MODES.map((mode) => {
          const active = canopyCommandMode === mode.value;
          return (
            <button
              key={mode.value}
              type="button"
              onClick={() => onCanopyCommand(mode.value)}
              className={`cursor-pointer rounded-xl py-2.5 text-xs font-bold transition active:scale-95 ${
                active
                  ? 'shadow-soft bg-white text-[#2A9D90]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {mode.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
