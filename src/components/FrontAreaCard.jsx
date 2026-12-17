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
import { sanitizeAscii, formatLcdFallbackLines } from '../hooks/useSmartHome';

const MAX_LCD_LEN = 96;

const QUICK_REPLIES = [
  'Tunggu sebentar',
  'Taruh teras saja',
  'Sedang keluar',
];

function computeLcdLines({ input, lcdLine1, lcdLine2, lcdMessage }) {
  if (input.length > 0) {
    const { line1, line2 } = formatLcdFallbackLines(input);
    return {
      line1,
      line2,
      isStandby: false,
      isRunningText: line1.length > 16 || line2.length > 16,
    };
  }

  if (lcdLine1 || lcdLine2) {
    const line1 = String(lcdLine1 || '');
    const line2 = String(lcdLine2 || '');
    const isStandby =
      line1.trim() === 'SELAMAT DATANG' &&
      line2.trim() === 'Silakan tekan tombol bel';
    return {
      line1,
      line2,
      isStandby,
      isRunningText: !isStandby && (line1.length > 16 || line2.length > 16),
    };
  }

  const { line1, line2 } = formatLcdFallbackLines(lcdMessage || '');
  const isStandby = !lcdMessage;
  return {
    line1,
    line2,
    isStandby,
    isRunningText: !isStandby && (line1.length > 16 || line2.length > 16),
  };
}

export function FrontAreaCard({
  activeAlert,
  lcdMessage,
  lcdLine1,
  lcdLine2,
  onSendLcd,
  onDismissAlert,
  variant = 'overview',
}) {
  const [input, setInput] = useState('');
  const [strippedNotice, setStrippedNotice] = useState(false);

  const handleInputChange = (e) => {
    const raw = e.target.value;
    const clean = sanitizeAscii(raw);
    setStrippedNotice(clean !== raw.slice(0, MAX_LCD_LEN));
    setInput(clean);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendLcd(trimmed);
    setInput('');
    setStrippedNotice(false);
  };

  const handleReset = () => {
    onSendLcd('');
    setInput('');
    setStrippedNotice(false);
  };

  const { line1, line2, isStandby, isRunningText } = computeLcdLines({
    input,
    lcdLine1,
    lcdLine2,
    lcdMessage,
  });

  const lcdBadge =
    input.length > 0
      ? 'Pratinjau'
      : isStandby
        ? 'Siaga'
        : isRunningText
          ? 'Teks Berjalan'
          : 'Aktif';

  const isLcdOnly = variant === 'lcd';

  return (
    <section className="animate-card-in card-sky rounded-3xl p-5 text-white">
      <div className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-white/10" />

      {/* Header */}
      <div className="relative mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
            {isLcdOnly ? (
              <Monitor className="h-5 w-5" />
            ) : (
              <BellRing className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-white">
              {isLcdOnly ? 'Pesan Layar Teras' : 'Teras & Bel Pintu'}
            </h2>
            <p className="text-xs font-medium text-white/85">
              {isLcdOnly
                ? 'Kirim pesan cepat atau teks berjalan'
                : 'Notifikasi bel & layar depan rumah'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          title="Kembalikan ke tampilan awal"
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm transition hover:bg-white/30 active:scale-95"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Banner Notifikasi Bel */}
      {!isLcdOnly && activeAlert === 'GUEST' && (
        <div className="animate-banner-in relative mb-4 flex items-center justify-between gap-3 rounded-2xl bg-white/20 p-3.5 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#2E94E0]">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                Ada Tamu di Pintu!
              </p>
              <p className="truncate text-[11px] font-medium text-white/85">
                Bel tamu ditekan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#2E94E0] transition active:scale-95"
          >
            <Check className="h-3 w-3" />
            Dibaca
          </button>
        </div>
      )}

      {!isLcdOnly && activeAlert === 'PARCEL' && (
        <div className="animate-banner-in relative mb-4 flex items-center justify-between gap-3 rounded-2xl bg-white/20 p-3.5 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#D98218]">
              <Package className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                Kurir Paket Datang!
              </p>
              <p className="truncate text-[11px] font-medium text-white/85">
                Bel kurir ditekan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#D98218] transition active:scale-95"
          >
            <Check className="h-3 w-3" />
            Dibaca
          </button>
        </div>
      )}

      {/* Pratinjau Layar Teras (Dark-Glass Frame untuk kontras tinggi) */}
      <div className="relative mb-4 rounded-2xl bg-slate-900/30 p-3 backdrop-blur-sm">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
            <Monitor className="h-3.5 w-3.5 text-white" />
            Tampilan Layar Teras
          </span>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white">
            {lcdBadge}
          </span>
        </div>
        <div className="lcd-matrix font-mono-lcd overflow-hidden rounded-[14px] px-3 py-2.5 text-[13px] leading-relaxed font-bold tracking-[0.12em] text-[#7EF2E5]">
          <div className="whitespace-pre">{line1}</div>
          <div className="truncate whitespace-pre">{line2}</div>
        </div>
      </div>

      {/* Pesan Cepat */}
      <div className={`relative ${isLcdOnly ? 'mb-4' : ''}`}>
        <p className="mb-2 text-[11px] font-semibold text-white/85">
          Balasan Cepat
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_REPLIES.map((reply) => {
            const isActive = lcdMessage === reply;
            return (
              <button
                key={reply}
                type="button"
                onClick={() => onSendLcd(reply)}
                className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                  isActive
                    ? 'shadow-soft bg-white text-[#2E94E0]'
                    : 'bg-white/20 text-white backdrop-blur-sm hover:bg-white/30'
                }`}
              >
                {reply}
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Input Kustom */}
      {isLcdOnly && (
        <form onSubmit={handleSubmit} className="relative space-y-2.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="lcd-input"
              className="text-[11px] font-semibold text-white/90"
            >
              Pesan Kustom
            </label>
            <span className="font-mono-lcd text-[11px] font-semibold text-white/85">
              {input.length} / {MAX_LCD_LEN} karakter
            </span>
          </div>

          <div className="flex gap-2">
            <input
              id="lcd-input"
              type="text"
              value={input}
              onChange={handleInputChange}
              maxLength={MAX_LCD_LEN}
              placeholder="Ketik pesan (maks 96 karakter)..."
              className="min-w-0 flex-1 rounded-2xl bg-white/95 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-white/80"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="shadow-soft inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-[#2E94E0] transition hover:bg-white/95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Kirim
            </button>
          </div>

          {strippedNotice && (
            <p className="text-[11px] font-semibold text-white">
              Karakter khusus tidak didukung dan otomatis dihapus.
            </p>
          )}
        </form>
      )}
    </section>
  );
}
