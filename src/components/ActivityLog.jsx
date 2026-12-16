import { Clock } from 'lucide-react';

const DOT_COLORS = {
  guest: 'bg-emerald-500',
  parcel: 'bg-amber-500',
  rain: 'bg-sky-500',
  canopy: 'bg-indigo-500',
  lamp: 'bg-amber-400',
  lcd: 'bg-violet-500',
  motion: 'bg-teal-500',
  error: 'bg-rose-500',
  info: 'bg-slate-400',
};

export function ActivityLog({ logs }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Log Aktivitas Singkat
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          {logs.length} kejadian terakhir
        </span>
      </div>

      {logs.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-400">
          Belum ada aktivitas tercatat.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {logs.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-2.5 py-2.5 text-xs first:pt-1 last:pb-0"
            >
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  DOT_COLORS[item.type] || DOT_COLORS.info
                }`}
              />
              <span className="font-mono-lcd shrink-0 text-[11px] font-medium text-slate-400">
                {item.time}
              </span>
              <span className="text-slate-700">&mdash; {item.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
