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
    <section className="shadow-card rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Clock className="h-4 w-4" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Log Aktivitas Singkat
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-400">
          {logs.length} kejadian terakhir
        </span>
      </div>

      {logs.length === 0 ? (
        <p className="py-5 text-center text-xs text-slate-400">
          Belum ada aktivitas tercatat.
        </p>
      ) : (
        <ul className="max-h-64 space-y-2 overflow-y-auto pr-0.5">
          {logs.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs"
            >
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  DOT_COLORS[item.type] || DOT_COLORS.info
                }`}
              />
              <span className="font-mono-lcd shrink-0 text-[11px] font-medium text-slate-400">
                {item.time}
              </span>
              <span className="font-medium text-slate-700">{item.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
