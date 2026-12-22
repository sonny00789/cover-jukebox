/*
 * Palette A (Studio Steel & Bone Ivory) — Sculpted Studio-Lit 3D Metallic Hardware Controls
 * Combines fixed overhead studio lighting, multi-stop specular bevels, tactile cast shadows,
 * and physical micro-mechanics (zero flat schematic polygon fills & zero rotating PNG glare!):
 *  - VerticalTogglePair     : Beveled 3D machined hex-nut + threaded bushing + mirror-chrome pitching bat lever
 *  - HorizontalSlotSlider   : Recessed CNC guide slot + 9-tick ruler + sculpted 3D aluminum/champagne fader cap
 *  - AnatomyVolumeFader     : Continuous sculpted 3D aluminum/champagne volume fader + 9-tick ruler
 *  - IntegratedCollabButton : Deep CNC circular socket + domed 3D chrome plunger cap with Z-axis sink & cyan glow
 *  - PrecisionRotaryKnob    : Fixed-light 36-tooth knurled gunmetal drum + champagne chamfer + orbiting pointer
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Volume2, VolumeX } from 'lucide-react';

/* ---------- 1. Sculpted 3D Beveled Hex-Nut Mirror-Chrome Bat Toggle Switches (Solo / Party) ---------- */
interface VerticalTogglePairProps {
  soloLabel: string;
  partyLabel: string;
  isParty: boolean;
  onSelect: (party: boolean) => void;
}

const SculptedChromeToggleSvg: React.FC<{ active: boolean; idPrefix: string }> = ({
  active,
  idPrefix,
}) => (
  <svg
    viewBox="0 0 48 62"
    className="w-[34px] h-[44px] sm:w-[36px] sm:h-[46px] overflow-visible"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id={`${idPrefix}-well`} cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#090f1a" />
        <stop offset="70%" stopColor="#172233" />
        <stop offset="100%" stopColor="#3c4c63" />
      </radialGradient>
      <linearGradient id={`${idPrefix}-hex-top`} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="28%" stopColor="#d4dfec" />
        <stop offset="65%" stopColor="#8697ad" />
        <stop offset="100%" stopColor="#3a495e" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-hex-in`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#eef4fb" />
        <stop offset="50%" stopColor="#a9b8ca" />
        <stop offset="100%" stopColor="#56667c" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-collar`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#3c4b5e" />
        <stop offset="30%" stopColor="#e8f0f9" />
        <stop offset="55%" stopColor="#9aaac0" />
        <stop offset="80%" stopColor="#d6e2ef" />
        <stop offset="100%" stopColor="#283547" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-bat`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="26%" stopColor="#ffffff" />
        <stop offset="54%" stopColor="#cbd5e1" />
        <stop offset="82%" stopColor="#64748b" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
      <radialGradient id={`${idPrefix}-tip`} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="42%" stopColor="#d9e4f2" />
        <stop offset="78%" stopColor="#7b8ea6" />
        <stop offset="100%" stopColor="#253245" />
      </radialGradient>
      <linearGradient id={`${idPrefix}-champagne`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f0e4ca" />
        <stop offset="50%" stopColor="#b8a47e" />
        <stop offset="100%" stopColor="#5a4d36" />
      </linearGradient>
      <radialGradient id={`${idPrefix}-led-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#44e5ff" stopOpacity="0.65" />
        <stop offset="65%" stopColor="#27c7ff" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#27c7ff" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Top Pinpoint Recessed LED Status Jewel (y = 1.8..9.8 — strictly clear of upward bat tip y >= 14.5!) */}
    {active && <circle cx="24" cy="5.8" r="8.2" fill={`url(#${idPrefix}-led-glow)`} />}
    <circle cx="24" cy="5.8" r="4.0" fill="#121c2c" stroke="rgba(255,255,255,0.55)" strokeWidth="0.7" />
    <circle
      cx="24"
      cy="5.8"
      r="2.8"
      fill={active ? '#44e5ff' : '#334155'}
      stroke="#090f1a"
      strokeWidth="0.6"
    />
    {active && <circle cx="23.1" cy="4.9" r="1.0" fill="#ffffff" />}

    {/* Ambient Occlusion Cast Shadow beneath Hex Nut */}
    <ellipse cx="24" cy="36.8" rx="13.8" ry="12.5" fill="rgba(4,9,18,0.52)" />

    {/* Recessed Circular Bezel Washer */}
    <circle
      cx="24"
      cy="34.5"
      r="13.2"
      fill={`url(#${idPrefix}-well)`}
      stroke="rgba(255,255,255,0.58)"
      strokeWidth="0.9"
    />

    {/* Sculpted 3D Beveled Machined Hex Nut */}
    <polygon
      points="24,22.3 34.6,28.4 34.6,40.6 24,46.7 13.4,40.6 13.4,28.4"
      fill={`url(#${idPrefix}-hex-top)`}
      stroke="#141f30"
      strokeWidth="1.05"
    />
    <polygon
      points="24,24.5 32.7,29.5 32.7,39.5 24,44.5 15.3,39.5 15.3,29.5"
      fill={`url(#${idPrefix}-hex-in)`}
      stroke="rgba(255,255,255,0.45)"
      strokeWidth="0.6"
    />

    {/* Threaded Chrome Collar Bushing + Champagne Seating Ring */}
    <circle cx="24" cy="34.5" r="7.4" fill={`url(#${idPrefix}-collar)`} stroke="#1a2638" strokeWidth="0.9" />
    <circle cx="24" cy="34.5" r="5.7" fill="none" stroke={`url(#${idPrefix}-champagne)`} strokeWidth="1.15" />
    <circle cx="24" cy="34.5" r="4.6" fill="#070c16" />

    {/* Cast Shadow of Articulated Toggle Bat (shifts cleanly up/down with lever, zero clipping!) */}
    <ellipse
      cx="24"
      cy={active ? 26.5 : 44.5}
      rx="4.4"
      ry="6.0"
      fill="rgba(3,7,14,0.46)"
      style={{ transition: 'cy 185ms cubic-bezier(0.22, 1.22, 0.36, 1)' }}
    />

    {/* 3D Mirror-Chrome Tapered Toggle Bat Lever — UP tip y=14.5..23.1 (clears LED y<=9.8), DOWN tip y=45.9..54.5 (clears viewBox 62!) */}
    <g
      style={{
        transformOrigin: '24px 34.5px',
        transform: active ? 'scaleY(1)' : 'scaleY(-1)',
        transition: 'transform 185ms cubic-bezier(0.22, 1.24, 0.36, 1)',
      }}
    >
      {/* Champagne pivot neck collar */}
      <rect x="21.6" y="30.8" width="4.8" height="4.0" rx="1.1" fill={`url(#${idPrefix}-champagne)`} stroke="#1c1811" strokeWidth="0.7" />
      {/* Mirror-chrome tapered cylindrical shaft */}
      <path
        d="M21.6,31.6 L19.8,19.4 C19.8,16.4 28.2,16.4 28.2,19.4 L26.4,31.6 Z"
        fill={`url(#${idPrefix}-bat)`}
        stroke="#131e2e"
        strokeWidth="0.9"
      />
      {/* Sculpted spherical chrome bat tip dome */}
      <circle cx="24" cy="18.8" r="4.3" fill={`url(#${idPrefix}-tip)`} stroke="#162234" strokeWidth="0.75" />
      {/* Fixed specular glint on dome */}
      <ellipse cx="22.5" cy="17.5" rx="1.55" ry="1.1" fill="rgba(255,255,255,0.9)" />
    </g>
  </svg>
);

export const VerticalTogglePair: React.FC<VerticalTogglePairProps> = ({
  soloLabel,
  partyLabel,
  isParty,
  onSelect,
}) => {
  const renderToggle = (label: string, active: boolean, onClick: () => void, idPrefix: string) => (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-0 cursor-pointer group select-none"
      title={label}
      aria-pressed={active}
    >
      <span className="text-[10px] sm:text-[10.5px] font-black tracking-tight text-[#111c2d] leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
        {label}
      </span>
      <SculptedChromeToggleSvg active={active} idPrefix={idPrefix} />
    </button>
  );

  return (
    <div className="flex items-center gap-1 sm:gap-1.5 px-0.5 shrink-0">
      {renderToggle(soloLabel, !isParty, () => onSelect(false), 'tog-solo')}
      {renderToggle(partyLabel, isParty, () => onSelect(true), 'tog-party')}
    </div>
  );
};

/* ---------- 2. Sculpted 3D CNC Aluminum + Champagne Index Linear Slot Fader (Original / All / Cover) ---------- */
interface HorizontalSlotSliderProps {
  leftLabel: string;
  midLabel: string;
  rightLabel: string;
  value: 'original' | 'all' | 'cover' | 'ANY';
  onChange: (val: 'original' | 'all' | 'cover') => void;
}

export const HorizontalSlotSlider: React.FC<HorizontalSlotSliderProps> = ({
  leftLabel,
  midLabel,
  rightLabel,
  value,
  onChange,
}) => {
  const isAny = value === 'ANY';
  const posPct = value === 'original' ? 14 : value === 'cover' ? 86 : 50;

  return (
    <div className="flex flex-col gap-1 w-full">
      <div className="flex items-center justify-between text-[10px] sm:text-[10.5px] font-bold text-[#141f30] leading-none px-0.5 drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
        <button
          type="button"
          onClick={() => onChange('original')}
          className={`cursor-pointer whitespace-nowrap transition ${
            value === 'original'
              ? 'text-[#052942] font-black'
              : isAny
                ? 'text-[#3d4c61] opacity-70 hover:opacity-100'
                : 'text-[#1e2b3e] hover:text-black'
          }`}
        >
          {leftLabel}
        </button>
        <button
          type="button"
          onClick={() => onChange('all')}
          title={midLabel}
          className={`cursor-pointer whitespace-nowrap transition text-[9.5px] tracking-tight ${
            value === 'all' ? 'text-[#1e2b3e] font-black' : 'text-[#3d4c61] opacity-70 hover:opacity-100'
          }`}
        >
          {midLabel}
        </button>
        <button
          type="button"
          onClick={() => onChange('cover')}
          className={`cursor-pointer whitespace-nowrap transition ${
            value === 'cover'
              ? 'text-[#1c1e52] font-black'
              : isAny
                ? 'text-[#3d4c61] opacity-70 hover:opacity-100'
                : 'text-[#1e2b3e] hover:text-black'
          }`}
        >
          {rightLabel}
        </button>
      </div>

      <div className="relative h-7 flex items-center">
        {/* Calibrated 9-tick engraved ruler */}
        <div className="pointer-events-none absolute inset-x-[14%] top-0 flex justify-between items-end opacity-70">
          {Array.from({ length: 9 }).map((_, i) => (
            <span
              key={i}
              className={`w-px bg-slate-900 ${i === 0 || i === 4 || i === 8 ? 'h-[6px]' : 'h-[3.5px] opacity-65'}`}
            />
          ))}
        </div>

        {/* Deep CNC Machined Beveled Linear Track */}
        <div className="w-full h-[9px] rounded-full p-[1.5px] bg-gradient-to-b from-[#0d1522] to-[#3a4a60] shadow-[inset_0_2px_4px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.68)]">
          <div className="w-full h-full rounded-full bg-gradient-to-b from-[#050a12] via-[#0e1726] to-[#1d2a3d] shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.95)]" />
        </div>

        {/* Invisible 3-Stop Detent Click Zones */}
        <div className="absolute inset-0 grid grid-cols-3">
          <button type="button" onClick={() => onChange('original')} aria-label={leftLabel} className="cursor-pointer" />
          <button type="button" onClick={() => onChange('all')} aria-label={midLabel} className="cursor-pointer" />
          <button type="button" onClick={() => onChange('cover')} aria-label={rightLabel} className="cursor-pointer" />
        </div>

        {/* Sculpted 3D Brushed-Aluminum Fader Cap with Muted Champagne Center Ridge & Cast Shadow */}
        <div
          style={{
            left: `${posPct}%`,
            transition: 'left 210ms cubic-bezier(0.22, 1.18, 0.36, 1), opacity 180ms ease',
          }}
          className={`pointer-events-none absolute -translate-x-1/2 w-[18px] h-[25px] rounded-[3.5px] bg-gradient-to-b from-[#f8fafc] via-[#c1ccd9] to-[#637286] border border-[#172233] shadow-[0_5px_8px_rgba(4,9,18,0.68),0_1px_2px_rgba(0,0,0,0.5),inset_0_1.5px_1px_rgba(255,255,255,0.98),inset_0_-2px_2px_rgba(18,28,44,0.45)] flex flex-col items-center justify-center gap-[2.5px] ${
            isAny ? 'opacity-55 saturate-50' : ''
          }`}
        >
          <span className="w-[12px] h-[1px] bg-slate-700/80 shadow-[0_1px_0_rgba(255,255,255,0.7)]" />
          <span className="w-[12px] h-[2.5px] rounded-full bg-gradient-to-r from-[#877452] via-[#efe3c8] to-[#877452] border-[0.4px] border-[#3d3322]" />
          <span className="w-[12px] h-[1px] bg-slate-700/80 shadow-[0_1px_0_rgba(255,255,255,0.7)]" />
        </div>
      </div>
    </div>
  );
};

/* ---------- 2B. Sculpted 3D Continuous Analog Volume Fader (Quiz Console!) ---------- */
interface AnatomyVolumeFaderProps {
  value: number; // 0..100
  onChange: (val: number) => void;
  ariaLabel?: string;
}

export const AnatomyVolumeFader: React.FC<AnatomyVolumeFaderProps> = ({
  value,
  onChange,
  ariaLabel = 'Volume',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const pct = 8 + (clamped / 100) * 84;

  return (
    <div className="relative w-24 sm:w-28 h-[26px] flex items-center select-none">
      {/* Calibrated 9-tick etched scale */}
      <div className="pointer-events-none absolute inset-x-[8%] top-0 flex justify-between items-end opacity-65">
        {Array.from({ length: 9 }).map((_, i) => (
          <span
            key={i}
            className={`w-px bg-slate-900 ${i === 0 || i === 4 || i === 8 ? 'h-[4.5px]' : 'h-[2.5px] opacity-60'}`}
          />
        ))}
      </div>

      {/* Recessed Machined Slot */}
      <div className="w-full h-[8px] mt-[3px] rounded-full p-[1px] bg-gradient-to-b from-[#0c1420] to-[#39495f] shadow-[inset_0_2px_4px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.65)]">
        <div className="w-full h-full rounded-full bg-[#070d17] overflow-hidden">
          <div
            style={{ width: `${clamped}%` }}
            className="h-full bg-gradient-to-r from-[#1aa8da] to-[#5eeeff] opacity-80"
          />
        </div>
      </div>

      {/* Sculpted 3D Brushed-Aluminum Volume Cap */}
      <div
        style={{ left: `${pct}%` }}
        className="pointer-events-none absolute top-[5px] -translate-x-1/2 w-[15px] h-[20px] rounded-[3px] bg-gradient-to-b from-[#f8fafc] via-[#c1ccd9] to-[#637286] border border-[#172233] shadow-[0_3px_6px_rgba(4,9,18,0.65),inset_0_1px_1px_rgba(255,255,255,0.95)] flex flex-col items-center justify-center gap-[2px]"
      >
        <span className="w-[9px] h-[1px] bg-slate-700/80" />
        <span className="w-[9px] h-[2px] rounded-full bg-gradient-to-r from-[#877452] via-[#efe3c8] to-[#877452]" />
        <span className="w-[9px] h-[1px] bg-slate-700/80" />
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={clamped}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  );
};

/* ---------- 2C. Concept 1 Large Sculpted Studio-Lit Standby Master Volume Fader (0–100%, default 60%) ---------- */
interface StandbyVolumeFaderProps {
  value: number; // 0..100
  isMuted: boolean;
  label: string;
  onChange: (val: number) => void;
  onToggleMute: () => void;
}

export const StandbyVolumeFader: React.FC<StandbyVolumeFaderProps> = ({
  value,
  isMuted,
  label,
  onChange,
  onToggleMute,
}) => {
  const effective = isMuted ? 0 : Math.max(0, Math.min(100, value));
  const pct = 6 + (effective / 100) * 88;
  const presets = [0, 25, 60, 100];

  return (
    <div className="w-full rounded-[9px] bg-gradient-to-b from-[#0b1322] via-[#101c31] to-[#08101e] border border-slate-600/85 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.58)] px-3.5 py-2.5 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="hw-key-slot shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="hw-key p-1.5 rounded-[5px] cursor-pointer"
            >
              {isMuted || effective === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-700" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#0369a1]" />
              )}
            </button>
          </div>
          <span className="text-[11px] font-black tracking-wider text-sky-100 uppercase truncate">
            {label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-1">
            {presets.map((p) => {
              const active = !isMuted && Math.abs(value - p) <= 2;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChange(p)}
                  className={`px-1.5 py-[2px] rounded-[4px] font-mono text-[9.5px] font-black transition cursor-pointer ${
                    active
                      ? 'bg-[#27c7ff]/25 text-[#6ee7ff] border border-[#38e2ff]/70'
                      : 'bg-slate-800/80 text-slate-400 border border-slate-700/80 hover:text-white'
                  }`}
                >
                  {p}%
                </button>
              );
            })}
          </div>
          <span className="min-w-[44px] text-right font-mono text-sm font-black text-[#6ee7ff] tabular-nums drop-shadow-[0_0_8px_rgba(56,226,255,0.45)]">
            {effective}%
          </span>
        </div>
      </div>

      {/* Wide Calibrated Machined Track + Sculpted 3D Brushed-Aluminum Cap */}
      <div className="relative h-8 flex items-center select-none">
        {/* 11-tick calibrated studio ruler */}
        <div className="pointer-events-none absolute inset-x-[6%] top-0 flex justify-between items-end opacity-75">
          {Array.from({ length: 11 }).map((_, i) => (
            <span
              key={i}
              className={`w-px ${
                i === 0 || i === 5 || i === 6 || i === 10
                  ? 'h-[6px] bg-sky-300/80'
                  : 'h-[3.5px] bg-slate-500/70'
              }`}
            />
          ))}
        </div>

        {/* Recessed CNC Linear Fader Well */}
        <div className="w-full h-[10px] mt-[4px] rounded-full p-[1.5px] bg-gradient-to-b from-[#04070e] to-[#2e3d54] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.22)]">
          <div className="w-full h-full rounded-full bg-[#060b14] overflow-hidden">
            <div
              style={{ width: `${effective}%` }}
              className="h-full bg-gradient-to-r from-[#1aa8da] via-[#38e2ff] to-[#8ea4ff] shadow-[0_0_10px_rgba(56,226,255,0.6)] transition-[width] duration-75"
            />
          </div>
        </div>

        {/* Sculpted 3D Brushed-Aluminum Fader Cap with Champagne Index Ridge */}
        <div
          style={{ left: `${pct}%` }}
          className="pointer-events-none absolute top-[5px] -translate-x-1/2 w-[22px] h-[25px] rounded-[4px] bg-gradient-to-b from-[#f8fafc] via-[#c1ccd9] to-[#637286] border border-[#0f172a] shadow-[0_5px_10px_rgba(0,0,0,0.8),inset_0_1.5px_1px_rgba(255,255,255,0.98)] flex flex-col items-center justify-center gap-[2.5px]"
        >
          <span className="w-[14px] h-[1px] bg-slate-700/85" />
          <span className="w-[14px] h-[2.5px] rounded-full bg-gradient-to-r from-[#877452] via-[#efe3c8] to-[#877452] border-[0.4px] border-[#3d3322]" />
          <span className="w-[14px] h-[1px] bg-slate-700/85" />
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={effective}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
};

/* ---------- 3. Sculpted 3D Domed Chrome Collab Push-Button + Pinpoint LED ---------- */
interface IntegratedCollabButtonProps {
  label: string;
  title?: string;
  checked: boolean;
  indeterminate?: boolean;
  onToggle: () => void;
}

export const IntegratedCollabButton: React.FC<IntegratedCollabButtonProps> = ({
  label,
  title,
  checked,
  indeterminate = false,
  onToggle,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={indeterminate ? 'mixed' : checked}
    onClick={onToggle}
    title={title || label}
    className="flex flex-col items-center justify-center gap-1 cursor-pointer group select-none"
  >
    <span
      className={`text-[10px] sm:text-[10.5px] font-bold leading-none whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,255,255,0.48)] ${
        indeterminate ? 'text-[#33445a]' : 'text-[#141f30]'
      }`}
    >
      {label}
    </span>
    <div className="flex items-center gap-1.5">
      <span
        className={`w-[7.5px] h-[7.5px] rounded-full border border-slate-900 transition-all duration-200 ${
          checked
            ? 'bg-[#56ebff] shadow-[0_0_8px_#27c7ff,inset_0_1px_1px_#ffffff]'
            : indeterminate
              ? 'bg-amber-300/75 shadow-[0_0_6px_rgba(251,191,36,0.55)]'
              : 'bg-slate-700/80 shadow-inner'
        }`}
      />
      {/* Deep CNC Machined Socket + Tactile 3D Domed Plunger Cap */}
      <span className="cnc-round-btn-well w-[28px] h-[28px] rounded-full p-[3px] flex items-center justify-center">
        <span
          className={`cnc-round-btn-cap w-full h-full rounded-full relative flex items-center justify-center ${
            checked
              ? 'cnc-round-btn-cap-active'
              : indeterminate
                ? 'opacity-70 group-hover:brightness-106'
                : 'group-hover:brightness-106'
          }`}
        >
          {/* Specular top crescent highlight on domed chrome cap */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] inset-x-[4px] h-[42%] rounded-full bg-gradient-to-b from-white/75 to-transparent"
          />
        </span>
      </span>
    </div>
  </button>
);

/* ---------- 4. Studio-Lit Fixed-Light 3D 36-Tooth Knurled Metallic Rotary Knob + CNC 1-Click Detent Popover ---------- */
interface PrecisionRotaryKnobProps {
  label: string;
  options: { value: string; label: string; shortLabel?: string }[];
  value: string;
  onChange: (val: string) => void;
  startAngle?: number;
  dimWhenValue?: string;
}

export const PrecisionRotaryKnob: React.FC<PrecisionRotaryKnobProps> = ({
  label,
  options,
  value,
  onChange,
  startAngle = -115,
  dimWhenValue,
}) => {
  const idx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const count = Math.max(1, options.length);
  const span = Math.min(230, Math.max(120, (count - 1) * 45));
  const angle = count === 1 ? 0 : startAngle + (idx / (count - 1)) * span;
  const activeOption = options[idx];
  const activeDisplay = activeOption?.shortLabel || activeOption?.label || '';
  const isDimmed = dimWhenValue !== undefined && value === dimWhenValue;

  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; placeBelow: boolean }>({
    top: 0,
    left: 0,
    placeBelow: false,
  });

  const updatePopoverPosition = () => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedWidth = options.length > 6 ? 276 : Math.min(340, Math.max(210, options.length * 64 + 24));
    const half = estimatedWidth / 2;
    const rawCenter = rect.left + rect.width / 2;
    const clampedCenter = Math.max(half + 10, Math.min(window.innerWidth - half - 10, rawCenter));
    const placeBelow = rect.top < 150;
    setCoords({
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      left: clampedCenter,
      placeBelow,
    });
  };

  const toggleOpen = () => {
    if (!open) {
      updatePopoverPosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        anchorRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => updatePopoverPosition();
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    window.addEventListener('scroll', onScrollOrResize, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, { capture: true });
    };
  }, [open, options.length]);

  const uid = React.useId().replace(/:/g, '');
  const isDenseList = options.length > 6;

  return (
    <div ref={anchorRef} className="flex flex-col items-center gap-[2.5px] min-w-0 relative">
      <div className="relative w-[54px] h-[54px] sm:w-[56px] sm:h-[56px] flex items-center justify-center shrink-0">
        {/* Calibrated 13-tick radial detent scale */}
        <svg viewBox="0 0 68 68" className="absolute inset-0 w-full h-full pointer-events-none">
          {Array.from({ length: 13 }).map((_, i) => {
            const deg = -135 + (i / 12) * 270;
            const rad = ((deg - 90) * Math.PI) / 180;
            const isMajor = i === 0 || i === 6 || i === 12;
            const isNearActive = Math.abs(deg - angle) < 16;
            const x1 = 34 + Math.cos(rad) * (isMajor ? 26.2 : 27.4);
            const y1 = 34 + Math.sin(rad) * (isMajor ? 26.2 : 27.4);
            const x2 = 34 + Math.cos(rad) * 32.2;
            const y2 = 34 + Math.sin(rad) * 32.2;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isNearActive ? (isDimmed ? '#64748b' : '#0284c7') : isMajor ? '#0f172a' : '#2f3d50'}
                strokeWidth={isNearActive ? 2.2 : isMajor ? 1.7 : 1.1}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Sculpted Studio-Lit 3D Metallic Knurled Drum (Click opens CNC 1-Click Detent Dial Popover!) */}
        <button
          type="button"
          onClick={toggleOpen}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`${label}: ${activeOption?.label || ''}`}
          title={`${label}: ${activeOption?.label || ''}`}
          className={`relative w-[42px] h-[42px] sm:w-[44px] sm:h-[44px] rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform duration-100 ${
            open ? 'ring-2 ring-[#38e2ff] ring-offset-1 ring-offset-[#101c2e]' : ''
          }`}
        >
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible" aria-hidden="true">
            <defs>
              {/* Fixed-light metallic drum body gradient */}
              <linearGradient id={`kn-rim-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#d8e3f0" />
                <stop offset="28%" stopColor="#4c5c72" />
                <stop offset="70%" stopColor="#17202e" />
                <stop offset="100%" stopColor="#090e17" />
              </linearGradient>
              {/* Fixed-light muted champagne chamfer bevel */}
              <linearGradient id={`kn-ch-${uid}`} x1="25%" y1="0%" x2="75%" y2="100%">
                <stop offset="0%" stopColor="#f3e9d2" />
                <stop offset="45%" stopColor="#b8a47e" />
                <stop offset="100%" stopColor="#4f432e" />
              </linearGradient>
              {/* Fixed-light brushed gunmetal-steel top face */}
              <radialGradient id={`kn-cap-${uid}`} cx="38%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#72849c" />
                <stop offset="38%" stopColor="#324156" />
                <stop offset="78%" stopColor="#192333" />
                <stop offset="100%" stopColor="#0d141f" />
              </radialGradient>
              {/* Fixed overhead studio crescent glare (NEVER rotates!) */}
              <linearGradient id={`kn-sheen-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
                <stop offset="42%" stopColor="rgba(255,255,255,0.06)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.42)" />
              </linearGradient>
            </defs>

            {/* 1. Stationary Deep Directional Cast Shadow */}
            <ellipse cx="32" cy="36.5" rx="26.5" ry="25.5" fill="rgba(4,9,18,0.68)" />

            {/* 2. Stationary Machined Base Collar Ring */}
            <circle cx="32" cy="32" r="28" fill="#182334" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />

            {/* 3. ROTATING 36-Tooth Knurled Rim & Pointer Indicator (physically turns!) */}
            <g
              style={{
                transformOrigin: '32px 32px',
                transform: `rotate(${angle}deg)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1.18, 0.36, 1)',
              }}
            >
              <circle cx="32" cy="32" r="26.2" fill={`url(#kn-rim-${uid})`} stroke="#0a1019" strokeWidth="1" />
              {Array.from({ length: 36 }).map((_, t) => {
                const a = (t * 10 * Math.PI) / 180;
                const x1 = 32 + Math.cos(a) * 21.8;
                const y1 = 32 + Math.sin(a) * 21.8;
                const x2 = 32 + Math.cos(a) * 26.0;
                const y2 = 32 + Math.sin(a) * 26.0;
                return (
                  <line
                    key={t}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={t % 2 === 0 ? 'rgba(235,245,255,0.42)' : 'rgba(5,9,16,0.75)'}
                    strokeWidth="1.25"
                  />
                );
              })}
            </g>

            {/* 4. FIXED-LIGHT Muted Champagne Chamfer Ring + Brushed Gunmetal Cap (overhead light stays locked!) */}
            <circle cx="32" cy="32" r="21.6" fill={`url(#kn-ch-${uid})`} stroke="#141c28" strokeWidth="0.9" />
            <circle cx="32" cy="32" r="19.2" fill={`url(#kn-cap-${uid})`} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
            {/* Concentric micro-lathe turned rings on top cap */}
            <circle cx="32" cy="32" r="14.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
            <circle cx="32" cy="32" r="9.5" fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="0.7" />
            <circle cx="32" cy="32" r="19.0" fill={`url(#kn-sheen-${uid})`} />

            {/* 5. ROTATING Engraved Luminous White Pointer Bar */}
            <g
              style={{
                transformOrigin: '32px 32px',
                transform: `rotate(${angle}deg)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1.18, 0.36, 1)',
              }}
            >
              <rect
                x="30.2"
                y="14.2"
                width="3.6"
                height="11.5"
                rx="1.5"
                fill="#f8fafc"
                stroke="#09111d"
                strokeWidth="0.85"
              />
            </g>
          </svg>
        </button>
      </div>

      {/* Riveted Aluminum Nameplate */}
      <div className="knob-nameplate w-full max-w-[68px] h-[16px] rounded-[3px] flex items-center justify-between px-1">
        <span className="w-[2.5px] h-[2.5px] rounded-full bg-slate-800/80 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] shrink-0" />
        <span className="text-[9.5px] sm:text-[10px] font-black text-[#121d2e] leading-none tracking-tight truncate">
          {label}
        </span>
        <span className="w-[2.5px] h-[2.5px] rounded-full bg-slate-800/80 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] shrink-0" />
      </div>

      {/* Dark Micro-LED Readout Button (Opens exact same CNC Click-Dial Popover!) */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${activeOption?.label || ''}`}
        className={`relative w-full max-w-[68px] h-[17px] rounded-[3px] bg-[#141e2f] border shadow-[inset_0_1px_3px_rgba(0,0,0,0.88),0_1px_0_rgba(255,255,255,0.48)] flex items-center justify-center overflow-hidden px-1 cursor-pointer transition ${
          open ? 'border-[#38e2ff] shadow-[0_0_8px_rgba(56,226,255,0.45)]' : 'border-slate-700/90 hover:border-sky-400/80'
        }`}
      >
        <span
          className={`text-[8.5px] font-bold tracking-tight leading-tight whitespace-nowrap truncate max-w-full ${
            isDimmed ? 'text-slate-400' : 'text-[#8eeaff]'
          }`}
        >
          {activeDisplay}
        </span>
      </button>

      {/* Concept 2 Dark-Metal CNC Detent Click-Dial Popover (Portaled to body -> ZERO cabinet clipping!) */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            aria-label={label}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transform: coords.placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
              zIndex: 80,
            }}
            className={`rounded-[10px] bg-gradient-to-b from-[#172338] via-[#0e1727] to-[#080e1a] border border-[#5eeeff]/55 shadow-[0_18px_40px_rgba(0,0,0,0.92),0_0_20px_rgba(39,199,255,0.22),inset_0_1px_0_rgba(255,255,255,0.22)] p-2 ${
              isDenseList ? 'w-[276px]' : 'max-w-[92vw]'
            }`}
          >
            {/* 4 Micro-Rivets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-[5px] left-[5px] w-[4px] h-[4px] rounded-full bg-slate-500 border border-slate-950" />
            <span aria-hidden="true" className="pointer-events-none absolute top-[5px] right-[5px] w-[4px] h-[4px] rounded-full bg-slate-500 border border-slate-950" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[5px] left-[5px] w-[4px] h-[4px] rounded-full bg-slate-500 border border-slate-950" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[5px] right-[5px] w-[4px] h-[4px] rounded-full bg-slate-500 border border-slate-950" />

            <div className="flex items-center justify-between gap-2 px-2 pb-1.5 mb-1.5 border-b border-slate-700/75">
              <div className="flex items-center gap-1.5">
                <span className="w-[5px] h-[5px] rounded-full bg-[#38e2ff] shadow-[0_0_6px_#38e2ff]" />
                <span className="text-[10.5px] font-black tracking-wider text-[#b9f1ff] uppercase">
                  {label}
                </span>
              </div>
              <span className="text-[9.5px] font-mono text-slate-400">
                {activeOption?.shortLabel || activeOption?.label}
              </span>
            </div>

            <div
              className={
                isDenseList
                  ? 'grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto jb-scroll pr-0.5'
                  : 'flex flex-wrap items-center justify-center gap-1.5'
              }
            >
              {options.map((o) => {
                const isSelected = o.value === value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-[6px] text-[11.5px] font-black transition cursor-pointer whitespace-nowrap text-center ${
                      isDenseList ? 'truncate text-left' : ''
                    } ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#5ce6ff] to-[#1aa8e0] text-[#051829] border border-white/80 shadow-[0_0_12px_rgba(56,226,255,0.6),inset_0_1px_0_rgba(255,255,255,0.9)]'
                        : 'bg-gradient-to-b from-[#1e2c42] to-[#131d2e] text-slate-100 border border-slate-600/80 hover:border-sky-400/80 hover:text-white'
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
