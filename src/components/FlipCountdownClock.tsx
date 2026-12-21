/*
 * Full-Width Mechanical Split-Flap Countdown Clock (附圖1!)
 * Occupies the exact brushed-chrome roller housing footprint (h-[64px] sm:h-[66px]) as MechanicalPaperTicket
 * with ALL left-side metadata removed so the giant hinged split-flap digits command the full instrument bay!
 */

import React, { useEffect, useRef, useState } from 'react';

interface FlipDigitCardProps {
  value: string;
  tone: 'normal' | 'warn' | 'urgent';
  wide?: boolean;
}

const FlipDigitCard: React.FC<FlipDigitCardProps> = ({ value, tone, wide = false }) => {
  const prevRef = useRef(value);
  const [flipState, setFlipState] = useState<{ from: string; to: string; key: number } | null>(
    null
  );

  useEffect(() => {
    if (value !== prevRef.current) {
      const from = prevRef.current;
      prevRef.current = value;
      setFlipState({ from, to: value, key: Date.now() + Math.random() });
      const tid = window.setTimeout(() => setFlipState(null), 500);
      return () => window.clearTimeout(tid);
    }
  }, [value]);

  const textColor =
    tone === 'urgent'
      ? 'text-[#ff839a] drop-shadow-[0_0_8px_rgba(244,63,94,0.65)]'
      : tone === 'warn'
        ? 'text-[#fde68a] drop-shadow-[0_0_6px_rgba(250,204,21,0.5)]'
        : 'text-[#f1f6fc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]';

  const borderGlow =
    tone === 'urgent'
      ? 'border-rose-400/75 shadow-[0_0_12px_rgba(244,63,94,0.38),inset_0_1px_1px_rgba(255,255,255,0.2)]'
      : tone === 'warn'
        ? 'border-amber-300/65 shadow-[0_0_10px_rgba(251,191,36,0.28),inset_0_1px_1px_rgba(255,255,255,0.2)]'
        : 'border-slate-500/80 shadow-[0_4px_10px_rgba(0,0,0,0.88),inset_0_1px_1px_rgba(255,255,255,0.24)]';

  const displayTop = flipState ? flipState.to : value;
  const displayBottom = flipState ? flipState.from : value;
  const sizeCls = wide
    ? 'w-[128px] sm:w-[152px] h-[54px] sm:h-[56px]'
    : 'w-[74px] sm:w-[92px] h-[54px] sm:h-[56px]';

  return (
    <div
      className={`split-flap-stage relative ${sizeCls} rounded-[6px] bg-[#0a111d] border ${borderGlow} overflow-hidden select-none shrink-0`}
    >
      {/* Static UPPER half */}
      <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#253348] via-[#1c283b] to-[#131d2c]">
        <div
          className={`w-full h-[54px] sm:h-[56px] flex items-center justify-center font-mono font-black text-[38px] sm:text-[42px] leading-none tabular-nums ${textColor}`}
        >
          {displayTop}
        </div>
      </div>

      {/* Static LOWER half */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#0d1624] via-[#142032] to-[#1c2a3f]">
        <div
          className={`w-full h-[54px] sm:h-[56px] -translate-y-1/2 flex items-center justify-center font-mono font-black text-[38px] sm:text-[42px] leading-none tabular-nums ${textColor}`}
        >
          {displayBottom}
        </div>
      </div>

      {/* Dynamic Hinged Flaps during flip transition */}
      {flipState && (
        <React.Fragment key={flipState.key}>
          <div className="flap-top-anim absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#27364d] via-[#1d2a3d] to-[#131d2c] z-10">
            <div
              className={`w-full h-[54px] sm:h-[56px] flex items-center justify-center font-mono font-black text-[38px] sm:text-[42px] leading-none tabular-nums ${textColor}`}
            >
              {flipState.from}
            </div>
          </div>

          <div className="flap-bottom-anim absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#0d1624] via-[#142032] to-[#1d2c42] z-20">
            <div
              className={`w-full h-[54px] sm:h-[56px] -translate-y-1/2 flex items-center justify-center font-mono font-black text-[38px] sm:text-[42px] leading-none tabular-nums ${textColor}`}
            >
              {flipState.to}
            </div>
          </div>
        </React.Fragment>
      )}

      {/* Mechanical center split-gap shadow line */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-[#04080f] shadow-[0_1px_0_rgba(255,255,255,0.14)] z-30" />

      {/* Left & Right machined steel hinge pins */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[2px] top-1/2 -translate-y-1/2 w-[3.5px] h-[9px] rounded-[1px] bg-gradient-to-b from-slate-200 via-slate-400 to-slate-700 z-30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-[2px] top-1/2 -translate-y-1/2 w-[3.5px] h-[9px] rounded-[1px] bg-gradient-to-b from-slate-200 via-slate-400 to-slate-700 z-30"
      />
    </div>
  );
};

interface FlipCountdownClockProps {
  timeLeft: number | null;
}

export const FlipCountdownClock: React.FC<FlipCountdownClockProps> = ({ timeLeft }) => {
  const isUnlimited = timeLeft === null;
  const clamped = timeLeft === null ? 0 : Math.max(0, Math.min(99, timeLeft));
  const tens = isUnlimited ? '∞' : String(Math.floor(clamped / 10));
  const ones = isUnlimited ? '∞' : String(clamped % 10);

  const tone: 'normal' | 'warn' | 'urgent' =
    isUnlimited ? 'normal' : clamped <= 5 ? 'urgent' : clamped <= 10 ? 'warn' : 'normal';

  return (
    /* Exact brushed-chrome roller housing as MechanicalPaperTicket -> zero shift on reveal! */
    <div className="relative rounded-[9px] p-[4px] bg-gradient-to-b from-[#334155] via-[#172130] to-[#3f4e63] border border-slate-800/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.88),0_1px_0_rgba(255,255,255,0.55)]">
      <div className="flex items-center gap-1">
        {/* Left machined steel roller axle cap */}
        <div
          aria-hidden="true"
          className="w-[7px] h-[38px] rounded-[2px] bg-gradient-to-b from-[#cbd5e1] via-[#64748b] to-[#1e293b] border border-slate-900 shadow-inner shrink-0"
        />

        {/* Full-Width Recessed Dark-Anodized Flip-Clock Bay (ALL left clutter removed!) */}
        <div className="relative flex-1 h-[64px] sm:h-[66px] rounded-[5px] overflow-hidden bg-gradient-to-b from-[#0a1220] via-[#0e1727] to-[#060b14] border border-slate-700/80 shadow-[inset_0_4px_14px_rgba(0,0,0,0.95)] px-3 flex items-center justify-center">
          {/* Continuous horizontal mechanical hinge axle rod spanning full bay behind flip cards */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 h-[4px] bg-gradient-to-b from-[#64748b] via-[#1e293b] to-[#090e18] opacity-75"
          />

          {/* Top acrylic reflection streak */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[32%] bg-gradient-to-b from-white/[0.08] to-transparent z-30"
          />

          {/* GIANT Centered Full-Bay Split-Flap Digits */}
          <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-2.5">
            {isUnlimited ? (
              <FlipDigitCard value="∞" tone="normal" wide />
            ) : (
              <>
                <FlipDigitCard value={tens} tone={tone} />
                <FlipDigitCard value={ones} tone={tone} />
              </>
            )}
          </div>

          {/* Subtle Right-Edge Machined Jewel Lamp & SEC Engraving */}
          <div className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center justify-center gap-1">
            <span
              className={`w-[8px] h-[8px] rounded-full border border-slate-950 ${
                tone === 'urgent'
                  ? 'bg-rose-400 shadow-[0_0_9px_#fb7185] animate-pulse'
                  : tone === 'warn'
                    ? 'bg-amber-300 shadow-[0_0_8px_#fde047]'
                    : 'bg-sky-400 shadow-[0_0_8px_#38bdf8]'
              }`}
            />
            <span className="text-[8.5px] font-mono font-black tracking-widest text-slate-300/85 leading-none">
              {isUnlimited ? 'FREE' : 'SEC'}
            </span>
          </div>
        </div>

        {/* Right machined steel roller axle cap */}
        <div
          aria-hidden="true"
          className="w-[7px] h-[38px] rounded-[2px] bg-gradient-to-b from-[#cbd5e1] via-[#64748b] to-[#1e293b] border border-slate-900 shadow-inner shrink-0"
        />
      </div>
    </div>
  );
};
