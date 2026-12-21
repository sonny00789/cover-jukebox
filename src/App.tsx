/*
 * DESIGN_RULES.md 強制守則：
 * 1. 必先載入並依循技能庫（taste-skill / no-ai-design-slop / dream-loop / logo-design / skeuomorphic-ui）。
 * 2. 使用 Google 工具（Google Stitch 規格 / Google Nano Banana 實體機台外殼與黑膠素材 / Google AI Studio）製作。
 * 3. 嚴格對照已核准定案圖 (.dream-loop/target.jpg) 還原，不得擅自偏離視覺設計元素。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Play,
  Pause,
  FastForward,
  SkipForward,
  Disc3,
  Volume2,
  VolumeX,
  Trophy,
  X,
  Users,
  QrCode,
  Copy,
  Check,
  Crown,
  Award,
  Download,
  Share2,
  Mail,
  Search,
  RotateCcw,
  ArrowUpRight,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import type {
  AnswerRecord,
  BranchKey,
  CoverCatalog,
  CoverSong,
  CoverTalent,
  GameSettings,
  PlayOffsetMode,
  QuizQuestion,
  SongTypeFilter,
} from './types';
import { YouTubeAudioEngine } from './youtubeAudio';
import {
  createPartyTransport,
  isSupabaseConfigured,
  type PartyConnectionStatus,
  type PartyMessage,
  type PartyPresenceInfo,
  type PartyTransport,
} from './partyTransport';
import { TRANSLATIONS, UI_LANGS, type UiLang } from './i18n';
import {
  AnatomyVolumeFader,
  HorizontalSlotSlider,
  IntegratedCollabButton,
  PrecisionRotaryKnob,
  VerticalTogglePair,
} from './components/JukeboxHardware';
import { AnatomyVinylChanger } from './components/AnatomyVinylChanger';
import { AudioReactiveArch } from './components/AudioReactiveArch';
import { BeatSpectrumMonitor } from './components/BeatSpectrumMonitor';
import { FlipCountdownClock } from './components/FlipCountdownClock';
import { SpotlightTour } from './components/SpotlightTour';
import {
  MechanicalCoverDrum,
  MechanicalPaperTicket,
  MechanicalQuizOptionDrum,
  getCleanJpTitle,
} from './components/SplitFlapDrum';
import {
  createBroadLeaderboardFilters,
  fetchLeaderboard,
  filtersFromGameSettings,
  submitLeaderboardEntry,
  type LeaderboardEntry,
  type LeaderboardFilterQuery,
} from './leaderboardClient';
import { renderResultCardDataUrl, type PartyStandingEntry } from './utils/resultCardCanvas';

const STORAGE_KEY = 'whos_cover_prefs_v5';
const LANG_KEY = 'whos_cover_lang_v2';
const TOUR_DONE_KEY = 'whos_cover_tour_done_v2';
const PLAYER_NAME_KEY = 'whos_cover_player_name_v1';

function cleanPlayerName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 16);
}

function normalizePlayerName(raw: string): string {
  return cleanPlayerName(raw).toLowerCase();
}

function suggestUniqueName(
  baseRaw: string,
  taken: PartyPresenceInfo[],
  selfId: string
): string {
  const baseClean = cleanPlayerName(baseRaw) || 'Guest';
  const stem = baseClean.replace(/[_\s#]\d+$/, '').trim() || baseClean;
  const takenSet = new Set(
    taken.filter((p) => p.id !== selfId).map((p) => normalizePlayerName(p.name))
  );
  for (let n = 2; n <= 99; n++) {
    const suffix = `_${n}`;
    const candidate = `${stem.slice(0, Math.max(1, 16 - suffix.length))}${suffix}`;
    if (!takenSet.has(normalizePlayerName(candidate))) return candidate;
  }
  return `${stem.slice(0, 11)}_${Math.floor(100 + Math.random() * 900)}`;
}

function loadSavedPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return cleanPlayerName(window.localStorage.getItem(PLAYER_NAME_KEY) || '');
  } catch {
    return '';
  }
}

function savePlayerName(name: string) {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = cleanPlayerName(name);
    if (cleaned) {
      window.localStorage.setItem(PLAYER_NAME_KEY, cleaned);
    }
  } catch {
    // ignore
  }
}

const YEAR_RANGES = [
  { id: '2017-2026', min: 2017, max: 2026 },
  { id: '2024-2026', min: 2024, max: 2026 },
  { id: '2021-2023', min: 2021, max: 2023 },
  { id: '2017-2020', min: 2017, max: 2020 },
];

const QUESTION_COUNTS = [10, 15, 20, 25, 30];
const TIME_LIMITS: (number | null)[] = [null, 30, 15];

const CLIP_STAGES = [
  { sec: 1, points: 1000 },
  { sec: 3, points: 850 },
  { sec: 5, points: 700 },
  { sec: 10, points: 550 },
  { sec: 15, points: 400 },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getRankTitle(
  accuracy: number,
  titles: { sss: string; s: string; a: string; b: string; c: string }
): { title: string; badge: string } {
  if (accuracy >= 90) return { title: titles.sss, badge: 'SSS RANK' };
  if (accuracy >= 75) return { title: titles.s, badge: 'S RANK' };
  if (accuracy >= 55) return { title: titles.a, badge: 'A RANK' };
  if (accuracy >= 35) return { title: titles.b, badge: 'B RANK' };
  return { title: titles.c, badge: 'C RANK' };
}

function loadPrefs(): Partial<GameSettings> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function savePrefs(patch: Partial<GameSettings>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...loadPrefs(), ...patch }));
  } catch {
    // ignore
  }
}

interface PartyPlayer {
  id: string;
  name: string;
  isHost: boolean;
  score: number;
  answeredCurrent: boolean;
  lastCorrect?: boolean;
  accuracy?: number;
  correctCount?: number;
  maxCombo?: number;
}

export default function App() {
  // Caelora Digital (曜映數位) Intro Logo Splash (plays once on page load; muted-fallback if autoplay blocked)
  const [showIntro, setShowIntro] = useState(true);
  const [introFading, setIntroFading] = useState(false);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const introDismissedRef = useRef(false);
  const introAudioStartedRef = useRef(false);

  const dismissIntro = () => {
    if (introDismissedRef.current) return;
    introDismissedRef.current = true;
    setIntroFading(true);
    window.setTimeout(() => {
      setShowIntro(false);
    }, 500);
  };

  useEffect(() => {
    if (!showIntro) return;
    const videoEl = introVideoRef.current;
    if (videoEl) {
      videoEl.muted = false;
      videoEl.play().catch(() => {
        videoEl.muted = true;
        videoEl.play().catch(() => {
          dismissIntro();
        });
      });
    }
    const safetyTimer = window.setTimeout(() => {
      dismissIntro();
    }, 12000);
    return () => window.clearTimeout(safetyTimer);
  }, [showIntro]);

  // Language state (ZH | EN | JP | ID)
  const [uiLang, setUiLang] = useState<UiLang>(() => {
    if (typeof window === 'undefined') return 'ZH';
    const saved = window.localStorage.getItem(LANG_KEY) as UiLang | null;
    return saved && TRANSLATIONS[saved] ? saved : 'ZH';
  });
  const uiLangRef = useRef<UiLang>(uiLang);
  uiLangRef.current = uiLang;
  const t = TRANSLATIONS[uiLang];

  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_KEY, uiLang);
    } catch {
      // ignore
    }
  }, [uiLang]);

  // Catalog
  const [catalog, setCatalog] = useState<CoverCatalog | null>(null);
  const catalogRef = useRef<CoverCatalog | null>(null);
  catalogRef.current = catalog;
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Settings
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [settings, setSettings] = useState<GameSettings>({
    branch:
      initialPrefs.branch === 'hololive' || initialPrefs.branch === 'HOLOSTARS'
        ? initialPrefs.branch
        : 'ALL',
    genFilter: initialPrefs.genFilter || '',
    songType: (initialPrefs.songType as SongTypeFilter) || 'all',
    includeCollabs: Boolean(initialPrefs.includeCollabs),
    yearRange: initialPrefs.yearRange || '2017-2026',
    questionCount: initialPrefs.questionCount || 10,
    timeLimit: initialPrefs.timeLimit !== undefined ? initialPrefs.timeLimit : 30,
    playOffset:
      initialPrefs.playOffset === 'verse' || initialPrefs.playOffset === 'intro'
        ? initialPrefs.playOffset
        : 'vocal',
    talentFilter: initialPrefs.talentFilter || '',
    maxPlayers: Math.max(2, Math.min(20, Number(initialPrefs.maxPlayers) || 8)),
  });
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // View & modals
  const [screen, setScreen] = useState<'lobby' | 'party_room' | 'playing' | 'result'>('lobby');
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const [playMode, setPlayMode] = useState<'solo' | 'party'>('solo');
  const playModeRef = useRef(playMode);
  playModeRef.current = playMode;
  const [showTour, setShowTour] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (new URLSearchParams(window.location.search).get('room')) return false;
    try {
      return !window.localStorage.getItem(TOUR_DONE_KEY);
    } catch {
      return false;
    }
  });
  const [tourStep, setTourStep] = useState(0);
  const [talentQuery, setTalentQuery] = useState('');
  const [showTalentPicker, setShowTalentPicker] = useState(false);
  const [talentPickerTarget, setTalentPickerTarget] = useState<'lobby' | 'leaderboard'>('lobby');
  const [showAbout, setShowAbout] = useState(false);
  const [copiedCompanyEmail, setCopiedCompanyEmail] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCardDataUrl, setShareCardDataUrl] = useState<string | null>(null);
  const [isGeneratingShareCard, setIsGeneratingShareCard] = useState(false);
  const [copiedShareText, setCopiedShareText] = useState(false);
  const [igShareToast, setIgShareToast] = useState(false);
  const [resultRightTab, setResultRightTab] = useState<'standings' | 'setlist'>('standings');

  // Global Leaderboard state (Cloudflare D1 /api/leaderboard with local preview fallback)
  const [currentRunId, setCurrentRunId] = useState<string>(() => `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [lbEntries, setLbEntries] = useState<LeaderboardEntry[]>([]);
  const [lbTotal, setLbTotal] = useState(0);
  const [lbSource, setLbSource] = useState<'cloud' | 'local'>('cloud');
  const [lbFilters, setLbFilters] = useState<LeaderboardFilterQuery>(() =>
    createBroadLeaderboardFilters()
  );
  const [lbLoading, setLbLoading] = useState(false);
  const [lbNameInput, setLbNameInput] = useState(() => loadSavedPlayerName());
  const [lbNameError, setLbNameError] = useState<string | null>(null);
  const [lbSubmitting, setLbSubmitting] = useState(false);
  const [submittedLbRun, setSubmittedLbRun] = useState<{ runId: string; rank: number; total: number } | null>(null);
  const lbInputRef = useRef<HTMLInputElement | null>(null);

  // Lobby Jukebox + Anatomy 3D 7-stage mechanical record-changer state
  const [lobbyTrack, setLobbyTrack] = useState<CoverSong | null>(null);
  const lobbyTrackRef = useRef<CoverSong | null>(null);
  lobbyTrackRef.current = lobbyTrack;
  const [isSwapping, setIsSwapping] = useState(false);
  const isSwappingRef = useRef(false);
  isSwappingRef.current = isSwapping;
  const [userPausedLobby, setUserPausedLobby] = useState(false);
  const userPausedLobbyRef = useRef(false);
  userPausedLobbyRef.current = userPausedLobby;
  const nextLobbyTrackRef = useRef<CoverSong | null>(null);
  const badVideoIdsRef = useRef<Set<string>>(new Set());
  const swapTimerRef = useRef<number | null>(null);
  const pendingSwapPlayRef = useRef<(() => void) | null>(null);
  const preloadTimerRef = useRef<number | null>(null);

  // Quiz state
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const questionsRef = useRef<QuizQuestion[]>([]);
  questionsRef.current = questions;
  const [backupPool, setBackupPool] = useState<CoverSong[]>([]);
  const backupPoolRef = useRef<CoverSong[]>([]);
  backupPoolRef.current = backupPool;
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentIndexRef = useRef(0);
  currentIndexRef.current = currentIndex;
  const [clipStage, setClipStage] = useState(0);
  const clipStageRef = useRef(0);
  clipStageRef.current = clipStage;
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const isRevealedRef = useRef(false);
  isRevealedRef.current = isRevealed;
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  // Audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [audioPlayBlocked, setAudioPlayBlocked] = useState(false);
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [resolvedStartSec, setResolvedStartSec] = useState<number | null>(null);
  const lockedStartRef = useRef<number | null>(null);
  const questionStartTsRef = useRef<number>(performance.now());
  const engineRef = useRef<YouTubeAudioEngine | null>(null);

  // Party state
  const [playerId] = useState(() => `p_${Math.random().toString(36).slice(2, 10)}`);
  const [playerName, setPlayerName] = useState(() => loadSavedPlayerName());
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const [roomCode, setRoomCode] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [activeAudioVideoId, setActiveAudioVideoId] = useState('');
  const [isHost, setIsHost] = useState(false);
  const isHostRef = useRef(false);
  isHostRef.current = isHost;
  const [partyPlayers, setPartyPlayers] = useState<PartyPlayer[]>([]);
  const partyPlayersRef = useRef<PartyPlayer[]>([]);
  partyPlayersRef.current = partyPlayers;
  const [isRoomFull, setIsRoomFull] = useState(false);
  const [partyStatus, setPartyStatus] = useState<PartyConnectionStatus>('connecting');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const transportRef = useRef<PartyTransport | null>(null);
  const peekTransportRef = useRef<PartyTransport | null>(null);
  const helloTimersRef = useRef<number[]>([]);
  const welcomeReceivedRef = useRef(false);

  // Party entry nickname modal (triggered on QR/invite link, empty name, or duplicate-name rejection)
  const [partyEntryModal, setPartyEntryModal] = useState<{
    mode: 'join' | 'host';
    roomCode: string;
    fromInvite: boolean;
  } | null>(null);
  const [entryNameInput, setEntryNameInput] = useState('');
  const [entryTouched, setEntryTouched] = useState(false);
  const [entryServerError, setEntryServerError] = useState<string | null>(null);
  const [peekRoster, setPeekRoster] = useState<PartyPresenceInfo[]>([]);
  const [peekMaxPlayers, setPeekMaxPlayers] = useState<number>(20);
  const [peekStatus, setPeekStatus] = useState<'idle' | 'checking' | 'ready' | 'no_host'>('idle');

  const clearHelloTimers = () => {
    helloTimersRef.current.forEach((id) => window.clearTimeout(id));
    helloTimersRef.current = [];
  };

  // Load COVER catalog
  useEffect(() => {
    fetch('/data/cover-songs.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: CoverCatalog) => setCatalog(data))
      .catch((err) => setCatalogError(err.message || 'Catalog error'));
  }, []);

  // QR code / invite link (?room=XXXXXX): enter invite nickname modal directly instead of only pre-filling lobby code
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('room');
    if (code) {
      const cleanCode = code.trim().toUpperCase().slice(0, 8);
      if (!cleanCode) return;
      setPlayMode('party');
      setJoinCodeInput(cleanCode);
      setShowTour(false);
      setEntryNameInput(loadSavedPlayerName());
      setEntryTouched(false);
      setEntryServerError(null);
      setPeekRoster([]);
      setPeekMaxPlayers(20);
      setPeekStatus('checking');
      setPartyEntryModal({ mode: 'join', roomCode: cleanCode, fromInvite: true });
    }
  }, []);

  // Background live room-roster peek while the Party Entry Modal is open in join mode
  useEffect(() => {
    if (!partyEntryModal || partyEntryModal.mode !== 'join') {
      peekTransportRef.current?.close();
      peekTransportRef.current = null;
      return;
    }

    const cleanCode = partyEntryModal.roomCode.trim().toUpperCase();
    let gotSnapshot = false;
    setPeekStatus('checking');

    const mergePlayers = (incoming: PartyPresenceInfo[]) => {
      if (!incoming.length) return;
      gotSnapshot = true;
      setPeekStatus('ready');
      setPeekRoster((prev) => {
        const byId = new Map<string, PartyPresenceInfo>();
        prev.forEach((p) => byId.set(p.id, p));
        incoming.forEach((p) => {
          if (p.id && p.id !== playerId) {
            byId.set(p.id, { id: p.id, name: cleanPlayerName(p.name) || 'Player', isHost: Boolean(p.isHost) });
          }
        });
        return Array.from(byId.values());
      });
    };

    const peek = createPartyTransport(
      cleanCode,
      (msg: PartyMessage) => {
        if (msg.type === 'ROOM_SNAPSHOT' && Array.isArray(msg.players)) {
          gotSnapshot = true;
          setPeekStatus('ready');
          setPeekRoster(
            msg.players
              .filter((p) => p.id !== playerId)
              .map((p) => ({ id: p.id, name: cleanPlayerName(p.name) || 'Player', isHost: Boolean(p.isHost) }))
          );
          if (typeof msg.maxPlayers === 'number') {
            setPeekMaxPlayers(Math.max(2, Math.min(20, msg.maxPlayers)));
          }
        } else if (msg.type === 'WELCOME' && Array.isArray(msg.players)) {
          mergePlayers(msg.players);
          if (typeof msg.settings?.maxPlayers === 'number') {
            setPeekMaxPlayers(Math.max(2, Math.min(20, msg.settings.maxPlayers)));
          }
        } else if (msg.type === 'ROOM_SETTINGS' && typeof msg.settings?.maxPlayers === 'number') {
          setPeekMaxPlayers(Math.max(2, Math.min(20, msg.settings.maxPlayers)));
        } else if (msg.type === 'LEAVE' && msg.playerId) {
          setPeekRoster((prev) => prev.filter((p) => p.id !== msg.playerId));
        }
      },
      undefined,
      undefined,
      (leftIds) => {
        const leftSet = new Set(leftIds);
        setPeekRoster((prev) => prev.filter((p) => !leftSet.has(p.id)));
      },
      (onlinePlayers) => {
        if (onlinePlayers.length > 0) {
          gotSnapshot = true;
          setPeekStatus('ready');
          setPeekRoster(onlinePlayers.filter((p) => p.id !== playerId));
        }
      }
    );
    peekTransportRef.current = peek;
    peek.send({ type: 'PEEK_ROOM', requesterId: playerId });

    const retryTimer = window.setTimeout(() => {
      if (!gotSnapshot) {
        peek.send({ type: 'PEEK_ROOM', requesterId: playerId });
      }
    }, 800);

    const noHostTimer = window.setTimeout(() => {
      if (!gotSnapshot) {
        setPeekStatus((prev) => (prev === 'checking' ? 'no_host' : prev));
      }
    }, 2400);

    return () => {
      window.clearTimeout(retryTimer);
      window.clearTimeout(noHostTimer);
      peek.close();
      if (peekTransportRef.current === peek) {
        peekTransportRef.current = null;
      }
    };
  }, [partyEntryModal?.mode, partyEntryModal?.roomCode, playerId]);

  // Cleanup party transports on page unload
  useEffect(() => {
    const handleUnload = () => {
      if (transportRef.current) {
        transportRef.current.send({ type: 'LEAVE', playerId });
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      clearHelloTimers();
      peekTransportRef.current?.close();
      transportRef.current?.close();
    };
  }, [playerId]);

  useEffect(() => {
    savePrefs(settings);
  }, [settings]);

  useEffect(() => {
    const engine = new YouTubeAudioEngine('yt-hidden-player', {
      onPlayingChange: (p) => setIsPlaying(p),
      onBufferingChange: (b) => setIsBuffering(b),
      onAutoplayBlocked: (blocked) => setAudioPlayBlocked(blocked),
      onUnlockedChange: (ok) => setAudioUnlocked(ok),
      onClipEnded: () => {
        setIsPlaying(false);
        // 附圖4: Auto-play next track in Lobby / Party Room / Result with mechanical drum swap!
        const s = screenRef.current;
        if ((s === 'lobby' || s === 'party_room' || s === 'result') && catalogRef.current && !userPausedLobbyRef.current) {
          spinRandomLobbyTrack(catalogRef.current, true);
        }
      },
    });
    engineRef.current = engine;
    // Eagerly initialize Deck 0 so user taps (Skip / Enter Room / Unlock) unlock YouTube audio synchronously!
    engine.warmup();
    return () => {
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
      if (preloadTimerRef.current) window.clearTimeout(preloadTimerRef.current);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setVolume(isMuted ? 0 : volume);
  }, [volume, isMuted]);

  const clearSwapTimer = () => {
    pendingSwapPlayRef.current = null;
    if (swapTimerRef.current) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (preloadTimerRef.current) {
      window.clearTimeout(preloadTimerRef.current);
      preloadTimerRef.current = null;
    }
  };

  const schedulePreload = (song: CoverSong | undefined, mode: PlayOffsetMode, delayMs = 550) => {
    if (!song) return;
    if (preloadTimerRef.current) window.clearTimeout(preloadTimerRef.current);
    preloadTimerRef.current = window.setTimeout(() => {
      preloadTimerRef.current = null;
      engineRef.current?.preloadTrack(song.id, mode, song.type === 'cover', song.duration);
    }, delayMs);
  };

  const pickNextLobbySong = (cat: CoverCatalog, excludeId?: string): CoverSong | null => {
    const allSolo = cat.songs.filter((s) => !s.isCollab);
    const cleanSolo = allSolo.filter((s) => !badVideoIdsRef.current.has(s.id));
    const soloPool = cleanSolo.length > 0 ? cleanSolo : allSolo;
    if (!soloPool.length) return null;
    let pick = soloPool[Math.floor(Math.random() * soloPool.length)];
    if (excludeId && soloPool.length > 1 && pick.id === excludeId) {
      pick = soloPool[(soloPool.indexOf(pick) + 1) % soloPool.length];
    }
    return pick;
  };

  // Release audio + upper LED spectrum + dual neon arch VU pulse the EXACT frame needle lands on the groove!
  const flushSwapPlayback = () => {
    if (swapTimerRef.current) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    const cb = pendingSwapPlayRef.current;
    pendingSwapPlayRef.current = null;
    setIsSwapping(false);
    if (cb) cb();
  };

  // Trigger Anatomy 7-stage mechanical swap (2.25s) and keep spectrum/arch paused until onSwapSettled fires!
  const scheduleAudioAfterSwap = (onReadyPlay: () => void, changerMounted = true) => {
    if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    pendingSwapPlayRef.current = onReadyPlay;
    setIsSwapping(true);
    // When changer is mounted (Lobby/Quiz), AnatomyVinylChanger's onSwapSettled fires at exact touchdown (2.25s);
    // 2900ms acts purely as a hidden-tab safety net. When unmounted (party_room / result), fire at 1100ms as 3D drums settle.
    swapTimerRef.current = window.setTimeout(flushSwapPlayback, changerMounted ? 2900 : 1100);
  };

  const spinRandomLobbyTrack = (cat: CoverCatalog, animateSwap: boolean) => {
    const currentId = lobbyTrackRef.current?.id;
    const queued = nextLobbyTrackRef.current;
    const pick =
      queued && queued.id !== currentId && !badVideoIdsRef.current.has(queued.id)
        ? queued
        : pickNextLobbySong(cat, currentId);
    if (!pick) return;

    const upcoming = pickNextLobbySong(cat, pick.id);
    nextLobbyTrackRef.current = upcoming;

    clearSwapTimer();
    setUserPausedLobby(false);

    if (!animateSwap) {
      setLobbyTrack(pick);
      setIsSwapping(false);
      engineRef.current?.playSmartClip(pick.id, 'vocal', pick.type === 'cover', null, null, pick.duration);
      if (upcoming) schedulePreload(upcoming, 'vocal', 700);
      return;
    }

    // Pause old deck & prime/verify next track during the 2.25s vinyl swap!
    // On mobile single-deck, prime SILENTLY MUTED synchronously inside the tap gesture so iOS Safari unlocks
    // & buffers Deck 0 during the swap, then unmutes with 0ms lag at needle touchdown!
    if (engineRef.current?.isMobileSingleDeck()) {
      engineRef.current.primeMutedFromGesture(pick.id, 'vocal', pick.type === 'cover', pick.duration);
    } else {
      engineRef.current?.pause();
      engineRef.current?.preloadTrack(pick.id, 'vocal', pick.type === 'cover', pick.duration);
    }
    setLobbyTrack(pick);
    const changerMounted = screenRef.current === 'lobby' || screenRef.current === 'playing';
    scheduleAudioAfterSwap(() => {
      engineRef.current?.playSmartClip(pick.id, 'vocal', pick.type === 'cover', null, null, pick.duration);
      if (upcoming) schedulePreload(upcoming, 'vocal', 650);
    }, changerMounted);
  };

  // Pre-select the first lobby track immediately once catalog loads (even while intro plays) so
  // tapping "Skip Intro" or "進入包廂" has a real track ready to unlock YouTube Deck 0 synchronously!
  useEffect(() => {
    if (!catalog || lobbyTrack) return;
    const initial = pickNextLobbySong(catalog);
    if (!initial) return;
    nextLobbyTrackRef.current = pickNextLobbySong(catalog, initial.id);
    lobbyTrackRef.current = initial;
    setLobbyTrack(initial);
  }, [catalog, lobbyTrack]);

  // Track previous screen so returning from party_room or result -> lobby never interrupts the spinning jukebox song!
  // Also wait until Caelora Digital intro splash finishes (!showIntro) so lobby audio never clashes with intro video!
  const prevScreenRef = useRef(screen);
  useEffect(() => {
    const prev = prevScreenRef.current;
    prevScreenRef.current = screen;
    if (!catalog || screen !== 'lobby' || showIntro) return;
    if (prev === 'playing') {
      introAudioStartedRef.current = true;
      spinRandomLobbyTrack(catalog, Boolean(lobbyTrackRef.current));
      return;
    }
    // First entry into Lobby after intro finished automatically (not via Skip button):
    if (!introAudioStartedRef.current) {
      introAudioStartedRef.current = true;
      const track = lobbyTrackRef.current || pickNextLobbySong(catalog);
      if (!track) return;
      if (!lobbyTrackRef.current) {
        lobbyTrackRef.current = track;
        setLobbyTrack(track);
      }
      const upcoming = nextLobbyTrackRef.current || pickNextLobbySong(catalog, track.id);
      nextLobbyTrackRef.current = upcoming;
      setIsSwapping(false);
      engineRef.current?.playSmartClip(track.id, 'vocal', track.type === 'cover', null, null, track.duration);
      if (upcoming) schedulePreload(upcoming, 'vocal', 700);
    }
  }, [catalog, screen, showIntro]);

  // Global first-gesture mobile/desktop audio unlock: if the browser blocked initial autoplay after intro,
  // the user's VERY FIRST real tap (NOT a vertical scroll drag!) starts sound immediately (no Pause->Play dance!).
  useEffect(() => {
    if (showIntro || audioUnlocked || userPausedLobby || !lobbyTrack) return;
    if (screen !== 'lobby' && screen !== 'party_room' && screen !== 'result') return;

    let lastAttemptTs = 0;
    let touchStartPos: { x: number; y: number } | null = null;

    const handleTouchStart = (ev: TouchEvent) => {
      const t0 = ev.touches?.[0];
      touchStartPos = t0 ? { x: t0.clientX, y: t0.clientY } : null;
    };

    const handleFirstGestureUnlock = (ev: Event) => {
      if (engineRef.current?.isUnlocked() || userPausedLobbyRef.current || isSwappingRef.current) return;
      if (ev.type === 'touchend') {
        const te = ev as TouchEvent;
        const tEnd = te.changedTouches?.[0];
        if (touchStartPos && tEnd) {
          const dist = Math.hypot(tEnd.clientX - touchStartPos.x, tEnd.clientY - touchStartPos.y);
          touchStartPos = null;
          // Ignore vertical/horizontal scroll swipes so scrolling stays 100% fluid!
          if (dist > 10) return;
        }
      }
      const now = performance.now();
      if (now - lastAttemptTs < 450) return;
      const target = ev.target as HTMLElement | null;
      if (target?.closest?.('[data-audio-self-handled="1"]')) return;
      const track = lobbyTrackRef.current;
      if (!track) return;
      lastAttemptTs = now;
      engineRef.current?.playSmartClip(track.id, 'vocal', track.type === 'cover', null, null, track.duration);
    };

    window.addEventListener('touchstart', handleTouchStart, { capture: true, passive: true });
    window.addEventListener('touchend', handleFirstGestureUnlock, { capture: true, passive: true });
    window.addEventListener('click', handleFirstGestureUnlock, { capture: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart, { capture: true });
      window.removeEventListener('touchend', handleFirstGestureUnlock, { capture: true });
      window.removeEventListener('click', handleFirstGestureUnlock, { capture: true });
    };
  }, [showIntro, audioUnlocked, userPausedLobby, lobbyTrack, screen]);

  const availableGens = useMemo(() => {
    if (!catalog) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const talent of catalog.talents) {
      if (settings.branch !== 'ALL' && talent.branch !== settings.branch) continue;
      if (talent.totalSongs === 0) continue;
      if (!seen.has(talent.gen)) {
        seen.add(talent.gen);
        list.push(talent.gen);
      }
    }
    return list;
  }, [catalog, settings.branch]);

  const filteredSongs = useMemo(() => {
    if (!catalog) return [];
    const yr = YEAR_RANGES.find((y) => y.id === settings.yearRange) || YEAR_RANGES[0];
    const seenIds = new Set<string>();
    const out: CoverSong[] = [];
    for (const s of catalog.songs) {
      if (settings.branch !== 'ALL' && s.branch !== settings.branch) continue;
      if (settings.genFilter && s.gen !== settings.genFilter) continue;
      if (settings.songType !== 'all' && s.type !== settings.songType) continue;
      if (!settings.includeCollabs && s.isCollab) continue;
      if (settings.talentFilter && s.talent !== settings.talentFilter) continue;
      if (s.year < yr.min || s.year > yr.max) continue;
      if (seenIds.has(s.id)) continue;
      seenIds.add(s.id);
      out.push(s);
    }
    return out;
  }, [
    catalog,
    settings.branch,
    settings.genFilter,
    settings.songType,
    settings.includeCollabs,
    settings.talentFilter,
    settings.yearRange,
  ]);

  const visibleTalents = useMemo(() => {
    if (!catalog) return [];
    const q = talentQuery.trim().toLowerCase();
    return catalog.talents.filter((talent) => {
      if (settings.branch !== 'ALL' && talent.branch !== settings.branch) return false;
      if (settings.genFilter && talent.gen !== settings.genFilter) return false;
      if (talent.totalSongs === 0) return false;
      if (!q) return true;
      return (
        talent.name.toLowerCase().includes(q) ||
        talent.gen.toLowerCase().includes(q) ||
        talent.branch.toLowerCase().includes(q)
      );
    });
  }, [catalog, settings.branch, settings.genFilter, talentQuery]);

  const selectedTalentObj: CoverTalent | undefined = useMemo(
    () => catalog?.talents.find((item) => item.name === settings.talentFilter),
    [catalog, settings.talentFilter]
  );

  // On mobile (< 1024px), smoothly frame [Cover + Countdown + A-D Options] in one viewport when a quiz starts,
  // and scroll back to the Result Rank Plaque (order-1 at top) when the round concludes!
  useEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
    if (screen === 'playing') {
      window.setTimeout(() => {
        const marqueeEl = document.querySelector('[data-tour="marquee"]');
        marqueeEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } else if (screen === 'result') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [screen]);

  const currentQuestion = questions[currentIndex] || null;

  const applyQuestionTransition = (
    nextIdx: number,
    overrideQuestions?: QuizQuestion[],
    overrideSettings?: GameSettings
  ) => {
    clearSwapTimer();
    setAudioNotice(null);
    setAudioPlayBlocked(false);

    const qs = overrideQuestions ?? questionsRef.current;
    const activeSettings = overrideSettings ?? settingsRef.current;
    if (nextIdx < qs.length) {
      engineRef.current?.pause();
    }

    // If a Party Guest hadn't answered the previous question before Host advanced, log a missed entry cleanly
    const prevIdx = currentIndexRef.current;
    if (
      screenRef.current === 'playing' &&
      prevIdx >= 0 &&
      prevIdx < nextIdx &&
      !isRevealedRef.current &&
      qs[prevIdx]
    ) {
      const skippedQ = qs[prevIdx];
      const elapsedMs = Math.max(80, Math.round(performance.now() - questionStartTsRef.current));
      setCombo(0);
      setRecords((prev) => {
        if (prev.some((r) => r.question.answer.id === skippedQ.answer.id)) return prev;
        return [
          ...prev,
          {
            question: skippedQ,
            chosenId: null,
            isCorrect: false,
            pointsEarned: 0,
            stageUsed: clipStageRef.current,
            responseMs: elapsedMs,
          },
        ];
      });
    }

    if (nextIdx >= qs.length) {
      setIsSwapping(false);
      setResultRightTab(playModeRef.current === 'party' ? 'standings' : 'setlist');
      screenRef.current = 'result';
      setScreen('result');
      // Auto-play ambient jukebox music on Result screen immediately inside the gesture stack!
      if (catalogRef.current) {
        spinRandomLobbyTrack(catalogRef.current, false);
      } else if (lobbyTrackRef.current) {
        const track = lobbyTrackRef.current;
        setUserPausedLobby(false);
        engineRef.current?.playSmartClip(track.id, 'vocal', track.type === 'cover', null, null, track.duration);
      }
      return;
    }

    currentIndexRef.current = nextIdx;
    clipStageRef.current = 0;
    isRevealedRef.current = false;
    setCurrentIndex(nextIdx);
    setClipStage(0);
    setChosenId(null);
    setIsRevealed(false);
    setTimeLeft(activeSettings.timeLimit);
    questionStartTsRef.current = performance.now();
    lockedStartRef.current = null;
    setResolvedStartSec(null);
    if (playModeRef.current === 'party') {
      setPartyPlayers((prev) => prev.map((p) => ({ ...p, answeredCurrent: false })));
    }

    const nextAns = qs[nextIdx].answer;
    const playOffset = activeSettings.playOffset;
    engineRef.current?.preloadTrack(nextAns.id, playOffset, nextAns.type === 'cover', nextAns.duration);

    scheduleAudioAfterSwap(() => {
      questionStartTsRef.current = performance.now();
      setActiveAudioVideoId(nextAns.id);
      engineRef.current?.playSmartClip(
        nextAns.id,
        playOffset,
        nextAns.type === 'cover',
        CLIP_STAGES[0].sec,
        null,
        nextAns.duration
      );
      const followingQ = qs[nextIdx + 1];
      if (followingQ) {
        schedulePreload(followingQ.answer, playOffset, 500);
      }
    }, screenRef.current === 'playing');
  };

  const replaceQuestionAuthoritative = (
    idx: number,
    expectedVideoId: string,
    reasonCode: number
  ): boolean => {
    if (expectedVideoId) {
      badVideoIdsRef.current.add(expectedVideoId);
    }
    const curQs = questionsRef.current;
    const curQ = curQs[idx];
    if (!curQ || curQ.answer.id !== expectedVideoId) return false;
    const rawPool = backupPoolRef.current;
    const nextIdxInPool = rawPool.findIndex((s) => !badVideoIdsRef.current.has(s.id));
    if (nextIdxInPool < 0) return false;

    const nextSong = rawPool[nextIdxInPool];
    const remainingPool = rawPool.filter((_, i) => i !== nextIdxInPool);
    backupPoolRef.current = remainingPool;
    setBackupPool(remainingPool);

    const distractors = curQ.options.filter(
      (o) => o.id !== curQ.answer.id && o.id !== nextSong.id
    );
    const replacementQ: QuizQuestion = {
      answer: nextSong,
      options: shuffle([nextSong, ...distractors.slice(0, 3)]),
    };

    const updatedQs = [...curQs];
    updatedQs[idx] = replacementQ;
    questionsRef.current = updatedQs;
    setQuestions(updatedQs);

    if (playModeRef.current === 'party' && isHostRef.current && transportRef.current) {
      transportRef.current.send({
        type: 'REPLACE_QUESTION',
        questionIndex: idx,
        question: replacementQ,
        reasonCode,
      });
    }

    if (screenRef.current === 'playing' && currentIndexRef.current === idx) {
      clearSwapTimer();
      engineRef.current?.pause();
      clipStageRef.current = 0;
      isRevealedRef.current = false;
      setClipStage(0);
      setChosenId(null);
      setIsRevealed(false);
      setTimeLeft(settingsRef.current.timeLimit);
      questionStartTsRef.current = performance.now();
      lockedStartRef.current = null;
      setResolvedStartSec(null);
      setAudioNotice(`Embed blocked (${reasonCode}) — auto-switched track.`);
      if (playModeRef.current === 'party') {
        setPartyPlayers((prev) => prev.map((p) => ({ ...p, answeredCurrent: false })));
      }
      const playOffset = settingsRef.current.playOffset;
      engineRef.current?.preloadTrack(nextSong.id, playOffset, nextSong.type === 'cover', nextSong.duration);
      scheduleAudioAfterSwap(() => {
        questionStartTsRef.current = performance.now();
        setActiveAudioVideoId(nextSong.id);
        engineRef.current?.playSmartClip(
          nextSong.id,
          playOffset,
          nextSong.type === 'cover',
          CLIP_STAGES[0].sec,
          null,
          nextSong.duration
        );
      }, true);
    } else if (screenRef.current === 'playing' && idx === currentIndexRef.current + 1) {
      // Proactive background preload replacement: immediately prime the clean substitute before Next is clicked!
      schedulePreload(nextSong, settingsRef.current.playOffset, 200);
    }
    return true;
  };

  useEffect(() => {
    engineRef.current?.setCallbacks({
      onPlayingChange: (p) => {
        setIsPlaying(p);
        if (p) {
          setAudioPlayBlocked(false);
          setAudioUnlocked(true);
        }
        const curId = engineRef.current?.getActiveVideoId();
        if (curId) setActiveAudioVideoId(curId);
      },
      onBufferingChange: (b) => setIsBuffering(b),
      onAutoplayBlocked: (blocked) => setAudioPlayBlocked(blocked),
      onUnlockedChange: (ok) => setAudioUnlocked(ok),
      onClipEnded: () => {
        setIsPlaying(false);
        // 附圖4: Auto-play next track in Lobby, Party Room & Result screens!
        if ((screen === 'lobby' || screen === 'party_room' || screen === 'result') && catalog && !userPausedLobbyRef.current) {
          spinRandomLobbyTrack(catalog, true);
        }
      },
      onStartResolved: (sec) => {
        lockedStartRef.current = sec;
        setResolvedStartSec(sec);
      },
      onPreloadError: (code, failedVideoId) => {
        if (!failedVideoId) return;
        badVideoIdsRef.current.add(failedVideoId);

        // 1. Silently replace queued upcoming Lobby track BEFORE user ever switches to it!
        if (nextLobbyTrackRef.current?.id === failedVideoId && catalog) {
          const fresh = pickNextLobbySong(catalog, lobbyTrackRef.current?.id);
          nextLobbyTrackRef.current = fresh;
          if (fresh) {
            schedulePreload(fresh, 'vocal', 150);
          }
          return;
        }

        // 2. If the track currently mid-swap in Lobby/Waiting Room/Result already failed preload, cut over immediately!
        if (
          (screenRef.current === 'lobby' || screenRef.current === 'party_room' || screenRef.current === 'result') &&
          lobbyTrackRef.current?.id === failedVideoId &&
          isSwappingRef.current &&
          catalog
        ) {
          spinRandomLobbyTrack(catalog, true);
          return;
        }

        // 3. Proactively defuse upcoming or mid-swap Quiz track before needle touchdown (Solo / Party Host)!
        if (screenRef.current === 'playing' && (playModeRef.current !== 'party' || isHostRef.current)) {
          const curIdx = currentIndexRef.current;
          if (questionsRef.current[curIdx + 1]?.answer.id === failedVideoId) {
            replaceQuestionAuthoritative(curIdx + 1, failedVideoId, code);
          } else if (isSwappingRef.current && questionsRef.current[curIdx]?.answer.id === failedVideoId) {
            replaceQuestionAuthoritative(curIdx, failedVideoId, code);
          }
        }
      },
      onError: (code, failedVideoId) => {
        if (failedVideoId) {
          badVideoIdsRef.current.add(failedVideoId);
        }
        if ((screen === 'lobby' || screen === 'party_room' || screen === 'result') && catalog) {
          spinRandomLobbyTrack(catalog, true);
          return;
        }
        if (screen === 'playing' && !isRevealed && currentQuestion) {
          const targetVid = failedVideoId || currentQuestion.answer.id;
          // In Party mode, Guests MUST ask Host for an authoritative replacement so all players keep identical options!
          if (playMode === 'party' && !isHost) {
            engineRef.current?.pause();
            setAudioNotice(`Embed blocked (${code}) — syncing replacement track…`);
            transportRef.current?.send({
              type: 'TRACK_ERROR',
              questionIndex: currentIndex,
              videoId: targetVid,
              errorCode: code,
              playerId,
            });
            return;
          }
          if (replaceQuestionAuthoritative(currentIndex, targetVid, code)) {
            return;
          }
        }
        setAudioNotice(`Playback unavailable (${code}) — skip or reveal.`);
      },
    });
  }, [backupPool, catalog, currentIndex, currentQuestion, isHost, isRevealed, playMode, playerId, screen, settings.playOffset]);

  useEffect(() => {
    if (screen !== 'playing' || isRevealed || timeLeft === null || isSwapping) return;
    if (timeLeft <= 0) {
      handleAnswer(null);
      return;
    }
    const tid = window.setTimeout(() => setTimeLeft((v) => (v !== null ? v - 1 : null)), 1000);
    return () => window.clearTimeout(tid);
  }, [screen, isRevealed, timeLeft, isSwapping]);

  // Keyboard shortcuts during Quiz: A-D or 1-4 to pick option, Enter for next track once revealed
  useEffect(() => {
    if (screen !== 'playing' || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!isRevealed) {
        const keyMap: Record<string, number> = {
          a: 0,
          b: 1,
          c: 2,
          d: 3,
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && currentQuestion.options[idx]) {
          e.preventDefault();
          handleAnswer(currentQuestion.options[idx].id);
        }
      } else if (e.key === 'Enter' && (playMode !== 'party' || isHost)) {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, currentQuestion, isRevealed, currentIndex, questions.length, clipStage, combo, score, playMode, isHost]);

  const buildQuiz = (): { qs: QuizQuestion[]; backups: CoverSong[] } | null => {
    if (!catalog || filteredSongs.length < 4) return null;
    const cleanFiltered = filteredSongs.filter((s) => !badVideoIdsRef.current.has(s.id));
    const pool = shuffle(cleanFiltered.length >= 4 ? cleanFiltered : filteredSongs);
    const count = Math.min(settings.questionCount, pool.length);
    const chosen = pool.slice(0, count);
    const backups = pool.slice(count);

    // Strict progressive distractor tiers so Oshi (e.g. Towa) & Gen filters NEVER leak unrelated talents!
    const sameTalentPool = settings.talentFilter
      ? catalog.songs.filter(
          (s) =>
            s.talent === settings.talentFilter &&
            (!s.isCollab || settings.includeCollabs)
        )
      : [];
    const sameGenPool = settings.genFilter
      ? catalog.songs.filter(
          (s) =>
            s.gen === settings.genFilter &&
            (!s.isCollab || settings.includeCollabs) &&
            (settings.branch === 'ALL' || s.branch === settings.branch)
        )
      : [];
    const branchFallback = catalog.songs.filter(
      (s) =>
        (!s.isCollab || settings.includeCollabs) &&
        (settings.branch === 'ALL' || s.branch === settings.branch)
    );

    const qs: QuizQuestion[] = chosen.map((answer) => {
      const distractors: CoverSong[] = [];
      const usedTitles = new Set([answer.title.toLowerCase()]);
      const tiers = [pool, sameTalentPool, sameGenPool, branchFallback];

      for (const tier of tiers) {
        if (distractors.length >= 3) break;
        if (!tier.length) continue;
        for (const c of shuffle(tier)) {
          if (c.id === answer.id) continue;
          const k = c.title.toLowerCase();
          if (!usedTitles.has(k)) {
            usedTitles.add(k);
            distractors.push(c);
            if (distractors.length === 3) break;
          }
        }
      }
      return { answer, options: shuffle([answer, ...distractors]) };
    });
    return { qs, backups };
  };

  const playCurrentClip = (stageIdx: number, fullPlay = false) => {
    if (!currentQuestion) return;
    setAudioNotice(null);
    setAudioPlayBlocked(false);
    const duration = fullPlay ? null : CLIP_STAGES[stageIdx]?.sec ?? 1;
    engineRef.current?.playSmartClip(
      currentQuestion.answer.id,
      settings.playOffset,
      currentQuestion.answer.type === 'cover',
      duration,
      lockedStartRef.current,
      currentQuestion.answer.duration
    );
  };

  const startSoloGame = () => {
    const built = buildQuiz();
    if (!built) return;
    setAudioPlayBlocked(false);
    setCurrentRunId(`run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    setSubmittedLbRun(null);
    const fromLobby = screen === 'lobby';
    clearSwapTimer();
    setQuestions(built.qs);
    setBackupPool(built.backups);
    setCurrentIndex(0);
    setClipStage(0);
    setChosenId(null);
    setIsRevealed(false);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setRecords([]);
    setAudioNotice(null);
    lockedStartRef.current = null;
    setResolvedStartSec(null);
    setTimeLeft(settings.timeLimit);
    questionStartTsRef.current = performance.now();
    setScreen('playing');
    const first = built.qs[0].answer;
    if (fromLobby) {
      // Coming from Lobby where AnatomyVinylChanger is mounted: pre-buffer Q1 during the 2.25s swap
      // so the 1s clip launches cleanly the exact instant the needle lands on the groove!
      // On mobile single-deck, prime SILENTLY MUTED synchronously inside START tap (never pause() which cancels iOS gesture!).
      if (engineRef.current?.isMobileSingleDeck()) {
        engineRef.current.primeMutedFromGesture(
          first.id,
          settings.playOffset,
          first.type === 'cover',
          first.duration
        );
      } else {
        engineRef.current?.pause();
        engineRef.current?.preloadTrack(first.id, settings.playOffset, first.type === 'cover', first.duration);
      }
      scheduleAudioAfterSwap(() => {
        questionStartTsRef.current = performance.now();
        engineRef.current?.playSmartClip(
          first.id,
          settings.playOffset,
          first.type === 'cover',
          CLIP_STAGES[0].sec,
          null,
          first.duration
        );
        if (built.qs[1]) {
          schedulePreload(built.qs[1].answer, settings.playOffset, 500);
        }
      });
    } else {
      setIsSwapping(false);
      questionStartTsRef.current = performance.now();
      engineRef.current?.playSmartClip(
        first.id,
        settings.playOffset,
        first.type === 'cover',
        CLIP_STAGES[0].sec,
        null,
        first.duration
      );
      if (built.qs[1]) {
        schedulePreload(built.qs[1].answer, settings.playOffset, 500);
      }
    }
  };

  const handleAnswer = (songId: string | null) => {
    if (isRevealed || !currentQuestion) return;
    setChosenId(songId);
    setIsRevealed(true);

    const isCorrect = songId === currentQuestion.answer.id;
    const responseMs = Math.max(80, Math.round(performance.now() - questionStartTsRef.current));
    const basePoints = CLIP_STAGES[clipStage]?.points ?? 400;
    const newCombo = isCorrect ? combo + 1 : 0;
    const comboBonus = isCorrect && newCombo >= 2 ? (newCombo - 1) * 100 : 0;
    const earned = isCorrect ? basePoints + comboBonus : 0;

    setScore((s) => s + earned);
    setCombo(newCombo);
    setMaxCombo((m) => Math.max(m, newCombo));
    setRecords((prev) => [
      ...prev,
      {
        question: currentQuestion,
        chosenId: songId,
        isCorrect,
        pointsEarned: earned,
        stageUsed: clipStage,
        responseMs,
      },
    ]);

    // Seamlessly keep playing full track on active deck (ZERO reload / ZERO stutter!)
    engineRef.current?.continueFullTrack();

    // Pre-buffer next question on standby deck while user reads the revealed song!
    const nextQ = questions[currentIndex + 1];
    if (nextQ) {
      engineRef.current?.preloadTrack(
        nextQ.answer.id,
        settings.playOffset,
        nextQ.answer.type === 'cover'
      );
    }

    if (playMode === 'party' && transportRef.current) {
      const nextScore = score + earned;
      const nextCorrectCount = records.filter((r) => r.isCorrect).length + (isCorrect ? 1 : 0);
      const nextTotalAnswered = records.length + 1;
      const nextAcc = Math.round((nextCorrectCount / nextTotalAnswered) * 100);
      const nextMaxCombo = Math.max(maxCombo, newCombo);
      setPartyPlayers((prev) =>
        prev.map((p) =>
          p.id === playerId
            ? {
                ...p,
                score: nextScore,
                answeredCurrent: true,
                lastCorrect: isCorrect,
                accuracy: nextAcc,
                correctCount: nextCorrectCount,
                maxCombo: nextMaxCombo,
              }
            : p
        )
      );
      transportRef.current.send({
        type: 'ANSWERED',
        playerId,
        isCorrect,
        score: nextScore,
        accuracy: nextAcc,
        correctCount: nextCorrectCount,
        maxCombo: nextMaxCombo,
      });
    }
  };

  const handleExtendClip = () => {
    if (isRevealed || clipStage >= CLIP_STAGES.length - 1) return;
    const nextStage = clipStage + 1;
    setClipStage(nextStage);
    playCurrentClip(nextStage, false);
  };

  const handleNextQuestion = () => {
    // In Party mode, ONLY Host controls advancing tracks so all guests stay 100% synchronized!
    if (playMode === 'party' && !isHost) return;
    const nextIdx = currentIndex + 1;
    if (playMode === 'party' && isHost) {
      transportRef.current?.send({ type: 'NEXT_QUESTION', questionIndex: nextIdx });
    }
    applyQuestionTransition(nextIdx);
  };

  const openPartyEntryModal = (
    mode: 'join' | 'host',
    code: string,
    opts?: {
      fromInvite?: boolean;
      initialName?: string;
      initialRoster?: PartyPresenceInfo[];
      initialMaxPlayers?: number;
      serverError?: string | null;
    }
  ) => {
    const cleanCode = code.trim().toUpperCase().slice(0, 8);
    setEntryNameInput(
      opts?.initialName !== undefined ? opts.initialName : cleanPlayerName(playerNameRef.current)
    );
    setEntryTouched(Boolean(opts?.serverError));
    setEntryServerError(opts?.serverError ?? null);
    setPeekRoster(opts?.initialRoster ?? []);
    setPeekMaxPlayers(opts?.initialMaxPlayers ?? 20);
    setPeekStatus(opts?.initialRoster && opts.initialRoster.length > 0 ? 'ready' : mode === 'join' ? 'checking' : 'idle');
    setPartyEntryModal({
      mode,
      roomCode: cleanCode,
      fromInvite: Boolean(opts?.fromInvite),
    });
  };

  const cancelPartyEntryModal = () => {
    peekTransportRef.current?.close();
    peekTransportRef.current = null;
    setPartyEntryModal(null);
    setEntryServerError(null);
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const connectParty = (code: string, hostFlag: boolean, overrideName?: string) => {
    // Keep currently playing jukebox song uninterrupted while hosting/joining a Party Room!
    clearHelloTimers();
    peekTransportRef.current?.close();
    peekTransportRef.current = null;
    transportRef.current?.close();
    transportRef.current = null;

    const cleanCode = code.trim().toUpperCase().slice(0, 8);
    const resolvedName =
      cleanPlayerName(overrideName !== undefined ? overrideName : playerNameRef.current) ||
      (hostFlag ? 'Host' : 'Guest');
    setPlayerName(resolvedName);
    playerNameRef.current = resolvedName;
    savePlayerName(resolvedName);

    setRoomCode(cleanCode);
    setIsHost(hostFlag);
    setIsRoomFull(false);
    welcomeReceivedRef.current = hostFlag;

    const initialSelf: PartyPlayer = {
      id: playerId,
      name: resolvedName,
      isHost: hostFlag,
      score: 0,
      answeredCurrent: false,
    };
    partyPlayersRef.current = [initialSelf];
    setPartyPlayers([initialSelf]);
    setScreen('party_room');

    const shareUrl = `${window.location.origin}${window.location.pathname}?room=${cleanCode}`;
    QRCode.toDataURL(shareUrl, { width: 170, margin: 1, color: { dark: '#0B1628', light: '#FFFDF7' } })
      .then(setQrDataUrl)
      .catch(() => {});

    const toPresenceList = (list: PartyPlayer[]): PartyPresenceInfo[] =>
      list.map((p) => ({ id: p.id, name: p.name, isHost: p.isHost }));

    const sendRoomSnapshot = (tr: PartyTransport, requesterId?: string) => {
      if (!hostFlag) return;
      tr.send({
        type: 'ROOM_SNAPSHOT',
        requesterId,
        players: toPresenceList(partyPlayersRef.current),
        maxPlayers: Math.max(2, Math.min(20, settingsRef.current.maxPlayers || 8)),
        settings: settingsRef.current,
      });
    };

    const transport = createPartyTransport(
      cleanCode,
      (msg: PartyMessage) => {
        if (msg.type === 'PEEK_ROOM') {
          if (hostFlag) {
            sendRoomSnapshot(transport, msg.requesterId);
          }
          return;
        }
        if (msg.type === 'HELLO' && msg.player && msg.player.id !== playerId) {
          const incomingName = cleanPlayerName(msg.player.name) || 'Guest';
          const incomingNorm = normalizePlayerName(incomingName);
          const alreadyInRoom = partyPlayersRef.current.some((p) => p.id === msg.player!.id);
          const currentCap = Math.max(2, Math.min(20, settingsRef.current.maxPlayers || 8));

          if (hostFlag && !alreadyInRoom && partyPlayersRef.current.length >= currentCap) {
            transport.send({
              type: 'ROOM_FULL',
              playerId: msg.player.id,
              maxPlayers: currentCap,
            });
            return;
          }

          // Authoritative Host duplicate-name check (prevents simultaneous join race conditions)
          const hasDuplicateName = partyPlayersRef.current.some(
            (p) => p.id !== msg.player!.id && normalizePlayerName(p.name) === incomingNorm
          );
          if (hostFlag && hasDuplicateName) {
            transport.send({
              type: 'NAME_TAKEN',
              playerId: msg.player.id,
              attemptedName: incomingName,
              takenNames: partyPlayersRef.current.map((p) => p.name),
              players: toPresenceList(partyPlayersRef.current),
              maxPlayers: currentCap,
            });
            return;
          }

          let nextPlayers: PartyPlayer[];
          if (alreadyInRoom) {
            nextPlayers = partyPlayersRef.current.map((p) =>
              p.id === msg.player!.id ? { ...p, name: incomingName, isHost: msg.player!.isHost } : p
            );
          } else if (partyPlayersRef.current.length >= currentCap) {
            nextPlayers = partyPlayersRef.current;
          } else {
            nextPlayers = [
              ...partyPlayersRef.current,
              { id: msg.player.id, name: incomingName, isHost: msg.player.isHost, score: 0, answeredCurrent: false },
            ];
          }
          partyPlayersRef.current = nextPlayers;
          setPartyPlayers(nextPlayers);

          if (hostFlag) {
            transport.send({
              type: 'WELCOME',
              player: { id: playerId, name: resolvedName, isHost: true },
              players: toPresenceList(nextPlayers),
              settings: settingsRef.current,
            });
            transport.send({
              type: 'ROOM_SETTINGS',
              settings: settingsRef.current,
            });
            sendRoomSnapshot(transport);
          }
        } else if (msg.type === 'NAME_TAKEN' && !hostFlag && msg.playerId === playerId) {
          welcomeReceivedRef.current = true;
          clearHelloTimers();
          transport.close();
          if (transportRef.current === transport) {
            transportRef.current = null;
          }
          setScreen('lobby');
          const rejectedRoster: PartyPresenceInfo[] = Array.isArray(msg.players)
            ? msg.players.filter((p) => p.id !== playerId)
            : (msg.takenNames || []).map((n, idx) => ({ id: `taken_${idx}`, name: n, isHost: idx === 0 }));
          const attempted = cleanPlayerName(msg.attemptedName || resolvedName) || resolvedName;
          openPartyEntryModal('join', cleanCode, {
            fromInvite: window.location.search.includes('room='),
            initialName: attempted,
            initialRoster: rejectedRoster,
            initialMaxPlayers: typeof msg.maxPlayers === 'number' ? msg.maxPlayers : settingsRef.current.maxPlayers,
            serverError: TRANSLATIONS[uiLangRef.current].partyEntryDuplicateError(attempted),
          });
        } else if (msg.type === 'ROOM_FULL' && !hostFlag && msg.playerId === playerId) {
          welcomeReceivedRef.current = true;
          clearHelloTimers();
          if (typeof msg.maxPlayers === 'number') {
            setSettings((s) => ({ ...s, maxPlayers: Math.max(2, Math.min(20, msg.maxPlayers!)) }));
          }
          setIsRoomFull(true);
          transport.close();
          if (transportRef.current === transport) {
            transportRef.current = null;
          }
        } else if (msg.type === 'WELCOME') {
          welcomeReceivedRef.current = true;
          clearHelloTimers();
          const currentCap = Math.max(
            2,
            Math.min(20, Number(msg.settings?.maxPlayers) || settingsRef.current.maxPlayers || 8)
          );
          if (Array.isArray(msg.players) && msg.players.length > 0) {
            setPartyPlayers((prev) => {
              const prevMap = new Map(prev.map((p) => [p.id, p]));
              const merged: PartyPlayer[] = [];
              const seen = new Set<string>();
              msg.players!.forEach((rp) => {
                if (seen.has(rp.id)) return;
                seen.add(rp.id);
                const old = prevMap.get(rp.id);
                merged.push({
                  id: rp.id,
                  name: cleanPlayerName(rp.name) || 'Player',
                  isHost: Boolean(rp.isHost),
                  score: old?.score ?? 0,
                  answeredCurrent: old?.answeredCurrent ?? false,
                  lastCorrect: old?.lastCorrect,
                });
              });
              if (!seen.has(playerId)) {
                merged.push(
                  prevMap.get(playerId) || {
                    id: playerId,
                    name: resolvedName,
                    isHost: hostFlag,
                    score: 0,
                    answeredCurrent: false,
                  }
                );
              }
              const capped = merged.slice(0, currentCap);
              partyPlayersRef.current = capped;
              return capped;
            });
          } else if (msg.player && msg.player.id !== playerId) {
            setPartyPlayers((prev) => {
              if (prev.some((p) => p.id === msg.player!.id)) return prev;
              if (prev.length >= currentCap) return prev;
              const next = [...prev, { ...msg.player!, score: 0, answeredCurrent: false }];
              partyPlayersRef.current = next;
              return next;
            });
          }
          if (msg.settings) {
            setSettings((s) => ({
              ...s,
              ...msg.settings,
              maxPlayers: Math.max(2, Math.min(20, Number(msg.settings.maxPlayers) || s.maxPlayers)),
            }));
          }
        } else if (msg.type === 'ROOM_SETTINGS' && msg.settings && !hostFlag) {
          setSettings((s) => ({
            ...s,
            ...msg.settings,
            maxPlayers: Math.max(2, Math.min(20, Number(msg.settings.maxPlayers) || s.maxPlayers)),
          }));
        } else if (msg.type === 'LEAVE' && msg.playerId && msg.playerId !== playerId) {
          const next = partyPlayersRef.current.filter((p) => p.id !== msg.playerId);
          partyPlayersRef.current = next;
          setPartyPlayers(next);
          if (hostFlag) sendRoomSnapshot(transport);
        } else if (msg.type === 'START_SYNC' && msg.payload?.questions) {
          const syncedQs: QuizQuestion[] = msg.payload.questions;
          const nextSettings: GameSettings = msg.settings
            ? {
                ...settingsRef.current,
                ...msg.settings,
                maxPlayers: Math.max(
                  2,
                  Math.min(20, Number(msg.settings.maxPlayers) || settingsRef.current.maxPlayers)
                ),
              }
            : settingsRef.current;
          settingsRef.current = nextSettings;
          if (msg.settings) setSettings(nextSettings);

          clearSwapTimer();
          setAudioPlayBlocked(false);
          setCurrentRunId(`run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
          setSubmittedLbRun(null);
          setIsSwapping(false);
          setPlayMode('party');
          playModeRef.current = 'party';

          questionsRef.current = syncedQs;
          backupPoolRef.current = [];
          currentIndexRef.current = 0;
          clipStageRef.current = 0;
          isRevealedRef.current = false;
          setQuestions(syncedQs);
          setBackupPool([]);
          setCurrentIndex(0);
          setClipStage(0);
          setChosenId(null);
          setIsRevealed(false);
          setScore(0);
          setCombo(0);
          setMaxCombo(0);
          setRecords([]);
          setAudioNotice(null);
          setTimeLeft(nextSettings.timeLimit);
          questionStartTsRef.current = performance.now();
          setPartyPlayers((prev) =>
            prev.map((p) => ({
              ...p,
              score: 0,
              answeredCurrent: false,
              lastCorrect: undefined,
              accuracy: undefined,
              correctCount: 0,
              maxCombo: 0,
            }))
          );
          screenRef.current = 'playing';
          setScreen('playing');
          lockedStartRef.current = null;
          setResolvedStartSec(null);
          const firstAns = syncedQs[0].answer;
          const syncOffset = nextSettings.playOffset;
          setActiveAudioVideoId(firstAns.id);
          engineRef.current?.playSmartClip(
            firstAns.id,
            syncOffset,
            firstAns.type === 'cover',
            CLIP_STAGES[0].sec,
            null,
            firstAns.duration
          );
          if (syncedQs[1]) {
            schedulePreload(syncedQs[1].answer, syncOffset, 500);
          }
        } else if (msg.type === 'ANSWERED' && msg.playerId) {
          setPartyPlayers((prev) =>
            prev.map((p) =>
              p.id === msg.playerId
                ? {
                    ...p,
                    score: msg.score ?? p.score,
                    answeredCurrent: true,
                    lastCorrect: msg.isCorrect ?? p.lastCorrect,
                    accuracy: typeof msg.accuracy === 'number' ? msg.accuracy : p.accuracy,
                    correctCount:
                      typeof msg.correctCount === 'number' ? msg.correctCount : p.correctCount,
                    maxCombo: typeof msg.maxCombo === 'number' ? msg.maxCombo : p.maxCombo,
                  }
                : p
            )
          );
        } else if (msg.type === 'NEXT_QUESTION' && typeof msg.questionIndex === 'number' && !hostFlag) {
          applyQuestionTransition(msg.questionIndex);
        } else if (msg.type === 'TRACK_ERROR' && hostFlag && typeof msg.questionIndex === 'number' && msg.videoId) {
          replaceQuestionAuthoritative(msg.questionIndex, msg.videoId, Number(msg.errorCode || 150));
        } else if (msg.type === 'REPLACE_QUESTION' && !hostFlag && typeof msg.questionIndex === 'number' && msg.question) {
          const idx = msg.questionIndex;
          const replacementQ: QuizQuestion = msg.question;
          const updatedQs = [...questionsRef.current];
          if (idx >= 0 && idx < updatedQs.length) {
            updatedQs[idx] = replacementQ;
            questionsRef.current = updatedQs;
            setQuestions(updatedQs);
          }
          if (screenRef.current === 'playing' && currentIndexRef.current === idx) {
            clearSwapTimer();
            engineRef.current?.pause();
            clipStageRef.current = 0;
            isRevealedRef.current = false;
            setClipStage(0);
            setChosenId(null);
            setIsRevealed(false);
            setTimeLeft(settingsRef.current.timeLimit);
            questionStartTsRef.current = performance.now();
            lockedStartRef.current = null;
            setResolvedStartSec(null);
            setAudioNotice(`Embed blocked (${msg.reasonCode ?? 150}) — synced replacement track.`);
            setPartyPlayers((prev) => prev.map((p) => ({ ...p, answeredCurrent: false })));
            const playOffset = settingsRef.current.playOffset;
            engineRef.current?.preloadTrack(
              replacementQ.answer.id,
              playOffset,
              replacementQ.answer.type === 'cover',
              replacementQ.answer.duration
            );
            scheduleAudioAfterSwap(() => {
              questionStartTsRef.current = performance.now();
              setActiveAudioVideoId(replacementQ.answer.id);
              engineRef.current?.playSmartClip(
                replacementQ.answer.id,
                playOffset,
                replacementQ.answer.type === 'cover',
                CLIP_STAGES[0].sec,
                null,
                replacementQ.answer.duration
              );
            }, true);
          } else if (screenRef.current === 'playing' && idx === currentIndexRef.current + 1) {
            schedulePreload(replacementQ.answer, settingsRef.current.playOffset, 200);
          }
        }
      },
      (status) => setPartyStatus(status),
      { id: playerId, name: resolvedName, isHost: hostFlag },
      (leftIds) => {
        const leftSet = new Set(leftIds.filter((id) => id !== playerId));
        if (leftSet.size === 0) return;
        const next = partyPlayersRef.current.filter((p) => !leftSet.has(p.id));
        if (next.length !== partyPlayersRef.current.length) {
          partyPlayersRef.current = next;
          setPartyPlayers(next);
          if (hostFlag) sendRoomSnapshot(transport);
        }
      }
    );
    transportRef.current = transport;
    if (!hostFlag) {
      const sendHello = () => {
        if (welcomeReceivedRef.current || transportRef.current !== transport) return;
        transport.send({
          type: 'HELLO',
          player: { id: playerId, name: resolvedName, isHost: false },
        });
      };
      sendHello();
      helloTimersRef.current = [
        window.setTimeout(sendHello, 1100),
        window.setTimeout(sendHello, 2500),
      ];
    }
  };

  const handleCreateRoomClick = () => {
    const clean = cleanPlayerName(playerName);
    const newCode = generateRoomCode();
    if (!clean) {
      openPartyEntryModal('host', newCode, { fromInvite: false, initialName: '' });
      return;
    }
    connectParty(newCode, true, clean);
  };

  const handleJoinRoomClick = () => {
    const cleanCode = joinCodeInput.trim().toUpperCase().slice(0, 8);
    if (!cleanCode) return;
    const clean = cleanPlayerName(playerName);
    if (!clean) {
      openPartyEntryModal('join', cleanCode, { fromInvite: false, initialName: '' });
      return;
    }
    connectParty(cleanCode, false, clean);
  };

  const handleConfirmPartyEntry = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!partyEntryModal) return;
    setEntryTouched(true);
    const clean = cleanPlayerName(entryNameInput);
    if (!clean) return;
    if (partyEntryModal.mode === 'join') {
      const isDup = peekRoster.some(
        (p) => p.id !== playerId && normalizePlayerName(p.name) === normalizePlayerName(clean)
      );
      if (isDup) return;
      if (peekRoster.length >= peekMaxPlayers) return;
    }

    const targetCode = partyEntryModal.roomCode;
    const targetIsHost = partyEntryModal.mode === 'host';
    const hadSupabasePeek = Boolean(peekTransportRef.current && peekTransportRef.current.mode === 'supabase');

    peekTransportRef.current?.close();
    peekTransportRef.current = null;
    setPartyEntryModal(null);
    setEntryServerError(null);

    // Synchronously unlock YouTube Deck 0 inside this real user tap gesture (critical for iOS Safari / mobile auto-play!)
    setUserPausedLobby(false);
    const seed = lobbyTrackRef.current;
    if (seed) {
      introAudioStartedRef.current = true;
      engineRef.current?.playSmartClip(seed.id, 'vocal', seed.type === 'cover', null, null, seed.duration);
    } else {
      engineRef.current?.unlockFromGesture();
    }

    if (hadSupabasePeek) {
      window.setTimeout(() => {
        connectParty(targetCode, targetIsHost, clean);
      }, 90);
    } else {
      connectParty(targetCode, targetIsHost, clean);
    }
  };

  const startPartyGame = () => {
    if (!isHost) return;
    const built = buildQuiz();
    if (!built) return;
    setAudioPlayBlocked(false);
    setCurrentRunId(`run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    setSubmittedLbRun(null);
    clearSwapTimer();
    setIsSwapping(false);
    questionsRef.current = built.qs;
    backupPoolRef.current = built.backups;
    currentIndexRef.current = 0;
    clipStageRef.current = 0;
    isRevealedRef.current = false;
    setQuestions(built.qs);
    setBackupPool(built.backups);
    setCurrentIndex(0);
    setClipStage(0);
    setChosenId(null);
    setIsRevealed(false);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setRecords([]);
    setAudioNotice(null);
    setTimeLeft(settings.timeLimit);
    questionStartTsRef.current = performance.now();
    setPartyPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        score: 0,
        answeredCurrent: false,
        lastCorrect: undefined,
        accuracy: undefined,
        correctCount: 0,
        maxCombo: 0,
      }))
    );
    screenRef.current = 'playing';
    setScreen('playing');
    transportRef.current?.send({ type: 'START_SYNC', payload: { questions: built.qs }, settings });
    lockedStartRef.current = null;
    setResolvedStartSec(null);
    const firstAns = built.qs[0].answer;
    setActiveAudioVideoId(firstAns.id);
    engineRef.current?.playSmartClip(
      firstAns.id,
      settings.playOffset,
      firstAns.type === 'cover',
      CLIP_STAGES[0].sec,
      null,
      firstAns.duration
    );
    if (built.qs[1]) {
      schedulePreload(built.qs[1].answer, settings.playOffset, 500);
    }
  };

  const updatePartyMaxPlayers = (delta: number) => {
    const minCap = screen === 'party_room' ? Math.max(2, partyPlayers.length) : 2;
    setSettings((prev) => {
      const nextCap = Math.max(minCap, Math.min(20, prev.maxPlayers + delta));
      if (nextCap === prev.maxPlayers) return prev;
      const next = { ...prev, maxPlayers: nextCap };
      if (screen === 'party_room' && isHost && transportRef.current) {
        transportRef.current.send({ type: 'ROOM_SETTINGS', settings: next });
      }
      return next;
    });
  };

  const leaveToLobby = () => {
    // Only stop audio when aborting an active quiz; keep ambient jukebox track playing seamlessly from party_room & result!
    if (screen !== 'party_room' && screen !== 'lobby' && screen !== 'result') {
      engineRef.current?.stop();
    }
    clearHelloTimers();
    setIsRoomFull(false);
    if (transportRef.current) {
      transportRef.current.send({ type: 'LEAVE', playerId });
      transportRef.current.close();
      transportRef.current = null;
    }
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      window.history.replaceState({}, '', url.toString());
    }
    setScreen('lobby');
  };

  const finishTour = () => {
    try {
      window.localStorage.setItem(TOUR_DONE_KEY, '1');
    } catch {
      // ignore
    }
    setShowTour(false);
    if (screen === 'lobby' && lobbyTrack && !isPlaying) {
      engineRef.current?.playSmartClip(
        lobbyTrack.id,
        'vocal',
        lobbyTrack.type === 'cover',
        null,
        null,
        lobbyTrack.duration
      );
    }
  };

  const correctCount = records.filter((r) => r.isCorrect).length;
  const accuracy = records.length ? Math.round((correctCount / records.length) * 100) : 0;

  // Broadcast final score & accuracy upon entering Party Result screen so everyone's leaderboard is 100% synced
  useEffect(() => {
    if (screen !== 'result' || playMode !== 'party') return;
    setResultRightTab('standings');
    setPartyPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId
          ? { ...p, score, accuracy, correctCount, maxCombo }
          : p
      )
    );
    transportRef.current?.send({
      type: 'ANSWERED',
      playerId,
      score,
      accuracy,
      correctCount,
      maxCombo,
    });
  }, [screen, playMode, playerId, score, accuracy, correctCount, maxCombo]);

  const isPartyResult = playMode === 'party' && partyPlayers.length > 0;

  const partyStandings: PartyStandingEntry[] = useMemo(() => {
    if (!isPartyResult) return [];
    const normalized = partyPlayers.map((p) =>
      p.id === playerId
        ? { ...p, score, accuracy }
        : p
    );
    const sorted = [...normalized].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const accDiff = (b.accuracy ?? -1) - (a.accuracy ?? -1);
      if (accDiff !== 0) return accDiff;
      if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    let lastScore: number | null = null;
    let currentRank = 1;
    return sorted.map((p, idx) => {
      if (lastScore === null || p.score < lastScore) {
        currentRank = idx + 1;
        lastScore = p.score;
      }
      return {
        id: p.id,
        name: p.name,
        score: p.score,
        rank: currentRank,
        accuracy: p.accuracy,
        isHost: p.isHost,
        isSelf: p.id === playerId,
      };
    });
  }, [isPartyResult, partyPlayers, playerId, score, accuracy]);

  const myPartyStanding = useMemo(
    () => partyStandings.find((s) => s.isSelf) || null,
    [partyStandings]
  );

  const shareBaseUrl =
    typeof window !== 'undefined' && /^https?:/.test(window.location.origin) && !/127\.0\.0\.1|localhost/.test(window.location.hostname)
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://cover-jukebox.caeloradigital.com/';

  const activeFilterTag = useMemo(() => {
    const branchLabel =
      settings.branch === 'ALL'
        ? 'hololive production'
        : settings.branch === 'hololive'
          ? 'hololive'
          : 'HOLOSTARS';
    return settings.talentFilter
      ? `${branchLabel} · ${settings.talentFilter}`
      : settings.genFilter
        ? `${branchLabel} · ${settings.genFilter}`
        : branchLabel;
  }, [settings.branch, settings.genFilter, settings.talentFilter]);

  const shareTextWithoutUrl = useMemo(() => {
    const rank = getRankTitle(accuracy, t.rankTitles);
    if (isPartyResult && partyStandings.length > 0) {
      return t.shareSummaryParty({
        filterTag: activeFilterTag,
        rank: myPartyStanding?.rank ?? 1,
        totalPlayers: partyStandings.length,
        score,
        correct: correctCount,
        total: records.length,
        accuracy,
        rankTitle: rank.title,
      });
    }
    const fastestHit = records
      .filter((r) => r.isCorrect)
      .sort((a, b) => (a.responseMs ?? 999999) - (b.responseMs ?? 999999))[0];
    return t.shareSummarySolo({
      filterTag: activeFilterTag,
      score,
      correct: correctCount,
      total: records.length,
      accuracy,
      rankTitle: rank.title,
      fastestTitle: fastestHit?.question.answer.title,
    });
  }, [
    accuracy,
    activeFilterTag,
    correctCount,
    isPartyResult,
    myPartyStanding?.rank,
    partyStandings.length,
    records,
    score,
    t,
  ]);

  const shareSummaryText = `${shareTextWithoutUrl}\n${shareBaseUrl}`;

  const snsShareLinks = useMemo(
    () => ({
      line: `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
        shareBaseUrl
      )}&text=${encodeURIComponent(shareTextWithoutUrl)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        shareBaseUrl
      )}&quote=${encodeURIComponent(shareTextWithoutUrl)}`,
      x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        shareTextWithoutUrl
      )}&url=${encodeURIComponent(shareBaseUrl)}`,
      threads: `https://www.threads.net/intent/post?text=${encodeURIComponent(shareSummaryText)}`,
    }),
    [shareBaseUrl, shareSummaryText, shareTextWithoutUrl]
  );

  const buildResultCardDataUrl = async (): Promise<string | null> => {
    const cCount = records.filter((r) => r.isCorrect).length;
    const acc = records.length ? Math.round((cCount / records.length) * 100) : 0;
    const rank = getRankTitle(acc, t.rankTitles);
    const myRank = myPartyStanding?.rank ?? 1;
    const totalP = partyStandings.length;
    const cleanSelfName = cleanPlayerName(playerName) || (isHost ? 'Host' : 'Player');

    return renderResultCardDataUrl({
      lang: uiLang,
      rankTitle: rank.title,
      rankBadge: rank.badge,
      score,
      accuracy: acc,
      maxCombo,
      branchLabel: activeFilterTag,
      playUrl:
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}`
          : undefined,
      records,
      party:
        isPartyResult && totalP > 0
          ? {
              roomCode: roomCode || 'PARTY',
              playerName: cleanSelfName,
              myRank,
              totalPlayers: totalP,
              standings: partyStandings,
              subtitle: t.partyCardSubtitle(roomCode || 'PARTY', totalP),
              rankBanner: t.partyRankBanner(myRank, totalP),
              championTag: t.partyChampionTag,
              standingsTitle: t.partyCardStandingsTitle(roomCode || 'PARTY'),
              youTag: t.partyYouTag,
            }
          : undefined,
      labels: {
        totalScore: t.totalScore,
        accuracy: t.cardAccShort,
        maxCombo: t.cardComboShort,
        originalBadge: t.originalBadge,
        coverBadge: t.coverBadge,
        cardSubtitle: t.cardSubtitle,
        chamberTag: t.cardChamberTag,
        fastestBadge: t.cardFastestBadge,
        sessionPickBadge: t.cardSessionPickBadge,
        clipUnit: t.cardClipUnit,
        ptsSuffix: t.cardPtsSuffix,
        qrTitle: t.cardQrTitle,
        qrSub: t.cardQrSub,
      },
    });
  };

  const currentBoardFilters = useMemo(
    () => filtersFromGameSettings(settings, records.length > 0 ? records.length : settings.questionCount),
    [settings, records.length]
  );

  const lbAvailableGens = useMemo(() => {
    if (!catalog) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const talent of catalog.talents) {
      if (lbFilters.branch !== 'ANY' && lbFilters.branch !== 'ALL' && talent.branch !== lbFilters.branch) continue;
      if (talent.totalSongs === 0) continue;
      if (!seen.has(talent.gen)) {
        seen.add(talent.gen);
        list.push(talent.gen);
      }
    }
    return list;
  }, [catalog, lbFilters.branch]);

  const lbAvailableTalents = useMemo(() => {
    if (!catalog) return [];
    return catalog.talents.filter((talent) => {
      if (talent.totalSongs === 0) return false;
      if (lbFilters.branch !== 'ANY' && lbFilters.branch !== 'ALL' && talent.branch !== lbFilters.branch) return false;
      if (lbFilters.genFilter !== 'ANY' && lbFilters.genFilter !== '' && talent.gen !== lbFilters.genFilter) return false;
      return true;
    });
  }, [catalog, lbFilters.branch, lbFilters.genFilter]);

  const lbPickerTalents = useMemo(() => {
    const q = talentQuery.trim().toLowerCase();
    if (!q) return lbAvailableTalents;
    return lbAvailableTalents.filter(
      (talent) =>
        talent.name.toLowerCase().includes(q) ||
        talent.gen.toLowerCase().includes(q) ||
        talent.branch.toLowerCase().includes(q)
    );
  }, [lbAvailableTalents, talentQuery]);

  const lbSelectedTalentObj: CoverTalent | undefined = useMemo(
    () =>
      lbFilters.talentFilter && lbFilters.talentFilter !== 'ANY'
        ? catalog?.talents.find((item) => item.name === lbFilters.talentFilter)
        : undefined,
    [catalog, lbFilters.talentFilter]
  );

  const isViewingExactCurrentBoard = useMemo(
    () =>
      lbFilters.branch === currentBoardFilters.branch &&
      lbFilters.songType === currentBoardFilters.songType &&
      lbFilters.includeCollabs === currentBoardFilters.includeCollabs &&
      lbFilters.talentFilter === currentBoardFilters.talentFilter &&
      lbFilters.genFilter === currentBoardFilters.genFilter &&
      lbFilters.questionCount === currentBoardFilters.questionCount &&
      lbFilters.timeLimit === currentBoardFilters.timeLimit &&
      lbFilters.yearRange === currentBoardFilters.yearRange &&
      lbFilters.playOffset === currentBoardFilters.playOffset,
    [lbFilters, currentBoardFilters]
  );

  const isViewingBroadBoard = useMemo(
    () =>
      lbFilters.branch === 'ANY' &&
      lbFilters.songType === 'ANY' &&
      lbFilters.includeCollabs === 'ANY' &&
      lbFilters.talentFilter === 'ANY' &&
      lbFilters.genFilter === 'ANY' &&
      lbFilters.questionCount === 'ANY' &&
      lbFilters.timeLimit === 'ANY' &&
      lbFilters.yearRange === 'ANY' &&
      lbFilters.playOffset === 'ANY',
    [lbFilters]
  );

  const formatEntryRulesSummary = (e: {
    branch: BranchKey;
    songType: SongTypeFilter;
    includeCollabs: boolean;
    talentFilter: string;
    genFilter: string;
    questionCount: number;
    timeLimit: number | null;
    yearRange: string;
    playOffset: PlayOffsetMode;
  }) => {
    const scope = e.talentFilter
      ? `Oshi: ${e.talentFilter}`
      : e.genFilter
        ? e.genFilter
        : e.branch === 'ALL'
          ? 'hololive production'
          : e.branch;
    const typeText =
      e.songType === 'original' ? t.typeOrig : e.songType === 'cover' ? t.typeCover : t.typeAll;
    const timeText = e.timeLimit === null ? t.unlimited : `${e.timeLimit}${t.secondsUnit}`;
    const offsetText =
      e.playOffset === 'intro' ? t.offsetIntro : e.playOffset === 'verse' ? t.offsetVerse : t.offsetVocal;
    const parts = [
      scope,
      typeText,
      ...(e.includeCollabs ? [t.includeCollabsShort] : []),
      `${e.questionCount}${t.questionsUnit || 'Q'}`,
      timeText,
      e.yearRange === '2017-2026' ? t.allYears : e.yearRange,
      offsetText,
    ];
    return parts.join(' · ');
  };

  const loadLeaderboard = async (query: LeaderboardFilterQuery) => {
    setLbLoading(true);
    try {
      const res = await fetchLeaderboard(query, 50);
      setLbEntries(res.entries);
      setLbTotal(res.total);
      setLbSource(res.source);
    } finally {
      setLbLoading(false);
    }
  };

  const openLeaderboardModal = (focusRegister: boolean) => {
    setLbNameError(null);
    const savedName = cleanPlayerName(playerName) || loadSavedPlayerName();
    if (savedName && !lbNameInput.trim()) {
      setLbNameInput(savedName);
    }
    // Always open snapped to the EXACT 9-setting panel combination of the current round!
    const exactQuery = filtersFromGameSettings(
      settings,
      records.length > 0 ? records.length : settings.questionCount
    );
    setLbFilters(exactQuery);
    setShowLeaderboardModal(true);
    loadLeaderboard(exactQuery);
    if (focusRegister) {
      window.setTimeout(() => lbInputRef.current?.focus(), 80);
    }
  };

  const updateLeaderboardFilters = (patch: Partial<LeaderboardFilterQuery>) => {
    const next: LeaderboardFilterQuery = { ...lbFilters, ...patch };
    // Keep gen / talent consistent if brand changed
    if (patch.branch !== undefined && catalog) {
      if (next.genFilter !== 'ANY' && next.genFilter !== '') {
        const genOk = catalog.talents.some(
          (tl) =>
            tl.gen === next.genFilter &&
            (next.branch === 'ANY' || next.branch === 'ALL' || tl.branch === next.branch)
        );
        if (!genOk) next.genFilter = 'ANY';
      }
      if (next.talentFilter !== 'ANY' && next.talentFilter !== '') {
        const tlOk = catalog.talents.some(
          (tl) =>
            tl.name === next.talentFilter &&
            (next.branch === 'ANY' || next.branch === 'ALL' || tl.branch === next.branch)
        );
        if (!tlOk) next.talentFilter = 'ANY';
      }
    }
    if (patch.genFilter !== undefined && catalog && next.talentFilter !== 'ANY' && next.talentFilter !== '') {
      const tlOk = catalog.talents.some(
        (tl) =>
          tl.name === next.talentFilter &&
          (next.genFilter === 'ANY' || next.genFilter === '' || tl.gen === next.genFilter)
      );
      if (!tlOk) next.talentFilter = 'ANY';
    }
    setLbFilters(next);
    loadLeaderboard(next);
  };

  const handleSubmitLeaderboard = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (lbSubmitting || submittedLbRun?.runId === currentRunId) return;
    const clean = cleanPlayerName(lbNameInput);
    if (!clean) {
      setLbNameError(t.lbNameRequired);
      lbInputRef.current?.focus();
      return;
    }
    setLbNameError(null);
    setPlayerName(clean);
    savePlayerName(clean);
    setLbSubmitting(true);
    try {
      const rank = getRankTitle(accuracy, t.rankTitles);
      const fastestHit = records
        .filter((r) => r.isCorrect)
        .sort((a, b) => (a.responseMs ?? 999999) - (b.responseMs ?? 999999))[0];
      const qCount = Math.max(1, records.length);
      const res = await submitLeaderboardEntry({
        runId: currentRunId,
        playerName: clean,
        score,
        accuracy,
        correctCount,
        questionCount: qCount,
        maxCombo,
        rankBadge: rank.badge.replace(/\s*RANK/i, ''),
        rankTitle: rank.title,
        branch: settings.branch,
        songType: settings.songType,
        includeCollabs: settings.includeCollabs,
        talentFilter: settings.talentFilter,
        genFilter: settings.genFilter,
        timeLimit: settings.timeLimit,
        yearRange: settings.yearRange,
        playOffset: settings.playOffset,
        filterTag: activeFilterTag,
        mode: isPartyResult ? 'party' : 'solo',
        fastestSong: fastestHit?.question.answer.title || '',
        fastestMs: fastestHit?.responseMs ?? null,
      });
      setSubmittedLbRun({ runId: res.runId, rank: res.rank, total: res.total });
      setLbSource(res.source);
      const exactQuery = filtersFromGameSettings(settings, qCount);
      setLbFilters(exactQuery);
      await loadLeaderboard(exactQuery);
    } finally {
      setLbSubmitting(false);
    }
  };

  const handleOpenShareModal = async () => {
    setCopiedShareText(false);
    setIgShareToast(false);
    setShareCardDataUrl(null);
    setShowShareModal(true);
    setIsGeneratingShareCard(true);
    try {
      const dataUrl = await buildResultCardDataUrl();
      setShareCardDataUrl(dataUrl);
    } finally {
      setIsGeneratingShareCard(false);
    }
  };

  const handleDownloadShareCard = async () => {
    const dataUrl = shareCardDataUrl || (await buildResultCardDataUrl());
    if (!dataUrl) return;
    if (!shareCardDataUrl) setShareCardDataUrl(dataUrl);
    const myRank = myPartyStanding?.rank ?? 1;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = isPartyResult
      ? `whos-cover-party-rank${myRank}-${score}.png`
      : `whos-cover-${score}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyShareText = async () => {
    try {
      await navigator.clipboard.writeText(shareSummaryText);
      setCopiedShareText(true);
      window.setTimeout(() => setCopiedShareText(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareSummaryText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedShareText(true);
      window.setTimeout(() => setCopiedShareText(false), 2200);
    }
  };

  const handleInstagramShare = async () => {
    const imgUrl = shareCardDataUrl || (await buildResultCardDataUrl());
    if (imgUrl && !shareCardDataUrl) setShareCardDataUrl(imgUrl);

    // On mobile Safari / Android Chrome supporting Web Share Level 2 (files), attach the 1080x1350 PNG
    // directly to the OS share sheet so the player can send it straight to Instagram Stories or Feed!
    try {
      if (typeof navigator !== 'undefined' && navigator.share && imgUrl && navigator.canShare) {
        const res = await fetch(imgUrl);
        const blob = await res.blob();
        const myRank = myPartyStanding?.rank ?? 1;
        const fileName = isPartyResult
          ? `whos-cover-party-rank${myRank}-${score}.png`
          : `whos-cover-${score}.png`;
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Who's COVER?｜hololive production song challenge",
            text: shareSummaryText,
          });
          return;
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }

    // Desktop / non-file-share fallback: save PNG + copy caption + open Instagram for Stories/Feed upload
    if (imgUrl) {
      const myRank = myPartyStanding?.rank ?? 1;
      const a = document.createElement('a');
      a.href = imgUrl;
      a.download = isPartyResult
        ? `whos-cover-party-rank${myRank}-${score}.png`
        : `whos-cover-${score}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    await handleCopyShareText();
    setIgShareToast(true);
    window.setTimeout(() => setIgShareToast(false), 3800);
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const genKnobOptions = useMemo(
    () => [
      { value: '', label: t.allGroups, shortLabel: uiLang === 'ZH' ? '全部' : uiLang === 'JP' ? '全組' : uiLang === 'ID' ? 'Semua' : 'All' },
      ...availableGens.map((g) => ({
        value: g,
        label: g,
        shortLabel: g.length > 9 ? `${g.slice(0, 8)}…` : g,
      })),
    ],
    [availableGens, t.allGroups, uiLang]
  );
  const countKnobOptions = useMemo(
    () =>
      QUESTION_COUNTS.map((c) => ({
        value: String(c),
        label: `${c}${t.questionsUnit}`,
        shortLabel: `${c}${t.questionsUnit}`,
      })),
    [t.questionsUnit]
  );
  const timeKnobOptions = useMemo(
    () =>
      TIME_LIMITS.map((v) => ({
        value: v === null ? 'none' : String(v),
        label: v === null ? t.unlimited : `${v}${t.secondsUnit}`,
        shortLabel:
          v === null
            ? uiLang === 'ZH'
              ? '無限制'
              : uiLang === 'JP'
                ? '無制限'
                : uiLang === 'ID'
                  ? 'Bebas'
                  : 'None'
            : `${v}${t.secondsUnit}`,
      })),
    [t.secondsUnit, t.unlimited, uiLang]
  );
  const yearKnobOptions = useMemo(
    () =>
      YEAR_RANGES.map((y) => ({
        value: y.id,
        label: y.id === '2017-2026' ? t.allYears : y.id,
        shortLabel:
          y.id === '2017-2026'
            ? uiLang === 'ZH'
              ? '全年代'
              : uiLang === 'JP'
                ? '全年代'
                : uiLang === 'ID'
                  ? 'Semua'
                  : 'All'
            : y.id.replace('20', '').replace('-20', '-'),
      })),
    [t.allYears, uiLang]
  );
  const offsetKnobOptions = useMemo(
    () => [
      {
        value: 'vocal',
        label: t.offsetVocal,
        shortLabel: uiLang === 'ZH' ? '人聲精華' : uiLang === 'JP' ? 'サビ付近' : uiLang === 'ID' ? 'Vokal' : 'Vocal',
      },
      {
        value: 'verse',
        label: t.offsetVerse,
        shortLabel: uiLang === 'ZH' ? '主歌開口' : uiLang === 'JP' ? 'Aメロ' : uiLang === 'ID' ? 'Verse' : 'Verse',
      },
      {
        value: 'intro',
        label: t.offsetIntro,
        shortLabel: uiLang === 'ZH' ? '純前奏' : uiLang === 'JP' ? '0秒前奏' : uiLang === 'ID' ? 'Intro' : '0s Intro',
      },
    ],
    [t.offsetIntro, t.offsetVerse, t.offsetVocal, uiLang]
  );

  // Leaderboard 5-knob option banks (reuse identical Lobby rotary knobs + leading ANY stop)
  const lbGenKnobOptions = useMemo(
    () => [
      { value: 'ANY', label: t.lbFilterAny, shortLabel: t.lbFilterAny },
      {
        value: '',
        label: t.allGroups,
        shortLabel: uiLang === 'ZH' ? '全部' : uiLang === 'JP' ? '全組' : uiLang === 'ID' ? 'Semua' : 'All',
      },
      ...lbAvailableGens.map((g) => ({
        value: g,
        label: g,
        shortLabel: g.length > 9 ? `${g.slice(0, 8)}…` : g,
      })),
    ],
    [lbAvailableGens, t.allGroups, t.lbFilterAny, uiLang]
  );
  const lbCountKnobOptions = useMemo(() => {
    const extra =
      typeof lbFilters.questionCount === 'number' &&
      lbFilters.questionCount > 0 &&
      !QUESTION_COUNTS.includes(lbFilters.questionCount)
        ? [lbFilters.questionCount]
        : [];
    const counts = [...extra, ...QUESTION_COUNTS].sort((a, b) => a - b);
    return [
      { value: 'ANY', label: t.lbFilterAny, shortLabel: t.lbFilterAny },
      ...counts.map((c) => ({
        value: String(c),
        label: `${c}${t.questionsUnit}`,
        shortLabel: `${c}${t.questionsUnit}`,
      })),
    ];
  }, [lbFilters.questionCount, t.lbFilterAny, t.questionsUnit]);
  const lbTimeKnobOptions = useMemo(
    () => [
      { value: 'ANY', label: t.lbFilterAny, shortLabel: t.lbFilterAny },
      ...TIME_LIMITS.map((v) => ({
        value: v === null ? '0' : String(v),
        label: v === null ? t.unlimited : `${v}${t.secondsUnit}`,
        shortLabel:
          v === null
            ? uiLang === 'ZH'
              ? '無限制'
              : uiLang === 'JP'
                ? '無制限'
                : uiLang === 'ID'
                  ? 'Bebas'
                  : 'None'
            : `${v}${t.secondsUnit}`,
      })),
    ],
    [t.lbFilterAny, t.secondsUnit, t.unlimited, uiLang]
  );
  const lbYearKnobOptions = useMemo(
    () => [{ value: 'ANY', label: t.lbFilterAny, shortLabel: t.lbFilterAny }, ...yearKnobOptions],
    [t.lbFilterAny, yearKnobOptions]
  );
  const lbOffsetKnobOptions = useMemo(
    () => [{ value: 'ANY', label: t.lbFilterAny, shortLabel: t.lbFilterAny }, ...offsetKnobOptions],
    [offsetKnobOptions, t.lbFilterAny]
  );

  // Active featured song & mechanical jukebox playback state for Upper Marquee & Anatomy Changer
  const activeHeroSong: CoverSong | null =
    screen === 'playing' && currentQuestion
      ? isRevealed
        ? currentQuestion.answer
        : null
      : lobbyTrack;
  const activeHeroIsMystery = screen === 'playing' && !isRevealed;

  // Deterministic slice of catalog covers to whirl past on the 6-facet 3D slot-machine reels
  const reelNeighbors = useMemo(() => {
    if (!catalog?.songs?.length) return [];
    const solo = catalog.songs.filter((s) => !s.isCollab);
    const step = Math.max(1, Math.floor(solo.length / 18));
    const out: CoverSong[] = [];
    for (let i = 0; i < solo.length && out.length < 18; i += step) {
      out.push(solo[i]);
    }
    return out;
  }, [catalog]);

  // Visual & transport playback state: reflect REAL audio state so mobile browsers never falsely show PAUSE
  // (which previously forced users to tap PAUSE then PLAY to get sound when autoplay was blocked!).
  const isAmbientJukebox = screen === 'lobby' || screen === 'party_room' || screen === 'result';
  const lobbyAudioActive = isPlaying || isBuffering;
  const visualPlaying = isAmbientJukebox
    ? isPlaying && !userPausedLobby && Boolean(lobbyTrack) && !isSwapping
    : (isPlaying || isBuffering) && !isSwapping;
  // Changer-specific playback target: decoupled from isSwapping so rAF swap completion NEVER races
  // with setTimeout and NEVER lifts/bounces the tonearm back up right after Stage 7 ENGAGE!
  const changerPlaying = isAmbientJukebox
    ? !userPausedLobby && Boolean(lobbyTrack) && (isPlaying || isBuffering || isSwapping)
    : isPlaying || isBuffering || isSwapping;
  const autoplayBlocked =
    isAmbientJukebox &&
    Boolean(lobbyTrack) &&
    !isPlaying &&
    !isBuffering &&
    !userPausedLobby &&
    !isSwapping;

  const activeVinylKey =
    screen === 'playing' && currentQuestion
      ? `quiz-${currentIndex}-${currentQuestion.answer.id}`
      : lobbyTrack?.id || 'lobby-init';

  const handleToggleLobbyPlay = () => {
    if (!activeHeroSong) return;
    if (isAmbientJukebox) {
      if (lobbyAudioActive) {
        setUserPausedLobby(true);
        engineRef.current?.pause();
      } else {
        setUserPausedLobby(false);
        engineRef.current?.playSmartClip(
          activeHeroSong.id,
          'vocal',
          activeHeroSong.type === 'cover',
          null,
          null,
          activeHeroSong.duration
        );
      }
      return;
    }
    if (isPlaying) {
      engineRef.current?.pause();
    } else {
      engineRef.current?.playSmartClip(
        activeHeroSong.id,
        'vocal',
        activeHeroSong.type === 'cover',
        null,
        null,
        activeHeroSong.duration
      );
    }
  };

  const handlePauseOrPlayButton = () => {
    handleToggleLobbyPlay();
  };

  const handleUnlockLobbyAudio = () => {
    if (!lobbyTrack) return;
    setUserPausedLobby(false);
    engineRef.current?.playSmartClip(
      lobbyTrack.id,
      'vocal',
      lobbyTrack.type === 'cover',
      null,
      null,
      lobbyTrack.duration
    );
  };

  return (
    <div className="studio-stage flex flex-col items-center justify-start lg:justify-center px-2.5 sm:px-4 py-2 sm:py-2 overflow-x-clip">
      {/* Caelora Digital (曜映數位) Intro Logo Splash — plays on page load, muted-fallback + CNC skip key */}
      {showIntro && (
        <div
          onClick={() => {
            if (introVideoRef.current && introVideoRef.current.muted) {
              introVideoRef.current.muted = false;
            }
          }}
          className={`fixed inset-0 z-[100] bg-black flex items-center justify-center transition-opacity duration-500 ${
            introFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <video
            ref={introVideoRef}
            src="/intro-logo.mp4"
            autoPlay
            playsInline
            preload="auto"
            onEnded={dismissIntro}
            onError={dismissIntro}
            className="w-full h-full object-contain"
          />
          <div className="fixed bottom-5 right-5 z-[101] hw-key-slot">
            <button
              type="button"
              data-audio-self-handled="1"
              onClick={(e) => {
                e.stopPropagation();
                introVideoRef.current?.pause();
                const track = lobbyTrackRef.current;
                if (track && screenRef.current === 'lobby') {
                  introAudioStartedRef.current = true;
                  setUserPausedLobby(false);
                  engineRef.current?.playSmartClip(
                    track.id,
                    'vocal',
                    track.type === 'cover',
                    null,
                    null,
                    track.duration
                  );
                } else {
                  engineRef.current?.unlockFromGesture(track?.id, undefined, track?.duration);
                }
                dismissIntro();
              }}
              className="hw-key px-3.5 py-1.5 rounded-[5px] text-xs font-black tracking-wide cursor-pointer"
            >
              {t.introSkip}
            </button>
          </div>
        </div>
      )}

      {/* In-Viewport 1×1 Clipped Invisible YouTube IFrame Player (inner 200×200 satisfies YT API, 1×1 clip prevents any visual leak while staying inside viewport for iOS Safari!) */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 right-0 w-[1px] h-[1px] opacity-[0.01] pointer-events-none overflow-hidden"
      >
        <div id="yt-hidden-player" className="w-[200px] h-[200px]" />
      </div>

      {/* ==================== DETACHED TOP-LEFT & TOP-RIGHT CORNER HEADER (Centered on Mobile, Split on Desktop) ==================== */}
      <header className="w-full max-w-[1180px] flex flex-col md:flex-row md:flex-wrap items-center justify-center md:justify-between gap-2 px-1 sm:px-2 mb-2 z-30">
        {/* Mobile: Centered | Desktop (md+): Top-Left */}
        <button
          onClick={leaveToLobby}
          className="flex items-center justify-center group cursor-pointer shrink-0 overflow-visible"
          title="Who's COVER?｜hololive production song challenge"
          aria-label="Who's COVER?"
        >
          <img
            src="/brand/whos-cover-header-logo.svg?v=2"
            alt="Who's COVER?"
            className="h-[46px] sm:h-[54px] w-auto object-contain transition-transform duration-150 group-hover:scale-[1.03]"
          />
        </button>

        {/* Mobile: Centered | Desktop (md+): Top-Right CNC Brushed-Aluminum Auxiliary Control Panel */}
        <div className="cnc-faceplate flex flex-wrap items-center justify-center md:justify-end gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 !rounded-[10px]">
          <span aria-hidden="true" className="pointer-events-none absolute top-[4px] left-[4px] w-[4px] h-[4px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
          <span aria-hidden="true" className="pointer-events-none absolute top-[4px] right-[4px] w-[4px] h-[4px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-[4px] left-[4px] w-[4px] h-[4px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-[4px] right-[4px] w-[4px] h-[4px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />

          {/* Recessed Dark-Glass LED Language Switcher Window (ZH | EN | JP | ID) */}
          <div
            className="inline-flex items-center px-2.5 py-1 rounded-[6px] bg-gradient-to-b from-[#0b1322] via-[#111e33] to-[#0b1424] border border-slate-700/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.62)]"
            role="group"
            aria-label="Language"
          >
            <span
              aria-hidden="true"
              className="w-[5px] h-[5px] rounded-full bg-[#38e2ff] shadow-[0_0_6px_#38e2ff] mr-2 shrink-0"
            />
            {UI_LANGS.map((l, idx) => {
              const active = uiLang === l.code;
              return (
                <React.Fragment key={l.code}>
                  {idx > 0 && (
                    <span className="mx-1 sm:mx-1.5 text-[10px] text-slate-500/80 select-none">|</span>
                  )}
                  <button
                    onClick={() => setUiLang(l.code)}
                    className={`text-[11px] sm:text-[12px] font-mono font-black tracking-wider transition cursor-pointer ${
                      active
                        ? 'text-[#4ce4ff] drop-shadow-[0_0_8px_rgba(56,220,255,0.9)]'
                        : 'text-slate-300/80 hover:text-white'
                    }`}
                  >
                    {l.label}
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          {/* Vertical CNC Machined Parting Groove */}
          <span
            aria-hidden="true"
            className="hidden sm:block w-[2px] h-[22px] rounded-full bg-gradient-to-r from-slate-900/70 via-slate-900/70 to-white/55 shrink-0"
          />

          {/* 2 Chamfered Recessed-Slot Brushed-Chrome Physical Utility Keys (Guide + About) */}
          <div className="flex items-center gap-1.5">
            <div className="hw-key-slot">
              <button
                onClick={() => {
                  if (screen !== 'lobby') {
                    leaveToLobby();
                  }
                  setTourStep(0);
                  setShowTour(true);
                }}
                className="hw-key px-2.5 sm:px-3.5 py-1 rounded-[5px] text-[11px] sm:text-[12.5px] font-black whitespace-nowrap cursor-pointer"
              >
                {t.guide}
              </button>
            </div>
            <div className="hw-key-slot">
              <button
                onClick={() => setShowAbout(true)}
                className="hw-key px-2.5 sm:px-3.5 py-1 rounded-[5px] text-[11px] sm:text-[12.5px] font-black whitespace-nowrap cursor-pointer"
              >
                {t.about}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ==================== RESPONSIVE AUDIO-REACTIVE NEON ARCH JUKEBOX CABINET ==================== */}
      <main
        className="w-full"
        data-screen={screen}
        data-question-index={currentIndex}
        data-question-answer-id={currentQuestion?.answer.id || ''}
        data-active-audio-id={activeAudioVideoId}
      >
        <AudioReactiveArch isPlaying={visualPlaying}>
          {/* Mobile (< lg): Swap Vinyl Changer (order-1) above Song Marquee (order-3) so Cover + Countdown sit directly above A–D Options in one screen! Desktop (lg+): unchanged 2-tier layout. */}
          <div className="flex flex-col gap-2.5 lg:block">
          {/* ---------- TIER 1: HUGE UPPER PROMOTIONAL SONG MARQUEE (Slot-Machine Cover Drum + Chrome Title-Strip Reel + Keys + Spectrum) ---------- */}
          <section
            data-tour="marquee"
            className="relative order-3 lg:order-none scroll-mt-2 grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3 items-stretch"
          >
            {/* Left 7 cols (Desktop) / Full width (Mobile): BIG Geared Slot-Machine Cylindrical MV Cover Drum */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              {!catalog && !catalogError ? (
                <div className="w-full aspect-[16/9] max-h-[224px] rounded-[12px] bg-slate-950/80 border border-slate-600/50 flex flex-col items-center justify-center text-sky-200">
                  <Disc3 className="w-9 h-9 animate-spin mb-2" />
                  <span className="text-sm font-bold">Loading COVER Catalog…</span>
                </div>
              ) : catalogError ? (
                <div className="w-full aspect-[16/9] max-h-[224px] rounded-[12px] bg-slate-950/80 border border-rose-500/40 flex flex-col items-center justify-center text-rose-300 p-4 text-center">
                  <AlertCircle className="w-8 h-8 mb-2" />
                  <span className="text-sm font-bold">{catalogError}</span>
                </div>
              ) : (
                <MechanicalCoverDrum
                  song={activeHeroSong}
                  reelNeighbors={reelNeighbors}
                  mysteryMode={activeHeroIsMystery}
                  mysteryLabel={
                    isBuffering
                      ? t.bufferingAudio
                      : isPlaying
                        ? t.playingStage(`${CLIP_STAGES[clipStage].sec}s`)
                        : t.readyStage(`${CLIP_STAGES[clipStage].sec}s`)
                  }
                  mysterySub={
                    resolvedStartSec !== null && settings.playOffset !== 'intro'
                      ? `${t.vocalPos(formatTimestamp(resolvedStartSec))} · ${t.ptsForCorrect(CLIP_STAGES[clipStage].points)}`
                      : t.ptsForCorrect(CLIP_STAGES[clipStage].points)
                  }
                  onUnlockAudio={autoplayBlocked ? handleUnlockLobbyAudio : undefined}
                />
              )}
            </div>

            {/* Right 5 cols (Desktop) / Full width (Mobile): Flip Countdown Clock (Quiz Guessing) OR Seeburg Title-Strip Reel + Chrome Controls + Beat-Synced Spectrum Monitor */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-2 relative">
              {/* 1. Full-Width Mechanical Split-Flap Countdown during active Quiz guessing (附圖1!) OR Bone-Parchment Title-Strip Roller */}
              {activeHeroIsMystery && currentQuestion ? (
                <FlipCountdownClock timeLeft={timeLeft} />
              ) : (
                <MechanicalPaperTicket
                  song={activeHeroSong}
                  reelNeighbors={reelNeighbors}
                  badgeText={
                    activeHeroSong
                      ? activeHeroSong.type === 'original'
                        ? t.originalBadge
                        : t.coverBadge
                      : ''
                  }
                  originalBadge={t.originalBadge}
                  coverBadge={t.coverBadge}
                />
              )}

              {/* 2. Physical Machined Chrome Controls (Lobby: PLAY/PAUSE + NEXT | Gameplay Guessing: Replay / Extend / Skip) */}
              {screen === 'playing' && currentQuestion && !isRevealed ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="hw-key-slot min-w-0">
                    <button
                      onClick={() =>
                        isPlaying ? engineRef.current?.pause() : playCurrentClip(clipStage, false)
                      }
                      className={`w-full px-1.5 py-1.5 rounded-[5px] text-[10.5px] sm:text-[11px] font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer ${
                        audioPlayBlocked && !isPlaying
                          ? 'brand-glass-key brand-glass-cyan-active animate-pulse'
                          : 'hw-key'
                      }`}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <Play className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{isPlaying ? t.pauseTrack : t.replayClip}</span>
                    </button>
                  </div>
                  <div className="hw-key-slot min-w-0">
                    <button
                      onClick={handleExtendClip}
                      disabled={clipStage >= CLIP_STAGES.length - 1}
                      className="brand-glass-key brand-glass-indigo-active w-full px-1.5 py-1.5 rounded-[5px] text-[10.5px] sm:text-[11px] font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer disabled:opacity-45"
                    >
                      <FastForward className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {clipStage < CLIP_STAGES.length - 1
                          ? `+${CLIP_STAGES[clipStage + 1].sec}s`
                          : t.maxClipReached}
                      </span>
                    </button>
                  </div>
                  <div className="hw-key-slot min-w-0">
                    <button
                      onClick={() => handleAnswer(null)}
                      className="hw-key w-full px-1.5 py-1.5 rounded-[5px] text-[10.5px] sm:text-[11px] font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {uiLang === 'EN' ? 'Skip' : uiLang === 'JP' ? '正解' : uiLang === 'ID' ? 'Lewati' : '揭曉'}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div className="hw-key-slot">
                    <button
                      type="button"
                      data-audio-self-handled="1"
                      onClick={handlePauseOrPlayButton}
                      disabled={!activeHeroSong}
                      className={`w-full py-1.5 sm:py-2 rounded-[5px] text-[12px] sm:text-[13px] font-black tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 ${
                        autoplayBlocked
                          ? 'brand-glass-key brand-glass-cyan-active'
                          : 'hw-key'
                      }`}
                    >
                      {(isAmbientJukebox ? lobbyAudioActive && !isSwapping : isPlaying) ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      {(isAmbientJukebox ? lobbyAudioActive && !isSwapping : isPlaying) ? 'PAUSE' : 'PLAY'}
                    </button>
                  </div>
                  <div className="hw-key-slot">
                    <button
                      type="button"
                      data-audio-self-handled="1"
                      onClick={() =>
                        screen === 'playing'
                          ? handleNextQuestion()
                          : catalog && spinRandomLobbyTrack(catalog, true)
                      }
                      disabled={
                        (screen !== 'playing' && (!catalog || isSwapping)) ||
                        (screen === 'playing' && playMode === 'party' && !isHost)
                      }
                      className="hw-key w-full py-1.5 sm:py-2 rounded-[5px] text-[12px] sm:text-[13px] font-black tracking-wider flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      NEXT
                    </button>
                  </div>
                </div>
              )}

              {/* 3. Beat-Synced 60fps HiDPI Canvas LED Spectrum Monitor (附圖2: synced with side arch pulse!) */}
              <BeatSpectrumMonitor
                song={activeHeroSong}
                isPlaying={visualPlaying}
                youtubeLabel={t.youtubeMv}
              />

              {audioPlayBlocked && screen === 'playing' && !isRevealed ? (
                <button
                  type="button"
                  onClick={() => playCurrentClip(clipStage, false)}
                  className="w-full text-[11px] font-black text-[#06182c] bg-gradient-to-r from-[#5ce1ff] to-[#8ea4ff] border border-white/60 px-2.5 py-1.5 rounded-md text-center inline-flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(56,226,255,0.45)] cursor-pointer animate-pulse"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.autoplayBlockedTapHint}</span>
                </button>
              ) : audioNotice && screen === 'playing' ? (
                <div className="text-[10px] text-sky-200 bg-slate-950/90 border border-sky-400/30 px-2.5 py-1 rounded-md text-center">
                  {audioNotice}
                </div>
              ) : null}
            </div>
          </section>

          {/* Horizontal Brushed-Chrome Structural Divider Rail */}
          <div className="order-2 lg:order-none chrome-structural-rail h-[5px] sm:h-[6px] w-full rounded-full lg:my-2" />

          {/* ---------- TIER 2: LOWER DUAL-BAY CHASSIS (Locked Exact Desktop Height across Lobby / Party / Quiz / Result!) ---------- */}
          <section className="contents lg:grid lg:grid-cols-12 lg:gap-3 lg:items-stretch lg:h-[308px]">
            {/* LOWER-LEFT (6 cols): 100% Full-Bleed Vertical Play Mechanism Theatre (or Analog CNC Party QR / CNC Result Plaque) */}
            <div data-tour="changer" className="order-1 lg:order-none lg:col-span-6 flex flex-col min-h-0 lg:h-full">
              {screen === 'party_room' ? (
                <div className="cnc-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />

                  <div className="px-3.5 py-2 flex items-center justify-between shrink-0">
                    <span className="text-[11px] font-black tracking-widest text-[#142033] uppercase drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
                      {t.partyRoomTitle}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#0c1524] border border-slate-700/90 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.5)] text-[10px] font-mono font-bold text-[#7ee8ff] uppercase">
                      <span className="w-[6px] h-[6px] rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                      {isSupabaseConfigured() ? 'SYNC LINK' : 'LOCAL BUS'}
                    </span>
                  </div>
                  <div className="cnc-groove shrink-0" />

                  <div className="flex-1 px-3 py-2 flex flex-col items-center justify-center gap-2 min-h-0">
                    <div className="mech-stat-flap px-5 py-1 rounded-[7px]">
                      <span className="relative z-10 text-2xl font-black font-mono tracking-[0.22em] text-[#5ce1ff]">
                        {roomCode}
                      </span>
                    </div>
                    {qrDataUrl && (
                      <div className="relative p-2 rounded-[8px] bg-gradient-to-b from-[#233044] to-[#111a28] border border-slate-600/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85),0_4px_12px_rgba(0,0,0,0.45)]">
                        <span aria-hidden="true" className="absolute top-1 left-1 w-[4px] h-[4px] rounded-full bg-slate-400 border border-slate-950" />
                        <span aria-hidden="true" className="absolute top-1 right-1 w-[4px] h-[4px] rounded-full bg-slate-400 border border-slate-950" />
                        <span aria-hidden="true" className="absolute bottom-1 left-1 w-[4px] h-[4px] rounded-full bg-slate-400 border border-slate-950" />
                        <span aria-hidden="true" className="absolute bottom-1 right-1 w-[4px] h-[4px] rounded-full bg-slate-400 border border-slate-950" />
                        <div className="p-1 rounded-[4px] bg-[#f5f3ee] border border-slate-800/70">
                          <img src={qrDataUrl} alt="Party QR Code" className="w-[108px] h-[108px] block" />
                        </div>
                      </div>
                    )}
                    <div className="hw-key-slot max-w-full">
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            `${window.location.origin}${window.location.pathname}?room=${roomCode}`
                          );
                          setCopiedLink(true);
                          setTimeout(() => setCopiedLink(false), 1800);
                        }}
                        className="hw-key px-3.5 py-1 rounded-[5px] text-xs font-black inline-flex items-center justify-center gap-1.5 max-w-full cursor-pointer"
                      >
                        {copiedLink ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">{copiedLink ? t.copied : t.copyLink}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : screen === 'result' ? (
                /* 附圖8: Analog CNC Brushed-Aluminum Result Rank Plaque matching Lobby hardware! */
                <div className="cnc-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />

                  {/* ZONE 1: Recessed Dark-Glass 45 RPM Vinyl Rank Showcase + Leaderboard Register & View Controls */}
                  <div className="px-3 pt-2.5 pb-2">
                    <div className="rounded-[8px] bg-gradient-to-b from-[#0b1526] via-[#0f1d33] to-[#08101e] border border-slate-600/80 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.6)] px-3 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {/* Multi-Groove Machined 45 RPM Vinyl Rank Disc (Clean C / S / A / #1 Disc Only!) */}
                        <div
                          className={`relative w-[54px] h-[54px] sm:w-[58px] sm:h-[58px] rounded-full bg-[#080e18] border-2 shadow-[0_4px_12px_rgba(0,0,0,0.9),inset_0_0_0_2px_#1e293b] flex items-center justify-center shrink-0 vinyl-spinning ${
                            isPartyResult && myPartyStanding?.rank === 1
                              ? 'border-[#d6be86]'
                              : 'border-[#8fa2ba]'
                          }`}
                        >
                          <div className="absolute inset-[4px] rounded-full border border-slate-300/20" />
                          <div className="absolute inset-[8px] rounded-full border border-slate-300/18" />
                          <div className="absolute inset-[12px] rounded-full border border-slate-300/15" />
                          <div
                            className={`w-[28px] h-[28px] rounded-full border shadow-inner flex items-center justify-center ${
                              isPartyResult && myPartyStanding?.rank === 1
                                ? 'bg-gradient-to-br from-[#f2dfae] to-[#a98b4e] border-[#fff6dd]'
                                : 'bg-gradient-to-br from-[#27c7ff] to-[#4f6bff] border-[#dce6f2]'
                            }`}
                          >
                            <span
                              className={`font-black leading-none ${
                                isPartyResult && myPartyStanding && myPartyStanding.rank >= 10
                                  ? 'text-[9.5px]'
                                  : 'text-[11px]'
                              } ${
                                isPartyResult && myPartyStanding?.rank === 1
                                  ? 'text-[#1c1406]'
                                  : 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]'
                              }`}
                            >
                              {isPartyResult && myPartyStanding
                                ? `#${myPartyStanding.rank}`
                                : getRankTitle(accuracy, t.rankTitles).badge.replace(/\s*RANK/i, '')}
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0 flex-1 text-left">
                          {isPartyResult && myPartyStanding?.rank === 1 && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-[1px] mb-0.5 rounded-[4px] bg-[#2a2110] border border-[#d6be86]/70 text-[#f3dfa8] text-[9.5px] font-black">
                              <Crown className="w-2.5 h-2.5" />
                              {t.partyChampionTag}
                            </span>
                          )}
                          <h2 className="text-base sm:text-[17px] font-black text-[#f4f7fb] leading-tight truncate">
                            {isPartyResult
                              ? `${cleanPlayerName(playerName) || 'Player'} · ${getRankTitle(accuracy, t.rankTitles).title}`
                              : getRankTitle(accuracy, t.rankTitles).title}
                          </h2>
                          <div className="text-[10.5px] font-mono font-bold text-sky-300/75 truncate mt-0.5">
                            {activeFilterTag}
                          </div>
                        </div>
                      </div>

                      {/* Right Side: Register Score & View Leaderboard Hardware Keys */}
                      <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-1.5 shrink-0">
                        <div className="hw-key-slot">
                          <button
                            type="button"
                            onClick={() => openLeaderboardModal(submittedLbRun?.runId !== currentRunId)}
                            className={`w-full sm:w-auto px-2.5 py-1.5 rounded-[5px] text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                              submittedLbRun?.runId === currentRunId
                                ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/60'
                                : 'brand-glass-key brand-glass-cyan-active'
                            }`}
                          >
                            {submittedLbRun?.runId === currentRunId ? (
                              <>
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>#{submittedLbRun.rank}</span>
                              </>
                            ) : (
                              <>
                                <Award className="w-3.5 h-3.5 shrink-0" />
                                <span>{t.lbSubmitBtn}</span>
                              </>
                            )}
                          </button>
                        </div>
                        <div className="hw-key-slot">
                          <button
                            type="button"
                            onClick={() => openLeaderboardModal(false)}
                            className="hw-key w-full sm:w-auto px-2.5 py-1.5 rounded-[5px] text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Trophy className="w-3.5 h-3.5 text-[#0369a1] shrink-0" />
                            <span>{t.lbViewBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="cnc-groove" />

                  {/* ZONE 2: 3 Mechanical Split-Flap Digit Stat Meters */}
                  <div className="px-3 py-2 grid grid-cols-3 gap-2">
                    {[
                      { label: t.totalScore, val: score.toLocaleString(), tone: 'text-white' },
                      { label: t.accuracy, val: `${accuracy}%`, tone: 'text-[#5eeeff]' },
                      { label: t.maxCombo, val: String(maxCombo), tone: 'text-[#a5b4fc]' },
                    ].map((st) => (
                      <div key={st.label} className="flex flex-col gap-1">
                        <span className="text-[10px] font-extrabold text-[#162234] text-center leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
                          {st.label}
                        </span>
                        <div className="mech-stat-flap rounded-[7px] py-2.5 px-1.5 text-center">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-[2px] top-1/2 -translate-y-1/2 w-[3px] h-[7px] rounded-[1px] bg-slate-300/80 z-20"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute right-[2px] top-1/2 -translate-y-1/2 w-[3px] h-[7px] rounded-[1px] bg-slate-300/80 z-20"
                          />
                          <span
                            className={`relative z-10 font-mono text-lg sm:text-xl font-black tabular-nums leading-none ${st.tone}`}
                          >
                            {st.val}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="cnc-groove" />

                  {/* ZONE 3: Recessed Radiant SNS Share Push-Bar + 2 Chamfered Chrome Hardware Keys */}
                  <div className="px-3 py-2 space-y-2">
                    <div className="start-bezel-well w-full h-[42px]">
                      <button
                        type="button"
                        onClick={handleOpenShareModal}
                        className="start-glass-bar w-full h-full px-3 rounded-[6px] text-xs sm:text-[13px] font-black tracking-wide inline-flex items-center justify-center gap-1.5 min-w-0 cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 relative z-10 shrink-0" />
                        <span className="relative z-10 truncate">
                          {isPartyResult ? t.partyShareCard : t.shareCard}
                        </span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="hw-key-slot min-w-0">
                        <button
                          onClick={playMode === 'party' ? startPartyGame : startSoloGame}
                          disabled={playMode === 'party' && !isHost}
                          className="hw-key w-full px-2 py-1.5 rounded-[5px] text-[11px] sm:text-xs font-black inline-flex items-center justify-center gap-1 min-w-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {playMode === 'party' && !isHost ? t.waitingHost : t.playAgain}
                          </span>
                        </button>
                      </div>
                      <div className="hw-key-slot min-w-0">
                        <button
                          onClick={leaveToLobby}
                          className="hw-key w-full px-2 py-1.5 rounded-[5px] text-[11px] sm:text-xs font-black inline-flex items-center justify-center min-w-0 cursor-pointer"
                        >
                          <span className="truncate">{t.backLobby}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <AnatomyVinylChanger
                  trackKey={activeVinylKey}
                  isPlaying={changerPlaying}
                  isStarsTheme={settings.branch === 'HOLOSTARS'}
                  onUnlockAudio={autoplayBlocked ? handleUnlockLobbyAudio : undefined}
                  onSwapSettled={flushSwapPlayback}
                />
              )}
            </div>

            {/* LOWER-RIGHT (6 cols): Unified Mid-Tone CNC Brushed-Aluminum Control Console */}
            <div className="order-4 lg:order-none lg:col-span-6 flex flex-col min-h-0 lg:h-full">
              {/* LOBBY: 4 CNC-Grooved Hardware Zones */}
              {screen === 'lobby' && (
                <div className="cnc-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
                  {/* 4 Machined Corner Micro-Screws */}
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />

                  {/* ZONE 1: Hex-Nut Solo/Party Toggle Bats + 3 Backlit Translucent Acrylic Brand Keys */}
                  <div
                    data-tour="mode-brand"
                    className="px-2 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-2"
                  >
                    <VerticalTogglePair
                      soloLabel="Solo"
                      partyLabel="Party"
                      isParty={playMode === 'party'}
                      onSelect={(p) => setPlayMode(p ? 'party' : 'solo')}
                    />
                    {/* 附圖1: 3 Backlit Translucent Acrylic Brand Keys with Official Brand Icons */}
                    <div className="glass-key-tray flex-1 rounded-[7px] p-[3px] sm:p-[3.5px] grid grid-cols-3 gap-[3px] sm:gap-[4px] h-[54px] sm:h-[52px]">
                      {(
                        [
                          {
                            key: 'ALL' as BranchKey,
                            line1: 'hololive',
                            line2: 'production',
                            tone: 'cyan',
                            icon: '/brand/icon-holopro.svg',
                            alt: 'hololive production',
                          },
                          {
                            key: 'hololive' as BranchKey,
                            line1: 'hololive',
                            line2: '',
                            tone: 'cyan',
                            icon: '/brand/icon-hololive.svg',
                            alt: 'hololive',
                          },
                          {
                            key: 'HOLOSTARS' as BranchKey,
                            line1: 'HOLOSTARS',
                            line2: '',
                            tone: 'indigo',
                            icon: '/brand/icon-holostars.svg',
                            alt: 'HOLOSTARS',
                          },
                        ] as const
                      ).map((b) => {
                        const active = settings.branch === b.key;
                        const cls =
                          b.tone === 'indigo'
                            ? active
                              ? 'brand-glass-indigo-active'
                              : 'brand-glass-indigo-idle'
                            : active
                              ? 'brand-glass-cyan-active'
                              : 'brand-glass-cyan-idle';
                        return (
                          <button
                            key={b.key}
                            onClick={() =>
                              setSettings((s) => ({
                                ...s,
                                branch: b.key,
                                genFilter: '',
                                talentFilter: '',
                              }))
                            }
                            className={`brand-glass-key ${cls} px-0.5 sm:px-1.5 flex flex-col sm:flex-row items-center justify-center gap-[2px] sm:gap-1.5 leading-none cursor-pointer`}
                          >
                            <span className="relative z-10 w-[16px] h-[16px] sm:w-[22px] sm:h-[22px] rounded-[4px] bg-white/94 p-[2px] shadow-[0_1px_2.5px_rgba(6,20,42,0.42)] flex items-center justify-center shrink-0">
                              <img
                                src={b.icon}
                                alt={b.alt}
                                className="w-full h-full object-contain"
                                draggable={false}
                              />
                            </span>
                            <span className="relative z-10 flex flex-col items-center sm:items-start text-center sm:text-left min-w-0">
                              <span className="text-[8.5px] sm:text-[11px] font-black tracking-tighter sm:tracking-tight leading-none whitespace-nowrap">
                                {b.line1}
                              </span>
                              {b.line2 && (
                                <span className="text-[6.8px] sm:text-[8.5px] font-extrabold opacity-90 leading-none mt-[1px] whitespace-nowrap">
                                  {b.line2}
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="cnc-groove" />

                  {/* ZONE 2: Horizontal Grooved Slider + Integrated Localized Collab Round LED Button + Dual-Chamber Oshi Selector */}
                  <div
                    data-tour="filters"
                    className="px-2.5 sm:px-3.5 py-1.5 grid grid-cols-12 gap-1.5 sm:gap-2 items-center"
                  >
                    <div className="col-span-4 sm:col-span-5">
                      <HorizontalSlotSlider
                        leftLabel="Original"
                        midLabel="All"
                        rightLabel="Cover"
                        value={settings.songType}
                        onChange={(val) => setSettings((s) => ({ ...s, songType: val }))}
                      />
                    </div>
                    <div className="col-span-3 flex items-center justify-center">
                      <IntegratedCollabButton
                        label={t.includeCollabsShort}
                        title={t.includeCollabs}
                        checked={settings.includeCollabs}
                        onToggle={() =>
                          setSettings((s) => ({ ...s, includeCollabs: !s.includeCollabs }))
                        }
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-4 flex flex-col gap-1 min-w-0">
                      <span className="text-[10px] sm:text-[10.5px] font-bold text-[#141f30] leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
                        Oshi
                      </span>
                      <button
                        onClick={() => {
                          setTalentPickerTarget('lobby');
                          setTalentQuery('');
                          setShowTalentPicker(true);
                        }}
                        className="cnc-oshi-slot h-[29px] rounded-[5px] p-[2.5px] flex items-center gap-[3px] cursor-pointer min-w-0 hover:brightness-105 transition"
                      >
                        <span className="w-[23px] h-[23px] rounded-[3px] bg-gradient-to-b from-[#556173] to-[#7c8899] border border-slate-800/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.5)] flex items-center justify-center shrink-0">
                          {selectedTalentObj ? (
                            <span className="text-[12px] leading-none">{selectedTalentObj.emoji}</span>
                          ) : (
                            <svg
                              viewBox="0 0 20 20"
                              className="w-3.5 h-3.5 text-[#1b2636] fill-current drop-shadow-[0_1px_0_rgba(255,255,255,0.28)]"
                            >
                              <circle cx="10" cy="6.5" r="3.3" />
                              <path d="M3.8 16.8c0-3.3 2.8-5.4 6.2-5.4s6.2 2.1 6.2 5.4H3.8z" />
                            </svg>
                          )}
                        </span>
                        <span className="flex-1 h-[23px] rounded-[3px] bg-gradient-to-b from-[#8b97a7] to-[#a7b3c2] border border-slate-700/55 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.32)] flex items-center justify-between px-1.5 min-w-0">
                          <span className="text-left text-[10px] sm:text-[10.5px] font-bold text-[#152234] truncate">
                            {selectedTalentObj ? selectedTalentObj.name : t.oshiAllShort}
                          </span>
                          <ChevronDown className="w-3 h-3 text-[#1a2638] shrink-0 ml-0.5" />
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="cnc-groove" />

                  {/* ZONE 3: 5 Identical World-Lit Dark-Gunmetal 3D Knurled Chrome Rotary Knobs */}
                  <div
                    data-tour="knobs"
                    className="px-2 sm:px-3 py-1.5 grid grid-cols-5 gap-1 items-center"
                  >
                    <PrecisionRotaryKnob
                      label={t.groupLabel}
                      options={genKnobOptions}
                      value={settings.genFilter}
                      startAngle={-105}
                      onChange={(val) =>
                        setSettings((s) => ({ ...s, genFilter: val, talentFilter: '' }))
                      }
                    />
                    <PrecisionRotaryKnob
                      label={t.countLabel}
                      options={countKnobOptions}
                      value={String(settings.questionCount)}
                      startAngle={-65}
                      onChange={(val) => setSettings((s) => ({ ...s, questionCount: Number(val) }))}
                    />
                    <PrecisionRotaryKnob
                      label={t.timeLabel}
                      options={timeKnobOptions}
                      value={settings.timeLimit === null ? 'none' : String(settings.timeLimit)}
                      startAngle={-55}
                      onChange={(val) =>
                        setSettings((s) => ({
                          ...s,
                          timeLimit: val === 'none' ? null : Number(val),
                        }))
                      }
                    />
                    <PrecisionRotaryKnob
                      label={t.yearLabel}
                      options={yearKnobOptions}
                      value={settings.yearRange}
                      startAngle={-25}
                      onChange={(val) => setSettings((s) => ({ ...s, yearRange: val }))}
                    />
                    <PrecisionRotaryKnob
                      label={uiLang === 'ZH' ? '人聲定位' : t.offsetLabel}
                      options={offsetKnobOptions}
                      value={settings.playOffset}
                      startAngle={25}
                      onChange={(val) =>
                        setSettings((s) => ({ ...s, playOffset: val as PlayOffsetMode }))
                      }
                    />
                  </div>

                  <div className="cnc-groove" />

                  {/* ZONE 4: Fixed-Height Action Bay (Exact equal height for Solo & Party -> ZERO layout shift / flash!) */}
                  <div
                    data-tour="start"
                    className="px-3 py-2 flex items-center justify-center"
                  >
                    <div className="w-full h-[78px] sm:h-[52px] flex items-center">
                      {playMode === 'solo' ? (
                        <div className="start-bezel-well w-full h-[54px] sm:h-full">
                          <button
                            type="button"
                            data-audio-self-handled="1"
                            onClick={startSoloGame}
                            disabled={filteredSongs.length < 4}
                            className={`start-glass-bar w-full h-full rounded-[6px] font-black flex items-center justify-center px-3 text-center leading-tight cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              filteredSongs.length < 4
                                ? 'text-[11px] sm:text-[13px] tracking-normal'
                                : 'text-[20px] sm:text-[22px] tracking-[0.16em]'
                            }`}
                          >
                            <span className="relative z-10 truncate max-w-full">
                              {filteredSongs.length < 4 ? t.notEnoughSongs : 'START'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row items-stretch gap-1.5 w-full h-full min-w-0 overflow-hidden">
                          {/* Row 1 (Mobile) / Left Group (Desktop): Nickname + CNC 2–20 Capacity Stepper + Create Room */}
                          <div className="flex items-center gap-1.5 flex-[1.55] min-w-0 h-[36px] sm:h-full">
                            <input
                              type="text"
                              value={playerName}
                              onChange={(e) => setPlayerName(e.target.value)}
                              placeholder={t.nicknamePlaceholder}
                              maxLength={16}
                              className="w-0 flex-1 min-w-0 h-full px-2 rounded-[7px] bg-gradient-to-b from-[#0b1322] to-[#132036] text-white border border-slate-600/90 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.5)] text-[11px] font-bold focus:outline-none focus:border-sky-400"
                            />
                            {/* CNC Digital Party Capacity Stepper (2–20 players, synced with Guess The Song!) */}
                            <div
                              className="shrink-0 h-full px-1 rounded-[7px] bg-gradient-to-b from-[#0b1322] to-[#132036] border border-slate-600/90 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.5)] flex items-center gap-1"
                              title={`${t.maxPlayersLabel} (2–20)`}
                            >
                              <button
                                type="button"
                                onClick={() => updatePartyMaxPlayers(-1)}
                                disabled={settings.maxPlayers <= 2}
                                aria-label="Decrease max players"
                                className="w-[18px] h-[22px] sm:w-[20px] sm:h-[26px] rounded-[4px] bg-gradient-to-b from-[#ced7e3] to-[#8a97a9] border border-slate-900 text-[#0b1322] text-xs font-black flex items-center justify-center cursor-pointer disabled:opacity-35 active:translate-y-[0.5px] leading-none"
                              >
                                −
                              </button>
                              <span className="text-[10.5px] font-mono font-black text-[#6ee7ff] tabular-nums min-w-[26px] text-center leading-none">
                                {settings.maxPlayers}{t.playersUnit}
                              </span>
                              <button
                                type="button"
                                onClick={() => updatePartyMaxPlayers(1)}
                                disabled={settings.maxPlayers >= 20}
                                aria-label="Increase max players"
                                className="w-[18px] h-[22px] sm:w-[20px] sm:h-[26px] rounded-[4px] bg-gradient-to-b from-[#ced7e3] to-[#8a97a9] border border-slate-900 text-[#0b1322] text-xs font-black flex items-center justify-center cursor-pointer disabled:opacity-35 active:translate-y-[0.5px] leading-none"
                              >
                                +
                              </button>
                            </div>
                            <div className="start-bezel-well shrink-0 h-full">
                              <button
                                onClick={handleCreateRoomClick}
                                disabled={filteredSongs.length < 4}
                                className="start-glass-bar h-full rounded-[6px] text-[10px] sm:text-[11px] font-black flex items-center justify-center gap-1 px-2 whitespace-nowrap cursor-pointer disabled:opacity-45"
                              >
                                <QrCode className="w-3.5 h-3.5 relative z-10 shrink-0" />
                                <span className="relative z-10">{t.createRoom}</span>
                              </button>
                            </div>
                          </div>
                          {/* Row 2 (Mobile) / Right Group (Desktop): 6-Char Room Code + Join Room */}
                          <div className="flex items-center gap-1.5 flex-1 min-w-0 h-[36px] sm:h-full">
                            <input
                              type="text"
                              value={joinCodeInput}
                              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                              placeholder={t.joinCodePlaceholder}
                              maxLength={8}
                              className="w-0 flex-1 min-w-0 h-full px-2 rounded-[7px] bg-gradient-to-b from-[#0b1322] to-[#132036] text-sky-200 border border-slate-600/90 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.5)] text-[11px] font-mono font-bold uppercase focus:outline-none focus:border-sky-400"
                            />
                            <div className="hw-key-slot shrink-0 h-full">
                              <button
                                onClick={handleJoinRoomClick}
                                disabled={!joinCodeInput.trim()}
                                className="hw-key h-full rounded-[5px] text-[10px] sm:text-[11px] font-black flex items-center justify-center gap-1 px-2 whitespace-nowrap cursor-pointer disabled:opacity-45"
                              >
                                <Users className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                                <span>{t.joinRoom}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 附圖6: ANALOG CNC BRUSHED-ALUMINUM QUIZ CONSOLE (Japanese Titles + Seeburg Selector Keys + Fader!) */}
              {screen === 'playing' && currentQuestion && (
                <div className="cnc-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />

                  {/* ZONE 1: Analog Volume Fader Track + Clip-Stage LED Meter + Chrome Exit Key */}
                  <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="hw-key-slot shrink-0">
                        <button
                          onClick={() => setIsMuted((m) => !m)}
                          aria-label="Mute"
                          className="hw-key p-1 rounded-[4px] cursor-pointer"
                        >
                          {isMuted ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <AnatomyVolumeFader
                        value={isMuted ? 0 : volume}
                        onChange={(v) => {
                          setIsMuted(false);
                          setVolume(v);
                        }}
                        ariaLabel="Volume"
                      />
                      {/* Stage LED Indicator Strip (1s / 3s / 5s / 10s / 15s) */}
                      <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-[5px] bg-[#0e1624] border border-slate-600/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]">
                        {CLIP_STAGES.map((st, idx) => (
                          <span
                            key={st.sec}
                            title={`${st.sec}s (${st.points} PTS)`}
                            className={`w-[7px] h-[7px] rounded-full border border-slate-950 ${
                              idx <= clipStage
                                ? 'bg-[#38e2ff] shadow-[0_0_7px_#38e2ff]'
                                : 'bg-slate-700/70'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-[9.5px] font-mono font-bold text-sky-200 tabular-nums">
                          {CLIP_STAGES[clipStage].sec}s
                        </span>
                      </div>
                      {/* Compact Engraved Mechanical Q-Counter & Live Score Window (moved cleanly off Flip Clock!) */}
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-[5px] bg-[#0e1624] border border-slate-600/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)] font-mono text-[10px] font-black tabular-nums">
                        <span className="text-[#6ee7ff]">
                          Q{String(currentIndex + 1).padStart(2, '0')}/{String(questions.length).padStart(2, '0')}
                        </span>
                        <span className="text-slate-600">|</span>
                        <span className="text-[#f4f7fb]">{score.toLocaleString()}</span>
                        {combo >= 2 && (
                          <span className="text-amber-300">×{combo}</span>
                        )}
                      </div>
                    </div>

                    <div className="hw-key-slot shrink-0">
                      <button
                        onClick={leaveToLobby}
                        className="hw-key px-3 py-1 rounded-[5px] text-[11px] font-black cursor-pointer"
                      >
                        {t.exit}
                      </button>
                    </div>
                  </div>

                  <div className="cnc-groove" />

                  {/* ZONE 2: 附圖2! 4 Staggered 3D Cylindrical Rolling Seeburg Option Drums (A -> B -> C -> D synced with vinyl swap!) */}
                  <div className="flex-1 px-2.5 py-1.5 flex flex-col justify-between gap-1.5">
                    {currentQuestion.options.map((opt, idx) => (
                      <MechanicalQuizOptionDrum
                        key={idx}
                        option={opt}
                        index={idx}
                        questionKey={`q-${currentIndex}-${currentQuestion.answer.id}`}
                        reelNeighbors={reelNeighbors}
                        isRevealed={isRevealed}
                        isCorrectOpt={opt.id === currentQuestion.answer.id}
                        isChosen={chosenId === opt.id}
                        isSwapping={isSwapping}
                        originalBadge={t.originalBadge}
                        coverBadge={t.coverBadge}
                        onSelect={() => handleAnswer(opt.id)}
                      />
                    ))}
                  </div>

                  <div className="cnc-groove" />

                  {/* ZONE 3: Next-Track Radiant Glass Push-Bar (Host/Solo Revealed) OR Waiting-for-Host OLED Bar (Party Guest Revealed) OR Stage Reward Bar */}
                  <div className="px-3 py-1.5">
                    {isRevealed ? (
                      playMode === 'party' && !isHost ? (
                        <div className="h-[40px] rounded-[6px] bg-[#0e1625] border border-sky-400/45 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] px-3 flex items-center justify-center gap-2 text-xs font-black text-sky-300">
                          <span className="w-[7px] h-[7px] rounded-full bg-[#38e2ff] animate-pulse shadow-[0_0_6px_#38e2ff]" />
                          <span>
                            {currentIndex + 1 >= questions.length
                              ? t.waitingHostResults
                              : t.waitingHostNext}
                          </span>
                        </div>
                      ) : (
                        <div className="start-bezel-well w-full h-[40px]">
                          <button
                            onClick={handleNextQuestion}
                            className="start-glass-bar w-full h-full px-3 rounded-[6px] text-xs sm:text-[13.5px] font-black tracking-wide flex items-center justify-center cursor-pointer"
                          >
                            <span className="relative z-10 truncate max-w-full">
                              {currentIndex + 1 >= questions.length
                                ? t.viewResults
                                : t.nextQuestion(currentIndex + 2, questions.length)}
                            </span>
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="h-[34px] rounded-[6px] bg-[#0e1625] border border-slate-600/75 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] px-3 flex items-center justify-between text-[10.5px] font-mono">
                        <span className="text-sky-300 font-bold tracking-wider uppercase truncate">
                          SELECT TRACK · {t.ptsForCorrect(CLIP_STAGES[clipStage].points)}
                        </span>
                        <span className="text-slate-400 font-bold shrink-0">
                          A – D
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PARTY ROOM: Analog CNC Brushed-Aluminum Player Roster inside Right Bay (Exact Lobby Height!) */}
              {screen === 'party_room' && (
                <div className="cnc-faceplate w-full h-full flex flex-col justify-between overflow-hidden">
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />

                  <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#121f32] truncate">
                      {t.playersJoined(partyPlayers.length, settings.maxPlayers)}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isHost && (
                        <div className="px-1.5 py-0.5 rounded-[5px] bg-[#0c1422] border border-slate-600/90 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.5)] flex items-center gap-1">
                          <span className="text-[9.5px] font-black text-slate-300">{t.maxPlayersLabel}</span>
                          <button
                            type="button"
                            onClick={() => updatePartyMaxPlayers(-1)}
                            disabled={settings.maxPlayers <= Math.max(2, partyPlayers.length)}
                            aria-label="Decrease room capacity"
                            className="w-[18px] h-[18px] rounded-[3px] bg-gradient-to-b from-[#ced7e3] to-[#8a97a9] text-[#0b1322] text-[11px] font-black flex items-center justify-center cursor-pointer disabled:opacity-35 leading-none"
                          >
                            −
                          </button>
                          <span className="text-[10.5px] font-mono font-black text-[#6ee7ff] tabular-nums min-w-[26px] text-center leading-none">
                            {settings.maxPlayers}{t.playersUnit}
                          </span>
                          <button
                            type="button"
                            onClick={() => updatePartyMaxPlayers(1)}
                            disabled={settings.maxPlayers >= 20}
                            aria-label="Increase room capacity"
                            className="w-[18px] h-[18px] rounded-[3px] bg-gradient-to-b from-[#ced7e3] to-[#8a97a9] text-[#0b1322] text-[11px] font-black flex items-center justify-center cursor-pointer disabled:opacity-35 leading-none"
                          >
                            +
                          </button>
                        </div>
                      )}
                      <div className="hw-key-slot">
                        <button
                          onClick={leaveToLobby}
                          className="hw-key px-2.5 py-1 rounded-[4px] text-[11px] font-black cursor-pointer"
                        >
                          {t.leaveRoom}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="cnc-groove" />

                  {/* Recessed Dark Seeburg Player-Card Rack (or Full-Room Notice for Rejected Guests!) */}
                  <div className="flex-1 p-2.5 min-h-0 flex flex-col">
                    {!isHost && isRoomFull ? (
                      <div className="flex-1 rounded-[8px] bg-[#0c1422] border border-amber-400/50 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] p-4 flex flex-col items-center justify-center text-center gap-2">
                        <p className="text-sm font-black text-amber-300">
                          {t.roomFullTitle(settings.maxPlayers)}
                        </p>
                        <p className="text-xs font-medium text-slate-300 leading-relaxed">
                          {t.roomFullDesc}
                        </p>
                      </div>
                    ) : (
                      <div className="flex-1 overflow-y-auto jb-scroll rounded-[8px] bg-[#0c1422] border border-slate-700/80 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] p-1.5 space-y-1.5 max-h-52">
                        {partyPlayers.map((p) => (
                          <div
                            key={p.id}
                            className="ticket-paper-surface relative px-3 py-2 rounded-[5px] border border-slate-400/70 shadow-[0_1px_3px_rgba(0,0,0,0.45)] flex items-center justify-between overflow-hidden"
                          >
                            <div aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#0284c7] via-[#4f6bff] to-[#0284c7] opacity-80" />
                            <span className="flex items-center gap-1.5 text-xs font-black text-[#0f172a]">
                              {p.isHost && <Crown className="w-3.5 h-3.5 text-[#0284c7]" />}
                              {p.name}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-black text-[#1e293b]">
                              <span className="w-[7px] h-[7px] rounded-full bg-emerald-400 border border-emerald-950 shadow-[0_0_6px_#34d399]" />
                              {p.id === playerId ? 'YOU' : 'READY'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="cnc-groove" />

                  <div className="p-2.5">
                    {!isHost && isRoomFull ? (
                      <div className="hw-key-slot w-full">
                        <button
                          onClick={leaveToLobby}
                          className="hw-key w-full px-3 py-2 rounded-[5px] font-black text-xs leading-tight flex items-center justify-center cursor-pointer"
                        >
                          <span className="truncate max-w-full">{t.roomFullBackBtn}</span>
                        </button>
                      </div>
                    ) : isHost ? (
                      <div className="start-bezel-well w-full h-[42px]">
                        <button
                          type="button"
                          data-audio-self-handled="1"
                          onClick={startPartyGame}
                          className="start-glass-bar w-full h-full px-3 rounded-[6px] font-black text-xs sm:text-sm flex items-center justify-center cursor-pointer"
                        >
                          <span className="relative z-10 truncate max-w-full">{t.startPartySync}</span>
                        </button>
                      </div>
                    ) : (
                      audioUnlocked || isPlaying ? (
                        <div className="h-[42px] px-3 rounded-[7px] bg-[#0d1626] border border-emerald-400/45 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] flex items-center justify-center gap-2 text-emerald-300 text-xs font-black">
                          <span className="w-[7px] h-[7px] rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] shrink-0" />
                          <span className="truncate">{t.mobileAudioReady}</span>
                        </div>
                      ) : (
                        <div className="start-bezel-well w-full h-[42px]">
                          <button
                            type="button"
                            data-audio-self-handled="1"
                            onClick={() => {
                              setUserPausedLobby(false);
                              setAudioPlayBlocked(false);
                              const didSyncUnlock = engineRef.current?.unlockFromGesture(lobbyTrack?.id);
                              if (didSyncUnlock) {
                                setAudioUnlocked(true);
                              }
                              if (lobbyTrack) {
                                engineRef.current?.playSmartClip(
                                  lobbyTrack.id,
                                  'vocal',
                                  lobbyTrack.type === 'cover',
                                  null,
                                  null,
                                  lobbyTrack.duration
                                );
                              }
                            }}
                            className="start-glass-bar w-full h-full rounded-[6px] text-xs font-black inline-flex items-center justify-center gap-1.5 px-3 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4 relative z-10 shrink-0" />
                            <span className="relative z-10 truncate">{t.unlockMobileAudioBtn}</span>
                          </button>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* 附圖8: ANALOG CNC BRUSHED-ALUMINUM RESULT RIGHT BAY (Party Standings + Setlist Tabs | Solo Setlist) */}
              {screen === 'result' && (
                <div className="cnc-faceplate w-full h-full flex flex-col overflow-hidden">
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)]" />

                  <div className="px-3.5 py-1.5 flex items-center justify-between gap-2">
                    {isPartyResult ? (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="hw-key-slot">
                          <button
                            type="button"
                            onClick={() => setResultRightTab('standings')}
                            className={`px-2.5 py-1 rounded-[4px] text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer transition ${
                              resultRightTab === 'standings'
                                ? 'brand-glass-cyan-active'
                                : 'hw-key'
                            }`}
                          >
                            <Trophy className="w-3 h-3 shrink-0" />
                            <span>{t.partyStandingsTab}</span>
                          </button>
                        </div>
                        <div className="hw-key-slot">
                          <button
                            type="button"
                            onClick={() => setResultRightTab('setlist')}
                            className={`px-2.5 py-1 rounded-[4px] text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer transition ${
                              resultRightTab === 'setlist'
                                ? 'brand-glass-cyan-active'
                                : 'hw-key'
                            }`}
                          >
                            <span>{t.partySetlistTab}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <h3 className="text-[11px] font-black text-[#121f32] uppercase tracking-wider truncate drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
                        {t.reviewTitle}
                      </h3>
                    )}
                    <span className="px-2 py-0.5 rounded bg-[#0e1726] border border-slate-600/80 text-[9.5px] font-mono font-bold text-sky-300 shrink-0 tabular-nums">
                      {isPartyResult && resultRightTab === 'standings'
                        ? `#${roomCode} · ${partyStandings.length}${t.playersUnit}`
                        : `${correctCount}/${records.length}`}
                    </span>
                  </div>
                  <div className="cnc-groove" />

                  {/* Recessed Dark Seeburg Rack: Party Standings Leaderboard OR Session MV Setlist */}
                  <div className="flex-1 p-2.5 min-h-0 flex flex-col">
                    {isPartyResult && resultRightTab === 'standings' ? (
                      <div className="flex-1 overflow-y-auto jb-scroll rounded-[8px] bg-[#0c1422] border border-slate-700/80 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] p-1.5 space-y-1.5 max-h-[268px]">
                        {partyStandings.map((entry) => {
                          const isSelf = Boolean(entry.isSelf);
                          const isFirst = entry.rank === 1;
                          return (
                            <div
                              key={entry.id}
                              className={`rounded-[5px] px-2.5 py-2 border shadow-[0_1px_3px_rgba(0,0,0,0.45)] flex items-center justify-between gap-2 relative overflow-hidden ${
                                isSelf
                                  ? 'bg-gradient-to-r from-[#102b47] to-[#1a244f] border-[#38e2ff]/85 text-white'
                                  : 'ticket-paper-surface border-[#b9a57e]/80 text-[#0f172a]'
                              }`}
                            >
                              <div
                                aria-hidden="true"
                                className={`pointer-events-none absolute top-0 inset-x-0 h-[2px] opacity-90 ${
                                  isFirst
                                    ? 'bg-gradient-to-r from-[#d4b878] via-[#fff0c4] to-[#b89755]'
                                    : 'bg-gradient-to-r from-[#0284c7] via-[#4f6bff] to-[#0284c7]'
                                }`}
                              />
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`min-w-[30px] h-[22px] px-1.5 rounded-[4px] font-mono text-[11px] font-black flex items-center justify-center shrink-0 border border-slate-950/60 ${
                                    entry.rank === 1
                                      ? 'bg-gradient-to-b from-[#f0dca8] to-[#b59352] text-[#1c1406]'
                                      : entry.rank === 2
                                        ? 'bg-gradient-to-b from-[#e2e8f0] to-[#94a3b8] text-[#0f172a]'
                                        : entry.rank === 3
                                          ? 'bg-gradient-to-b from-[#ddb492] to-[#9c6f4a] text-[#1c1108]'
                                          : 'bg-[#1e293b] text-slate-200'
                                  }`}
                                >
                                  #{entry.rank}
                                </span>
                                <div className="min-w-0 flex items-center gap-1.5">
                                  {entry.isHost && (
                                    <Crown
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        isSelf ? 'text-[#f0dca8]' : 'text-[#0284c7]'
                                      }`}
                                    />
                                  )}
                                  <span
                                    className={`text-xs font-black truncate ${
                                      isSelf ? 'text-white' : 'text-[#0f172a]'
                                    }`}
                                  >
                                    {entry.name}
                                  </span>
                                  {isSelf && (
                                    <span className="px-1.5 py-[1px] rounded-[3px] bg-[#27c7ff] text-[#051526] text-[9.5px] font-mono font-black shrink-0">
                                      {t.partyYouTag}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {typeof entry.accuracy === 'number' && (
                                  <span
                                    className={`text-[10px] font-mono font-bold tabular-nums ${
                                      isSelf ? 'text-sky-200/90' : 'text-[#475569]'
                                    }`}
                                  >
                                    {entry.accuracy}%
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-[4px] font-mono text-xs font-black tabular-nums border ${
                                    isSelf
                                      ? 'bg-[#081322] border-[#38e2ff]/55 text-[#66ebff]'
                                      : 'bg-[#0f1928] border-slate-700 text-[#f4f7fb]'
                                  }`}
                                >
                                  {entry.score.toLocaleString()} {t.cardPtsSuffix}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex-1 overflow-y-auto jb-scroll rounded-[8px] bg-[#0c1422] border border-slate-700/80 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] p-1.5 space-y-1.5 max-h-[268px]">
                        {records.map((rec, i) => {
                          const ans = rec.question.answer;
                          const jp = getCleanJpTitle(ans);
                          return (
                            <div
                              key={i}
                              className="ticket-paper-surface rounded-[5px] px-2.5 py-1.5 border border-[#b9a57e]/80 shadow-[0_1px_3px_rgba(0,0,0,0.45)] flex items-center justify-between gap-2 relative overflow-hidden"
                            >
                              {/* Top Seeburg dual-brand stripe */}
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#0284c7] via-[#4f6bff] to-[#0284c7] opacity-80"
                              />
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 border border-slate-900/60 ${
                                    rec.isCorrect
                                      ? 'bg-emerald-500 text-white shadow-[0_0_6px_rgba(16,185,129,0.6)]'
                                      : 'bg-rose-500 text-white shadow-[0_0_6px_rgba(244,63,94,0.6)]'
                                  }`}
                                >
                                  {rec.isCorrect ? (
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  ) : (
                                    <X className="w-3 h-3 stroke-[3]" />
                                  )}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-baseline gap-1 min-w-0">
                                    <span className="text-[12px] font-black text-[#0f172a] truncate">
                                      {ans.title}
                                    </span>
                                    {jp && (
                                      <span className="text-[10.5px] font-bold text-[#475569] truncate shrink-0 max-w-[44%]">
                                        / {jp}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] font-bold text-[#334155] truncate leading-tight">
                                    {ans.emoji} {ans.displayTalent || ans.talent} ({ans.year})
                                  </div>
                                </div>
                              </div>
                              <div className="hw-key-slot shrink-0">
                                <a
                                  href={`https://www.youtube.com/watch?v=${ans.id}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hw-key px-2 py-1 rounded-[4px] text-[10px] font-black inline-flex items-center gap-0.5"
                                >
                                  MV <ArrowUpRight className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
          </div>
        </AudioReactiveArch>
      </main>

      {/* Post-Intro Screen-Reader & Search-Engine Multilingual Summary (zh-Hant / zh-Hans / ja / en / id — ZERO visual paint!) */}
      {!showIntro && (
        <section className="sr-only" aria-label="Who's COVER? Multilingual Overview">
          <h1>Who&apos;s COVER?｜hololive production song challenge</h1>
          <p lang="zh-Hant">
            曜映數位科技打造的復古機械點唱機風格 hololive 與 HOLOSTARS 原創曲及翻唱曲猜歌挑戰遊戲，支援人聲精華閃猜、單推專場、2–20 人 QR 掃碼派對與細分全球排行榜。
          </p>
          <p lang="zh-Hans">
            免费免安装的 hololive 与 HOLOSTARS 原创曲及翻唱曲复古点唱机猜歌游戏，支持人声高潮定位、单推专场、2–20 人扫码派对与全球排行榜。
          </p>
          <p lang="ja">
            ホロライブ＆ホロスターズのオリジナル曲・歌ってみた対応の無料レトロジュークボックス楽曲イントロクイズ。ボーカルサビ頭出し、推し限定モード、2〜20人QRパーティー対戦、細分化ランキング対応。
          </p>
          <p lang="en">
            Free browser retro jukebox song quiz featuring hololive and HOLOSTARS original songs and covers with smart vocal-hook cues, Oshi mode, 2–20 player QR party rooms, and 9-dimension global rankings.
          </p>
          <p lang="id">
            Game kuis tebak lagu hololive dan HOLOSTARS gratis bergaya jukebox retro dengan cuplikan vokal pintar, mode Oshi, ruang pesta QR 2–20 pemain, dan papan peringkat global.
          </p>
        </section>
      )}

      {/* ==================== INTERACTIVE SPOTLIGHT GUIDED WALKTHROUGH ==================== */}
      {!showIntro && !partyEntryModal && showTour && screen === 'lobby' && (
        <SpotlightTour
          steps={t.tourSteps}
          stepIndex={tourStep}
          badgeLabel={t.tourBadge}
          prevLabel={t.tourPrev}
          nextLabel={t.tourNext}
          startLabel={t.tourStart}
          skipLabel={t.tourSkip}
          onStepChange={setTourStep}
          onFinish={finishTour}
        />
      )}

      {/* ==================== CNC BRUSHED-ALUMINUM PARTY NICKNAME ENTRY MODAL ==================== */}
      {!showIntro && partyEntryModal && (() => {
        const cleanedEntry = cleanPlayerName(entryNameInput);
        const isJoinMode = partyEntryModal.mode === 'join';
        const isDuplicateName =
          isJoinMode &&
          Boolean(cleanedEntry) &&
          peekRoster.some(
            (p) => p.id !== playerId && normalizePlayerName(p.name) === normalizePlayerName(cleanedEntry)
          );
        const isPeekFull = isJoinMode && peekRoster.length >= peekMaxPlayers;
        const suggestedName = isDuplicateName
          ? suggestUniqueName(cleanedEntry, peekRoster, playerId)
          : '';
        const canSubmit = Boolean(cleanedEntry) && !isDuplicateName && !isPeekFull;

        return (
          <div
            className="fixed inset-0 z-50 bg-[#040912]/84 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="party-entry-modal-title"
          >
            <form
              onSubmit={handleConfirmPartyEntry}
              className="cnc-faceplate w-full max-w-md !rounded-[12px] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.92),0_0_0_2px_rgba(12,20,34,0.95)]"
            >
              <span aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />

              {/* Top Engraved CNC Header Bar */}
              <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-[5px] bg-[#0c1524] border border-slate-600/80 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.9)] flex items-center justify-center shrink-0">
                    <Users className="w-3.5 h-3.5 text-[#5ce1ff]" />
                  </span>
                  <h3
                    id="party-entry-modal-title"
                    className="font-black text-[#0f1b2d] text-sm leading-tight truncate drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]"
                  >
                    {isJoinMode ? t.partyEntryJoinTitle : t.partyEntryHostTitle}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#0c1524] border border-slate-700/90 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.5)] text-[10.5px] font-mono font-black text-[#6ee7ff] tracking-wider">
                    {t.partyEntryRoomCodeLabel} #{partyEntryModal.roomCode}
                  </span>
                  <div className="hw-key-slot">
                    <button
                      type="button"
                      onClick={cancelPartyEntryModal}
                      aria-label="Close"
                      className="hw-key p-1 rounded-[4px] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="cnc-groove" />

              {/* Recessed Dark-Glass Room Roster & Occupancy Monitor (Join Mode) */}
              {isJoinMode && (
                <>
                  <div className="px-4 py-2.5">
                    <div className="rounded-[7px] bg-gradient-to-b from-[#0b1322] via-[#101c30] to-[#09111e] border border-slate-700/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.6)] p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="inline-flex items-center gap-1.5 text-[#7ee8ff]">
                          <span
                            className={`w-[7px] h-[7px] rounded-full border border-slate-950 ${
                              isPeekFull
                                ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]'
                                : peekStatus === 'ready'
                                  ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                                  : 'bg-sky-400 animate-pulse shadow-[0_0_6px_#38bdf8]'
                            }`}
                          />
                          {peekStatus === 'checking' && peekRoster.length === 0
                            ? t.partyEntryChecking
                            : peekRoster.length > 0
                              ? t.partyEntryOccupied(peekRoster.length, peekMaxPlayers)
                              : t.partyEntryNoHostYet}
                        </span>
                      </div>

                      {peekRoster.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-slate-400">
                            {t.partyEntryInRoomLabel}
                          </div>
                          <div className="flex flex-wrap gap-1.5 max-h-[72px] overflow-y-auto jb-scroll">
                            {peekRoster.map((p) => {
                              const collides =
                                Boolean(cleanedEntry) &&
                                normalizePlayerName(p.name) === normalizePlayerName(cleanedEntry);
                              return (
                                <span
                                  key={p.id}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10.5px] font-black border ${
                                    collides
                                      ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                                      : 'ticket-paper-surface border-slate-400/75 text-[#0f172a]'
                                  }`}
                                >
                                  {p.isHost && (
                                    <Crown
                                      className={`w-3 h-3 shrink-0 ${
                                        collides ? 'text-rose-200' : 'text-[#0284c7]'
                                      }`}
                                    />
                                  )}
                                  <span>{p.name}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="cnc-groove" />
                </>
              )}

              {/* Nickname Input Console & Duplicate-Name Guard */}
              <div className="px-4 py-3 space-y-2">
                <label
                  htmlFor="party-entry-nickname-input"
                  className="block text-[11px] font-black text-[#121f32] drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]"
                >
                  {t.partyEntryNameLabel}
                </label>
                <input
                  id="party-entry-nickname-input"
                  type="text"
                  value={entryNameInput}
                  onChange={(e) => {
                    setEntryNameInput(e.target.value);
                    setEntryTouched(true);
                    if (entryServerError) setEntryServerError(null);
                  }}
                  placeholder={t.nicknamePlaceholder}
                  maxLength={16}
                  autoFocus
                  disabled={isPeekFull}
                  className={`w-full px-3 py-2.5 rounded-[7px] bg-gradient-to-b from-[#0b1322] to-[#122036] border shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] text-sm font-black text-[#f4f7fb] placeholder:text-slate-400 focus:outline-none disabled:opacity-50 ${
                    isDuplicateName || entryServerError || (entryTouched && !cleanedEntry)
                      ? 'border-rose-400 focus:border-rose-300'
                      : 'border-slate-700/90 focus:border-[#38e2ff]'
                  }`}
                />

                {/* Inline Guard Feedback */}
                {isPeekFull ? (
                  <div className="rounded-[6px] bg-[#1a1308] border border-amber-400/60 px-2.5 py-2 text-[11px] font-bold text-amber-200 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                    <div>
                      <div>{t.roomFullTitle(peekMaxPlayers)}</div>
                      <div className="text-[10.5px] text-amber-200/80 font-medium mt-0.5">
                        {t.roomFullDesc}
                      </div>
                    </div>
                  </div>
                ) : isDuplicateName ? (
                  <div className="rounded-[6px] bg-[#210d14] border border-rose-400/65 px-2.5 py-2 text-[11px] font-bold text-rose-200 space-y-1.5">
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                      <span>{t.partyEntryDuplicateError(cleanedEntry)}</span>
                    </div>
                    {suggestedName && (
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEntryNameInput(suggestedName);
                            setEntryTouched(true);
                            setEntryServerError(null);
                          }}
                          className="hw-key px-2.5 py-0.5 rounded-[4px] text-[10.5px] font-black cursor-pointer"
                        >
                          {t.partyEntryUseSuggestion(suggestedName)}
                        </button>
                      </div>
                    )}
                  </div>
                ) : entryServerError ? (
                  <div className="rounded-[6px] bg-[#210d14] border border-rose-400/65 px-2.5 py-2 text-[11px] font-bold text-rose-200 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                    <span>{entryServerError}</span>
                  </div>
                ) : entryTouched && !cleanedEntry ? (
                  <div className="text-[11px] font-black text-rose-700 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.partyEntryEmptyError}</span>
                  </div>
                ) : cleanedEntry ? (
                  <div className="text-[11px] font-black text-emerald-800 drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]">
                    {t.partyEntryNameOk}
                  </div>
                ) : null}
              </div>

              <div className="cnc-groove" />

              {/* Footer Action Bar */}
              <div className="px-4 py-2.5 flex items-center gap-2">
                <div className="hw-key-slot shrink-0">
                  <button
                    type="button"
                    onClick={cancelPartyEntryModal}
                    className="hw-key h-[38px] px-3 rounded-[5px] text-xs font-black whitespace-nowrap cursor-pointer"
                  >
                    {t.partyEntryCancel}
                  </button>
                </div>
                <div className="start-bezel-well flex-1 min-w-0 h-[38px]">
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="start-glass-bar w-full h-full px-2.5 rounded-[6px] text-xs sm:text-[13px] font-black tracking-wide flex items-center justify-center min-w-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span className="relative z-10 truncate max-w-full">
                      {isJoinMode ? t.partyEntryConfirmJoin : t.partyEntryConfirmHost}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        );
      })()}

      {/* ==================== CNC BRUSHED-ALUMINUM OSHI TALENT INDEX DRAWER ==================== */}
      {showTalentPicker && (() => {
        const isLbPicker = talentPickerTarget === 'leaderboard';
        const pickerTalents = isLbPicker ? lbPickerTalents : visibleTalents;
        const activeTalentVal = isLbPicker ? lbFilters.talentFilter : settings.talentFilter;
        const selectTalentValue = (val: string) => {
          if (isLbPicker) {
            updateLeaderboardFilters({ talentFilter: val });
          } else {
            setSettings((s) => ({ ...s, talentFilter: val }));
          }
          setShowTalentPicker(false);
        };
        return (
          <div
            className="fixed inset-0 z-[60] bg-[#040912]/80 flex items-center justify-center p-4"
            onClick={() => setShowTalentPicker(false)}
          >
            <div
              className="cnc-faceplate w-full max-w-2xl !rounded-[12px] max-h-[84vh] flex flex-col overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_0_2px_rgba(12,20,34,0.95)]"
              onClick={(e) => e.stopPropagation()}
            >
              <span aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />

              {/* Top Engraved CNC Header */}
              <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-black text-[#0f1b2d] text-sm leading-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
                    {t.talentPickerTitle}
                  </h3>
                  <p className="text-[11px] text-[#28384e] font-bold">{t.talentPickerSub}</p>
                </div>
                <div className="hw-key-slot shrink-0">
                  <button
                    onClick={() => setShowTalentPicker(false)}
                    aria-label="Close"
                    className="hw-key p-1 rounded-[4px] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="cnc-groove" />

              {/* Recessed Dark-Glass Search Channel */}
              <div className="px-3.5 py-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#7ee8ff] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={talentQuery}
                    onChange={(e) => setTalentQuery(e.target.value)}
                    placeholder={t.talentSearchPlaceholder}
                    className="w-full pl-9 pr-3 py-2 rounded-[7px] bg-gradient-to-b from-[#0b1322] to-[#122036] border border-slate-700/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] text-sm font-bold text-[#f4f7fb] placeholder:text-slate-400 focus:outline-none focus:border-[#38e2ff]"
                    autoFocus
                  />
                </div>
              </div>
              <div className="cnc-groove" />

              {/* Recessed Dark Index-Card Tray holding Bone-Parchment Seeburg Talent Cards */}
              <div className="p-3 min-h-0 flex-1 flex flex-col">
                <div className="flex-1 overflow-y-auto jb-scroll rounded-[8px] bg-[#0c1422] border border-slate-700/90 shadow-[inset_0_4px_12px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.55)] p-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {isLbPicker && (
                    <button
                      onClick={() => selectTalentValue('ANY')}
                      className={`relative px-3 py-2.5 rounded-[5.5px] border text-left text-xs font-black flex items-center justify-between gap-2 cursor-pointer transition ${
                        activeTalentVal === 'ANY'
                          ? 'brand-glass-indigo-active'
                          : 'ticket-paper-surface border-slate-400/80 hover:brightness-105'
                      }`}
                    >
                      <span>{t.lbFilterAny} ({t.lbOshiLabel})</span>
                      <span
                        className={`w-[8px] h-[8px] rounded-full border border-slate-950 shrink-0 ${
                          activeTalentVal === 'ANY'
                            ? 'bg-white shadow-[0_0_8px_#ffffff]'
                            : 'bg-slate-600/70'
                        }`}
                      />
                    </button>
                  )}
                  <button
                    onClick={() => selectTalentValue('')}
                    className={`relative px-3 py-2.5 rounded-[5.5px] border text-left text-xs font-black flex items-center justify-between gap-2 cursor-pointer transition ${
                      activeTalentVal === ''
                        ? 'brand-glass-cyan-active'
                        : 'ticket-paper-surface border-slate-400/80 hover:brightness-105'
                    }`}
                  >
                    <span>{t.talentAllOption}</span>
                    <span
                      className={`w-[8px] h-[8px] rounded-full border border-slate-950 shrink-0 ${
                        activeTalentVal === ''
                          ? 'bg-white shadow-[0_0_8px_#ffffff]'
                          : 'bg-slate-600/70'
                      }`}
                    />
                  </button>
                  {pickerTalents.map((item) => {
                    const active = activeTalentVal === item.name;
                    return (
                      <button
                        key={item.name}
                        onClick={() => selectTalentValue(item.name)}
                        className={`relative px-3 py-2 rounded-[5.5px] border text-left transition cursor-pointer overflow-hidden ${
                          active
                            ? 'brand-glass-cyan-active'
                            : 'ticket-paper-surface border-slate-400/75 hover:brightness-105'
                        }`}
                      >
                        {!active && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#0284c7] via-[#4f6bff] to-[#0284c7] opacity-75"
                          />
                        )}
                        <div className="font-black text-xs flex items-center justify-between gap-2">
                          <span className="truncate">
                            {item.emoji} {item.name}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-1.5 py-[1px] rounded-[3px] shrink-0 ${
                              active
                                ? 'bg-[#081c32]/25 text-[#061c32]'
                                : 'bg-[#152236] text-[#7ee8ff]'
                            }`}
                          >
                            {item.totalSongs} {t.songsUnit}
                          </span>
                        </div>
                        <div
                          className={`text-[10px] font-bold mt-0.5 truncate ${
                            active ? 'text-[#072642]' : 'text-[#475569]'
                          }`}
                        >
                          {item.branch} · {item.gen}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== CNC BRUSHED-ALUMINUM GLOBAL LEADERBOARD MODAL ==================== */}
      {showLeaderboardModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setShowLeaderboardModal(false)}
        >
          <div
            className="cnc-faceplate w-full min-w-0 max-w-[660px] max-h-[92svh] !rounded-[12px] flex flex-col overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.92),0_0_0_2px_rgba(12,20,34,0.95)]"
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />

            {/* Modal Header */}
            <div className="px-4 py-2 flex items-center justify-between gap-2 shrink-0">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[5px] bg-[#0b1322] border border-slate-700/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)]">
                <Trophy className="w-3.5 h-3.5 text-[#f3dfa8]" />
                <span className="font-mono text-[11px] font-black tracking-wider text-[#7ee8ff] uppercase">
                  {t.lbModalTitle}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#0c1524] border border-slate-700/90 text-[9.5px] font-mono font-bold text-slate-200 uppercase">
                  <span
                    className={`w-[6px] h-[6px] rounded-full ${
                      lbSource === 'cloud'
                        ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                        : 'bg-amber-400 shadow-[0_0_6px_#fbbf24]'
                    }`}
                  />
                  {lbSource === 'cloud' ? t.lbLiveBadge : t.lbLocalBadge}
                </span>
                <div className="hw-key-slot">
                  <button
                    type="button"
                    onClick={() => setShowLeaderboardModal(false)}
                    className="hw-key w-7 h-7 rounded-[5px] flex items-center justify-center cursor-pointer"
                    aria-label="Close leaderboard"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="cnc-groove shrink-0" />

            {/* Scrollable Body Wrapper (scrolls as one on compact mobile, split-pinned on desktop sm+) */}
            <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-y-auto sm:overflow-hidden jb-scroll">
              {/* Quick Registration Bar (when coming from a finished round) */}
              {screen === 'result' && records.length > 0 && (
                <>
                  <div className="px-3 sm:px-4 py-2 shrink-0">
                    {submittedLbRun?.runId === currentRunId ? (
                      <div className="rounded-[7px] bg-[#0c1b29] border border-emerald-400/55 px-3 py-1.5 flex items-center justify-between gap-2 text-xs font-black text-emerald-200">
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          {t.lbSubmittedBadge(submittedLbRun.rank, submittedLbRun.total)}
                        </span>
                        <span className="font-mono text-[#7ee8ff]">{score.toLocaleString()}</span>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitLeaderboard} className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <input
                            ref={lbInputRef}
                            type="text"
                            value={lbNameInput}
                            onChange={(e) => {
                              setLbNameInput(e.target.value.slice(0, 20));
                              if (lbNameError) setLbNameError(null);
                            }}
                            maxLength={20}
                            placeholder={t.lbNicknamePlaceholder}
                            className="flex-1 min-w-0 px-3 py-1.5 rounded-[6px] bg-[#0b1322] border border-slate-700/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38e2ff]"
                          />
                          <div className="hw-key-slot shrink-0">
                            <button
                              type="submit"
                              disabled={lbSubmitting}
                              className="brand-glass-key brand-glass-cyan-active px-3.5 py-1.5 rounded-[5px] text-xs font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>{lbSubmitting ? t.lbSubmitting : t.lbSubmitAction}</span>
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-bold px-0.5 gap-2 min-w-0">
                          <span className="text-[#1a2940] truncate min-w-0 flex-1">
                            {score.toLocaleString()} · {accuracy}% ·{' '}
                            {formatEntryRulesSummary({
                              branch: settings.branch,
                              songType: settings.songType,
                              includeCollabs: settings.includeCollabs,
                              talentFilter: settings.talentFilter,
                              genFilter: settings.genFilter,
                              questionCount: Math.max(1, records.length),
                              timeLimit: settings.timeLimit,
                              yearRange: settings.yearRange,
                              playOffset: settings.playOffset,
                            })}
                          </span>
                          {lbNameError && <span className="text-rose-700 font-black shrink-0">{lbNameError}</span>}
                        </div>
                      </form>
                    )}
                  </div>
                  <div className="cnc-groove shrink-0" />
                </>
              )}

              {/* HARDWARE ZONE 1: Preset Switcher + 3 Backlit Translucent Acrylic Brand Keys */}
              <div className="px-3 sm:px-4 py-1.5 space-y-1.5 shrink-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <div className="hw-key-slot">
                      <button
                        type="button"
                        onClick={() => {
                          setLbFilters(currentBoardFilters);
                          loadLeaderboard(currentBoardFilters);
                        }}
                        className={`px-2.5 py-1 rounded-[5px] text-[10.5px] font-black cursor-pointer ${
                          isViewingExactCurrentBoard
                            ? 'brand-glass-key brand-glass-cyan-active'
                            : 'hw-key'
                        }`}
                      >
                        {t.lbExactPreset}
                      </button>
                    </div>
                    <div className="hw-key-slot">
                      <button
                        type="button"
                        onClick={() => {
                          const broad = createBroadLeaderboardFilters();
                          setLbFilters(broad);
                          loadLeaderboard(broad);
                        }}
                        className={`px-2.5 py-1 rounded-[5px] text-[10.5px] font-black cursor-pointer ${
                          isViewingBroadBoard
                            ? 'brand-glass-key brand-glass-indigo-active'
                            : 'hw-key'
                        }`}
                      >
                        {t.lbAllPreset}
                      </button>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#0b1322] border border-slate-700/80 text-[10px] font-mono font-bold text-[#8eeaff] shrink-0">
                    {t.lbTotalEntries(lbTotal)}
                  </span>
                </div>

                {/* 3 Backlit Translucent Acrylic Brand Keys (Identical to Lobby!) */}
                <div className="glass-key-tray w-full rounded-[7px] p-[3px] grid grid-cols-3 gap-[3px] sm:gap-[4px] h-[44px] sm:h-[46px]">
                  {(
                    [
                      {
                        key: 'ALL' as BranchKey,
                        line1: 'hololive',
                        line2: 'production',
                        tone: 'cyan',
                        icon: '/brand/icon-holopro.svg',
                        alt: 'hololive production',
                      },
                      {
                        key: 'hololive' as BranchKey,
                        line1: 'hololive',
                        line2: '',
                        tone: 'cyan',
                        icon: '/brand/icon-hololive.svg',
                        alt: 'hololive',
                      },
                      {
                        key: 'HOLOSTARS' as BranchKey,
                        line1: 'HOLOSTARS',
                        line2: '',
                        tone: 'indigo',
                        icon: '/brand/icon-holostars.svg',
                        alt: 'HOLOSTARS',
                      },
                    ] as const
                  ).map((b) => {
                    const active = lbFilters.branch === b.key;
                    const cls =
                      b.tone === 'indigo'
                        ? active
                          ? 'brand-glass-indigo-active'
                          : 'brand-glass-indigo-idle'
                        : active
                          ? 'brand-glass-cyan-active'
                          : 'brand-glass-cyan-idle';
                    return (
                      <button
                        key={b.key}
                        type="button"
                        onClick={() =>
                          updateLeaderboardFilters({
                            branch: lbFilters.branch === b.key ? 'ANY' : b.key,
                          })
                        }
                        className={`brand-glass-key ${cls} px-1 sm:px-2 flex flex-col sm:flex-row items-center justify-center gap-[2px] sm:gap-1.5 leading-none cursor-pointer`}
                      >
                        <span className="relative z-10 w-[15px] h-[15px] sm:w-[20px] sm:h-[20px] rounded-[4px] bg-white/94 p-[1.5px] shadow-[0_1px_2.5px_rgba(6,20,42,0.42)] flex items-center justify-center shrink-0">
                          <img
                            src={b.icon}
                            alt={b.alt}
                            className="w-full h-full object-contain"
                            draggable={false}
                          />
                        </span>
                        <span className="relative z-10 flex flex-col items-center sm:items-start text-center sm:text-left min-w-0">
                          <span className="text-[8.5px] sm:text-[10.5px] font-black tracking-tighter sm:tracking-tight leading-none whitespace-nowrap">
                            {b.line1}
                          </span>
                          {b.line2 && (
                            <span className="text-[6.8px] sm:text-[8px] font-extrabold opacity-90 leading-none mt-[1px] whitespace-nowrap">
                              {b.line2}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="cnc-groove shrink-0" />

              {/* HARDWARE ZONE 2: Horizontal Grooved Slider + Integrated Collab Round LED Button + Dual-Chamber Oshi Selector */}
              <div className="px-3 sm:px-4 py-1.5 grid grid-cols-12 gap-1.5 sm:gap-2 items-center shrink-0">
                <div className="col-span-4 sm:col-span-5">
                  <HorizontalSlotSlider
                    leftLabel="Original"
                    midLabel="All"
                    rightLabel="Cover"
                    value={lbFilters.songType}
                    onChange={(val) =>
                      updateLeaderboardFilters({
                        songType: lbFilters.songType === val ? 'ANY' : val,
                      })
                    }
                  />
                </div>
                <div className="col-span-3 flex items-center justify-center min-w-0">
                  <IntegratedCollabButton
                    label={t.includeCollabsShort}
                    title={
                      lbFilters.includeCollabs === '1'
                        ? t.includeCollabs
                        : lbFilters.includeCollabs === '0'
                          ? t.lbSoloOnly
                          : `${t.lbCollabLabel}: ${t.lbFilterAny}`
                    }
                    checked={lbFilters.includeCollabs === '1'}
                    indeterminate={lbFilters.includeCollabs === 'ANY'}
                    onToggle={() =>
                      updateLeaderboardFilters({
                        includeCollabs:
                          lbFilters.includeCollabs === '0'
                            ? '1'
                            : lbFilters.includeCollabs === '1'
                              ? 'ANY'
                              : '0',
                      })
                    }
                  />
                </div>
                <div className="col-span-5 sm:col-span-4 flex flex-col gap-1 min-w-0">
                  <span className="text-[10px] sm:text-[10.5px] font-bold text-[#141f30] leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]">
                    Oshi
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTalentPickerTarget('leaderboard');
                      setTalentQuery('');
                      setShowTalentPicker(true);
                    }}
                    className="cnc-oshi-slot h-[29px] rounded-[5px] p-[2.5px] flex items-center gap-[3px] cursor-pointer min-w-0 hover:brightness-105 transition"
                  >
                    <span className="w-[23px] h-[23px] rounded-[3px] bg-gradient-to-b from-[#556173] to-[#7c8899] border border-slate-800/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.5)] flex items-center justify-center shrink-0">
                      {lbSelectedTalentObj ? (
                        <span className="text-[12px] leading-none">{lbSelectedTalentObj.emoji}</span>
                      ) : (
                        <svg
                          viewBox="0 0 20 20"
                          className={`w-3.5 h-3.5 fill-current drop-shadow-[0_1px_0_rgba(255,255,255,0.28)] ${
                            lbFilters.talentFilter === 'ANY' ? 'text-[#39485c]' : 'text-[#1b2636]'
                          }`}
                        >
                          <circle cx="10" cy="6.5" r="3.3" />
                          <path d="M3.8 16.8c0-3.3 2.8-5.4 6.2-5.4s6.2 2.1 6.2 5.4H3.8z" />
                        </svg>
                      )}
                    </span>
                    <span className="flex-1 h-[23px] rounded-[3px] bg-gradient-to-b from-[#8b97a7] to-[#a7b3c2] border border-slate-700/55 shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.32)] flex items-center justify-between px-1.5 min-w-0">
                      <span
                        className={`text-left text-[10px] sm:text-[10.5px] font-bold truncate ${
                          lbFilters.talentFilter === 'ANY' ? 'text-[#3a4a5e]' : 'text-[#152234]'
                        }`}
                      >
                        {lbSelectedTalentObj
                          ? lbSelectedTalentObj.name
                          : lbFilters.talentFilter === 'ANY'
                            ? t.lbFilterAny
                            : t.oshiAllShort}
                      </span>
                      <ChevronDown className="w-3 h-3 text-[#1a2638] shrink-0 ml-0.5" />
                    </span>
                  </button>
                </div>
              </div>

              <div className="cnc-groove shrink-0" />

              {/* HARDWARE ZONE 3: 5 Identical World-Lit Dark-Gunmetal 3D Knurled Chrome Rotary Knobs */}
              <div className="px-2 sm:px-3.5 py-1.5 grid grid-cols-5 gap-1 items-center shrink-0">
                <PrecisionRotaryKnob
                  label={t.groupLabel}
                  options={lbGenKnobOptions}
                  value={lbFilters.genFilter}
                  dimWhenValue="ANY"
                  startAngle={-105}
                  onChange={(val) => updateLeaderboardFilters({ genFilter: val })}
                />
                <PrecisionRotaryKnob
                  label={t.countLabel}
                  options={lbCountKnobOptions}
                  value={String(lbFilters.questionCount)}
                  dimWhenValue="ANY"
                  startAngle={-65}
                  onChange={(val) =>
                    updateLeaderboardFilters({
                      questionCount: val === 'ANY' ? 'ANY' : Number(val),
                    })
                  }
                />
                <PrecisionRotaryKnob
                  label={t.timeLabel}
                  options={lbTimeKnobOptions}
                  value={lbFilters.timeLimit}
                  dimWhenValue="ANY"
                  startAngle={-55}
                  onChange={(val) =>
                    updateLeaderboardFilters({
                      timeLimit: val as 'ANY' | '0' | '15' | '30',
                    })
                  }
                />
                <PrecisionRotaryKnob
                  label={t.yearLabel}
                  options={lbYearKnobOptions}
                  value={lbFilters.yearRange}
                  dimWhenValue="ANY"
                  startAngle={-25}
                  onChange={(val) => updateLeaderboardFilters({ yearRange: val })}
                />
                <PrecisionRotaryKnob
                  label={uiLang === 'ZH' ? '人聲定位' : t.offsetLabel}
                  options={lbOffsetKnobOptions}
                  value={lbFilters.playOffset}
                  dimWhenValue="ANY"
                  startAngle={25}
                  onChange={(val) =>
                    updateLeaderboardFilters({
                      playOffset: val as PlayOffsetMode | 'ANY',
                    })
                  }
                />
              </div>

              <div className="cnc-groove shrink-0" />

              {/* Scrollable Top 50 Dark-Glass Standings */}
              <div className="flex-1 min-h-[190px] sm:min-h-[210px] overflow-y-auto jb-scroll mx-3 sm:mx-4 my-2.5 sm:my-3 rounded-[8px] bg-[#0c1422] border border-slate-700/90 shadow-[inset_0_4px_12px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.55)] p-2 space-y-1.5">
              {lbLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-sky-200">
                  <Disc3 className="w-7 h-7 animate-spin text-[#4ce4ff]" />
                  <span className="text-xs font-bold">{t.lbLoading}</span>
                </div>
              ) : lbEntries.length === 0 ? (
                <div className="py-12 text-center text-xs font-bold text-slate-300/80 px-4">
                  {t.lbEmpty}
                </div>
              ) : (
                lbEntries.map((entry) => {
                  const isMine = submittedLbRun?.runId === entry.runId;
                  const medalCls =
                    entry.rank === 1
                      ? 'bg-gradient-to-b from-[#f5e5ba] to-[#b5944d] text-[#1c1406] border-[#fff6dd]'
                      : entry.rank === 2
                        ? 'bg-gradient-to-b from-[#e2e8f0] to-[#94a3b8] text-[#0f172a] border-white/80'
                        : entry.rank === 3
                          ? 'bg-gradient-to-b from-[#e5b38c] to-[#a1653c] text-[#241005] border-[#fde2cc]'
                          : 'bg-[#172337] text-slate-200 border-slate-600/70';
                  return (
                    <div
                      key={`${entry.runId}-${entry.rank}`}
                      className={`px-2.5 py-2 rounded-[6px] border flex items-center justify-between gap-2.5 ${
                        isMine
                          ? 'bg-[#122b44] border-[#4ce4ff]/85 shadow-[0_0_12px_rgba(56,226,255,0.28)]'
                          : 'bg-[#101a2c] border-slate-700/65'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`w-7 h-7 rounded-full border font-mono text-[11px] font-black flex items-center justify-center shrink-0 ${medalCls}`}
                        >
                          {entry.rank}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white truncate">
                              {entry.playerName}
                            </span>
                            <span className="px-1.5 py-[1px] rounded bg-[#1d2e47] border border-sky-400/35 text-[9.5px] font-mono font-black text-[#7ee8ff] shrink-0">
                              {entry.rankBadge}
                            </span>
                            {isMine && (
                              <span className="px-1.5 py-[1px] rounded bg-emerald-500/20 border border-emerald-400/60 text-[9px] font-black text-emerald-200 shrink-0">
                                {t.partyYouTag}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-bold text-slate-400 truncate mt-0.5">
                            {formatEntryRulesSummary(entry)}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-black text-white tabular-nums leading-none">
                          {entry.score.toLocaleString()}
                        </div>
                        <div className="font-mono text-[10px] font-bold text-[#5eeeff] tabular-nums mt-0.5">
                          {entry.accuracy}% · ×{entry.maxCombo}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MINIMAL SCORE CARD LIGHTBOX & SNS SHARE MODAL ==================== */}
      {showShareModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowShareModal(false)}
        >
          <div
            className="w-full max-w-[368px] sm:max-w-[412px] flex flex-col gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top-Right Compact Icon Controls: Download / Copy | Close */}
            <div className="flex items-center justify-end gap-1.5">
              <div className="hw-key-slot">
                <button
                  type="button"
                  onClick={handleDownloadShareCard}
                  disabled={isGeneratingShareCard}
                  title={t.shareSaveCard}
                  aria-label={t.shareSaveCard}
                  className="hw-key w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer disabled:opacity-45"
                >
                  <Download className="w-[17px] h-[17px]" />
                </button>
              </div>
              <div className="hw-key-slot">
                <button
                  type="button"
                  onClick={handleCopyShareText}
                  title={copiedShareText ? t.shareCopiedText : t.shareCopyText}
                  aria-label={copiedShareText ? t.shareCopiedText : t.shareCopyText}
                  className={`w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer ${
                    copiedShareText ? 'brand-glass-key brand-glass-cyan-active' : 'hw-key'
                  }`}
                >
                  {copiedShareText ? (
                    <Check className="w-[17px] h-[17px] text-[#052e16]" />
                  ) : (
                    <Copy className="w-[17px] h-[17px]" />
                  )}
                </button>
              </div>
              <span aria-hidden="true" className="w-[1px] h-5 bg-slate-500/45 mx-0.5" />
              <div className="hw-key-slot">
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  title="Close"
                  aria-label="Close"
                  className="hw-key w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-[17px] h-[17px]" />
                </button>
              </div>
            </div>

            {/* Hero Score Card PNG (Full unobstructed preview) */}
            <div className="rounded-[12px] overflow-hidden bg-[#060c18] border border-slate-500/45 shadow-[0_24px_60px_rgba(0,0,0,0.92),0_0_24px_rgba(39,199,255,0.14)] flex items-center justify-center min-h-[320px]">
              {isGeneratingShareCard || !shareCardDataUrl ? (
                <div className="py-24 flex items-center justify-center">
                  <Disc3 className="w-9 h-9 animate-spin text-[#4ce4ff]" />
                </div>
              ) : (
                <img
                  src={shareCardDataUrl}
                  alt="Who's COVER? Score Card"
                  className="w-full max-h-[68svh] sm:max-h-[72vh] object-contain block"
                />
              )}
            </div>

            {/* Bottom Row: 5 Official Simple-Icons SNS Share Buttons (Instagram / LINE / Facebook / X / Threads) */}
            <div className="grid grid-cols-5 gap-2">
              <button
                type="button"
                onClick={handleInstagramShare}
                disabled={isGeneratingShareCard}
                title="Instagram (Stories / Feed)"
                aria-label="Instagram"
                className="h-[44px] rounded-[9px] bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] hover:brightness-105 text-white border border-white/25 shadow-[0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.42)] active:translate-y-[1px] transition flex items-center justify-center cursor-pointer disabled:opacity-45"
              >
                <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M7.03.084c-1.277.06-2.149.264-2.91.563a5.9 5.9 0 0 0-2.124 1.388a5.9 5.9 0 0 0-1.38 2.127C.321 4.926.12 5.8.064 7.076s-.069 1.688-.063 4.947s.021 3.667.083 4.947c.061 1.277.264 2.149.563 2.911c.308.789.72 1.457 1.388 2.123a5.9 5.9 0 0 0 2.129 1.38c.763.295 1.636.496 2.913.552c1.278.056 1.689.069 4.947.063s3.668-.021 4.947-.082c1.28-.06 2.147-.265 2.91-.563a5.9 5.9 0 0 0 2.123-1.388a5.9 5.9 0 0 0 1.38-2.129c.295-.763.496-1.636.551-2.912c.056-1.28.07-1.69.063-4.948c-.006-3.258-.02-3.667-.081-4.947c-.06-1.28-.264-2.148-.564-2.911a5.9 5.9 0 0 0-1.387-2.123a5.9 5.9 0 0 0-2.128-1.38c-.764-.294-1.636-.496-2.914-.55C15.647.009 15.236-.006 11.977 0S8.31.021 7.03.084m.14 21.693c-1.17-.05-1.805-.245-2.228-.408a3.7 3.7 0 0 1-1.382-.895a3.7 3.7 0 0 1-.9-1.378c-.165-.423-.363-1.058-.417-2.228c-.06-1.264-.072-1.644-.08-4.848c-.006-3.204.006-3.583.061-4.848c.05-1.169.246-1.805.408-2.228c.216-.561.477-.96.895-1.382a3.7 3.7 0 0 1 1.379-.9c.423-.165 1.057-.361 2.227-.417c1.265-.06 1.644-.072 4.848-.08c3.203-.006 3.583.006 4.85.062c1.168.05 1.804.244 2.227.408c.56.216.96.475 1.382.895s.681.817.9 1.378c.165.422.362 1.056.417 2.227c.06 1.265.074 1.645.08 4.848c.005 3.203-.006 3.583-.061 4.848c-.051 1.17-.245 1.805-.408 2.23c-.216.56-.477.96-.896 1.38a3.7 3.7 0 0 1-1.378.9c-.422.165-1.058.362-2.226.418c-1.266.06-1.645.072-4.85.079s-3.582-.006-4.848-.06m9.783-16.192a1.44 1.44 0 1 0 1.437-1.442a1.44 1.44 0 0 0-1.437 1.442M5.839 12.012a6.161 6.161 0 1 0 12.323-.024a6.162 6.162 0 0 0-12.323.024M8 12.008A4 4 0 1 1 12.008 16A4 4 0 0 1 8 12.008"
                  />
                </svg>
              </button>
              <a
                href={snsShareLinks.line}
                target="_blank"
                rel="noopener noreferrer"
                title="LINE"
                aria-label="LINE"
                className="h-[44px] rounded-[9px] bg-[#06C755] hover:brightness-105 text-white border border-[#036e2f] shadow-[0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] active:translate-y-[1px] transition flex items-center justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-[21px] h-[21px]" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M19.365 9.863a.631.631 0 0 1 0 1.261H17.61v1.125h1.755a.63.63 0 1 1 0 1.259h-2.386a.63.63 0 0 1-.627-.629V8.108c0-.345.282-.63.63-.63h2.386a.63.63 0 0 1-.003 1.26H17.61v1.125zm-3.855 3.016a.63.63 0 0 1-.631.627a.62.62 0 0 1-.51-.25l-2.443-3.317v2.94a.63.63 0 0 1-1.257 0V8.108a.627.627 0 0 1 .624-.628c.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63c.345 0 .63.285.63.63zm-5.741 0a.63.63 0 0 1-.631.629a.63.63 0 0 1-.627-.629V8.108c0-.345.282-.63.63-.63c.346 0 .628.285.628.63zm-2.466.629H4.917a.634.634 0 0 1-.63-.629V8.108c0-.345.285-.63.63-.63c.348 0 .63.285.63.63v4.141h1.756a.63.63 0 0 1 0 1.259M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608c.391.082.923.258 1.058.59c.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645c1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"
                  />
                </svg>
              </a>
              <a
                href={snsShareLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                title="Facebook"
                aria-label="Facebook"
                className="h-[44px] rounded-[9px] bg-[#1877F2] hover:brightness-105 text-white border border-[#0e4ca1] shadow-[0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] active:translate-y-[1px] transition flex items-center justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978c.401 0 .955.042 1.468.103a9 9 0 0 1 1.141.195v3.325a9 9 0 0 0-.653-.036a27 27 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.7 1.7 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103l-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647"
                  />
                </svg>
              </a>
              <a
                href={snsShareLinks.x}
                target="_blank"
                rel="noopener noreferrer"
                title="X"
                aria-label="X"
                className="h-[44px] rounded-[9px] bg-[#0b1018] hover:bg-[#151e2d] text-white border border-slate-500/65 shadow-[0_4px_12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.24)] active:translate-y-[1px] transition flex items-center justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M14.234 10.162L22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299l-.929-1.329L3.076 1.56h3.182l5.965 8.532l.929 1.329l7.754 11.09h-3.182z"
                  />
                </svg>
              </a>
              <a
                href={snsShareLinks.threads}
                target="_blank"
                rel="noopener noreferrer"
                title="Threads"
                aria-label="Threads"
                className="h-[44px] rounded-[9px] bg-[#141922] hover:bg-[#1f2634] text-white border border-slate-500/65 shadow-[0_4px_12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.24)] active:translate-y-[1px] transition flex items-center justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586c-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543c1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735c.798.361 1.348 1.204 1.348 2.47c0 3.387-3.907 5.232-7.22 5.232c-4.885 0-8.077-3.207-8.077-8.424c0-6.392 4.223-10.487 9.9-10.487c3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0C6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066c4.878 0 9.809-2.846 9.809-7.716c0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453c0-1.483 1.822-1.934 3.606-1.934c.678 0 1.34.045 1.927.173c-.422 1.927-1.671 3.215-3.508 3.214Z"
                  />
                </svg>
              </a>
            </div>
            {igShareToast && (
              <div className="text-[11px] font-bold text-[#7ee8ff] bg-[#091221]/95 border border-[#38e2ff]/40 rounded-[7px] px-3 py-1.5 text-center">
                {t.shareIgHint}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== CNC BRUSHED-ALUMINUM ABOUT NAMEPLATE MODAL ==================== */}
      {showAbout && (
        <div
          className="fixed inset-0 z-50 bg-[#040912]/80 flex items-center justify-center p-4"
          onClick={() => setShowAbout(false)}
        >
          <div
            className="cnc-faceplate w-full min-w-0 max-w-lg max-h-[90svh] !rounded-[12px] overflow-y-auto jb-scroll shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_0_2px_rgba(12,20,34,0.95)]"
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden="true" className="pointer-events-none absolute top-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute top-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[6px] right-[6px] w-[5px] h-[5px] rounded-full bg-slate-700 border border-slate-900 shadow-[0_0.5px_0_rgba(255,255,255,0.65)] z-20" />

            {/* Top CNC Brand Nameplate Bar */}
            <div className="px-4 py-2.5 flex items-center justify-between gap-3">
              <img
                src="/brand/caelora-digital-horizontal-black.svg"
                alt="曜映數位科技 Caelora Digital"
                className="h-6 opacity-90 drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]"
              />
              <div className="hw-key-slot shrink-0">
                <button
                  onClick={() => setShowAbout(false)}
                  aria-label="Close"
                  className="hw-key p-1 rounded-[4px] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="cnc-groove" />

            {/* Recessed Dark-Glass Disclaimer Plaque */}
            <div className="px-4 py-3">
              <div className="rounded-[7px] bg-gradient-to-b from-[#0b1322] via-[#101c30] to-[#09111e] border border-slate-700/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.6)] p-3">
                <p className="text-xs text-[#cad8e8] leading-relaxed">{t.aboutDisclaimer}</p>
              </div>
            </div>

            <div className="cnc-groove" />

            {/* Engraved Product Directory Bay with Seeburg Bone-Parchment Plaques */}
            <div className="px-4 py-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black text-[#121f32] uppercase tracking-wider drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]">
                  {t.moreWorks}
                </span>
                <span className="w-[6px] h-[6px] rounded-full bg-[#27c7ff] border border-slate-900 shadow-[0_0_6px_#27c7ff]" />
              </div>

              <div className="rounded-[8px] bg-[#0c1422] border border-slate-700/90 shadow-[inset_0_4px_12px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.55)] p-1.5 space-y-1.5">
                {[
                  {
                    href: 'https://gts.caeloradigital.com/',
                    code: 'A1',
                    label: t.aboutWorks.gts,
                  },
                  {
                    href: 'https://gacha.caeloradigital.com/',
                    code: 'A2',
                    label: t.aboutWorks.gacha,
                  },
                  {
                    href: 'https://wipesub.com/',
                    code: 'A3',
                    label: t.aboutWorks.wipesub,
                  },
                ].map((prod) => (
                  <a
                    key={prod.code}
                    href={prod.href}
                    target="_blank"
                    rel="noreferrer"
                    className="ticket-paper-surface relative px-2.5 py-2 rounded-[5px] border border-slate-400/75 hover:brightness-105 transition flex items-center justify-between gap-2 overflow-hidden group"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#0284c7] via-[#4f6bff] to-[#0284c7] opacity-80"
                    />
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-[2px] rounded-[3px] bg-[#132033] text-[#6ee7ff] font-mono text-[10px] font-black shrink-0">
                        {prod.code}
                      </span>
                      <span className="text-xs font-black text-[#0f172a] truncate">
                        {prod.label}
                      </span>
                    </span>
                    <span className="hw-key-slot shrink-0">
                      <span className="hw-key px-1.5 py-0.5 rounded-[4px] inline-flex items-center">
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#0f172a]" />
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <div className="cnc-groove" />

            {/* Bottom CNC Contact Bay — 曜映數位科技 Caelora Digital */}
            <div className="px-4 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-black text-[#121f32] tracking-wide drop-shadow-[0_1px_0_rgba(255,255,255,0.5)] truncate">
                  {t.contactHeading}
                </span>
                <span className="text-[9.5px] font-mono font-bold text-[#1f3047] shrink-0">
                  曜映數位 Caelora Digital
                </span>
              </div>

              <div className="rounded-[7px] bg-gradient-to-b from-[#0b1322] via-[#101c30] to-[#09111e] border border-slate-700/90 shadow-[inset_0_3px_10px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.6)] px-3 py-2 flex items-center justify-between gap-2">
                <a
                  href="mailto:contact@caeloradigital.com"
                  className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#e6f4ff] hover:text-[#66ebff] transition min-w-0"
                >
                  <Mail className="w-3.5 h-3.5 text-[#5ce1ff] shrink-0" />
                  <span className="truncate">contact@caeloradigital.com</span>
                </a>
                <div className="hw-key-slot shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const email = 'contact@caeloradigital.com';
                      try {
                        await navigator.clipboard.writeText(email);
                      } catch {
                        const ta = document.createElement('textarea');
                        ta.value = email;
                        document.body.appendChild(ta);
                        ta.select();
                        document.execCommand('copy');
                        document.body.removeChild(ta);
                      }
                      setCopiedCompanyEmail(true);
                      window.setTimeout(() => setCopiedCompanyEmail(false), 2000);
                    }}
                    className={`px-2.5 py-1 rounded-[4px] text-[10.5px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                      copiedCompanyEmail ? 'brand-glass-key brand-glass-cyan-active' : 'hw-key'
                    }`}
                  >
                    {copiedCompanyEmail ? (
                      <>
                        <Check className="w-3 h-3 shrink-0" />
                        <span>{t.contactCopiedBtn}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 shrink-0" />
                        <span>{t.contactCopyBtn}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
