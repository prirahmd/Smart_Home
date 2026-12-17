import { useMemo, useState } from 'react';
import {
  TrendingUp,
  Thermometer,
  CloudRain,
  Sun,
  Bell,
  UserCheck,
  Package,
} from 'lucide-react';

function formatShortTime(ts) {
  return new Date(ts).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatIndonesianDate(dateKey) {
  if (!dateKey) return 'Hari Ini';
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDurationMs(ms) {
  if (ms <= 0) return 'Cerah seharian';
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes < 1) return '< 1 menit';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} menit`;
  if (mins === 0) return `${hours} jam`;
  return `${hours} jam ${mins} mnt`;
}

export function DailyMonitoring({ history, isRaining }) {
  const climate = history?.climate || [];
  const weather = history?.weather || [];
  const doorbell = history?.doorbell || [];

  const [selectedIdx, setSelectedIdx] = useState(null);

  const climateStats = useMemo(() => {
    if (climate.length === 0) return null;
    let minT = Infinity;
    let maxT = -Infinity;
    let sumT = 0;
    let sumH = 0;
    for (const p of climate) {
      const t = Number(p.temp);
      const h = Number(p.hum || 0);
      if (t < minT) minT = t;
      if (t > maxT) maxT = t;
      sumT += t;
      sumH += h;
    }
    return {
      minT,
      maxT,
      avgT: sumT / climate.length,
      avgH: Math.round(sumH / climate.length),
    };
  }, [climate]);

  const weatherStats = useMemo(() => {
    let rainCount = 0;
    let rainDurationMs = 0;
    let rainStartTs = null;

    for (const item of weather) {
      if (item.is_raining) {
        if (rainStartTs === null) {
          rainStartTs = item.ts;
          rainCount++;
        }
      } else if (rainStartTs !== null) {
        rainDurationMs += Math.max(0, item.ts - rainStartTs);
        rainStartTs = null;
      }
    }

    if (rainStartTs !== null) {
      rainDurationMs += Math.max(0, Date.now() - rainStartTs);
    }

    return {
      rainCount,
      durationLabel: formatDurationMs(rainDurationMs),
    };
  }, [weather, isRaining]);

  const doorbellStats = useMemo(() => {
    let guest = 0;
    let parcel = 0;
    for (const item of doorbell) {
      if (item.type === 'GUEST') guest++;
      else if (item.type === 'PARCEL') parcel++;
    }
    return { total: doorbell.length, guest, parcel };
  }, [doorbell]);

  const chartData = useMemo(() => {
    const points = climate.slice(-48);
    if (points.length === 0) return null;

    const width = 360;
    const height = 115;
    const padLeft = 32;
    const padRight = 12;
    const padTop = 14;
    const padBottom = 22;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const temps = points.map((p) => Number(p.temp));
    let minT = Math.min(...temps);
    let maxT = Math.max(...temps);
    if (maxT - minT < 2) {
      const mid = (minT + maxT) / 2;
      minT = Math.floor(mid - 1.5);
      maxT = Math.ceil(mid + 1.5);
    } else {
      minT = Math.floor(minT - 0.5);
      maxT = Math.ceil(maxT + 0.5);
    }
    const rangeT = Math.max(1, maxT - minT);

    const coords = points.map((p, idx) => {
      const x =
        points.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (points.length - 1)) * plotW;
      const y = padTop + plotH - ((Number(p.temp) - minT) / rangeT) * plotH;
      return { ...p, x, y };
    });

    const linePath = coords
      .map(
        (c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`
      )
      .join(' ');

    const baselineY = padTop + plotH;
    const areaPath =
      coords.length > 1
        ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${baselineY} L${coords[0].x.toFixed(1)},${baselineY} Z`
        : '';

    const yTicks = [
      { label: `${maxT.toFixed(0)}°`, y: padTop },
      { label: `${minT.toFixed(0)}°`, y: baselineY },
    ];

    return {
      width,
      height,
      padLeft,
      padRight,
      coords,
      linePath,
      areaPath,
      yTicks,
    };
  }, [climate]);

  const activePoint = useMemo(() => {
    if (!chartData || chartData.coords.length === 0) return null;
    if (selectedIdx !== null && chartData.coords[selectedIdx]) {
      return chartData.coords[selectedIdx];
    }
    return chartData.coords[chartData.coords.length - 1];
  }, [chartData, selectedIdx]);

  const recentWeather = useMemo(() => [...weather].reverse(), [weather]);
  const recentDoorbell = useMemo(() => [...doorbell].reverse(), [doorbell]);

  return (
    <section
      aria-label="Monitoring Hari Ini"
      className="animate-card-in space-y-3.5"
    >
      {/* Judul Bagian */}
      <div className="flex items-center justify-between px-1 pt-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#4DB4F7]/15 text-[#3CA4F0]">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#1E2433]">
              Monitoring Hari Ini
            </h2>
            <p className="text-[11px] font-medium text-[#6E7A8A]">
              {formatIndonesianDate(history?.dateKey)}
            </p>
          </div>
        </div>
      </div>

      {/* 1. Suhu & Kelembapan Hari Ini -> Sky Blue */}
      <div className="card-sky rounded-3xl p-4 text-white">
        <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/10" />

        <div className="relative mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
              <Thermometer className="h-4 w-4" />
            </div>
            <h3 className="text-xs font-bold text-white">
              Suhu &amp; Kelembapan
            </h3>
          </div>
          {activePoint && (
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
              {formatShortTime(activePoint.ts)} &bull;{' '}
              {Number(activePoint.temp).toFixed(1)}&deg;C &bull;{' '}
              {Math.round(activePoint.hum || 0)}%
            </span>
          )}
        </div>

        {climateStats ? (
          <div className="relative">
            <div className="mb-3 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/20 px-3 py-2 text-center backdrop-blur-sm">
                <p className="text-[10px] font-medium text-white/85">Min</p>
                <p className="text-xs font-extrabold text-white">
                  {climateStats.minT.toFixed(1)}&deg;C
                </p>
              </div>
              <div className="rounded-2xl bg-white/20 px-3 py-2 text-center backdrop-blur-sm">
                <p className="text-[10px] font-medium text-white/85">
                  Rata-rata
                </p>
                <p className="text-xs font-extrabold text-white">
                  {climateStats.avgT.toFixed(1)}&deg;C &bull;{' '}
                  {climateStats.avgH}%
                </p>
              </div>
              <div className="rounded-2xl bg-white/20 px-3 py-2 text-center backdrop-blur-sm">
                <p className="text-[10px] font-medium text-white/85">Maks</p>
                <p className="text-xs font-extrabold text-white">
                  {climateStats.maxT.toFixed(1)}&deg;C
                </p>
              </div>
            </div>

            {chartData && (
              <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-sm">
                <svg
                  viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                  className="h-28 w-full select-none"
                  role="img"
                  aria-label="Grafik tren suhu hari ini"
                >
                  <defs>
                    <linearGradient
                      id="dailyTempGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
                      <stop
                        offset="100%"
                        stopColor="#FFFFFF"
                        stopOpacity="0.03"
                      />
                    </linearGradient>
                  </defs>

                  {chartData.yTicks.map((tick, i) => (
                    <g key={i}>
                      <line
                        x1={chartData.padLeft}
                        y1={tick.y}
                        x2={chartData.width - chartData.padRight}
                        y2={tick.y}
                        stroke="rgba(255,255,255,0.28)"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                      <text
                        x={chartData.padLeft - 5}
                        y={tick.y + 3}
                        textAnchor="end"
                        fontSize="9"
                        fill="rgba(255,255,255,0.85)"
                      >
                        {tick.label}
                      </text>
                    </g>
                  ))}

                  {chartData.areaPath && (
                    <path d={chartData.areaPath} fill="url(#dailyTempGrad)" />
                  )}

                  {chartData.coords.length > 1 && (
                    <path
                      d={chartData.linePath}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {chartData.coords.map((pt, idx) => {
                    const isActive = activePoint && activePoint.ts === pt.ts;
                    return (
                      <g
                        key={pt.ts}
                        className="cursor-pointer"
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => setSelectedIdx(idx)}
                      >
                        <circle cx={pt.x} cy={pt.y} r={9} fill="transparent" />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 4.2 : 2.5}
                          fill="#FFFFFF"
                          stroke={isActive ? '#2E94E0' : '#FFFFFF'}
                          strokeWidth={isActive ? 1.5 : 0}
                        />
                      </g>
                    );
                  })}

                  <text
                    x={chartData.coords[0].x}
                    y={chartData.height - 4}
                    textAnchor={
                      chartData.coords.length === 1 ? 'middle' : 'start'
                    }
                    fontSize="9"
                    fill="rgba(255,255,255,0.85)"
                  >
                    {formatShortTime(chartData.coords[0].ts)}
                  </text>
                  {chartData.coords.length > 1 && (
                    <text
                      x={chartData.coords[chartData.coords.length - 1].x}
                      y={chartData.height - 4}
                      textAnchor="end"
                      fontSize="9"
                      fill="rgba(255,255,255,0.85)"
                    >
                      {formatShortTime(
                        chartData.coords[chartData.coords.length - 1].ts
                      )}
                    </text>
                  )}
                </svg>
              </div>
            )}
          </div>
        ) : (
          <p className="relative rounded-2xl bg-white/15 py-5 text-center text-xs font-medium text-white/90">
            Belum ada catatan suhu &amp; kelembapan hari ini.
          </p>
        )}
      </div>

      {/* 2. Riwayat Cuaca Hari Ini -> Mint Teal */}
      <div className="card-mint rounded-3xl p-4 text-white">
        <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/10" />

        <div className="relative mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
              {isRaining ? (
                <CloudRain className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">
                Riwayat Cuaca Hari Ini
              </h3>
              <p className="text-[11px] font-medium text-white/85">
                {weatherStats.rainCount > 0
                  ? `${weatherStats.rainCount}x hujan • ${weatherStats.durationLabel}`
                  : 'Cerah seharian'}
              </p>
            </div>
          </div>
        </div>

        {recentWeather.length === 0 ? (
          <p className="relative rounded-2xl bg-white/15 py-4 text-center text-xs font-medium text-white/90">
            Belum ada perubahan cuaca tercatat hari ini.
          </p>
        ) : (
          <ul className="relative max-h-40 space-y-2 overflow-y-auto pr-0.5">
            {recentWeather.map((item, idx) => (
              <li
                key={`${item.ts}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-2xl bg-white/18 px-3.5 py-2 text-xs backdrop-blur-sm"
              >
                <span className="font-mono-lcd text-[11px] font-semibold text-white/90">
                  {formatShortTime(item.ts)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    item.is_raining
                      ? 'bg-white text-[#2A9D90]'
                      : 'bg-white/25 text-white'
                  }`}
                >
                  {item.is_raining ? (
                    <CloudRain className="h-3 w-3" />
                  ) : (
                    <Sun className="h-3 w-3" />
                  )}
                  {item.is_raining ? 'Hujan' : 'Cerah'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 3. Kunjungan Tamu & Kurir Hari Ini -> Periwinkle Indigo */}
      <div className="card-indigo rounded-3xl p-4 text-white">
        <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/10" />

        <div className="relative mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">
                Kunjungan Tamu &amp; Kurir
              </h3>
              <p className="text-[11px] font-medium text-white/85">
                Total {doorbellStats.total} kali bel ditekan hari ini
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              Tamu: {doorbellStats.guest}
            </span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              Kurir: {doorbellStats.parcel}
            </span>
          </div>
        </div>

        {recentDoorbell.length === 0 ? (
          <p className="relative rounded-2xl bg-white/15 py-4 text-center text-xs font-medium text-white/90">
            Belum ada tamu atau kurir yang menekan bel hari ini.
          </p>
        ) : (
          <ul className="relative max-h-40 space-y-2 overflow-y-auto pr-0.5">
            {recentDoorbell.map((item, idx) => {
              const isGuest = item.type === 'GUEST';
              return (
                <li
                  key={`${item.ts}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-white/18 px-3.5 py-2 text-xs backdrop-blur-sm"
                >
                  <span className="font-mono-lcd text-[11px] font-semibold text-white/90">
                    {formatShortTime(item.ts)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isGuest
                        ? 'bg-white text-[#5D5CA3]'
                        : 'bg-white/25 text-white'
                    }`}
                  >
                    {isGuest ? (
                      <UserCheck className="h-3 w-3" />
                    ) : (
                      <Package className="h-3 w-3" />
                    )}
                    {isGuest ? 'Tamu' : 'Kurir Paket'}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
