// Dual-Deck (A/B) Pre-Buffering YouTube IFrame Audio Engine
// Engineered to eliminate YouTube IFrame buffering lag during jukebox swaps, replays & reveals:
//  1. Dual hidden decks (Deck A & Deck B) -> Standby deck silently muted-prebuffers the NEXT track
//     and resolves its exact duration/vocal cue in the background while the active deck plays!
//  2. Zero loadVideoById reloads on same-track Replay / Extend (+3s/+5s/+10s) -> instant seekTo().
//  3. Seamless Answer Reveal via continueFullTrack() -> cancels clip timer & continues without cutting audio.
//  4. Pre-buffers during the 1.85s mechanical vinyl swap so audio launches with ~0ms lag on needle drop.
//  5. Requests lowest video bandwidth ('small') so network focuses on instant audio segment delivery.

import type { PlayOffsetMode } from './types';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiReadyPromise: Promise<void> | null = null;

function ensureYouTubeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (apiReadyPromise) return apiReadyPromise;

  apiReadyPromise = new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return apiReadyPromise;
}

export function computeSmartStartSeconds(
  duration: number,
  mode: PlayOffsetMode,
  isCover: boolean
): number {
  if (mode === 'intro') return 0;

  if (!Number.isFinite(duration) || duration <= 20) {
    return mode === 'vocal' ? 62 : 22;
  }

  if (mode === 'vocal') {
    const ratio = isCover ? 0.36 : 0.34;
    const raw = Math.round(duration * ratio);
    const maxSafe = Math.max(10, Math.floor(duration - 22));
    return Math.min(maxSafe, Math.max(18, raw));
  }

  const raw = Math.round(duration * 0.18);
  const maxSafe = Math.max(8, Math.floor(duration - 22));
  return Math.min(maxSafe, Math.max(12, raw));
}

function defaultInitialStart(mode: PlayOffsetMode): number {
  // Median COVER original/cover MV length is ~3:15 (195s) -> 35% is ~66s,
  // avoiding unnecessary mid-playback re-seeks on the vast majority of tracks!
  if (mode === 'vocal') return 66;
  if (mode === 'verse') return 22;
  return 0;
}

export interface YouTubeEngineCallbacks {
  onPlayingChange?: (playing: boolean) => void;
  onBufferingChange?: (buffering: boolean) => void;
  onError?: (code: number, videoId: string) => void;
  onClipEnded?: () => void;
  onStartResolved?: (startSeconds: number) => void;
}

interface DeckSlot {
  idx: 0 | 1;
  player: any;
  videoId: string;
  mode: PlayOffsetMode;
  isCover: boolean;
  startSec: number;
  hasAdjustedForDuration: boolean;
  preloading: boolean;
  primed: boolean;
  primePauseTimer: number | null;
}

function createEmptyDeck(idx: 0 | 1): DeckSlot {
  return {
    idx,
    player: null,
    videoId: '',
    mode: 'vocal',
    isCover: false,
    startSec: 0,
    hasAdjustedForDuration: false,
    preloading: false,
    primed: false,
    primePauseTimer: null,
  };
}

export class YouTubeAudioEngine {
  private decks: [DeckSlot, DeckSlot] = [createEmptyDeck(0), createEmptyDeck(1)];
  private activeIdx: 0 | 1 = 0;
  private readyPromise: Promise<void> | null = null;
  private clipTimer: number | null = null;
  private activeClipDuration: number | null = null;
  private volume = 80;
  private callbacks: YouTubeEngineCallbacks = {};
  private mountId: string;
  private destroyed = false;

  constructor(mountId: string, callbacks: YouTubeEngineCallbacks = {}) {
    this.mountId = mountId;
    this.callbacks = callbacks;
  }

  setCallbacks(callbacks: YouTubeEngineCallbacks) {
    this.callbacks = callbacks;
  }

  private get activeDeck(): DeckSlot {
    return this.decks[this.activeIdx];
  }

  private get standbyDeck(): DeckSlot {
    return this.decks[this.activeIdx === 0 ? 1 : 0];
  }

  getActiveVideoId(): string {
    return this.activeDeck.videoId;
  }

  private clearDeckPrimeTimer(deck: DeckSlot) {
    if (deck.primePauseTimer !== null) {
      window.clearTimeout(deck.primePauseTimer);
      deck.primePauseTimer = null;
    }
  }

  private clearTimer() {
    if (this.clipTimer !== null) {
      window.clearTimeout(this.clipTimer);
      this.clipTimer = null;
    }
  }

  private createDeckPlayer(deck: DeckSlot, domId: string): Promise<void> {
    return new Promise<void>((resolve) => {
      const el = document.getElementById(domId);
      if (!el) {
        resolve();
        return;
      }
      deck.player = new window.YT.Player(domId, {
        width: '200',
        height: '200',
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: () => {
            try {
              deck.player.setVolume(this.volume);
              deck.player.setPlaybackQuality?.('small');
            } catch {
              // ignore
            }
            resolve();
          },
          onStateChange: (ev: any) => {
            if (this.destroyed) return;
            this.handleDeckStateChange(deck, Number(ev?.data));
          },
          onError: (ev: any) => {
            if (this.destroyed) return;
            const code = Number(ev?.data || 0);
            if (deck.idx !== this.activeIdx) {
              // Standby preload failed silently; clear its primed state without disturbing active playback
              this.clearDeckPrimeTimer(deck);
              deck.preloading = false;
              deck.primed = false;
              deck.videoId = '';
              return;
            }
            this.clearTimer();
            this.callbacks.onBufferingChange?.(false);
            this.callbacks.onPlayingChange?.(false);
            this.callbacks.onError?.(code, deck.videoId);
          },
        },
      });
    });
  }

  private handleDeckStateChange(deck: DeckSlot, state: number) {
    // 1 = PLAYING, 2 = PAUSED, 3 = BUFFERING, 0 = ENDED
    const isActive = deck.idx === this.activeIdx;

    // --- STANDBY DECK BACKGROUND PRE-BUFFERING ---
    if (!isActive) {
      if (deck.preloading && state === 1) {
        try {
          deck.player.mute();
          deck.player.setPlaybackQuality?.('small');
        } catch {
          // ignore
        }

        // Resolve actual duration & adjust start timestamp silently while muted!
        if (!deck.hasAdjustedForDuration && deck.mode !== 'intro') {
          deck.hasAdjustedForDuration = true;
          try {
            const dur = Number(deck.player?.getDuration?.() || 0);
            if (dur > 20) {
              const ideal = computeSmartStartSeconds(dur, deck.mode, deck.isCover);
              if (Math.abs(ideal - deck.startSec) > 18 || deck.startSec > dur - 20) {
                deck.startSec = ideal;
                deck.player.seekTo(ideal, true);
                return;
              }
            }
          } catch {
            // ignore
          }
        }

        // Give YouTube ~140ms to fill the decoded audio ring buffer at exact startSec, then park paused!
        this.clearDeckPrimeTimer(deck);
        deck.primePauseTimer = window.setTimeout(() => {
          deck.primePauseTimer = null;
          if (deck.idx === this.activeIdx || !deck.preloading) return;
          try {
            deck.player?.pauseVideo?.();
            deck.player?.seekTo?.(deck.startSec, true);
          } catch {
            // ignore
          }
          deck.preloading = false;
          deck.primed = true;
        }, 140);
      }
      return;
    }

    // --- ACTIVE DECK LIVE PLAYBACK ---
    if (state === 1) {
      try {
        deck.player.setPlaybackQuality?.('small');
      } catch {
        // ignore
      }

      if (!deck.hasAdjustedForDuration && deck.mode !== 'intro') {
        deck.hasAdjustedForDuration = true;
        try {
          const dur = Number(deck.player?.getDuration?.() || 0);
          if (dur > 20) {
            const ideal = computeSmartStartSeconds(dur, deck.mode, deck.isCover);
            // Wide 26s tolerance on cold live start avoids jarring mid-note re-seeks unless track is very short/long
            if (Math.abs(ideal - deck.startSec) > 26 || deck.startSec > dur - 20) {
              deck.startSec = ideal;
              this.callbacks.onStartResolved?.(ideal);
              deck.player.seekTo(ideal, true);
              return;
            }
          }
        } catch {
          // ignore
        }
      }

      this.callbacks.onBufferingChange?.(false);
      this.callbacks.onPlayingChange?.(true);

      if (this.activeClipDuration && this.activeClipDuration > 0 && this.clipTimer === null) {
        this.clipTimer = window.setTimeout(() => {
          this.pause();
          this.callbacks.onClipEnded?.();
        }, this.activeClipDuration * 1000);
      }
    } else if (state === 3) {
      this.callbacks.onBufferingChange?.(true);
    } else if (state === 2 || state === 0) {
      this.callbacks.onBufferingChange?.(false);
      this.callbacks.onPlayingChange?.(false);
      if (state === 0) {
        this.clearTimer();
        this.callbacks.onClipEnded?.();
      }
    }
  }

  private async ensureDecks(): Promise<boolean> {
    if (this.decks[0].player && this.decks[1].player) return true;
    if (this.readyPromise) {
      await this.readyPromise;
      return Boolean(this.decks[0].player);
    }

    this.readyPromise = (async () => {
      await ensureYouTubeAPI();
      const host = document.getElementById(this.mountId);
      if (!host) return;

      const id0 = `${this.mountId}-deck-0`;
      const id1 = `${this.mountId}-deck-1`;
      if (!document.getElementById(id0)) {
        const d0 = document.createElement('div');
        d0.id = id0;
        host.appendChild(d0);
      }
      if (!document.getElementById(id1)) {
        const d1 = document.createElement('div');
        d1.id = id1;
        host.appendChild(d1);
      }

      await Promise.all([
        this.createDeckPlayer(this.decks[0], id0),
        this.createDeckPlayer(this.decks[1], id1),
      ]);
    })();

    await this.readyPromise;
    return Boolean(this.decks[0].player);
  }

  /**
   * Silently pre-buffer a future track muted on the standby deck (during playback or during the 1.85s vinyl swap!)
   * so switching to it launches with near-zero latency.
   */
  async preloadTrack(videoId: string, mode: PlayOffsetMode, isCover: boolean) {
    if (!videoId || this.destroyed) return;
    const ok = await this.ensureDecks();
    if (!ok || this.destroyed) return;

    // Already loaded on active deck -> no need to preload on standby
    if (this.activeDeck.videoId === videoId) return;

    const deck = this.standbyDeck;
    if (!deck.player) return;
    if (deck.videoId === videoId && deck.mode === mode && (deck.primed || deck.preloading)) {
      return;
    }

    this.clearDeckPrimeTimer(deck);
    const initialStart = defaultInitialStart(mode);
    deck.videoId = videoId;
    deck.mode = mode;
    deck.isCover = isCover;
    deck.startSec = initialStart;
    deck.hasAdjustedForDuration = mode === 'intro';
    deck.preloading = true;
    deck.primed = false;

    try {
      deck.player.mute();
      deck.player.loadVideoById({
        videoId,
        startSeconds: initialStart,
        suggestedQuality: 'small',
      });
    } catch {
      deck.preloading = false;
      deck.primed = false;
    }
  }

  /**
   * Seamlessly continue playing the current active track (used on Quiz Answer Reveal!)
   * without calling loadVideoById or re-seeking -> 0ms continuous playback!
   */
  continueFullTrack() {
    this.clearTimer();
    this.activeClipDuration = null;
    const deck = this.activeDeck;
    if (!deck.player || !deck.videoId) return;
    try {
      deck.player.unMute?.();
      deck.player.setVolume?.(this.volume);
      const st = deck.player.getPlayerState?.();
      if (st !== 1) {
        deck.player.playVideo?.();
      }
    } catch {
      // ignore
    }
  }

  async playSmartClip(
    videoId: string,
    mode: PlayOffsetMode,
    isCover: boolean,
    durationSeconds: number | null,
    lockedStartSeconds?: number | null
  ) {
    this.clearTimer();
    this.activeClipDuration = durationSeconds;

    const ok = await this.ensureDecks();
    if (!ok || this.destroyed) return;

    const active = this.activeDeck;
    const standby = this.standbyDeck;

    // FAST PATH A: Same track already loaded on active deck (Replay / Extend +3s/+5s/+10s / Resume!)
    // ZERO loadVideoById reload -> instant seekTo + playVideo!
    if (active.player && active.videoId === videoId) {
      const targetStart =
        typeof lockedStartSeconds === 'number' ? lockedStartSeconds : active.startSec;
      active.startSec = targetStart;
      active.mode = mode;
      active.isCover = isCover;
      active.hasAdjustedForDuration = true;
      this.callbacks.onStartResolved?.(targetStart);
      try {
        if (active.player.getPlayerState?.() !== 1) {
          this.callbacks.onBufferingChange?.(true);
        }
        // Ensure standby stays quiet
        standby.player?.mute?.();
        active.player.unMute?.();
        active.player.setVolume?.(this.volume);
        if (durationSeconds !== null || typeof lockedStartSeconds === 'number') {
          active.player.seekTo(targetStart, true);
        }
        active.player.playVideo();
      } catch {
        this.callbacks.onBufferingChange?.(false);
        this.callbacks.onPlayingChange?.(false);
      }
      return;
    }

    // FAST PATH B: Track is ALREADY primed (or mid-preloading) on Standby Deck -> Instant A/B Deck Swap!
    if (standby.player && standby.videoId === videoId && (standby.primed || standby.preloading)) {
      this.clearDeckPrimeTimer(standby);
      // Silence old active deck first
      try {
        active.player?.pauseVideo?.();
        active.player?.mute?.();
      } catch {
        // ignore
      }

      // Swap active deck pointer to the pre-buffered standby deck!
      this.activeIdx = standby.idx;
      const nowActive = this.activeDeck;
      nowActive.preloading = false;
      nowActive.primed = false;

      if (typeof lockedStartSeconds === 'number') {
        nowActive.startSec = lockedStartSeconds;
        nowActive.hasAdjustedForDuration = true;
      }
      this.callbacks.onStartResolved?.(nowActive.startSec);
      const alreadyPlaying = nowActive.player.getPlayerState?.() === 1;
      // Signal buffering immediately until YT fires PLAYING (state=1) so UI/tonearm never sees a false pause gap!
      if (!alreadyPlaying) {
        this.callbacks.onBufferingChange?.(true);
      }

      try {
        nowActive.player.unMute?.();
        nowActive.player.setVolume?.(this.volume);
        if (typeof lockedStartSeconds === 'number' || alreadyPlaying) {
          nowActive.player.seekTo(nowActive.startSec, true);
        }
        nowActive.player.playVideo();
        if (alreadyPlaying) {
          this.callbacks.onBufferingChange?.(false);
          this.callbacks.onPlayingChange?.(true);
          if (this.activeClipDuration && this.activeClipDuration > 0 && this.clipTimer === null) {
            this.clipTimer = window.setTimeout(() => {
              this.pause();
              this.callbacks.onClipEnded?.();
            }, this.activeClipDuration * 1000);
          }
        }
      } catch {
        this.callbacks.onBufferingChange?.(false);
        this.callbacks.onPlayingChange?.(false);
      }
      return;
    }

    // PATH C: Cold load on active deck
    const initialStart =
      typeof lockedStartSeconds === 'number' ? lockedStartSeconds : defaultInitialStart(mode);
    active.videoId = videoId;
    active.mode = mode;
    active.isCover = isCover;
    active.startSec = initialStart;
    active.hasAdjustedForDuration = typeof lockedStartSeconds === 'number' || mode === 'intro';
    active.preloading = false;
    active.primed = false;

    this.callbacks.onStartResolved?.(initialStart);
    this.callbacks.onBufferingChange?.(true);

    try {
      standby.player?.mute?.();
      active.player.unMute?.();
      active.player.setVolume?.(this.volume);
      active.player.loadVideoById({
        videoId,
        startSeconds: initialStart,
        suggestedQuality: 'small',
      });
    } catch {
      this.callbacks.onBufferingChange?.(false);
      this.callbacks.onPlayingChange?.(false);
    }
  }

  pause() {
    this.clearTimer();
    try {
      this.activeDeck.player?.pauseVideo?.();
    } catch {
      // ignore
    }
    this.callbacks.onPlayingChange?.(false);
    this.callbacks.onBufferingChange?.(false);
  }

  stop() {
    this.clearTimer();
    for (const d of this.decks) {
      this.clearDeckPrimeTimer(d);
      d.preloading = false;
      try {
        d.player?.stopVideo?.();
      } catch {
        // ignore
      }
    }
    this.callbacks.onPlayingChange?.(false);
    this.callbacks.onBufferingChange?.(false);
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(100, Math.round(vol)));
    try {
      this.activeDeck.player?.setVolume?.(this.volume);
    } catch {
      // ignore
    }
  }

  destroy() {
    this.destroyed = true;
    this.clearTimer();
    for (const d of this.decks) {
      this.clearDeckPrimeTimer(d);
      try {
        d.player?.destroy?.();
      } catch {
        // ignore
      }
      d.player = null;
    }
    this.readyPromise = null;
  }
}
