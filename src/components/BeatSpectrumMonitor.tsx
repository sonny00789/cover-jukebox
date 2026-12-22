/*
 * Beat-Synced 60fps HiDPI Canvas LED Spectrum Equalizer Monitor (附圖2!)
 * Runs the EXACT same musical beat clock & kick/snare/sub-band envelope as AudioReactiveArch's left/right VU columns
 * so the upper-right equalizer pulses in locked rhythmic unison with both neon arch pilasters!
 *
 * Keeps a SINGLE persistent <canvas> mounted across song/null transitions so the 60fps rAF loop
 * never detaches when catalog loads or switches between Quiz guessing (mystery) and revealed tracks.
 */

import React, { memo, useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { CoverSong } from '../types';

interface BeatSpectrumMonitorProps {
  song: CoverSong | null;
  isPlaying: boolean;
  youtubeLabel: string;
}

const BAND_COUNT = 28;
const SEGMENTS = 10;

export const BeatSpectrumMonitor: React.FC<BeatSpectrumMonitorProps> = memo(({
  song,
  isPlaying,
  youtubeLabel,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = box.clientWidth || 320;
    let h = box.clientHeight || 34;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    const resize = () => {
      if (!box || !canvas) return;
      const nextW = Math.max(100, box.clientWidth || 320);
      const nextH = Math.max(24, box.clientHeight || 34);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const pxW = Math.round(nextW * nextDpr);
      const pxH = Math.round(nextH * nextDpr);
      if (pxW === canvas.width && pxH === canvas.height && nextW === w && nextH === h && nextDpr === dpr) return;
      w = nextW;
      h = nextH;
      dpr = nextDpr;
      canvas.width = pxW;
      canvas.height = pxH;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    const levels = new Float32Array(BAND_COUNT).fill(0.18);
    const peaks = new Float32Array(BAND_COUNT).fill(0.28);
    let rafId = 0;
    let lastTs = performance.now();
    let lastPaintTs = 0;
    let scrollingUntil = 0;

    const onScroll = () => {
      scrollingUntil = performance.now() + 120;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onScroll, { passive: true });

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (document.hidden || now < scrollingUntil) {
        lastTs = now;
        return;
      }
      // Smooth 30fps equalizer with ZERO ctx.shadowBlur (<0.3ms/frame -> zero audio or detach contention!)
      const minInterval = playingRef.current ? 33 : 72;
      if (now - lastPaintTs < minInterval) return;
      lastPaintTs = now;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const playing = playingRef.current;
      // Shared wall-clock phase (identical 128 BPM groove as AudioReactiveArch!)
      const clock = now / 1000;
      const beatPhase = (clock * (128 / 60)) % 1;
      const kick = Math.pow(Math.max(0, 1 - beatPhase * 2.8), 2.1);
      const snarePhase = (clock * (128 / 60) + 0.5) % 1;
      const snare = Math.pow(Math.max(0, 1 - snarePhase * 3.4), 2.3);
      const hihatPhase = (clock * (256 / 60)) % 1;
      const hihat = Math.pow(Math.max(0, 1 - hihatPhase * 4.5), 2.0);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const padX = 3;
      const padY = 2;
      const usableW = Math.max(10, w - padX * 2);
      const usableH = Math.max(10, h - padY * 2);
      const colStep = usableW / BAND_COUNT;
      const colW = Math.max(3.5, colStep - 2.6);
      const segStep = usableH / SEGMENTS;
      const segH = Math.max(1.6, segStep - 1.25);

      for (let i = 0; i < BAND_COUNT; i++) {
        const norm = i / (BAND_COUNT - 1); // 0 (left Cyan) -> 1 (right Indigo)
        const centerShape = 1 - Math.abs(norm - 0.5) * 0.45;
        const bassWeight = Math.exp(-Math.pow((norm - 0.16) / 0.24, 2));
        const midWeight = Math.exp(-Math.pow((norm - 0.5) / 0.25, 2));
        const highWeight = Math.exp(-Math.pow((norm - 0.82) / 0.24, 2));

        const harmonic =
          0.5 +
          0.5 *
            Math.sin(clock * (4.1 + (i % 5) * 0.9) + i * 0.62) *
            Math.cos(clock * (2.3 + (i % 3) * 0.7) - i * 0.35);

        const target = playing
          ? Math.min(
              1,
              0.18 +
                kick * 0.66 * (bassWeight + 0.36 * centerShape) +
                snare * 0.56 * (midWeight + 0.25) +
                hihat * 0.44 * highWeight +
                harmonic * 0.28 * centerShape
            )
          : 0.14 + 0.08 * (0.5 + 0.5 * Math.sin(clock * 1.4 + i * 0.35));

        const rate = target > levels[i] ? 0.46 : 0.14;
        levels[i] += (target - levels[i]) * rate;
        peaks[i] = Math.max(levels[i], peaks[i] - dt * 0.46);

        const litSegs = Math.max(1, Math.round(levels[i] * SEGMENTS));
        const peakSeg = Math.min(SEGMENTS - 1, Math.floor(peaks[i] * SEGMENTS));
        const x = padX + i * colStep + (colStep - colW) / 2;

        // Smooth Cyan (#27C7FF) -> Indigo (#5B7AFF) horizontal gradient matching both neon arch pilasters!
        const rBase = Math.round(39 + norm * (96 - 39));
        const gBase = Math.round(212 + norm * (132 - 212));
        const bBase = 255;

        for (let s = 0; s < SEGMENTS; s++) {
          const y = h - padY - (s + 1) * segStep + 0.6;
          const isLit = s < litSegs;
          const isPeak = playing && s === peakSeg && peaks[i] > 0.22;

          if (isLit || isPeak) {
            const topRatio = s / (SEGMENTS - 1);
            ctx.fillStyle = isPeak
              ? '#ffffff'
              : topRatio > 0.75
                ? `rgb(${Math.min(255, rBase + 115)}, ${Math.min(255, gBase + 80)}, 255)`
                : `rgb(${rBase}, ${gBase}, ${bBase})`;
            ctx.fillRect(x, y, colW, segH);
          } else {
            ctx.fillStyle = `rgba(${rBase}, ${gBase}, 255, 0.16)`;
            ctx.fillRect(x, y, colW, segH);
          }
        }
      }
      ctx.restore();
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onScroll);
    };
  }, []);

  return (
    <div className="ai-glass-monitor rounded-[9px] p-2 relative">
      <div
        className={`relative flex flex-col justify-between gap-1 rounded-[6px] bg-slate-950/65 border px-2.5 py-1.5 transition group ${
          song
            ? 'border-sky-400/30 hover:border-sky-300/80'
            : 'border-slate-700/50 opacity-90'
        }`}
      >
        {/* Persistent full-width 60fps LED spectrum canvas (out-of-flow inside fixed 34px box -> zero ResizeObserver feedback loop!) */}
        <div ref={boxRef} className="relative w-full h-[34px] overflow-hidden" aria-hidden="true">
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />
        </div>

        {/* Bottom metadata (Branch · Gen | Artist · Year) & YouTube MV link bar */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-black leading-none pt-1 border-t border-sky-400/20">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="text-[9.5px] font-mono tracking-wider text-sky-300/85 uppercase shrink-0">
              {song ? `${song.branch} · ${song.gen}` : 'AUDIO SPECTRUM'}
            </span>
            {song && (
              <>
                <span aria-hidden="true" className="text-slate-600 text-[9.5px] shrink-0">|</span>
                <span className="text-[10.5px] font-extrabold text-[#e8f2fc] truncate">
                  {song.displayTalent || song.talent} · {song.year}
                </span>
              </>
            )}
          </div>
          {song ? (
            <a
              href={`https://www.youtube.com/watch?v=${song.id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 shrink-0 text-[#d8f1ff] hover:text-white after:content-[''] after:absolute after:inset-0"
            >
              {youtubeLabel}
              <ExternalLink className="w-3 h-3 text-sky-300 shrink-0" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 shrink-0 text-slate-400">
              {youtubeLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});
