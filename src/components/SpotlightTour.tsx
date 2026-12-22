/*
 * CNC Brushed-Aluminum Interactive Spotlight Walkthrough (與點唱機面板同規格的實體 CNC 導覽模組!)
 * Matches Concept 1 .cnc-faceplate aluminum craftsmanship:
 *  - 4 machined corner micro-screws, engraved .cnc-groove parting lines, brushed-steel directional pointer lug
 *  - Recessed dark-glass instrument readout bay for clear high-contrast step copy
 *  - Physical recessed circular LED step indicator array + chamfered .hw-key-slot / .hw-key chrome controls
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface SpotlightStepItem {
  targetId: string;
  pill: string;
  title: string;
  desc: string;
  bullets?: {
    tag: string;
    text: string;
    tone?: 'cyan' | 'indigo';
  }[];
}

interface SpotlightTourProps {
  steps: SpotlightStepItem[];
  stepIndex: number;
  badgeLabel: string;
  prevLabel: string;
  nextLabel: string;
  startLabel: string;
  skipLabel: string;
  variant?: 'digital' | 'analog';
  onStepChange: (nextIndex: number) => void;
  onFinish: () => void;
}

interface BoxRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

type Placement = 'right' | 'left' | 'bottom' | 'top' | 'center';

export const SpotlightTour: React.FC<SpotlightTourProps> = ({
  steps,
  stepIndex,
  badgeLabel,
  prevLabel,
  nextLabel,
  startLabel,
  skipLabel,
  variant = 'digital',
  onStepChange,
  onFinish,
}) => {
  const isDigital = variant === 'digital';
  const step = steps[stepIndex] || steps[0];
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [targetRect, setTargetRect] = useState<BoxRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [cardSize, setCardSize] = useState({ w: 356, h: 230 });

  const measureTarget = useCallback(() => {
    if (!step) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.querySelector(`[data-tour="${step.targetId}"]`) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      setTargetRect(null);
      return;
    }
    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [step]);

  useEffect(() => {
    if (!step) return;
    const el = document.querySelector(`[data-tour="${step.targetId}"]`) as HTMLElement | null;
    if (el) {
      const r = el.getBoundingClientRect();
      const outOfView = r.top < 14 || r.bottom > window.innerHeight - 14;
      if (outOfView) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }
    measureTarget();
    const t1 = window.setTimeout(measureTarget, 140);
    const t2 = window.setTimeout(measureTarget, 360);
    const t3 = window.setTimeout(measureTarget, 620);

    window.addEventListener('resize', measureTarget, { passive: true });
    window.addEventListener('scroll', measureTarget, { passive: true, capture: true });
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, { capture: true });
    };
  }, [step, measureTarget]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const r = card.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setCardSize({ w: r.width, h: r.height });
    }
  }, [stepIndex, viewport.w]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFinish();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (stepIndex < steps.length - 1) onStepChange(stepIndex + 1);
        else onFinish();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (stepIndex > 0) onStepChange(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepIndex, steps.length, onStepChange, onFinish]);

  if (!step) return null;

  const pad = 7;
  const spot: BoxRect | null = targetRect
    ? {
        top: Math.max(4, targetRect.top - pad),
        left: Math.max(4, targetRect.left - pad),
        width: Math.min(viewport.w - 8, targetRect.width + pad * 2),
        height: Math.min(viewport.h - 8, targetRect.height + pad * 2),
      }
    : null;

  const margin = 14;
  const gap = 16;
  const isOverviewStep = step?.targetId === '__overview__';
  const cw = Math.min(isOverviewStep ? 440 : 376, viewport.w - margin * 2);
  const ch = cardSize.h || (isOverviewStep ? 310 : 230);

  let placement: Placement = 'center';
  let cardLeft = Math.round((viewport.w - cw) / 2);
  let cardTop = Math.round((viewport.h - ch) / 2);

  if (spot) {
    const spaceRight = viewport.w - (spot.left + spot.width) - margin;
    const spaceLeft = spot.left - margin;
    const spaceBottom = viewport.h - (spot.top + spot.height) - margin;
    const spaceTop = spot.top - margin;

    if (viewport.w >= 900) {
      if (spaceRight >= cw + gap) {
        placement = 'right';
        cardLeft = spot.left + spot.width + gap;
        cardTop = spot.top + spot.height / 2 - ch / 2;
      } else if (spaceLeft >= cw + gap) {
        placement = 'left';
        cardLeft = spot.left - cw - gap;
        cardTop = spot.top + spot.height / 2 - ch / 2;
      } else if (spaceBottom >= ch + gap) {
        placement = 'bottom';
        cardLeft = spot.left + spot.width / 2 - cw / 2;
        cardTop = spot.top + spot.height + gap;
      } else if (spaceTop >= ch + gap) {
        placement = 'top';
        cardLeft = spot.left + spot.width / 2 - cw / 2;
        cardTop = spot.top - ch - gap;
      } else {
        placement = spaceBottom >= spaceTop ? 'bottom' : 'top';
        cardLeft = spot.left + spot.width / 2 - cw / 2;
        cardTop = placement === 'bottom' ? spot.top + spot.height + gap : spot.top - ch - gap;
      }
    } else {
      if (spaceBottom >= ch + gap) {
        placement = 'bottom';
        cardLeft = (viewport.w - cw) / 2;
        cardTop = spot.top + spot.height + gap;
      } else if (spaceTop >= ch + gap) {
        placement = 'top';
        cardLeft = (viewport.w - cw) / 2;
        cardTop = spot.top - ch - gap;
      } else {
        placement = spaceBottom >= spaceTop ? 'bottom' : 'top';
        cardLeft = (viewport.w - cw) / 2;
        cardTop = placement === 'bottom' ? viewport.h - ch - margin : margin;
      }
    }

    cardLeft = Math.max(margin, Math.min(viewport.w - cw - margin, Math.round(cardLeft)));
    cardTop = Math.max(margin, Math.min(viewport.h - ch - margin, Math.round(cardTop)));
  }

  const spotCx = spot ? spot.left + spot.width / 2 : viewport.w / 2;
  const spotCy = spot ? spot.top + spot.height / 2 : viewport.h / 2;
  const arrowX = Math.max(26, Math.min(cw - 26, Math.round(spotCx - cardLeft)));
  const arrowY = Math.max(28, Math.min(ch - 28, Math.round(spotCy - cardTop)));

  const isLast = stepIndex >= steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={`${badgeLabel}: ${step.title}`}
    >
      <div className="fixed inset-0 bg-transparent" aria-hidden="true" />

      {/* Precision Machined Spotlight Cutout Frame + Calibration L-Brackets */}
      {spot ? (
        <div
          aria-hidden="true"
          style={{
            top: `${spot.top}px`,
            left: `${spot.left}px`,
            width: `${spot.width}px`,
            height: `${spot.height}px`,
            boxShadow:
              '0 0 0 9999px rgba(4, 9, 18, 0.78), 0 0 22px rgba(39, 199, 255, 0.58), inset 0 0 10px rgba(92, 225, 255, 0.2)',
          }}
          className="pointer-events-none fixed rounded-[11px] border-2 border-[#7ee8ff]/90 transition-[top,left,width,height] duration-300 ease-out"
        >
          {/* 4 Brushed-Steel Optical Calibration Corner Brackets */}
          <span className="absolute -top-[4px] -left-[4px] w-3.5 h-3.5 border-t-[3px] border-l-[3px] border-[#e2ecf7] rounded-tl-[4px]" />
          <span className="absolute -top-[4px] -right-[4px] w-3.5 h-3.5 border-t-[3px] border-r-[3px] border-[#e2ecf7] rounded-tr-[4px]" />
          <span className="absolute -bottom-[4px] -left-[4px] w-3.5 h-3.5 border-b-[3px] border-l-[3px] border-[#e2ecf7] rounded-bl-[4px]" />
          <span className="absolute -bottom-[4px] -right-[4px] w-3.5 h-3.5 border-b-[3px] border-r-[3px] border-[#e2ecf7] rounded-br-[4px]" />

          {/* Riveted CNC Aluminum Step Tag pinned to spotlight upper-left */}
          <span className="absolute -top-[14px] left-3 max-w-[calc(100vw-32px)] px-2.5 py-[2.5px] rounded-[5px] bg-gradient-to-b from-[#dce4ee] via-[#b4c0cf] to-[#8a97a9] text-[#0c1626] border border-slate-900/90 font-mono text-[10px] font-black tracking-wider shadow-[0_3px_8px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.9)] leading-tight flex items-center gap-1.5">
            <span className="w-[5px] h-[5px] rounded-full bg-[#27c7ff] border border-slate-900 shadow-[0_0_5px_#27c7ff] shrink-0" />
            <span>{String(stepIndex + 1).padStart(2, '0')} · {step.pill}</span>
          </span>
        </div>
      ) : (
        <div className="fixed inset-0 bg-slate-950/78 pointer-events-none" />
      )}

      {/* Auto-Positioned Concept 1 CNC Brushed-Aluminum Coachmark Faceplate */}
      <div
        ref={cardRef}
        style={{
          top: `${cardTop}px`,
          left: `${cardLeft}px`,
          width: `${cw}px`,
        }}
        className="fixed z-20 transition-[top,left] duration-300 ease-out"
      >
        {/* Directional Pointer Lug */}
        {spot && placement === 'right' && (
          <span
            aria-hidden="true"
            style={{ top: `${arrowY - 7}px` }}
            className={`absolute -left-[7px] w-3.5 h-3.5 rotate-45 z-10 ${
              isDigital
                ? 'bg-[#0c1a30] border-l-[1.5px] border-b-[1.5px] border-[#96a5b8]'
                : 'bg-[#9faab9] border-l-2 border-b-2 border-[#182436]'
            }`}
          />
        )}
        {spot && placement === 'left' && (
          <span
            aria-hidden="true"
            style={{ top: `${arrowY - 7}px` }}
            className={`absolute -right-[7px] w-3.5 h-3.5 rotate-45 z-10 ${
              isDigital
                ? 'bg-[#0c1a30] border-r-[1.5px] border-t-[1.5px] border-[#96a5b8]'
                : 'bg-[#9faab9] border-r-2 border-t-2 border-[#182436]'
            }`}
          />
        )}
        {spot && placement === 'bottom' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowX - 7}px` }}
            className={`absolute -top-[7px] w-3.5 h-3.5 rotate-45 z-10 ${
              isDigital
                ? 'bg-[#0f1f38] border-l-[1.5px] border-t-[1.5px] border-[#96a5b8]'
                : 'bg-[#bac4d1] border-l-2 border-t-2 border-[#182436]'
            }`}
          />
        )}
        {spot && placement === 'top' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowX - 7}px` }}
            className={`absolute -bottom-[7px] w-3.5 h-3.5 rotate-45 z-10 ${
              isDigital
                ? 'bg-[#0a1528] border-r-[1.5px] border-b-[1.5px] border-[#96a5b8]'
                : 'bg-[#8c98a8] border-r-2 border-b-2 border-[#182436]'
            }`}
          />
        )}

        {/* Module Shell (Matches B-Version Digital OLED or A-Version Brushed Aluminum!) */}
        <div
          className={`${
            isDigital
              ? 'digital-faceplate !rounded-[11px] shadow-[0_22px_52px_rgba(0,0,0,0.9)]'
              : 'cnc-faceplate !rounded-[12px] shadow-[0_22px_52px_rgba(0,0,0,0.88),0_0_0_2px_rgba(12,20,34,0.95)]'
          } overflow-hidden`}
        >
          {!isDigital && (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
            </>
          )}

          {/* ZONE 1: Header Bar */}
          <div className="px-4 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 min-w-0">
              <span
                className={`text-[11px] font-black tracking-wide leading-tight ${
                  isDigital
                    ? 'text-[#8eeeff]'
                    : 'text-[#101c2e] drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]'
                }`}
              >
                {badgeLabel}
              </span>
              <span className="px-2 py-[2px] rounded-[4px] bg-[#0c1422] border border-sky-400/35 text-[#5eeeff] font-mono text-[10px] font-black tabular-nums shrink-0">
                {String(stepIndex + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isDigital ? (
                <>
                  <button
                    type="button"
                    onClick={onFinish}
                    className="digital-secondary-btn px-2 py-[3px] rounded-[5px] text-[10px] font-bold cursor-pointer"
                  >
                    {skipLabel}
                  </button>
                  <button
                    type="button"
                    onClick={onFinish}
                    aria-label={skipLabel}
                    className="digital-secondary-btn p-[4px] rounded-[5px] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <div className="hw-key-slot">
                    <button
                      type="button"
                      onClick={onFinish}
                      className="hw-key px-2 py-[2px] rounded-[4px] text-[10px] font-black cursor-pointer"
                    >
                      {skipLabel}
                    </button>
                  </div>
                  <div className="hw-key-slot">
                    <button
                      type="button"
                      onClick={onFinish}
                      aria-label={skipLabel}
                      className="hw-key p-[3px] rounded-[4px] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className={isDigital ? 'digital-divider' : 'cnc-groove'} />

          {/* ZONE 2: Readout Screen + Step Dots */}
          <div className="px-3.5 py-2.5 space-y-2.5">
            <div
              className={
                isDigital
                  ? 'digital-well rounded-[7px] px-3 py-2.5'
                  : 'rounded-[7px] bg-gradient-to-b from-[#0b1322] via-[#101c30] to-[#09111e] border border-slate-700/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.62)] px-3 py-2.5'
              }
            >
              <h3 className="text-[14.5px] font-black text-[#f4f7fb] leading-snug">{step.title}</h3>
              <p className="text-[12px] text-[#c3d2e4] leading-relaxed mt-1">{step.desc}</p>
              {step.bullets && step.bullets.length > 0 && (
                <div className="mt-2.5 space-y-2">
                  {step.bullets.map((b) => (
                    <div
                      key={b.tag}
                      className={`rounded-[6px] border px-2.5 py-2 ${
                        b.tone === 'indigo'
                          ? 'bg-[#131836]/85 border-indigo-400/40'
                          : 'bg-[#092036]/85 border-[#38e2ff]/45'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-[6px] h-[6px] rounded-full shrink-0 ${
                            b.tone === 'indigo'
                              ? 'bg-indigo-400 shadow-[0_0_6px_#818cf8]'
                              : 'bg-[#38e2ff] shadow-[0_0_6px_#38e2ff]'
                          }`}
                        />
                        <span
                          className={`text-[10.5px] font-black tracking-wide uppercase ${
                            b.tone === 'indigo' ? 'text-indigo-200' : 'text-[#7eeeff]'
                          }`}
                        >
                          {b.tag}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-slate-200/95 leading-snug mt-1">
                        {b.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-2">
              {steps.map((st, idx) => {
                const active = idx === stepIndex;
                return (
                  <button
                    key={st.targetId}
                    type="button"
                    aria-label={`${idx + 1}. ${st.title}`}
                    onClick={() => onStepChange(idx)}
                    className="w-[14px] h-[14px] rounded-full bg-[#152031] border border-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`w-[7px] h-[7px] rounded-full transition-all duration-150 ${
                        active
                          ? 'bg-[#48e5ff] shadow-[0_0_8px_#27c7ff]'
                          : 'bg-slate-600/70 hover:bg-slate-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className={isDigital ? 'digital-divider' : 'cnc-groove'} />

          {/* ZONE 3: Navigation Keys */}
          <div className="px-3.5 py-2 grid grid-cols-2 gap-2">
            {isDigital ? (
              <>
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                  className="digital-secondary-btn w-full h-[36px] px-2 rounded-[6px] text-xs font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer disabled:opacity-35"
                >
                  <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">{prevLabel}</span>
                </button>
                {!isLast ? (
                  <button
                    type="button"
                    onClick={() => onStepChange(stepIndex + 1)}
                    className="digital-primary-btn w-full h-[36px] px-2 rounded-[6px] text-xs font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer"
                  >
                    <span className="whitespace-nowrap">{nextLabel}</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onFinish}
                    className="digital-primary-btn w-full h-[36px] px-2 rounded-[6px] text-xs font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer"
                  >
                    <span className="whitespace-nowrap">{startLabel}</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="hw-key-slot min-w-0">
                  <button
                    type="button"
                    disabled={stepIndex === 0}
                    onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                    className="hw-key w-full h-[32px] px-2 rounded-[5px] text-xs font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer disabled:opacity-35"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">{prevLabel}</span>
                  </button>
                </div>
                <div className="start-bezel-well h-[36px] !p-[2.5px] !rounded-[7px] min-w-0">
                  {!isLast ? (
                    <button
                      type="button"
                      onClick={() => onStepChange(stepIndex + 1)}
                      className="start-glass-bar w-full h-full px-2 rounded-[5px] text-xs font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer"
                    >
                      <span className="relative z-10 whitespace-nowrap">{nextLabel}</span>
                      <ChevronRight className="w-3.5 h-3.5 relative z-10 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onFinish}
                      className="start-glass-bar w-full h-full px-2 rounded-[5px] text-xs font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer"
                    >
                      <span className="relative z-10 whitespace-nowrap">{startLabel}</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
