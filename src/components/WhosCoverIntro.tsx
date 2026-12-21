import React, { useEffect, useRef } from 'react';

interface WhosCoverIntroProps {
  fading: boolean;
  skipLabel: string;
  onComplete: () => void;
  onSkip: () => void;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const range01 = (t: number, start: number, end: number) =>
  clamp01((t - start) / Math.max(0.0001, end - start));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(x)));
const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

const LETTER_STARTS = [1.44, 1.5, 1.56, 1.62, 1.68, 1.76];
const TOTAL_INTRO_SEC = 3.15;

/**
 * Concept B — "Obsidian Vinyl Prism"
 * 60fps requestAnimationFrame SVG Broadcast Opening Motion-Logo for Who's COVER?
 * Driven directly via rAF SVG transforms + stroke-dashoffset + live laser spark tip so every beat
 * plays crisply across Windows/macOS/iOS/Android regardless of OS UI animation flags.
 */
export const WhosCoverIntro: React.FC<WhosCoverIntroProps> = ({
  fading,
  skipLabel,
  onComplete,
  onSkip,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const bloomRef = useRef<HTMLDivElement | null>(null);
  const discMoverRef = useRef<SVGGElement | null>(null);
  const discSpinRef = useRef<SVGGElement | null>(null);
  const ring1Ref = useRef<SVGCircleElement | null>(null);
  const ring2Ref = useRef<SVGCircleElement | null>(null);
  const triStrokeRef = useRef<SVGPathElement | null>(null);
  const triSparkRef = useRef<SVGCircleElement | null>(null);
  const triSolidRef = useRef<SVGGElement | null>(null);
  const whosClipRectRef = useRef<SVGRectElement | null>(null);
  const whosGroupRef = useRef<SVGGElement | null>(null);
  const horizonBarRef = useRef<SVGRectElement | null>(null);
  const horizonDotRef = useRef<SVGCircleElement | null>(null);
  const letterRefs = useRef<(SVGGElement | null)[]>([]);
  const sheenRef = useRef<SVGRectElement | null>(null);
  const captionRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let finished = false;
    let startTs = 0;

    const strokePath = triStrokeRef.current;
    const totalLen = strokePath ? strokePath.getTotalLength() : 160;
    if (strokePath) {
      strokePath.style.strokeDasharray = `${totalLen.toFixed(2)}`;
      strokePath.style.strokeDashoffset = `${totalLen.toFixed(2)}`;
    }

    const renderFrame = (t: number) => {
      // Ambient obsidian prism bloom
      if (bloomRef.current) {
        const bloomIn = easeOutCubic(range01(t, 0.05, 1.3));
        const bloomSettle = easeInOutCubic(range01(t, 1.3, 2.6));
        const op = bloomIn * (0.58 - 0.16 * bloomSettle);
        const sc = 0.72 + 0.34 * bloomIn - 0.06 * bloomSettle;
        bloomRef.current.style.opacity = op.toFixed(3);
        bloomRef.current.style.transform = `scale(${sc.toFixed(3)})`;
      }

      // Beat 01 (0.00s -> 0.68s): Electric-cyan laser traces rounded play-triangle + live spark tip
      const traceP = easeInOutCubic(range01(t, 0.04, 0.68));
      const traceFade = 1 - easeOutCubic(range01(t, 0.72, 1.05));
      if (strokePath) {
        strokePath.style.strokeDashoffset = `${(totalLen * (1 - traceP)).toFixed(2)}`;
        strokePath.style.opacity = `${(traceP > 0.005 ? traceFade : 0).toFixed(3)}`;
      }
      if (triSparkRef.current && strokePath) {
        if (traceP > 0.01 && traceP < 0.995) {
          const pt = strokePath.getPointAtLength(totalLen * traceP);
          triSparkRef.current.setAttribute('cx', pt.x.toFixed(2));
          triSparkRef.current.setAttribute('cy', pt.y.toFixed(2));
          triSparkRef.current.style.opacity = '1';
        } else {
          triSparkRef.current.style.opacity = '0';
        }
      }

      // Beat 02 (0.54s -> 1.28s): 3D ribbon triangle ignites + 45 RPM vinyl spins up + dual pulse rings
      const solidP = easeOutCubic(range01(t, 0.54, 0.98));
      if (triSolidRef.current) {
        const triScale = 0.86 + 0.14 * solidP;
        triSolidRef.current.style.opacity = solidP.toFixed(3);
        triSolidRef.current.setAttribute(
          'transform',
          `translate(22.6 21.1) scale(${triScale.toFixed(4)}) translate(-22.6 -21.1)`
        );
      }

      const vinylP = easeOutExpo(range01(t, 0.56, 1.32));
      const vinylFade = easeOutCubic(range01(t, 0.56, 0.92));
      const idleSpin = t > 1.32 ? (t - 1.32) * 28 : 0;
      if (discSpinRef.current) {
        const sc = 0.36 + 0.64 * vinylP;
        const rot = -230 * (1 - vinylP) + idleSpin;
        discSpinRef.current.style.opacity = vinylFade.toFixed(3);
        discSpinRef.current.setAttribute(
          'transform',
          `translate(33 33) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(4)}) translate(-33 -33)`
        );
      }

      const r1P = easeOutCubic(range01(t, 0.64, 1.48));
      if (ring1Ref.current) {
        const r1Radius = 30 + 34 * r1P;
        const r1Op = r1P > 0 && r1P < 1 ? Math.sin(r1P * Math.PI) * 0.82 : 0;
        ring1Ref.current.setAttribute('r', r1Radius.toFixed(2));
        ring1Ref.current.style.opacity = r1Op.toFixed(3);
      }
      const r2P = easeOutCubic(range01(t, 0.78, 1.64));
      if (ring2Ref.current) {
        const r2Radius = 31 + 42 * r2P;
        const r2Op = r2P > 0 && r2P < 1 ? Math.sin(r2P * Math.PI) * 0.65 : 0;
        ring2Ref.current.setAttribute('r', r2Radius.toFixed(2));
        ring2Ref.current.style.opacity = r2Op.toFixed(3);
      }

      // Beat 03 (1.22s -> 1.92s): Centered hero emblem (1.36x) glides left into final lockup (1.0x)
      const slideP = easeOutExpo(range01(t, 1.22, 1.94));
      if (discMoverRef.current) {
        const tx = 126 * (1 - slideP);
        const heroScale = 1.36 - 0.36 * slideP;
        discMoverRef.current.setAttribute(
          'transform',
          `translate(${(tx + 37).toFixed(2)} 38) scale(${heroScale.toFixed(4)}) translate(-37 -38)`
        );
      }

      // Horizon laser bar shoots right + endpoint orb pops on
      const barP = easeOutExpo(range01(t, 1.36, 1.92));
      if (horizonBarRef.current) {
        horizonBarRef.current.setAttribute('width', (131 * barP).toFixed(2));
        horizonBarRef.current.style.opacity = (barP > 0.01 ? 0.78 : 0).toFixed(3);
      }
      const dotP = easeOutCubic(range01(t, 1.78, 2.08));
      if (horizonDotRef.current) {
        const dotR = dotP < 0.7 ? 2.8 * (dotP / 0.7) * 1.35 : 2.8 * (1.35 - 0.35 * ((dotP - 0.7) / 0.3));
        horizonDotRef.current.setAttribute('r', Math.max(0, dotR).toFixed(2));
        horizonDotRef.current.style.opacity = dotP.toFixed(3);
      }

      // "Who's" crisp left-to-right clip reveal + micro-rise
      const whosP = easeOutCubic(range01(t, 1.4, 1.9));
      if (whosClipRectRef.current) {
        whosClipRectRef.current.setAttribute('width', (94 * whosP).toFixed(2));
      }
      if (whosGroupRef.current) {
        const wy = 7 * (1 - whosP);
        whosGroupRef.current.style.opacity = whosP.toFixed(3);
        whosGroupRef.current.setAttribute('transform', `translate(0 ${wy.toFixed(2)})`);
      }

      // Staggered C O V E R ? letter-by-letter kinetic rise
      LETTER_STARTS.forEach((st, idx) => {
        const el = letterRefs.current[idx];
        if (!el) return;
        const lp = easeOutCubic(range01(t, st, st + 0.38));
        const dy = 14 * (1 - lp);
        el.style.opacity = lp.toFixed(3);
        el.setAttribute('transform', `translate(0 ${dy.toFixed(2)})`);
      });

      // Diagonal broadcast sheen sweep across C-O-V-E-R-?
      const sheenP = easeInOutCubic(range01(t, 1.92, 2.48));
      if (sheenRef.current) {
        const sx = -70 + 340 * sheenP;
        const sOp = sheenP > 0 && sheenP < 1 ? Math.sin(sheenP * Math.PI) * 0.52 : 0;
        sheenRef.current.setAttribute('transform', `translate(${sx.toFixed(2)} 0) skewX(-24)`);
        sheenRef.current.style.opacity = sOp.toFixed(3);
      }

      // Beat 04 (1.88s -> 2.38s): Unofficial Fan-Made sub-caption glides in
      const capP = easeOutCubic(range01(t, 1.88, 2.38));
      if (captionRef.current) {
        captionRef.current.style.opacity = (0.78 * capP).toFixed(3);
        captionRef.current.style.transform = `translateY(${(10 * (1 - capP)).toFixed(2)}px)`;
        captionRef.current.style.letterSpacing = `${(0.36 - 0.12 * capP).toFixed(3)}em`;
      }
    };

    // Paint initial frame at t=0 immediately before first tick
    renderFrame(0);

    const tick = (now: number) => {
      if (!startTs) startTs = now;
      const elapsedSec = (now - startTs) / 1000;
      renderFrame(elapsedSec);

      if (elapsedSec >= TOTAL_INTRO_SEC) {
        if (!finished) {
          finished = true;
          onCompleteRef.current();
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      role="presentation"
      className={`fixed inset-0 z-[100] bg-[#04070e] flex flex-col items-center justify-center px-6 select-none overflow-hidden transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Obsidian Stage Radial Prism Bloom */}
      <div
        ref={bloomRef}
        aria-hidden="true"
        className="pointer-events-none absolute w-[540px] h-[290px] rounded-full blur-[92px] opacity-0"
        style={{
          background:
            'radial-gradient(ellipse at 36% 50%, rgba(39,199,255,0.26), rgba(79,107,255,0.16) 55%, rgba(4,7,14,0) 78%)',
        }}
      />

      {/* Centered Broadcast-Grade 60fps Pure Vector Kinetic Lockup */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-[580px]">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="-24 -22 374 120"
          className="w-[310px] sm:w-[460px] md:w-[540px] h-auto overflow-visible"
          aria-label="Who's COVER?"
        >
          <defs>
            <linearGradient id="intro-ribbon-grad" x1="0.703" y1="0.113" x2="-0.017" y2="0.879" gradientUnits="objectBoundingBox">
              <stop offset="0" stopColor="#c6f4ff" />
              <stop offset="0.32" stopColor="#5ddbec" />
              <stop offset="0.64" stopColor="#3bc8f0" />
              <stop offset="1" stopColor="#279ee6" />
            </linearGradient>
            <linearGradient id="intro-ribbon-top-grad" x1="0" y1="0.2" x2="1" y2="0.85" gradientUnits="objectBoundingBox">
              <stop offset="0" stopColor="#0076e8" />
              <stop offset="0.52" stopColor="#00a2f2" />
              <stop offset="1" stopColor="#18c8ff" />
            </linearGradient>
            <clipPath id="intro-tri-clip">
              <path d="M42.06,15.486,9.38.522A5.657,5.657,0,0,0,3.96.914L2.588,1.8A5.657,5.657,0,0,0,0,6.549V35.925a5.657,5.657,0,0,0,2.585,4.751l1.66,1.077a5.657,5.657,0,0,0,5.511.354L42.121,26.635a5.657,5.657,0,0,0,3.216-4.966l.023-.905A5.657,5.657,0,0,0,42.06,15.486ZM7.337,36.676l-1.4-.905V5.48L39.992,21.071Z" />
            </clipPath>
            <clipPath id="intro-whos-clip">
              <rect ref={whosClipRectRef} x="-2" y="-4" width="0" height="32" />
            </clipPath>
            <clipPath id="intro-wordmark-clip">
              <rect x="-4" y="-6" width="248" height="48" />
            </clipPath>
            <linearGradient id="intro-dual-grad" x1="0.08" y1="0.08" x2="0.92" y2="0.92">
              <stop offset="0" stopColor="#52e7ff" />
              <stop offset="0.52" stopColor="#27c7ff" />
              <stop offset="1" stopColor="#6b80ff" />
            </linearGradient>
            <linearGradient id="intro-whos-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#7ceaff" />
              <stop offset="0.55" stopColor="#daf6ff" />
              <stop offset="1" stopColor="#a8bcff" />
            </linearGradient>
            <linearGradient id="intro-cover-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.78" stopColor="#eef6ff" />
              <stop offset="1" stopColor="#cfe3f8" />
            </linearGradient>
            <linearGradient id="intro-sheen-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#b5f4ff" stopOpacity="0.92" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <filter id="intro-laser-glow" x="-45%" y="-45%" width="190%" height="190%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#38e2ff" floodOpacity="0.95" />
            </filter>
            <filter id="intro-disc-glow" x="-26%" y="-26%" width="152%" height="152%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.6" floodColor="#27c7ff" floodOpacity="0.45" />
            </filter>
            <filter id="intro-neon-soft" x="-15%" y="-25%" width="130%" height="150%">
              <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#27c7ff" floodOpacity="0.44" />
            </filter>
          </defs>

          {/* HERO VINYL-TRIANGLE EMBLEM: Starts optically centered at 1.36x, glides left to final lockup */}
          <g ref={discMoverRef}>
            <g transform="translate(4, 5)">
              {/* Dual concentric hololive cyan & HOLOSTARS indigo wave pulses */}
              <circle
                ref={ring1Ref}
                cx="33"
                cy="33"
                r="30"
                fill="none"
                stroke="#38e2ff"
                strokeWidth="1.5"
                style={{ opacity: 0 }}
              />
              <circle
                ref={ring2Ref}
                cx="33"
                cy="33"
                r="31"
                fill="none"
                stroke="#6b80ff"
                strokeWidth="1.15"
                style={{ opacity: 0 }}
              />

              {/* Spinning 45 RPM Matte-Obsidian Vinyl Disc */}
              <g ref={discSpinRef} filter="url(#intro-disc-glow)" style={{ opacity: 0 }}>
                <circle cx="33" cy="33" r="32" fill="#3d567a" />
                <circle cx="33" cy="33" r="30" fill="#070d17" />
                <path fill="#1e3557" d="M 33 33 L 11.79 11.79 A 30 30 0 0 1 25.24 4.02 Z" />
                <path fill="#1e3557" d="M 33 33 L 54.21 54.21 A 30 30 0 0 1 40.76 61.98 Z" />
                <path fill="#3f6191" d="M 13.8 23.5 A 21.4 21.4 0 0 1 23.5 13.8 L 24.3 15.2 A 19.8 19.8 0 0 0 15.2 24.3 Z" />
                <path fill="#3f6191" d="M 52.2 42.5 A 21.4 21.4 0 0 1 42.5 52.2 L 41.7 50.8 A 19.8 19.8 0 0 0 50.8 41.7 Z" />
                <circle cx="33" cy="33" r="18.2" fill="#0b1526" />
              </g>

              {/* Beat 01 + 02: Laser Play-Triangle Trace + Plasma Tip + Pure Clipped 3D Ribbon */}
              <g transform="translate(19.2, 17.8) scale(0.71)">
                <path
                  ref={triStrokeRef}
                  d="M42.06,15.486,9.38.522A5.657,5.657,0,0,0,3.96.914L2.588,1.8A5.657,5.657,0,0,0,0,6.549V35.925a5.657,5.657,0,0,0,2.585,4.751l1.66,1.077a5.657,5.657,0,0,0,5.511.354L42.121,26.635a5.657,5.657,0,0,0,3.216-4.966l.023-.905A5.657,5.657,0,0,0,42.06,15.486Z"
                  fill="none"
                  stroke="#66f0ff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#intro-laser-glow)"
                  style={{ opacity: 0 }}
                />
                <circle
                  ref={triSparkRef}
                  cx="0"
                  cy="0"
                  r="3.2"
                  fill="#ffffff"
                  filter="url(#intro-laser-glow)"
                  style={{ opacity: 0 }}
                />

                <g ref={triSolidRef} style={{ opacity: 0 }}>
                  <path
                    d="M42.06,15.486,9.38.522A5.657,5.657,0,0,0,3.96.914L2.588,1.8A5.657,5.657,0,0,0,0,6.549V35.925a5.657,5.657,0,0,0,2.585,4.751l1.66,1.077a5.657,5.657,0,0,0,5.511.354L42.121,26.635a5.657,5.657,0,0,0,3.216-4.966l.023-.905A5.657,5.657,0,0,0,42.06,15.486ZM7.337,36.676l-1.4-.905V5.48L39.992,21.071Z"
                    fill="url(#intro-ribbon-grad)"
                  />
                  <g clipPath="url(#intro-tri-clip)">
                    <path
                      d="M50.4,15.486,17.716.522A5.657,5.657,0,0,0,12.3.914L10.925,1.8A5.657,5.657,0,0,0,9.4,3.247L53.363,23.378a5.646,5.646,0,0,0,.309-1.709l.023-.905a5.657,5.657,0,0,0-3.3-5.278Z"
                      transform="translate(-8.337 0)"
                      fill="url(#intro-ribbon-top-grad)"
                    />
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* Beat 03 TOP: "Who's" Kinetic Reveal + Shooting Horizon Laser + Glowing Dot */}
          <g transform="translate(82, 7)" filter="url(#intro-neon-soft)">
            <g clipPath="url(#intro-whos-clip)">
              <g ref={whosGroupRef} fill="url(#intro-whos-grad)" style={{ opacity: 0 }}>
                <path d="M 0 0.8 L 3.3 0.8 L 6.6 15.2 L 10.8 0.8 L 13.8 0.8 L 18.0 15.2 L 21.3 0.8 L 24.6 0.8 L 19.7 20.4 L 16.5 20.4 L 12.3 6.2 L 8.1 20.4 L 4.9 20.4 Z" />
                <path d="M 29.0 0.4 L 32.1 0.4 L 32.1 8.8 C 33.2 7.2 35.0 6.3 37.1 6.3 C 40.7 6.3 43.0 8.7 43.0 12.6 L 43.0 20.4 L 39.9 20.4 L 39.9 13.0 C 39.9 10.4 38.5 9.0 36.2 9.0 C 33.8 9.0 32.1 10.6 32.1 13.3 L 32.1 20.4 L 29.0 20.4 Z" />
                <path
                  fillRule="evenodd"
                  d="M 54.4 6.3 C 58.6 6.3 61.8 9.4 61.8 13.5 C 61.8 17.6 58.6 20.7 54.4 20.7 C 50.2 20.7 47.0 17.6 47.0 13.5 C 47.0 9.4 50.2 6.3 54.4 6.3 Z M 54.4 9.0 C 51.9 9.0 50.1 10.9 50.1 13.5 C 50.1 16.1 51.9 18.0 54.4 18.0 C 56.9 18.0 58.7 16.1 58.7 13.5 C 58.7 10.9 56.9 9.0 54.4 9.0 Z"
                />
                <path d="M 66.8 0.8 C 68.2 0.8 69.2 1.8 69.2 3.3 C 69.2 5.6 67.8 7.4 65.7 8.4 L 64.7 6.7 C 66.0 6.0 66.7 5.0 66.8 3.9 C 65.8 3.7 65.1 3.0 65.1 2.2 C 65.1 1.3 65.9 0.8 66.8 0.8 Z" />
                <path d="M 78.6 6.3 C 81.4 6.3 83.4 7.5 84.3 9.4 L 81.7 10.6 C 81.1 9.4 80.0 8.8 78.5 8.8 C 76.9 8.8 75.8 9.5 75.8 10.5 C 75.8 11.4 76.6 11.9 78.7 12.3 L 80.3 12.6 C 83.2 13.2 84.8 14.5 84.8 16.7 C 84.8 19.3 82.3 20.7 78.8 20.7 C 75.5 20.7 73.3 19.3 72.4 17.2 L 75.1 15.9 C 75.8 17.3 77.1 18.1 78.9 18.1 C 80.7 18.1 81.8 17.5 81.8 16.5 C 81.8 15.6 81.0 15.1 79.0 14.7 L 77.4 14.4 C 74.4 13.8 72.9 12.6 72.9 10.5 C 72.9 8.0 75.3 6.3 78.6 6.3 Z" />
              </g>
            </g>
            <rect
              ref={horizonBarRef}
              x="96"
              y="12.5"
              width="0"
              height="2.2"
              rx="1.1"
              fill="url(#intro-dual-grad)"
              style={{ opacity: 0 }}
            />
            <circle
              ref={horizonDotRef}
              cx="232"
              cy="13.6"
              r="0"
              fill="#6ee7ff"
              style={{ opacity: 0 }}
            />
          </g>

          {/* Beat 03 BOTTOM: Staggered Kinetic C-O-V-E-R-? + Diagonal Broadcast Light Sheen */}
          <g transform="translate(82, 35)" filter="url(#intro-neon-soft)">
            <g transform="translate(-87.7, -12.8) scale(1.38)" fill="url(#intro-cover-grad)">
              <g ref={(el) => { letterRefs.current[0] = el; }} style={{ opacity: 0 }}>
                <path
                  d="M556.481,101.422a8.72,8.72,0,0,1-16-4.788,8.691,8.691,0,0,1,15.7-5.225l3.108-1.485a12.078,12.078,0,1,0,.3,12.922Z"
                  transform="translate(-476.355 -74.941)"
                />
              </g>
              <g ref={(el) => { letterRefs.current[1] = el; }} style={{ opacity: 0 }}>
                <path
                  d="M836.226,84.5a12.147,12.147,0,1,1-12.068,12.134A12.079,12.079,0,0,1,836.226,84.5Zm0,20.841a8.742,8.742,0,1,0-8.711-8.711A8.738,8.738,0,0,0,836.226,105.341Z"
                  transform="translate(-730.92 -74.941)"
                />
              </g>
              <g ref={(el) => { letterRefs.current[2] = el; }} style={{ opacity: 0 }}>
                <path
                  d="M1131.588,87.47H1129.2a.618.618,0,0,0-.566.37l-7.4,16.639h-.2l-7.4-16.639a.657.657,0,0,0-.566-.37h-2.387a.594.594,0,0,0-.571.874l10.253,22.626c0,.011.016.021.022.033h1.433c.007-.011.017-.021.023-.033l10.32-22.626A.6.6,0,0,0,1131.588,87.47Z"
                  transform="translate(-984.466 -77.576)"
                />
              </g>
              <g ref={(el) => { letterRefs.current[3] = el; }} style={{ opacity: 0 }}>
                <path
                  d="M1407.558,90.63a.638.638,0,0,0,.639-.639V88.109a.638.638,0,0,0-.639-.639h-13.45a.637.637,0,0,0-.638.639v22.253a.637.637,0,0,0,.638.638h13.45a.638.638,0,0,0,.639-.638v-1.85a.638.638,0,0,0-.639-.638H1397v-7.221h8.908a.639.639,0,0,0,.639-.639V98.126a.662.662,0,0,0-.639-.638H1397V90.63Z"
                  transform="translate(-1235.826 -77.576)"
                />
              </g>
              <g ref={(el) => { letterRefs.current[4] = el; }} style={{ opacity: 0 }}>
                <path
                  d="M1632.36,88.109a.637.637,0,0,1,.638-.639h9.143a7.252,7.252,0,0,1,7.327,7.194,7.459,7.459,0,0,1-4.978,6.823l4.606,8.539a.636.636,0,0,1-.573.974h-2.618a.622.622,0,0,1-.539-.3l-4.47-8.908h-5.072v8.572a.661.661,0,0,1-.638.638H1633a.637.637,0,0,1-.638-.638Zm9.512,10.789a4.175,4.175,0,0,0,4.1-4.168,4.12,4.12,0,0,0-4.1-4h-5.983V98.9Z"
                  transform="translate(-1447.69 -77.576)"
                />
              </g>
            </g>

            {/* Matching Geometric '?' in hololive Cyan -> HOLOSTARS Indigo */}
            <g ref={(el) => { letterRefs.current[5] = el; }} style={{ opacity: 0 }}>
              <g transform="translate(206, 0)" fill="url(#intro-dual-grad)">
                <path d="M 3.2 9.4 C 3.8 3.6 8.4 0.3 14.5 0.3 C 20.9 0.3 25.4 4.1 25.4 9.6 C 25.4 13.7 23.2 16.4 19.1 18.6 C 16.5 20.0 15.6 21.1 15.6 23.6 L 15.6 24.4 L 10.9 24.4 L 10.9 23.3 C 10.9 19.3 12.6 17.2 16.0 15.3 C 18.8 13.7 20.4 12.1 20.4 9.7 C 20.4 6.6 18.1 4.7 14.4 4.7 C 10.9 4.7 8.4 6.7 7.9 10.0 Z" />
                <circle cx="13.25" cy="30.9" r="3.1" />
              </g>
            </g>

            {/* Clipped Broadcast Light Sheen Sweep */}
            <g clipPath="url(#intro-wordmark-clip)">
              <rect
                ref={sheenRef}
                x="0"
                y="-6"
                width="36"
                height="48"
                fill="url(#intro-sheen-grad)"
                style={{ opacity: 0 }}
              />
            </g>
          </g>
        </svg>

        {/* Beat 04: Understated Fan-Project Sub-Caption */}
        <p
          ref={captionRef}
          className="mt-3 text-[10px] sm:text-[11px] font-mono font-bold text-[#9fc5e8] uppercase text-center"
          style={{ opacity: 0, letterSpacing: '0.36em', transform: 'translateY(10px)' }}
        >
          UNOFFICIAL FAN-MADE SONG CHALLENGE
        </p>
      </div>

      {/* Tactile CNC Skip Key (synchronously unlocks audio Deck 0 when tapped!) */}
      <div className="fixed bottom-5 right-5 z-[101] hw-key-slot">
        <button
          type="button"
          data-audio-self-handled="1"
          onClick={(e) => {
            e.stopPropagation();
            onSkip();
          }}
          className="hw-key px-3.5 py-1.5 rounded-[5px] text-xs font-black tracking-wide cursor-pointer"
        >
          {skipLabel}
        </button>
      </div>
    </div>
  );
};
