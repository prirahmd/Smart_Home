import {
  FlaskConical,
  UserCheck,
  Package,
  CloudRain,
  Activity,
  WifiOff,
} from 'lucide-react';

export function SimulationBar({
  isRaining,
  motionDetected,
  isOnline,
  simulation,
}) {
  return (
    <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3.5">
      <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-violet-800">
        <FlaskConical className="h-4 w-4" />
        Panel Simulasi Hardware (Mode Mock Data)
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => simulation.simulateAlert('GUEST')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50 active:scale-[0.98]"
        >
          <UserCheck className="h-3.5 w-3.5" />
          Bel Tamu
        </button>
        <button
          type="button"
          onClick={() => simulation.simulateAlert('PARCEL')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-700 transition hover:bg-amber-50 active:scale-[0.98]"
        >
          <Package className="h-3.5 w-3.5" />
          Bel Kurir
        </button>
        <button
          type="button"
          onClick={simulation.simulateToggleRain}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-700 transition hover:bg-sky-50 active:scale-[0.98]"
        >
          <CloudRain className="h-3.5 w-3.5" />
          {isRaining ? 'Stop Hujan' : 'Simulasi Hujan'}
        </button>
        <button
          type="button"
          onClick={simulation.simulateToggleMotion}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-medium text-teal-700 transition hover:bg-teal-50 active:scale-[0.98]"
        >
          <Activity className="h-3.5 w-3.5" />
          {motionDetected ? 'Stop Gerak PIR' : 'Simulasi PIR'}
        </button>
        <button
          type="button"
          onClick={simulation.simulateToggleOnline}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 active:scale-[0.98]"
        >
          <WifiOff className="h-3.5 w-3.5" />
          {isOnline ? 'Set Offline' : 'Set Online'}
        </button>
      </div>
    </div>
  );
}
