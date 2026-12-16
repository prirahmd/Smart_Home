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
  const waterPercent = Math.min(100, Math.max(4, (Number(waterLevel) / 1023) * 100));

  return (
    <section className="shadow-card rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-sky-50 text-sky-600">
          <Umbrella className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Area Jemuran (Belakang)
          </h2>
          <p className="text-xs font-medium text-slate-500">
            Sensor Air (A0) &amp; Kanopi Servo SG90
          </p>
        </div>
      </div>

      {/* Banner Status Cuaca + Progress Bar Level Air */}
      <div
        className={`mb-4 rounded-[18px] border p-4 transition-colors duration-300 ${
          isRaining
            ? 'border-sky-300/80 bg-gradient-to-r from-sky-50 to-sky-100/75 text-sky-950'
            : 'border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50/80 text-amber-950'
        }`}
      >
        <div className="mb-3 flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm ${
              isRaining ? 'bg-sky-600' : 'bg-amber-500'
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
            <p
              className={`text-xs font-medium ${
                isRaining ? 'text-sky-700' : 'text-amber-700'
              }`}
            >
              Sensor Air (A0): {waterLevel} / 1023 &bull;{' '}
              {isRaining ? 'Basah' : 'Kering'}
            </p>
          </div>
        </div>

        <div
          className={`h-1.5 w-full overflow-hidden rounded-full ${
            isRaining ? 'bg-sky-200/80' : 'bg-amber-200/70'
          }`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isRaining ? 'bg-sky-600' : 'bg-amber-500'
            }`}
            style={{ width: `${waterPercent}%` }}
          />
        </div>
      </div>

      {/* Kontrol Kanopi Servo */}
      <div className="rounded-[18px] border border-slate-200/80 bg-slate-50/80 p-4">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                isClosed
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Posisi Kanopi</p>
              <p className="text-[11px] font-medium text-slate-500">
                Mode:{' '}
                <span className="font-bold">
                  {canopyCommandMode === 'COVER'
                    ? 'TUTUP'
                    : canopyCommandMode === 'UNCOVER'
                      ? 'BUKA'
                      : 'AUTO'}
                </span>
                {canopyCommandMode === 'AUTO' ? ' (Sensor Air)' : ' (Manual)'}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
              isClosed
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {isClosed ? 'TERTUTUP' : 'TERBUKA'}
          </span>
        </div>

        {/* Segmented Control */}
        <div className="grid grid-cols-3 gap-1.5 rounded-[14px] bg-slate-200/70 p-1.5">
          {CANOPY_MODES.map((mode) => {
            const active = canopyCommandMode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => onCanopyCommand(mode.value)}
                className={`rounded-[10px] py-2.5 text-xs transition active:scale-[0.98] ${
                  active
                    ? `shadow-soft bg-white font-bold ${
                        isClosed ? 'text-sky-700' : 'text-indigo-700'
                      }`
                    : 'font-semibold text-slate-600 hover:text-slate-900'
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
