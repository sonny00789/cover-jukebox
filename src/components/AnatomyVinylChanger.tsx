/*
 * Concept 1 Full-Bleed Edge-to-Edge Mechanical 45 RPM Record Changer & Turntable Chamber (附圖3!)
 * Built strictly with wheresryan22/anatomy (commit 1482e84, MIT):
 *  - 39 live 3D articulated metallic parts + 15 individually removable vertical rack vinyls
 *  - True 7-stage mechanical record swap (tonearm park -> clamp -> 90° vertical flip -> return to rack
 *    -> rail glide -> extract new disc opening real slot gap -> 90° horizontal load -> 45 RPM spin-up)
 *  - Fills 100% edge-to-edge of the recessed glass bay (preserveAspectRatio="xMidYMid slice")
 *  - ZERO bottom-left / bottom-right overlay text boxes — 100% pure unobstructed mechanical chamber!
 */

import React, { memo, useEffect, useRef } from 'react';
import {
  SLOT_COUNT,
  SWAP_DURATION,
  evaluateMechanism,
} from '../assets/jukebox-mech/motion.js';
import '../assets/jukebox-mech/turn.css';

type JukeboxAssetPayload = {
  layers: { back: string; rack: string; mech: string; front: string };
  turn: Record<string, unknown>;
};

let cachedMechPromise: Promise<{ asset: JukeboxAssetPayload; TURN: { mount: (stage: HTMLElement, turn: Record<string, unknown>) => any } }> | null = null;

function loadJukeboxMechanism() {
  if (!cachedMechPromise) {
    cachedMechPromise = Promise.all([
      fetch('/data/jukebox-mech.json').then((r) => {
        if (!r.ok) throw new Error(`jukebox-mech HTTP ${r.status}`);
        return r.json() as Promise<JukeboxAssetPayload>;
      }),
      import('../assets/jukebox-mech/runtime.js').then((m) => m.TURN),
    ]).then(([asset, TURN]) => ({ asset, TURN }));
  }
  return cachedMechPromise;
}

interface AnatomyVinylChangerProps {
  trackKey: string;
  isPlaying: boolean;
  isStarsTheme?: boolean;
  compact?: boolean;
  onUnlockAudio?: () => void;
  onTogglePlay?: () => void;
  onSwapSettled?: () => void;
  ariaLabel?: string;
}

function hashToSlot(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % SLOT_COUNT;
}

export const AnatomyVinylChanger: React.FC<AnatomyVinylChangerProps> = memo(({
  trackKey,
  isPlaying,
  isStarsTheme = false,
  compact = false,
  onUnlockAudio,
  onTogglePlay,
  onSwapSettled,
  ariaLabel,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onSwapSettledRef = useRef(onSwapSettled);
  onSwapSettledRef.current = onSwapSettled;

  const initialSlot = hashToSlot(trackKey || 'cover-init');
  const simRef = useRef({
    platterDeg: 28,
    rpm: isPlaying ? 45 : 0,
    tonearmEngage: isPlaying ? 1 : 0,
    activeSlot: initialSlot,
    prevSlot: initialSlot,
    swapTime: -1,
    swapStartEngage: isPlaying ? 1 : 0,
    swapStartTrackProgress: 0,
    trackProgress: 0,
    isPlaying,
    lastTrackKey: trackKey,
  });

  // React to play/pause changes cleanly without remounting the 3D engine
  useEffect(() => {
    simRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  // Trigger full 7-stage mechanical record swap whenever trackKey changes!
  useEffect(() => {
    const sim = simRef.current;
    if (trackKey === sim.lastTrackKey) return;
    const prevKey = sim.lastTrackKey;
    sim.lastTrackKey = trackKey;
    const oldSlot = sim.activeSlot;
    let nextSlot = hashToSlot(trackKey || `t-${Date.now()}`);
    if (nextSlot === oldSlot) {
      nextSlot = (oldSlot + 3) % SLOT_COUNT;
    }

    // Initial catalog hydration ('lobby-init' -> first track): seat slot directly without a phantom swap!
    if (prevKey === 'lobby-init') {
      sim.prevSlot = nextSlot;
      sim.activeSlot = nextSlot;
      sim.trackProgress = 0;
      return;
    }

    sim.swapStartEngage = sim.tonearmEngage;
    sim.swapStartTrackProgress = sim.trackProgress;
    sim.prevSlot = oldSlot;
    sim.activeSlot = nextSlot;
    sim.swapTime = 0;
    sim.trackProgress = 0;
  }, [trackKey]);

  // Mount Anatomy 3D engine asynchronously (code-split runtime.js + fetched 398 KB jukebox-mech.json)
  // and switch steady-state 45 RPM vinyl rotation onto GPU compositor CSS Web Animation (0 JS CPU/frame!)
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let cleanupFn: (() => void) | null = null;

    loadJukeboxMechanism()
      .then(({ asset: jukeboxAsset, TURN }) => {
        if (cancelled || !hostRef.current) return;

        const stage = document.createElement('div');
        stage.className = 'iso jukebox-mech iso-stage iso-turn';
        stage.dataset.theme = 'dark';
        stage.dataset.brand = isStarsTheme ? 'stars' : 'holo';
        stage.dataset.carrying = 'false';
        stage.dataset.platterLoaded = 'true';
        stage.dataset.emptySlot = String(simRef.current.activeSlot);
        stage.setAttribute('role', 'img');
        stage.setAttribute('aria-label', 'Mechanical 45 RPM vinyl record changer and turntable');

        const { layers, turn } = jukeboxAsset;
        stage.innerHTML = `${layers.back}${layers.rack}${layers.mech}${layers.front}`;
        host.replaceChildren(stage);

        const controller = TURN.mount(stage, turn);

        // Guarantee every layered SVG fills 100% of the recessed bay edge-to-edge with zero dark margins!
        stage.querySelectorAll('svg.iso-svg').forEach((svgEl) => {
          svgEl.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        });

        const vinylGroup = stage.querySelector('g[data-name="platter.vinyl"]') as SVGGElement | null;
        let steadyAnim: Animation | null = null;
        let steadyStartTs = 0;
        let steadyStartDeg = 0;
        let lastSweepStr = '';

        const stopSteadyGpuSpin = (nowTs: number) => {
          if (!steadyAnim) return;
          const elapsedS = Math.max(0, (nowTs - steadyStartTs) / 1000);
          simRef.current.platterDeg = (steadyStartDeg + 216 * elapsedS) % 360;
          simRef.current.trackProgress = (simRef.current.trackProgress + elapsedS * 0.012) % 1;
          steadyAnim.cancel();
          steadyAnim = null;
          if (vinylGroup) {
            vinylGroup.style.willChange = '';
            vinylGroup.style.transform = '';
          }
        };

        const startSteadyGpuSpin = (nowTs: number) => {
          if (steadyAnim || !vinylGroup || typeof vinylGroup.animate !== 'function') return false;
          try {
            const box = vinylGroup.getBBox();
            if (!box.width || !box.height) return false;
            const cx = (box.x + box.width / 2).toFixed(2);
            const cy = (box.y + box.height / 2).toFixed(2);
            vinylGroup.style.transformOrigin = `${cx}px ${cy}px`;
            vinylGroup.style.willChange = 'transform';
            steadyStartTs = nowTs;
            steadyStartDeg = simRef.current.platterDeg;
            // 216 deg/s = 1666.667 ms per full 360° revolution — 100% compositor-thread GPU spin!
            steadyAnim = vinylGroup.animate(
              [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
              { duration: (360 / 216) * 1000, iterations: Infinity, easing: 'linear' }
            );
            return true;
          } catch {
            return false;
          }
        };

        let visible = true;
        const io = new IntersectionObserver(
          (entries) => {
            visible = entries[entries.length - 1]?.isIntersecting ?? true;
            if (!visible && steadyAnim) steadyAnim.pause();
            else if (visible && steadyAnim && steadyAnim.playState === 'paused') steadyAnim.play();
          },
          { rootMargin: '120px 0px' }
        );
        io.observe(host);

        let rafId = 0;
        let lastTs = 0;
        let settledIdle = false;

        const renderFrame = (now: number) => {
          rafId = requestAnimationFrame(renderFrame);
          if (!visible || document.hidden) {
            lastTs = now;
            return;
          }
          const dt = lastTs ? Math.min((now - lastTs) / 1000, 1 / 30) : 1 / 60;
          lastTs = now;

          const sim = simRef.current;

          // Advance 7-stage swap choreography if active
          let swapping = sim.swapTime >= 0;
          let justSettled = false;
          if (swapping) {
            stopSteadyGpuSpin(now);
            settledIdle = false;
            sim.swapTime += dt;
            if (sim.swapTime >= SWAP_DURATION) {
              sim.swapTime = -1;
              swapping = false;
              justSettled = true;
              sim.tonearmEngage = 1;
              sim.trackProgress = 0;
            }
          }

          const inEngage = swapping && sim.swapTime >= 2.02;
          const targetRpm = (!swapping && sim.isPlaying) || inEngage ? 45 : 0;
          const targetEngage = swapping ? (inEngage ? 1 : 0) : sim.isPlaying ? 1 : 0;

          // Fast path A: paused & settled -> 0 DOM/SVG work
          if (
            !swapping &&
            !justSettled &&
            targetRpm === 0 &&
            sim.rpm === 0 &&
            Math.abs(sim.tonearmEngage - targetEngage) < 0.002
          ) {
            stopSteadyGpuSpin(now);
            if (settledIdle) return;
            settledIdle = true;
          } else {
            settledIdle = false;
          }

          // Fast path B: steady-state 45 RPM spin -> hand off rotation to GPU compositor Web Animation (0 JS/frame!)
          if (
            !swapping &&
            !justSettled &&
            targetRpm === 45 &&
            sim.rpm === 45 &&
            Math.abs(sim.tonearmEngage - 1) < 0.002
          ) {
            if (steadyAnim || startSteadyGpuSpin(now)) {
              return;
            }
          } else if (steadyAnim) {
            stopSteadyGpuSpin(now);
          }

          const tauRpm = targetRpm > sim.rpm ? 0.32 : 0.24;
          sim.rpm += (targetRpm - sim.rpm) * (1 - Math.exp(-dt / tauRpm));
          if (Math.abs(sim.rpm - targetRpm) < 0.05) sim.rpm = targetRpm;

          sim.platterDeg = (sim.platterDeg + (sim.rpm / 45) * 216 * dt) % 360;

          if (swapping) {
            sim.tonearmEngage = inEngage
              ? Math.min(1, (sim.swapTime - 2.02) / (SWAP_DURATION - 2.02))
              : 0;
          } else {
            sim.tonearmEngage += (targetEngage - sim.tonearmEngage) * (1 - Math.exp(-dt / 0.22));
            if (Math.abs(sim.tonearmEngage - targetEngage) < 0.002) sim.tonearmEngage = targetEngage;
          }

          if (!swapping && sim.isPlaying) {
            sim.trackProgress = (sim.trackProgress + dt * 0.012) % 1;
          }

          if (swapping && sim.swapTime >= 1.04 && sim.swapTime < 1.56) {
            sim.platterDeg = 0;
          }

          const result = evaluateMechanism({
            platterDeg: sim.platterDeg,
            playing: sim.isPlaying,
            tonearmEngage: sim.tonearmEngage,
            activeSlot: sim.activeSlot,
            prevSlot: sim.prevSlot,
            swapTime: sim.swapTime,
            trackProgress: sim.trackProgress,
            swapStartEngage: sim.swapStartEngage,
            swapStartTrackProgress: sim.swapStartTrackProgress,
          });

          // Skip expensive 4-layer 39-part pairwise 3D depth-sorting when not swapping!
          controller.set(result.pose, { skipOrder: !swapping });

          const carryStr = result.carrying ? 'true' : 'false';
          if (stage.dataset.carrying !== carryStr) stage.dataset.carrying = carryStr;
          const loadedStr = result.platterLoaded ? 'true' : 'false';
          if (stage.dataset.platterLoaded !== loadedStr) stage.dataset.platterLoaded = loadedStr;
          const emptyStr = String(result.emptyRackSlot);
          if (stage.dataset.emptySlot !== emptyStr) stage.dataset.emptySlot = emptyStr;
          if (stage.dataset.phase !== result.phase) stage.dataset.phase = result.phase;
          if (typeof result.pose.tonearmSweep === 'number') {
            const sweepStr = result.pose.tonearmSweep.toFixed(2);
            if (lastSweepStr !== sweepStr) {
              lastSweepStr = sweepStr;
              stage.dataset.tonearmSweep = sweepStr;
            }
          }

          if (justSettled) {
            onSwapSettledRef.current?.();
          }
        };

        const initEval = evaluateMechanism({
          platterDeg: simRef.current.platterDeg,
          playing: simRef.current.isPlaying,
          tonearmEngage: simRef.current.tonearmEngage,
          activeSlot: simRef.current.activeSlot,
          prevSlot: simRef.current.prevSlot,
          swapTime: -1,
        });
        controller.set(initEval.pose);
        rafId = requestAnimationFrame(renderFrame);

        cleanupFn = () => {
          cancelAnimationFrame(rafId);
          stopSteadyGpuSpin(performance.now());
          io.disconnect();
          controller.destroy();
          stage.remove();
        };
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, []);

  // Update accent brand theme dynamically without remounting
  useEffect(() => {
    const stage = hostRef.current?.querySelector('.jukebox-mech') as HTMLElement | null;
    if (stage) {
      stage.dataset.brand = isStarsTheme ? 'stars' : 'holo';
    }
  }, [isStarsTheme]);

  const handleChamberClick = () => {
    if (onUnlockAudio) {
      onUnlockAudio();
      return;
    }
    if (onTogglePlay) {
      onTogglePlay();
    }
  };

  const clickable = Boolean(onUnlockAudio || onTogglePlay);

  return (
    /* Full-Bleed Recessed Machined Glass Cutaway Chamber — Click platter directly to play/pause! */
    <div
      onClick={clickable ? handleChamberClick : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={ariaLabel || 'Mechanical 45 RPM vinyl record changer'}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleChamberClick();
              }
            }
          : undefined
      }
      className={`relative w-full ${
        compact ? 'h-[138px] sm:h-[158px] lg:h-full' : 'h-[235px] sm:h-[260px] lg:h-full'
      } rounded-[10px] overflow-hidden select-none touch-pan-y flex flex-col border-2 border-[#394657] ${
        clickable ? 'cursor-pointer group' : ''
      }`}
      style={{
        background: '#1b2636',
        boxShadow:
          'inset 0 6px 20px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(15,23,42,0.9), 0 1px 0 rgba(255,255,255,0.65)',
      }}
    >
      {/* Top recessed showcase fluorescent light strip inside chamber ceiling */}
      <div
        className="pointer-events-none absolute top-0 inset-x-3 h-[3px] rounded-b-full z-20"
        style={{
          background: isStarsTheme
            ? 'linear-gradient(90deg, transparent, #93c5fd 20%, #ffffff 50%, #93c5fd 80%, transparent)'
            : 'linear-gradient(90deg, transparent, #7ee8ff 20%, #ffffff 50%, #7ee8ff 80%, transparent)',
          boxShadow: isStarsTheme
            ? '0 2px 14px rgba(96,165,250,0.85)'
            : '0 2px 14px rgba(56,226,255,0.85)',
        }}
      />

      {/* Overhead Showcase Fluorescent Studio Spotlight Cone + Deep Recessed Chamber Depth Vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-[12]"
        style={{
          background: isStarsTheme
            ? 'radial-gradient(ellipse 74% 56% at 44% 0%, rgba(126,166,255,0.22) 0%, rgba(126,166,255,0.05) 45%, transparent 72%), radial-gradient(ellipse 105% 105% at 50% 48%, transparent 56%, rgba(3,7,15,0.56) 100%)'
            : 'radial-gradient(ellipse 74% 56% at 44% 0%, rgba(126,232,255,0.22) 0%, rgba(126,232,255,0.05) 45%, transparent 72%), radial-gradient(ellipse 105% 105% at 50% 48%, transparent 56%, rgba(3,7,15,0.56) 100%)',
        }}
      />

      {/* Subtle acrylic inspection glass diagonal reflection */}
      <div
        className="pointer-events-none absolute inset-0 z-[14]"
        style={{
          background:
            'linear-gradient(116deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.02) 15%, transparent 34%, transparent 82%, rgba(255,255,255,0.045) 100%)',
        }}
      />

      {/* Pure unobstructed glass showcase chamber — zero top-left badges or backdrop-blur overlays */}

      {/* Full-bleed 100% wall-to-wall Front-Elevation Anatomy 3D Chamber */}
      <div ref={hostRef} className="relative z-[5] flex-1 w-full h-full" />
    </div>
  );
});
