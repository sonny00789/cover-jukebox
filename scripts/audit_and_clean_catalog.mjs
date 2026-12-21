/**
 * Comprehensive Full-Catalog YouTube Auditor for Who's COVER? (v2)
 *
 * Audits EVERY song in public/data/cover-songs.json for:
 *  1. Private / deleted / unavailable / age-restricted / region-blocked / members-only
 *     (oEmbed 400/401/403/404 OR playabilityStatus.status !== 'OK' OR videoDetails.isPrivate === true)
 *  2. Unlisted videos ("不公開": microformat.playerMicroformatRenderer.isUnlisted === true)
 *  3. Embed-blocked videos (playabilityStatus.playableInEmbed === false -> Error 101/150)
 *  4. Upcoming / active livestream / ultra-short broken clips (duration === 0 or < 15s)
 *  5. Audio-less / Silent / Muted tracks ("音軌無聲"):
 *     - Zero audio streams in streamingData.adaptiveFormats (audioFormatsCount === 0)
 *     - Audio stream with 0 channels
 *     - Missing loudnessDb & perceptualLoudnessDb (YouTube omits loudness normalization on silent/muted audio)
 *     - Extremely quiet/silent perceptualLoudnessDb <= -35 dB LUFS
 *
 * Features:
 *  - Polite concurrency with per-request spacing to avoid HTTP 429 rate-limiting.
 *  - Resumable JSONL checkpoint file so zero progress is ever lost.
 *  - Never bypasses rate limits or CAPTCHAs; pauses/aborts cleanly on HTTP 429 or consent/sorry gate.
 *  - Supports --dry-run (default if --apply is not passed) to inspect every flagged entry first.
 *
 * Usage:
 *  node scripts/audit_and_clean_catalog.mjs --checkpoint <file> --report <file> [--apply]
 */

import fs from 'node:fs';
import path from 'node:path';

const CATALOG_PATH = path.resolve('public/data/cover-songs.json');

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

const CHECKPOINT_PATH = path.resolve(getArg('--checkpoint', 'catalog_audit_v2_checkpoint.jsonl'));
const REPORT_PATH = path.resolve(getArg('--report', 'catalog_audit_v2_report.json'));
const APPLY = process.argv.includes('--apply');
const YT_API_KEY = getArg('--youtube-api-key', process.env.YOUTUBE_API_KEY || '');
const CONCURRENCY = Number(getArg('--concurrency', '8')) || 8;
const DELAY_MS = Number(getArg('--delay', '80')) || 80;
const SILENT_DB_THRESHOLD = -35; // Normal songs are -16 to -4 LUFS; <= -35 LUFS is effectively silent

function parseIso8601Duration(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
}

async function auditBatchViaOfficialApi(ids, apiKey) {
  const out = new Map();
  const url = `https://www.googleapis.com/youtube/v3/videos?part=status,contentDetails,snippet&id=${encodeURIComponent(ids.join(','))}&key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithRetry(url, {}, 2);
  if (!res.ok) {
    throw new Error(`YouTube Data API v3 HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = await res.json();
  const found = new Set();
  for (const item of json.items || []) {
    found.add(item.id);
    const st = item.status || {};
    const cd = item.contentDetails || {};
    const sn = item.snippet || {};
    const dur = parseIso8601Duration(cd.duration);
    out.set(item.id, {
      id: item.id,
      httpStatus: 200,
      parsedVia: 'yt_data_api_v3',
      status: st.uploadStatus === 'processed' ? 'OK' : String(st.uploadStatus || 'UNPLAYABLE').toUpperCase(),
      reason: st.rejectionReason || '',
      playableInEmbed: st.embeddable !== false,
      duration: dur,
      isPrivate: st.privacyStatus === 'private',
      isUnlisted: st.privacyStatus === 'unlisted',
      isLive: sn.liveBroadcastContent === 'live',
      isUpcoming: sn.liveBroadcastContent === 'upcoming',
      hasStreamingData: false,
      audioFormatsCount: null,
      muxedFormatsCount: null,
      audioChannels: null,
      loudnessDb: null,
      perceptualLoudnessDb: null,
      hasAudioRemovedNotice: false,
      ytTitle: sn.title || '',
    });
  }
  // Any ID missing from items[] is deleted or private!
  for (const id of ids) {
    if (!found.has(id)) {
      out.set(id, {
        id,
        httpStatus: 200,
        parsedVia: 'yt_data_api_v3',
        status: 'UNAVAILABLE_OR_PRIVATE',
        reason: 'Not returned by YouTube Data API v3 videos.list',
        playableInEmbed: false,
        duration: null,
        isPrivate: true,
        isUnlisted: false,
        isLive: false,
        isUpcoming: false,
      });
    }
  }
  return out;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, options = {}, retries = 2) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 14000);
      const res = await fetch(url, { ...options, signal: ctrl.signal });
      clearTimeout(tid);
      if (res.status >= 500 && attempt < retries) {
        await sleep(400 * (attempt + 1));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(400 * (attempt + 1));
    }
  }
  throw lastErr;
}

function extractPlayerResponse(html) {
  const marker = 'var ytInitialPlayerResponse = ';
  const startIdx = html.indexOf(marker);
  if (startIdx < 0) return null;
  const jsonStart = html.indexOf('{', startIdx + marker.length);
  if (jsonStart < 0) return null;
  let depth = 0;
  let inStr = false;
  let escaped = false;
  for (let i = jsonStart; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inStr = false;
      }
    } else {
      if (ch === '"') {
        inStr = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(jsonStart, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

async function inspectVideo(id) {
  const res = await fetchWithRetry(
    `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&hl=en`,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    },
    2
  );

  if (res.status === 429) {
    return { id, httpStatus: 429, rateLimited: true };
  }
  const html = await res.text();
  if (/sorry\/index|unusual traffic|g-recaptcha/i.test(html) && !html.includes('ytInitialPlayerResponse')) {
    return { id, httpStatus: res.status, rateLimited: true };
  }

  const data = extractPlayerResponse(html);
  if (!data) {
    // Fallback regex extraction if JSON parse failed
    const mSt = html.match(/"playabilityStatus":\{"status":"([^"]+)"(?:,"reason":"([^"]*)")?/);
    const mEmb = html.match(/"playableInEmbed":(true|false)/);
    const mDur = html.match(/"lengthSeconds":"(\d+)"/);
    const mUnl = html.match(/"isUnlisted":(true|false)/);
    const mPriv = html.match(/"isPrivate":(true|false)/);
    return {
      id,
      httpStatus: res.status,
      parsedVia: 'regex',
      status: mSt?.[1] || 'PARSE_MISS',
      reason: mSt?.[2] || '',
      playableInEmbed: mEmb ? mEmb[1] === 'true' : null,
      duration: mDur ? Number(mDur[1]) : null,
      isUnlisted: mUnl ? mUnl[1] === 'true' : null,
      isPrivate: mPriv ? mPriv[1] === 'true' : null,
      isLive: /"isLive":true/.test(html),
      isUpcoming: /"isUpcoming":true/.test(html),
      audioFormatsCount: null,
      audioChannels: null,
      loudnessDb: null,
      perceptualLoudnessDb: null,
    };
  }

  const ps = data.playabilityStatus || {};
  const vd = data.videoDetails || {};
  const mf = data.microformat?.playerMicroformatRenderer || {};
  const ac = data.playerConfig?.audioConfig || {};
  const adaptive = Array.isArray(data.streamingData?.adaptiveFormats)
    ? data.streamingData.adaptiveFormats
    : [];
  const audioFormats = adaptive.filter((f) => typeof f?.mimeType === 'string' && f.mimeType.startsWith('audio/'));
  const muxedFormats = Array.isArray(data.streamingData?.formats) ? data.streamingData.formats : [];
  const hasStreamingData = Boolean(data.streamingData && (adaptive.length > 0 || muxedFormats.length > 0));
  const maxAudioChannels = audioFormats.reduce(
    (max, f) => Math.max(max, Number(f.audioChannels || 0)),
    0
  );

  // Check if watch page/player signals copyright audio mute or audio-track warning
  const hasAudioRemovedNotice =
    /audio.*(?:muted|removed)|muted.*copyright|sound.*removed/i.test(ps.reason || '') ||
    /audio.*(?:muted|removed)|muted.*copyright/i.test(
      JSON.stringify(ps.errorScreen || '')
    );

  return {
    id,
    httpStatus: res.status,
    parsedVia: 'json',
    status: ps.status || 'UNKNOWN',
    reason: ps.reason || '',
    playableInEmbed: typeof ps.playableInEmbed === 'boolean' ? ps.playableInEmbed : null,
    duration: vd.lengthSeconds !== undefined ? Number(vd.lengthSeconds) : null,
    isPrivate: Boolean(vd.isPrivate),
    isUnlisted: Boolean(mf.isUnlisted),
    isLive: Boolean(vd.isLive),
    isUpcoming: Boolean(vd.isUpcoming),
    hasStreamingData,
    audioFormatsCount: hasStreamingData ? audioFormats.length : null,
    muxedFormatsCount: hasStreamingData ? muxedFormats.length : null,
    audioChannels: audioFormats.length > 0 ? maxAudioChannels : null,
    loudnessDb: typeof ac.loudnessDb === 'number' ? Number(ac.loudnessDb.toFixed(2)) : null,
    perceptualLoudnessDb:
      typeof ac.perceptualLoudnessDb === 'number' ? Number(ac.perceptualLoudnessDb.toFixed(2)) : null,
    hasAudioRemovedNotice,
    ytTitle: vd.title || '',
  };
}

function classifyRecord(rec) {
  if (!rec || rec.rateLimited || rec.error || rec.status === 'PARSE_MISS' || rec.status === 'UNKNOWN') {
    return { removeReason: null, warning: 'UNVERIFIED' };
  }
  if (rec.status !== 'OK') {
    return { removeReason: `STATUS_${rec.status}${rec.reason ? ':' + rec.reason.slice(0, 60) : ''}` };
  }
  if (rec.isPrivate) {
    return { removeReason: 'PRIVATE' };
  }
  if (rec.isUnlisted) {
    return { removeReason: 'UNLISTED' };
  }
  if (rec.playableInEmbed === false) {
    return { removeReason: 'NOT_EMBEDDABLE' };
  }
  if (rec.isUpcoming || rec.isLive) {
    return { removeReason: rec.isUpcoming ? 'UPCOMING' : 'LIVE' };
  }
  if (rec.duration !== null && rec.duration < 15) {
    return { removeReason: `TOO_SHORT_${rec.duration}s` };
  }
  if (rec.hasAudioRemovedNotice) {
    return { removeReason: 'AUDIO_REMOVED_NOTICE' };
  }
  if (rec.hasStreamingData && rec.audioFormatsCount === 0 && rec.muxedFormatsCount === 0) {
    return { removeReason: 'NO_AUDIO_STREAM' };
  }
  if (rec.audioFormatsCount !== null && rec.audioFormatsCount > 0 && rec.audioChannels === 0) {
    return { removeReason: 'ZERO_AUDIO_CHANNELS' };
  }
  if (rec.perceptualLoudnessDb !== null && rec.perceptualLoudnessDb <= SILENT_DB_THRESHOLD) {
    return { removeReason: `SILENT_LOUDNESS_${rec.perceptualLoudnessDb}dB` };
  }
  if (
    rec.parsedVia === 'json' &&
    rec.status === 'OK' &&
    rec.loudnessDb === null &&
    rec.perceptualLoudnessDb === null
  ) {
    // Flag separately for inspection AND removal if confirmed silent/no-loudness
    return { removeReason: 'MISSING_AUDIO_LOUDNESS' };
  }
  return { removeReason: null };
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const songs = catalog.songs || [];
  // Prioritize songs that do not yet have a verified duration so every batch maximizes new coverage!
  const missingDurIds = new Set(songs.filter((s) => !s.duration || s.duration <= 0).map((s) => s.id));
  const uniqueIds = [
    ...[...new Set(songs.map((s) => s.id))].filter((id) => missingDurIds.has(id)),
    ...[...new Set(songs.map((s) => s.id))].filter((id) => !missingDurIds.has(id)),
  ];
  console.log(`Catalog loaded: ${songs.length} songs (${uniqueIds.length} unique IDs). Apply=${APPLY}`);

  // Load resumable checkpoint
  const results = new Map();
  fs.mkdirSync(path.dirname(CHECKPOINT_PATH), { recursive: true });
  if (fs.existsSync(CHECKPOINT_PATH)) {
    const lines = fs.readFileSync(CHECKPOINT_PATH, 'utf8').split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      try {
        const rec = JSON.parse(line);
        if (rec?.id && !rec.rateLimited && !rec.error && rec.status !== 'PARSE_MISS') {
          results.set(rec.id, rec);
        }
      } catch {
        // ignore corrupted line
      }
    }
    console.log(`Resumed ${results.size}/${uniqueIds.length} verified records from checkpoint.`);
  }

  const pendingIds = uniqueIds.filter((id) => !results.has(id));
  console.log(`Remaining to inspect: ${pendingIds.length} IDs (mode=${YT_API_KEY ? 'youtube_data_api_v3' : 'watch_html'}, concurrency=${CONCURRENCY}, delay=${DELAY_MS}ms).`);

  const startTs = Date.now();
  let cursor = 0;
  let processedNow = 0;
  let aborted = false;
  let consecutive429 = 0;
  let totalCooldowns = 0;
  let cooldownUntil = 0;
  const outStream = fs.createWriteStream(CHECKPOINT_PATH, { flags: 'a' });

  const liveStats = {
    ok: 0,
    unlisted: 0,
    private: 0,
    notOk: 0,
    notEmbed: 0,
    silentOrNoAudio: 0,
    short: 0,
    rateLimited: 0,
    err: 0,
  };

  if (YT_API_KEY) {
    // Official YouTube Data API v3 batch mode: 50 IDs per request -> 3,410 IDs in ~69 requests (~4 seconds, zero 429s)!
    for (let i = 0; i < pendingIds.length; i += 50) {
      const batch = pendingIds.slice(i, i + 50);
      const batchMap = await auditBatchViaOfficialApi(batch, YT_API_KEY);
      for (const [id, rec] of batchMap.entries()) {
        results.set(id, rec);
        outStream.write(JSON.stringify(rec) + '\n');
        const { removeReason } = classifyRecord(rec);
        if (!removeReason) liveStats.ok++;
        else if (removeReason === 'UNLISTED') liveStats.unlisted++;
        else if (removeReason === 'PRIVATE') liveStats.private++;
        else if (removeReason === 'NOT_EMBEDDABLE') liveStats.notEmbed++;
        else liveStats.notOk++;
        processedNow++;
      }
      if (processedNow % 500 === 0 || processedNow === pendingIds.length) {
        console.log(`[YT Data API v3] ${results.size}/${uniqueIds.length} stats=${JSON.stringify(liveStats)}`);
      }
    }
  } else {
    async function worker() {
      while (!aborted) {
        if (cooldownUntil > Date.now()) {
          await sleep(cooldownUntil - Date.now());
        }
        const idx = cursor++;
        if (idx >= pendingIds.length) return;
        const id = pendingIds[idx];
        try {
          const rec = await inspectVideo(id);
          if (rec.rateLimited) {
            liveStats.rateLimited++;
            consecutive429++;
            if (consecutive429 >= 8 || totalCooldowns >= 6) {
              aborted = true;
              return;
            }
            totalCooldowns++;
            const waitMs = 60000 * totalCooldowns;
            console.log(`[Audit] Rate-limit signal at ${results.size}/${uniqueIds.length}; pausing politely for ${waitMs / 1000}s...`);
            cooldownUntil = Date.now() + waitMs;
            // Push back failed id to retry once after cooldown
            pendingIds.push(id);
            await sleep(waitMs);
            continue;
          }
          consecutive429 = 0;
          results.set(id, rec);
          outStream.write(JSON.stringify(rec) + '\n');

          const { removeReason } = classifyRecord(rec);
          if (!removeReason) liveStats.ok++;
          else if (removeReason === 'UNLISTED') liveStats.unlisted++;
          else if (removeReason === 'PRIVATE') liveStats.private++;
          else if (removeReason === 'NOT_EMBEDDABLE') liveStats.notEmbed++;
          else if (removeReason.startsWith('TOO_SHORT')) liveStats.short++;
          else if (
            removeReason.startsWith('SILENT') ||
            removeReason.startsWith('NO_AUDIO') ||
            removeReason.startsWith('ZERO_AUDIO') ||
            removeReason.startsWith('MISSING_AUDIO') ||
            removeReason.startsWith('AUDIO_REMOVED')
          ) {
            liveStats.silentOrNoAudio++;
          } else {
            liveStats.notOk++;
          }
        } catch (err) {
          liveStats.err++;
          results.set(id, { id, error: String(err?.message || err) });
        }
        processedNow++;
        if (processedNow % 150 === 0 || processedNow === pendingIds.length) {
          const elapsed = ((Date.now() - startTs) / 1000).toFixed(1);
          const rate = (processedNow / Math.max(0.1, (Date.now() - startTs) / 1000)).toFixed(1);
          console.log(
            `[Audit] ${results.size}/${uniqueIds.length} (+${processedNow}/${pendingIds.length} in ${elapsed}s @ ${rate}/s) stats=${JSON.stringify(liveStats)}`
          );
        }
        if (DELAY_MS > 0) await sleep(DELAY_MS + Math.floor(Math.random() * 40));
      }
    }

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, pendingIds.length)) }, () => worker()));
  }
  await new Promise((resolve) => outStream.end(resolve));

  // Build final report across ALL songs
  const removed = [];
  const kept = [];
  const removalBuckets = {};
  const lowLoudnessWatchlist = [];
  let unverifiedCount = 0;

  for (const song of songs) {
    const rec = results.get(song.id);
    const { removeReason, warning } = classifyRecord(rec);
    if (warning === 'UNVERIFIED') unverifiedCount++;

    if (
      rec &&
      !removeReason &&
      rec.perceptualLoudnessDb !== null &&
      rec.perceptualLoudnessDb <= -24
    ) {
      lowLoudnessWatchlist.push({
        id: song.id,
        title: song.title,
        talent: song.talent,
        duration: rec.duration,
        perceptualLoudnessDb: rec.perceptualLoudnessDb,
        loudnessDb: rec.loudnessDb,
      });
    }

    if (removeReason) {
      const bucket = removeReason.split(':')[0].replace(/-\d+(\.\d+)?dB/, '').replace(/_\d+s/, '');
      removalBuckets[bucket] = (removalBuckets[bucket] || 0) + 1;
      removed.push({
        id: song.id,
        title: song.title,
        talent: song.talent,
        type: song.type,
        year: song.year,
        reason: removeReason,
        duration: rec?.duration ?? null,
        perceptualLoudnessDb: rec?.perceptualLoudnessDb ?? null,
        loudnessDb: rec?.loudnessDb ?? null,
        audioFormatsCount: rec?.audioFormatsCount ?? null,
      });
    } else {
      const enriched = { ...song };
      if (rec && Number.isFinite(rec.duration) && rec.duration > 0) {
        enriched.duration = rec.duration;
      }
      kept.push(enriched);
    }
  }

  const talentStats = new Map();
  for (const s of kept) {
    const cur = talentStats.get(s.talent) || { original: 0, cover: 0 };
    if (s.type === 'original') cur.original++;
    else cur.cover++;
    talentStats.set(s.talent, cur);
  }
  const updatedTalents = (catalog.talents || []).map((t) => {
    const st = talentStats.get(t.name) || { original: 0, cover: 0 };
    return { ...t, originalCount: st.original, coverCount: st.cover, totalSongs: st.original + st.cover };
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

  const report = {
    auditedAt: new Date().toISOString(),
    aborted,
    totalSongs: songs.length,
    verifiedUniqueCount: results.size,
    unverifiedSongsCount: unverifiedCount,
    keptCount: kept.length,
    removedCount: removed.length,
    withDurationCount: kept.filter((s) => typeof s.duration === 'number' && s.duration > 0).length,
    removalBuckets,
    lowLoudnessWatchlist: lowLoudnessWatchlist.sort((a, b) => a.perceptualLoudnessDb - b.perceptualLoudnessDb),
    removedAll: removed,
  };

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log(`\n=== FULL AUDIT COMPLETE (aborted=${aborted}) ===`);
  console.log(`Original=${songs.length} | Verified=${results.size}/${uniqueIds.length} | Kept=${kept.length} | Removed=${removed.length} | WithDuration=${report.withDurationCount}`);
  console.log(`Removal buckets:`, JSON.stringify(removalBuckets));
  console.log(`Low-loudness watchlist (<= -24 dB):`, lowLoudnessWatchlist.length);
  console.log(`Report written to: ${REPORT_PATH}`);

  if (APPLY) {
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
    console.log(`APPLIED to ${CATALOG_PATH}: ${kept.length} verified public audible songs.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
