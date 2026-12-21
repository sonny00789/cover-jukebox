/**
 * Cloudflare Pages Function: /api/leaderboard
 * Backed by Cloudflare D1 binding `LEADERBOARD_DB` (table: leaderboard_entries).
 * Fine-grained ranking by all 9 Lobby Panel settings:
 *   branch, songType, includeCollabs, talentFilter (Oshi), genFilter (Unit),
 *   questionCount, timeLimit, yearRange, playOffset.
 */

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean; meta?: { last_row_id?: number; changes?: number } }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface Env {
  LEADERBOARD_DB?: D1Database;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const VALID_BRANCHES = new Set(['ALL', 'hololive', 'HOLOSTARS']);
const VALID_SONG_TYPES = new Set(['all', 'original', 'cover']);
const VALID_OFFSETS = new Set(['vocal', 'verse', 'intro']);
const VALID_YEAR_RANGES = new Set(['2017-2026', '2024-2026', '2021-2023', '2017-2020']);
const VALID_TIME_LIMITS = new Set([0, 15, 30]);
const VALID_MODES = new Set(['solo', 'party']);
const VALID_BADGES = new Set(['SSS', 'S', 'A', 'B', 'C']);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, maxLen);
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function buildBoardKey(p: {
  branch: string;
  songType: string;
  includeCollabs: number;
  talentFilter: string;
  genFilter: string;
  questionCount: number;
  timeLimit: number;
  yearRange: string;
  playOffset: string;
}): string {
  return [
    p.branch,
    p.songType,
    p.includeCollabs ? '1' : '0',
    p.talentFilter,
    p.genFilter,
    String(p.questionCount),
    String(p.timeLimit),
    p.yearRange,
    p.playOffset,
  ].join('|');
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const db = context.env.LEADERBOARD_DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'LEADERBOARD_DB binding not configured' }, 503);
  }

  try {
    const url = new URL(context.request.url);
    const limit = clampInt(url.searchParams.get('limit'), 1, 100, 50);

    const whereClauses: string[] = [];
    const params: unknown[] = [];

    const boardKeyParam = sanitizeText(url.searchParams.get('boardKey'), 180);
    if (boardKeyParam) {
      whereClauses.push('board_key = ?');
      params.push(boardKeyParam);
    } else {
      const branch = url.searchParams.get('branch');
      if (branch && branch !== 'ANY' && VALID_BRANCHES.has(branch)) {
        whereClauses.push('branch = ?');
        params.push(branch);
      }

      const songType = url.searchParams.get('songType');
      if (songType && songType !== 'ANY' && VALID_SONG_TYPES.has(songType)) {
        whereClauses.push('song_type = ?');
        params.push(songType);
      }

      const collabs = url.searchParams.get('includeCollabs');
      if (collabs === '0' || collabs === '1') {
        whereClauses.push('include_collabs = ?');
        params.push(Number(collabs));
      }

      const talent = url.searchParams.get('talentFilter');
      if (talent !== null && talent !== 'ANY') {
        whereClauses.push('talent_filter = ?');
        params.push(sanitizeText(talent, 64));
      }

      const gen = url.searchParams.get('genFilter');
      if (gen !== null && gen !== 'ANY') {
        whereClauses.push('gen_filter = ?');
        params.push(sanitizeText(gen, 64));
      }

      const qCount = url.searchParams.get('questionCount');
      if (qCount && qCount !== 'ANY') {
        const qNum = clampInt(qCount, 1, 30, 10);
        whereClauses.push('question_count = ?');
        params.push(qNum);
      }

      const tLimit = url.searchParams.get('timeLimit');
      if (tLimit !== null && tLimit !== '' && tLimit !== 'ANY') {
        const tNum = Number(tLimit);
        if (VALID_TIME_LIMITS.has(tNum)) {
          whereClauses.push('time_limit = ?');
          params.push(tNum);
        }
      }

      const yRange = url.searchParams.get('yearRange');
      if (yRange && yRange !== 'ANY' && VALID_YEAR_RANGES.has(yRange)) {
        whereClauses.push('year_range = ?');
        params.push(yRange);
      }

      const pOffset = url.searchParams.get('playOffset');
      if (pOffset && pOffset !== 'ANY' && VALID_OFFSETS.has(pOffset)) {
        whereClauses.push('play_offset = ?');
        params.push(pOffset);
      }
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const listSql = `
      SELECT id, run_id, board_key, player_name, score, accuracy, correct_count, question_count,
             max_combo, rank_badge, rank_title, branch, song_type, include_collabs,
             talent_filter, gen_filter, time_limit, year_range, play_offset,
             filter_tag, mode, fastest_song, fastest_ms, created_at
      FROM leaderboard_entries
      ${whereSql}
      ORDER BY score DESC, accuracy DESC, max_combo DESC, created_at ASC
      LIMIT ?
    `;

    const countSql = `SELECT COUNT(*) AS total FROM leaderboard_entries ${whereSql}`;

    const [rowsRes, countRes] = await Promise.all([
      db
        .prepare(listSql)
        .bind(...params, limit)
        .all(),
      db
        .prepare(countSql)
        .bind(...params)
        .first<{ total: number }>(),
    ]);

    const entries = (rowsRes.results || []).map((r: any, idx: number) => ({
      rank: idx + 1,
      id: Number(r.id),
      runId: String(r.run_id),
      boardKey: String(r.board_key),
      playerName: String(r.player_name),
      score: Number(r.score),
      accuracy: Number(r.accuracy),
      correctCount: Number(r.correct_count),
      questionCount: Number(r.question_count),
      maxCombo: Number(r.max_combo),
      rankBadge: String(r.rank_badge),
      rankTitle: String(r.rank_title),
      branch: String(r.branch),
      songType: String(r.song_type),
      includeCollabs: Boolean(Number(r.include_collabs)),
      talentFilter: String(r.talent_filter || ''),
      genFilter: String(r.gen_filter || ''),
      timeLimit: Number(r.time_limit) > 0 ? Number(r.time_limit) : null,
      yearRange: String(r.year_range || '2017-2026'),
      playOffset: String(r.play_offset || 'vocal'),
      filterTag: String(r.filter_tag),
      mode: String(r.mode),
      fastestSong: String(r.fastest_song || ''),
      fastestMs: r.fastest_ms !== null && r.fastest_ms !== undefined ? Number(r.fastest_ms) : null,
      createdAt: String(r.created_at),
    }));

    return jsonResponse({
      ok: true,
      source: 'cloud',
      total: Number(countRes?.total ?? entries.length),
      entries,
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'leaderboard_get_error', message: String(err) }));
    return jsonResponse({ ok: false, error: 'Failed to load leaderboard' }, 500);
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const db = context.env.LEADERBOARD_DB;
  if (!db) {
    return jsonResponse({ ok: false, error: 'LEADERBOARD_DB binding not configured' }, 503);
  }

  let body: any;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload' }, 400);
  }

  const runId = sanitizeText(body?.runId, 64);
  const playerName = sanitizeText(body?.playerName, 20);
  if (!runId || !playerName) {
    return jsonResponse({ ok: false, error: 'playerName and runId are required' }, 400);
  }

  const questionCount = clampInt(body?.questionCount, 1, 30, 10);
  const correctCount = clampInt(body?.correctCount, 0, questionCount, 0);
  const maxPossibleScore = questionCount * 1500 + questionCount * questionCount * 100;
  const score = clampInt(body?.score, 0, Math.max(50000, maxPossibleScore), 0);
  const accuracy = clampInt(body?.accuracy, 0, 100, Math.round((correctCount / questionCount) * 100));
  const maxCombo = clampInt(body?.maxCombo, 0, questionCount, 0);
  const rawBadge = sanitizeText(body?.rankBadge, 8).replace(/\s*RANK/i, '').toUpperCase();
  const rankBadge = VALID_BADGES.has(rawBadge) ? rawBadge : 'C';
  const rankTitle = sanitizeText(body?.rankTitle, 40) || 'Player';
  const rawBranch = sanitizeText(body?.branch, 16);
  const branch = VALID_BRANCHES.has(rawBranch) ? rawBranch : 'ALL';
  const rawSongType = sanitizeText(body?.songType, 16);
  const songType = VALID_SONG_TYPES.has(rawSongType) ? rawSongType : 'all';
  const includeCollabs = body?.includeCollabs ? 1 : 0;
  const talentFilter = sanitizeText(body?.talentFilter, 64);
  const genFilter = sanitizeText(body?.genFilter, 64);
  const rawTime = body?.timeLimit === null || body?.timeLimit === undefined ? 0 : Number(body.timeLimit);
  const timeLimit = VALID_TIME_LIMITS.has(rawTime) ? rawTime : 0;
  const rawYear = sanitizeText(body?.yearRange, 16);
  const yearRange = VALID_YEAR_RANGES.has(rawYear) ? rawYear : '2017-2026';
  const rawOffset = sanitizeText(body?.playOffset, 16);
  const playOffset = VALID_OFFSETS.has(rawOffset) ? rawOffset : 'vocal';
  const filterTag = sanitizeText(body?.filterTag, 80) || 'hololive production';
  const rawMode = sanitizeText(body?.mode, 12).toLowerCase();
  const mode = VALID_MODES.has(rawMode) ? rawMode : 'solo';
  const fastestSong = sanitizeText(body?.fastestSong, 80);
  const fastestMs =
    typeof body?.fastestMs === 'number' && Number.isFinite(body.fastestMs) && body.fastestMs > 0
      ? clampInt(body.fastestMs, 50, 120000, 1000)
      : null;

  const boardKey = buildBoardKey({
    branch,
    songType,
    includeCollabs,
    talentFilter,
    genFilter,
    questionCount,
    timeLimit,
    yearRange,
    playOffset,
  });

  try {
    const existing = await db
      .prepare(
        `SELECT id, run_id, board_key, score, accuracy, max_combo, created_at
         FROM leaderboard_entries WHERE run_id = ?`
      )
      .bind(runId)
      .first<any>();

    let createdAt = existing?.created_at ? String(existing.created_at) : new Date().toISOString();
    let finalBoardKey = existing?.board_key ? String(existing.board_key) : boardKey;
    let finalScore = score;
    let finalAcc = accuracy;
    let finalCombo = maxCombo;

    if (!existing) {
      await db
        .prepare(
          `INSERT INTO leaderboard_entries (
            run_id, board_key, player_name, score, accuracy, correct_count, question_count,
            max_combo, rank_badge, rank_title, branch, song_type, include_collabs,
            talent_filter, gen_filter, time_limit, year_range, play_offset,
            filter_tag, mode, fastest_song, fastest_ms, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          runId,
          boardKey,
          playerName,
          score,
          accuracy,
          correctCount,
          questionCount,
          maxCombo,
          rankBadge,
          rankTitle,
          branch,
          songType,
          includeCollabs,
          talentFilter,
          genFilter,
          timeLimit,
          yearRange,
          playOffset,
          filterTag,
          mode,
          fastestSong,
          fastestMs,
          createdAt
        )
        .run();
    } else {
      finalScore = Number(existing.score);
      finalAcc = Number(existing.accuracy);
      finalCombo = Number(existing.max_combo);
    }

    // Rank strictly within the exact same 9-dimension panel combination (board_key) for 100% fair comparison!
    const [rankRow, totalRow] = await Promise.all([
      db
        .prepare(
          `SELECT COUNT(*) + 1 AS rank
           FROM leaderboard_entries
           WHERE board_key = ?
             AND (
               score > ?
               OR (score = ? AND accuracy > ?)
               OR (score = ? AND accuracy = ? AND max_combo > ?)
               OR (score = ? AND accuracy = ? AND max_combo = ? AND created_at < ?)
             )`
        )
        .bind(
          finalBoardKey,
          finalScore,
          finalScore,
          finalAcc,
          finalScore,
          finalAcc,
          finalCombo,
          finalScore,
          finalAcc,
          finalCombo,
          createdAt
        )
        .first<{ rank: number }>(),
      db
        .prepare(`SELECT COUNT(*) AS total FROM leaderboard_entries WHERE board_key = ?`)
        .bind(finalBoardKey)
        .first<{ total: number }>(),
    ]);

    return jsonResponse(
      {
        ok: true,
        source: 'cloud',
        runId,
        boardKey: finalBoardKey,
        rank: Number(rankRow?.rank ?? 1),
        total: Number(totalRow?.total ?? 1),
        duplicate: Boolean(existing),
      },
      existing ? 200 : 201
    );
  } catch (err) {
    console.error(JSON.stringify({ event: 'leaderboard_post_error', message: String(err) }));
    return jsonResponse({ ok: false, error: 'Failed to save leaderboard score' }, 500);
  }
}
