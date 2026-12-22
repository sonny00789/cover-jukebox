/*
 * B-Version Modern Digital Hi-Fi Audio Player Deck
 * Styled directly after BeatSpectrumMonitor (.ai-glass-monitor):
 *  - Brushed-silver 1.5px metallic bevel + deep midnight-navy glass + inner cyan rim glow
 *  - ZERO extra version tags/badges, ZERO backdrop-blur (locked 60/120fps scrolling)
 *  - Full song metadata (JP title + Artist + Year) ALWAYS shown before & after answering
 *  - Keeps original portaled CNC dark-metal 4-rivet dropdown popovers for Unit / Year
 *  - Covers EVERY B-version bay: Guide, Setup, Quiz Telemetry/Cue/Options, Party Room, Result Setlist, and Leaderboard!
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Crown,
  Disc3,
  QrCode,
  RotateCcw,
  Share2,
  SkipForward,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AnswerRecord,
  BranchKey,
  CoverSong,
  CoverTalent,
  GameSettings,
  PlayOffsetMode,
  QuizQuestion,
  SongTypeFilter,
} from '../types';
import type { UiLang, UiStrings } from '../i18n';
import { localizeDisplayTalent } from '../i18n';
import { getCleanJpTitle } from './SplitFlapDrum';
import { AnatomyVinylChanger } from './AnatomyVinylChanger';
import type { LeaderboardEntry, LeaderboardFilterQuery } from '../leaderboardClient';
import type { PartyStandingEntry } from '../utils/resultCardCanvas';

export interface SelectOption {
  value: string;
  label: string;
  shortLabel?: string;
}

/* ---------- 1. Original Styled Portaled CNC Dark-Metal 4-Rivet Dropdown ---------- */
interface OriginalStyleDropdownProps {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (val: string) => void;
  compact?: boolean;
  dimWhenValue?: string;
}

export const OriginalStyleDropdown: React.FC<OriginalStyleDropdownProps> = ({
  label,
  options,
  value,
  onChange,
  compact = false,
  dimWhenValue,
}) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; placeBelow: boolean }>({
    top: 0,
    left: 0,
    placeBelow: false,
  });

  const activeOption = options.find((o) => o.value === value) || options[0];
  const displayValue = activeOption?.shortLabel || activeOption?.label || '';
  const isDenseList = options.length > 6;
  const isDimmed = dimWhenValue !== undefined && value === dimWhenValue;

  const updatePopoverPosition = () => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedWidth = isDenseList ? 276 : Math.min(340, Math.max(210, options.length * 64 + 24));
    const half = estimatedWidth / 2;
    const rawCenter = rect.left + rect.width / 2;
    const clampedCenter = Math.max(half + 10, Math.min(window.innerWidth - half - 10, rawCenter));
    const placeBelow = rect.top < 170;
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
      if (anchorRef.current?.contains(target) || popoverRef.current?.contains(target)) {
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

  return (
    <div ref={anchorRef} className="relative min-w-0 flex flex-col gap-1">
      <span className="text-[9.5px] font-bold tracking-wider uppercase text-sky-200/75 leading-none truncate">
        {label}
      </span>
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${activeOption?.label || ''}`}
        className={`w-full ${
          compact ? 'h-[28px]' : 'h-[30px]'
        } rounded-[6px] bg-slate-950/75 border px-2 flex items-center justify-between gap-1 cursor-pointer transition min-w-0 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.8)] ${
          open
            ? 'border-[#38e2ff] shadow-[0_0_10px_rgba(56,226,255,0.3)]'
            : 'border-sky-400/30 hover:border-sky-300/75'
        }`}
      >
        <span className={`text-[11px] font-bold truncate ${isDimmed ? 'text-slate-400' : 'text-[#c6f3ff]'}`}>
          {displayValue}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-sky-300/70 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#5ce6ff]' : ''
          }`}
        />
      </button>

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

/* ---------- 2. B-Version Top-Right Playing Telemetry Bar (Fills the blank gap cleanly between Clock & Spectrum!) ---------- */
interface DigitalQuizTelemetryBarProps {
  t: UiStrings;
  isPlaying: boolean;
  isBuffering: boolean;
  isRevealed: boolean;
  clipStages: readonly { sec: number; points: number }[];
  clipStage: number;
  combo: number;
  cueLabel: string | null;
}

export const DigitalQuizTelemetryBar: React.FC<DigitalQuizTelemetryBarProps> = ({
  t,
  isPlaying,
  isBuffering,
  isRevealed,
  clipStages,
  clipStage,
  combo,
  cueLabel,
}) => {
  const statusText = isRevealed
    ? t.telemetryRevealedLabel
    : isBuffering
      ? t.telemetryBufferingLabel
      : isPlaying
        ? t.telemetryLiveLabel
        : t.telemetryReadyLabel;

  return (
    <div className="ai-glass-monitor rounded-[8px] px-2 py-1.5 h-[38px] sm:h-[40px] flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 min-w-0">
        <span
          className={`w-[7px] h-[7px] rounded-full shrink-0 ${
            isRevealed
              ? 'bg-emerald-400 shadow-[0_0_7px_#34d399]'
              : isPlaying
                ? 'bg-[#38e2ff] shadow-[0_0_8px_#38e2ff] animate-pulse'
                : 'bg-slate-500'
          }`}
        />
        <span className="font-mono text-[10px] font-black tracking-wider text-[#8eeeff] uppercase whitespace-nowrap">
          {statusText}
        </span>
        {cueLabel && (
          <span className="hidden sm:inline font-mono text-[9.5px] font-bold text-slate-300/85 whitespace-nowrap">
            · {cueLabel}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {clipStages.map((st, idx) => {
          const active = idx === clipStage;
          const passed = idx < clipStage;
          return (
            <span
              key={st.sec}
              className={`px-1.5 py-[2px] rounded-[4px] font-mono text-[9.5px] font-black tabular-nums border whitespace-nowrap ${
                active
                  ? 'bg-[#123354] border-[#38e2ff]/70 text-[#8eeeff] shadow-[0_0_8px_rgba(39,199,255,0.28)]'
                  : passed
                    ? 'bg-slate-900/70 border-sky-400/25 text-sky-300/65'
                    : 'bg-slate-950/60 border-slate-700/50 text-slate-500'
              }`}
            >
              {st.sec}s · +{st.points}
            </span>
          );
        })}
        {combo >= 2 && (
          <span className="px-1.5 py-[2px] rounded-[4px] bg-amber-500/20 border border-amber-400/60 font-mono text-[9.5px] font-black text-amber-300 whitespace-nowrap">
            ×{combo}
          </span>
        )}
      </div>
    </div>
  );
};

/* ---------- 3. B-VERSION STATE 01: MERGED GAMEPLAY GUIDE + VOLUME + ENTRY ---------- */
interface DigitalGuideDeckProps {
  t: UiStrings;
  visualPlaying: boolean;
  volume: number;
  isMuted: boolean;
  onChangeVolume: (v: number) => void;
  onToggleMute: () => void;
  onEnterSetup: () => void;
}

export const DigitalGuideDeck: React.FC<DigitalGuideDeckProps> = ({
  t,
  visualPlaying,
  volume,
  isMuted,
  onChangeVolume,
  onToggleMute,
  onEnterSetup,
}) => {
  const effectiveVol = isMuted ? 0 : volume;
  const scoreCells = [
    { label: t.rulesModal.stage1Label, val: '+20', tone: 'text-[#5ce6ff] border-[#38e2ff]/45 bg-[#0b2338]/85', mobileSpan: '' },
    { label: t.rulesModal.stage3Label, val: '+10', tone: 'text-[#a5b4fc] border-indigo-400/45 bg-[#151b3d]/85', mobileSpan: '' },
    { label: t.rulesModal.stage5Label, val: '+3', tone: 'text-slate-200 border-sky-400/25 bg-[#0f1b2e]/85', mobileSpan: '' },
    { label: t.rulesModal.skipLabel, val: '-5', tone: 'text-amber-300 border-amber-400/45 bg-[#231b0e]/85', mobileSpan: '' },
    {
      label: t.guideWrongCellLabel,
      val: '-10',
      tone: 'text-rose-300 border-rose-400/45 bg-[#29111b]/85',
      mobileSpan: 'col-span-2 sm:col-span-1',
    },
  ];

  return (
    <div data-tour="setup-deck" className="digital-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
      {/* Header Bar (100% full width — ZERO extra badges, ZERO text truncation!) */}
      <div className="px-3.5 py-2 flex items-center gap-2 shrink-0">
        <span
          className={`w-[7px] h-[7px] rounded-full shrink-0 ${
            visualPlaying
              ? 'bg-[#38e2ff] shadow-[0_0_8px_#38e2ff] animate-pulse'
              : 'bg-slate-600'
          }`}
        />
        <span className="text-[11.5px] sm:text-[12px] font-black tracking-wide text-[#e8f4ff] leading-tight">
          {t.guideIntroTagline}
        </span>
      </div>

      <div className="digital-divider" />

      {/* Center Content: Flow + 5-Cell Scoring + Digital Master Volume */}
      <div data-tour="guide-scoring" className="flex-1 px-3 py-2 flex flex-col justify-between gap-2 min-h-0">
        <div className="digital-well rounded-[7px] px-3 py-2 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[10px] font-black tracking-wider uppercase text-[#66e5ff]">
              {t.rulesModal.flowHeading}
            </span>
            <span className="text-[9.5px] font-mono font-bold text-sky-200/75">
              {t.rulesModal.scoringHeading}
            </span>
          </div>
          <p className="text-[11px] sm:text-[11.5px] text-slate-100/95 leading-snug">
            {t.rulesModal.flowStep1} {t.rulesModal.flowStep2}
          </p>
          <p className="text-[10px] text-sky-200/75 leading-snug">
            {t.guideTapDiscTip}
          </p>
        </div>

        {/* 5-Cell Scoring Matrix */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          {scoreCells.map((cell) => (
            <div
              key={cell.label}
              className={`rounded-[6px] border px-1.5 py-1.5 flex flex-col items-center justify-center text-center min-w-0 ${cell.tone} ${cell.mobileSpan}`}
            >
              <span className="text-[9.5px] font-bold opacity-95 leading-tight whitespace-nowrap">
                {cell.label}
              </span>
              <span className="font-mono text-[12.5px] sm:text-[13px] font-black tabular-nums leading-tight mt-0.5">
                {cell.val}
              </span>
            </div>
          ))}
        </div>

        {/* Digital Master Volume Bar (60% Default + Mute + Quick Taps) */}
        <div className="digital-well rounded-[7px] px-2.5 py-1.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="digital-secondary-btn w-[28px] h-[26px] rounded-[5px] flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isMuted || effectiveVol === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-300" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#5ce6ff]" />
            )}
          </button>
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-sky-200/80">{t.guideVolumeShort}</span>
              <span className="font-mono font-black text-[#6ee7ff] tabular-nums">
                {effectiveVol}%
              </span>
            </div>
            <div className="relative h-3 flex items-center">
              <div className="w-full h-[5px] rounded-full bg-slate-950 border border-sky-400/25 overflow-hidden">
                <div
                  style={{ width: `${effectiveVol}%` }}
                  className="h-full bg-gradient-to-r from-[#22d3ee] to-[#6366f1]"
                />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={effectiveVol}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                aria-label={t.previewVolumeLabel}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            {[25, 60, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeVolume(preset)}
                className={`px-1.5 py-0.5 rounded-[4px] font-mono text-[9.5px] font-bold cursor-pointer transition ${
                  effectiveVol === preset
                    ? 'bg-[#173552] text-[#6ee7ff] border border-[#38e2ff]/60'
                    : 'bg-slate-950/70 text-slate-400 border border-slate-700/60 hover:text-slate-200'
                }`}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="digital-divider" />

      {/* Sole High-Contrast Primary CTA */}
      <div data-tour="guide-enter" className="px-3 py-2.5 shrink-0">
        <button
          type="button"
          onClick={onEnterSetup}
          className="digital-primary-btn w-full h-[46px] px-4 rounded-[7px] text-[15px] sm:text-[16px] font-black tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{t.enterMainMenuBtn}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
};

/* ---------- 4. B-VERSION STATE 02: MODERN DIGITAL SETUP CONSOLE ---------- */
interface DigitalSetupDeckProps {
  t: UiStrings;
  uiLang: UiLang;
  playMode: 'solo' | 'party';
  setPlayMode: (m: 'solo' | 'party') => void;
  settings: GameSettings;
  setSettings: React.Dispatch<React.SetStateAction<GameSettings>>;
  selectedTalentObj: CoverTalent | null;
  onOpenTalentPicker: () => void;
  genOptions: SelectOption[];
  countOptions: SelectOption[];
  timeOptions: SelectOption[];
  yearOptions: SelectOption[];
  offsetOptions: SelectOption[];
  filteredCount: number;
  onStartSolo: () => void;
  playerName: string;
  setPlayerName: (v: string) => void;
  updatePartyMaxPlayers: (delta: number) => void;
  onCreateRoom: () => void;
  joinCodeInput: string;
  setJoinCodeInput: (v: string) => void;
  onJoinRoom: () => void;
}

export const DigitalSetupDeck: React.FC<DigitalSetupDeckProps> = ({
  t,
  uiLang,
  playMode,
  setPlayMode,
  settings,
  setSettings,
  selectedTalentObj,
  onOpenTalentPicker,
  genOptions,
  countOptions,
  timeOptions,
  yearOptions,
  offsetOptions,
  filteredCount,
  onStartSolo,
  playerName,
  setPlayerName,
  updatePartyMaxPlayers,
  onCreateRoom,
  joinCodeInput,
  setJoinCodeInput,
  onJoinRoom,
}) => {
  const brandItems = [
    {
      key: 'ALL' as BranchKey,
      line1: 'hololive',
      line2: 'production',
      tone: 'cyan',
      icon: '/brand/icon-holopro.svg',
      alt: 'hololive production',
    },
    {
      key: 'hololive' as BranchKey,
      line1: 'hololive',
      line2: '',
      tone: 'cyan',
      icon: '/brand/icon-hololive.svg',
      alt: 'hololive',
    },
    {
      key: 'HOLOSTARS' as BranchKey,
      line1: 'HOLOSTARS',
      line2: '',
      tone: 'indigo',
      icon: '/brand/icon-holostars.svg',
      alt: 'HOLOSTARS',
    },
  ] as const;

  const songTypeItems: { val: SongTypeFilter; label: string }[] = [
    { val: 'original', label: 'Original' },
    { val: 'all', label: 'All' },
    { val: 'cover', label: 'Cover' },
  ];

  return (
    <div data-tour="setup-deck" className="digital-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
      {/* ROW 1: Mode Switcher (Solo / Party) + 3 Official Brand Tabs (Full width on mobile -> ZERO HOLOSTARS ellipsis!) */}
      <div
        data-tour="mode-brand"
        className="px-2.5 sm:px-3 py-2 flex flex-col sm:flex-row sm:items-center gap-1.5 shrink-0"
      >
        <div
          className="digital-seg-tray grid grid-cols-2 sm:inline-flex items-center gap-0.5 shrink-0"
          role="group"
          aria-label={t.digitalModeLabel}
        >
          <button
            type="button"
            onClick={() => setPlayMode('solo')}
            className={`px-2.5 py-1 text-[10.5px] font-black cursor-pointer whitespace-nowrap ${
              playMode === 'solo' ? 'digital-seg-btn-active' : 'digital-seg-btn'
            }`}
          >
            Solo
          </button>
          <button
            type="button"
            onClick={() => setPlayMode('party')}
            className={`px-2.5 py-1 text-[10.5px] font-black cursor-pointer whitespace-nowrap ${
              playMode === 'party' ? 'digital-seg-btn-indigo-active' : 'digital-seg-btn'
            }`}
          >
            Party
          </button>
        </div>

        <div
          className="digital-seg-tray flex-1 min-w-0 grid grid-cols-3 gap-0.5"
          role="group"
          aria-label={t.digitalBrandLabel}
        >
          {brandItems.map((b) => {
            const active = settings.branch === b.key;
            return (
              <button
                key={b.key}
                type="button"
                onClick={() =>
                  setSettings((s) => ({
                    ...s,
                    branch: b.key,
                    genFilter: '',
                    talentFilter: '',
                  }))
                }
                className={`px-1 py-1 flex items-center justify-center gap-1 min-w-0 cursor-pointer ${
                  active
                    ? b.tone === 'indigo'
                      ? 'digital-seg-btn-indigo-active'
                      : 'digital-seg-btn-active'
                    : 'digital-seg-btn'
                }`}
              >
                <span className="w-[14px] h-[14px] sm:w-[16px] sm:h-[16px] rounded-[3px] bg-white/95 p-[1.5px] flex items-center justify-center shrink-0">
                  <img src={b.icon} alt={b.alt} className="w-full h-full object-contain" draggable={false} />
                </span>
                <span className="flex flex-col items-start text-left min-w-0 leading-none">
                  <span className="text-[9px] sm:text-[10.5px] font-black tracking-tighter sm:tracking-normal whitespace-nowrap">
                    {b.line1}
                  </span>
                  {b.line2 && (
                    <span className="text-[7px] sm:text-[7.5px] font-bold opacity-85 leading-none mt-[1px] whitespace-nowrap">
                      {b.line2}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="digital-divider" />

      {/* ROW 2: Song Type + Collab Switch + Original-Style Unit Dropdown + Original-Style Oshi Trigger */}
      <div
        data-tour="filters"
        className="px-2.5 sm:px-3 py-2 grid grid-cols-12 gap-1.5 sm:gap-2 items-end shrink-0"
      >
        <div className="col-span-7 sm:col-span-4 flex flex-col gap-1 min-w-0">
          <span className="text-[9.5px] font-bold tracking-wider uppercase text-sky-200/75 leading-none">
            {t.digitalTypeLabel}
          </span>
          <div className="digital-seg-tray grid grid-cols-3 gap-0.5 h-[28px]">
            {songTypeItems.map((it) => (
              <button
                key={it.val}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, songType: it.val }))}
                className={`text-[10px] font-black cursor-pointer px-0.5 whitespace-nowrap ${
                  settings.songType === it.val ? 'digital-seg-btn-active' : 'digital-seg-btn'
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>
        </div>

        <div className="col-span-5 sm:col-span-2 flex flex-col gap-1 min-w-0">
          <span className="text-[9.5px] font-bold tracking-wider uppercase text-sky-200/75 leading-none whitespace-nowrap">
            {t.includeCollabsShort}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.includeCollabs}
            title={t.includeCollabs}
            onClick={() => setSettings((s) => ({ ...s, includeCollabs: !s.includeCollabs }))}
            className={`h-[28px] px-2 rounded-[6px] border flex items-center justify-between gap-1 cursor-pointer transition ${
              settings.includeCollabs
                ? 'bg-[#112a46] border-[#38e2ff]/65 text-[#7eeeff]'
                : 'bg-slate-950/75 border-sky-400/25 text-slate-400 hover:border-sky-400/50'
            }`}
          >
            <span className="text-[10px] font-black">{settings.includeCollabs ? 'ON' : 'OFF'}</span>
            <span
              className={`w-[22px] h-[12px] rounded-full p-[1.5px] flex items-center transition-colors shrink-0 ${
                settings.includeCollabs ? 'bg-[#38e2ff]/85 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-[9px] h-[9px] rounded-full bg-white shadow-sm" />
            </span>
          </button>
        </div>

        <div className="col-span-6 sm:col-span-3 min-w-0">
          <OriginalStyleDropdown
            label={t.groupLabel}
            options={genOptions}
            value={settings.genFilter}
            onChange={(val) => setSettings((s) => ({ ...s, genFilter: val, talentFilter: '' }))}
            compact
          />
        </div>

        <div className="col-span-6 sm:col-span-3 flex flex-col gap-1 min-w-0">
          <span className="text-[9.5px] font-bold tracking-wider uppercase text-sky-200/75 leading-none">
            Oshi
          </span>
          <button
            type="button"
            onClick={onOpenTalentPicker}
            className="h-[28px] rounded-[6px] bg-slate-950/75 border border-sky-400/30 hover:border-sky-300/75 p-[2px] flex items-center gap-1 cursor-pointer min-w-0 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.8)] transition"
          >
            <span className="w-[22px] h-[22px] rounded-[4px] bg-[#081224] border border-sky-400/30 flex items-center justify-center shrink-0">
              {selectedTalentObj ? (
                <span className="text-[12px] leading-none">{selectedTalentObj.emoji}</span>
              ) : (
                <svg viewBox="0 0 20 20" className="w-3 h-3 text-sky-300/85 fill-current">
                  <circle cx="10" cy="6.5" r="3.3" />
                  <path d="M3.8 16.8c0-3.3 2.8-5.4 6.2-5.4s6.2 2.1 6.2 5.4H3.8z" />
                </svg>
              )}
            </span>
            <span className="flex-1 text-left text-[10.5px] font-bold text-[#c6f3ff] truncate">
              {selectedTalentObj ? selectedTalentObj.name : t.oshiAllShort}
            </span>
            <ChevronDown className="w-3 h-3 text-sky-300/70 shrink-0 mr-1" />
          </button>
        </div>
      </div>

      <div className="digital-divider" />

      {/* ROW 3: 1-Click Digital Selectors (Count / Time / Original-Style Year Dropdown / Cue Point) */}
      <div
        data-tour="knobs"
        className="flex-1 px-2.5 sm:px-3 py-2 flex flex-col justify-center gap-2 min-h-0"
      >
        <div className="grid grid-cols-12 gap-1.5 sm:gap-2">
          <div className="col-span-12 sm:col-span-7 flex flex-col gap-1 min-w-0">
            <span className="text-[9.5px] font-bold tracking-wider uppercase text-sky-200/75 leading-none">
              {t.countLabel}
            </span>
            <div className="digital-seg-tray grid grid-cols-5 gap-0.5 h-[28px]">
              {countOptions.map((opt) => {
                const active = String(settings.questionCount) === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, questionCount: Number(opt.value) }))}
                    className={`font-mono text-[10.5px] font-black cursor-pointer ${
                      active ? 'digital-seg-btn-active' : 'digital-seg-btn'
                    }`}
                  >
                    {opt.value}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-span-12 sm:col-span-5 flex flex-col gap-1 min-w-0">
            <span className="text-[9.5px] font-bold tracking-wider uppercase text-sky-200/75 leading-none">
              {t.timeLabel}
            </span>
            <div
              className={`digital-seg-tray grid gap-0.5 h-[28px] ${
                timeOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
              }`}
            >
              {timeOptions.map((opt) => {
                const currentVal = settings.timeLimit === null ? 'none' : String(settings.timeLimit);
                const active = currentVal === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        timeLimit: opt.value === 'none' ? null : Number(opt.value),
                      }))
                    }
                    className={`text-[10px] font-black cursor-pointer px-0.5 whitespace-nowrap ${
                      active ? 'digital-seg-btn-active' : 'digital-seg-btn'
                    }`}
                  >
                    {opt.shortLabel || opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end">
          <div className="col-span-12 sm:col-span-4 min-w-0">
            <OriginalStyleDropdown
              label={t.yearLabel}
              options={yearOptions}
              value={settings.yearRange}
              onChange={(val) => setSettings((s) => ({ ...s, yearRange: val }))}
              compact
            />
          </div>

          <div className="col-span-12 sm:col-span-8 flex flex-col gap-1 min-w-0">
            <span className="text-[9.5px] font-bold tracking-wider uppercase text-sky-200/75 leading-none">
              {uiLang === 'ZH' ? '人聲定位' : t.offsetLabel}
            </span>
            <div className="digital-seg-tray grid grid-cols-3 gap-0.5 h-[28px]">
              {offsetOptions.map((opt) => {
                const active = settings.playOffset === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({ ...s, playOffset: opt.value as PlayOffsetMode }))
                    }
                    className={`text-[10px] font-black cursor-pointer px-1 whitespace-nowrap ${
                      active ? 'digital-seg-btn-active' : 'digital-seg-btn'
                    }`}
                  >
                    {opt.shortLabel || opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="digital-divider" />

      {/* ROW 4: Pool Counter + Sole Non-Redundant Primary CTA (or Party Controls) */}
      <div data-tour="start" className="px-2.5 sm:px-3 py-2.5 shrink-0">
        {playMode === 'solo' ? (
          <div className="flex items-center gap-2">
            <div className="digital-well h-[44px] px-2.5 rounded-[7px] flex flex-col items-center justify-center shrink-0 min-w-[78px]">
              <span className="text-[8.5px] font-bold uppercase tracking-wider text-sky-200/70 leading-none">
                POOL
              </span>
              <span
                className={`font-mono text-[12px] font-black tabular-nums leading-tight mt-0.5 ${
                  filteredCount < 4 ? 'text-rose-400' : 'text-[#6ee7ff]'
                }`}
              >
                {filteredCount}
              </span>
            </div>
            <button
              type="button"
              data-audio-self-handled="1"
              onClick={onStartSolo}
              disabled={filteredCount < 4}
              className="digital-primary-btn flex-1 h-[44px] px-4 rounded-[7px] text-[14.5px] sm:text-[15.5px] font-black tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-w-0"
            >
              <span>{filteredCount < 4 ? t.notEnoughSongs : t.startGameBtn}</span>
              {filteredCount >= 4 && <ArrowRight className="w-4 h-4 shrink-0" />}
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch gap-1.5 w-full min-w-0">
            <div className="flex items-center gap-1.5 flex-[1.55] min-w-0 h-[38px] sm:h-[44px]">
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={t.nicknamePlaceholder}
                maxLength={16}
                className="w-0 flex-1 min-w-0 h-full px-2.5 rounded-[7px] bg-slate-950/80 text-white border border-sky-400/30 text-[11.5px] font-bold focus:outline-none focus:border-[#38e2ff]"
              />
              <div
                className="shrink-0 h-full px-1 rounded-[7px] bg-slate-950/80 border border-sky-400/30 flex items-center gap-1"
                title={`${t.maxPlayersLabel} (2–20)`}
              >
                <button
                  type="button"
                  onClick={() => updatePartyMaxPlayers(-1)}
                  disabled={settings.maxPlayers <= 2}
                  aria-label="Decrease max players"
                  className="w-[20px] h-[24px] rounded-[4px] bg-[#162338] hover:bg-[#1f3352] text-slate-100 text-xs font-black flex items-center justify-center cursor-pointer disabled:opacity-35"
                >
                  −
                </button>
                <span className="text-[10.5px] font-mono font-black text-[#6ee7ff] tabular-nums min-w-[26px] text-center">
                  {settings.maxPlayers}{t.playersUnit}
                </span>
                <button
                  type="button"
                  onClick={() => updatePartyMaxPlayers(1)}
                  disabled={settings.maxPlayers >= 20}
                  aria-label="Increase max players"
                  className="w-[20px] h-[24px] rounded-[4px] bg-[#162338] hover:bg-[#1f3352] text-slate-100 text-xs font-black flex items-center justify-center cursor-pointer disabled:opacity-35"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={filteredCount < 4}
                className="digital-primary-btn shrink-0 h-full rounded-[7px] text-[11px] font-black flex items-center justify-center gap-1 px-2.5 whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>{t.createRoom}</span>
              </button>
            </div>
            <div className="flex items-center gap-1.5 flex-1 min-w-0 h-[38px] sm:h-[44px]">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder={t.joinCodePlaceholder}
                maxLength={8}
                className="w-0 flex-1 min-w-0 h-full px-2.5 rounded-[7px] bg-slate-950/80 text-sky-200 border border-sky-400/30 text-[11.5px] font-mono font-bold uppercase focus:outline-none focus:border-[#38e2ff]"
              />
              <button
                type="button"
                onClick={onJoinRoom}
                disabled={!joinCodeInput.trim()}
                className="digital-secondary-btn shrink-0 h-full rounded-[7px] text-[11px] font-black flex items-center justify-center gap-1 px-2.5 whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                <Users className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                <span>{t.joinRoom}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- 5. B-VERSION STATE 03 LEFT BAY: COMPACT VINYL + DIGITAL DJ CUE DECK ---------- */
interface DigitalQuizCueDeckProps {
  t: UiStrings;
  trackKey: string;
  changerPlaying: boolean;
  isStarsTheme: boolean;
  clipStages: readonly { sec: number; points: number }[];
  clipStage: number;
  isRevealed: boolean;
  onToggleDisc: () => void;
  onSwapSettled: () => void;
  onSelectClipStage: (idx: number) => void;
  onReplay: () => void;
  onSkip: () => void;
  vinylBayRef?: React.RefObject<HTMLDivElement | null>;
  suppressVinyl?: boolean;
}

export const DigitalQuizCueDeck: React.FC<DigitalQuizCueDeckProps> = ({
  t,
  trackKey,
  changerPlaying,
  isStarsTheme,
  clipStages,
  clipStage,
  isRevealed,
  onToggleDisc,
  onSwapSettled,
  onSelectClipStage,
  onReplay,
  onSkip,
  vinylBayRef,
  suppressVinyl = false,
}) => (
  <div className="digital-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
    {/* Upper ~56%: Pure Unobstructed Compact Vinyl Chamber (ZERO corner labels!) */}
    <div ref={vinylBayRef} className="p-2 pb-1.5 flex-1 min-h-0 flex flex-col">
      {suppressVinyl ? (
        <div className="w-full h-full rounded-[8px]" aria-hidden="true" />
      ) : (
        <div data-fixed-bay="vinyl" data-fixed-radius="9" className="w-full h-full flex flex-col min-h-0">
          <AnatomyVinylChanger
            trackKey={trackKey}
            isPlaying={changerPlaying}
            isStarsTheme={isStarsTheme}
            compact
            onTogglePlay={onToggleDisc}
            onSwapSettled={onSwapSettled}
          />
        </div>
      )}
    </div>

    <div className="digital-divider" />

    {/* Lower ~44%: Spectrum-Matched Digital DJ Cue Pads + Subordinate Utility Keys */}
    <div data-coach="quiz-cue" className="px-2.5 py-2 flex flex-col gap-1.5 shrink-0">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[9.5px] font-black tracking-wider text-sky-200/80 uppercase">
          {t.djCueSectionLabel}
        </span>
        <span className="font-mono text-[10px] font-black text-[#6ee7ff]">
          {clipStages[clipStage].sec}s · +{clipStages[clipStage].points} {t.rulesModal.ptsUnit}
        </span>
      </div>

      <div className="digital-seg-tray grid grid-cols-3 gap-1">
        {clipStages.map((st, idx) => {
          const isCurrent = idx === clipStage;
          const isNext = idx === clipStage + 1 && !isRevealed;
          const isLocked = idx > clipStage + 1;
          const isPassed = idx < clipStage;
          return (
            <button
              key={st.sec}
              type="button"
              disabled={isRevealed || isLocked || isPassed}
              onClick={() => onSelectClipStage(idx)}
              data-coach={isNext ? 'quiz-extend-next' : undefined}
              className={`py-1.5 px-1 flex flex-col items-center justify-center leading-tight cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isCurrent
                  ? 'digital-seg-btn-active'
                  : isNext
                    ? 'digital-seg-btn-indigo-active'
                    : 'digital-seg-btn'
              }`}
            >
              <span className="text-[10.5px] sm:text-[11px] font-black whitespace-nowrap">
                {idx === 0 ? `${st.sec}${t.secondsUnit}` : `${t.djExtendPrefix} ${st.sec}${t.secondsUnit}`}
              </span>
              <span className="font-mono text-[9.5px] font-extrabold opacity-90 mt-[1px]">
                +{st.points}{t.rulesModal.ptsUnit}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onReplay}
          className="digital-secondary-btn w-full py-1.5 px-2 rounded-[6px] text-[10.5px] sm:text-[11px] font-bold inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3 shrink-0 text-[#5ce6ff]" />
          <span className="whitespace-nowrap">{t.djReplayLabel}</span>
        </button>
        <button
          type="button"
          disabled={isRevealed}
          onClick={onSkip}
          className="digital-secondary-btn w-full py-1.5 px-2 rounded-[6px] text-[10.5px] sm:text-[11px] font-bold text-slate-200 inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <SkipForward className="w-3 h-3 shrink-0 text-amber-300" />
          <span className="whitespace-nowrap">{t.djSkipRevealLabel} (-5)</span>
        </button>
      </div>
    </div>
  </div>
);

/* ---------- 6. B-VERSION STATE 03 RIGHT BAY: FULL-METADATA DIGITAL A–D OPTIONS DECK ---------- */
interface DigitalQuizOptionsDeckProps {
  t: UiStrings;
  uiLang: UiLang;
  currentQuestion: QuizQuestion;
  currentIndex: number;
  totalQuestions: number;
  score: number;
  combo: number;
  clipSec: number;
  clipPoints: number;
  volume: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onChangeVolume: (v: number) => void;
  isRevealed: boolean;
  chosenId: string | null;
  lastOutcome: { type: 'correct' | 'wrong' | 'skip' | 'timeout'; delta: number } | null;
  playMode: 'solo' | 'party';
  isHost: boolean;
  onAnswer: (songId: string) => void;
  onNextQuestion: () => void;
  onOpenRules: () => void;
  onExit: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const DigitalQuizOptionsDeck: React.FC<DigitalQuizOptionsDeckProps> = ({
  t,
  uiLang,
  currentQuestion,
  currentIndex,
  totalQuestions,
  score,
  combo,
  clipSec,
  clipPoints,
  volume,
  isMuted,
  onToggleMute,
  onChangeVolume,
  isRevealed,
  chosenId,
  lastOutcome,
  playMode,
  isHost,
  onAnswer,
  onNextQuestion,
  onOpenRules,
  onExit,
}) => {
  const effectiveVol = isMuted ? 0 : volume;

  const renderOption = (opt: CoverSong, idx: number) => {
    const isCorrectOpt = opt.id === currentQuestion.answer.id;
    const isChosen = chosenId === opt.id;
    const stateCls = !isRevealed
      ? 'digital-option-idle'
      : isCorrectOpt
        ? 'digital-option-correct'
        : isChosen
          ? 'digital-option-wrong'
          : 'digital-option-dim';

    const cleanJp = getCleanJpTitle(opt);
    const artistText = localizeDisplayTalent(opt.displayTalent || opt.talent, uiLang);

    return (
      <button
        key={`${currentIndex}-${opt.id}`}
        type="button"
        disabled={isRevealed}
        onClick={() => onAnswer(opt.id)}
        className={`w-full flex-1 min-h-[48px] px-2.5 py-1.5 rounded-[7px] flex items-center gap-2.5 text-left cursor-pointer disabled:cursor-default ${stateCls}`}
      >
        <span
          className={`w-[26px] h-[26px] rounded-[5px] font-mono text-[12px] font-black flex items-center justify-center shrink-0 border ${
            !isRevealed
              ? 'bg-slate-950/85 border-sky-400/35 text-[#6ee7ff]'
              : isCorrectOpt
                ? 'bg-emerald-400 text-[#052e16] border-emerald-200'
                : isChosen
                  ? 'bg-rose-400 text-[#4c0519] border-rose-200'
                  : 'bg-[#0b1220] border-slate-700/60 text-slate-500'
          }`}
        >
          {isRevealed && isCorrectOpt ? <Check className="w-3.5 h-3.5" /> : OPTION_LETTERS[idx]}
        </span>

        {/* ALWAYS display complete song metadata (Title + JP title + Talent + Year) BEFORE AND AFTER reveal! */}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div className="text-[12.5px] sm:text-[13px] font-black leading-tight truncate">
            {opt.title}
          </div>
          <div className="flex items-center gap-1.5 text-[10.5px] leading-tight mt-[2px] min-w-0">
            {cleanJp && (
              <span className="truncate max-w-[44%] sm:max-w-[54%] text-slate-300/90 font-semibold">
                {cleanJp}
              </span>
            )}
            <span className="truncate text-sky-200/90 font-bold">
              {cleanJp ? '· ' : ''}
              {opt.emoji} {artistText} ({opt.year})
            </span>
          </div>
        </div>

        <span
          className={`px-1.5 py-0.5 rounded-[4px] font-mono text-[9px] font-black uppercase shrink-0 border ${
            opt.type === 'original'
              ? 'bg-[#0b263b] text-[#7eeeff] border-[#38e2ff]/40'
              : 'bg-[#1c1a40] text-[#c7d2fe] border-indigo-400/40'
          }`}
        >
          {opt.type === 'original' ? t.originalBadge : t.coverBadge}
        </span>
      </button>
    );
  };

  return (
    <div data-tour="setup-deck" className="digital-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
      {/* Top OLED Telemetry Bar (Clean, Zero extra tags, Zero overlap on 390px!) */}
      <div className="px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Mute"
            className="digital-secondary-btn w-[26px] h-[24px] rounded-[5px] flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isMuted || effectiveVol === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-300" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#5ce6ff]" />
            )}
          </button>

          <div className="hidden sm:flex items-center w-[68px] relative h-4">
            <div className="w-full h-[4px] rounded-full bg-slate-950 border border-sky-400/25 overflow-hidden">
              <div
                style={{ width: `${effectiveVol}%` }}
                className="h-full bg-gradient-to-r from-[#22d3ee] to-[#6366f1]"
              />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={effectiveVol}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              aria-label="Volume"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          <div className="digital-well px-2.5 py-0.5 rounded-[5px] flex items-center gap-1.5 font-mono text-[10.5px] font-black tabular-nums whitespace-nowrap shrink-0">
            <span className="text-[#6ee7ff]">
              Q{String(currentIndex + 1).padStart(2, '0')}/{String(totalQuestions).padStart(2, '0')}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-100">
              {score.toLocaleString()} {t.rulesModal.ptsUnit}
            </span>
            {combo >= 2 && <span className="text-amber-300">×{combo}</span>}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="digital-secondary-btn px-2 py-1 rounded-[5px] text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title={t.rulesBtn}
          >
            <BookOpen className="w-3 h-3 text-[#5ce6ff]" />
            <span>{t.rulesBtnShort}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="digital-secondary-btn px-2.5 py-1 rounded-[5px] text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
          >
            {t.exit}
          </button>
        </div>
      </div>

      <div className="digital-divider" />

      {/* Center: 4 Spacious Digital A–D Option Rows */}
      <div className="flex-1 px-2.5 sm:px-3 py-1.5 flex flex-col justify-between gap-1.5 min-h-0">
        {currentQuestion.options.map((opt, idx) => renderOption(opt, idx))}
      </div>

      <div className="digital-divider" />

      {/* Footer: Revealed Outcome + Sole Primary CTA OR Clean Hint Bar */}
      <div className="px-3 py-2 shrink-0">
        {isRevealed ? (
          <div className="flex items-center gap-2">
            {lastOutcome && (
              <div
                className={`shrink-0 h-[38px] px-2.5 rounded-[6px] border font-mono text-[11px] sm:text-xs font-black flex items-center gap-1.5 whitespace-nowrap ${
                  lastOutcome.type === 'correct'
                    ? 'bg-[#082b24] border-emerald-400/65 text-emerald-300'
                    : lastOutcome.type === 'skip'
                      ? 'bg-[#251d0b] border-amber-400/65 text-amber-300'
                      : 'bg-[#2a0f18] border-rose-400/65 text-rose-300'
                }`}
              >
                <span>
                  {lastOutcome.type === 'correct'
                    ? t.djOutcomeCorrect
                    : lastOutcome.type === 'skip'
                      ? t.djOutcomeSkip
                      : lastOutcome.type === 'timeout'
                        ? t.djOutcomeTimeout
                        : t.djOutcomeWrong}
                </span>
                <span className="tabular-nums">
                  {lastOutcome.delta > 0 ? `+${lastOutcome.delta}` : lastOutcome.delta}
                </span>
              </div>
            )}
            {playMode === 'party' && !isHost ? (
              <div className="digital-well flex-1 h-[38px] rounded-[6px] px-3 flex items-center justify-center gap-2 text-xs font-black text-sky-300 min-w-0">
                <span className="w-[7px] h-[7px] rounded-full bg-[#38e2ff] animate-pulse shrink-0" />
                <span className="truncate">
                  {currentIndex + 1 >= totalQuestions ? t.waitingHostResults : t.waitingHostNext}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onNextQuestion}
                data-coach="quiz-next"
                className="digital-primary-btn flex-1 h-[38px] px-3 rounded-[6px] text-xs sm:text-[13.5px] font-black tracking-wide inline-flex items-center justify-center cursor-pointer min-w-0"
              >
                <span className="truncate">
                  {currentIndex + 1 >= totalQuestions
                    ? t.viewResults
                    : t.nextQuestion(currentIndex + 2, totalQuestions)}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div
            data-coach="quiz-options-footer"
            className="digital-well h-[32px] rounded-[6px] px-3 flex items-center justify-between gap-2 text-[10.5px] font-mono"
          >
            <span className="text-[#6ee7ff] font-bold tracking-wider truncate">
              {clipSec}{t.secondsUnit} · {t.ptsForCorrect(clipPoints)}
            </span>
            <span className="text-slate-300/80 font-bold shrink-0 hidden sm:inline">
              {t.djShortcutHint}
            </span>
            <span className="text-slate-300/80 font-bold shrink-0 sm:hidden">A – D</span>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- 7. B-VERSION PARTY ROOM (LEFT QR & RIGHT PLAYER ROSTER IN DIGITAL SPECTRUM STYLE) ---------- */
interface DigitalPartyLeftProps {
  t: UiStrings;
  roomCode: string;
  qrDataUrl: string;
  copiedLink: boolean;
  isSupabaseReady: boolean;
  onCopyInvite: () => void;
}

export const DigitalPartyRoomLeft: React.FC<DigitalPartyLeftProps> = ({
  t,
  roomCode,
  qrDataUrl,
  copiedLink,
  isSupabaseReady,
  onCopyInvite,
}) => (
  <div className="digital-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
    <div className="px-3.5 py-2 flex items-center justify-between shrink-0">
      <span className="text-[11px] font-black tracking-widest text-[#8eeeff] uppercase">
        {t.partyRoomTitle}
      </span>
      <span className="digital-well inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[10px] font-mono font-bold text-[#7ee8ff] uppercase">
        <span className="w-[6px] h-[6px] rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
        {isSupabaseReady ? 'SYNC LINK' : 'LOCAL BUS'}
      </span>
    </div>
    <div className="digital-divider" />
    <div className="flex-1 px-3 py-2 flex flex-col items-center justify-center gap-2 min-h-0">
      <div className="digital-well px-5 py-1 rounded-[7px]">
        <span className="text-2xl font-black font-mono tracking-[0.22em] text-[#5ce1ff]">
          {roomCode}
        </span>
      </div>
      {qrDataUrl && (
        <div className="p-1.5 rounded-[8px] bg-slate-950/80 border border-sky-400/35 shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
          <div className="p-1 rounded-[4px] bg-white">
            <img src={qrDataUrl} alt="Party QR Code" className="w-[108px] h-[108px] block" />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={onCopyInvite}
        className="digital-secondary-btn px-3.5 py-1.5 rounded-[6px] text-xs font-black inline-flex items-center justify-center gap-1.5 max-w-full cursor-pointer"
      >
        {copiedLink ? (
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <Copy className="w-3.5 h-3.5 text-[#5ce6ff] shrink-0" />
        )}
        <span className="truncate">{copiedLink ? t.copied : t.copyLink}</span>
      </button>
    </div>
  </div>
);

interface DigitalPartyRightProps {
  t: UiStrings;
  playerId: string;
  partyPlayers: { id: string; name: string; isHost: boolean }[];
  maxPlayers: number;
  isHost: boolean;
  isRoomFull: boolean;
  audioReady: boolean;
  onUpdateMaxPlayers: (delta: number) => void;
  onLeaveRoom: () => void;
  onStartPartyGame: () => void;
  onUnlockMobileAudio: () => void;
}

export const DigitalPartyRoomRight: React.FC<DigitalPartyRightProps> = ({
  t,
  playerId,
  partyPlayers,
  maxPlayers,
  isHost,
  isRoomFull,
  audioReady,
  onUpdateMaxPlayers,
  onLeaveRoom,
  onStartPartyGame,
  onUnlockMobileAudio,
}) => (
  <div className="digital-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
    <div className="px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
      <span className="text-xs font-black text-[#e8f4ff] truncate">
        {t.playersJoined(partyPlayers.length, maxPlayers)}
      </span>
      <div className="flex items-center gap-1.5 shrink-0">
        {isHost && (
          <div className="digital-well px-1.5 py-0.5 rounded-[5px] flex items-center gap-1">
            <span className="text-[9.5px] font-bold text-slate-300">{t.maxPlayersLabel}</span>
            <button
              type="button"
              onClick={() => onUpdateMaxPlayers(-1)}
              disabled={maxPlayers <= Math.max(2, partyPlayers.length)}
              aria-label="Decrease room capacity"
              className="w-[18px] h-[18px] rounded-[3px] bg-[#162338] hover:bg-[#233858] text-white text-[11px] font-black flex items-center justify-center cursor-pointer disabled:opacity-35"
            >
              −
            </button>
            <span className="text-[10.5px] font-mono font-black text-[#6ee7ff] tabular-nums min-w-[26px] text-center">
              {maxPlayers}{t.playersUnit}
            </span>
            <button
              type="button"
              onClick={() => onUpdateMaxPlayers(1)}
              disabled={maxPlayers >= 20}
              aria-label="Increase room capacity"
              className="w-[18px] h-[18px] rounded-[3px] bg-[#162338] hover:bg-[#233858] text-white text-[11px] font-black flex items-center justify-center cursor-pointer disabled:opacity-35"
            >
              +
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={onLeaveRoom}
          className="digital-secondary-btn px-2.5 py-1 rounded-[5px] text-[11px] font-bold cursor-pointer"
        >
          {t.leaveRoom}
        </button>
      </div>
    </div>
    <div className="digital-divider" />

    <div className="flex-1 p-2.5 min-h-0 flex flex-col">
      {!isHost && isRoomFull ? (
        <div className="digital-well flex-1 rounded-[7px] border-amber-400/45 p-4 flex flex-col items-center justify-center text-center gap-2">
          <p className="text-sm font-black text-amber-300">{t.roomFullTitle(maxPlayers)}</p>
          <p className="text-xs text-slate-300 leading-relaxed">{t.roomFullDesc}</p>
        </div>
      ) : (
        <div className="digital-well flex-1 overflow-y-auto jb-scroll rounded-[7px] p-1.5 space-y-1.5">
          {partyPlayers.map((p) => (
            <div
              key={p.id}
              className="px-3 py-2 rounded-[6px] bg-slate-900/75 border border-sky-400/25 flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5 text-xs font-black text-slate-100 truncate">
                {p.isHost && <Crown className="w-3.5 h-3.5 text-[#5ce6ff] shrink-0" />}
                <span className="truncate">{p.name}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-black text-[#8eeeff] shrink-0">
                <span className="w-[6px] h-[6px] rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                {p.id === playerId ? 'YOU' : 'READY'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>

    <div className="digital-divider" />

    <div className="p-2.5 shrink-0">
      {!isHost && isRoomFull ? (
        <button
          type="button"
          onClick={onLeaveRoom}
          className="digital-secondary-btn w-full h-[42px] px-3 rounded-[7px] font-black text-xs cursor-pointer"
        >
          {t.roomFullBackBtn}
        </button>
      ) : isHost ? (
        <button
          type="button"
          data-audio-self-handled="1"
          onClick={onStartPartyGame}
          className="digital-primary-btn w-full h-[42px] px-3 rounded-[7px] font-black text-xs sm:text-sm cursor-pointer"
        >
          {t.startPartySync}
        </button>
      ) : audioReady ? (
        <div className="digital-well h-[42px] px-3 rounded-[7px] border-emerald-400/45 flex items-center justify-center gap-2 text-emerald-300 text-xs font-black">
          <span className="w-[7px] h-[7px] rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] shrink-0" />
          <span className="truncate">{t.mobileAudioReady}</span>
        </div>
      ) : (
        <button
          type="button"
          data-audio-self-handled="1"
          onClick={onUnlockMobileAudio}
          className="digital-primary-btn w-full h-[42px] rounded-[7px] text-xs font-black inline-flex items-center justify-center gap-1.5 px-3 cursor-pointer"
        >
          <Volume2 className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.unlockMobileAudioBtn}</span>
        </button>
      )}
    </div>
  </div>
);

/* ---------- 8. B-VERSION RESULT LEFT & RIGHT (RANK PLAQUE + 本場歌單回顧 / 同房排名 IN DIGITAL STYLE!) ---------- */
interface DigitalResultLeftProps {
  t: UiStrings;
  isPartyResult: boolean;
  myPartyStanding: PartyStandingEntry | null;
  playerName: string;
  rankBadgeShort: string;
  rankTitle: string;
  activeFilterTag: string;
  score: number;
  accuracy: number;
  maxCombo: number;
  submittedRank: number | null;
  playMode: 'solo' | 'party';
  isHost: boolean;
  onOpenLeaderboard: (focusRegister: boolean) => void;
  onOpenShare: () => void;
  onPlayAgain: () => void;
  onBackLobby: () => void;
}

export const DigitalResultLeft: React.FC<DigitalResultLeftProps> = ({
  t,
  isPartyResult,
  myPartyStanding,
  playerName,
  rankBadgeShort,
  rankTitle,
  activeFilterTag,
  score,
  accuracy,
  maxCombo,
  submittedRank,
  playMode,
  isHost,
  onOpenLeaderboard,
  onOpenShare,
  onPlayAgain,
  onBackLobby,
}) => (
  <div className="digital-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
    {/* ZONE 1: Vinyl Rank Showcase + Register/View Leaderboard */}
    <div className="px-3 pt-2.5 pb-2">
      <div className="digital-well rounded-[8px] px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`relative w-[50px] h-[50px] sm:w-[54px] sm:h-[54px] rounded-full bg-[#060c16] border-2 shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center justify-center shrink-0 vinyl-spinning ${
              isPartyResult && myPartyStanding?.rank === 1 ? 'border-[#d6be86]' : 'border-[#38e2ff]/70'
            }`}
          >
            <div className="absolute inset-[4px] rounded-full border border-slate-300/20" />
            <div className="absolute inset-[9px] rounded-full border border-slate-300/15" />
            <div
              className={`w-[26px] h-[26px] rounded-full border flex items-center justify-center ${
                isPartyResult && myPartyStanding?.rank === 1
                  ? 'bg-gradient-to-br from-[#f2dfae] to-[#a98b4e] border-[#fff6dd]'
                  : 'bg-gradient-to-br from-[#27c7ff] to-[#4f6bff] border-[#dce6f2]'
              }`}
            >
              <span
                className={`font-black leading-none text-[10.5px] ${
                  isPartyResult && myPartyStanding?.rank === 1 ? 'text-[#1c1406]' : 'text-white'
                }`}
              >
                {isPartyResult && myPartyStanding ? `#${myPartyStanding.rank}` : rankBadgeShort}
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 text-left">
            {isPartyResult && myPartyStanding?.rank === 1 && (
              <span className="inline-flex items-center gap-1 px-1.5 py-[1px] mb-0.5 rounded-[4px] bg-[#2a2110] border border-[#d6be86]/70 text-[#f3dfa8] text-[9.5px] font-black">
                <Crown className="w-2.5 h-2.5" />
                {t.partyChampionTag}
              </span>
            )}
            <h2 className="text-[15px] sm:text-[16px] font-black text-[#f4f7fb] leading-tight truncate">
              {isPartyResult ? `${playerName || 'Player'} · ${rankTitle}` : rankTitle}
            </h2>
            <div className="text-[10px] font-mono font-bold text-sky-300/80 truncate mt-0.5">
              {activeFilterTag}
            </div>
          </div>
        </div>

        <div data-coach="result-actions" className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenLeaderboard(submittedRank === null)}
            className={`px-2.5 py-1.5 rounded-[6px] text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              submittedRank !== null
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/60'
                : 'digital-seg-btn-active'
            }`}
          >
            {submittedRank !== null ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>#{submittedRank}</span>
              </>
            ) : (
              <>
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>{t.lbSubmitBtn}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenLeaderboard(false)}
            className="digital-secondary-btn px-2.5 py-1.5 rounded-[6px] text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5 text-[#5ce6ff] shrink-0" />
            <span>{t.lbViewBtn}</span>
          </button>
        </div>
      </div>
    </div>

    <div className="digital-divider" />

    {/* ZONE 2: 3 Digital OLED Stat Readout Modules */}
    <div className="px-3 py-2 grid grid-cols-3 gap-2">
      {[
        { label: t.totalScore, val: score.toLocaleString(), tone: 'text-white' },
        { label: t.accuracy, val: `${accuracy}%`, tone: 'text-[#5eeeff]' },
        { label: t.maxCombo, val: String(maxCombo), tone: 'text-[#a5b4fc]' },
      ].map((st) => (
        <div key={st.label} className="digital-well rounded-[7px] py-2 px-1.5 text-center flex flex-col items-center justify-center gap-1">
          <span className="text-[9.5px] font-bold text-sky-200/75 leading-none">{st.label}</span>
          <span className={`font-mono text-lg sm:text-xl font-black tabular-nums leading-none ${st.tone}`}>
            {st.val}
          </span>
        </div>
      ))}
    </div>

    <div className="digital-divider" />

    {/* ZONE 3: Share Primary CTA + Replay & Back Secondary Keys */}
    <div className="px-3 py-2.5 space-y-2">
      <button
        type="button"
        onClick={onOpenShare}
        className="digital-primary-btn w-full h-[42px] px-3 rounded-[7px] text-xs sm:text-[13px] font-black tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Share2 className="w-4 h-4 shrink-0" />
        <span className="truncate">{isPartyResult ? t.partyShareCard : t.shareCard}</span>
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onPlayAgain}
          disabled={playMode === 'party' && !isHost}
          className="digital-secondary-btn w-full py-1.5 px-2 rounded-[6px] text-[11px] sm:text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0 text-[#5ce6ff]" />
          <span className="truncate">{playMode === 'party' && !isHost ? t.waitingHost : t.playAgain}</span>
        </button>
        <button
          type="button"
          onClick={onBackLobby}
          className="digital-secondary-btn w-full py-1.5 px-2 rounded-[6px] text-[11px] sm:text-xs font-black inline-flex items-center justify-center cursor-pointer"
        >
          <span className="truncate">{t.backLobby}</span>
        </button>
      </div>
    </div>
  </div>
);

interface DigitalResultRightProps {
  t: UiStrings;
  uiLang: UiLang;
  isPartyResult: boolean;
  resultRightTab: 'standings' | 'setlist';
  setResultRightTab: (tab: 'standings' | 'setlist') => void;
  roomCode: string;
  partyStandings: PartyStandingEntry[];
  records: AnswerRecord[];
  correctCount: number;
}

export const DigitalResultRight: React.FC<DigitalResultRightProps> = ({
  t,
  uiLang,
  isPartyResult,
  resultRightTab,
  setResultRightTab,
  roomCode,
  partyStandings,
  records,
  correctCount,
}) => (
  <div className="digital-faceplate w-full h-full flex flex-col overflow-hidden">
    <div className="px-3.5 py-2 flex items-center justify-between gap-2 shrink-0">
      {isPartyResult ? (
        <div className="digital-seg-tray inline-flex items-center gap-0.5 min-w-0">
          <button
            type="button"
            onClick={() => setResultRightTab('standings')}
            className={`px-2.5 py-1 rounded-[4px] text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer ${
              resultRightTab === 'standings' ? 'digital-seg-btn-active' : 'digital-seg-btn'
            }`}
          >
            <Trophy className="w-3 h-3 shrink-0" />
            <span>{t.partyStandingsTab}</span>
          </button>
          <button
            type="button"
            onClick={() => setResultRightTab('setlist')}
            className={`px-2.5 py-1 rounded-[4px] text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer ${
              resultRightTab === 'setlist' ? 'digital-seg-btn-active' : 'digital-seg-btn'
            }`}
          >
            <span>{t.partySetlistTab}</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-[6px] h-[6px] rounded-full bg-[#38e2ff] shadow-[0_0_6px_#38e2ff] shrink-0" />
          <h3 className="text-[11.5px] font-black text-[#e8f4ff] uppercase tracking-wider truncate">
            {t.reviewTitle}
          </h3>
        </div>
      )}
      <span className="digital-well px-2 py-0.5 rounded-[4px] text-[10px] font-mono font-black text-[#6ee7ff] shrink-0 tabular-nums">
        {isPartyResult && resultRightTab === 'standings'
          ? `#${roomCode} · ${partyStandings.length}${t.playersUnit}`
          : `${correctCount}/${records.length}`}
      </span>
    </div>

    <div className="digital-divider" />

    {/* Scrollable Digital OLED Standings / 本場歌單回顧 Tracklist */}
    <div className="flex-1 p-2.5 min-h-0 flex flex-col">
      {isPartyResult && resultRightTab === 'standings' ? (
        <div className="digital-well flex-1 overflow-y-auto jb-scroll rounded-[7px] p-1.5 space-y-1.5">
          {partyStandings.map((entry) => {
            const isSelf = Boolean(entry.isSelf);
            return (
              <div
                key={entry.id}
                className={`rounded-[6px] px-2.5 py-2 border flex items-center justify-between gap-2 ${
                  isSelf
                    ? 'bg-gradient-to-r from-[#102b47] to-[#1a244f] border-[#38e2ff]/80 text-white shadow-[0_0_12px_rgba(39,199,255,0.2)]'
                    : 'bg-slate-900/75 border-sky-400/20 text-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`min-w-[30px] h-[22px] px-1.5 rounded-[4px] font-mono text-[11px] font-black flex items-center justify-center shrink-0 ${
                      entry.rank === 1
                        ? 'bg-gradient-to-b from-[#f0dca8] to-[#b59352] text-[#1c1406]'
                        : entry.rank === 2
                          ? 'bg-gradient-to-b from-[#e2e8f0] to-[#94a3b8] text-[#0f172a]'
                          : entry.rank === 3
                            ? 'bg-gradient-to-b from-[#ddb492] to-[#9c6f4a] text-[#1c1108]'
                            : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <div className="min-w-0 flex items-center gap-1.5">
                    {entry.isHost && <Crown className="w-3.5 h-3.5 text-[#f0dca8] shrink-0" />}
                    <span className="text-xs font-black truncate">{entry.name}</span>
                    {isSelf && (
                      <span className="px-1.5 py-[1px] rounded-[3px] bg-[#27c7ff] text-[#051526] text-[9.5px] font-mono font-black shrink-0">
                        {t.partyYouTag}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {typeof entry.accuracy === 'number' && (
                    <span className="text-[10px] font-mono font-bold text-sky-200/80 tabular-nums">
                      {entry.accuracy}%
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-[4px] bg-slate-950/90 border border-sky-400/35 font-mono text-xs font-black text-[#66ebff] tabular-nums">
                    {entry.score.toLocaleString()} {t.cardPtsSuffix}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="digital-well flex-1 overflow-y-auto jb-scroll rounded-[7px] p-1.5 space-y-1.5">
          {records.map((rec, i) => {
            const ans = rec.question.answer;
            const jp = getCleanJpTitle(ans);
            const artist = localizeDisplayTalent(ans.displayTalent || ans.talent, uiLang);
            return (
              <div
                key={i}
                className={`rounded-[6px] px-2.5 py-1.5 border flex items-center justify-between gap-2 transition ${
                  rec.isCorrect
                    ? 'bg-[#092422]/85 border-emerald-400/35'
                    : 'bg-[#1a1020]/85 border-rose-400/30'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-[18px] h-[18px] rounded-[4px] flex items-center justify-center shrink-0 ${
                      rec.isCorrect
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/60'
                        : 'bg-rose-500/25 text-rose-300 border border-rose-400/60'
                    }`}
                  >
                    {rec.isCorrect ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : (
                      <X className="w-3 h-3 stroke-[3]" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-[12px] font-black text-slate-100 truncate">
                        {ans.title}
                      </span>
                      {jp && (
                        <span className="text-[10px] font-bold text-slate-400 truncate shrink-0 max-w-[44%]">
                          {jp}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-bold text-sky-200/80 truncate leading-tight mt-[1px]">
                      {ans.emoji} {artist} ({ans.year})
                    </div>
                  </div>
                </div>
                <a
                  href={`https://www.youtube.com/watch?v=${ans.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="digital-secondary-btn px-2 py-1 rounded-[5px] text-[10px] font-black text-[#8eeeff] inline-flex items-center gap-0.5 shrink-0"
                >
                  MV <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
);

/* ---------- 9. B-VERSION GLOBAL LEADERBOARD MODAL (DIGITAL SPECTRUM OLED STYLE!) ---------- */
interface DigitalLeaderboardModalProps {
  t: UiStrings;
  uiLang: UiLang;
  screen: string;
  recordsCount: number;
  score: number;
  accuracy: number;
  currentRunId: string;
  submittedLbRun: { runId: string; rank: number; total: number } | null;
  lbSource: 'cloud' | 'local';
  lbTotal: number;
  lbLoading: boolean;
  lbEntries: LeaderboardEntry[];
  lbFilters: LeaderboardFilterQuery;
  lbNameInput: string;
  setLbNameInput: (v: string) => void;
  lbNameError: string | null;
  setLbNameError: (v: string | null) => void;
  lbSubmitting: boolean;
  lbInputRef: React.RefObject<HTMLInputElement | null>;
  isViewingExactCurrentBoard: boolean;
  isViewingBroadBoard: boolean;
  lbSelectedTalentObj: CoverTalent | null;
  lbGenOptions: SelectOption[];
  lbCountOptions: SelectOption[];
  lbTimeOptions: SelectOption[];
  lbYearOptions: SelectOption[];
  lbOffsetOptions: SelectOption[];
  currentRunSummary: string;
  formatEntrySummary: (entry: LeaderboardEntry) => string;
  onClose: () => void;
  onSubmitLeaderboard: (e: React.FormEvent) => void;
  onSelectExactPreset: () => void;
  onSelectBroadPreset: () => void;
  onUpdateFilters: (patch: Partial<LeaderboardFilterQuery>) => void;
  onOpenOshiPicker: () => void;
}

export const DigitalLeaderboardModal: React.FC<DigitalLeaderboardModalProps> = ({
  t,
  uiLang,
  screen,
  recordsCount,
  score,
  accuracy,
  currentRunId,
  submittedLbRun,
  lbSource,
  lbTotal,
  lbLoading,
  lbEntries,
  lbFilters,
  lbNameInput,
  setLbNameInput,
  lbNameError,
  setLbNameError,
  lbSubmitting,
  lbInputRef,
  isViewingExactCurrentBoard,
  isViewingBroadBoard,
  lbSelectedTalentObj,
  lbGenOptions,
  lbCountOptions,
  lbTimeOptions,
  lbYearOptions,
  lbOffsetOptions,
  currentRunSummary,
  formatEntrySummary,
  onClose,
  onSubmitLeaderboard,
  onSelectExactPreset,
  onSelectBroadPreset,
  onUpdateFilters,
  onOpenOshiPicker,
}) => {
  const brandItems = [
    { key: 'ALL' as BranchKey, line1: 'hololive', line2: 'production', tone: 'cyan', icon: '/brand/icon-holopro.svg', alt: 'hololive production' },
    { key: 'hololive' as BranchKey, line1: 'hololive', line2: '', tone: 'cyan', icon: '/brand/icon-hololive.svg', alt: 'hololive' },
    { key: 'HOLOSTARS' as BranchKey, line1: 'HOLOSTARS', line2: '', tone: 'indigo', icon: '/brand/icon-holostars.svg', alt: 'HOLOSTARS' },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#030711]/85 flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="digital-faceplate w-full min-w-0 max-w-[680px] max-h-[92svh] !rounded-[11px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-4 h-4 text-[#f3dfa8] shrink-0" />
            <span className="font-mono text-[12px] font-black tracking-wider text-[#8eeeff] uppercase truncate">
              {t.lbModalTitle}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] digital-well text-[9.5px] font-mono font-bold text-slate-200 uppercase">
              <span
                className={`w-[6px] h-[6px] rounded-full ${
                  lbSource === 'cloud'
                    ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                    : 'bg-amber-400 shadow-[0_0_6px_#fbbf24]'
                }`}
              />
              {lbSource === 'cloud' ? t.lbLiveBadge : t.lbLocalBadge}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="digital-secondary-btn w-7 h-7 rounded-[6px] flex items-center justify-center cursor-pointer"
              aria-label="Close leaderboard"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="digital-divider" />

        <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-y-auto sm:overflow-hidden jb-scroll">
          {/* Quick Score Registration Bar */}
          {screen === 'result' && recordsCount > 0 && (
            <>
              <div className="px-3 sm:px-4 py-2 shrink-0">
                {submittedLbRun?.runId === currentRunId ? (
                  <div className="rounded-[7px] bg-[#0a2a28] border border-emerald-400/55 px-3 py-1.5 flex items-center justify-between gap-2 text-xs font-black text-emerald-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      {t.lbSubmittedBadge(submittedLbRun.rank, submittedLbRun.total)}
                    </span>
                    <span className="font-mono text-[#7ee8ff]">{score.toLocaleString()}</span>
                  </div>
                ) : (
                  <form onSubmit={onSubmitLeaderboard} className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={lbInputRef}
                        type="text"
                        value={lbNameInput}
                        onChange={(e) => {
                          setLbNameInput(e.target.value.slice(0, 20));
                          if (lbNameError) setLbNameError(null);
                        }}
                        maxLength={20}
                        placeholder={t.lbNicknamePlaceholder}
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-[6px] bg-slate-950/85 border border-sky-400/35 text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38e2ff]"
                      />
                      <button
                        type="submit"
                        disabled={lbSubmitting}
                        className="digital-primary-btn px-3.5 py-1.5 rounded-[6px] text-xs font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>{lbSubmitting ? t.lbSubmitting : t.lbSubmitAction}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-bold px-0.5 gap-2 min-w-0">
                      <span className="text-sky-200/75 truncate min-w-0 flex-1">
                        {score.toLocaleString()} · {accuracy}% · {currentRunSummary}
                      </span>
                      {lbNameError && <span className="text-rose-400 font-black shrink-0">{lbNameError}</span>}
                    </div>
                  </form>
                )}
              </div>
              <div className="digital-divider" />
            </>
          )}

          {/* Filter Zone 1: Presets + Brand Tabs */}
          <div className="px-3 sm:px-4 py-2 space-y-1.5 shrink-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="digital-seg-tray inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={onSelectExactPreset}
                  className={`px-2.5 py-1 rounded-[4px] text-[10.5px] font-black cursor-pointer ${
                    isViewingExactCurrentBoard ? 'digital-seg-btn-active' : 'digital-seg-btn'
                  }`}
                >
                  {t.lbExactPreset}
                </button>
                <button
                  type="button"
                  onClick={onSelectBroadPreset}
                  className={`px-2.5 py-1 rounded-[4px] text-[10.5px] font-black cursor-pointer ${
                    isViewingBroadBoard ? 'digital-seg-btn-indigo-active' : 'digital-seg-btn'
                  }`}
                >
                  {t.lbAllPreset}
                </button>
              </div>
              <span className="digital-well px-2 py-0.5 rounded-[4px] text-[10px] font-mono font-bold text-[#8eeaff] shrink-0">
                {t.lbTotalEntries(lbTotal)}
              </span>
            </div>

            <div className="digital-seg-tray w-full grid grid-cols-3 gap-0.5">
              {brandItems.map((b) => {
                const active = lbFilters.branch === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() =>
                      onUpdateFilters({ branch: lbFilters.branch === b.key ? 'ANY' : b.key })
                    }
                    className={`px-1 py-1.5 flex items-center justify-center gap-1 min-w-0 cursor-pointer ${
                      active
                        ? b.tone === 'indigo'
                          ? 'digital-seg-btn-indigo-active'
                          : 'digital-seg-btn-active'
                        : 'digital-seg-btn'
                    }`}
                  >
                    <span className="w-[15px] h-[15px] rounded-[3px] bg-white/95 p-[1.5px] flex items-center justify-center shrink-0">
                      <img src={b.icon} alt={b.alt} className="w-full h-full object-contain" draggable={false} />
                    </span>
                    <span className="flex flex-col items-start text-left leading-none">
                      <span className="text-[9px] sm:text-[10.5px] font-black whitespace-nowrap">
                        {b.line1}
                      </span>
                      {b.line2 && (
                        <span className="text-[7px] sm:text-[7.5px] font-bold opacity-85 leading-none mt-[1px] whitespace-nowrap">
                          {b.line2}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="digital-divider" />

          {/* Filter Zone 2: Song Type + Collab + Oshi + 5 OriginalStyleDropdowns (Unit / Count / Time / Year / Cue) */}
          <div className="px-3 sm:px-4 py-2 space-y-2 shrink-0">
            <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end">
              <div className="col-span-6 sm:col-span-5 flex flex-col gap-1 min-w-0">
                <span className="text-[9px] font-bold uppercase text-sky-200/70 leading-none">
                  {t.digitalTypeLabel}
                </span>
                <div className="digital-seg-tray grid grid-cols-3 gap-0.5 h-[28px]">
                  {(['original', 'all', 'cover'] as SongTypeFilter[]).map((val) => {
                    const active = lbFilters.songType === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() =>
                          onUpdateFilters({ songType: lbFilters.songType === val ? 'ANY' : val })
                        }
                        className={`text-[10px] font-black cursor-pointer ${
                          active ? 'digital-seg-btn-active' : 'digital-seg-btn'
                        }`}
                      >
                        {val === 'original' ? 'Original' : val === 'all' ? 'All' : 'Cover'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="col-span-6 sm:col-span-3 flex flex-col gap-1 min-w-0">
                <span className="text-[9px] font-bold uppercase text-sky-200/70 leading-none truncate">
                  {t.includeCollabsShort}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateFilters({
                      includeCollabs:
                        lbFilters.includeCollabs === '0'
                          ? '1'
                          : lbFilters.includeCollabs === '1'
                            ? 'ANY'
                            : '0',
                    })
                  }
                  className={`h-[28px] px-2 rounded-[6px] border text-[10px] font-black flex items-center justify-between gap-1 cursor-pointer ${
                    lbFilters.includeCollabs === '1'
                      ? 'bg-[#112a46] border-[#38e2ff]/65 text-[#7eeeff]'
                      : lbFilters.includeCollabs === '0'
                        ? 'bg-slate-950/75 border-sky-400/35 text-slate-200'
                        : 'bg-slate-950/60 border-slate-700/60 text-slate-400'
                  }`}
                >
                  <span className="truncate">
                    {lbFilters.includeCollabs === '1'
                      ? 'ON'
                      : lbFilters.includeCollabs === '0'
                        ? 'OFF'
                        : t.lbFilterAny}
                  </span>
                  <span
                    className={`w-[7px] h-[7px] rounded-full shrink-0 ${
                      lbFilters.includeCollabs === '1'
                        ? 'bg-[#38e2ff] shadow-[0_0_6px_#38e2ff]'
                        : lbFilters.includeCollabs === '0'
                          ? 'bg-slate-500'
                          : 'bg-amber-300/75'
                    }`}
                  />
                </button>
              </div>

              <div className="col-span-12 sm:col-span-4 flex flex-col gap-1 min-w-0">
                <span className="text-[9px] font-bold uppercase text-sky-200/70 leading-none">Oshi</span>
                <button
                  type="button"
                  onClick={onOpenOshiPicker}
                  className="h-[28px] rounded-[6px] bg-slate-950/75 border border-sky-400/30 hover:border-sky-300/75 p-[2px] flex items-center gap-1 cursor-pointer min-w-0"
                >
                  <span className="w-[22px] h-[22px] rounded-[4px] bg-[#081224] border border-sky-400/25 flex items-center justify-center shrink-0">
                    {lbSelectedTalentObj ? (
                      <span className="text-[12px] leading-none">{lbSelectedTalentObj.emoji}</span>
                    ) : (
                      <svg viewBox="0 0 20 20" className="w-3 h-3 text-sky-300/80 fill-current">
                        <circle cx="10" cy="6.5" r="3.3" />
                        <path d="M3.8 16.8c0-3.3 2.8-5.4 6.2-5.4s6.2 2.1 6.2 5.4H3.8z" />
                      </svg>
                    )}
                  </span>
                  <span className="flex-1 text-left text-[10.5px] font-bold text-[#c6f3ff] truncate">
                    {lbSelectedTalentObj
                      ? lbSelectedTalentObj.name
                      : lbFilters.talentFilter === 'ANY'
                        ? t.lbFilterAny
                        : t.oshiAllShort}
                  </span>
                  <ChevronDown className="w-3 h-3 text-sky-300/70 shrink-0 mr-1" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              <OriginalStyleDropdown
                label={t.groupLabel}
                options={lbGenOptions}
                value={lbFilters.genFilter}
                dimWhenValue="ANY"
                compact
                onChange={(val) => onUpdateFilters({ genFilter: val })}
              />
              <OriginalStyleDropdown
                label={t.countLabel}
                options={lbCountOptions}
                value={String(lbFilters.questionCount)}
                dimWhenValue="ANY"
                compact
                onChange={(val) =>
                  onUpdateFilters({ questionCount: val === 'ANY' ? 'ANY' : Number(val) })
                }
              />
              <OriginalStyleDropdown
                label={t.timeLabel}
                options={lbTimeOptions}
                value={lbFilters.timeLimit}
                dimWhenValue="ANY"
                compact
                onChange={(val) =>
                  onUpdateFilters({ timeLimit: val as 'ANY' | '0' | '15' | '30' })
                }
              />
              <OriginalStyleDropdown
                label={t.yearLabel}
                options={lbYearOptions}
                value={lbFilters.yearRange}
                dimWhenValue="ANY"
                compact
                onChange={(val) => onUpdateFilters({ yearRange: val })}
              />
              <div className="col-span-2 sm:col-span-1">
                <OriginalStyleDropdown
                  label={uiLang === 'ZH' ? '人聲定位' : t.offsetLabel}
                  options={lbOffsetOptions}
                  value={lbFilters.playOffset}
                  dimWhenValue="ANY"
                  compact
                  onChange={(val) =>
                    onUpdateFilters({ playOffset: val as PlayOffsetMode | 'ANY' })
                  }
                />
              </div>
            </div>
          </div>

          <div className="digital-divider" />

          {/* Scrollable Top 50 OLED Standings */}
          <div className="digital-well flex-1 min-h-[200px] overflow-y-auto jb-scroll mx-3 sm:mx-4 my-2.5 rounded-[8px] p-2 space-y-1.5">
            {lbLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-sky-200">
                <Disc3 className="w-7 h-7 animate-spin text-[#4ce4ff]" />
                <span className="text-xs font-bold">{t.lbLoading}</span>
              </div>
            ) : lbEntries.length === 0 ? (
              <div className="py-12 text-center text-xs font-bold text-slate-300/80 px-4">
                {t.lbEmpty}
              </div>
            ) : (
              lbEntries.map((entry) => {
                const isMine = submittedLbRun?.runId === entry.runId;
                const medalCls =
                  entry.rank === 1
                    ? 'bg-gradient-to-b from-[#f5e5ba] to-[#b5944d] text-[#1c1406] border-[#fff6dd]'
                    : entry.rank === 2
                      ? 'bg-gradient-to-b from-[#e2e8f0] to-[#94a3b8] text-[#0f172a] border-white/80'
                      : entry.rank === 3
                        ? 'bg-gradient-to-b from-[#e5b38c] to-[#a1653c] text-[#241005] border-[#fde2cc]'
                        : 'bg-[#172337] text-slate-200 border-slate-600/70';
                return (
                  <div
                    key={`${entry.runId}-${entry.rank}`}
                    className={`px-2.5 py-2 rounded-[6px] border flex items-center justify-between gap-2.5 ${
                      isMine
                        ? 'bg-[#122b44] border-[#4ce4ff]/85 shadow-[0_0_12px_rgba(56,226,255,0.28)]'
                        : 'bg-slate-900/75 border-sky-400/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className={`w-7 h-7 rounded-full border font-mono text-[11px] font-black flex items-center justify-center shrink-0 ${medalCls}`}
                      >
                        {entry.rank}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-white truncate">
                            {entry.playerName}
                          </span>
                          <span className="px-1.5 py-[1px] rounded bg-[#1d2e47] border border-sky-400/35 text-[9.5px] font-mono font-black text-[#7ee8ff] shrink-0">
                            {entry.rankBadge}
                          </span>
                          {isMine && (
                            <span className="px-1.5 py-[1px] rounded bg-emerald-500/20 border border-emerald-400/60 text-[9px] font-black text-emerald-200 shrink-0">
                              {t.partyYouTag}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-bold text-slate-400 truncate mt-0.5">
                          {formatEntrySummary(entry)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-black text-white tabular-nums leading-none">
                        {entry.score.toLocaleString()}
                      </div>
                      <div className="font-mono text-[10px] font-bold text-[#5eeeff] tabular-nums mt-0.5">
                        {entry.accuracy}% · ×{entry.maxCombo}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
