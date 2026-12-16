import { useState } from 'react';
import {
  BellRing,
  Package,
  UserCheck,
  Send,
  RotateCcw,
  Monitor,
  Check,
} from 'lucide-react';
import { sanitizeAscii } from '../hooks/useSmartHome';

const QUICK_REPLIES = [
  'Tunggu sebentar',
  'Taruh teras saja',
  'Sedang keluar',
];

export function FrontAreaCard({
  activeAlert,
  lcdMessage,
  temperature,
  humidity,
  onSendLcd,
  onDismissAlert,
}) {
  const [input, setInput] = useState('');
  const [strippedNotice, setStrippedNotice] = useState(false);

  const handleInputChange = (e) => {
    const raw = e.target.value;
    const clean = sanitizeAscii(raw);
    setStrippedNotice(clean !== raw.slice(0, 32));
    setInput(clean);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendLcd(input.trim());
    setInput('');
    setStrippedNotice(false);
  };

  const handleReset = () => {
    onSendLcd('');
    setInput('');
    setStrippedNotice(false);
  };

  const previewText = input || lcdMessage;
  const lcdBadge = input
    ? 'Pratinjau Ketikan'
    : lcdMessage
      ? 'Pesan Aktif'
      : 'Mode Standby';
  const lcdLine1 = previewText
    ? previewText.slice(0, 16).padEnd(16, ' ')
    : `Suhu: ${Number(temperature).toFixed(1)} C`.padEnd(16, ' ');
  const lcdLine2 = previewText
    ? previewText.slice(16, 32).padEnd(16, ' ')
    : `Lembap: ${Math.round(humidity)}%`.padEnd(16, ' ');

  return (
    <section className="shadow-card rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-emerald-50 text-emerald-600">
          <BellRing className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Area Depan (Teras)
          </h2>
          <p className="text-xs font-medium text-slate-500">
            Bel Pintu &amp; Layar LCD 16&times;2 I2C
          </p>
        </div>
      </div>

      {/* Banner Notifikasi Bel Real-Time */}
      {activeAlert === 'GUEST' && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-emerald-300/80 bg-gradient-to-r from-emerald-50 to-emerald-100/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Ada Tamu di Depan Pintu!
              </p>
              <p className="text-xs font-medium text-emerald-700">
                Tombol Hijau ditekan &bull; Kirim balasan ke LCD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
          >
            <Check className="h-3.5 w-3.5" />
            Tandai Dibaca
          </button>
        </div>
      )}

      {activeAlert === 'PARCEL' && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 to-amber-100/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-950">
                Ada Kurir Paket!
              </p>
              <p className="text-xs font-medium text-amber-700">
                Tombol Kuning ditekan &bull; Kirim instruksi ke LCD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.98]"
          >
            <Check className="h-3.5 w-3.5" />
            Tandai Dibaca
          </button>
        </div>
      )}

      {/* Hardware-Realistic LCD 16x2 Bezel */}
      <div className="mb-5 rounded-[18px] border border-slate-700/80 bg-slate-900 p-3.5 shadow-inner sm:p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            <Monitor className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">
              Pratinjau LCD 16&times;2 (2 Baris &times; 16 Karakter)
            </span>
            <span className="sm:hidden">LCD 16&times;2</span>
          </span>
          <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            {lcdBadge}
          </span>
        </div>
        <div className="lcd-matrix font-mono-lcd overflow-hidden rounded-xl border border-emerald-500/35 px-3 py-3 text-[13px] leading-relaxed font-bold tracking-[0.12em] text-emerald-300 sm:px-3.5 sm:text-[15px] sm:tracking-[0.14em]">
          <div className="whitespace-pre">{lcdLine1}</div>
          <div className="whitespace-pre">{lcdLine2}</div>
        </div>
      </div>

      {/* Tombol Balasan Cepat (3 Tombol Sejajar) */}
      <div className="mb-5">
        <p className="mb-2.5 text-xs font-bold text-slate-600">
          Balasan Cepat ke LCD
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {QUICK_REPLIES.map((reply) => {
            const isActive = lcdMessage === reply;
            return (
              <button
                key={reply}
                type="button"
                onClick={() => onSendLcd(reply)}
                className={`rounded-xl border px-3 py-2.5 text-center text-xs transition active:scale-[0.98] ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50 font-bold text-indigo-700 ring-1 ring-indigo-500/20'
                    : 'border-slate-200 bg-slate-50 font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {reply}
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Pesan Kustom ke LCD */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center justify-between">
          <label
            htmlFor="lcd-input"
            className="text-xs font-bold text-slate-600"
          >
            Pesan Kustom (ASCII)
          </label>
          <span
            className={`font-mono-lcd text-[11px] font-medium ${
              input.length >= 32 ? 'text-amber-600' : 'text-slate-400'
            }`}
          >
            {input.length} / 32
          </span>
        </div>

        <input
          id="lcd-input"
          type="text"
          value={input}
          onChange={handleInputChange}
          maxLength={32}
          placeholder="Ketik pesan untuk LCD 16×2..."
          className="w-full rounded-[14px] border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />

        {strippedNotice && (
          <p className="text-[11px] font-medium text-amber-600">
            Karakter non-ASCII (seperti emoji) otomatis dihapus karena LCD 16&times;2
            hanya mendukung ASCII standar.
          </p>
        )}

        <div className="flex gap-2.5">
          <button
            type="submit"
            disabled={!input.trim()}
            className="shadow-soft inline-flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-gradient-to-r from-indigo-600 to-blue-500 px-4 py-3 text-xs font-bold text-white transition hover:from-indigo-700 hover:to-blue-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Kirim ke LCD
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset LCD
          </button>
        </div>
      </form>
    </section>
  );
}
