import {
  FlaskConical,
  UserCheck,
  Package,
  CloudRain,
  Activity,
  WifiOff,
  Thermometer,
  Droplets,
  Minus,
  Plus,
} from 'lucide-react';

export function SimulationBar({
  temperature,
  humidity,
  isRaining,
  motionDetected,
  isOnline,
  isFirebaseConfigured,
  simulation,
}) {
  return (
    <div className="shadow-soft rounded-3xl border border-violet-200/90 bg-gradient-to-r from-violet-50/90 to-indigo-50/70 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-violet-900">
          <FlaskConical className="h-4 w-4 text-violet-600" />
          Panel Simulasi Hardware (Demo Mode)
        </div>
        <span className="text-[11px] font-medium text-violet-700">
          {isFirebaseConfigured
            ? 'Perubahan tidak dikirim ke Firebase Live'
            : 'Aktif otomatis (.env belum dikonfigurasi)'}
        </span>
      </div>

      {/* Tombol Kejadian Cepat */}
      <div className="mb-3.5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => simulation.simulateAlert('GUEST')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 shadow-2xs transition hover:bg-emerald-50 active:scale-[0.98]"
        >
          <UserCheck className="h-3.5 w-3.5" />
          Bel Tamu
        </button>
        <button
          type="button"
          onClick={() => simulation.simulateAlert('PARCEL')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-amber-700 shadow-2xs transition hover:bg-amber-50 active:scale-[0.98]"
        >
          <Package className="h-3.5 w-3.5" />
          Bel Kurir
        </button>
        <button
          type="button"
          onClick={simulation.simulateToggleRain}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-semibold text-sky-700 shadow-2xs transition hover:bg-sky-50 active:scale-[0.98]"
        >
          <CloudRain className="h-3.5 w-3.5" />
          {isRaining ? 'Stop Hujan' : 'Simulasi Hujan'}
        </button>
        <button
          type="button"
          onClick={simulation.simulateToggleMotion}
          className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-700 shadow-2xs transition hover:bg-teal-50 active:scale-[0.98]"
        >
          <Activity className="h-3.5 w-3.5" />
          {motionDetected ? 'Stop Gerak PIR' : 'Simulasi PIR'}
        </button>
        <button
          type="button"
          onClick={simulation.simulateToggleOnline}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 shadow-2xs transition hover:bg-rose-50 active:scale-[0.98]"
        >
          <WifiOff className="h-3.5 w-3.5" />
          {isOnline ? 'Set Offline' : 'Set Online'}
        </button>
      </div>

      {/* Simulasi Suhu & Kelembapan (DHT11) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-violet-200/70 bg-white/95 px-3.5 py-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Thermometer className="h-3.5 w-3.5 text-rose-500" />
              Simulasi Suhu
            </span>
            <span className="font-mono-lcd font-bold text-slate-900">
              {Number(temperature).toFixed(1)} &deg;C
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Turunkan suhu"
              onClick={() => simulation.simulateSetTemperature(temperature - 0.5)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="range"
              min="15"
              max="45"
              step="0.5"
              value={temperature}
              onChange={(e) =>
                simulation.simulateSetTemperature(parseFloat(e.target.value))
              }
              className="h-1.5 w-full cursor-pointer accent-violet-600"
            />
            <button
              type="button"
              aria-label="Naikkan suhu"
              onClick={() => simulation.simulateSetTemperature(temperature + 0.5)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-violet-200/70 bg-white/95 px-3.5 py-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Droplets className="h-3.5 w-3.5 text-sky-500" />
              Simulasi Kelembapan
            </span>
            <span className="font-mono-lcd font-bold text-slate-900">
              {Math.round(humidity)}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Turunkan kelembapan"
              onClick={() => simulation.simulateSetHumidity(humidity - 2)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="range"
              min="20"
              max="95"
              step="1"
              value={humidity}
              onChange={(e) =>
                simulation.simulateSetHumidity(parseInt(e.target.value, 10))
              }
              className="h-1.5 w-full cursor-pointer accent-violet-600"
            />
            <button
              type="button"
              aria-label="Naikkan kelembapan"
              onClick={() => simulation.simulateSetHumidity(humidity + 2)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
