/*
 * Concept 1 Unified Single-Body Wurlitzer 1015 Thick Glowing Glass Bubble-Tube Arch
 * + Continuous Brushed-Aluminum Jukebox Front Cabinet (ZERO Russian Nesting Doll!)
 *
 * Features built to real-world Wurlitzer 1015 hardware physics:
 *  - Thick 22-26px luminous liquid-filled glass arch tube (hololive Cyan #27C7FF left -> HOLOSTARS Indigo #4F6BFF right)
 *  - Buoyant rising luminous air bubbles with specular refraction across both columns & top arch
 *  - High-contrast vertical 18-bar LED VU-meter stacks inside BOTH lower glass pilasters reacting vividly to beats!
 *  - 8 machined ribbed-chrome tube clamping collars (top shoulders, side bends, mid-waist, base caps)
 *  - Bottom brushed-aluminum apron with left/right chasing neon jewel LED clusters
 *  - Continuous brushed-aluminum single front faceplate uniting all 4 bays seamlessly!
 */

import React, { useEffect, useRef } from 'react';

interface AudioReactiveArchProps {
  isPlaying: boolean;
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
  lane: number; // -0.55 .. +0.55 across tube width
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

export const AudioReactiveArch: React.FC<AudioReactiveArchProps> = ({
  isPlaying,
  children,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftJewelsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const rightJewelsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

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
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let paintArch: ((now: number) => void) | null = null;

    const resize = () => {
      if (!shell || !canvas) return;
      const nextW = shell.clientWidth;
      const nextH = shell.clientHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = nextW + BLEED_X * 2;
      const ch = nextH + BLEED_TOP + BLEED_BOTTOM;
      const pxW = Math.max(1, Math.round(cw * nextDpr));
      const pxH = Math.max(1, Math.round(ch * nextDpr));
      const changed = pxW !== canvas.width || pxH !== canvas.height || nextW !== w || nextH !== h;
      w = nextW;
      h = nextH;
      dpr = nextDpr;
      if (!changed) return;
      canvas.width = pxW;
      canvas.height = pxH;
      // Repaint synchronously on resize so the browser NEVER displays a blank flash frame!
      if (paintArch) paintArch(performance.now());
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(shell);

    let rafId = 0;
    let lastTs = performance.now();
    let clock = 0;
    let vuLeft = 0.25;
    let vuRight = 0.25;
    let peakLeft = 0.35;
    let peakRight = 0.35;

    const traceArchPath = (inset: number, cornerR: number) => {
      ctx.beginPath();
      ctx.moveTo(inset, h - 18);
      ctx.lineTo(inset, inset + cornerR);
      ctx.arc(inset + cornerR, inset + cornerR, cornerR, Math.PI, Math.PI * 1.5);
      ctx.lineTo(w - inset - cornerR, inset);
      ctx.arc(w - inset - cornerR, inset + cornerR, cornerR, -Math.PI * 0.5, 0);
      ctx.lineTo(w - inset, h - 18);
    };

    const drawChromeCollar = (x: number, y: number, vertical: boolean, tubeW: number) => {
      ctx.save();
      ctx.translate(x, y);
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

      // 2 machined grooves across collar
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

      const playing = isPlayingRef.current;
      clock += dt * (playing ? 1.0 : 0.35);

      // Shared wall-clock musical beat envelope (identical 128 BPM phase to BeatSpectrumMonitor.tsx!)
      const beatClock = playing ? now / 1000 : clock;
      const beatPhase = (beatClock * (128 / 60)) % 1;
      const kick = Math.pow(Math.max(0, 1 - beatPhase * 2.8), 2.1);
      const snarePhase = (beatClock * (128 / 60) + 0.5) % 1;
      const snare = Math.pow(Math.max(0, 1 - snarePhase * 3.4), 2.3);
      const waveL = 0.5 + 0.5 * Math.sin(beatClock * 3.7 + 0.4);
      const waveR = 0.5 + 0.5 * Math.sin(beatClock * 4.3 + 2.1);

      const targetL = playing
        ? Math.min(1, 0.24 + kick * 0.52 + waveL * 0.24)
        : 0.16 + 0.05 * Math.sin(clock * 1.4);
      const targetR = playing
        ? Math.min(1, 0.24 + snare * 0.48 + kick * 0.22 + waveR * 0.22)
        : 0.16 + 0.05 * Math.sin(clock * 1.4 + 1.2);

      vuLeft += (targetL - vuLeft) * (targetL > vuLeft ? 0.42 : 0.14);
      vuRight += (targetR - vuRight) * (targetR > vuRight ? 0.42 : 0.14);
      peakLeft = Math.max(vuLeft, peakLeft - dt * 0.36);
      peakRight = Math.max(vuRight, peakRight - dt * 0.36);

      // Always clear the FULL physical canvas buffer before scaling (prevents 1px fractional-DPR bottom residue!)
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, BLEED_X * dpr, BLEED_TOP * dpr);

      const isCompact = w < 640;
      const tubeW = isCompact ? 15 : 22;
      const inset = isCompact ? 10 : 14;
      const cornerR = isCompact ? 34 : 58;

      // 1. OUTER AMBIENT NEON HALO BLOOM (soft dual-pass glow inside generous bleed -> ZERO hard rectangular clip!)
      const bloomBoost = playing ? 16 + kick * 14 : 9;
      const archGrad = ctx.createLinearGradient(0, 0, w, 0);
      archGrad.addColorStop(0, '#22d3ee');
      archGrad.addColorStop(0.28, '#29c8ff');
      archGrad.addColorStop(0.5, '#439cff');
      archGrad.addColorStop(0.72, '#5373ff');
      archGrad.addColorStop(1, '#4f6bff');

      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = archGrad;
      ctx.lineWidth = tubeW + 2;
      ctx.shadowColor = playing ? 'rgba(41, 200, 255, 0.72)' : 'rgba(41, 200, 255, 0.32)';
      ctx.shadowBlur = bloomBoost;
      traceArchPath(inset, cornerR);
      ctx.stroke();

      // Feather-fade the outer ambient halo smoothly down to 0% before the bottom canvas edge (ZERO hard clip line!)
      ctx.globalCompositeOperation = 'destination-out';
      const botFade = ctx.createLinearGradient(0, h - 12, 0, h + BLEED_BOTTOM);
      botFade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      botFade.addColorStop(1, 'rgba(0, 0, 0, 1)');
      ctx.fillStyle = botFade;
      ctx.fillRect(-BLEED_X, h - 12, w + BLEED_X * 2, BLEED_BOTTOM + 14);
      ctx.restore();

      // 2. TRANSLUCENT LIQUID-GLASS ARCH BODY (3D tubular shading!)
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      // Dark outer glass wall
      ctx.strokeStyle = '#091426';
      ctx.lineWidth = tubeW + 3;
      traceArchPath(inset, cornerR);
      ctx.stroke();

      // Luminous inner liquid fill
      const liquidGrad = ctx.createLinearGradient(0, 0, w, 0);
      liquidGrad.addColorStop(0, playing ? '#18c8ff' : '#0d6e96');
      liquidGrad.addColorStop(0.35, playing ? '#2ad5ff' : '#147ba8');
      liquidGrad.addColorStop(0.5, playing ? '#4b9cff' : '#24589c');
      liquidGrad.addColorStop(0.68, playing ? '#5875ff' : '#2b429c');
      liquidGrad.addColorStop(1, playing ? '#4f6bff' : '#253887');
      ctx.strokeStyle = liquidGrad;
      ctx.lineWidth = tubeW - 2;
      traceArchPath(inset, cornerR);
      ctx.stroke();

      // Inner bright core pulse running along entire tube
      ctx.strokeStyle = `rgba(215, 247, 255, ${playing ? 0.32 + kick * 0.36 : 0.14})`;
      ctx.lineWidth = Math.max(4, tubeW * 0.36);
      traceArchPath(inset, cornerR);
      ctx.stroke();

      // Crisp specular glass reflection edge (gives authentic curved glass-tube realism!)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.8;
      traceArchPath(inset - tubeW * 0.28, cornerR + tubeW * 0.28);
      ctx.stroke();
      ctx.restore();

      // 3. WURLITZER 1015 RISING LUMINOUS GLASS BUBBLES
      const midColY = h * 0.52;
      const topY = inset;
      for (const b of bubbles) {
        b.t = (b.t + dt * b.speed * (playing ? 1.35 : 0.45)) % 1;
        let bx = 0;
        let by = 0;
        let alpha = 0.72;

        if (b.side === 'left') {
          bx = inset + b.lane * (tubeW - 6) + Math.sin(clock * 3.1 + b.wobble) * 1.4;
          by = midColY - 6 - b.t * Math.max(40, midColY - (inset + cornerR * 0.45));
          alpha = Math.sin(b.t * Math.PI) * (playing ? 0.85 : 0.42);
        } else if (b.side === 'right') {
          bx = w - inset + b.lane * (tubeW - 6) + Math.sin(clock * 3.1 + b.wobble) * 1.4;
          by = midColY - 6 - b.t * Math.max(40, midColY - (inset + cornerR * 0.45));
          alpha = Math.sin(b.t * Math.PI) * (playing ? 0.85 : 0.42);
        } else {
          bx = inset + cornerR + b.t * Math.max(40, w - 2 * (inset + cornerR));
          by = topY + b.lane * (tubeW - 7) + Math.sin(clock * 2.4 + b.wobble) * 1.1;
          alpha = Math.sin(b.t * Math.PI) * (playing ? 0.78 : 0.36);
        }

        if (alpha > 0.06) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(225, 250, 255, ${alpha * 0.45})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
          // Tiny bubble specular highlight dot
          ctx.beginPath();
          ctx.arc(bx - b.r * 0.32, by - b.r * 0.32, Math.max(0.5, b.r * 0.28), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.fill();
          ctx.restore();
        }
      }

      // 4. HIGH-CONTRAST VERTICAL LED VU-METER BARS IN LOWER LEFT & RIGHT PILASTERS (Concept 1 signature!)
      const vuTop = midColY + 14;
      const vuBottom = h - 30;
      const vuHeight = Math.max(40, vuBottom - vuTop);
      const stepH = vuHeight / VU_BARS;
      const barH = Math.max(2.5, stepH - 2.6);
      const barW = Math.max(8, tubeW - 6);

      const drawVuColumn = (cx: number, level: number, peak: number, isIndigo: boolean) => {
        // Dark recessed VU glass pocket backing
        ctx.fillStyle = 'rgba(5, 11, 22, 0.72)';
        ctx.beginPath();
        ctx.roundRect(cx - barW / 2 - 1.5, vuTop - 3, barW + 3, vuHeight + 6, 3);
        ctx.fill();

        const litCount = Math.round(level * VU_BARS);
        const peakIdx = Math.min(VU_BARS - 1, Math.floor(peak * VU_BARS));

        for (let i = 0; i < VU_BARS; i++) {
          const y = vuBottom - (i + 1) * stepH + 1.2;
          const isLit = i < litCount;
          const isPeak = playing && i === peakIdx && peak > 0.25;
          const ratio = i / (VU_BARS - 1);

          if (isLit || isPeak) {
            const hue = isIndigo
              ? ratio > 0.75
                ? '#c7d2fe'
                : '#6085ff'
              : ratio > 0.75
                ? '#cffafe'
                : '#27d6ff';
            ctx.save();
            ctx.fillStyle = isPeak ? '#ffffff' : hue;
            ctx.shadowColor = isIndigo ? '#6366f1' : '#22d3ee';
            ctx.shadowBlur = isPeak ? 10 : 6;
            ctx.beginPath();
            ctx.roundRect(cx - barW / 2, y, barW, barH, 1.5);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.fillStyle = isIndigo ? 'rgba(59, 82, 168, 0.25)' : 'rgba(20, 95, 130, 0.28)';
            ctx.beginPath();
            ctx.roundRect(cx - barW / 2, y, barW, barH, 1.5);
            ctx.fill();
          }
        }
      };

      drawVuColumn(inset, vuLeft, peakLeft, false);
      drawVuColumn(w - inset, vuRight, peakRight, true);

      // 5. EIGHT MACHINED CHROME CLAMPING COLLARS AROUND THE GLASS ARCH (exact Concept 1 hardware!)
      // Top shoulder horizontal clamps
      drawChromeCollar(inset + cornerR + 8, inset, false, tubeW);
      drawChromeCollar(w - inset - cornerR - 8, inset, false, tubeW);
      // Upper-side clamps
      drawChromeCollar(inset, inset + cornerR + 14, true, tubeW);
      drawChromeCollar(w - inset, inset + cornerR + 14, true, tubeW);
      // Mid-waist horizontal seam clamps (aligns with cabinet center rail!)
      drawChromeCollar(inset, midColY, true, tubeW);
      drawChromeCollar(w - inset, midColY, true, tubeW);
      // Base foot clamps
      drawChromeCollar(inset, h - 18, true, tubeW);
      drawChromeCollar(w - inset, h - 18, true, tubeW);

      ctx.restore();

      // 6. BOTTOM APRON LEFT & RIGHT CHASING JEWEL LED CLUSTERS
      const pulseStep = Math.floor(clock * (playing ? 7.5 : 1.5));
      for (let i = 0; i < JEWELS_PER_SIDE; i++) {
        const elL = leftJewelsRef.current[i];
        const elR = rightJewelsRef.current[i];
        const activeL = playing && (i === pulseStep % JEWELS_PER_SIDE || kick > 0.65);
        const activeR = playing && (JEWELS_PER_SIDE - 1 - i === pulseStep % JEWELS_PER_SIDE || snare > 0.65);
        if (elL) {
          elL.style.background = activeL
            ? 'radial-gradient(circle at 35% 35%, #ffffff 0%, #5eeeff 50%, #0284c7 100%)'
            : 'radial-gradient(circle at 35% 35%, #38bdf8 0%, #0c4a6e 80%)';
          elL.style.boxShadow = activeL ? '0 0 10px #38e2ff, 0 0 16px rgba(56,226,255,0.85)' : 'inset 0 1px 2px rgba(0,0,0,0.8)';
          elL.style.opacity = activeL ? '1' : '0.45';
        }
        if (elR) {
          elR.style.background = activeR
            ? 'radial-gradient(circle at 35% 35%, #ffffff 0%, #a5b4fc 50%, #4338ca 100%)'
            : 'radial-gradient(circle at 35% 35%, #818cf8 0%, #1e1b4b 80%)';
          elR.style.boxShadow = activeR ? '0 0 10px #818cf8, 0 0 16px rgba(99,102,241,0.85)' : 'inset 0 1px 2px rgba(0,0,0,0.8)';
          elR.style.opacity = activeR ? '1' : '0.45';
        }
      }
    };

    paintArch = renderFrame;
    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      renderFrame(now);
    };

    renderFrame(performance.now());
    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={shellRef}
      className="relative w-full max-w-[1160px] mx-auto pt-[26px] sm:pt-[34px] px-[22px] sm:px-[34px] pb-[10px] select-none touch-pan-y"
    >
      {/* 60fps HiDPI Thick Glowing Wurlitzer 1015 Bubble-Tube Arch (48px side / 44px top bleed -> ZERO square glow edge!) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          top: '-44px',
          left: '-48px',
          width: 'calc(100% + 96px)',
          height: 'calc(100% + 56px)',
        }}
        className="pointer-events-none absolute z-20"
      />

      {/* ONE SINGLE CONTINUOUS MACHINED BRUSHED-ALUMINUM JUKEBOX CABINET BODY (Concept 1!) */}
      <div className="unified-aluminum-cabinet relative z-10 rounded-t-[26px] sm:rounded-t-[40px] rounded-b-[12px] overflow-hidden">
        {/* Main Unified Front Faceplate Content */}
        <div className="p-2.5 sm:p-3.5">{children}</div>

        {/* Integrated Brushed-Aluminum Bottom Apron with Left/Right Chasing Neon Jewel Clusters */}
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
    </div>
  );
};
