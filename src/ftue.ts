import type { CoverSong, QuizQuestion } from './types';
import type { UiLang } from './i18n';

export const WELCOME_DONE_KEY = 'whos_cover_welcome_done_v1';
export const FIRST_GAME_DONE_KEY = 'whos_cover_first_game_v1';
export const COACH_HINTS_KEY = 'whos_cover_coach_hints_v1';

export type CoachHintId =
  | 'quiz_q1_cue'
  | 'quiz_q1_reveal'
  | 'quiz_q2_controls'
  | 'hesitate_extend'
  | 'result_rank_share'
  | 'first_arch_knock'
  | 'lobby_setup_first';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function resolveStorage(custom?: StorageLike | null): StorageLike | null {
  if (custom !== undefined) return custom;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function isWelcomeDone(storage?: StorageLike | null): boolean {
  const s = resolveStorage(storage);
  if (!s) return false;
  try {
    return s.getItem(WELCOME_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeDone(storage?: StorageLike | null): void {
  const s = resolveStorage(storage);
  if (!s) return;
  try {
    s.setItem(WELCOME_DONE_KEY, '1');
  } catch {
    // ignore private-mode quota failures
  }
}

export function isFirstGameDone(storage?: StorageLike | null): boolean {
  const s = resolveStorage(storage);
  if (!s) return false;
  try {
    return s.getItem(FIRST_GAME_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markFirstGameDone(storage?: StorageLike | null): void {
  const s = resolveStorage(storage);
  if (!s) return;
  try {
    s.setItem(FIRST_GAME_DONE_KEY, '1');
  } catch {
    // ignore
  }
}

export function resetOnboardingState(storage?: StorageLike | null): void {
  const s = resolveStorage(storage);
  if (!s) return;
  try {
    s.removeItem(WELCOME_DONE_KEY);
    s.removeItem(FIRST_GAME_DONE_KEY);
    s.removeItem(COACH_HINTS_KEY);
  } catch {
    // ignore
  }
}

export function loadSeenCoachHints(storage?: StorageLike | null): Set<CoachHintId> {
  const s = resolveStorage(storage);
  if (!s) return new Set();
  try {
    const raw = s.getItem(COACH_HINTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is CoachHintId => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

export function hasSeenCoachHint(id: CoachHintId, storage?: StorageLike | null): boolean {
  return loadSeenCoachHints(storage).has(id);
}

export function markCoachHintSeen(id: CoachHintId, storage?: StorageLike | null): boolean {
  const seen = loadSeenCoachHints(storage);
  if (seen.has(id)) return false;
  seen.add(id);
  const s = resolveStorage(storage);
  if (s) {
    try {
      s.setItem(COACH_HINTS_KEY, JSON.stringify([...seen]));
    } catch {
      // ignore
    }
  }
  return true;
}

/**
 * Decides whether to show the compact Welcome Split-Intent Card on landing:
 * - Never interrupts ?room= Party invite joins
 * - ?ftue=1 resets onboarding state & displays fresh first-visit flow for QA/replay
 * - ?ftue=0 suppresses welcome card
 * - Otherwise shows strictly once on first visit (persisted in localStorage)
 */
export function shouldShowWelcomeOnLoad(search: string, storage?: StorageLike | null): boolean {
  const params = new URLSearchParams(search);
  if (params.get('room')) return false;
  if (params.get('ftue') === '1') {
    resetOnboardingState(storage);
    return true;
  }
  if (params.get('ftue') === '0') return false;
  return !isWelcomeDone(storage);
}

/**
 * Verified iconic solo original tracks in public/data/cover-songs.json (all verified playableInEmbed=true).
 * Gently front-loaded into Q1..Q3 of a brand-new player's REAL first solo game when present in the active pool,
 * delivering an immediate high-recognition dopamine hook without creating a separate "fake" mini-quiz.
 */
const GLOBAL_GUARANTEE_SEED_IDS = [
  'a51VH9BYzZA', // Hoshimachi Suisei — Stellar Stellar (2021)
  'vV-5W7SFHDc', // Houshou Marine — I'm Your Treasure Box (2022)
  'WGgEFoI9MhE', // Gawr Gura — REFLECT (2021)
  '8ZP5eqm4JqM', // Hoshimachi Suisei — BIBBIDIBA (2024)
  'pFgUluV_00s', // Shirakami Fubuki — Say! Fanfare! (2020)
  'j6P_m6adkgc', // Nekomata Okayu — Mogu Mogu YUMMY! (2021)
  'na6bysYNuS0', // Hakos Baelz — PLAY DICE! (2022)
  'Ud73fm4Uoq0', // Tokoyami Towa — Palette (2021)
  'X9zw0QF12Kc', // Sakura Miko — Sakurakaze (2020)
  '5y3xh8gs24c', // Mori Calliope — Excuse My Rudeness, But Could You Please RIP? (2020)
] as const;

const ID_GUARANTEE_SEED_IDS = [
  'SF-_47-oCtk', // Kobo Kanaeru — Mantra Hujan (2022)
  'stmZAThUl64', // Moona Hoshinova — High Tide (2022)
  'a51VH9BYzZA', // Hoshimachi Suisei — Stellar Stellar (2021)
  'vV-5W7SFHDc', // Houshou Marine — I'm Your Treasure Box (2022)
  'WGgEFoI9MhE', // Gawr Gura — REFLECT (2021)
  '8ZP5eqm4JqM', // Hoshimachi Suisei — BIBBIDIBA (2024)
] as const;

export function normalizeSongTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, '');
}

function deterministicOrderOptions(options: CoverSong[], seedKey: string): CoverSong[] {
  let h = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const arr = [...options];
  for (let i = arr.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Reorders the front 3 tracks of a shuffled real quiz pool to verified iconic solo originals
 * (with 3 distinct talents & titles) strictly for a new player's very first solo game.
 * Only picks songs that ALREADY exist in `shuffledPool` so user filters are 100% respected.
 */
export function applyFirstGameGuaranteeSeed(
  shuffledPool: readonly CoverSong[],
  uiLang: UiLang,
  badIds?: ReadonlySet<string>,
  seedSlots = 3
): CoverSong[] {
  if (shuffledPool.length < 4) return [...shuffledPool];

  const byId = new Map<string, CoverSong>();
  for (const s of shuffledPool) {
    if (!byId.has(s.id)) byId.set(s.id, s);
  }

  const seedOrder = uiLang === 'ID' ? ID_GUARANTEE_SEED_IDS : GLOBAL_GUARANTEE_SEED_IDS;
  const front: CoverSong[] = [];
  const usedIds = new Set<string>();
  const usedTalents = new Set<string>();
  const usedTitles = new Set<string>();

  for (const id of seedOrder) {
    if (front.length >= seedSlots) break;
    if (badIds?.has(id)) continue;
    const hit = byId.get(id);
    if (!hit) continue;
    const nt = normalizeSongTitle(hit.title);
    if (usedIds.has(hit.id) || usedTalents.has(hit.talent) || usedTitles.has(nt)) continue;
    usedIds.add(hit.id);
    usedTalents.add(hit.talent);
    usedTitles.add(nt);
    front.push(hit);
  }

  if (front.length === 0) return [...shuffledPool];
  return [...front, ...shuffledPool.filter((s) => !usedIds.has(s.id))];
}

/**
 * Guarantees a replaced question ALWAYS maintains 4 unique options (answer + 3 distractors),
 * even if nextSong was previously one of curQ's distractors or after multiple consecutive replacements.
 */
export function buildReplacementQuestion(
  curQ: QuizQuestion,
  nextSong: CoverSong,
  refillTiers: readonly (readonly CoverSong[])[],
  badIds?: ReadonlySet<string>,
  shuffleFn: (arr: CoverSong[]) => CoverSong[] = (arr) => deterministicOrderOptions(arr, nextSong.id)
): QuizQuestion {
  const usedIds = new Set<string>([nextSong.id, curQ.answer.id]);
  const usedTitles = new Set<string>([normalizeSongTitle(nextSong.title)]);
  const distractors: CoverSong[] = [];

  // 1. Preserve valid existing distractors that don't collide with nextSong or badIds
  for (const o of curQ.options) {
    if (distractors.length >= 3) break;
    if (usedIds.has(o.id) || badIds?.has(o.id)) continue;
    const nt = normalizeSongTitle(o.title);
    if (usedTitles.has(nt)) continue;
    usedIds.add(o.id);
    usedTitles.add(nt);
    distractors.push(o);
  }

  // 2. Refill any missing slots from progressive candidate tiers until strictly 3 distractors (4 total options)
  for (const tier of refillTiers) {
    if (distractors.length >= 3) break;
    if (!tier || tier.length === 0) continue;
    for (const c of shuffleFn([...tier])) {
      if (distractors.length >= 3) break;
      if (usedIds.has(c.id) || badIds?.has(c.id)) continue;
      const nt = normalizeSongTitle(c.title);
      if (usedTitles.has(nt)) continue;
      usedIds.add(c.id);
      usedTitles.add(nt);
      distractors.push(c);
    }
  }

  // 3. Last-resort pass ignoring badIds on distractors (distractors are never played as audio!) so options NEVER drop below 4
  if (distractors.length < 3) {
    for (const tier of refillTiers) {
      if (distractors.length >= 3) break;
      if (!tier || tier.length === 0) continue;
      for (const c of tier) {
        if (distractors.length >= 3) break;
        if (c.id === nextSong.id || distractors.some((d) => d.id === c.id)) continue;
        const nt = normalizeSongTitle(c.title);
        if (usedTitles.has(nt)) continue;
        usedTitles.add(nt);
        distractors.push(c);
      }
    }
  }

  return {
    answer: nextSong,
    options: shuffleFn([nextSong, ...distractors.slice(0, 3)]),
  };
}
