import { Sun, CloudRain, Umbrella, ShieldCheck } from 'lucide-react';

const CANOPY_MODES = [
  { value: 'COVER', label: 'TUTUP' },
  { value: 'UNCOVER', label: 'BUKA' },
  { value: 'AUTO', label: 'AUTO' },
];

export function LaundryAreaCard({
  isRaining,
  waterLevel,
  canopyStatus,
  canopyCommandMode,
  onCanopyCommand,
}) {
  const isClosed = canopyStatus === 'CLOSED';

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Umbrella className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Area Jemuran (Belakang)
            </h2>
            <p className="text-xs text-slate-500">
              Sensor Air &amp; Kanopi Servo SG90
            </p>
          </div>
        </div>
      </div>

      {/* Badge Status Cuaca */}
      <div
        className={`mb-4 flex items-center justify-between rounded-xl border p-3.5 transition-colors ${
          isRaining
            ? 'border-sky-200 bg-sky-50 text-sky-900'
            : 'border-amber-200/70 bg-amber-50/70 text-amber-900'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              isRaining
                ? 'bg-sky-500 text-white shadow-sm'
                : 'bg-amber-400 text-white shadow-sm'
            }`}
          >
            {isRaining ? (
              <CloudRain className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold">
              {isRaining ? 'Hujan – Kanopi Menutup' : 'Cerah – Jemuran Aman'}
            </p>
            <p className="text-xs opacity-75">
              Sensor Air: {waterLevel} / 1023
            </p>
          </div>
        </div>
      </div>

      {/* Kontrol Kanopi Servo */}
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isClosed
                  ? 'bg-sky-600 text-white'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Posisi Kanopi
              </p>
              <p className="text-[11px] text-slate-500">
                Mode:{' '}
                <span className="font-semibold">
                  {canopyCommandMode === 'COVER'
                    ? 'TUTUP'
                    : canopyCommandMode === 'UNCOVER'
                      ? 'BUKA'
                      : 'AUTO'}
                </span>
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              isClosed
                ? 'bg-sky-100 text-sky-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {isClosed ? 'TERTUTUP' : 'TERBUKA'}
          </span>
        </div>

        {/* Segmented Control */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/70 p-1">
          {CANOPY_MODES.map((mode) => {
            const active = canopyCommandMode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => onCanopyCommand(mode.value)}
                className={`rounded-lg py-2 text-xs font-semibold transition active:scale-[0.98] ${
                  active
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
