/*
 * Palette A (Studio Steel & Bone Ivory) — Anatomy-Geared Cylindrical Slot-Machine Roller Drums
 *  - MechanicalCoverDrum       : 6-faced 3D rotateX MV cover roller flanked by genuine Anatomy 3D vertical
 *                                coaxial steel + muted-champagne spur gear drums (`AnatomySideGearDrum`)!
 *                                Quiz mystery state renders an authentic brushed-steel mechanical dust shutter!
 *  - MechanicalPaperTicket     : Seeburg brushed-chrome recessed cylindrical Bone Parchment title-strip roller
 *  - MechanicalQuizOptionDrum  : 附圖2! Individual 3D cylindrical Seeburg drum per quiz option (A -> B -> C -> D)
 *                                that rolls out sequentially in sync with the mechanical vinyl record swap!
 *
 * All 3 drums derive BOTH activeSlot AND reelAngle from ONE single atomic `stepCount` state
 * (`activeSlot = stepCount % 6`, `reelAngle = -stepCount * 60deg`) so React StrictMode or rapid
 * song transitions can NEVER desync the visible front facet from the active song!
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CoverSong } from '../types';
import { localizeDisplayTalent, type UiLang } from '../i18n';

const FACET_COUNT = 6;
const STEP_DEG = 360 / FACET_COUNT; // 60 deg per facet
const SPIN_FACETS = 4; // Roll 4 intact faces (240 deg) per song change
const OPTION_SPIN_FACETS = 3; // Roll 3 intact faces (180 deg) per option drum flip

/* ---------- Full-Height Edge-to-Edge Sculpted 3D Coaxial Vertical Spur Gear + Muted Champagne Collar ---------- */
const FullBleedChampagneGearDrum: React.FC<{ drumAngleDeg: number; side: 'left' | 'right' }> = ({
  drumAngleDeg,
  side,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef({
    fromDeg: drumAngleDeg,
    toDeg: drumAngleDeg,
    curDeg: drumAngleDeg,
    startTs: 0,
    duration: 840,
  });

  useEffect(() => {
    const st = animRef.current;
    if (Math.abs(drumAngleDeg - st.toDeg) < 0.01) return;
    st.fromDeg = st.curDeg;
    st.toDeg = drumAngleDeg;
    st.startTs = performance.now();
  }, [drumAngleDeg]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = box.clientWidth || 32;
    let h = box.clientHeight || 206;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const drawGear = (angleDeg: number) => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 100% FULL-HEIGHT edge-to-edge radius (ZERO top/bottom dead black voids!)
      const cy = h / 2;
      const R = h * 0.515;
      const bodyX = 1;
      const bodyW = Math.max(18, w - 2);
      const collarW = Math.max(7, Math.round(bodyW * 0.30));
      const collarX = side === 'left' ? bodyX + bodyW - collarW : bodyX;
      const gearX = side === 'left' ? bodyX : bodyX + collarW + 1;
      const gearW = Math.max(10, bodyW - collarW - 1);

      // 1. Machined Gunmetal-Steel Core Barrel spanning full 100% height
      const barrelG = ctx.createLinearGradient(0, 0, 0, h);
      barrelG.addColorStop(0, '#0b121e');
      barrelG.addColorStop(0.16, '#273549');
      barrelG.addColorStop(0.42, '#647791');
      barrelG.addColorStop(0.52, '#8fa3bd');
      barrelG.addColorStop(0.82, '#243144');
      barrelG.addColorStop(1, '#090f19');
      ctx.fillStyle = barrelG;
      ctx.fillRect(gearX, 0, gearW, h);

      // 2. Sculpted 3D Cylindrical Horizontal Gear Teeth (28 teeth rotating smoothly in exact sync with Cover Drum!)
      const TEETH = 28;
      // Rotate teeth directly with drumAngleDeg (1:1 coaxial shaft rotation!)
      const phaseRad = (angleDeg * Math.PI) / 180;
      for (let i = 0; i < TEETH; i++) {
        let a = ((i / TEETH) * Math.PI * 2 + phaseRad) % (Math.PI * 2);
        if (a > Math.PI) a -= Math.PI * 2;
        if (a < -Math.PI) a += Math.PI * 2;
        if (Math.abs(a) > Math.PI * 0.495) continue;

        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const yCenter = cy + sinA * R;
        const toothHalfH = Math.max(1.1, ((R * Math.PI) / TEETH) * 0.48 * cosA);

        // Realistic 3D cylindrical specular illumination (fixed overhead studio light!)
        const lum = Math.pow(Math.max(0, cosA), 0.68);
        const topBias = Math.max(0, 1 - Math.abs(sinA + 0.14) * 1.15);
        const hi = Math.min(252, Math.round(115 + lum * 112 + topBias * 32));
        const mid = Math.min(230, Math.round(68 + lum * 105 + topBias * 20));
        const lo = Math.round(18 + lum * 42);

        const tg = ctx.createLinearGradient(0, yCenter - toothHalfH, 0, yCenter + toothHalfH);
        tg.addColorStop(0, `rgb(${hi}, ${Math.min(255, hi + 6)}, ${Math.min(255, hi + 14)})`);
        tg.addColorStop(0.45, `rgb(${mid}, ${Math.min(255, mid + 8)}, ${Math.min(255, mid + 16)})`);
        tg.addColorStop(1, `rgb(${lo}, ${lo + 5}, ${lo + 12})`);

        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.roundRect(gearX + 0.4, yCenter - toothHalfH, gearW - 0.8, toothHalfH * 2, 1.1);
        ctx.fill();

        // Crisp dark undercut shadow root + top glint edge
        ctx.fillStyle = `rgba(248, 252, 255, ${(0.22 + 0.45 * lum) * topBias})`;
        ctx.fillRect(gearX + 1, yCenter - toothHalfH, gearW - 2, Math.max(0.6, 0.95 * cosA));
        ctx.fillStyle = `rgba(4, 8, 16, ${0.52 + 0.38 * (1 - lum)})`;
        ctx.fillRect(gearX, yCenter + toothHalfH, gearW, Math.max(0.9, 1.5 * cosA));
      }

      // 3. Full-Height Muted Champagne-Titanium Inner Bearing Collar (Palette A — turns knurled notches with drum!)
      const collarG = ctx.createLinearGradient(0, 0, 0, h);
      collarG.addColorStop(0, '#362d1e');
      collarG.addColorStop(0.18, '#7a694c');
      collarG.addColorStop(0.40, '#d8c8a7');
      collarG.addColorStop(0.49, '#f2e8d2');
      collarG.addColorStop(0.62, '#b39f79');
      collarG.addColorStop(0.84, '#63543b');
      collarG.addColorStop(1, '#261f14');
      ctx.fillStyle = collarG;
      ctx.fillRect(collarX, 0, collarW, h);

      // Subtle machined vertical lathe seam & rotating index dimples on the champagne collar!
      ctx.fillStyle = 'rgba(20, 16, 10, 0.45)';
      ctx.fillRect(side === 'left' ? collarX : collarX + collarW - 1, 0, 1, h);
      ctx.fillStyle = 'rgba(255, 248, 232, 0.42)';
      ctx.fillRect(side === 'left' ? collarX + 1 : collarX + collarW - 2, 0, 0.8, h);

      const NOTCHES = 14;
      for (let i = 0; i < NOTCHES; i++) {
        let a = ((i / NOTCHES) * Math.PI * 2 + phaseRad) % (Math.PI * 2);
        if (a > Math.PI) a -= Math.PI * 2;
        if (a < -Math.PI) a += Math.PI * 2;
        if (Math.abs(a) > Math.PI * 0.47) continue;
        const cosA = Math.cos(a);
        const yN = cy + Math.sin(a) * R;
        const nh = Math.max(1.0, 2.2 * cosA);
        ctx.fillStyle = `rgba(38, 30, 18, ${0.42 * cosA})`;
        ctx.fillRect(collarX + 1.5, yN - nh / 2, collarW - 3, nh);
        ctx.fillStyle = `rgba(255, 248, 230, ${0.38 * cosA})`;
        ctx.fillRect(collarX + 1.5, yN - nh / 2 - 0.8, collarW - 3, 0.8);
      }

      // 4. Cylindrical Top/Bottom Recessed Well Shadow Vignette
      const occG = ctx.createLinearGradient(0, 0, 0, h);
      occG.addColorStop(0, 'rgba(3, 7, 15, 0.78)');
      occG.addColorStop(0.14, 'rgba(3, 7, 15, 0.14)');
      occG.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
      occG.addColorStop(0.86, 'rgba(3, 7, 15, 0.16)');
      occG.addColorStop(1, 'rgba(3, 7, 15, 0.84)');
      ctx.fillStyle = occG;
      ctx.fillRect(0, 0, w, h);

      ctx.restore();
    };

    const resize = () => {
      if (!box || !canvas) return;
      const nw = box.clientWidth || 32;
      const nh = box.clientHeight || 206;
      const ndpr = Math.min(window.devicePixelRatio || 1, 2);
      const pxW = Math.max(1, Math.round(nw * ndpr));
      const pxH = Math.max(1, Math.round(nh * ndpr));
      if (pxW === canvas.width && pxH === canvas.height && nw === w && nh === h && ndpr === dpr) return;
      w = nw;
      h = nh;
      dpr = ndpr;
      canvas.width = pxW;
      canvas.height = pxH;
      drawGear(animRef.current.curDeg);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // Cubic ease-out-back approximation matching Cover Drum's 840ms cubic-bezier(0.2, 1.07, 0.34, 1)
    const easeCoverDrum = (t: number) => {
      const c1 = 0.82;
      const c3 = c1 + 1;
      const x = t - 1;
      return 1 + c3 * x * x * x + c1 * x * x;
    };

    let rafId = 0;
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const st = animRef.current;
      if (Math.abs(st.toDeg - st.curDeg) > 0.04) {
        const t = Math.min(1, (now - st.startTs) / st.duration);
        st.curDeg = st.fromDeg + (st.toDeg - st.fromDeg) * easeCoverDrum(t);
        if (t >= 1) st.curDeg = st.toDeg;
        drawGear(st.curDeg);
      }
    };
    drawGear(animRef.current.curDeg);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [side]);

  return (
    <div
      className="hidden sm:flex items-stretch justify-center w-[32px] min-h-0 shrink-0 relative"
      aria-hidden="true"
    >
      <div
        ref={boxRef}
        className="relative w-full h-full min-h-0 rounded-[5px] bg-[#080e18] border border-slate-600/65 shadow-[inset_0_3px_10px_rgba(0,0,0,0.95)] overflow-hidden"
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />
      </div>
    </div>
  );
};

/** Extract genuine Japanese song title (Hiragana/Katakana/Kanji) cleanly, filtering out English-only aliases */
export function getCleanJpTitle(song: CoverSong | null | undefined): string | null {
  if (!song?.jpTitle) return null;
  const parts = song.jpTitle
    .split(/[,，/／]/)
    .map((p) => p.trim())
    .filter(Boolean);
  const jpPart = parts.find((p) => /[\u3040-\u30ff\u3400-\u9fff]/.test(p));
  if (!jpPart) return null;
  if (jpPart.toLowerCase() === song.title.trim().toLowerCase()) return null;
  return jpPart;
}

/* Measure exact container height via ResizeObserver so 3D cylinder radius R = H * 0.866 is sub-pixel exact */
function useElementHeight<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T | null>(null);
  const [height, setHeight] = useState(fallback);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const h = el.clientHeight;
      if (h > 20) setHeight(h);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, height };
}

/* ---------- 1. Big Promotional MV Cover Cylindrical Slot-Machine Drum (Anatomy 3D Gears + Metal Shutter!) ---------- */
interface CoverReelItem {
  key: string;
  song: CoverSong | null;
  mystery: boolean;
}

interface MechanicalCoverDrumProps {
  song: CoverSong | null;
  reelNeighbors?: CoverSong[];
  mysteryMode?: boolean;
  mysteryLabel?: string;
  mysterySub?: string;
  onUnlockAudio?: () => void;
}

export const MechanicalCoverDrum: React.FC<MechanicalCoverDrumProps> = ({
  song,
  reelNeighbors = [],
  mysteryMode = false,
  mysteryLabel,
  mysterySub,
  onUnlockAudio,
}) => {
  const { ref: viewportRef, height } = useElementHeight<HTMLDivElement>(188);
  const radius = Math.max(60, Math.round(height * 0.866));

  const currentKey = mysteryMode ? 'MYSTERY' : song?.id || 'EMPTY';

  const [drum, setDrum] = useState<{
    stepCount: number;
    committedKey: string;
    facets: CoverReelItem[];
  }>(() => ({
    stepCount: 0,
    committedKey: currentKey,
    facets: Array.from({ length: FACET_COUNT }, (_, idx) => ({
      key: idx === 0 ? currentKey : `init-${idx}`,
      song: idx === 0 ? song : reelNeighbors[idx % Math.max(1, reelNeighbors.length)] || song,
      mystery: idx === 0 ? mysteryMode : false,
    })),
  }));

  useEffect(() => {
    setDrum((prev) => {
      const activeSlot = prev.stepCount % FACET_COUNT;
      if (prev.committedKey === currentKey) {
        const copy = [...prev.facets];
        copy[activeSlot] = { key: currentKey, song, mystery: mysteryMode };
        return { ...prev, facets: copy };
      }
      const nextStep = prev.stepCount + SPIN_FACETS;
      const nextSlot = nextStep % FACET_COUNT;
      const copy = [...prev.facets];
      for (let step = 1; step < SPIN_FACETS; step++) {
        const passSlot = (activeSlot + step) % FACET_COUNT;
        const nb =
          reelNeighbors.length > 0
            ? reelNeighbors[(nextSlot + step * 3) % reelNeighbors.length]
            : song;
        copy[passSlot] = {
          key: `pass-${passSlot}-${nb?.id || step}`,
          song: nb,
          mystery: mysteryMode,
        };
      }
      copy[nextSlot] = { key: currentKey, song, mystery: mysteryMode };
      return { stepCount: nextStep, committedKey: currentKey, facets: copy };
    });
  }, [currentKey, song, mysteryMode]);

  const reelAngle = -drum.stepCount * STEP_DEG;

  return (
    /* Recessed Machined Aluminum Aperture inside Unified Concept 1 Cabinet */
    <div
      onClick={onUnlockAudio}
      className="relative rounded-[12px] p-[5px] bg-gradient-to-b from-[#2b3646] via-[#151d2b] to-[#2d394a] border border-slate-800/90 shadow-[inset_0_4px_14px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.55)]"
    >
      <div className="flex items-stretch gap-1.5 max-h-[208px] sm:max-h-[214px]">
        {/* Left Full-Bleed Sculpted 3D Coaxial Steel + Muted Champagne Spur Gear Drum (100% full height & 1:1 cover sync!) */}
        <FullBleedChampagneGearDrum drumAngleDeg={reelAngle} side="left" />

        {/* 6-Facet 3D Cylindrical Whole-Face MV Cover Roller */}
        <div
          ref={viewportRef}
          style={{ perspective: `${Math.round(height * 4.5)}px` }}
          className="relative flex-1 aspect-[16/9] max-h-[208px] sm:max-h-[214px] rounded-[8px] overflow-hidden bg-[#060b14] border-x-2 border-slate-500/55 shadow-[inset_0_0_20px_rgba(0,0,0,0.95)]"
        >
          <div
            style={{
              transform: `translateZ(-${radius}px) rotateX(${reelAngle}deg)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 840ms cubic-bezier(0.2, 1.07, 0.34, 1)',
            }}
            className="relative w-full h-full"
          >
            {drum.facets.map((item, idx) => (
              <div
                key={idx}
                style={{
                  transform: `rotateX(${idx * STEP_DEG}deg) translateZ(${radius}px)`,
                  backfaceVisibility: 'hidden',
                }}
                className="absolute inset-0 w-full h-full overflow-hidden bg-[#080f1d]"
              >
                {item.mystery || !item.song ? (
                  /* Analog Brushed-Steel Mechanical Dust Shutter Plate */
                  <div className="metal-shutter-plate relative w-full h-full flex flex-col items-center justify-center p-4 text-center">
                    <span aria-hidden="true" className="absolute top-2.5 left-2.5 w-[7px] h-[7px] rounded-full bg-gradient-to-br from-slate-300 to-slate-700 border border-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.28)]" />
                    <span aria-hidden="true" className="absolute top-2.5 right-2.5 w-[7px] h-[7px] rounded-full bg-gradient-to-br from-slate-300 to-slate-700 border border-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.28)]" />
                    <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 w-[7px] h-[7px] rounded-full bg-gradient-to-br from-slate-300 to-slate-700 border border-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.28)]" />
                    <span aria-hidden="true" className="absolute bottom-2.5 right-2.5 w-[7px] h-[7px] rounded-full bg-gradient-to-br from-slate-300 to-slate-700 border border-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.28)]" />

                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-4 bottom-4 flex flex-col justify-between opacity-35">
                      {Array.from({ length: 7 }).map((_, r) => (
                        <div key={r} className="h-[2px] w-full bg-gradient-to-b from-black/80 to-white/25 rounded-full" />
                      ))}
                    </div>

                    <div className="relative z-10 px-5 py-3 rounded-[9px] bg-gradient-to-b from-[#0b1320] via-[#101a2b] to-[#080f1a] border border-slate-500/70 shadow-[inset_0_3px_10px_rgba(0,0,0,0.92),0_2px_6px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.22)] flex flex-col items-center gap-1.5 min-w-[210px]">
                      <div className="flex items-center gap-2">
                        <span className="w-[7px] h-[7px] rounded-full bg-[#38e2ff] shadow-[0_0_8px_#38e2ff] border border-slate-950" />
                        <span className="text-[10px] font-mono font-black tracking-[0.22em] text-[#b8c6d8] uppercase">
                          SHUTTER LOCKED · 45 RPM
                        </span>
                      </div>
                      <div className="text-sm sm:text-base font-black text-[#f4f2ec] tracking-wide leading-tight">
                        {mysteryLabel || 'NOW PLAYING'}
                      </div>
                      {mysterySub && (
                        <div className="text-[11px] font-bold text-[#8eeaff]/90 leading-none">
                          {mysterySub}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <img
                    src={`https://i.ytimg.com/vi/${item.song.id}/hqdefault.jpg`}
                    alt={item.song.title}
                    className="w-full h-full object-cover select-none"
                    draggable={false}
                  />
                )}
              </div>
            ))}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(2,6,14,0.72) 0%, rgba(2,6,14,0.20) 12%, transparent 28%, transparent 72%, rgba(2,6,14,0.22) 88%, rgba(2,6,14,0.76) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[30%] z-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 60%, transparent 100%)',
            }}
          />
        </div>

        {/* Right Full-Bleed Sculpted 3D Coaxial Steel + Muted Champagne Spur Gear Drum */}
        <FullBleedChampagneGearDrum drumAngleDeg={reelAngle} side="right" />
      </div>
    </div>
  );
};

/* ---------- 2. Vintage Seeburg Chrome-Channel Cylindrical Bone-Parchment Title-Strip Roller ---------- */
interface TitleReelItem {
  key: string;
  song: CoverSong | null;
  badgeText: string;
}

interface MechanicalPaperTicketProps {
  song: CoverSong | null;
  reelNeighbors?: CoverSong[];
  badgeText: string;
  originalBadge: string;
  coverBadge: string;
}

export const MechanicalPaperTicket: React.FC<MechanicalPaperTicketProps> = ({
  song,
  reelNeighbors = [],
  badgeText,
  originalBadge,
  coverBadge,
}) => {
  const { ref: viewportRef, height } = useElementHeight<HTMLDivElement>(64);
  const radius = Math.max(24, Math.round(height * 0.866));

  const currentKey = song?.id || 'EMPTY';

  const [drum, setDrum] = useState<{
    stepCount: number;
    committedKey: string;
    facets: TitleReelItem[];
  }>(() => ({
    stepCount: 0,
    committedKey: currentKey,
    facets: Array.from({ length: FACET_COUNT }, (_, idx) => {
      const s = idx === 0 ? song : reelNeighbors[idx % Math.max(1, reelNeighbors.length)] || song;
      return {
        key: idx === 0 ? currentKey : `tinit-${idx}`,
        song: s,
        badgeText: idx === 0 ? badgeText : s?.type === 'original' ? originalBadge : coverBadge,
      };
    }),
  }));

  useEffect(() => {
    const tid = window.setTimeout(() => {
      setDrum((prev) => {
        const activeSlot = prev.stepCount % FACET_COUNT;
        if (prev.committedKey === currentKey) {
          const copy = [...prev.facets];
          copy[activeSlot] = { key: currentKey, song, badgeText };
          return { ...prev, facets: copy };
        }
        const nextStep = prev.stepCount + SPIN_FACETS;
        const nextSlot = nextStep % FACET_COUNT;
        const copy = [...prev.facets];
        for (let step = 1; step < SPIN_FACETS; step++) {
          const passSlot = (activeSlot + step) % FACET_COUNT;
          const nb =
            reelNeighbors.length > 0
              ? reelNeighbors[(nextSlot + step * 5) % reelNeighbors.length]
              : song;
          copy[passSlot] = {
            key: `tpass-${passSlot}-${nb?.id || step}`,
            song: nb,
            badgeText: nb?.type === 'original' ? originalBadge : coverBadge,
          };
        }
        copy[nextSlot] = { key: currentKey, song, badgeText };
        return { stepCount: nextStep, committedKey: currentKey, facets: copy };
      });
    }, 110);

    return () => window.clearTimeout(tid);
  }, [currentKey, song, badgeText]);

  const reelAngle = -drum.stepCount * STEP_DEG;

  return (
    <div className="relative rounded-[9px] p-[4px] bg-gradient-to-b from-[#334155] via-[#172130] to-[#3f4e63] border border-slate-800/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.88),0_1px_0_rgba(255,255,255,0.55)]">
      <div className="flex items-center gap-1">
        <div
          aria-hidden="true"
          className="w-[7px] h-[38px] rounded-[2px] bg-gradient-to-b from-[#cbd5e1] via-[#64748b] to-[#1e293b] border border-slate-900 shadow-inner shrink-0"
        />

        <div
          ref={viewportRef}
          style={{ perspective: `${Math.round(height * 5.2)}px` }}
          className="relative flex-1 h-[64px] sm:h-[66px] rounded-[5px] overflow-hidden bg-[#ece9e0] border-x border-slate-800/80"
        >
          <div
            style={{
              transform: `translateZ(-${radius}px) rotateX(${reelAngle}deg)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 840ms cubic-bezier(0.2, 1.09, 0.34, 1)',
            }}
            className="relative w-full h-full"
          >
            {drum.facets.map((item, idx) => {
              const jp = getCleanJpTitle(item.song);
              return (
                <div
                  key={idx}
                  style={{
                    transform: `rotateX(${idx * STEP_DEG}deg) translateZ(${radius}px)`,
                    backfaceVisibility: 'hidden',
                  }}
                  className="ticket-paper-surface absolute inset-0 w-full h-full px-3 flex flex-col items-center justify-center text-center"
                >
                  <div className="w-full h-[2px] rounded-full bg-gradient-to-r from-[#0284c7] via-[#4f6bff] to-[#0284c7] opacity-80 mb-1" />

                  {item.song ? (
                    <>
                      <div className="text-[9px] font-extrabold tracking-wide text-[#0369a1] leading-none truncate max-w-full">
                        {item.badgeText}
                        {item.song.originalArtist ? ` · ${item.song.originalArtist}` : ''}
                      </div>
                      <div className="font-black text-[13.5px] sm:text-[14.5px] text-[#0f172a] leading-tight truncate max-w-full mt-[2px]">
                        {item.song.title}
                      </div>
                      {jp && (
                        <div className="text-[11px] font-bold text-[#334155] leading-tight truncate max-w-full mt-[1px]">
                          {jp}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-xs font-black text-slate-600">SELECTING…</div>
                  )}

                  <div className="w-full h-[1.5px] bg-slate-500/35 mt-1" />
                </div>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(12,18,28,0.44) 0%, rgba(12,18,28,0.08) 18%, transparent 32%, transparent 68%, rgba(12,18,28,0.10) 82%, rgba(12,18,28,0.48) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[28%] z-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.26) 0%, transparent 100%)',
            }}
          />
        </div>

        <div
          aria-hidden="true"
          className="w-[7px] h-[38px] rounded-[2px] bg-gradient-to-b from-[#cbd5e1] via-[#64748b] to-[#1e293b] border border-slate-900 shadow-inner shrink-0"
        />
      </div>
    </div>
  );
};

/* ---------- 3. Staggered 3D Cylindrical Quiz Option Selector Drum (A -> B -> C -> D synced with vinyl swap!) ---------- */
interface OptionFacetItem {
  key: string;
  song: CoverSong | null;
}

interface MechanicalQuizOptionDrumProps {
  option: CoverSong;
  index: number; // 0=A, 1=B, 2=C, 3=D
  questionKey: string;
  reelNeighbors?: CoverSong[];
  isRevealed: boolean;
  isCorrectOpt: boolean;
  isChosen: boolean;
  isSwapping: boolean;
  originalBadge: string;
  coverBadge: string;
  uiLang: UiLang;
  onSelect: () => void;
}

export const MechanicalQuizOptionDrum: React.FC<MechanicalQuizOptionDrumProps> = ({
  option,
  index,
  questionKey,
  reelNeighbors = [],
  isRevealed,
  isCorrectOpt,
  isChosen,
  isSwapping,
  originalBadge,
  coverBadge,
  uiLang,
  onSelect,
}) => {
  const { ref: viewportRef, height } = useElementHeight<HTMLDivElement>(48);
  const radius = Math.max(20, Math.round(height * 0.866));

  const targetKey = `${questionKey}-${option.id}`;

  const [drum, setDrum] = useState<{
    stepCount: number;
    committedKey: string;
    facets: OptionFacetItem[];
  }>(() => ({
    stepCount: 0,
    committedKey: isSwapping ? `oswap-init-${index}` : targetKey,
    facets: Array.from({ length: FACET_COUNT }, (_, i) => {
      const nb = reelNeighbors[(index * 3 + i + 1) % Math.max(1, reelNeighbors.length)] || option;
      return {
        key: i === 0 ? (isSwapping ? `oswap-init-${index}` : targetKey) : `oinit-${index}-${i}`,
        song: i === 0 ? (isSwapping ? nb : option) : nb,
      };
    }),
  }));

  useEffect(() => {
    const baseDelay = isSwapping ? 340 : 60;
    const delayMs = baseDelay + index * 125;

    const tid = window.setTimeout(() => {
      setDrum((prev) => {
        const activeSlot = prev.stepCount % FACET_COUNT;
        if (prev.committedKey === targetKey) {
          const copy = [...prev.facets];
          copy[activeSlot] = { key: targetKey, song: option };
          return { ...prev, facets: copy };
        }
        const nextStep = prev.stepCount + OPTION_SPIN_FACETS;
        const nextSlot = nextStep % FACET_COUNT;
        const copy = [...prev.facets];
        for (let step = 1; step < OPTION_SPIN_FACETS; step++) {
          const passSlot = (activeSlot + step) % FACET_COUNT;
          const nb =
            reelNeighbors.length > 0
              ? reelNeighbors[(nextSlot + index * 4 + step * 3) % reelNeighbors.length]
              : option;
          copy[passSlot] = {
            key: `opass-${index}-${passSlot}-${nb?.id || step}`,
            song: nb,
          };
        }
        copy[nextSlot] = { key: targetKey, song: option };
        return { stepCount: nextStep, committedKey: targetKey, facets: copy };
      });
    }, delayMs);

    return () => window.clearTimeout(tid);
  }, [targetKey, index, option]);

  const activeSlot = drum.stepCount % FACET_COUNT;
  const reelAngle = -drum.stepCount * STEP_DEG;

  let btnCls = 'quiz-selector-idle';
  let jewelCls = 'bg-slate-600/85 border-slate-950 shadow-inner';
  if (isRevealed) {
    if (isCorrectOpt) {
      btnCls = 'quiz-selector-correct';
      jewelCls = 'bg-emerald-300 border-emerald-950 shadow-[0_0_10px_#34d399,inset_0_1px_1px_#ffffff]';
    } else if (isChosen) {
      btnCls = 'quiz-selector-wrong';
      jewelCls = 'bg-rose-300 border-rose-950 shadow-[0_0_10px_#fb7185,inset_0_1px_1px_#ffffff]';
    } else {
      btnCls = 'quiz-selector-dim';
      jewelCls = 'bg-slate-800 border-slate-950';
    }
  }

  return (
    <div className="quiz-key-well h-[50px] lg:h-auto lg:flex-1 flex items-center gap-1 min-h-[46px]">
      <span
        aria-hidden="true"
        className="w-[4.5px] h-[24px] rounded-[1.5px] bg-gradient-to-b from-[#cbd5e1] via-[#64748b] to-[#1e293b] border border-slate-950 shrink-0 ml-[1px]"
      />

      <button
        type="button"
        disabled={isRevealed}
        onClick={onSelect}
        className="relative flex-1 h-full rounded-[5px] overflow-hidden cursor-pointer disabled:cursor-default text-left"
      >
        <div
          ref={viewportRef}
          style={{ perspective: `${Math.round(height * 5.2)}px` }}
          className="relative w-full h-full overflow-hidden rounded-[5px]"
        >
          <div
            style={{
              transform: `translateZ(-${radius}px) rotateX(${reelAngle}deg)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 760ms cubic-bezier(0.2, 1.08, 0.34, 1)',
            }}
            className="relative w-full h-full"
          >
            {drum.facets.map((item, fIdx) => {
              const song = item.song || option;
              const jp = getCleanJpTitle(song);
              const isFront = fIdx === activeSlot;
              const faceCls = isFront ? btnCls : 'quiz-selector-idle';
              return (
                <div
                  key={fIdx}
                  style={{
                    transform: `rotateX(${fIdx * STEP_DEG}deg) translateZ(${radius}px)`,
                    backfaceVisibility: 'hidden',
                  }}
                  className={`absolute inset-0 w-full h-full px-2.5 py-1 flex items-center justify-between gap-2 ${faceCls}`}
                >
                  <span className="w-[24px] h-[24px] rounded-[4px] bg-gradient-to-b from-[#29374c] to-[#0f1726] border border-slate-400/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.6)] text-[#6ee7ff] font-mono text-[11.5px] font-black flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="font-black text-[12px] sm:text-[12.5px] leading-tight truncate">
                        {song.title}
                      </span>
                      {jp && (
                        <span
                          className={`text-[10.5px] font-bold leading-tight truncate shrink-0 max-w-[44%] ${
                            isFront && isRevealed && !isCorrectOpt && !isChosen
                              ? 'text-slate-400/80'
                              : 'text-[#334155]'
                          }`}
                        >
                          / {jp}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-bold opacity-80 truncate leading-tight mt-[1px]">
                      {song.emoji} {localizeDisplayTalent(song.displayTalent || song.talent, uiLang)} ({song.year}) ·{' '}
                      {song.type === 'original' ? originalBadge : coverBadge}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isFront && isRevealed && isCorrectOpt && (
                      <span className="px-1.5 py-[1px] rounded-[3px] bg-emerald-950/85 border border-emerald-300/70 text-[9px] font-mono font-black tracking-wider text-emerald-200 uppercase">
                        HIT
                      </span>
                    )}
                    {isFront && isRevealed && isChosen && !isCorrectOpt && (
                      <span className="px-1.5 py-[1px] rounded-[3px] bg-rose-950/85 border border-rose-300/70 text-[9px] font-mono font-black tracking-wider text-rose-200 uppercase">
                        MISS
                      </span>
                    )}
                    <span
                      aria-hidden="true"
                      className={`w-[10px] h-[10px] rounded-full border-2 ${isFront ? jewelCls : 'bg-slate-600/85 border-slate-950'}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,16,26,0.34) 0%, transparent 22%, transparent 78%, rgba(10,16,26,0.38) 100%)',
            }}
          />
        </div>
      </button>

      <span
        aria-hidden="true"
        className="w-[4.5px] h-[24px] rounded-[1.5px] bg-gradient-to-b from-[#cbd5e1] via-[#64748b] to-[#1e293b] border border-slate-950 shrink-0 mr-[1px]"
      />
    </div>
  );
};
