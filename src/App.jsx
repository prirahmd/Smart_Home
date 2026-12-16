import { Thermometer, Lightbulb, ShieldCheck, Sun, CloudRain } from 'lucide-react';
import { useSmartHome } from './hooks/useSmartHome';
import { Header } from './components/Header';
import { FrontAreaCard } from './components/FrontAreaCard';
import { LivingRoomCard } from './components/LivingRoomCard';
import { LaundryAreaCard } from './components/LaundryAreaCard';
import { ActivityLog } from './components/ActivityLog';
import { SimulationBar } from './components/SimulationBar';

export default function App() {
  const {
    data,
    isOnline,
    isFirebaseConfigured,
    demoMode,
    toggleDemoMode,
    activeAlert,
    logs,
    sendLampCommand,
    sendCanopyCommand,
    sendLcdMessage,
    dismissAlert,
    simulation,
  } = useSmartHome();

  const isLampOn = data.status.lamp === 'ON';
  const isCanopyClosed = data.status.canopy === 'CLOSED';
  const isRaining = data.sensors.is_raining;

  return (
    <div className="min-h-screen pb-12">
      <Header
        isOnline={isOnline}
        demoMode={demoMode}
        isFirebaseConfigured={isFirebaseConfigured}
        onToggleDemoMode={toggleDemoMode}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 sm:px-6 sm:pt-6">
        {demoMode && (
          <SimulationBar
            temperature={data.sensors.temperature}
            humidity={data.sensors.humidity}
            isRaining={isRaining}
            motionDetected={data.sensors.motion_detected}
            isOnline={isOnline}
            isFirebaseConfigured={isFirebaseConfigured}
            simulation={simulation}
          />
        )}

        {/* Quick-Status Overview Strip (2x2 di HP, 4 kolom di Desktop) */}
        <section
          aria-label="Ringkasan Status Rumah"
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          <div className="shadow-soft flex items-center gap-3 rounded-[20px] border border-slate-200/80 bg-white px-3.5 py-3.5 sm:px-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Thermometer className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-slate-500">
                Suhu Ruangan
              </p>
              <p className="truncate text-sm font-bold text-slate-900 sm:text-[15px]">
                {Number(data.sensors.temperature).toFixed(1)} &deg;C
              </p>
            </div>
          </div>

          <div className="shadow-soft flex items-center gap-3 rounded-[20px] border border-slate-200/80 bg-white px-3.5 py-3.5 sm:px-4">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                isLampOn
                  ? 'bg-amber-100 text-amber-600'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-slate-500">
                Lampu Tengah
              </p>
              <p className="truncate text-sm font-bold text-slate-900 sm:text-[15px]">
                {isLampOn ? 'NYALA' : 'MATI'}
              </p>
            </div>
          </div>

          <div className="shadow-soft flex items-center gap-3 rounded-[20px] border border-slate-200/80 bg-white px-3.5 py-3.5 sm:px-4">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                isCanopyClosed
                  ? 'bg-sky-100 text-sky-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-slate-500">
                Kanopi Jemuran
              </p>
              <p className="truncate text-sm font-bold text-slate-900 sm:text-[15px]">
                {isCanopyClosed ? 'TERTUTUP' : 'TERBUKA'}
              </p>
            </div>
          </div>

          <div className="shadow-soft flex items-center gap-3 rounded-[20px] border border-slate-200/80 bg-white px-3.5 py-3.5 sm:px-4">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                isRaining
                  ? 'bg-sky-100 text-sky-600'
                  : 'bg-yellow-100/80 text-amber-600'
              }`}
            >
              {isRaining ? (
                <CloudRain className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-slate-500">
                Cuaca Saat Ini
              </p>
              <p className="truncate text-sm font-bold text-slate-900 sm:text-[15px]">
                {isRaining ? 'Hujan' : 'Cerah'}
              </p>
            </div>
          </div>
        </section>

        {/* Balanced Bento Grid: 1 kolom di HP, 2 kolom sejajar di Desktop */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          {/* Kolom Kiri: Area Depan + Log Aktivitas (seimbang di desktop) */}
          <div className="space-y-5">
            <FrontAreaCard
              activeAlert={activeAlert}
              lcdMessage={data.commands.lcd_message}
              temperature={data.sensors.temperature}
              humidity={data.sensors.humidity}
              onSendLcd={sendLcdMessage}
              onDismissAlert={dismissAlert}
            />

            {/* Di Desktop tampil tepat di bawah Area Depan agar tinggi 2 kolom sejajar */}
            <div className="hidden lg:block">
              <ActivityLog logs={logs} />
            </div>
          </div>

          {/* Kolom Kanan: Area Dalam + Area Jemuran */}
          <div className="space-y-5">
            <LivingRoomCard
              temperature={data.sensors.temperature}
              humidity={data.sensors.humidity}
              motionDetected={data.sensors.motion_detected}
              lampStatus={data.status.lamp}
              lampCommandMode={data.commands.lamp}
              onLampCommand={sendLampCommand}
            />

            <LaundryAreaCard
              isRaining={isRaining}
              waterLevel={data.sensors.water_level}
              canopyStatus={data.status.canopy}
              canopyCommandMode={data.commands.canopy}
              onCanopyCommand={sendCanopyCommand}
            />
          </div>
        </div>

        {/* Di Mobile/Tablet tampil paling bawah */}
        <div className="lg:hidden">
          <ActivityLog logs={logs} />
        </div>
      </main>
    </div>
  );
}
