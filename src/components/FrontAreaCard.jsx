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
  'Terima kasih!',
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

  // Format pratinjau LCD 16x2 (tampilkan ketikan langsung agar terlihat batas baris 16 karakter)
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
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Area Depan (Teras)
            </h2>
            <p className="text-xs text-slate-500">Bel Pintu &amp; Layar LCD 16x2</p>
          </div>
        </div>
      </div>

      {/* Banner Notifikasi Bel Real-Time */}
      {activeAlert === 'GUEST' && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-900">
                Ada Tamu di Depan Pintu!
              </p>
              <p className="text-xs text-emerald-700">
                Tombol Hijau ditekan &bull; Kirim balasan ke LCD di bawah.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
          >
            <Check className="h-3.5 w-3.5" />
            Tandai Dibaca
          </button>
        </div>
      )}

      {activeAlert === 'PARCEL' && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">
                Ada Kurir Paket!
              </p>
              <p className="text-xs text-amber-700">
                Tombol Kuning ditekan &bull; Kirim instruksi ke LCD di bawah.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.98]"
          >
            <Check className="h-3.5 w-3.5" />
            Tandai Dibaca
          </button>
        </div>
      )}

      {/* Pratinjau Layar LCD 16x2 */}
      <div className="mb-4 rounded-xl bg-slate-900 p-3 text-emerald-300 shadow-inner">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Monitor className="h-3.5 w-3.5" />
            Pratinjau LCD 16x2 (2 Baris &times; 16 Karakter)
          </span>
          <span>{lcdBadge}</span>
        </div>
        <div className="font-mono-lcd overflow-hidden rounded-lg border border-emerald-500/30 bg-emerald-950/80 px-2.5 py-2 text-[13px] leading-relaxed tracking-[0.12em] text-emerald-300 sm:px-3 sm:text-sm sm:tracking-widest">
          <div className="whitespace-pre">{lcdLine1}</div>
          <div className="whitespace-pre">{lcdLine2}</div>
        </div>
      </div>

      {/* Tombol Balasan Cepat (Quick Reply) */}
      <div className="mb-4">
        <p className="mb-2 text-xs font-semibold text-slate-600">
          Balasan Cepat ke LCD
        </p>
        <div className="grid grid-cols-2 gap-2">
          {QUICK_REPLIES.map((reply) => {
            const isActive = lcdMessage === reply;
            return (
              <button
                key={reply}
                type="button"
                onClick={() => onSendLcd(reply)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition active:scale-[0.98] ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {reply}
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Pesan Kustom ke LCD */}
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="lcd-input"
            className="text-xs font-semibold text-slate-600"
          >
            Pesan Kustom (ASCII)
          </label>
          <span
            className={`text-xs font-medium ${
              input.length >= 32 ? 'text-amber-600' : 'text-slate-400'
            }`}
          >
            {input.length}/32
          </span>
        </div>

        <input
          id="lcd-input"
          type="text"
          value={input}
          onChange={handleInputChange}
          maxLength={32}
          placeholder="Ketik pesan untuk LCD 16x2..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />

        {strippedNotice && (
          <p className="text-[11px] text-amber-600">
            Karakter non-ASCII (seperti emoji) otomatis dihapus karena LCD 16x2
            hanya mendukung ASCII standar.
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Kirim ke LCD
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset LCD
          </button>
        </div>
      </form>
    </section>
  );
}
