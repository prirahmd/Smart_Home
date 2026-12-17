import { Lightbulb, Activity, Sofa } from 'lucide-react';

const LAMP_MODES = [
  { value: 'ON', label: 'Nyala' },
  { value: 'OFF', label: 'Mati' },
  { value: 'AUTO', label: 'Otomatis' },
];

export function LivingRoomCard({
  temperature,
  humidity,
  motionDetected,
  lampStatus,
  lampCommandMode,
  onLampCommand,
  variant = 'overview',
}) {
  const isLampOn = lampStatus === 'ON';
  const isControl = variant === 'control';
  const modeLabel =
    lampCommandMode === 'ON'
      ? 'Nyala'
      : lampCommandMode === 'OFF'
        ? 'Mati'
        : 'Otomatis';

  return (
    <section className="animate-card-in card-amber rounded-3xl p-5 text-white">
      <div className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-white/10" />

      {/* Header */}
      <div className="relative mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
            {isControl ? (
              <Lightbulb className="h-5 w-5" />
            ) : (
              <Sofa className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-white">
              {isControl ? 'Lampu Ruang Utama' : 'Ruang Utama'}
            </h2>
            <p className="text-xs font-medium text-white/85">
              Mode: <span className="font-bold text-white">{modeLabel}</span>
              {lampCommandMode === 'AUTO' ? ' • Sensor Gerak' : ' • Manual'}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
            isLampOn
              ? 'bg-white text-[#D98218] shadow-soft'
              : 'bg-white/20 text-white backdrop-blur-sm'
          }`}
        >
          {isLampOn ? 'Nyala' : 'Mati'}
        </span>
      </div>

      {/* Info ringkas Sensor Gerak */}
      <div className="relative mb-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Activity className="h-3.5 w-3.5" />
          {motionDetected ? 'Ada Gerakan' : 'Ruangan Kosong'}
        </span>

        {!isControl && (
          <>
            <span className="rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              {Number(temperature).toFixed(1)}&deg;C
            </span>
            <span className="rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              {Math.round(humidity)}% Lembap
            </span>
          </>
        )}
      </div>

      {/* Segmented Control Lampu */}
      <div className="relative grid grid-cols-3 gap-1.5 rounded-2xl bg-white/15 p-1.5 backdrop-blur-sm">
        {LAMP_MODES.map((mode) => {
          const active = lampCommandMode === mode.value;
          return (
            <button
              key={mode.value}
              type="button"
              onClick={() => onLampCommand(mode.value)}
              className={`cursor-pointer rounded-xl py-2.5 text-xs font-bold transition active:scale-95 ${
                active
                  ? 'shadow-soft bg-white text-[#D98218]'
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
