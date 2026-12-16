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

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Sofa className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Area Dalam (Ruang Tengah)
            </h2>
            <p className="text-xs text-slate-500">
              DHT11, Sensor PIR, Suara &amp; Lampu LED
            </p>
          </div>
        </div>
      </div>

      {/* Monitor Suhu & Kelembapan */}
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Thermometer className="h-4 w-4 text-rose-500" />
            Suhu
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {Number(temperature).toFixed(1)}
            </span>
            <span className="text-sm font-semibold text-slate-500">&deg;C</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Droplets className="h-4 w-4 text-sky-500" />
            Kelembapan
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {Math.round(humidity)}
            </span>
            <span className="text-sm font-semibold text-slate-500">%</span>
          </div>
        </div>
      </div>

      {/* Indikator Sensor Gerak PIR */}
      <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <Activity
            className={`h-4 w-4 ${
              motionDetected ? 'text-emerald-600' : 'text-slate-400'
            }`}
          />
          Sensor Gerak (PIR)
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            motionDetected
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-slate-200/70 text-slate-600'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              motionDetected ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {motionDetected ? 'Ada Gerakan' : 'Ruangan Kosong'}
        </span>
      </div>

      {/* Kontrol Lampu Ruangan */}
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                isLampOn
                  ? 'bg-amber-400 text-white shadow-md shadow-amber-400/40'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Lampu Ruangan
              </p>
              <p className="text-[11px] text-slate-500">
                Mode: <span className="font-semibold">{lampCommandMode}</span>
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              isLampOn
                ? 'bg-amber-100 text-amber-800'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {isLampOn ? 'NYALA' : 'MATI'}
          </span>
        </div>

        {/* Segmented Control */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/70 p-1">
          {LAMP_MODES.map((mode) => {
            const active = lampCommandMode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => onLampCommand(mode.value)}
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
