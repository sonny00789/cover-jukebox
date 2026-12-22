/*
 * CNC Brushed-Aluminum "遊戲規則與計分方式" Modal
 * Faithfully matches the clear dual-panel rules & scoring specification:
 *  - Left panel: 玩法流程 (1s default clip, extend 3s/5s, click DJ platter, keyboard shortcuts, Party 15s/30s)
 *  - Right panel: 計分規則（每題最高 20 分）: 1s +20 / 3s +10 / 5s +3 / Skip -5 / Wrong or Timeout -10
 */

import React from 'react';
import { Music2, Trophy, X } from 'lucide-react';

interface RulesModalProps {
  onClose: () => void;
  labels: {
    modalTitle: string;
    flowHeading: string;
    flowStep1: string;
    flowStep2: string;
    flowStep3: string;
    flowStep4: string;
    flowStep5: string;
    scoringHeading: string;
    stage1Label: string;
    stage3Label: string;
    stage5Label: string;
    skipLabel: string;
    wrongTimeoutLabel: string;
    ptsUnit: string;
    gotItBtn: string;
  };
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose, labels }) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#040912]/82 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={labels.modalTitle}
    >
      <div
        className="cnc-faceplate w-full max-w-[740px] max-h-[90svh] !rounded-[12px] overflow-y-auto jb-scroll shadow-[0_24px_60px_rgba(0,0,0,0.92),0_0_0_2px_rgba(12,20,34,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 4 Machined Corner Micro-Screws */}
        <span aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />

        {/* Header */}
        <div className="px-4 py-2.5 flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0 flex-1 pt-[1px]">
            <span className="w-[7px] h-[7px] mt-[6px] rounded-full bg-[#27c7ff] border border-slate-900 shadow-[0_0_6px_#27c7ff] shrink-0" />
            <h2 className="text-sm sm:text-base font-black text-[#0f1b2d] leading-snug break-words drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
              {labels.modalTitle}
            </h2>
          </div>
          <div className="hw-key-slot shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="hw-key p-1 rounded-[4px] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="cnc-groove" />

        {/* Dual-Column Body (Flow + Scoring Matrix) */}
        <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
          {/* Left Panel: Gameplay Flow */}
          <div className="ticket-paper-surface rounded-[10px] border-2 border-[#314056] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_rgba(0,0,0,0.35)] p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 text-[#0f2342] font-black text-sm">
              <Music2 className="w-4 h-4 text-[#0284c7] shrink-0" />
              <span>{labels.flowHeading}</span>
            </div>
            <ul className="space-y-2 text-[12.5px] font-bold text-[#1e293b] leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-[#0284c7] mt-0.5 shrink-0">•</span>
                <span>{labels.flowStep1}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#0284c7] mt-0.5 shrink-0">•</span>
                <span>{labels.flowStep2}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#0284c7] mt-0.5 shrink-0">•</span>
                <span>{labels.flowStep3}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#0284c7] mt-0.5 shrink-0">•</span>
                <span>{labels.flowStep4}</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#0284c7] mt-0.5 shrink-0">•</span>
                <span>{labels.flowStep5}</span>
              </li>
            </ul>
          </div>

          {/* Right Panel: Scoring Rules (Max 20 pts per question) */}
          <div className="rounded-[10px] bg-gradient-to-b from-[#0b1322] via-[#101c30] to-[#08101e] border-2 border-slate-600/85 shadow-[inset_0_3px_12px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-[#7ee8ff] font-black text-sm">
                <Trophy className="w-4 h-4 text-[#f3dfa8] shrink-0" />
                <span>{labels.scoringHeading}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="ticket-paper-surface rounded-[7px] border border-[#b8a47e] px-3 py-2 flex items-center justify-between gap-1.5">
                  <span className="text-xs font-black text-[#0f172a]">{labels.stage1Label}</span>
                  <span className="font-mono text-sm font-black text-[#0284c7] tabular-nums">+20</span>
                </div>
                <div className="ticket-paper-surface rounded-[7px] border border-[#b8a47e] px-3 py-2 flex items-center justify-between gap-1.5">
                  <span className="text-xs font-black text-[#0f172a]">{labels.stage3Label}</span>
                  <span className="font-mono text-sm font-black text-[#2563eb] tabular-nums">+10</span>
                </div>
                <div className="ticket-paper-surface rounded-[7px] border border-[#b8a47e] px-3 py-2 flex items-center justify-between gap-1.5">
                  <span className="text-xs font-black text-[#0f172a]">{labels.stage5Label}</span>
                  <span className="font-mono text-sm font-black text-[#4f46e5] tabular-nums">+3</span>
                </div>
                <div className="rounded-[7px] bg-[#1a2538] border border-slate-500/80 px-3 py-2 flex items-center justify-between gap-1.5">
                  <span className="text-xs font-black text-slate-200">{labels.skipLabel}</span>
                  <span className="font-mono text-sm font-black text-amber-300 tabular-nums">-5</span>
                </div>
              </div>

              {/* Wrong Answer / Timeout Bar */}
              <div className="rounded-[8px] bg-[#1b1122] border border-rose-400/60 px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-black text-rose-100">{labels.wrongTimeoutLabel}</span>
                <span className="font-mono text-sm font-black text-rose-300 tabular-nums shrink-0">
                  -10 {labels.ptsUnit}
                </span>
              </div>
            </div>

            {/* Single Primary Confirm Button */}
            <div className="start-bezel-well w-full h-[42px]">
              <button
                type="button"
                onClick={onClose}
                className="start-glass-bar w-full h-full rounded-[6px] text-sm font-black tracking-wide flex items-center justify-center cursor-pointer"
              >
                <span className="relative z-10">{labels.gotItBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
