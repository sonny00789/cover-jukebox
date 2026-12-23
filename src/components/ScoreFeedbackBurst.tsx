import React from 'react';
import { Check, Clock, SkipForward, X } from 'lucide-react';

export type ScoreFeedbackType = 'correct' | 'wrong' | 'skip' | 'timeout';

export interface ScoreFeedbackData {
  /** Unique id per answer so the same outcome twice in a row still replays the animation. */
  id: number;
  type: ScoreFeedbackType;
  delta: number;
  combo: number;
}

interface ScoreFeedbackBurstProps {
  data: ScoreFeedbackData;
  label: string;
  pointsUnit: string;
  variant?: 'digital' | 'analog';
}

const SPARKS: { tx: string; ty: string; rot: string; kind: 'bar' | 'dot' | 'star'; tone: 'cyan' | 'indigo' | 'white' }[] = [
  { tx: '-118px', ty: '-58px', rot: '-28deg', kind: 'bar', tone: 'cyan' },
  { tx: '116px', ty: '-62px', rot: '32deg', kind: 'bar', tone: 'indigo' },
  { tx: '-138px', ty: '6px', rot: '20deg', kind: 'dot', tone: 'indigo' },
  { tx: '136px', ty: '10px', rot: '-22deg', kind: 'dot', tone: 'cyan' },
  { tx: '-92px', ty: '58px', rot: '40deg', kind: 'bar', tone: 'white' },
  { tx: '94px', ty: '56px', rot: '-35deg', kind: 'bar', tone: 'cyan' },
  { tx: '0px', ty: '-78px', rot: '15deg', kind: 'star', tone: 'white' },
  { tx: '-40px', ty: '74px', rot: '-12deg', kind: 'dot', tone: 'white' },
  { tx: '44px', ty: '-80px', rot: '60deg', kind: 'dot', tone: 'indigo' },
];

const TONE_CLASS: Record<'cyan' | 'indigo' | 'white', string> = {
  cyan: 'bg-[#5ce6ff] shadow-[0_0_10px_#38e2ff]',
  indigo: 'bg-[#8c9bff] shadow-[0_0_10px_#6f7dff]',
  white: 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]',
};

/**
 * Short-lived, non-blocking answer feedback burst (≈1.35s): big signed score delta + outcome word,
 * confetti sparks on correct, horizontal shake on wrong/timeout. Never intercepts pointer events.
 */
export const ScoreFeedbackBurst: React.FC<ScoreFeedbackBurstProps> = ({
  data,
  label,
  pointsUnit,
  variant = 'digital',
}) => {
  const { type, delta, combo } = data;
  const isCorrect = type === 'correct';
  const isSkip = type === 'skip';
  const isDigital = variant === 'digital';
  const signed = delta > 0 ? `+${delta}` : `${delta}`;

  const shellTone = isCorrect
    ? isDigital
      ? 'bg-gradient-to-b from-[#0b3a33] to-[#062520] border-emerald-300/90 text-emerald-100 shadow-[0_0_34px_rgba(52,211,153,0.55),0_18px_44px_rgba(0,0,0,0.75)]'
      : 'bg-gradient-to-b from-[#e9fff6] via-[#b9f2dc] to-[#7fd8b7] border-[#0f3d31] text-[#062a20] shadow-[0_18px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.95)]'
    : isSkip
      ? isDigital
        ? 'bg-gradient-to-b from-[#3a2c0b] to-[#241a06] border-amber-300/90 text-amber-100 shadow-[0_0_30px_rgba(251,191,36,0.45),0_18px_44px_rgba(0,0,0,0.75)]'
        : 'bg-gradient-to-b from-[#fff8e3] via-[#f6e2a8] to-[#e2c06a] border-[#4a3608] text-[#2e2104] shadow-[0_18px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.95)]'
      : isDigital
        ? 'bg-gradient-to-b from-[#3d0e1d] to-[#250812] border-rose-300/90 text-rose-100 shadow-[0_0_30px_rgba(251,113,133,0.5),0_18px_44px_rgba(0,0,0,0.75)]'
        : 'bg-gradient-to-b from-[#fff0f2] via-[#f6c3cc] to-[#e48b9b] border-[#4a0f1c] text-[#2e0610] shadow-[0_18px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.95)]';

  const iconTone = isCorrect
    ? 'bg-emerald-400 text-[#04231b]'
    : isSkip
      ? 'bg-amber-400 text-[#2a1d02]'
      : 'bg-rose-400 text-[#2a0610]';

  return (
    <div
      key={data.id}
      className="pointer-events-none fixed inset-0 z-[46] flex items-center justify-center"
      role="status"
      aria-live="assertive"
      data-score-burst={type}
    >
      <div
        aria-hidden="true"
        className="score-burst-flash pointer-events-none absolute inset-0"
        style={{
          background: isCorrect
            ? 'radial-gradient(ellipse at center, rgba(52,211,153,0.34) 0%, rgba(52,211,153,0.10) 38%, transparent 70%)'
            : isSkip
              ? 'radial-gradient(ellipse at center, rgba(251,191,36,0.26) 0%, rgba(251,191,36,0.08) 38%, transparent 70%)'
              : 'radial-gradient(ellipse at center, rgba(251,113,133,0.30) 0%, rgba(251,113,133,0.09) 38%, transparent 70%)',
        }}
      />
      <div className="score-burst-life relative flex flex-col items-center gap-2">
        {isCorrect && (
          <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            {SPARKS.map((s, i) => (
              <span
                key={i}
                style={{ '--tx': s.tx, '--ty': s.ty, '--rot': s.rot } as React.CSSProperties}
                className="score-burst-spark absolute"
              >
                {s.kind === 'star' ? (
                  <span className={`block w-3 h-3 rotate-45 rounded-[2px] ${TONE_CLASS[s.tone]}`} />
                ) : s.kind === 'dot' ? (
                  <span className={`block w-2.5 h-2.5 rounded-full ${TONE_CLASS[s.tone]}`} />
                ) : (
                  <span className={`block w-4 h-1.5 rounded-full ${TONE_CLASS[s.tone]}`} />
                )}
              </span>
            ))}
          </div>
        )}

        <div
          className={`relative flex items-center gap-3.5 px-7 py-3.5 sm:px-9 sm:py-4 rounded-[18px] border-2 ${shellTone} ${
            isCorrect || isSkip ? 'score-burst-pop' : 'score-burst-shake'
          }`}
        >
          <span className={`w-11 h-11 sm:w-12 sm:h-12 rounded-[12px] flex items-center justify-center shrink-0 ${iconTone}`}>
            {isCorrect ? (
              <Check className="w-7 h-7 stroke-[3]" />
            ) : isSkip ? (
              <SkipForward className="w-6 h-6 stroke-[2.6]" />
            ) : type === 'timeout' ? (
              <Clock className="w-6 h-6 stroke-[2.6]" />
            ) : (
              <X className="w-7 h-7 stroke-[3]" />
            )}
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[13px] sm:text-[15px] font-black tracking-[0.16em] uppercase opacity-90">{label}</span>
            <span className="mt-1 font-mono font-black tabular-nums text-[40px] sm:text-[48px] tracking-tight">
              {signed}
              <span className="ml-1 text-[15px] sm:text-[18px] font-black opacity-85">{pointsUnit}</span>
            </span>
          </span>
        </div>

        {isCorrect && combo >= 2 && (
          <span
            className={`score-burst-pop px-3 py-1 rounded-full border text-[11px] sm:text-xs font-black font-mono tracking-[0.14em] ${
              isDigital
                ? 'bg-[#0b1a33]/95 border-[#5ce6ff]/80 text-[#8ff0ff] shadow-[0_0_14px_rgba(56,226,255,0.45)]'
                : 'bg-[#0e1a2c] border-[#cfe0f2] text-[#e8f4ff] shadow-[0_6px_14px_rgba(0,0,0,0.5)]'
            }`}
          >
            {combo} COMBO
          </span>
        )}
      </div>
    </div>
  );
};
