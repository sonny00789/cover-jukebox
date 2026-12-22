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

  if (!Number.isFinite(duration) || duration <= 0) {
    return defaultInitialStart(mode);
  }

  if (duration <= 20) {
    return Math.max(0, Math.floor(duration * 0.25));
  }

  const tailGuard = Math.min(22, Math.max(6, Math.floor(duration * 0.35)));
  const maxSafe = Math.max(0, Math.floor(duration - tailGuard));

  if (mode === 'vocal') {
    const ratio = isCover ? 0.36 : 0.34;
    const raw = Math.round(duration * ratio);
    const minSafe = Math.min(18, maxSafe);
    return Math.min(maxSafe, Math.max(minSafe, raw));
  }

  const raw = Math.round(duration * 0.18);
  const minSafe = Math.min(12, maxSafe);
  return Math.min(maxSafe, Math.max(minSafe, raw));
}

function defaultInitialStart(mode: PlayOffsetMode): number {
  // Median COVER original/cover MV length is ~3:15 (195s) -> 35% is ~66s,
  // avoiding unnecessary mid-playback re-seeks on the vast majority of tracks!
  if (mode === 'vocal') return 66;
  if (mode === 'verse') return 22;
  return 0;
}

function resolveInitialStart(
  mode: PlayOffsetMode,
  isCover: boolean,
  knownDuration?: number | null
): number {
  if (typeof knownDuration === 'number' && Number.isFinite(knownDuration) && knownDuration > 0) {
    return computeSmartStartSeconds(knownDuration, mode, isCover);
  }
  return defaultInitialStart(mode);
}

function isMobilePlaybackDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod|Android|Mobile|Silk/i.test(ua)) return true;
  // iPadOS desktop-class Safari reports Macintosh + multi-touch
  if (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) return true;
  return false;
}

export interface YouTubeEngineCallbacks {
  onPlayingChange?: (playing: boolean) => void;
  onBufferingChange?: (buffering: boolean) => void;
  onError?: (code: number, videoId: string) => void;
  onPreloadError?: (code: number, videoId: string) => void;
  onClipEnded?: () => void;
  onStartResolved?: (startSeconds: number) => void;
  onAutoplayBlocked?: (blocked: boolean) => void;
  onUnlockedChange?: (unlocked: boolean) => void;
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
  primingMuted: boolean;
  wantPlay: boolean;
  cuedRetryCount: number;
  startedPlayingAt: number;
  earlyEndedRetried: boolean;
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
    primingMuted: false,
    wantPlay: false,
    cuedRetryCount: 0,
    startedPlayingAt: 0,
    earlyEndedRetried: false,
    primePauseTimer: null,
  };
}

export class YouTubeAudioEngine {
  private decks: [DeckSlot, DeckSlot] = [createEmptyDeck(0), createEmptyDeck(1)];
  private activeIdx: 0 | 1 = 0;
  private singleDeckMode: boolean = isMobilePlaybackDevice();
  private readyPromise: Promise<void> | null = null;
  private clipTimer: number | null = null;
  private autoplayWatchdog: number | null = null;
  private activeClipDuration: number | null = null;
  private unlocked = false;
  private volume = 60;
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

  private clearWatchdog() {
    if (this.autoplayWatchdog !== null) {
      window.clearTimeout(this.autoplayWatchdog);
      this.autoplayWatchdog = null;
    }
  }

  /** Eagerly create hidden YouTube deck(s) on page load so user taps can unlock synchronously without awaiting! */
  warmup() {
    if (this.destroyed) return;
    this.ensureDecks().catch(() => {});
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  isMobileSingleDeck(): boolean {
    return this.singleDeckMode;
  }

  private isDecksReadySync(): boolean {
    if (this.singleDeckMode) return Boolean(this.decks[0].player);
    return Boolean(this.decks[0].player && this.decks[1].player);
  }

  /**
   * Synchronously called INSIDE a real user tap/click handler (e.g. "進入包廂", "解鎖音效", "Skip Intro", first tap)
   * to grant iOS Safari / Mobile Chrome unmuted media playback permission on Deck 0 without awaiting a microtask!
   */
  unlockFromGesture(seedVideoId?: string, startSeconds?: number, knownDuration?: number | null): boolean {
    if (this.destroyed) return false;
    const deck = this.activeDeck;
    if (!deck.player) {
      this.warmup();
      return false;
    }
    this.callbacks.onAutoplayBlocked?.(false);
    try {
      deck.primingMuted = false;
      deck.player.unMute?.();
      deck.player.setVolume?.(this.volume);
      const st = Number(deck.player.getPlayerState?.() ?? -1);
      if (st === 1 && deck.videoId) {
        if (!this.unlocked) {
          this.unlocked = true;
          this.callbacks.onUnlockedChange?.(true);
        }
        return true;
      }
      if (!deck.videoId && !seedVideoId) {
        return false;
      }
      deck.wantPlay = true;
      deck.cuedRetryCount = 0;
      deck.startedPlayingAt = 0;
      deck.earlyEndedRetried = false;
      if (deck.videoId) {
        deck.player.playVideo?.();
        this.startAutoplayWatchdog(deck, deck.videoId);
      } else if (seedVideoId) {
        const hasKnownDur =
          typeof knownDuration === 'number' && Number.isFinite(knownDuration) && knownDuration > 0;
        const resolvedStart =
          typeof startSeconds === 'number'
            ? startSeconds
            : resolveInitialStart('vocal', false, knownDuration);
        deck.videoId = seedVideoId;
        deck.mode = 'vocal';
        deck.startSec = resolvedStart;
        deck.hasAdjustedForDuration = hasKnownDur;
        deck.player.loadVideoById?.({
          videoId: seedVideoId,
          startSeconds: resolvedStart,
          suggestedQuality: 'small',
        });
        deck.player.playVideo?.();
        this.startAutoplayWatchdog(deck, seedVideoId);
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Mobile Single-Deck Gesture-Safe Muted Pre-Prime during 2.25s vinyl swaps (START / NEXT):
   * Starts playing the target track SILENTLY MUTED synchronously inside the user tap gesture so iOS Safari
   * permanently unlocks Deck 0 + pre-buffers audio during the mechanical swap; at needle touchdown,
   * playSmartClip() simply unmutes & seeks with 0ms lag and ZERO second tap required!
   */
  primeMutedFromGesture(
    videoId: string,
    mode: PlayOffsetMode,
    isCover: boolean,
    knownDuration?: number | null
  ): boolean {
    if (this.destroyed || !videoId) return false;
    const deck = this.activeDeck;
    if (!deck.player) {
      this.warmup();
      return false;
    }
    this.clearTimer();
    this.clearWatchdog();
    this.activeClipDuration = null;
    this.callbacks.onPlayingChange?.(false);
    this.callbacks.onBufferingChange?.(false);

    const hasKnownDur =
      typeof knownDuration === 'number' && Number.isFinite(knownDuration) && knownDuration > 0;
    const initialStart = resolveInitialStart(mode, isCover, knownDuration);

    deck.videoId = videoId;
    deck.mode = mode;
    deck.isCover = isCover;
    deck.startSec = initialStart;
    deck.hasAdjustedForDuration = hasKnownDur || mode === 'intro';
    deck.preloading = false;
    deck.primed = false;
    deck.primingMuted = true;
    deck.wantPlay = true;
    deck.cuedRetryCount = 0;
    deck.startedPlayingAt = 0;
    deck.earlyEndedRetried = false;

    try {
      deck.player.mute?.();
      deck.player.loadVideoById?.({
        videoId,
        startSeconds: initialStart,
        suggestedQuality: 'small',
      });
      deck.player.playVideo?.();
      return true;
    } catch {
      deck.primingMuted = false;
      return false;
    }
  }

  private startAutoplayWatchdog(deck: DeckSlot, expectedVideoId: string) {
    this.clearWatchdog();
    this.autoplayWatchdog = window.setTimeout(() => {
      this.autoplayWatchdog = null;
      if (this.destroyed || deck.idx !== this.activeIdx || !deck.wantPlay || deck.videoId !== expectedVideoId) {
        return;
      }
      const st = Number(deck.player?.getPlayerState?.() ?? -1);
      if (st === 1) {
        this.callbacks.onAutoplayBlocked?.(false);
        return;
      }
      // Retry playVideo() once if iOS left the video cued (5) or unstarted (-1) or paused (2)
      if (st === 5 || st === -1 || st === 2) {
        try {
          deck.player?.unMute?.();
          deck.player?.setVolume?.(this.volume);
          deck.player?.playVideo?.();
        } catch {
          // ignore
        }
      }
      this.autoplayWatchdog = window.setTimeout(() => {
        this.autoplayWatchdog = null;
        if (this.destroyed || deck.idx !== this.activeIdx || !deck.wantPlay || deck.videoId !== expectedVideoId) {
          return;
        }
        const st2 = Number(deck.player?.getPlayerState?.() ?? -1);
        if (st2 !== 1 && st2 !== 3) {
          this.callbacks.onBufferingChange?.(false);
          this.callbacks.onPlayingChange?.(false);
          this.callbacks.onAutoplayBlocked?.(true);
        }
      }, 1100);
    }, 1500);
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
          origin: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
        events: {
          onReady: () => {
            try {
              const iframe = deck.player?.getIframe?.();
              if (iframe && typeof iframe.setAttribute === 'function') {
                iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
                iframe.setAttribute('playsinline', '1');
              }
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
              // Standby preload failed: clear primed state AND notify parent so it can blacklist & swap ahead of needle drop!
              const failedId = deck.videoId;
              this.clearDeckPrimeTimer(deck);
              deck.preloading = false;
              deck.primed = false;
              deck.videoId = '';
              if (failedId) {
                this.callbacks.onPreloadError?.(code, failedId);
              }
              return;
            }
            this.clearTimer();
            this.clearWatchdog();
            deck.wantPlay = false;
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
            if (dur > 0) {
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
      this.clearWatchdog();
      deck.cuedRetryCount = 0;
      if (!this.unlocked) {
        this.unlocked = true;
        this.callbacks.onUnlockedChange?.(true);
      }
      this.callbacks.onAutoplayBlocked?.(false);
      try {
        deck.player.setPlaybackQuality?.('small');
      } catch {
        // ignore
      }

      // Runtime Guard: Immediately flag private/deleted/broken tracks reporting duration=0 or isPlayable=false
      try {
        const vData = deck.player?.getVideoData?.();
        const durCheck = Number(deck.player?.getDuration?.() || 0);
        if (vData && (vData.isPlayable === false || (vData.errorCode && Number(vData.errorCode) !== 0))) {
          const brokenId = deck.videoId;
          this.clearTimer();
          this.clearWatchdog();
          deck.wantPlay = false;
          this.callbacks.onBufferingChange?.(false);
          this.callbacks.onPlayingChange?.(false);
          this.callbacks.onError?.(Number(vData.errorCode || 150), brokenId);
          return;
        }
        if (durCheck === 0 && vData && !vData.title) {
          const brokenId = deck.videoId;
          this.clearTimer();
          this.clearWatchdog();
          deck.wantPlay = false;
          this.callbacks.onBufferingChange?.(false);
          this.callbacks.onPlayingChange?.(false);
          this.callbacks.onError?.(100, brokenId);
          return;
        }
        // Re-assert unMute & volume on active unmuted playback so player never plays silently
        if (!deck.primingMuted && deck.player?.isMuted?.() && this.volume > 0) {
          deck.player.unMute?.();
          deck.player.setVolume?.(this.volume);
        }
      } catch {
        // ignore
      }

      // Silent muted-priming during a 2.25s mobile vinyl swap: keep muted, adjust duration if needed,
      // and hold UI playing/clipTimer until playSmartClip() unmutes at needle touchdown!
      if (deck.primingMuted) {
        try {
          deck.player.mute?.();
        } catch {
          // ignore
        }
        if (!deck.hasAdjustedForDuration && deck.mode !== 'intro') {
          deck.hasAdjustedForDuration = true;
          try {
            const dur = Number(deck.player?.getDuration?.() || 0);
            if (dur > 0) {
              const ideal = computeSmartStartSeconds(dur, deck.mode, deck.isCover);
              if (Math.abs(ideal - deck.startSec) > 18 || deck.startSec > dur - 20) {
                deck.startSec = ideal;
                deck.player.seekTo(ideal, true);
              }
            }
          } catch {
            // ignore
          }
        }
        return;
      }

      if (!deck.startedPlayingAt) {
        deck.startedPlayingAt = performance.now();
      }

      if (!deck.hasAdjustedForDuration && deck.mode !== 'intro') {
        deck.hasAdjustedForDuration = true;
        try {
          const dur = Number(deck.player?.getDuration?.() || 0);
          if (dur > 0) {
            const ideal = computeSmartStartSeconds(dur, deck.mode, deck.isCover);
            // Wide 26s tolerance on cold live start avoids jarring mid-note re-seeks unless track is very short/long
            if (Math.abs(ideal - deck.startSec) > 26 || deck.startSec > dur - 20) {
              deck.startSec = ideal;
              this.callbacks.onStartResolved?.(ideal);
              deck.player.seekTo(ideal, true);
              // Do NOT blindly return without scheduling playback confirmation — some browsers stay in state=1 across seekTo!
              const seekedVid = deck.videoId;
              window.setTimeout(() => {
                if (this.destroyed || deck.idx !== this.activeIdx || deck.videoId !== seekedVid || !deck.wantPlay || deck.primingMuted) {
                  return;
                }
                if (Number(deck.player?.getPlayerState?.() ?? -1) === 1) {
                  this.callbacks.onBufferingChange?.(false);
                  this.callbacks.onPlayingChange?.(true);
                  if (this.activeClipDuration && this.activeClipDuration > 0 && this.clipTimer === null) {
                    this.clipTimer = window.setTimeout(() => {
                      this.pause();
                      this.callbacks.onClipEnded?.();
                    }, this.activeClipDuration * 1000);
                  }
                }
              }, 450);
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
    } else if (state === 5) {
      // iOS Safari / Mobile WebKit often lands in VIDEO CUED (5) after loadVideoById -> explicitly kick playVideo()!
      if (deck.wantPlay && deck.cuedRetryCount < 2) {
        deck.cuedRetryCount += 1;
        try {
          if (deck.primingMuted) {
            deck.player?.mute?.();
          } else {
            deck.player?.unMute?.();
            deck.player?.setVolume?.(this.volume);
          }
          deck.player?.playVideo?.();
        } catch {
          // ignore
        }
      }
    } else if (state === 3) {
      if (!deck.primingMuted) {
        this.callbacks.onBufferingChange?.(true);
      }
    } else if (state === 2 || state === 0) {
      if (deck.primingMuted) {
        return;
      }
      if (state === 0) {
        // Guard against short videos (e.g. <= 66s) whose initial startSec overshot EOF and fired immediate ENDED!
        const playedMs = deck.startedPlayingAt > 0 ? performance.now() - deck.startedPlayingAt : 0;
        if (deck.wantPlay && !deck.earlyEndedRetried && deck.startSec > 0 && playedMs < 2500) {
          deck.earlyEndedRetried = true;
          deck.startedPlayingAt = 0;
          try {
            const dur = Number(deck.player?.getDuration?.() || 0);
            const smart = dur > 5 ? computeSmartStartSeconds(dur, deck.mode, deck.isCover) : 0;
            const fallbackStart = smart < deck.startSec - 3 ? smart : 0;
            deck.startSec = fallbackStart;
            deck.hasAdjustedForDuration = true;
            this.callbacks.onStartResolved?.(fallbackStart);
            this.callbacks.onBufferingChange?.(true);
            deck.player?.unMute?.();
            deck.player?.setVolume?.(this.volume);
            deck.player?.seekTo?.(fallbackStart, true);
            deck.player?.playVideo?.();
            this.startAutoplayWatchdog(deck, deck.videoId);
            return;
          } catch {
            // Fall through to normal ended handling
          }
        }
        deck.wantPlay = false;
        this.clearTimer();
        this.clearWatchdog();
        this.callbacks.onBufferingChange?.(false);
        this.callbacks.onPlayingChange?.(false);
        this.callbacks.onClipEnded?.();
        return;
      }
      this.callbacks.onBufferingChange?.(false);
      this.callbacks.onPlayingChange?.(false);
    }
  }

  private async ensureDecks(): Promise<boolean> {
    if (this.singleDeckMode) {
      if (this.decks[0].player) return true;
    } else if (this.decks[0].player && this.decks[1].player) {
      return true;
    }
    if (this.readyPromise) {
      await this.readyPromise;
      return Boolean(this.decks[0].player);
    }

    this.readyPromise = (async () => {
      await ensureYouTubeAPI();
      const host = document.getElementById(this.mountId);
      if (!host) return;

      const id0 = `${this.mountId}-deck-0`;
      if (!document.getElementById(id0)) {
        const d0 = document.createElement('div');
        d0.id = id0;
        host.appendChild(d0);
      }

      if (this.singleDeckMode) {
        // Mobile Safari/Chrome grants unmuted autoplay unlock PER-IFRAME: lock permanently onto Deck 0!
        await this.createDeckPlayer(this.decks[0], id0);
        return;
      }

      const id1 = `${this.mountId}-deck-1`;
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
   * Silently pre-buffer a future track muted on the standby deck (desktop only!)
   * Mobile browsers stay strictly on unlocked Deck 0 so iOS Safari never drops media permission across iframe swaps.
   */
  async preloadTrack(
    videoId: string,
    mode: PlayOffsetMode,
    isCover: boolean,
    knownDuration?: number | null
  ) {
    if (!videoId || this.destroyed || this.singleDeckMode) return;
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
    const hasKnownDur =
      typeof knownDuration === 'number' && Number.isFinite(knownDuration) && knownDuration > 0;
    const initialStart = resolveInitialStart(mode, isCover, knownDuration);
    deck.videoId = videoId;
    deck.mode = mode;
    deck.isCover = isCover;
    deck.startSec = initialStart;
    deck.hasAdjustedForDuration = hasKnownDur || mode === 'intro';
    deck.preloading = true;
    deck.primed = false;
    deck.startedPlayingAt = 0;
    deck.earlyEndedRetried = false;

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

  playSmartClip(
    videoId: string,
    mode: PlayOffsetMode,
    isCover: boolean,
    durationSeconds: number | null,
    lockedStartSeconds?: number | null,
    knownDuration?: number | null
  ): Promise<void> {
    this.clearTimer();
    this.clearWatchdog();
    this.callbacks.onAutoplayBlocked?.(false);
    this.activeClipDuration = durationSeconds;

    // CRITICAL FOR iOS SAFARI: When Deck 0 is already ready, execute 100% SYNCHRONOUSLY inside
    // the user tap/click stack (zero `await` microtask break) so transient user activation is never lost!
    if (this.isDecksReadySync()) {
      this.executePlaySmartClip(videoId, mode, isCover, durationSeconds, lockedStartSeconds, knownDuration);
      return Promise.resolve();
    }

    return this.ensureDecks().then((ok) => {
      if (!ok || this.destroyed) return;
      this.executePlaySmartClip(videoId, mode, isCover, durationSeconds, lockedStartSeconds, knownDuration);
    });
  }

  private executePlaySmartClip(
    videoId: string,
    mode: PlayOffsetMode,
    isCover: boolean,
    durationSeconds: number | null,
    lockedStartSeconds?: number | null,
    knownDuration?: number | null
  ) {
    const active = this.activeDeck;
    const standby = this.standbyDeck;
    const hasKnownDur =
      typeof knownDuration === 'number' && Number.isFinite(knownDuration) && knownDuration > 0;

    // FAST PATH A: Same track already loaded on active deck (Replay / Extend / Resume / Mobile Muted-Prime Unmute!)
    // ZERO loadVideoById reload -> instant seekTo + playVideo!
    if (active.player && active.videoId === videoId) {
      const wasPrimingMuted = active.primingMuted;
      active.primingMuted = false;
      const needAdjust = hasKnownDur && (!active.hasAdjustedForDuration || active.mode !== mode);
      const targetStart =
        typeof lockedStartSeconds === 'number'
          ? lockedStartSeconds
          : needAdjust
            ? computeSmartStartSeconds(knownDuration, mode, isCover)
            : active.startSec;
      active.startSec = targetStart;
      active.mode = mode;
      active.isCover = isCover;
      active.hasAdjustedForDuration = true;
      active.wantPlay = true;
      active.cuedRetryCount = 0;
      active.startedPlayingAt = 0;
      active.earlyEndedRetried = false;
      this.callbacks.onStartResolved?.(targetStart);
      const alreadyPlaying = active.player.getPlayerState?.() === 1;
      try {
        if (!alreadyPlaying) {
          this.callbacks.onBufferingChange?.(true);
        }
        // Ensure standby stays quiet
        standby.player?.mute?.();
        active.player.unMute?.();
        active.player.setVolume?.(this.volume);
        if (durationSeconds !== null || typeof lockedStartSeconds === 'number' || needAdjust || wasPrimingMuted) {
          active.player.seekTo(targetStart, true);
        }
        active.player.playVideo();
        if (alreadyPlaying) {
          active.startedPlayingAt = performance.now();
          if (!this.unlocked) {
            this.unlocked = true;
            this.callbacks.onUnlockedChange?.(true);
          }
          this.callbacks.onBufferingChange?.(false);
          this.callbacks.onPlayingChange?.(true);
          if (this.activeClipDuration && this.activeClipDuration > 0 && this.clipTimer === null) {
            this.clipTimer = window.setTimeout(() => {
              this.pause();
              this.callbacks.onClipEnded?.();
            }, this.activeClipDuration * 1000);
          }
        } else {
          this.startAutoplayWatchdog(active, videoId);
        }
      } catch {
        this.callbacks.onBufferingChange?.(false);
        this.callbacks.onPlayingChange?.(false);
      }
      return;
    }

    // FAST PATH B (Desktop Dual-Deck Only): Track is ALREADY primed on Standby Deck -> Instant A/B Deck Swap!
    if (!this.singleDeckMode && standby.player && standby.videoId === videoId && (standby.primed || standby.preloading)) {
      this.clearDeckPrimeTimer(standby);
      // Silence old active deck first
      try {
        active.primingMuted = false;
        active.wantPlay = false;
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
      nowActive.primingMuted = false;
      nowActive.wantPlay = true;
      nowActive.cuedRetryCount = 0;
      nowActive.startedPlayingAt = 0;
      nowActive.earlyEndedRetried = false;

      if (typeof lockedStartSeconds === 'number') {
        nowActive.startSec = lockedStartSeconds;
        nowActive.hasAdjustedForDuration = true;
      } else if (hasKnownDur && !nowActive.hasAdjustedForDuration) {
        nowActive.startSec = computeSmartStartSeconds(knownDuration, mode, isCover);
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
          nowActive.startedPlayingAt = performance.now();
          this.callbacks.onBufferingChange?.(false);
          this.callbacks.onPlayingChange?.(true);
          if (this.activeClipDuration && this.activeClipDuration > 0 && this.clipTimer === null) {
            this.clipTimer = window.setTimeout(() => {
              this.pause();
              this.callbacks.onClipEnded?.();
            }, this.activeClipDuration * 1000);
          }
        } else {
          this.startAutoplayWatchdog(nowActive, videoId);
        }
      } catch {
        this.callbacks.onBufferingChange?.(false);
        this.callbacks.onPlayingChange?.(false);
      }
      return;
    }

    // PATH C: Load directly on active Deck (always Deck 0 on Mobile -> preserves iOS Safari per-iframe unlock!)
    const initialStart =
      typeof lockedStartSeconds === 'number'
        ? lockedStartSeconds
        : resolveInitialStart(mode, isCover, knownDuration);
    active.videoId = videoId;
    active.mode = mode;
    active.isCover = isCover;
    active.startSec = initialStart;
    active.hasAdjustedForDuration = typeof lockedStartSeconds === 'number' || hasKnownDur || mode === 'intro';
    active.preloading = false;
    active.primed = false;
    active.primingMuted = false;
    active.wantPlay = true;
    active.cuedRetryCount = 0;
    active.startedPlayingAt = 0;
    active.earlyEndedRetried = false;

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
      // Kick playVideo() right after loadVideoById for mobile WebKit where loadVideoById can land in CUED (5)
      active.player.playVideo?.();
      this.startAutoplayWatchdog(active, videoId);
    } catch {
      this.callbacks.onBufferingChange?.(false);
      this.callbacks.onPlayingChange?.(false);
    }
  }

  pause() {
    this.clearTimer();
    this.clearWatchdog();
    this.activeDeck.primingMuted = false;
    this.activeDeck.wantPlay = false;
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
    this.clearWatchdog();
    for (const d of this.decks) {
      this.clearDeckPrimeTimer(d);
      d.preloading = false;
      d.primingMuted = false;
      d.wantPlay = false;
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
    this.clearWatchdog();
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
