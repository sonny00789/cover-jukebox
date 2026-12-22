import React, { useEffect } from 'react';
import { ArrowRight, Compass, Disc3, Music2, X } from 'lucide-react';

interface WelcomeChoiceModalProps {
  title: string;
  quizTag: string;
  quizDesc: string;
  jukeboxTag: string;
  jukeboxDesc: string;
  playNowBtn: string;
  tourBtn: string;
  closeLabel: string;
  variant?: 'digital' | 'analog';
  onPlayNow: () => void;
  onStartTour: () => void;
  onDismiss: () => void;
}

/**
 * Context-in-Place First-Visit Split-Intent Card (NN/g Orientation + Chameleon User-Triggered Intent).
 * Shows above the live jukebox lobby ONLY on first visit (never blocks returning visitors or ?room= joins),
 * framing the dual purpose (Song Quiz x Random Jukebox) in 3 seconds and letting the user choose their path.
 */
export const WelcomeChoiceModal: React.FC<WelcomeChoiceModalProps> = ({
  title,
  quizTag,
  quizDesc,
  jukeboxTag,
  jukeboxDesc,
  playNowBtn,
  tourBtn,
  closeLabel,
  variant = 'digital',
  onPlayNow,
  onStartTour,
  onDismiss,
}) => {
  const isDigital = variant === 'digital';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-3.5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-welcome-modal="1"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <div
        className={`w-full max-w-[468px] overflow-hidden ftue-hint-enter ${
          isDigital
            ? 'digital-faceplate !rounded-[12px] shadow-[0_24px_60px_rgba(0,0,0,0.92),0_0_28px_rgba(56,226,255,0.22)]'
            : 'cnc-faceplate !rounded-[12px] shadow-[0_24px_60px_rgba(0,0,0,0.9)]'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-2.5 flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2 min-w-0 flex-1 pt-[1px]">
            <span className="w-[7px] h-[7px] mt-[5px] rounded-full bg-[#38e2ff] shadow-[0_0_8px_#38e2ff] shrink-0" />
            <h2
              className={`text-[13px] sm:text-[14px] font-black tracking-wide leading-snug break-keep [overflow-wrap:break-word] ${
                isDigital ? 'text-[#eef8ff]' : 'text-[#0e1a2c]'
              }`}
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={closeLabel}
            data-welcome-close="1"
            className={`${
              isDigital ? 'digital-secondary-btn' : 'hw-key'
            } p-1.5 rounded-[6px] shrink-0 cursor-pointer`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className={isDigital ? 'digital-divider' : 'cnc-groove'} />

        {/* 2-Purpose Value Framing (3-Second Rule: Scannable in 1 glance!) */}
        <div className="px-4 py-3 space-y-2">
          <div className="rounded-[8px] border border-[#38e2ff]/40 bg-[#081d33]/90 px-3 py-2.5 flex items-start gap-2.5">
            <span className="w-7 h-7 rounded-[6px] bg-[#0e3252] border border-[#38e2ff]/55 flex items-center justify-center shrink-0 mt-0.5">
              <Music2 className="w-4 h-4 text-[#6ee7ff]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-black tracking-wide text-[#7eeeff]">{quizTag}</div>
              <p className="text-[12px] text-slate-100/95 leading-snug mt-0.5">{quizDesc}</p>
            </div>
          </div>

          <div className="rounded-[8px] border border-indigo-400/35 bg-[#121633]/90 px-3 py-2.5 flex items-start gap-2.5">
            <span className="w-7 h-7 rounded-[6px] bg-[#1e2252] border border-indigo-400/50 flex items-center justify-center shrink-0 mt-0.5">
              <Disc3 className="w-4 h-4 text-indigo-300" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-black tracking-wide text-indigo-200">{jukeboxTag}</div>
              <p className="text-[12px] text-slate-200/95 leading-snug mt-0.5">{jukeboxDesc}</p>
            </div>
          </div>
        </div>

        <div className={isDigital ? 'digital-divider' : 'cnc-groove'} />

        {/* Dual Action Footer: Direct Play vs 3-Step Spatial Tour */}
        <div className="px-4 py-3 flex flex-col gap-2">
          <button
            type="button"
            data-audio-self-handled="1"
            data-welcome-play="1"
            onClick={onPlayNow}
            className="digital-primary-btn w-full min-h-[44px] py-2 px-4 rounded-[8px] text-[14.5px] font-black tracking-wide inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
          >
            <span>{playNowBtn}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            data-welcome-tour="1"
            onClick={onStartTour}
            className="digital-secondary-btn w-full min-h-[38px] py-1.5 px-4 rounded-[8px] text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 text-center leading-snug cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#5ce6ff] shrink-0" />
            <span>{tourBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
