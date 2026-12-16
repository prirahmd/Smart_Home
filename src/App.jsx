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

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <Header
        isOnline={isOnline}
        demoMode={demoMode}
        isFirebaseConfigured={isFirebaseConfigured}
        onToggleDemoMode={toggleDemoMode}
      />

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 sm:space-y-5 sm:px-6 sm:pt-6">
        {demoMode && (
          <SimulationBar
            temperature={data.sensors.temperature}
            humidity={data.sensors.humidity}
            isRaining={data.sensors.is_raining}
            motionDetected={data.sensors.motion_detected}
            isOnline={isOnline}
            isFirebaseConfigured={isFirebaseConfigured}
            simulation={simulation}
          />
        )}

        {/* Grid Responsif: 1 kolom di Mobile, 2 kolom di Desktop */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
          {/* Kartu 1: Area Depan (Teras) */}
          <FrontAreaCard
            activeAlert={activeAlert}
            lcdMessage={data.commands.lcd_message}
            temperature={data.sensors.temperature}
            humidity={data.sensors.humidity}
            onSendLcd={sendLcdMessage}
            onDismissAlert={dismissAlert}
          />

          {/* Kolom Kanan di Desktop: Area Dalam + Area Jemuran */}
          <div className="space-y-4 lg:space-y-5">
            {/* Kartu 2: Area Dalam (Ruang Tengah) */}
            <LivingRoomCard
              temperature={data.sensors.temperature}
              humidity={data.sensors.humidity}
              motionDetected={data.sensors.motion_detected}
              lampStatus={data.status.lamp}
              lampCommandMode={data.commands.lamp}
              onLampCommand={sendLampCommand}
            />

            {/* Kartu 3: Area Jemuran (Belakang) */}
            <LaundryAreaCard
              isRaining={data.sensors.is_raining}
              waterLevel={data.sensors.water_level}
              canopyStatus={data.status.canopy}
              canopyCommandMode={data.commands.canopy}
              onCanopyCommand={sendCanopyCommand}
            />
          </div>
        </div>

        {/* Bagian 4: Log Aktivitas Singkat */}
        <ActivityLog logs={logs} />
      </main>
    </div>
  );
}
