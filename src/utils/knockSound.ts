/*
 * Studio-Recorded Foley Audio & Haptics Engine for the B-to-A Hardware Detach Easter Egg.
 *
 * Uses genuine royalty-free Mixkit studio Foley recordings bundled under /sfx/:
 *  - clamp-tap.mp3     : crisp machined metallic clamp tap (Mixkit #2857)
 *  - latch-snap.mp3    : heavy industrial metallic latch release (Mixkit #2858)
 *  - chassis-knock.mp3 : hollow brushed-aluminum housing resonance (Mixkit #2177)
 *  - neon-spark.mp3    : short high-voltage electrical arc crackle (Mixkit #2595)
 *  - plate-drop.mp3    : genuine thin metal faceplate floor clatter (Mixkit #3158)
 *
 * Performance & Zero Audio-Stutter Engineering:
 *  - Fetches raw MP3 bytes during idle, then decodes buffers SEQUENTIALLY once an
 *    AudioContext is warmed by any user click (zero decodeAudioData burst during knocks!).
 *  - Routes all Foley voices through a DynamicsCompressorNode master bus so metallic
 *    transients layer cleanly beside live YouTube IFrame music without clipping or ducking.
 */

type SfxKey = 'clampTap' | 'latchSnap' | 'chassisKnock' | 'neonSpark' | 'plateDrop';

const SFX_KEYS: SfxKey[] = ['clampTap', 'latchSnap', 'chassisKnock', 'neonSpark', 'plateDrop'];

const SFX_URLS: Record<SfxKey, string> = {
  clampTap: '/sfx/clamp-tap.mp3',
  latchSnap: '/sfx/latch-snap.mp3',
  chassisKnock: '/sfx/chassis-knock.mp3',
  neonSpark: '/sfx/neon-spark.mp3',
  plateDrop: '/sfx/plate-drop.mp3',
};

let sharedCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
const decodedBuffers: Partial<Record<SfxKey, AudioBuffer>> = {};
const rawArrayBuffers: Partial<Record<SfxKey, ArrayBuffer>> = {};
let fetchStarted = false;
let decodeQueueRunning = false;

function getAudioGraph(): { ctx: AudioContext; out: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new Ctor();
      // Soft dynamics limiter prevents OS mixer clipping/ducking alongside YouTube music
      const comp = sharedCtx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;
      const bus = sharedCtx.createGain();
      bus.gain.value = 0.78;
      bus.connect(comp);
      comp.connect(sharedCtx.destination);
      masterBus = bus;
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return { ctx: sharedCtx, out: masterBus || sharedCtx.destination };
  } catch {
    return null;
  }
}

async function decodeSequentially(): Promise<void> {
  if (decodeQueueRunning || !sharedCtx || sharedCtx.state === 'closed') return;
  decodeQueueRunning = true;
  try {
    for (const key of SFX_KEYS) {
      if (decodedBuffers[key]) continue;
      let raw = rawArrayBuffers[key];
      if (!raw) {
        try {
          const res = await fetch(SFX_URLS[key]);
          if (!res.ok) continue;
          raw = await res.arrayBuffer();
          rawArrayBuffers[key] = raw;
        } catch {
          continue;
        }
      }
      const ctx = sharedCtx;
      if (!ctx || ctx.state === 'closed') break;
      try {
        decodedBuffers[key] = await ctx.decodeAudioData(raw.slice(0));
      } catch {
        // ignore bad decode
      }
      // Yield a frame between decodes so audio thread & UI stay 100% stutter-free
      await new Promise((r) => window.setTimeout(r, 35));
    }
  } finally {
    decodeQueueRunning = false;
  }
}

/** Lazily fetches the 5 tiny Foley MP3s into memory during idle */
export function preloadKnockFoley(): void {
  if (fetchStarted || typeof window === 'undefined' || typeof fetch === 'undefined') return;
  fetchStarted = true;
  SFX_KEYS.forEach((key) => {
    fetch(SFX_URLS[key])
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((ab) => {
        if (!ab) return;
        rawArrayBuffers[key] = ab;
        if (sharedCtx && sharedCtx.state === 'running') {
          void decodeSequentially();
        }
      })
      .catch(() => {});
  });
}

/** Call once after any benign user gesture so AudioBuffers are pre-decoded long before Knock 1 */
export function warmKnockFoley(): void {
  preloadKnockFoley();
  const graph = getAudioGraph();
  if (!graph) return;
  void decodeSequentially();
}

interface PlaySampleOpts {
  delay?: number;
  gain?: number;
  rate?: number;
  offset?: number;
  duration?: number;
  lowpassHz?: number;
  highpassHz?: number;
}

function scheduleBuffer(
  ctx: AudioContext,
  out: AudioNode,
  buf: AudioBuffer,
  baseTime: number,
  masterVol: number,
  opts: PlaySampleOpts
): void {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = opts.rate ?? 1;

  let head: AudioNode = src;
  if (opts.highpassHz) {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = opts.highpassHz;
    head.connect(hp);
    head = hp;
  }
  if (opts.lowpassHz) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = opts.lowpassHz;
    head.connect(lp);
    head = lp;
  }

  const g = ctx.createGain();
  const startAt = baseTime + (opts.delay ?? 0);
  const peak = Math.max(0.001, (opts.gain ?? 0.7) * masterVol);
  g.gain.setValueAtTime(peak, startAt);
  if (opts.duration && opts.duration > 0.04) {
    g.gain.setValueAtTime(peak, startAt + opts.duration - 0.035);
    g.gain.exponentialRampToValueAtTime(0.0008, startAt + opts.duration);
  }

  head.connect(g);
  g.connect(out);
  if (opts.duration !== undefined) {
    src.start(startAt, opts.offset ?? 0, opts.duration);
  } else {
    src.start(startAt, opts.offset ?? 0);
  }
}

/** Realistic inharmonic modal metal fallback (used ONLY if a real MP3 hasn't decoded yet) */
function playModalMetalFallback(
  ctx: AudioContext,
  out: AudioNode,
  now: number,
  masterVol: number,
  intensity = 0.6
): void {
  const modes = [890, 1430, 2150, 3100];
  modes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * (0.98 + Math.random() * 0.04), now);
    const amp = (0.12 / (idx + 1)) * intensity * masterVol;
    const decay = 0.06 + 0.07 / (idx + 1);
    g.gain.setValueAtTime(Math.max(0.0005, amp), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + decay + 0.01);
  });
}

/** Progressive hardware haptic feedback for Android (iOS Safari fires native Taptic via physical switch tap!) */
export function triggerKnockHaptic(knockIndex: number): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (knockIndex <= 1) {
      navigator.vibrate(22);
    } else if (knockIndex === 2) {
      navigator.vibrate([28, 32, 42]);
    } else if (knockIndex === 3) {
      navigator.vibrate([40, 24, 55, 22, 36]);
    } else {
      navigator.vibrate([58, 180, 18, 220, 16, 260, 48, 140, 115]);
    }
  } catch {
    // ignore unsupported browsers
  }
}

/** Knocks 1..3: Progressive real-world machined aluminum clamp tap + chassis knock + escalating neon spark */
export function playKnockSound(knockIndex: number, masterVolume = 0.75): void {
  if (masterVolume <= 0.01) return;
  const graph = getAudioGraph();
  if (!graph) return;
  const { ctx, out } = graph;

  const vol = Math.min(1, Math.max(0.15, masterVolume));
  const stage = Math.max(1, Math.min(3, knockIndex));
  const now = ctx.currentTime;

  const tapBuf = decodedBuffers.clampTap;
  const latchBuf = decodedBuffers.latchSnap;
  const knockBuf = decodedBuffers.chassisKnock;
  const sparkBuf = decodedBuffers.neonSpark;

  if (!tapBuf && !knockBuf) {
    preloadKnockFoley();
    playModalMetalFallback(ctx, out, now, vol, 0.55 + stage * 0.15);
    void decodeSequentially();
    return;
  }

  if (stage === 1) {
    if (tapBuf) scheduleBuffer(ctx, out, tapBuf, now, vol, { gain: 0.7, rate: 1.06, duration: 0.34 });
    if (knockBuf) {
      scheduleBuffer(ctx, out, knockBuf, now, vol, {
        delay: 0.01,
        gain: 0.24,
        rate: 1.04,
        lowpassHz: 3200,
        duration: 0.28,
      });
    }
  } else if (stage === 2) {
    if (tapBuf) scheduleBuffer(ctx, out, tapBuf, now, vol, { gain: 0.76, rate: 0.94, duration: 0.38 });
    if (knockBuf) {
      scheduleBuffer(ctx, out, knockBuf, now, vol, {
        delay: 0.012,
        gain: 0.32,
        rate: 0.94,
        lowpassHz: 3800,
        duration: 0.34,
      });
    }
    if (sparkBuf) {
      scheduleBuffer(ctx, out, sparkBuf, now, vol, {
        delay: 0.02,
        gain: 0.18,
        rate: 1.12,
        highpassHz: 1100,
        duration: 0.18,
      });
    }
  } else {
    if (latchBuf) scheduleBuffer(ctx, out, latchBuf, now, vol, { gain: 0.82, rate: 0.98, duration: 0.44 });
    if (knockBuf) {
      scheduleBuffer(ctx, out, knockBuf, now, vol, {
        delay: 0.015,
        gain: 0.4,
        rate: 0.86,
        duration: 0.42,
      });
    }
    if (sparkBuf) {
      scheduleBuffer(ctx, out, sparkBuf, now, vol, {
        delay: 0.01,
        gain: 0.3,
        rate: 1.0,
        highpassHz: 850,
        duration: 0.3,
      });
    }
  }
}

/** Click 4 Detach Choreography (Synced to 1.48s perforated fascia hinge-swing-drop, zero decode hitch!) */
export function playDetachSound(masterVolume = 0.8): void {
  if (masterVolume <= 0.01) return;
  const graph = getAudioGraph();
  if (!graph) return;
  const { ctx, out } = graph;

  const vol = Math.min(1, Math.max(0.18, masterVolume));
  const t0 = ctx.currentTime;

  const tapBuf = decodedBuffers.clampTap;
  const latchBuf = decodedBuffers.latchSnap;
  const sparkBuf = decodedBuffers.neonSpark;
  const dropBuf = decodedBuffers.plateDrop;

  // 1. t=0.00s: Top-left bolt unlatch snap + high-voltage spark
  if (latchBuf) {
    scheduleBuffer(ctx, out, latchBuf, t0, vol, { delay: 0, gain: 0.88, rate: 0.9 });
  } else {
    playModalMetalFallback(ctx, out, t0, vol, 0.85);
    void decodeSequentially();
  }
  if (sparkBuf) {
    scheduleBuffer(ctx, out, sparkBuf, t0, vol, {
      delay: 0.015,
      gain: 0.34,
      rate: 1.02,
      highpassHz: 900,
      duration: 0.34,
    });
  }

  // 2. t=0.28s & 0.56s: Subtle metallic pivot clinks while hanging from top-right clamp
  if (tapBuf) {
    scheduleBuffer(ctx, out, tapBuf, t0, vol, {
      delay: 0.28,
      gain: 0.22,
      rate: 0.78,
      lowpassHz: 2600,
      duration: 0.22,
    });
    scheduleBuffer(ctx, out, tapBuf, t0, vol, {
      delay: 0.56,
      gain: 0.14,
      rate: 0.72,
      lowpassHz: 2200,
      duration: 0.18,
    });
  }

  // 3. t=0.84s: Top-right clamp snaps free + spark burst
  if (latchBuf) {
    scheduleBuffer(ctx, out, latchBuf, t0, vol, { delay: 0.84, gain: 0.82, rate: 1.08 });
  }
  if (sparkBuf) {
    scheduleBuffer(ctx, out, sparkBuf, t0, vol, {
      delay: 0.85,
      gain: 0.28,
      rate: 1.15,
      highpassHz: 1000,
      duration: 0.24,
    });
  }

  // 4. t=1.00s: Studio-recorded thin aluminum faceplate floor clatter & settle
  if (dropBuf) {
    scheduleBuffer(ctx, out, dropBuf, t0, vol, { delay: 1.0, gain: 0.9, rate: 0.96 });
  }
}
