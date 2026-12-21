import type { BranchKey, GameSettings, PlayOffsetMode, SongTypeFilter } from './types';

export interface LeaderboardFilterQuery {
  branch: BranchKey | 'ANY';
  songType: SongTypeFilter | 'ANY';
  includeCollabs: 'ANY' | '0' | '1';
  talentFilter: string; // 'ANY' = ignore, '' = all talents (no oshi lock), '<name>' = exact oshi
  genFilter: string; // 'ANY' = ignore, '' = all units, '<gen>' = exact unit/gen
  questionCount: number | 'ANY';
  timeLimit: 'ANY' | '0' | '15' | '30';
  yearRange: string; // 'ANY' or exact yearRange id
  playOffset: PlayOffsetMode | 'ANY';
}

export interface LeaderboardEntry {
  rank: number;
  runId: string;
  boardKey: string;
  playerName: string;
  score: number;
  accuracy: number;
  correctCount: number;
  questionCount: number;
  maxCombo: number;
  rankBadge: string;
  rankTitle: string;
  branch: BranchKey;
  songType: SongTypeFilter;
  includeCollabs: boolean;
  talentFilter: string;
  genFilter: string;
  timeLimit: number | null;
  yearRange: string;
  playOffset: PlayOffsetMode;
  filterTag: string;
  mode: 'solo' | 'party';
  fastestSong?: string;
  fastestMs?: number | null;
  createdAt: string;
}

export interface LeaderboardSubmitPayload {
  runId: string;
  playerName: string;
  score: number;
  accuracy: number;
  correctCount: number;
  questionCount: number;
  maxCombo: number;
  rankBadge: string;
  rankTitle: string;
  branch: BranchKey;
  songType: SongTypeFilter;
  includeCollabs: boolean;
  talentFilter: string;
  genFilter: string;
  timeLimit: number | null;
  yearRange: string;
  playOffset: PlayOffsetMode;
  filterTag: string;
  mode: 'solo' | 'party';
  fastestSong?: string;
  fastestMs?: number | null;
}

export interface LeaderboardListResult {
  source: 'cloud' | 'local';
  total: number;
  entries: LeaderboardEntry[];
}

export interface LeaderboardSubmitResult {
  source: 'cloud' | 'local';
  runId: string;
  boardKey: string;
  rank: number;
  total: number;
}

const LOCAL_LB_KEY = 'whos_cover_local_leaderboard_v2';

export function buildBoardKeyFromSettings(s: {
  branch: BranchKey;
  songType: SongTypeFilter;
  includeCollabs: boolean;
  talentFilter: string;
  genFilter: string;
  questionCount: number;
  timeLimit: number | null;
  yearRange: string;
  playOffset: PlayOffsetMode;
}): string {
  return [
    s.branch,
    s.songType,
    s.includeCollabs ? '1' : '0',
    s.talentFilter || '',
    s.genFilter || '',
    String(s.questionCount),
    String(s.timeLimit ?? 0),
    s.yearRange || '2017-2026',
    s.playOffset || 'vocal',
  ].join('|');
}

export function filtersFromGameSettings(s: GameSettings, actualQuestionCount?: number): LeaderboardFilterQuery {
  return {
    branch: s.branch,
    songType: s.songType,
    includeCollabs: s.includeCollabs ? '1' : '0',
    talentFilter: s.talentFilter || '',
    genFilter: s.genFilter || '',
    questionCount: actualQuestionCount && actualQuestionCount > 0 ? actualQuestionCount : s.questionCount,
    timeLimit: s.timeLimit === 15 ? '15' : s.timeLimit === 30 ? '30' : '0',
    yearRange: s.yearRange || '2017-2026',
    playOffset: s.playOffset || 'vocal',
  };
}

export function createBroadLeaderboardFilters(): LeaderboardFilterQuery {
  return {
    branch: 'ANY',
    songType: 'ANY',
    includeCollabs: 'ANY',
    talentFilter: 'ANY',
    genFilter: 'ANY',
    questionCount: 'ANY',
    timeLimit: 'ANY',
    yearRange: 'ANY',
    playOffset: 'ANY',
  };
}

export function isExactBoardQuery(q: LeaderboardFilterQuery): boolean {
  return (
    q.branch !== 'ANY' &&
    q.songType !== 'ANY' &&
    q.includeCollabs !== 'ANY' &&
    q.talentFilter !== 'ANY' &&
    q.genFilter !== 'ANY' &&
    q.questionCount !== 'ANY' &&
    q.timeLimit !== 'ANY' &&
    q.yearRange !== 'ANY' &&
    q.playOffset !== 'ANY'
  );
}

function sortEntries(list: Omit<LeaderboardEntry, 'rank'>[]): LeaderboardEntry[] {
  const sorted = [...list].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (b.maxCombo !== a.maxCombo) return b.maxCombo - a.maxCombo;
    return a.createdAt.localeCompare(b.createdAt);
  });
  return sorted.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

function readLocalEntries(): Omit<LeaderboardEntry, 'rank'>[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LB_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalEntries(list: Omit<LeaderboardEntry, 'rank'>[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(list.slice(0, 300)));
  } catch {
    // ignore storage quota errors
  }
}

function matchesFilterLocal(e: Omit<LeaderboardEntry, 'rank'>, q: LeaderboardFilterQuery): boolean {
  if (q.branch !== 'ANY' && e.branch !== q.branch) return false;
  if (q.songType !== 'ANY' && e.songType !== q.songType) return false;
  if (q.includeCollabs !== 'ANY' && (e.includeCollabs ? '1' : '0') !== q.includeCollabs) return false;
  if (q.talentFilter !== 'ANY' && (e.talentFilter || '') !== q.talentFilter) return false;
  if (q.genFilter !== 'ANY' && (e.genFilter || '') !== q.genFilter) return false;
  if (q.questionCount !== 'ANY' && e.questionCount !== q.questionCount) return false;
  if (q.timeLimit !== 'ANY' && String(e.timeLimit ?? 0) !== q.timeLimit) return false;
  if (q.yearRange !== 'ANY' && e.yearRange !== q.yearRange) return false;
  if (q.playOffset !== 'ANY' && e.playOffset !== q.playOffset) return false;
  return true;
}

export async function fetchLeaderboard(
  query: LeaderboardFilterQuery,
  limit = 50
): Promise<LeaderboardListResult> {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (isExactBoardQuery(query)) {
    const boardKey = buildBoardKeyFromSettings({
      branch: query.branch as BranchKey,
      songType: query.songType as SongTypeFilter,
      includeCollabs: query.includeCollabs === '1',
      talentFilter: query.talentFilter,
      genFilter: query.genFilter,
      questionCount: query.questionCount as number,
      timeLimit: query.timeLimit === '0' ? null : Number(query.timeLimit),
      yearRange: query.yearRange,
      playOffset: query.playOffset as PlayOffsetMode,
    });
    params.set('boardKey', boardKey);
  } else {
    params.set('branch', query.branch);
    params.set('songType', query.songType);
    params.set('includeCollabs', query.includeCollabs);
    params.set('talentFilter', query.talentFilter);
    params.set('genFilter', query.genFilter);
    params.set('questionCount', String(query.questionCount));
    params.set('timeLimit', query.timeLimit);
    params.set('yearRange', query.yearRange);
    params.set('playOffset', query.playOffset);
  }

  try {
    const res = await fetch(`/api/leaderboard?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.ok && Array.isArray(data.entries)) {
        return {
          source: 'cloud',
          total: Number(data.total ?? data.entries.length),
          entries: data.entries,
        };
      }
    }
  } catch {
    // Fall back cleanly on localhost dev/preview
  }

  const allLocal = readLocalEntries();
  const filtered = allLocal.filter((e) => matchesFilterLocal(e, query));
  const ranked = sortEntries(filtered);
  return {
    source: 'local',
    total: ranked.length,
    entries: ranked.slice(0, limit),
  };
}

export async function submitLeaderboardEntry(
  payload: LeaderboardSubmitPayload
): Promise<LeaderboardSubmitResult> {
  const boardKey = buildBoardKeyFromSettings({
    branch: payload.branch,
    songType: payload.songType,
    includeCollabs: payload.includeCollabs,
    talentFilter: payload.talentFilter,
    genFilter: payload.genFilter,
    questionCount: payload.questionCount,
    timeLimit: payload.timeLimit,
    yearRange: payload.yearRange,
    playOffset: payload.playOffset,
  });

  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.ok) {
        return {
          source: 'cloud',
          runId: String(data.runId || payload.runId),
          boardKey: String(data.boardKey || boardKey),
          rank: Number(data.rank ?? 1),
          total: Number(data.total ?? 1),
        };
      }
    }
  } catch {
    // Fall back cleanly on localhost dev/preview
  }

  const existing = readLocalEntries();
  const already = existing.find((e) => e.runId === payload.runId);
  const nextList = already
    ? existing
    : [
        ...existing,
        {
          ...payload,
          boardKey,
          createdAt: new Date().toISOString(),
        },
      ];
  writeLocalEntries(nextList);
  const sameBoard = nextList.filter((e) => e.boardKey === boardKey);
  const ranked = sortEntries(sameBoard);
  const mine = ranked.find((e) => e.runId === payload.runId);
  return {
    source: 'local',
    runId: payload.runId,
    boardKey,
    rank: mine?.rank ?? 1,
    total: ranked.length,
  };
}
