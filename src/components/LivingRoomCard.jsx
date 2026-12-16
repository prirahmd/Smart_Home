import {
  Thermometer,
  Droplets,
  Lightbulb,
  Activity,
  Sofa,
} from 'lucide-react';

const LAMP_MODES = [
  { value: 'ON', label: 'ON' },
  { value: 'OFF', label: 'OFF' },
  { value: 'AUTO', label: 'AUTO' },
];

export function LivingRoomCard({
  temperature,
  humidity,
  motionDetected,
  lampStatus,
  lampCommandMode,
  onLampCommand,
}) {
  const isLampOn = lampStatus === 'ON';
  const tempPercent = Math.min(100, Math.max(8, ((Number(temperature) - 15) / 30) * 100));
  const humPercent = Math.min(100, Math.max(8, Number(humidity)));

  return (
    <section className="shadow-card rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-amber-50 text-amber-600">
          <Sofa className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Area Dalam (Ruang Tengah)
          </h2>
          <p className="text-xs font-medium text-slate-500">
            DHT11, Sensor PIR, Suara &amp; Lampu LED
          </p>
        </div>
      </div>

      {/* Monitor Suhu & Kelembapan dengan Gradasi Halus + Progress Bar */}
      <div className="mb-4 grid grid-cols-2 gap-3.5">
        <div className="rounded-[18px] border border-rose-200/70 bg-gradient-to-br from-rose-50/90 to-orange-50/60 p-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-900">
            <Thermometer className="h-4 w-4 text-rose-500" />
            Suhu Ruangan
          </div>
          <div className="mb-3 flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {Number(temperature).toFixed(1)}
            </span>
            <span className="text-sm font-bold text-slate-500">&deg;C</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-300"
              style={{ width: `${tempPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-[18px] border border-sky-200/70 bg-gradient-to-br from-sky-50/90 to-cyan-50/60 p-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-sky-900">
            <Droplets className="h-4 w-4 text-sky-500" />
            Kelembapan
          </div>
          <div className="mb-3 flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {Math.round(humidity)}
            </span>
            <span className="text-sm font-bold text-slate-500">%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${humPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Indikator Sensor Gerak PIR */}
      <div className="mb-4 flex items-center justify-between rounded-[14px] border border-slate-200/80 bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Activity
            className={`h-4 w-4 ${
              motionDetected ? 'text-emerald-600' : 'text-slate-400'
            }`}
          />
          Sensor Gerak (PIR)
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
            motionDetected
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-slate-200/70 text-slate-600'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {motionDetected && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                motionDetected ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
          </span>
          {motionDetected ? 'Ada Gerakan' : 'Ruangan Kosong'}
        </span>
      </div>

      {/* Kontrol Lampu Ruangan (Efek Glow Hangat saat NYALA) */}
      <div
        className={`rounded-[18px] border p-4 transition-all duration-300 ${
          isLampOn
            ? 'border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100/55'
            : 'border-slate-200/80 bg-slate-50/80'
        }`}
      >
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                isLampOn
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-400/40'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Lampu Ruangan</p>
              <p
                className={`text-[11px] font-medium ${
                  isLampOn ? 'text-amber-800' : 'text-slate-500'
                }`}
              >
                Mode: <span className="font-bold">{lampCommandMode}</span>
                {lampCommandMode === 'AUTO' ? ' (PIR & Suara)' : ' (Manual)'}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
              isLampOn
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {isLampOn ? 'NYALA' : 'MATI'}
          </span>
        </div>

        {/* Segmented Control */}
        <div className="grid grid-cols-3 gap-1.5 rounded-[14px] bg-slate-200/70 p-1.5">
          {LAMP_MODES.map((mode) => {
            const active = lampCommandMode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => onLampCommand(mode.value)}
                className={`rounded-[10px] py-2.5 text-xs transition active:scale-[0.98] ${
                  active
                    ? `shadow-soft bg-white font-bold ${
                        isLampOn ? 'text-amber-700' : 'text-indigo-700'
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
