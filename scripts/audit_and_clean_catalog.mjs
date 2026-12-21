/**
 * Full YouTube Playability, Embeddability & Duration Auditor for Who's COVER?
 *
 * Stage 1: Fast YouTube oEmbed check across all songs (catches 401/403/404 private/deleted/disabled-embed).
 * Stage 2: Polite concurrent YouTube watch-page metadata audit for oEmbed-200 videos to extract:
 *          - playabilityStatus.status (catches UNPLAYABLE members-only, LOGIN_REQUIRED, ERROR, AGE_CHECK)
 *          - playableInEmbed (catches Error 150/101 content-ID embed blocks)
 *          - lengthSeconds (exact duration in seconds for accurate vocal/verse start cue!)
 *
 * Safety:
 * - Never attempts to bypass any rate-limit or CAPTCHA; aborts Stage 2 cleanly if HTTP 429 / consent gate occurs.
 * - Writes full JSON audit report to scratch dir before modifying public/data/cover-songs.json.
 */

import fs from 'node:fs';
import path from 'node:path';

const CATALOG_PATH = path.resolve('public/data/cover-songs.json');
const REPORT_PATH = process.argv[2] || path.resolve('catalog_audit_report.json');
const DRY_RUN = process.argv.includes('--dry-run');

const OEMBED_CONCURRENCY = 24;
const WATCH_CONCURRENCY = 16;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, options = {}, retries = 2) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch(url, { ...options, signal: ctrl.signal });
      clearTimeout(tid);
      if (res.status >= 500 && attempt < retries) {
        await sleep(350 * (attempt + 1));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(350 * (attempt + 1));
    }
  }
  throw lastErr;
}

async function runPool(items, concurrency, worker, onProgress) {
  let cursor = 0;
  let completed = 0;
  let aborted = false;

  async function next() {
    while (!aborted) {
      const idx = cursor++;
      if (idx >= items.length) return;
      const stop = await worker(items[idx], idx);
      completed++;
      if (onProgress && (completed % 500 === 0 || completed === items.length)) {
        onProgress(completed, items.length);
      }
      if (stop === 'ABORT') {
        aborted = true;
        return;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  return { completed, aborted };
}

async function main() {
  const raw = fs.readFileSync(CATALOG_PATH, 'utf8');
  const catalog = JSON.parse(raw);
  const songs = catalog.songs || [];
  const uniqueIds = [...new Set(songs.map((s) => s.id))];
  console.log(`Loaded ${songs.length} songs (${uniqueIds.length} unique YouTube IDs).`);

  // --- STAGE 1: oEmbed ---
  const t1 = Date.now();
  const oembedMap = new Map(); // id -> { status, error? }
  const oembedCounts = {};

  await runPool(
    uniqueIds,
    OEMBED_CONCURRENCY,
    async (id) => {
      try {
        const res = await fetchWithRetry(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(id)}&format=json`,
          { headers: { 'User-Agent': 'Mozilla/5.0' } },
          2
        );
        oembedMap.set(id, { status: res.status });
        oembedCounts[res.status] = (oembedCounts[res.status] || 0) + 1;
        if (res.status === 429) return 'ABORT';
      } catch (err) {
        oembedMap.set(id, { status: -1, error: String(err?.message || err) });
        oembedCounts.netErr = (oembedCounts.netErr || 0) + 1;
      }
    },
    (done, total) => {
      console.log(`[Stage 1 oEmbed] ${done}/${total} (${((Date.now() - t1) / 1000).toFixed(1)}s) counts=${JSON.stringify(oembedCounts)}`);
    }
  );

  const stage1PassedIds = uniqueIds.filter((id) => oembedMap.get(id)?.status === 200);
  const stage1FailedIds = uniqueIds.filter((id) => {
    const st = oembedMap.get(id)?.status;
    return st === 400 || st === 401 || st === 403 || st === 404;
  });
  console.log(`Stage 1 done in ${((Date.now() - t1) / 1000).toFixed(1)}s: passed=${stage1PassedIds.length}, definitiveFail=${stage1FailedIds.length}, counts=${JSON.stringify(oembedCounts)}`);

  // --- STAGE 2: Watch page playabilityStatus + playableInEmbed + lengthSeconds ---
  const t2 = Date.now();
  const watchMap = new Map();
  const watchCounts = { ok: 0, notOk: 0, notEmbeddable: 0, zeroDur: 0, shortDur: 0, parseMiss: 0, rateLimited: 0, netErr: 0 };

  const stage2Res = await runPool(
    stage1PassedIds,
    WATCH_CONCURRENCY,
    async (id) => {
      try {
        const res = await fetchWithRetry(
          `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&hl=en`,
          {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              'Accept-Language': 'en-US,en;q=0.9',
            },
          },
          2
        );
        if (res.status === 429) {
          watchCounts.rateLimited++;
          watchMap.set(id, { httpStatus: 429 });
          return 'ABORT';
        }
        const html = await res.text();
        if (/captcha|unusual traffic|sorry\/index/i.test(html) && !html.includes('playabilityStatus')) {
          watchCounts.rateLimited++;
          watchMap.set(id, { httpStatus: res.status, blocked: true });
          return 'ABORT';
        }

        const mSt = html.match(/"playabilityStatus":\{"status":"([^"]+)"(?:,"reason":"([^"]*)")?/);
        const mEmb = html.match(/"playableInEmbed":(true|false)/);
        const mDur = html.match(/"lengthSeconds":"(\d+)"/);
        const mLive = html.match(/"isLive":true/);
        const mUpcoming = html.match(/"isUpcoming":true/);

        const status = mSt?.[1] || 'UNKNOWN';
        const reason = mSt?.[2] || '';
        const playableInEmbed = mEmb ? mEmb[1] === 'true' : null;
        const duration = mDur ? Number(mDur[1]) : null;
        const isLive = Boolean(mLive);
        const isUpcoming = Boolean(mUpcoming);

        watchMap.set(id, { httpStatus: res.status, status, reason, playableInEmbed, duration, isLive, isUpcoming });

        if (status === 'UNKNOWN') {
          watchCounts.parseMiss++;
        } else if (status !== 'OK' || isUpcoming) {
          watchCounts.notOk++;
        } else if (playableInEmbed === false) {
          watchCounts.notEmbeddable++;
        } else if (duration === 0 && !isLive) {
          watchCounts.zeroDur++;
        } else {
          watchCounts.ok++;
          if (duration && duration <= 66) watchCounts.shortDur++;
        }
      } catch (err) {
        watchCounts.netErr++;
        watchMap.set(id, { error: String(err?.message || err) });
      }
    },
    (done, total) => {
      console.log(`[Stage 2 Watch] ${done}/${total} (${((Date.now() - t2) / 1000).toFixed(1)}s) counts=${JSON.stringify(watchCounts)}`);
    }
  );

  console.log(`Stage 2 done in ${((Date.now() - t2) / 1000).toFixed(1)}s: aborted=${stage2Res.aborted}, counts=${JSON.stringify(watchCounts)}`);

  // Classify removals vs kept
  const removed = [];
  const kept = [];
  const removalReasons = {};

  for (const song of songs) {
    const oe = oembedMap.get(song.id);
    const w = watchMap.get(song.id);

    let removeReason = null;
    if (oe && (oe.status === 400 || oe.status === 401 || oe.status === 403 || oe.status === 404)) {
      removeReason = `oembed_${oe.status}`;
    } else if (w) {
      if (w.status && w.status !== 'OK' && w.status !== 'UNKNOWN') {
        removeReason = `watch_${w.status}${w.reason ? ':' + w.reason.slice(0, 60) : ''}`;
      } else if (w.isUpcoming) {
        removeReason = 'watch_UPCOMING';
      } else if (w.playableInEmbed === false) {
        removeReason = 'watch_NOT_EMBEDDABLE';
      } else if (w.duration === 0 && !w.isLive) {
        removeReason = 'watch_ZERO_DURATION';
      }
    }

    if (removeReason) {
      const bucket = removeReason.split(':')[0];
      removalReasons[bucket] = (removalReasons[bucket] || 0) + 1;
      removed.push({ id: song.id, title: song.title, talent: song.talent, type: song.type, reason: removeReason });
    } else {
      const enriched = { ...song };
      if (w && Number.isFinite(w.duration) && w.duration > 0) {
        enriched.duration = w.duration;
      }
      kept.push(enriched);
    }
  }

  // Recompute talent & branch stats cleanly
  const talentStats = new Map();
  for (const s of kept) {
    const cur = talentStats.get(s.talent) || { original: 0, cover: 0 };
    if (s.type === 'original') cur.original++;
    else cur.cover++;
    talentStats.set(s.talent, cur);
  }

  const updatedTalents = (catalog.talents || []).map((t) => {
    const st = talentStats.get(t.name) || { original: 0, cover: 0 };
    return {
      ...t,
      originalCount: st.original,
      coverCount: st.cover,
      totalSongs: st.original + st.cover,
    };
  });

  const branches = {};
  for (const t of updatedTalents) {
    if (!branches[t.branch]) branches[t.branch] = { talents: 0, original: 0, cover: 0 };
    branches[t.branch].talents++;
  }
  let totalOriginals = 0;
  let totalCovers = 0;
  for (const s of kept) {
    if (!branches[s.branch]) branches[s.branch] = { talents: 0, original: 0, cover: 0 };
    if (s.type === 'original') {
      branches[s.branch].original++;
      totalOriginals++;
    } else {
      branches[s.branch].cover++;
      totalCovers++;
    }
  }

  const withDuration = kept.filter((s) => typeof s.duration === 'number' && s.duration > 0).length;
  const shortKept = kept.filter((s) => typeof s.duration === 'number' && s.duration <= 66);

  const report = {
    auditedAt: new Date().toISOString(),
    originalCount: songs.length,
    keptCount: kept.length,
    removedCount: removed.length,
    withDurationCount: withDuration,
    shortSongsLe66sCount: shortKept.length,
    stage1Counts: oembedCounts,
    stage2Counts: watchCounts,
    stage2Aborted: stage2Res.aborted,
    removalReasons,
    zeroSongTalents: updatedTalents.filter((t) => t.totalSongs === 0).map((t) => ({ name: t.name, branch: t.branch, gen: t.gen, retired: t.retired })),
    shortSamples: shortKept.slice(0, 20).map((s) => ({ id: s.id, title: s.title, talent: s.talent, duration: s.duration })),
    removedSamples: removed.slice(0, 40),
    removedAll: removed,
  };

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
  console.log(`Audit report saved to ${REPORT_PATH}`);
  console.log(`SUMMARY: original=${songs.length}, kept=${kept.length}, removed=${removed.length}, withDuration=${withDuration}, short<=66s=${shortKept.length}`);
  console.log(`REMOVAL REASONS:`, JSON.stringify(removalReasons));
  console.log(`ZERO-SONG TALENTS:`, report.zeroSongTalents.length, report.zeroSongTalents.map((t) => t.name).join(', '));

  if (!DRY_RUN) {
    const nextCatalog = {
      ...catalog,
      generatedAt: new Date().toISOString(),
      totalTalents: updatedTalents.length,
      totalSongs: kept.length,
      totalOriginals,
      totalCovers,
      branches,
      talents: updatedTalents,
      songs: kept,
    };
    fs.writeFileSync(CATALOG_PATH, JSON.stringify(nextCatalog), 'utf8');
    console.log(`Updated ${CATALOG_PATH} (${kept.length} verified playable & embeddable songs).`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
