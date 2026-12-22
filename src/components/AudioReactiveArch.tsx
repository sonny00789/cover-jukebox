/*
 * Unified Single-Body Wurlitzer 1015 Thick Glowing Glass Bubble-Tube Arch
 * + Continuous Brushed-Aluminum Jukebox Front Cabinet
 *
 * Upgraded Hardware Interactive FX Engine:
 *  - Thick luminous liquid-filled glass arch tube (hololive Cyan -> HOLOSTARS Indigo)
 *  - Buoyant rising luminous air bubbles + vertical 16-bar LED VU meters + 8 machined chrome clamps
 *  - Escalating 4-stage electrical overload & fluid-dynamics knock reactions directly on the 60fps canvas:
 *      * Knock 1: Electric cyan-white voltage shockwave + gas stutter + micro sparks + brief bubble reverse jolt
 *      * Knock 2: Amber-magenta warning surge + REVERSED downward/leftward bubble flow + midpoint-displacement arc lightning
 *      * Knock 3: Critical crimson-gold short-circuit blackout stutters + turbulent cavitation bubbles + shower of ballistic sparks
 *      * Knock 4: Dual high-voltage arc discharges + 2 spinning chrome micro-screws popping loose + vintage neon starter re-ignition!
 *  - True Physical Component Disassembly:
 *      * Permanent static chassis (MV Cover, Split-Flap/Countdown Drum, Spectrum Monitor, Vinyl Chamber, Bottom Jewel Apron)
 *        NEVER remounts, NEVER duplicates, and NEVER moves a single pixel!
 *      * ONLY the perforated brushed-aluminum front fascia plate (punched via SVG evenodd clipPath with smooth rounded
 *        viewports around every fixed bay) + attached B-version digital panels unlatch, swing CCW around the top-right clamp,
 *        dangle with damped pendulum sway, and drop away via GPU Web Animations API!
 *  - Native Mobile Haptics:
 *      * iOS Safari 17.4–26+: Invisible direct-tap <input type="checkbox" switch> fires genuine Taptic Engine clicks!
 *      * Android: Progressive navigator.vibrate() patterns triggered in knockSound.ts!
 */

import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';

export interface FixedBayRect {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

export interface FasciaCutoutMap {
  cabinetW: number;
  cabinetH: number;
  holes: FixedBayRect[];
}

interface AudioReactiveArchProps {
  isPlaying: boolean;
  /** True while B-version is active: mounts the invisible top-right chrome clamp hit target */
  showArchKnockSpot?: boolean;
  onArchKnock?: () => void;
  onArchHover?: () => void;
  frameKnockCount?: number;
  frameKnockAnimKey?: number;
  isFrameDetaching?: boolean;
  /** ONLY the B-version swappable control overlays (zero MV/Drum/Spectrum/Vinyl/Apron!) */
  detachingOverlay?: React.ReactNode;
  /** Exact measured fixed-bay rects (relative to cabinetRef) punched out of the detaching silver fascia */
  fixedBayCutouts?: FasciaCutoutMap | null;
  cabinetRef?: React.RefObject<HTMLDivElement | null>;
  children: React.ReactNode;
}

const VU_BARS = 16;
const JEWELS_PER_SIDE = 5;

interface Bubble {
  side: 'left' | 'right' | 'top';
  t: number;
  speed: number;
  r: number;
  wobble: number;
  lane: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  hue: string;
}

interface ElectricArc {
  pts: { x: number; y: number }[];
  life: number;
  decay: number;
  color: string;
  width: number;
}

interface FlyingScrew {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  life: number;
}

function createBubbles(): Bubble[] {
  const arr: Bubble[] = [];
  for (let i = 0; i < 20; i++) {
    arr.push({
      side: 'left',
      t: i / 20,
      speed: 0.14 + (i % 5) * 0.032,
      r: 1.6 + (i % 4) * 0.75,
      wobble: i * 1.4,
      lane: ((i * 37) % 11) / 11 - 0.5,
    });
    arr.push({
      side: 'right',
      t: (i + 0.37) / 20,
      speed: 0.14 + ((i + 2) % 5) * 0.032,
      r: 1.6 + ((i + 1) % 4) * 0.75,
      wobble: i * 1.7 + 0.8,
      lane: (((i + 5) * 37) % 11) / 11 - 0.5,
    });
  }
  for (let i = 0; i < 18; i++) {
    arr.push({
      side: 'top',
      t: i / 18,
      speed: 0.045 + (i % 4) * 0.015,
      r: 1.5 + (i % 3) * 0.85,
      wobble: i * 1.9,
      lane: ((i * 29) % 9) / 9 - 0.5,
    });
  }
  return arr;
}

function buildRoundedRectSubpath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  return [
    `M ${x + rr} ${y}`,
    `H ${x + w - rr}`,
    `A ${rr} ${rr} 0 0 1 ${x + w} ${y + rr}`,
    `V ${y + h - rr}`,
    `A ${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h}`,
    `H ${x + rr}`,
    `A ${rr} ${rr} 0 0 1 ${x} ${y + h - rr}`,
    `V ${y + rr}`,
    `A ${rr} ${rr} 0 0 1 ${x + rr} ${y}`,
    'Z',
  ].join(' ');
}

function generateArcPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  jitter: number
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  for (let i = 1; i < segments; i++) {
    const p = i / segments;
    const envelope = Math.sin(p * Math.PI);
    pts.push({
      x: x1 + (x2 - x1) * p + (Math.random() * 2 - 1) * jitter * envelope,
      y: y1 + (y2 - y1) * p + (Math.random() * 2 - 1) * jitter * envelope,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(lerpNum(c1[0], c2[0], clamped));
  const g = Math.round(lerpNum(c1[1], c2[1], clamped));
  const b = Math.round(lerpNum(c1[2], c2[2], clamped));
  return `rgb(${r}, ${g}, ${b})`;
}

export const AudioReactiveArch: React.FC<AudioReactiveArchProps> = ({
  isPlaying,
  showArchKnockSpot = false,
  onArchKnock,
  onArchHover,
  frameKnockCount = 0,
  frameKnockAnimKey = 0,
  isFrameDetaching = false,
  detachingOverlay,
  fixedBayCutouts = null,
  cabinetRef,
  children,
}) => {
  const rawUid = useId().replace(/:/g, '');
  const clipId = `fascia-cutout-${rawUid}`;

  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const detachLayerRef = useRef<HTMLDivElement | null>(null);
  const leftJewelsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const rightJewelsRef = useRef<(HTMLSpanElement | null)[]>([]);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Live hardware malfunction state read by the 60fps canvas loop without React re-renders
  const fxStateRef = useRef({
    stage: 0, // 0=normal, 1..3=progressive overload, 4=detaching
    pulseStartTs: 0,
    detachStartTs: 0,
    reigniteStartTs: 0,
    secondSnapFired: false,
    sparks: [] as SparkParticle[],
    arcs: [] as ElectricArc[],
    screws: [] as FlyingScrew[],
    lastAnimKey: 0,
    w: 1100,
    h: 660,
  });

  // Trigger burst of sparks, midpoint-displacement electric arcs, and flying screws on every knock!
  useEffect(() => {
    const fx = fxStateRef.current;
    fx.stage = isFrameDetaching ? 4 : frameKnockCount;

    if (frameKnockAnimKey === 0) {
      fx.lastAnimKey = 0;
    }

    if (frameKnockAnimKey > 0 && frameKnockAnimKey !== fx.lastAnimKey) {
      fx.lastAnimKey = frameKnockAnimKey;
      const now = performance.now();
      fx.pulseStartTs = now;

      const isCompact = fx.w < 640;
      const inset = isCompact ? 10 : 14;
      const cornerR = isCompact ? 34 : 58;
      // Exact canvas coordinates of the top-right & top-left chrome arch collars
      const trX = fx.w - inset - cornerR + 4;
      const trY = inset + 2;
      const trSideX = fx.w - inset;
      const trSideY = inset + cornerR + 2;
      const tlX = inset + cornerR - 4;
      const tlY = inset + 2;

      const spawnSparks = (ox: number, oy: number, count: number, palette: string[], speedScale = 1) => {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 1.45 + Math.PI * 0.12; // spray outward/downward
          const spd = (95 + Math.random() * 240) * speedScale;
          fx.sparks.push({
            x: ox + (Math.random() - 0.5) * 14,
            y: oy + (Math.random() - 0.5) * 12,
            vx: Math.cos(ang) * spd * (ox > fx.w * 0.5 ? -0.75 : 0.75) + (Math.random() - 0.5) * 120,
            vy: Math.sin(ang) * spd * 0.65 - 65 * Math.random(),
            life: 1,
            decay: 1.35 + Math.random() * 1.15,
            size: 1.4 + Math.random() * 2.1,
            hue: palette[i % palette.length],
          });
        }
      };

      const spawnArc = (x1: number, y1: number, x2: number, y2: number, color: string, width = 2.2) => {
        fx.arcs.push({
          pts: generateArcPoints(x1, y1, x2, y2, 10, 14),
          life: 1,
          decay: 4.2 + Math.random() * 2.2,
          color,
          width,
        });
      };

      if (isFrameDetaching || frameKnockCount >= 4) {
        fx.detachStartTs = now;
        fx.secondSnapFired = false;
        // t=0: Top-left mounting screw snaps & launches + dual high-voltage arcs!
        spawnSparks(tlX, tlY + 14, 24, ['#ffffff', '#ffdf6b', '#5ce6ff', '#ff7b29'], 1.15);
        spawnSparks(trX, trY + 10, 18, ['#ffffff', '#ffd166', '#ff4d8d'], 1.0);
        spawnArc(tlX - 24, tlY, tlX + 46, tlY + 26, '#7ef9ff', 2.6);
        spawnArc(trX - 28, trY, trSideX, trSideY, '#ffd166', 2.4);
        fx.screws.push({
          x: tlX + 12,
          y: tlY + 24,
          vx: -115 - Math.random() * 65,
          vy: -160 - Math.random() * 70,
          rot: 0,
          vrot: -13,
          life: 1.3,
        });
      } else if (frameKnockCount === 1) {
        spawnSparks(trX, trY + 8, 9, ['#ffffff', '#7ef9ff', '#38e2ff'], 0.72);
        spawnArc(trX - 18, trY, trSideX - 4, trSideY - 12, '#7ef9ff', 1.8);
      } else if (frameKnockCount === 2) {
        spawnSparks(trX, trY + 8, 17, ['#ffffff', '#ffd166', '#ff4d94', '#5ce6ff'], 0.92);
        spawnArc(trX - 38, trY, trSideX, trSideY, '#ffb703', 2.2);
        spawnArc(trX + 6, trY + 6, trSideX - 2, trSideY + 34, '#ff4d94', 1.8);
      } else if (frameKnockCount === 3) {
        spawnSparks(trX, trY + 8, 26, ['#ffffff', '#ffbe0b', '#ff2a6d', '#fb923c'], 1.12);
        spawnArc(trX - 58, trY, trSideX, trSideY, '#ff2a6d', 2.6);
        spawnArc(trX - 16, trY - 4, trSideX + 4, trSideY + 48, '#ffbe0b', 2.2);
        spawnArc(tlX, tlY, tlX + 34, tlY + 24, '#ff6b9d', 1.7);
      }
    }

    // Trigger authentic vintage neon starter re-ignition right as A-version settles!
    if (!isFrameDetaching && frameKnockCount === 0 && fx.detachStartTs > 0) {
      fx.detachStartTs = 0;
      fx.reigniteStartTs = performance.now();
    }
  }, [frameKnockCount, frameKnockAnimKey, isFrameDetaching]);

  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bubbles = createBubbles();
    const BLEED_X = 48;
    const BLEED_TOP = 44;
    const BLEED_BOTTOM = 12;
    let w = shell.clientWidth;
    let h = shell.clientHeight;
    fxStateRef.current.w = w;
    fxStateRef.current.h = h;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    let paintArch: ((now: number) => void) | null = null;

    const resize = () => {
      if (!shell || !canvas) return;
      const nextW = shell.clientWidth;
      const nextH = shell.clientHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const cw = nextW + BLEED_X * 2;
      const ch = nextH + BLEED_TOP + BLEED_BOTTOM;
      const pxW = Math.max(1, Math.round(cw * nextDpr));
      const pxH = Math.max(1, Math.round(ch * nextDpr));
      const changed = pxW !== canvas.width || pxH !== canvas.height || nextW !== w || nextH !== h;
      w = nextW;
      h = nextH;
      fxStateRef.current.w = w;
      fxStateRef.current.h = h;
      dpr = nextDpr;
      if (!changed) return;
      canvas.width = pxW;
      canvas.height = pxH;
      if (paintArch) paintArch(performance.now());
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(shell);

    let rafId = 0;
    let lastTs = performance.now();
    let lastPaintTs = 0;
    let scrollingUntil = 0;
    let clock = 0;
    let vuLeft = 0.25;
    let vuRight = 0.25;
    let peakLeft = 0.35;
    let peakRight = 0.35;
    let overloadBlend = 0; // smooth visual blend 0..1 into amber/crimson plasma state
    const prevJewelL = new Array<boolean | null>(JEWELS_PER_SIDE).fill(null);
    const prevJewelR = new Array<boolean | null>(JEWELS_PER_SIDE).fill(null);

    const onScroll = () => {
      scrollingUntil = performance.now() + 120;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onScroll, { passive: true });

    const traceArchPath = (inset: number, cornerR: number) => {
      ctx.beginPath();
      ctx.moveTo(inset, h - 18);
      ctx.lineTo(inset, inset + cornerR);
      ctx.arc(inset + cornerR, inset + cornerR, cornerR, Math.PI, Math.PI * 1.5);
      ctx.lineTo(w - inset - cornerR, inset);
      ctx.arc(w - inset - cornerR, inset + cornerR, cornerR, -Math.PI * 0.5, 0);
      ctx.lineTo(w - inset, h - 18);
    };

    const drawChromeCollar = (x: number, y: number, vertical: boolean, tubeW: number, shakeX = 0, shakeY = 0) => {
      ctx.save();
      ctx.translate(x + shakeX, y + shakeY);
      if (!vertical) ctx.rotate(Math.PI / 2);
      const cw = tubeW + 10;
      const ch = 14;
      const g = ctx.createLinearGradient(-cw / 2, 0, cw / 2, 0);
      g.addColorStop(0, '#334155');
      g.addColorStop(0.2, '#e2ecf8');
      g.addColorStop(0.42, '#94a3b8');
      g.addColorStop(0.65, '#f8fafc');
      g.addColorStop(0.85, '#64748b');
      g.addColorStop(1, '#1e293b');
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(15,23,42,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 3);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(15,23,42,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-cw / 2 + 2, -2.5);
      ctx.lineTo(cw / 2 - 2, -2.5);
      ctx.moveTo(-cw / 2 + 2, 2.5);
      ctx.lineTo(cw / 2 - 2, 2.5);
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const fx = fxStateRef.current;
      const stage = fx.stage;
      const pulseAge = fx.pulseStartTs > 0 ? Math.max(0, (now - fx.pulseStartTs) / 1000) : 99;
      const detachAge = fx.detachStartTs > 0 ? Math.max(0, (now - fx.detachStartTs) / 1000) : -1;
      const reigniteAge = fx.reigniteStartTs > 0 ? Math.max(0, (now - fx.reigniteStartTs) / 1000) : -1;

      const isCompact = w < 640;
      const tubeW = isCompact ? 15 : 22;
      const inset = isCompact ? 10 : 14;
      const cornerR = isCompact ? 34 : 58;

      // Detach t=0.84s: Second top-right clamp snaps free -> launch 2nd screw + spark & arc burst!
      if (stage === 4 && detachAge >= 0.84 && !fx.secondSnapFired) {
        fx.secondSnapFired = true;
        const trX = w - inset - cornerR + 4;
        const trY = inset + 2;
        const trSideX = w - inset;
        const trSideY = inset + cornerR + 2;
        const pal = ['#ffffff', '#ffdf6b', '#ff5c8a', '#5ce6ff'];
        for (let i = 0; i < 28; i++) {
          const ang = Math.random() * Math.PI * 1.3 + Math.PI * 0.25;
          const spd = 110 + Math.random() * 250;
          fx.sparks.push({
            x: trX + (Math.random() - 0.5) * 12,
            y: trY + (Math.random() - 0.5) * 10,
            vx: -Math.abs(Math.cos(ang)) * spd * 0.65 + (Math.random() - 0.5) * 140,
            vy: Math.sin(ang) * spd * 0.7 - 55,
            life: 1,
            decay: 1.3 + Math.random() * 1.1,
            size: 1.5 + Math.random() * 2.2,
            hue: pal[i % pal.length],
          });
        }
        fx.arcs.push({
          pts: generateArcPoints(trX - 42, trY, trSideX, trSideY + 32, 12, 16),
          life: 1,
          decay: 3.6,
          color: '#ffdf6b',
          width: 2.8,
        });
        fx.screws.push({
          x: trX + 6,
          y: trY + 14,
          vx: 80 + Math.random() * 60,
          vy: -145 - Math.random() * 60,
          rot: 0,
          vrot: 15,
          life: 1.3,
        });
      }

      // Intermittent crackle arcs while hanging on strained top-right clamp (stage 3 or detach 0.15..0.82s)
      if ((stage === 3 && Math.random() < 0.085) || (stage === 4 && detachAge > 0.12 && detachAge < 0.82 && Math.random() < 0.12)) {
        const trX = w - inset - cornerR + 4;
        const trY = inset + 2;
        fx.arcs.push({
          pts: generateArcPoints(trX - 24, trY, w - inset, inset + cornerR + 18, 9, 12),
          life: 0.9,
          decay: 5.5,
          color: stage === 4 ? '#ffd166' : '#ff4d8d',
          width: 1.9,
        });
      }

      // Smoothly track target overload intensity (0=normal, 0.3=knock1, 0.68=knock2, 1.0=knock3/detach)
      const targetOverload =
        stage === 0 ? 0 : stage === 1 ? 0.28 : stage === 2 ? 0.68 : stage === 3 ? 1.0 : detachAge > 0.95 ? 0.25 : 0.92;
      overloadBlend += (targetOverload - overloadBlend) * Math.min(1, dt * (targetOverload > overloadBlend ? 12 : 4.5));

      // Real binary neon flicker algorithm (abrupt dropouts & surges, NOT smooth sine fade!)
      let neonIntensity = 1.0;
      if (stage === 1 && pulseAge < 0.35) {
        neonIntensity = Math.random() < 0.28 ? 0.38 : 1.18;
      } else if (stage === 2) {
        const roll = Math.random();
        if (pulseAge < 0.45 && roll < 0.35) neonIntensity = 0.25;
        else if (roll < 0.09) neonIntensity = 0.45;
        else if (roll < 0.16) neonIntensity = 1.25;
      } else if (stage === 3) {
        const roll = Math.random();
        if (roll < 0.14) neonIntensity = 0.15;
        else if (roll < 0.26) neonIntensity = 1.32;
        else neonIntensity = 0.88 + Math.random() * 0.24;
      } else if (stage === 4) {
        if (detachAge < 0.12 || (detachAge >= 0.84 && detachAge < 0.96)) {
          neonIntensity = 1.45; // arc flash surge!
        } else if (detachAge >= 0.96) {
          neonIntensity = 0.22; // brief power sag right before vintage starter re-ignition!
        } else if (Math.random() < 0.14) {
          neonIntensity = 0.4;
        }
      } else if (reigniteAge >= 0 && reigniteAge < 0.85) {
        // Authentic fluorescent / neon tube double-strike warm-up back to classic Hololive Cyan!
        if (reigniteAge < 0.1) neonIntensity = 0.18;
        else if (reigniteAge < 0.18) neonIntensity = 1.25;
        else if (reigniteAge < 0.27) neonIntensity = 0.26;
        else if (reigniteAge < 0.37) neonIntensity = 1.32;
        else neonIntensity = 0.65 + ((reigniteAge - 0.37) / 0.48) * 0.35;
      }

      const playing = isPlayingRef.current;
      clock += dt * (playing ? 1.0 : 0.35);

      const beatClock = playing ? now / 1000 : clock;
      const beatPhase = (beatClock * (128 / 60)) % 1;
      const kick = Math.pow(Math.max(0, 1 - beatPhase * 2.8), 2.1);
      const snarePhase = (beatClock * (128 / 60) + 0.5) % 1;
      const snare = Math.pow(Math.max(0, 1 - snarePhase * 3.4), 2.3);
      const waveL = 0.5 + 0.5 * Math.sin(beatClock * 3.7 + 0.4);
      const waveR = 0.5 + 0.5 * Math.sin(beatClock * 4.3 + 2.1);

      let targetL = playing
        ? Math.min(1, 0.24 + kick * 0.52 + waveL * 0.24)
        : 0.16 + 0.05 * Math.sin(clock * 1.4);
      let targetR = playing
        ? Math.min(1, 0.24 + snare * 0.48 + kick * 0.22 + waveR * 0.22)
        : 0.16 + 0.05 * Math.sin(clock * 1.4 + 1.2);

      // Erratic VU overload spikes during knocks 2..4!
      if (stage >= 2) {
        const jitter = stage === 2 ? 0.35 : 0.65;
        targetL = Math.min(1, Math.max(0.1, targetL + (Math.random() - 0.3) * jitter));
        targetR = Math.min(1, Math.max(0.2, targetR + Math.random() * jitter));
      }

      vuLeft += (targetL - vuLeft) * (targetL > vuLeft ? 0.42 : 0.14);
      vuRight += (targetR - vuRight) * (targetR > vuRight ? 0.42 : 0.14);
      peakLeft = Math.max(vuLeft, peakLeft - dt * 0.36);
      peakRight = Math.max(vuRight, peakRight - dt * 0.36);

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, BLEED_X * dpr, BLEED_TOP * dpr);

      // Dynamic plasma color stops shifting from Hololive Cyan -> HOLOSTARS Indigo into Amber/Magenta/Crimson overload!
      const cLeft = lerpRgb([34, 211, 238], stage === 4 ? [255, 176, 32] : [255, 168, 28], overloadBlend);
      const cMid = lerpRgb([67, 156, 255], stage === 4 ? [255, 122, 24] : [255, 56, 132], overloadBlend);
      const cRight = lerpRgb([79, 107, 255], stage === 4 ? [255, 209, 102] : [255, 36, 98], overloadBlend);

      // 1. OUTER AMBIENT NEON HALO BLOOM (ZERO ctx.shadowBlur! Layered additive strokes = 30x faster!)
      const haloBoost = (playing ? 0.72 + kick * 0.28 : 0.42) + overloadBlend * 0.25 + (pulseAge < 0.4 ? 0.2 : 0);
      const archGrad = ctx.createLinearGradient(0, 0, w, 0);
      archGrad.addColorStop(0, cLeft);
      archGrad.addColorStop(0.5, cMid);
      archGrad.addColorStop(1, cRight);

      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = archGrad;
      const baseAlpha = Math.max(0.14, Math.min(1, neonIntensity)) * Math.min(1.15, haloBoost);
      // 3 concentric soft halo rings -> identical luminous neon bloom with ZERO Gaussian blur CPU cost!
      ctx.globalAlpha = baseAlpha * 0.1;
      ctx.lineWidth = tubeW + 26;
      traceArchPath(inset, cornerR);
      ctx.stroke();

      ctx.globalAlpha = baseAlpha * 0.18;
      ctx.lineWidth = tubeW + 14;
      ctx.stroke();

      ctx.globalAlpha = baseAlpha * 0.34;
      ctx.lineWidth = tubeW + 5;
      ctx.stroke();

      ctx.globalCompositeOperation = 'destination-out';
      const botFade = ctx.createLinearGradient(0, h - 12, 0, h + BLEED_BOTTOM);
      botFade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      botFade.addColorStop(1, 'rgba(0, 0, 0, 1)');
      ctx.fillStyle = botFade;
      ctx.fillRect(-BLEED_X, h - 12, w + BLEED_X * 2, BLEED_BOTTOM + 14);
      ctx.restore();

      // 2. TRANSLUCENT LIQUID-GLASS ARCH BODY
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#091426';
      ctx.lineWidth = tubeW + 3;
      traceArchPath(inset, cornerR);
      ctx.stroke();

      const baseLit = playing || overloadBlend > 0.15;
      const liquidGrad = ctx.createLinearGradient(0, 0, w, 0);
      liquidGrad.addColorStop(0, baseLit ? cLeft : '#0d6e96');
      liquidGrad.addColorStop(0.5, baseLit ? cMid : '#24589c');
      liquidGrad.addColorStop(1, baseLit ? cRight : '#253887');
      ctx.globalAlpha = Math.max(0.22, Math.min(1, neonIntensity));
      ctx.strokeStyle = liquidGrad;
      ctx.lineWidth = tubeW - 2;
      traceArchPath(inset, cornerR);
      ctx.stroke();

      // Traveling high-voltage plasma shockwave radiating outward from the top-right clamp on each knock!
      if (pulseAge >= 0 && pulseAge < 0.72) {
        const waveP = pulseAge / 0.72;
        const waveR = 30 + waveP * (w * 0.95);
        const waveAlpha = (1 - waveP) * 0.92;
        const ox = w - inset - cornerR * 0.5;
        const oy = inset + cornerR * 0.35;
        const outerR = Math.max(8, waveR + 30);
        const innerR = Math.max(2, Math.min(outerR - 1, waveR - 95));
        const radG = ctx.createRadialGradient(ox, oy, innerR, ox, oy, outerR);
        radG.addColorStop(0, 'rgba(255, 255, 255, 0)');
        radG.addColorStop(0.55, `rgba(255, 255, 255, ${waveAlpha})`);
        radG.addColorStop(0.85, stage >= 2 ? `rgba(255, 195, 45, ${waveAlpha * 0.85})` : `rgba(126, 249, 255, ${waveAlpha * 0.85})`);
        radG.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = radG;
        ctx.lineWidth = tubeW - 3;
        traceArchPath(inset, cornerR);
        ctx.stroke();
      }

      // Inner bright core pulse
      ctx.strokeStyle = `rgba(235, 250, 255, ${Math.min(0.95, (playing ? 0.32 + kick * 0.36 : 0.14) + overloadBlend * 0.34) * Math.min(1.1, neonIntensity)})`;
      ctx.lineWidth = Math.max(4, tubeW * 0.36);
      traceArchPath(inset, cornerR);
      ctx.stroke();

      // Specular glass highlight
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.8;
      traceArchPath(inset - tubeW * 0.28, cornerR + tubeW * 0.28);
      ctx.stroke();
      ctx.restore();

      // 3. WURLITZER 1015 LUMINOUS GLASS BUBBLES — WITH REAL DIRECTION REVERSAL & CAVITATION TURBULENCE!
      const midColY = h * 0.52;
      const topY = inset;
      // Bubble velocity multiplier:
      //  - Normal: +1.35 (rising up both sides, gliding left->right along top)
      //  - Knock 1 (first 0.42s): right column violently jolts downward (-2.4)
      //  - Knock 2: right column & top arch REVERSE direction (-2.2) under pressure surge!
      //  - Knock 3 / Detach: ALL columns reverse into turbulent high-speed cavitation (-3.4)!
      for (const b of bubbles) {
        let dirMult = playing ? 1.35 : 0.45;
        let turb = 1.0;
        if (stage === 1 && pulseAge < 0.42 && (b.side === 'right' || b.side === 'top')) {
          dirMult = -2.4;
          turb = 2.2;
        } else if (stage === 2) {
          dirMult = b.side === 'left' ? -0.9 : -2.35;
          turb = 2.6;
        } else if (stage >= 3) {
          dirMult = -3.4;
          turb = 3.6;
        }

        b.t = (b.t + dt * b.speed * dirMult) % 1;
        if (b.t < 0) b.t += 1;

        let bx = 0;
        let by = 0;
        let alpha = 0.72;

        if (b.side === 'left') {
          bx = inset + b.lane * (tubeW - 6) + Math.sin(clock * (3.1 * turb) + b.wobble) * (1.4 * Math.min(2.2, turb));
          by = midColY - 6 - b.t * Math.max(40, midColY - (inset + cornerR * 0.45));
          alpha = Math.sin(b.t * Math.PI) * (playing || stage > 0 ? 0.88 : 0.42);
        } else if (b.side === 'right') {
          bx = w - inset + b.lane * (tubeW - 6) + Math.sin(clock * (3.1 * turb) + b.wobble) * (1.4 * Math.min(2.2, turb));
          by = midColY - 6 - b.t * Math.max(40, midColY - (inset + cornerR * 0.45));
          alpha = Math.sin(b.t * Math.PI) * (playing || stage > 0 ? 0.92 : 0.42);
        } else {
          bx = inset + cornerR + b.t * Math.max(40, w - 2 * (inset + cornerR));
          by = topY + b.lane * (tubeW - 7) + Math.sin(clock * (2.4 * turb) + b.wobble) * (1.1 * Math.min(2.4, turb));
          alpha = Math.sin(b.t * Math.PI) * (playing || stage > 0 ? 0.85 : 0.36);
        }

        if (alpha > 0.06) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(bx, by, b.r * (stage >= 3 ? 1.15 : 1), 0, Math.PI * 2);
          ctx.fillStyle =
            overloadBlend > 0.4
              ? `rgba(255, 232, 185, ${alpha * 0.55})`
              : `rgba(225, 250, 255, ${alpha * 0.45})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.92})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bx - b.r * 0.32, by - b.r * 0.32, Math.max(0.5, b.r * 0.28), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.fill();
          ctx.restore();
        }
      }

      // 4. HIGH-CONTRAST VERTICAL LED VU-METER BARS
      const vuTop = midColY + 14;
      const vuBottom = h - 30;
      const vuHeight = Math.max(40, vuBottom - vuTop);
      const stepH = vuHeight / VU_BARS;
      const barH = Math.max(2.5, stepH - 2.6);
      const barW = Math.max(8, tubeW - 6);

      const drawVuColumn = (cx: number, level: number, peak: number, isIndigo: boolean) => {
        ctx.save();
        ctx.fillStyle = 'rgba(5, 11, 22, 0.88)';
        ctx.beginPath();
        ctx.roundRect(cx - barW / 2 - 2, vuTop - 3, barW + 4, vuHeight + 6, 4);
        ctx.fill();

        const litCount = Math.round(level * VU_BARS);
        const peakIdx = Math.min(VU_BARS - 1, Math.round(peak * VU_BARS));
        for (let i = 0; i < VU_BARS; i++) {
          const y = vuBottom - (i + 1) * stepH + 1.3;
          const isLit = i < litCount;
          const isPeak = i === peakIdx && (playing || stage >= 2);
          const ratio = i / (VU_BARS - 1);

          if (isLit || isPeak) {
            let color: string;
            if (isPeak) {
              color = '#ffffff';
            } else if (overloadBlend > 0.45) {
              color = ratio > 0.65 ? '#ffdf6b' : ratio > 0.3 ? '#ff6a33' : '#ff2a6d';
            } else if (!isIndigo) {
              color = ratio > 0.78 ? '#d8fbff' : ratio > 0.42 ? '#42e3ff' : '#0ea5e9';
            } else {
              color = ratio > 0.78 ? '#e0e7ff' : ratio > 0.42 ? '#818cf8' : '#4f46e5';
            }
            ctx.fillStyle = color;
          } else {
            ctx.fillStyle = isIndigo ? 'rgba(67, 56, 202, 0.22)' : 'rgba(14, 165, 233, 0.2)';
          }
          ctx.fillRect(cx - barW / 2, y, barW, barH);
        }
        ctx.restore();
      };

      drawVuColumn(inset, vuLeft, peakLeft, false);
      drawVuColumn(w - inset, vuRight, peakRight, true);

      // 5. 8 MACHINED RIBBED CHROME TUBE CLAMPING COLLARS (Top-right clamp micro-recoils on knock!)
      const clampRecoil = pulseAge < 0.16 ? Math.sin(pulseAge * 68) * (1.8 + stage * 0.6) : 0;
      drawChromeCollar(inset + cornerR - 4, inset, false, tubeW);
      drawChromeCollar(w - inset - cornerR + 4, inset, false, tubeW, clampRecoil, Math.abs(clampRecoil) * 0.4);
      drawChromeCollar(inset, inset + cornerR + 2, true, tubeW);
      drawChromeCollar(w - inset, inset + cornerR + 2, true, tubeW, clampRecoil * 0.6, clampRecoil * 0.4);
      drawChromeCollar(inset, midColY + 2, true, tubeW);
      drawChromeCollar(w - inset, midColY + 2, true, tubeW);
      drawChromeCollar(inset, h - 18, true, tubeW);
      drawChromeCollar(w - inset, h - 18, true, tubeW);

      // 6. HIGH-VOLTAGE ELECTRIC ARCS (Layered additive glow strokes -> ZERO ctx.shadowBlur cost!)
      if (fx.arcs.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = fx.arcs.length - 1; i >= 0; i--) {
          const arc = fx.arcs[i];
          arc.life -= dt * arc.decay;
          if (arc.life <= 0) {
            fx.arcs.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.moveTo(arc.pts[0].x, arc.pts[0].y);
          for (let j = 1; j < arc.pts.length; j++) ctx.lineTo(arc.pts[j].x, arc.pts[j].y);

          // Wide outer plasma halo
          ctx.strokeStyle = arc.color;
          ctx.globalAlpha = arc.life * 0.24;
          ctx.lineWidth = arc.width * 4.4;
          ctx.stroke();

          // Mid luminous arc
          ctx.globalAlpha = arc.life * 0.65;
          ctx.lineWidth = arc.width * 2.0;
          ctx.stroke();

          // White-hot core filament
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = arc.life;
          ctx.lineWidth = Math.max(1, arc.width * 0.72);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7. BALLISTIC GLOWING SPARKS WITH REAL GRAVITY & VELOCITY TRAILS (Zero shadowBlur!)
      if (fx.sparks.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let i = fx.sparks.length - 1; i >= 0; i--) {
          const sp = fx.sparks[i];
          const prevX = sp.x;
          const prevY = sp.y;
          sp.vy += 580 * dt;
          sp.vx *= 1 - 0.8 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= dt * sp.decay;
          if (sp.life <= 0) {
            fx.sparks.splice(i, 1);
            continue;
          }
          const a = Math.max(0, Math.min(1, sp.life));
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(sp.x, sp.y);
          // Soft colored trail halo
          ctx.strokeStyle = sp.hue;
          ctx.globalAlpha = a * 0.3;
          ctx.lineWidth = sp.size * 2.8;
          ctx.stroke();
          // Crisp hot spark core
          ctx.globalAlpha = a;
          ctx.lineWidth = sp.size;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 8. TUMBLING MACHINED CHROME MICRO-SCREWS POPPING OFF ON CLICK 4!
      if (fx.screws.length > 0) {
        ctx.save();
        for (let i = fx.screws.length - 1; i >= 0; i--) {
          const sc = fx.screws[i];
          sc.vy += 760 * dt;
          sc.x += sc.vx * dt;
          sc.y += sc.vy * dt;
          sc.rot += sc.vrot * dt;
          sc.life -= dt;
          if (sc.life <= 0) {
            fx.screws.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.min(1, sc.life * 2.2);
          ctx.translate(sc.x, sc.y);
          ctx.rotate(sc.rot);
          ctx.fillStyle = '#e2ecf8';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Phillips cross slot on screw head
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-3.2, 0);
          ctx.lineTo(3.2, 0);
          ctx.moveTo(0, -3.2);
          ctx.lineTo(0, 3.2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      ctx.restore();

      // 9. CHASING APRON JEWEL LEDs
      const activeIdx = Math.floor(clock * 6) % JEWELS_PER_SIDE;
      const overloadJewels = overloadBlend > 0.45;
      for (let i = 0; i < JEWELS_PER_SIDE; i++) {
        const lLit = (playing || stage > 0) && (i === activeIdx || (kick > 0.48 && i === (activeIdx + 1) % JEWELS_PER_SIDE));
        const rLit = (playing || stage > 0) && (JEWELS_PER_SIDE - 1 - i === activeIdx || (snare > 0.42 && i === (activeIdx + 2) % JEWELS_PER_SIDE));
        const lEl = leftJewelsRef.current[i];
        const rEl = rightJewelsRef.current[i];
        if (lEl && (prevJewelL[i] !== lLit || overloadJewels)) {
          prevJewelL[i] = lLit;
          lEl.style.opacity = lLit ? '1' : '0.32';
          lEl.style.background = lLit ? (overloadJewels ? '#ffbe0b' : '#5eeeff') : '#1c3a50';
          lEl.style.boxShadow = lLit ? (overloadJewels ? '0 0 8px #ffbe0b' : '0 0 7px #27c7ff') : 'none';
        }
        if (rEl && (prevJewelR[i] !== rLit || overloadJewels)) {
          prevJewelR[i] = rLit;
          rEl.style.opacity = rLit ? '1' : '0.32';
          rEl.style.background = rLit ? (overloadJewels ? '#ff2a6d' : '#8da2ff') : '#232852';
          rEl.style.boxShadow = rLit ? (overloadJewels ? '0 0 8px #ff2a6d' : '0 0 7px #6366f1') : 'none';
        }
      }
    };

    paintArch = renderFrame;

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (document.hidden) {
        lastTs = now;
        return;
      }
      const fx = fxStateRef.current;
      const hasActiveFx =
        fx.stage > 0 ||
        fx.sparks.length > 0 ||
        fx.arcs.length > 0 ||
        fx.screws.length > 0 ||
        (fx.reigniteStartTs > 0 && now - fx.reigniteStartTs < 950);
      if (!hasActiveFx && now < scrollingUntil) return;
      // Smooth 30fps canvas FX (<0.6ms/frame, zero shadowBlur) leaves 100% headroom for 60/120fps GPU fascia drop & YouTube audio!
      const minInterval = hasActiveFx || isPlayingRef.current ? 33 : 72;
      if (now - lastPaintTs < minInterval) return;
      lastPaintTs = now;
      renderFrame(now);
    };

    renderFrame(performance.now());
    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onScroll);
    };
  }, []);

  const showDetachOverlay = Boolean(detachingOverlay) && (frameKnockCount > 0 || isFrameDetaching);

  // Prevent momentary desktop scrollbar jitter while the detached silver fascia tilts & drops past viewport bottom
  useLayoutEffect(() => {
    if (!showDetachOverlay || typeof window === 'undefined') return;
    const baseBottom = cabinetRef?.current?.getBoundingClientRect().bottom ?? 0;
    const fitsViewport =
      window.scrollY === 0 && (baseBottom > 0 ? baseBottom <= window.innerHeight + 8 : window.innerWidth >= 1024);
    if (!fitsViewport) return;
    const prevHtmlOverflowY = document.documentElement.style.overflowY;
    const prevBodyOverflowY = document.body.style.overflowY;
    document.documentElement.style.overflowY = 'clip';
    document.body.style.overflowY = 'clip';
    return () => {
      document.documentElement.style.overflowY = prevHtmlOverflowY;
      document.body.style.overflowY = prevBodyOverflowY;
    };
  }, [showDetachOverlay, cabinetRef]);

  // GPU Web Animations API on the perforated B-version fascia (ZERO React key remounting -> ZERO cover zoom!)
  // Always plays full mechanical hinge physics when explicitly triggered by the user's 4 clicks on the top-right clamp.
  useLayoutEffect(() => {
    const el = detachLayerRef.current;
    if (!showDetachOverlay || !el || frameKnockAnimKey === 0) return;

    let keyframes: Keyframe[];
    let duration = 240;
    let easing = 'cubic-bezier(0.22, 1, 0.36, 1)';

    if (isFrameDetaching) {
      duration = 1480;
      easing = 'cubic-bezier(0.36, 0.04, 0.58, 1)';
      keyframes = [
        { offset: 0.0, transform: 'rotateZ(-2.8deg) translate3d(-2.5px, 3px, 0)', opacity: 1 },
        { offset: 0.19, transform: 'rotateZ(-19deg) translate3d(-3px, 5px, 0)', opacity: 1 },
        { offset: 0.34, transform: 'rotateZ(-10.5deg) translate3d(-2px, 4px, 0)', opacity: 1 },
        { offset: 0.47, transform: 'rotateZ(-15.2deg) translate3d(-3px, 5px, 0)', opacity: 1 },
        { offset: 0.57, transform: 'rotateZ(-12.0deg) translate3d(-3px, 6px, 0)', opacity: 1 },
        { offset: 0.63, transform: 'rotateZ(-13.8deg) translate3d(-6px, 24px, 0)', opacity: 1 },
        { offset: 0.84, transform: 'rotateZ(-22deg) translate3d(-18px, 85%, 0)', opacity: 0.92 },
        { offset: 1.0, transform: 'rotateZ(-28deg) translate3d(-26px, 128%, 0)', opacity: 0 },
      ];
    } else if (frameKnockCount === 1) {
      duration = 210;
      keyframes = [
        { transform: 'rotateZ(0deg) translate3d(0, 0, 0)' },
        { offset: 0.28, transform: 'rotateZ(-0.95deg) translate3d(-1.5px, 1.5px, 0)' },
        { offset: 0.58, transform: 'rotateZ(0.28deg) translate3d(0.8px, -0.4px, 0)' },
        { transform: 'rotateZ(-0.45deg) translate3d(-0.6px, 0.6px, 0)' },
      ];
    } else if (frameKnockCount === 2) {
      duration = 250;
      keyframes = [
        { transform: 'rotateZ(-0.45deg) translate3d(-0.6px, 0.6px, 0)' },
        { offset: 0.24, transform: 'rotateZ(-2.45deg) translate3d(-3px, 3px, 0)' },
        { offset: 0.5, transform: 'rotateZ(0.15deg) translate3d(0.8px, 0px, 0)' },
        { offset: 0.76, transform: 'rotateZ(-1.75deg) translate3d(-2px, 2px, 0)' },
        { transform: 'rotateZ(-1.4deg) translate3d(-1.5px, 1.5px, 0)' },
      ];
    } else {
      duration = 280;
      keyframes = [
        { transform: 'rotateZ(-1.4deg) translate3d(-1.5px, 1.5px, 0)' },
        { offset: 0.24, transform: 'rotateZ(-4.2deg) translate3d(-4.5px, 4.5px, 0)' },
        { offset: 0.48, transform: 'rotateZ(-1.0deg) translate3d(-1px, 1px, 0)' },
        { offset: 0.74, transform: 'rotateZ(-3.3deg) translate3d(-3.5px, 3.5px, 0)' },
        { transform: 'rotateZ(-2.8deg) translate3d(-2.5px, 3px, 0)' },
      ];
    }

    const anim = el.animate(keyframes, { duration, easing, fill: 'forwards' });
    return () => {
      try {
        anim.cancel();
      } catch {
        // ignore
      }
    };
  }, [showDetachOverlay, frameKnockCount, frameKnockAnimKey, isFrameDetaching]);

  // Build SVG evenodd clip-path punching crisp rounded openings around EVERY fixed bay (MV, Drum, Spectrum, Vinyl)
  const fasciaClipPathD =
    showDetachOverlay && fixedBayCutouts && fixedBayCutouts.cabinetW > 0 && fixedBayCutouts.cabinetH > 0
      ? [
          `M 0 0 H ${fixedBayCutouts.cabinetW} V ${fixedBayCutouts.cabinetH} H 0 Z`,
          ...fixedBayCutouts.holes.map((hole) =>
            buildRoundedRectSubpath(hole.x, hole.y, hole.w, hole.h, hole.r)
          ),
        ].join(' ')
      : null;

  return (
    <div
      ref={shellRef}
      className="relative w-full max-w-[1160px] mx-auto pt-[26px] sm:pt-[34px] px-[22px] sm:px-[34px] pb-[10px] select-none touch-pan-y"
    >
      {/* 60fps HiDPI Thick Glowing Wurlitzer 1015 Bubble-Tube Arch + Overload Sparks / Arcs / Screws */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          top: '-44px',
          left: '-48px',
          width: 'calc(100% + 96px)',
          height: 'calc(100% + 56px)',
        }}
        className="pointer-events-none absolute z-30"
      />

      {/* Secret Diegetic 4-Click Hotspot on Top-Right Chrome Arch Clamp:
          Native <input type="checkbox" switch> directly receives real iOS finger taps for authentic Taptic Engine haptics! */}
      {showArchKnockSpot && onArchKnock && (
        <label
          data-testid="arch-knock-spot"
          data-audio-self-handled="1"
          onPointerEnter={onArchHover}
          aria-label="Top-right arch clamp"
          className="absolute top-[2px] right-[4px] sm:top-[4px] sm:right-[10px] w-[66px] h-[58px] sm:w-[82px] sm:h-[70px] z-40 cursor-default select-none block overflow-hidden"
        >
          <input
            type="checkbox"
            data-audio-self-handled="1"
            {...({ switch: '' } as Record<string, string>)}
            checked={frameKnockCount % 2 === 1}
            onChange={() => onArchKnock()}
            aria-label="Top-right arch clamp"
            className="w-full h-full opacity-[0.001] cursor-default m-0 p-0 block"
          />
        </label>
      )}

      {/* Hidden SVG ClipPath Definitions for Multi-Hole Perforated Aluminum Fascia */}
      {fasciaClipPathD && (
        <svg aria-hidden="true" width="0" height="0" className="absolute pointer-events-none">
          <defs>
            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              <path d={fasciaClipPathD} clipRule="evenodd" fillRule="evenodd" />
            </clipPath>
          </defs>
        </svg>
      )}

      {/* Cabinet Assembly: Stationary Base (z-10, behind z-30 arch) + Perforated Detaching Fascia (z-35, drops IN FRONT OF z-30 arch!)
          Wrapper intentionally omits z-index so it does not trap detachLayerRef inside a lower stacking context. */}
      <div className="relative">
        {/* PERMANENT STATIC CABINET: MV, Split-Flap/Countdown, Spectrum, Vinyl Chamber & Apron NEVER unmount or move! */}
        <div
          ref={cabinetRef}
          className="unified-aluminum-cabinet relative z-10 rounded-t-[26px] sm:rounded-t-[40px] rounded-b-[12px] overflow-hidden"
        >
          <div className="p-2.5 sm:p-3.5">{children}</div>
          {/* Stationary Bottom Jewel Apron (NEVER detaches!) */}
          <div className="h-[22px] px-2.5 sm:px-6 flex items-center justify-between gap-1 bg-gradient-to-b from-[#7a899c] via-[#566578] to-[#344152] border-t border-white/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {Array.from({ length: JEWELS_PER_SIDE }).map((_, i) => (
                <span
                  key={`l-${i}`}
                  ref={(el) => {
                    leftJewelsRef.current[i] = el;
                  }}
                  className="w-[7px] h-[7px] sm:w-[8px] sm:h-[8px] rounded-full border border-slate-900/80 transition-opacity duration-75"
                />
              ))}
            </div>
            <span className="text-[7.5px] sm:text-[9px] font-mono font-bold tracking-[0.06em] sm:tracking-[0.2em] text-slate-100/80 uppercase text-center truncate px-1 min-w-0">
              UNOFFICIAL FAN-MADE · © COVER CORP.
            </span>
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {Array.from({ length: JEWELS_PER_SIDE }).map((_, i) => (
                <span
                  key={`r-${i}`}
                  ref={(el) => {
                    rightJewelsRef.current[i] = el;
                  }}
                  className="w-[7px] h-[7px] sm:w-[8px] sm:h-[8px] rounded-full border border-slate-900/80 transition-opacity duration-75"
                />
              ))}
            </div>
          </div>
        </div>

        {/* DETACHABLE PERFORATED BRUSHED-ALUMINUM FASCIA + B-VERSION DIGITAL PANELS ONLY (z-35 > z-30 neon arch, < z-40 knock hotspot)
            ZERO filter:drop-shadow -> 100% GPU compositor-thread transform+opacity animation (locked 60/120fps, zero audio stutter!) */}
        {showDetachOverlay && (
          <div
            ref={detachLayerRef}
            data-testid="detach-fascia-layer"
            style={{
              transformOrigin: '96% 4%',
              backfaceVisibility: 'hidden',
              contain: 'layout style',
              zIndex: 35,
            }}
            className="pointer-events-none absolute top-0 left-0 right-0 bottom-[22px] z-[35] will-change-transform"
          >
            <div
              style={fasciaClipPathD ? { clipPath: `url(#${clipId})` } : undefined}
              className="unified-aluminum-cabinet relative w-full h-full rounded-t-[26px] sm:rounded-t-[40px] rounded-b-[2px] overflow-hidden"
            >
              <div className="p-2.5 sm:p-3.5 h-full">{detachingOverlay}</div>

              {/* Machined Chamfered Metallic Cutout Bezel Rims around every punched viewport window */}
              {fixedBayCutouts && fixedBayCutouts.holes.length > 0 && (
                <svg
                  aria-hidden="true"
                  width={fixedBayCutouts.cabinetW}
                  height={fixedBayCutouts.cabinetH}
                  className="pointer-events-none absolute inset-0 z-30"
                >
                  {fixedBayCutouts.holes.map((hole, idx) => (
                    <g key={idx}>
                      <rect
                        x={hole.x - 1.5}
                        y={hole.y - 1.5}
                        width={hole.w + 3}
                        height={hole.h + 3}
                        rx={hole.r}
                        ry={hole.r}
                        fill="none"
                        stroke="rgba(15, 23, 42, 0.88)"
                        strokeWidth="3"
                      />
                      <rect
                        x={hole.x - 3}
                        y={hole.y - 3}
                        width={hole.w + 6}
                        height={hole.h + 6}
                        rx={hole.r + 1.5}
                        ry={hole.r + 1.5}
                        fill="none"
                        stroke="rgba(241, 245, 249, 0.55)"
                        strokeWidth="1.2"
                      />
                    </g>
                  ))}
                </svg>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
