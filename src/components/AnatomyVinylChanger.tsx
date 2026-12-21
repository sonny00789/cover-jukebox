/*
 * Concept 1 Full-Bleed Edge-to-Edge Mechanical 45 RPM Record Changer & Turntable Chamber (附圖3!)
 * Built strictly with wheresryan22/anatomy (commit 1482e84, MIT):
 *  - 39 live 3D articulated metallic parts + 15 individually removable vertical rack vinyls
 *  - True 7-stage mechanical record swap (tonearm park -> clamp -> 90° vertical flip -> return to rack
 *    -> rail glide -> extract new disc opening real slot gap -> 90° horizontal load -> 45 RPM spin-up)
 *  - Fills 100% edge-to-edge of the recessed glass bay (preserveAspectRatio="xMidYMid slice")
 *  - ZERO bottom-left / bottom-right overlay text boxes — 100% pure unobstructed mechanical chamber!
 */

import React, { useEffect, useRef } from 'react';
import jukeboxAsset from '../assets/jukebox-mech/jukebox.json';
import { TURN } from '../assets/jukebox-mech/runtime.js';
import {
  SLOT_COUNT,
  SWAP_DURATION,
  evaluateMechanism,
} from '../assets/jukebox-mech/motion.js';
import '../assets/jukebox-mech/turn.css';

interface AnatomyVinylChangerProps {
  trackKey: string;
  isPlaying: boolean;
  isStarsTheme?: boolean;
  onUnlockAudio?: () => void;
  onSwapSettled?: () => void;
}

function hashToSlot(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % SLOT_COUNT;
}

export const AnatomyVinylChanger: React.FC<AnatomyVinylChangerProps> = ({
  trackKey,
  isPlaying,
  isStarsTheme = false,
  onUnlockAudio,
  onSwapSettled,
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

  // Mount Anatomy 3D engine once & run single time-based rAF loop
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const stage = document.createElement('div');
    stage.className = 'iso jukebox-mech iso-stage iso-turn';
    stage.dataset.theme = 'dark';
    stage.dataset.brand = isStarsTheme ? 'stars' : 'holo';
    stage.dataset.carrying = 'false';
    stage.dataset.platterLoaded = 'true';
    stage.dataset.emptySlot = String(simRef.current.activeSlot);
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', 'Mechanical 45 RPM vinyl record changer and turntable');

    const { layers, turn } = jukeboxAsset as {
      layers: { back: string; rack: string; mech: string; front: string };
      turn: Record<string, unknown>;
    };
    stage.innerHTML = `${layers.back}${layers.rack}${layers.mech}${layers.front}`;
    host.replaceChildren(stage);

    const controller = TURN.mount(stage, turn);

    // Guarantee every layered SVG fills 100% of the recessed bay edge-to-edge with zero dark margins!
    stage.querySelectorAll('svg.iso-svg').forEach((svgEl) => {
      svgEl.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    });

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1]?.isIntersecting ?? true;
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(host);

    let rafId = 0;
    let lastTs = 0;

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
        sim.swapTime += dt;
        if (sim.swapTime >= SWAP_DURATION) {
          sim.swapTime = -1;
          swapping = false;
          justSettled = true;
          // Tonearm has JUST landed cleanly on the groove at the end of Stage 7 (ENGAGE, 0 deg) —
          // keep tonearmEngage = 1 & trackProgress = 0 for exact 0.000° C0+C1 continuity!
          sim.tonearmEngage = 1;
          sim.trackProgress = 0;
        }
      }

      // Smooth turntable 45 RPM motor inertia (spin up seamlessly during Stage 7 ENGAGE >= 2.02s!)
      const inEngage = swapping && sim.swapTime >= 2.02;
      const targetRpm = (!swapping && sim.isPlaying) || inEngage ? 45 : 0;
      const tauRpm = targetRpm > sim.rpm ? 0.32 : 0.24;
      sim.rpm += (targetRpm - sim.rpm) * (1 - Math.exp(-dt / tauRpm));
      if (Math.abs(sim.rpm - targetRpm) < 0.05) sim.rpm = targetRpm;

      // Advance platter angle smoothly (45 RPM -> 216 deg/s for crisp readable vinyl label spin)
      sim.platterDeg = (sim.platterDeg + (sim.rpm / 45) * 216 * dt) % 360;

      // Keep tonearmEngage continuously synced across swap stages -> ZERO bounce when swapTime ends!
      if (swapping) {
        sim.tonearmEngage = inEngage
          ? Math.min(1, (sim.swapTime - 2.02) / (SWAP_DURATION - 2.02))
          : 0;
      } else {
        const targetEngage = sim.isPlaying ? 1 : 0;
        sim.tonearmEngage += (targetEngage - sim.tonearmEngage) * (1 - Math.exp(-dt / 0.22));
        if (Math.abs(sim.tonearmEngage - targetEngage) < 0.002) sim.tonearmEngage = targetEngage;
      }

      if (!swapping && sim.isPlaying) {
        sim.trackProgress = (sim.trackProgress + dt * 0.012) % 1;
      }

      // While platter is empty during SEEK, zero its angle so carryDisc (0 deg) lands seamlessly onto platter.vinyl!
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

      // Apply exact 3D pose FIRST before toggling visibility flags -> ZERO 1-frame ghost-position flash!
      controller.set(result.pose);

      const carryStr = result.carrying ? 'true' : 'false';
      if (stage.dataset.carrying !== carryStr) stage.dataset.carrying = carryStr;
      const loadedStr = result.platterLoaded ? 'true' : 'false';
      if (stage.dataset.platterLoaded !== loadedStr) stage.dataset.platterLoaded = loadedStr;
      const emptyStr = String(result.emptyRackSlot);
      if (stage.dataset.emptySlot !== emptyStr) stage.dataset.emptySlot = emptyStr;
      if (stage.dataset.phase !== result.phase) stage.dataset.phase = result.phase;
      if (typeof result.pose.tonearmSweep === 'number') {
        stage.dataset.tonearmSweep = result.pose.tonearmSweep.toFixed(2);
      }

      // Notify parent the EXACT millisecond the vinyl is seated & tonearm stylus touches the groove!
      // Ensures audio, upper LED spectrum, and dual neon arch VU columns ignite ONLY AFTER needle touchdown!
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

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      controller.destroy();
      stage.remove();
    };
  }, []);

  // Update accent brand theme dynamically without remounting
  useEffect(() => {
    const stage = hostRef.current?.querySelector('.jukebox-mech') as HTMLElement | null;
    if (stage) {
      stage.dataset.brand = isStarsTheme ? 'stars' : 'holo';
    }
  }, [isStarsTheme]);

  return (
    /* Full-Bleed Recessed Machined Glass Cutaway Chamber — 100% edge-to-edge, ZERO overlay text boxes! */
    <div
      onClick={onUnlockAudio}
      className="relative w-full h-full min-h-[235px] sm:min-h-[260px] lg:min-h-0 rounded-[10px] overflow-hidden select-none touch-pan-y flex flex-col border-2 border-[#394657]"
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

      {/* Full-bleed 100% wall-to-wall Front-Elevation Anatomy 3D Chamber */}
      <div ref={hostRef} className="relative z-[5] flex-1 w-full h-full" />
    </div>
  );
};
