/*
 * Who's COVER? — Concept B Official Score Card Engine (1080×1350 PNG)
 * "Wurlitzer 1015 Cathedral CNC Arch × 45 RPM Vinyl Pull-Out Oshi Collector"
 * Built strictly in Palette A (Studio Steel & Bone Ivory + Muted Champagne Titanium #b8a47e):
 *  - Outer Frame : Architectural Wurlitzer 1015 cathedral arch in CNC brushed steel & muted champagne
 *                  with twin glowing liquid-bubble glass tubes (hololive Cyan #27C7FF -> HOLOSTARS Indigo #4F6BFF),
 *                  sculpted top apex chrome keystone clasp (zero toy crown), 3-ribbed shoulder chrome clamps,
 *                  and machined champagne-titanium base boots + rubber isolation feet.
 *  - Top Dome    : Recessed semi-elliptical dark-glass marquee housing L3 minimal flat-cut COVER vinyl logo,
 *                  stacked "Who's COVER?" wordmark, and "45 RPM OSHI RECORD CARD" subtitle.
 *  - Hero Center : Deep spotlighted showcase bay featuring the player's FASTEST CORRECT MV Cover Sleeve
 *                  with a realistic grooved 45 RPM black vinyl single sliding halfway out to the right!
 *  - Split Card  : Left low-chroma Bone Parchment (#f5f3ee -> #dfdcd1) Oshi & Song Title card (with dedicated
 *                  Japanese title line) + Right dark-anodized glowing cyan split-flap chronograph (e.g. 0.84s).
 *  - Stat Strip  : Compact CNC brushed-aluminum bar with lathe-turned Rank Medallion, localized Rank Title,
 *                  and 3 crisp individual-tile mechanical split-flap counters (SCORE / ACC / COMBO).
 *  - Footer Bay  : Riveted muted-champagne titanium nameplate with machined chrome speaker louvers,
 *                  engraved call-to-action, and high-contrast scannable QR code.
 */

import QRCode from 'qrcode';
import type { AnswerRecord } from '../types';
import { localizeDisplayTalent, type UiLang } from '../i18n';
import { getCleanJpTitle } from '../components/SplitFlapDrum';

export interface PartyStandingEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
  accuracy?: number;
  isHost?: boolean;
  isSelf?: boolean;
}

export interface ResultCardPartyInfo {
  roomCode: string;
  playerName: string;
  myRank: number;
  totalPlayers: number;
  standings: PartyStandingEntry[];
  subtitle: string;
  rankBanner: string;
  championTag: string;
  standingsTitle: string;
  youTag: string;
}

export interface ResultCardPayload {
  lang?: UiLang;
  rankTitle: string;
  rankBadge: string;
  score: number;
  accuracy: number;
  maxCombo: number;
  branchLabel: string;
  playUrl?: string;
  records: AnswerRecord[];
  party?: ResultCardPartyInfo;
  labels: {
    totalScore: string;
    accuracy: string;
    maxCombo: string;
    originalBadge: string;
    coverBadge: string;
    cardSubtitle: string;
    chamberTag: string;
    fastestBadge: string;
    sessionPickBadge: string;
    clipUnit: (sec: number) => string;
    ptsSuffix: string;
    qrTitle: string;
    qrSub: string;
  };
}

const CLIP_STAGE_SECS = [1, 3, 5, 10, 15];
const FONT_SANS = '"Outfit", "Noto Sans TC", "Noto Sans JP", "Segoe UI", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Consolas", "SF Mono", ui-monospace, monospace';

interface LoadedCover {
  img: HTMLImageElement;
  stripLetterbox: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadCleanYouTubeCover(videoId: string): Promise<LoadedCover | null> {
  if (!videoId) return null;
  const candidates: Array<{ url: string; stripLetterbox: boolean }> = [
    { url: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`, stripLetterbox: false },
    { url: `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`, stripLetterbox: true },
    { url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, stripLetterbox: true },
    { url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, stripLetterbox: false },
  ];

  for (const c of candidates) {
    const img = await loadImage(c.url);
    // YouTube returns a 120x90 grey stub when maxres/sd doesn't exist
    if (img && img.naturalWidth > 200 && img.naturalHeight > 120) {
      return { img, stripLetterbox: c.stripLetterbox };
    }
  }
  return null;
}

function pickSpotlightRecord(records: AnswerRecord[]): {
  record: AnswerRecord;
  isFastestCorrect: boolean;
  effectiveMs: number;
} | null {
  if (!records.length) return null;
  const getMs = (r: AnswerRecord) =>
    typeof r.responseMs === 'number' && Number.isFinite(r.responseMs) && r.responseMs > 0
      ? r.responseMs
      : (CLIP_STAGE_SECS[r.stageUsed] ?? 5) * 1000;

  const correct = records.filter((r) => r.isCorrect);
  if (correct.length > 0) {
    const sorted = [...correct].sort((a, b) => {
      const dm = getMs(a) - getMs(b);
      if (dm !== 0) return dm;
      const dp = b.pointsEarned - a.pointsEarned;
      if (dp !== 0) return dp;
      return a.stageUsed - b.stageUsed;
    });
    return { record: sorted[0], isFastestCorrect: true, effectiveMs: getMs(sorted[0]) };
  }

  return { record: records[0], isFastestCorrect: false, effectiveMs: 0 };
}

function formatChronographTokens(ms: number, valid: boolean): string[] {
  if (!valid || ms <= 0) return ['-', '-', '.', '-', 's'];
  const sec = ms / 1000;
  if (sec < 10) {
    const str = sec.toFixed(2); // e.g. "0.84"
    return [str[0], '.', str[2], str[3], 's'];
  }
  if (sec < 100) {
    const str = sec.toFixed(1); // e.g. "12.4"
    return [str[0], str[1], '.', str[3], 's'];
  }
  const str = String(Math.min(999, Math.round(sec)));
  return [...str.split(''), 's'];
}

function fitSingleLineFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  weight: number,
  maxSize: number,
  minSize: number,
  family: string = FONT_SANS
): { fontSize: number; width: number } {
  let size = maxSize;
  ctx.font = `${weight} ${size}px ${family}`;
  let w = ctx.measureText(text).width;
  while (w > maxWidth && size > minSize) {
    size = Math.max(minSize, Number((size - 0.5).toFixed(1)));
    ctx.font = `${weight} ${size}px ${family}`;
    w = ctx.measureText(text).width;
  }
  return { fontSize: size, width: w };
}

/**
 * Zero-truncation single-line renderer: auto-scales font smoothly down to minSize,
 * and if an extreme outlier still exceeds maxWidth, uses subtle horizontal fit rather than '...' clipping.
 */
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: number,
  maxSize: number,
  minSize: number,
  family: string = FONT_SANS
): { fontSize: number; width: number } {
  const fit = fitSingleLineFont(ctx, text, maxWidth, weight, maxSize, minSize, family);
  if (fit.width > maxWidth) {
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.fillText(text, x, y);
  }
  return fit;
}

/** Wraps a long song title onto up to 2 crisp lines without ever chopping characters with '...'. */
function wrapTwoLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): [string, string] | null {
  if (ctx.measureText(text).width <= maxWidth) return null;
  // Try splitting near balanced midpoint along whitespace first
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    let bestIdx = -1;
    let bestMax = Infinity;
    for (let i = 1; i < words.length; i++) {
      const l1 = words.slice(0, i).join(' ');
      const l2 = words.slice(i).join(' ');
      const m = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width);
      if (m < bestMax) {
        bestMax = m;
        bestIdx = i;
      }
    }
    if (bestIdx > 0) {
      return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
    }
  }
  // Fallback for continuous CJK strings without spaces: split near visual center
  const mid = Math.ceil(text.length / 2);
  return [text.slice(0, mid), text.slice(mid)];
}

/* ==================== ARCHITECTURAL GEOMETRY HELPERS ==================== */

/** Continuous Wurlitzer 1015 cathedral arch path (elliptical crown transitioning cleanly to straight sides). */
function traceCathedralArch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  springY: number,
  rx: number,
  ry: number,
  bottomY: number,
  bottomR: number
) {
  const left = cx - rx;
  const right = cx + rx;
  ctx.beginPath();
  ctx.moveTo(left, bottomY - bottomR);
  ctx.lineTo(left, springY);
  ctx.ellipse(cx, springY, rx, ry, 0, Math.PI, 0, false);
  ctx.lineTo(right, bottomY - bottomR);
  if (bottomR > 0) {
    ctx.arcTo(right, bottomY, right - bottomR, bottomY, bottomR);
    ctx.lineTo(left + bottomR, bottomY);
    ctx.arcTo(left, bottomY, left, bottomY - bottomR, bottomR);
  } else {
    ctx.lineTo(right, bottomY);
    ctx.lineTo(left, bottomY);
  }
  ctx.closePath();
}

/** Stroke-only path along the cathedral arch centerline (used for glowing glass bubble tubes). */
function traceArchTubeStroke(
  ctx: CanvasRenderingContext2D,
  cx: number,
  springY: number,
  rx: number,
  ry: number,
  bottomY: number
) {
  ctx.beginPath();
  ctx.moveTo(cx - rx, bottomY);
  ctx.lineTo(cx - rx, springY);
  ctx.ellipse(cx, springY, rx, ry, 0, Math.PI, 0, false);
  ctx.lineTo(cx + rx, bottomY);
}

function drawBrushedSteelGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
  alpha = 0.05
) {
  ctx.save();
  if (orientation === 'horizontal') {
    for (let yy = y; yy < y + h; yy += 2) {
      ctx.fillStyle = yy % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(10,18,32,${alpha * 0.85})`;
      ctx.fillRect(x, yy, w, 1);
    }
  } else {
    for (let xx = x; xx < x + w; xx += 2) {
      ctx.fillStyle = xx % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(10,18,32,${alpha * 0.85})`;
      ctx.fillRect(xx, y, 1, h);
    }
  }
  ctx.restore();
}

function drawMachinedScrew(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 5.5,
  angle = -Math.PI / 4
) {
  ctx.save();
  // Recessed counterbore shadow
  ctx.beginPath();
  ctx.arc(x, y + 0.8, r + 1.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, r + 0.8, 0, Math.PI * 2);
  ctx.fillStyle = '#182232';
  ctx.fill();

  // Metallic screw head
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, '#eef4fb');
  g.addColorStop(0.45, '#99a8bb');
  g.addColorStop(1, '#39475b');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();

  // Machined slot
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#162030';
  ctx.fillRect(-r * 0.68, -1, r * 1.36, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(-r * 0.68, 1, r * 1.36, 0.7);
  ctx.restore();
}

function drawRibbedChromeClamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ribs = 3
) {
  ctx.save();
  // Cast drop shadow onto glass tube
  ctx.shadowColor = 'rgba(2, 6, 16, 0.78)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#182334';
  ctx.beginPath();
  ctx.roundRect(x - 2, y, w + 4, h, 8);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const gap = 4;
  const ribH = (h - gap * (ribs + 1)) / ribs;
  for (let i = 0; i < ribs; i++) {
    const ry = y + gap + i * (ribH + gap);
    const rg = ctx.createLinearGradient(x, ry, x + w, ry);
    rg.addColorStop(0, '#2a3647');
    rg.addColorStop(0.18, '#c8d6e6');
    rg.addColorStop(0.36, '#ffffff');
    rg.addColorStop(0.56, '#7c8ca3');
    rg.addColorStop(0.78, '#e3ecf7');
    rg.addColorStop(1, '#263345');

    ctx.beginPath();
    ctx.roundRect(x, ry, w, ribH, 6);
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = '#0d1522';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Top specular ridge line
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(x + 6, ry + 2.5, w - 12, 2);
  }
  ctx.restore();
}

/** Sculpted architectural brushed-chrome arch apex keystone clasp (replaces cartoon crown). */
function drawTopArchKeystoneClasp(ctx: CanvasRenderingContext2D, cx: number, topY: number) {
  ctx.save();

  const drawWing = (dir: -1 | 1) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx + dir * 134, topY + 28);
    ctx.quadraticCurveTo(cx + dir * 92, topY + 14, cx + dir * 68, topY + 98);
    ctx.lineTo(cx + dir * 40, topY + 104);
    ctx.quadraticCurveTo(cx + dir * 56, topY + 10, cx + dir * 98, topY + 4);
    ctx.closePath();

    const wg = ctx.createLinearGradient(cx - 120, topY, cx + 120, topY + 108);
    wg.addColorStop(0, '#46566c');
    wg.addColorStop(0.28, '#eef5fd');
    wg.addColorStop(0.55, '#8c9cb2');
    wg.addColorStop(0.82, '#dde7f3');
    wg.addColorStop(1, '#2e3c50');

    ctx.shadowColor = 'rgba(2, 6, 16, 0.72)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = '#121c2c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Recessed inner channel line
    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 108, topY + 16);
    ctx.quadraticCurveTo(cx + dir * 74, topY + 18, cx + dir * 54, topY + 96);
    ctx.stroke();
    ctx.restore();
  };

  // Lower curved horizontal bridge connecting both wings
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 66, topY + 74);
  ctx.quadraticCurveTo(cx, topY + 64, cx + 66, topY + 74);
  ctx.lineTo(cx + 58, topY + 108);
  ctx.quadraticCurveTo(cx, topY + 99, cx - 58, topY + 108);
  ctx.closePath();

  const bg = ctx.createLinearGradient(cx, topY + 66, cx, topY + 110);
  bg.addColorStop(0, '#e8f0f9');
  bg.addColorStop(0.35, '#9eacc0');
  bg.addColorStop(0.7, '#64758b');
  bg.addColorStop(1, '#2a374a');
  ctx.shadowColor = 'rgba(2, 6, 16, 0.72)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#101928';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Horizontal bridge highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 56, topY + 80);
  ctx.quadraticCurveTo(cx, topY + 72, cx + 56, topY + 80);
  ctx.stroke();
  ctx.restore();

  drawWing(-1);
  drawWing(1);

  // Subtle machined bridge center notch
  ctx.fillStyle = '#1c283a';
  ctx.beginPath();
  ctx.roundRect(cx - 32, topY + 84, 64, 10, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/** Muted Champagne-Titanium stepped base boots wrapping the bottom of both light pillars. */
function drawChampagneBaseBoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  // Dark rubber floor foot underneath
  const footG = ctx.createLinearGradient(x, y + h - 4, x + w, y + h - 4);
  footG.addColorStop(0, '#121925');
  footG.addColorStop(0.4, '#4b5a70');
  footG.addColorStop(1, '#0e1520');
  ctx.beginPath();
  ctx.roundRect(x + 8, y + h - 10, w - 16, 22, [0, 0, 10, 10]);
  ctx.fillStyle = footG;
  ctx.fill();
  ctx.strokeStyle = '#070c14';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Upper machined chrome collar band
  const collarG = ctx.createLinearGradient(x, y, x + w, y);
  collarG.addColorStop(0, '#364558');
  collarG.addColorStop(0.26, '#e8f0f9');
  collarG.addColorStop(0.55, '#8696ac');
  collarG.addColorStop(0.8, '#d5e1ee');
  collarG.addColorStop(1, '#293546');
  ctx.beginPath();
  ctx.roundRect(x + 2, y, w - 4, 24, [8, 8, 2, 2]);
  ctx.fillStyle = collarG;
  ctx.fill();
  ctx.strokeStyle = '#0f1826';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Main brushed muted-champagne titanium boot cylinder
  const bootG = ctx.createLinearGradient(x, y + 22, x + w, y + 22);
  bootG.addColorStop(0, '#4f4330');
  bootG.addColorStop(0.24, '#d9c9a6');
  bootG.addColorStop(0.44, '#efe4cc');
  bootG.addColorStop(0.68, '#a6916b');
  bootG.addColorStop(1, '#3d3323');

  ctx.beginPath();
  ctx.roundRect(x - 2, y + 22, w + 4, h - 22, [3, 3, 12, 12]);
  ctx.fillStyle = bootG;
  ctx.fill();
  ctx.strokeStyle = '#15120d';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Machined groove ring near top of boot
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  ctx.fillRect(x, y + 36, w, 3);
  ctx.fillStyle = 'rgba(255, 248, 232, 0.45)';
  ctx.fillRect(x, y + 39, w, 1.5);
  ctx.restore();
}

/** Official L3 Minimal Flat-Cut COVER 45 RPM Vinyl Logo drawn with exact vector geometry. */
function drawL3CoverVinylLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  showDropShadow = true
) {
  ctx.save();
  if (showDropShadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
  }

  // Outer black vinyl disc
  const discG = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
  discG.addColorStop(0, '#273242');
  discG.addColorStop(0.45, '#111824');
  discG.addColorStop(1, '#060a10');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = discG;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Subtle rim highlight
  ctx.strokeStyle = 'rgba(200, 220, 240, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Concentric fine vinyl grooves
  for (let gr = r * 0.52; gr < r * 0.94; gr += Math.max(2.2, r * 0.055)) {
    ctx.beginPath();
    ctx.arc(cx, cy, gr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }

  // Diagonal bow-tie specular vinyl light reflection
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, -Math.PI * 0.78, -Math.PI * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, Math.PI * 0.22, Math.PI * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Bright hololive Cyan core label
  const labelR = r * 0.43;
  const coreG = ctx.createLinearGradient(cx - labelR, cy - labelR, cx + labelR, cy + labelR);
  coreG.addColorStop(0, '#4be4ff');
  coreG.addColorStop(0.55, '#27c7ff');
  coreG.addColorStop(1, '#198bd8');
  ctx.beginPath();
  ctx.arc(cx, cy, labelR, 0, Math.PI * 2);
  ctx.fillStyle = coreG;
  ctx.fill();

  // Geometric COVER play-triangle emblem (clean flat-cut vector mark)
  const triR = labelR * 0.58;
  ctx.beginPath();
  ctx.moveTo(cx - triR * 0.48, cy - triR * 0.68);
  ctx.lineTo(cx + triR * 0.82, cy);
  ctx.lineTo(cx - triR * 0.48, cy + triR * 0.68);
  ctx.closePath();
  ctx.fillStyle = '#f8fbff';
  ctx.fill();

  // Inner cyan triangle cutout (COVER double-bevel play emblem)
  const inR = triR * 0.36;
  ctx.beginPath();
  ctx.moveTo(cx - inR * 0.42, cy - inR * 0.62);
  ctx.lineTo(cx + inR * 0.72, cy);
  ctx.lineTo(cx - inR * 0.42, cy + inR * 0.62);
  ctx.closePath();
  ctx.fillStyle = '#27c7ff';
  ctx.fill();

  ctx.restore();
}

/** Realistic half-pulled 45 RPM vinyl single disc peeking out from the MV album jacket. */
function drawPulledOutVinylDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();

  // Cast ambient shadow on chamber floor & back wall
  ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 10;

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#070a10';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Outer glossy black vinyl base
  const vG = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
  vG.addColorStop(0, '#10151f');
  vG.addColorStop(0.5, '#090d14');
  vG.addColorStop(0.88, '#131924');
  vG.addColorStop(1, '#06090f');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = vG;
  ctx.fill();

  // Fine concentric micro-grooves
  for (let gr = r * 0.44; gr <= r * 0.96; gr += 2.6) {
    ctx.beginPath();
    ctx.arc(cx, cy, gr, 0, Math.PI * 2);
    const isTrackGap = Math.abs(gr - r * 0.68) < 2.2 || Math.abs(gr - r * 0.84) < 1.8;
    ctx.strokeStyle = isTrackGap
      ? 'rgba(255,255,255,0.12)'
      : gr % 5.2 < 2.6
        ? 'rgba(255,255,255,0.065)'
        : 'rgba(130,180,235,0.04)';
    ctx.lineWidth = isTrackGap ? 1.4 : 0.85;
    ctx.stroke();
  }

  // Twin opposing specular bow-tie vinyl light reflections
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2);
  ctx.clip();

  const drawLightWedge = (startA: number, endA: number, peakAlpha: number) => {
    const midA = (startA + endA) / 2;
    const lx = cx + Math.cos(midA) * r;
    const ly = cy + Math.sin(midA) * r;
    const wg = ctx.createLinearGradient(cx, cy, lx, ly);
    wg.addColorStop(0, 'rgba(255,255,255,0)');
    wg.addColorStop(0.45, `rgba(210,235,255,${peakAlpha * 0.7})`);
    wg.addColorStop(0.75, `rgba(255,255,255,${peakAlpha})`);
    wg.addColorStop(1, `rgba(180,225,255,${peakAlpha * 0.4})`);
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startA, endA);
    ctx.closePath();
    ctx.fill();
  };

  drawLightWedge(-Math.PI * 0.34, -Math.PI * 0.14, 0.22);
  drawLightWedge(-Math.PI * 0.28, -Math.PI * 0.2, 0.14);
  drawLightWedge(Math.PI * 0.62, Math.PI * 0.82, 0.16);
  ctx.restore();

  // Outer edge rim highlight
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(215, 232, 250, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Center 45 RPM COVER blue/white label
  const labelR = r * 0.39;
  const lG = ctx.createLinearGradient(cx - labelR, cy - labelR, cx + labelR, cy + labelR);
  lG.addColorStop(0, '#5be8ff');
  lG.addColorStop(0.55, '#27c7ff');
  lG.addColorStop(1, '#1d8cd8');
  ctx.beginPath();
  ctx.arc(cx, cy, labelR, 0, Math.PI * 2);
  ctx.fillStyle = lG;
  ctx.fill();
  ctx.strokeStyle = '#09111d';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle paper ring inside label
  ctx.beginPath();
  ctx.arc(cx, cy, labelR * 0.88, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Clean white COVER geometric play-triangle mark centered on label
  const triR = labelR * 0.62;
  ctx.beginPath();
  ctx.moveTo(cx - triR * 0.46, cy - triR * 0.68);
  ctx.lineTo(cx + triR * 0.84, cy);
  ctx.lineTo(cx - triR * 0.46, cy + triR * 0.68);
  ctx.closePath();
  ctx.fillStyle = '#f7fbff';
  ctx.fill();

  // Center spindle hole with metallic seating ring
  ctx.beginPath();
  ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = '#09111c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

/** Mechanical individual-tile Split-Flap Flip-Digit display bank. */
function drawSplitFlapBank(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tokens: string[],
  options: {
    textColor: string;
    glowColor?: string;
    fontSize: number;
    gap?: number;
    showPins?: boolean;
    compactSeam?: boolean;
  }
) {
  const { textColor, glowColor, fontSize, gap = 5, showPins = true, compactSeam = false } = options;
  ctx.save();

  // Outer recessed dark trough
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fillStyle = '#050a12';
  ctx.fill();
  ctx.strokeStyle = 'rgba(130, 150, 178, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const pad = 5;
  const innerX = x + pad;
  const innerY = y + pad;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  // Weight punctuation narrower than digits so "0.84s" or "9,450" looks authentically spaced
  const weights = tokens.map((ch) => (ch === '.' || ch === ',' ? 0.44 : ch === 's' ? 0.82 : 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const availW = innerW - gap * Math.max(0, tokens.length - 1);

  let cursorX = innerX;
  for (let i = 0; i < tokens.length; i++) {
    const ch = tokens[i];
    const cw = (availW * weights[i]) / totalWeight;
    const isPunct = ch === '.' || ch === ',';

    if (isPunct) {
      ctx.font = `900 ${Math.round(fontSize * 0.92)}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = textColor;
      ctx.fillText(ch, cursorX + cw / 2, innerY + innerH * 0.68);
    } else {
      // Recessed split-flap tile body
      const tileG = ctx.createLinearGradient(0, innerY, 0, innerY + innerH);
      tileG.addColorStop(0, '#1e2c42');
      tileG.addColorStop(0.48, '#131d2d');
      tileG.addColorStop(0.52, '#0a111d');
      tileG.addColorStop(1, '#162235');

      ctx.beginPath();
      ctx.roundRect(cursorX, innerY, cw, innerH, 5);
      ctx.fillStyle = tileG;
      ctx.fill();
      ctx.strokeStyle = 'rgba(205, 224, 248, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Digit glyph
      ctx.save();
      if (glowColor) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 10;
      }
      ctx.font = `900 ${ch === 's' ? Math.round(fontSize * 0.82) : fontSize}px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = textColor;
      ctx.fillText(ch, cursorX + cw / 2, innerY + innerH * 0.53);
      ctx.restore();

      // Split-flap horizontal hinge crack (+ chrome micro-pins controlled uniformly via showPins)
      const midY = innerY + innerH / 2;
      const seamH = compactSeam ? 1.4 : 2;
      ctx.fillStyle = compactSeam ? 'rgba(2, 5, 11, 0.64)' : 'rgba(2, 5, 11, 0.88)';
      ctx.fillRect(cursorX + 1, midY - seamH / 2, cw - 2, seamH);
      ctx.fillStyle = compactSeam ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(cursorX + 2, midY + seamH / 2, cw - 4, 0.8);
      if (showPins && cw >= 28) {
        ctx.fillStyle = '#9db0c8';
        ctx.fillRect(cursorX + 1.5, midY - 3, 2, 6);
        ctx.fillRect(cursorX + cw - 3.5, midY - 3, 2, 6);
      }
    }

    cursorX += cw + gap;
  }

  ctx.restore();
}

/* ==================== MAIN 1080×1350 CONCEPT B RENDERER ==================== */

export async function renderResultCardDataUrl(payload: ResultCardPayload): Promise<string> {
  const W = 1080;
  const H = 1350;
  const CX = W / 2; // 540

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const spotlight = pickSpotlightRecord(payload.records);
  const spotlightSong = spotlight?.record.question.answer ?? null;

  const shareUrl =
    payload.playUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://cover-jukebox.caeloradigital.com/');

  // Parallel load MV cover art + official COVER-fused header lockup + scannable QR code data URL
  const [coverResult, headerLogoImg, qrDataUrl] = await Promise.all([
    spotlightSong ? loadCleanYouTubeCover(spotlightSong.id) : Promise.resolve(null),
    loadImage('/brand/whos-cover-header-logo.svg?v=2'),
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0b1220', light: '#ffffff' },
    }).catch(() => ''),
  ]);
  const qrImg = qrDataUrl ? await loadImage(qrDataUrl) : null;

  /* ==================== 1. STUDIO MIDNIGHT STAGE BACKDROP ==================== */
  const stageBg = ctx.createRadialGradient(CX, H * 0.42, 60, CX, H * 0.5, 860);
  stageBg.addColorStop(0, '#101d31');
  stageBg.addColorStop(0.55, '#070d18');
  stageBg.addColorStop(1, '#03060c');
  ctx.fillStyle = stageBg;
  ctx.fillRect(0, 0, W, H);

  // Restrained left Cyan & right Indigo studio rim blooms (Palette A)
  const leftGlow = ctx.createRadialGradient(130, 560, 20, 130, 560, 420);
  leftGlow.addColorStop(0, 'rgba(39, 199, 255, 0.22)');
  leftGlow.addColorStop(0.6, 'rgba(39, 199, 255, 0.06)');
  leftGlow.addColorStop(1, 'rgba(39, 199, 255, 0)');
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, W, H);

  const rightGlow = ctx.createRadialGradient(W - 130, 560, 20, W - 130, 560, 420);
  rightGlow.addColorStop(0, 'rgba(79, 107, 255, 0.24)');
  rightGlow.addColorStop(0.6, 'rgba(79, 107, 255, 0.06)');
  rightGlow.addColorStop(1, 'rgba(79, 107, 255, 0)');
  ctx.fillStyle = rightGlow;
  ctx.fillRect(0, 0, W, H);

  // Floor contact shadow beneath cabinet
  const floorShadow = ctx.createRadialGradient(CX, 1304, 40, CX, 1304, 460);
  floorShadow.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
  floorShadow.addColorStop(0.7, 'rgba(0, 0, 0, 0.42)');
  floorShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = floorShadow;
  ctx.fillRect(40, 1250, W - 80, 96);

  /* ==================== 2. WURLITZER 1015 CATHEDRAL ARCH CABINET ==================== */
  const SPRING_Y = 472;
  const OUTER_RX = 446;
  const OUTER_RY = 408; // Apex at y = 64
  const CAB_BOTTOM = 1280;

  // 2A. Outer dark-anodized housing shell
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  traceCathedralArch(ctx, CX, SPRING_Y, OUTER_RX, OUTER_RY, CAB_BOTTOM, 18);
  const shellG = ctx.createLinearGradient(CX - OUTER_RX, 0, CX + OUTER_RX, 0);
  shellG.addColorStop(0, '#141e2e');
  shellG.addColorStop(0.08, '#3f4f66');
  shellG.addColorStop(0.5, '#1a2538');
  shellG.addColorStop(0.92, '#3d4d66');
  shellG.addColorStop(1, '#111928');
  ctx.fillStyle = shellG;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(180, 204, 232, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 2B. Twin Luminous Liquid-Bubble Glass Arch Tube (hololive Cyan -> HOLOSTARS Indigo)
  const TUBE_RX = OUTER_RX - 34; // 412
  const TUBE_RY = OUTER_RY - 34; // 374
  const TUBE_BOTTOM = 1170;

  const neonGrad = ctx.createLinearGradient(CX - TUBE_RX, 0, CX + TUBE_RX, 0);
  neonGrad.addColorStop(0, '#12c2ff');
  neonGrad.addColorStop(0.28, '#2cd3ff');
  neonGrad.addColorStop(0.5, '#4c99ff');
  neonGrad.addColorStop(0.72, '#5a72ff');
  neonGrad.addColorStop(1, '#4c5ef5');

  const coreHighlightGrad = ctx.createLinearGradient(CX - TUBE_RX, 0, CX + TUBE_RX, 0);
  coreHighlightGrad.addColorStop(0, '#d8fbff');
  coreHighlightGrad.addColorStop(0.35, '#aaf4ff');
  coreHighlightGrad.addColorStop(0.5, '#d4e2ff');
  coreHighlightGrad.addColorStop(0.7, '#c2ccff');
  coreHighlightGrad.addColorStop(1, '#dce0ff');

  // Recessed dark glass tube channel
  ctx.save();
  ctx.lineCap = 'butt';
  traceArchTubeStroke(ctx, CX, SPRING_Y, TUBE_RX, TUBE_RY, TUBE_BOTTOM);
  ctx.strokeStyle = '#071120';
  ctx.lineWidth = 64;
  ctx.stroke();

  // Outer luminous aura (tight studio glow, zero muddiness)
  ctx.shadowColor = 'rgba(46, 174, 255, 0.55)';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = neonGrad;
  ctx.lineWidth = 52;
  ctx.stroke();
  ctx.shadowColor = 'transparent';

  // Deep translucent glass wall rim
  ctx.strokeStyle = 'rgba(8, 28, 56, 0.45)';
  ctx.lineWidth = 48;
  ctx.stroke();

  // Rich glowing liquid interior
  ctx.strokeStyle = neonGrad;
  ctx.lineWidth = 40;
  ctx.stroke();

  // Soft translucent white-hot inner glass core
  ctx.strokeStyle = coreHighlightGrad;
  ctx.lineWidth = 14;
  ctx.globalAlpha = 0.72;
  ctx.stroke();

  // Razor-crisp outer glass specular reflection filament
  traceArchTubeStroke(ctx, CX, SPRING_Y, TUBE_RX + 14, TUBE_RY + 14, TUBE_BOTTOM);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.lineWidth = 3.2;
  ctx.globalAlpha = 1;
  ctx.stroke();
  ctx.restore();

  // Subtle refractive glass air bubbles along left column, arch, and right column
  ctx.save();
  const drawBubble = (bx: number, by: number, br: number) => {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
  };

  for (let i = 0; i < 11; i++) {
    const yy = 570 + i * 54;
    const jitter = ((i * 19) % 15) - 7;
    const br = 3.2 + (i % 3) * 1.6;
    drawBubble(CX - TUBE_RX + jitter, yy, br);
    drawBubble(CX + TUBE_RX - jitter, yy + 18, br * 0.92);
  }
  for (let i = 1; i <= 15; i++) {
    const theta = Math.PI + (i / 16) * Math.PI;
    const radOffset = ((i * 11) % 13) - 6;
    const bx = CX + Math.cos(theta) * (TUBE_RX + radOffset);
    const by = SPRING_Y + Math.sin(theta) * (TUBE_RY + radOffset);
    drawBubble(bx, by, 3.0 + (i % 3) * 1.5);
  }
  ctx.restore();

  // 2C. Muted Champagne-Titanium Inner Arch Trim Frame (#b8a47e)
  const TRIM_RX = 378;
  const TRIM_RY = 340;
  ctx.save();
  traceCathedralArch(ctx, CX, SPRING_Y, TRIM_RX, TRIM_RY, CAB_BOTTOM - 8, 12);
  const trimG = ctx.createLinearGradient(CX - TRIM_RX, 120, CX + TRIM_RX, CAB_BOTTOM);
  trimG.addColorStop(0, '#e3d5b6');
  trimG.addColorStop(0.25, '#b8a47e');
  trimG.addColorStop(0.5, '#76674c');
  trimG.addColorStop(0.75, '#cdbca0');
  trimG.addColorStop(1, '#5d4f38');
  ctx.fillStyle = trimG;
  ctx.fill();
  ctx.strokeStyle = '#111a28';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // 2D. Continuous CNC Brushed-Aluminum Cabinet Faceplate
  const FACE_RX = 366;
  const FACE_RY = 328;
  const FACE_X = CX - FACE_RX; // 174
  const FACE_W = FACE_RX * 2; // 732
  const FACE_BOTTOM = CAB_BOTTOM - 16; // 1264

  ctx.save();
  traceCathedralArch(ctx, CX, SPRING_Y, FACE_RX, FACE_RY, FACE_BOTTOM, 10);
  ctx.clip();

  const aluG = ctx.createLinearGradient(FACE_X, 140, FACE_X + FACE_W, FACE_BOTTOM);
  aluG.addColorStop(0, '#cfd8e3');
  aluG.addColorStop(0.2, '#b4c0cf');
  aluG.addColorStop(0.5, '#9ba8b9');
  aluG.addColorStop(0.8, '#8795a8');
  aluG.addColorStop(1, '#758396');
  ctx.fillStyle = aluG;
  ctx.fillRect(FACE_X, 140, FACE_W, FACE_BOTTOM - 140);

  // Subtle top-down metallic sheen + CNC brushed grain
  const sheenG = ctx.createLinearGradient(0, 140, 0, FACE_BOTTOM);
  sheenG.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheenG.addColorStop(0.35, 'rgba(255,255,255,0.03)');
  sheenG.addColorStop(0.75, 'rgba(15,23,42,0.06)');
  sheenG.addColorStop(1, 'rgba(15,23,42,0.18)');
  ctx.fillStyle = sheenG;
  ctx.fillRect(FACE_X, 140, FACE_W, FACE_BOTTOM - 140);
  drawBrushedSteelGrain(ctx, FACE_X, 140, FACE_W, FACE_BOTTOM - 140, 'vertical', 0.045);
  ctx.restore();

  // Crisp inner bevel stroke around faceplate
  ctx.save();
  traceCathedralArch(ctx, CX, SPRING_Y, FACE_RX, FACE_RY, FACE_BOTTOM, 10);
  ctx.strokeStyle = 'rgba(240, 247, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 2E. Architectural Hardware Clamps & Champagne Base Boots
  drawTopArchKeystoneClasp(ctx, CX, 56);
  drawRibbedChromeClamp(ctx, CX - TUBE_RX - 38, 456, 76, 86, 3);
  drawRibbedChromeClamp(ctx, CX + TUBE_RX - 38, 456, 76, 86, 3);
  drawChampagneBaseBoot(ctx, CX - TUBE_RX - 38, 1134, 76, 152);
  drawChampagneBaseBoot(ctx, CX + TUBE_RX - 38, 1134, 76, 152);

  /* ==================== 3. ZONE 1: TOP ARCH APEX DARK-GLASS DOME ==================== */
  const DOME_SPRING_Y = 414;
  const DOME_RX = 326;
  const DOME_RY = 236;

  ctx.save();
  // Outer machined chrome dome bezel
  ctx.beginPath();
  ctx.ellipse(CX, DOME_SPRING_Y, DOME_RX + 6, DOME_RY + 6, 0, Math.PI, 0, false);
  ctx.lineTo(CX + DOME_RX + 6, DOME_SPRING_Y + 6);
  ctx.lineTo(CX - DOME_RX - 6, DOME_SPRING_Y + 6);
  ctx.closePath();
  ctx.fillStyle = '#475569';
  ctx.fill();

  // Recessed dark navy glass dome
  ctx.beginPath();
  ctx.ellipse(CX, DOME_SPRING_Y, DOME_RX, DOME_RY, 0, Math.PI, 0, false);
  ctx.lineTo(CX + DOME_RX, DOME_SPRING_Y);
  ctx.lineTo(CX - DOME_RX, DOME_SPRING_Y);
  ctx.closePath();

  const domeG = ctx.createRadialGradient(CX, 286, 30, CX, 320, 340);
  domeG.addColorStop(0, '#1c2c44');
  domeG.addColorStop(0.6, '#0d1728');
  domeG.addColorStop(1, '#060c17');
  ctx.fillStyle = domeG;
  ctx.fill();

  // Clip glossy glass reflection inside dome
  ctx.save();
  ctx.clip();
  const glareG = ctx.createLinearGradient(CX - 220, 175, CX + 140, 360);
  glareG.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  glareG.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
  glareG.addColorStop(0.48, 'rgba(255, 255, 255, 0)');
  glareG.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glareG;
  ctx.fillRect(CX - DOME_RX, 170, DOME_RX * 2, 250);
  ctx.restore();

  ctx.strokeStyle = 'rgba(220, 234, 248, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Official COVER-Fused Stacked "Who's / COVER?" Lockup inside dome (with vector fallback!)
  if (headerLogoImg && headerLogoImg.naturalWidth > 0) {
    const logoW = 432;
    const logoH = Math.round((logoW * 76) / 326); // ~101px
    ctx.drawImage(headerLogoImg, CX - logoW / 2 - 4, 248, logoW, logoH);
  } else {
    drawL3CoverVinylLogo(ctx, CX - 134, 298, 56, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f8fbff';
    ctx.font = `800 44px ${FONT_SANS}`;
    ctx.fillText("Who's", CX - 56, 287);

    const coverWordG = ctx.createLinearGradient(CX - 56, 292, CX + 195, 350);
    coverWordG.addColorStop(0, '#ffffff');
    coverWordG.addColorStop(0.55, '#c8f0ff');
    coverWordG.addColorStop(1, '#9fb6ff');
    ctx.fillStyle = coverWordG;
    ctx.font = `900 58px ${FONT_SANS}`;
    ctx.fillText('COVER?', CX - 56, 344);
  }

  const partyInfo = payload.party && payload.party.standings.length > 0 ? payload.party : null;
  const isPartyCard = Boolean(partyInfo);

  // Quiet mono spec subtitle (zero truncation across all 4 languages; distinct Party Battle header!)
  ctx.textAlign = 'center';
  ctx.fillStyle = isPartyCard ? '#7ee8ff' : '#92a8c2';
  const domeSubtitle = isPartyCard ? partyInfo!.subtitle : payload.labels.cardSubtitle;
  drawFittedText(ctx, domeSubtitle.toUpperCase(), CX, 392, 510, 700, 15, 10.5, FONT_MONO);
  ctx.restore();

  /* ==================== 4. ZONE 2: ENGRAVED CHAMBER HEADER DIVIDER ==================== */
  const BAY_X = 204;
  const BAY_W = 672;

  ctx.save();
  // Engraved horizontal CNC parting groove
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.fillRect(BAY_X - 8, 434, BAY_W + 16, 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.fillRect(BAY_X - 8, 436, BAY_W + 16, 1.5);

  // Centered machined pill label (measure with exact fitted font FIRST -> zero truncation!)
  const tagText = isPartyCard
    ? partyInfo!.myRank === 1
      ? `${partyInfo!.championTag} · ${partyInfo!.rankBanner} · ${partyInfo!.playerName}`
      : `${partyInfo!.rankBanner} · ${partyInfo!.playerName}`
    : payload.labels.chamberTag;
  const tagFit = fitSingleLineFont(ctx, tagText, 540, 800, 16, 11.5, FONT_SANS);
  const tagW = Math.min(588, Math.ceil(tagFit.width) + 44);
  ctx.beginPath();
  ctx.roundRect(CX - tagW / 2, 444, tagW, 28, 14);
  ctx.fillStyle = isPartyCard && partyInfo!.myRank === 1 ? 'rgba(184, 164, 126, 0.34)' : 'rgba(18, 28, 44, 0.12)';
  ctx.fill();
  ctx.strokeStyle = isPartyCard && partyInfo!.myRank === 1 ? 'rgba(255, 240, 200, 0.7)' : 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#182436';
  ctx.font = `800 ${tagFit.fontSize}px ${FONT_SANS}`;
  if (tagFit.width > 544) {
    ctx.fillText(tagText, CX, 458.5, 544);
  } else {
    ctx.fillText(tagText, CX, 458.5);
  }
  drawMachinedScrew(ctx, BAY_X + 6, 458, 5);
  drawMachinedScrew(ctx, BAY_X + BAY_W - 6, 458, 5);
  ctx.restore();

  /* ==================== 5. ZONE 3: HERO 45 RPM VINYL PULL-OUT SHOWCASE BAY ==================== */
  const BAY_Y = 482;
  const BAY_H = isPartyCard ? 244 : 342;

  ctx.save();
  // Stepped CNC metallic frame lip
  ctx.beginPath();
  ctx.roundRect(BAY_X - 5, BAY_Y - 5, BAY_W + 10, BAY_H + 10, 18);
  const frameG = ctx.createLinearGradient(0, BAY_Y - 5, 0, BAY_Y + BAY_H + 5);
  frameG.addColorStop(0, '#314054');
  frameG.addColorStop(0.5, '#687990');
  frameG.addColorStop(1, '#dce5f0');
  ctx.fillStyle = frameG;
  ctx.fill();

  // Deep recessed dark velvet-slate vitrine
  ctx.beginPath();
  ctx.roundRect(BAY_X, BAY_Y, BAY_W, BAY_H, 14);
  const vitrineG = ctx.createLinearGradient(0, BAY_Y, 0, BAY_Y + BAY_H);
  vitrineG.addColorStop(0, '#070d18');
  vitrineG.addColorStop(0.55, '#0e1727');
  vitrineG.addColorStop(1, '#182436');
  ctx.fillStyle = vitrineG;
  ctx.fill();

  // Clip interior showcase elements cleanly to vitrine
  ctx.save();
  ctx.clip();

  // Display shelf ledge at bottom of vitrine
  const shelfH = isPartyCard ? 26 : 34;
  const shelfY = BAY_Y + BAY_H - shelfH;
  const shelfG = ctx.createLinearGradient(0, shelfY, 0, BAY_Y + BAY_H);
  shelfG.addColorStop(0, '#2a374b');
  shelfG.addColorStop(0.2, '#1d293b');
  shelfG.addColorStop(1, '#0d1522');
  ctx.fillStyle = shelfG;
  ctx.fillRect(BAY_X, shelfY, BAY_W, shelfH);
  ctx.fillStyle = 'rgba(210, 230, 250, 0.25)';
  ctx.fillRect(BAY_X, shelfY, BAY_W, 1.5);

  // Subtle recessed inner wall shadows
  const topWallShadow = ctx.createLinearGradient(0, BAY_Y, 0, BAY_Y + 42);
  topWallShadow.addColorStop(0, 'rgba(0,0,0,0.78)');
  topWallShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topWallShadow;
  ctx.fillRect(BAY_X, BAY_Y, BAY_W, 42);

  // Soft natural overhead miniature showcase spotlight wash (zero hard polygon edges!)
  const coneG = ctx.createRadialGradient(CX, BAY_Y + 6, 8, CX, BAY_Y + (isPartyCard ? 115 : 150), isPartyCard ? 260 : 310);
  coneG.addColorStop(0, 'rgba(225, 245, 255, 0.30)');
  coneG.addColorStop(0.28, 'rgba(180, 224, 255, 0.13)');
  coneG.addColorStop(0.65, 'rgba(140, 195, 255, 0.04)');
  coneG.addColorStop(1, 'rgba(140, 195, 255, 0)');
  ctx.fillStyle = coneG;
  ctx.fillRect(BAY_X, BAY_Y, BAY_W, BAY_H);

  // Miniature spotlight fixture housing at top center
  ctx.beginPath();
  ctx.roundRect(CX - 22, BAY_Y, 44, 10, [0, 0, 6, 6]);
  ctx.fillStyle = '#475569';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(CX, BAY_Y + 9, 15, 3.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e8fbff';
  ctx.fill();

  // 5A. Pulled-Out 45 RPM Black Vinyl Disc (positioned right-of-center, sliding out of sleeve!)
  const VINYL_CX = isPartyCard ? 626 : 636;
  const VINYL_CY = BAY_Y + (isPartyCard ? 120 : 168);
  const VINYL_R = isPartyCard ? 94 : 132;
  drawPulledOutVinylDisc(ctx, VINYL_CX, VINYL_CY, VINYL_R);

  // 5B. Collector MV Album Jacket Sleeve (left-of-center, overlapping left half of vinyl!)
  const SLEEVE_W = isPartyCard ? 224 : 312;
  const SLEEVE_H = isPartyCard ? 196 : 276;
  const SLEEVE_X = isPartyCard ? 344 : 286;
  const SLEEVE_Y = BAY_Y + (isPartyCard ? 22 : 30);

  // Party Mode Corner Placement Plaque inside Vitrine (instant visual distinction from Solo!)
  if (isPartyCard) {
    const isChamp = partyInfo!.myRank === 1;
    const plaqueX = BAY_X + 16;
    const plaqueY = BAY_Y + 16;
    const plaqueW = 92;
    const plaqueH = 42;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(plaqueX, plaqueY, plaqueW, plaqueH, 8);
    const pBg = ctx.createLinearGradient(plaqueX, plaqueY, plaqueX, plaqueY + plaqueH);
    if (isChamp) {
      pBg.addColorStop(0, '#e8d5a8');
      pBg.addColorStop(0.5, '#c2a772');
      pBg.addColorStop(1, '#8c7448');
    } else {
      pBg.addColorStop(0, '#172840');
      pBg.addColorStop(1, '#0b1424');
    }
    ctx.fillStyle = pBg;
    ctx.fill();
    ctx.strokeStyle = isChamp ? '#fff2cc' : 'rgba(94, 238, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isChamp ? '#161108' : '#5eeeff';
    drawFittedText(
      ctx,
      `#${partyInfo!.myRank} / ${partyInfo!.totalPlayers}`,
      plaqueX + plaqueW / 2,
      plaqueY + plaqueH / 2 + 1,
      plaqueW - 12,
      900,
      19,
      12,
      FONT_MONO
    );
    ctx.restore();
  }

  // Deep realistic cast shadow from album jacket onto the vinyl disc & floor shelf
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#070b12';
  ctx.beginPath();
  ctx.roundRect(SLEEVE_X, SLEEVE_Y, SLEEVE_W, SLEEVE_H, 5);
  ctx.fill();
  ctx.restore();

  // Draw YouTube MV Cover Art with zero black bars & crisp center-crop
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(SLEEVE_X, SLEEVE_Y, SLEEVE_W, SLEEVE_H, 5);
  ctx.clip();

  if (coverResult) {
    const { img, stripLetterbox } = coverResult;
    const rawW = img.naturalWidth || img.width;
    const rawH = img.naturalHeight || img.height;
    const cleanSy = stripLetterbox ? Math.round(rawH * 0.125) : 0;
    const cleanSh = stripLetterbox ? Math.round(rawH * 0.75) : rawH;

    const srcAspect = rawW / cleanSh;
    const dstAspect = SLEEVE_W / SLEEVE_H;
    let sx = 0;
    let sy = cleanSy;
    let sw = rawW;
    let sh = cleanSh;

    if (srcAspect > dstAspect) {
      sw = Math.round(cleanSh * dstAspect);
      sx = Math.round((rawW - sw) / 2);
    } else {
      sh = Math.round(rawW / dstAspect);
      sy = cleanSy + Math.round((cleanSh - sh) / 2);
    }

    ctx.drawImage(img, sx, sy, sw, sh, SLEEVE_X, SLEEVE_Y, SLEEVE_W, SLEEVE_H);
  } else {
    // Sleek offline / fallback Oshi collector jacket
    const fbG = ctx.createLinearGradient(SLEEVE_X, SLEEVE_Y, SLEEVE_X + SLEEVE_W, SLEEVE_Y + SLEEVE_H);
    fbG.addColorStop(0, '#10243f');
    fbG.addColorStop(0.55, '#192345');
    fbG.addColorStop(1, '#0c1324');
    ctx.fillStyle = fbG;
    ctx.fillRect(SLEEVE_X, SLEEVE_Y, SLEEVE_W, SLEEVE_H);
    drawL3CoverVinylLogo(ctx, SLEEVE_X + SLEEVE_W / 2, SLEEVE_Y + SLEEVE_H / 2 - 14, 62, false);
    if (spotlightSong) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2edf8';
      drawFittedText(
        ctx,
        localizeDisplayTalent(spotlightSong.displayTalent || spotlightSong.talent, payload.lang ?? 'ZH'),
        SLEEVE_X + SLEEVE_W / 2,
        SLEEVE_Y + SLEEVE_H - 36,
        SLEEVE_W - 36,
        800,
        20,
        12,
        FONT_SANS
      );
    }
  }

  // Tactile cardboard vinyl-sleeve spine crease on left edge + subtle top sheen
  const spineG = ctx.createLinearGradient(SLEEVE_X, 0, SLEEVE_X + 16, 0);
  spineG.addColorStop(0, 'rgba(255,255,255,0.22)');
  spineG.addColorStop(0.35, 'rgba(0,0,0,0.34)');
  spineG.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  spineG.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spineG;
  ctx.fillRect(SLEEVE_X, SLEEVE_Y, 16, SLEEVE_H);

  // Subtle right-edge jacket opening shadow line
  const openG = ctx.createLinearGradient(SLEEVE_X + SLEEVE_W - 10, 0, SLEEVE_X + SLEEVE_W, 0);
  openG.addColorStop(0, 'rgba(0,0,0,0)');
  openG.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = openG;
  ctx.fillRect(SLEEVE_X + SLEEVE_W - 10, SLEEVE_Y, 10, SLEEVE_H);

  // Subtle top spotlight glaze on jacket
  const glazeG = ctx.createLinearGradient(SLEEVE_X, SLEEVE_Y, SLEEVE_X + SLEEVE_W, SLEEVE_Y + SLEEVE_H * 0.55);
  glazeG.addColorStop(0, 'rgba(255,255,255,0.12)');
  glazeG.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = glazeG;
  ctx.fillRect(SLEEVE_X, SLEEVE_Y, SLEEVE_W, SLEEVE_H);
  ctx.restore();

  // Crisp jacket perimeter bevel
  ctx.beginPath();
  ctx.roundRect(SLEEVE_X, SLEEVE_Y, SLEEVE_W, SLEEVE_H, 5);
  ctx.strokeStyle = 'rgba(235, 244, 255, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Close vitrine clip
  ctx.restore();

  // Vitrine inner border stroke
  ctx.beginPath();
  ctx.roundRect(BAY_X, BAY_Y, BAY_W, BAY_H, 14);
  ctx.strokeStyle = '#09111d';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  /* ==================== 6. ZONE 4: FASTEST HIT SPLIT-CARD (BONE PARCHMENT + CHRONOGRAPH) ==================== */
  const SPLIT_Y = isPartyCard ? 738 : 842;
  const SPLIT_H = isPartyCard ? 118 : 136;
  const LEFT_W = 424;
  const RIGHT_W = BAY_W - LEFT_W; // 248

  ctx.save();
  // Recessed dark housing
  ctx.beginPath();
  ctx.roundRect(BAY_X - 2, SPLIT_Y - 2, BAY_W + 4, SPLIT_H + 4, 14);
  ctx.fillStyle = '#0e1726';
  ctx.fill();

  // 6A. Left Panel — Low-Chroma Bone Parchment Paper Title Strip (Palette A!)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(BAY_X, SPLIT_Y, LEFT_W, SPLIT_H, [12, 0, 0, 12]);
  const paperG = ctx.createLinearGradient(0, SPLIT_Y, 0, SPLIT_Y + SPLIT_H);
  paperG.addColorStop(0, '#f5f3ee');
  paperG.addColorStop(0.62, '#ece9e0');
  paperG.addColorStop(1, '#dfdcd1');
  ctx.fillStyle = paperG;
  ctx.fill();

  // Subtle paper vignette & top accent bar (Cyan -> Indigo)
  ctx.clip();
  const barG = ctx.createLinearGradient(BAY_X, SPLIT_Y, BAY_X + LEFT_W, SPLIT_Y);
  barG.addColorStop(0, '#27c7ff');
  barG.addColorStop(1, '#4f6bff');
  ctx.fillStyle = barG;
  ctx.fillRect(BAY_X, SPLIT_Y, LEFT_W, 5);

  const badgeText = spotlight?.isFastestCorrect
    ? payload.labels.fastestBadge
    : payload.labels.sessionPickBadge;
  const cleanJp = spotlightSong ? getCleanJpTitle(spotlightSong) : null;
  const typeText = spotlightSong
    ? spotlightSong.type === 'original'
      ? payload.labels.originalBadge
      : payload.labels.coverBadge
    : '';
  const typeYearTag = spotlightSong ? `${typeText} · ${spotlightSong.year}` : '';
  const localizedTalent = spotlightSong?.displayTalent
    ? localizeDisplayTalent(spotlightSong.displayTalent, payload.lang ?? 'ZH')
    : null;
  const metaLine = spotlightSong
    ? localizedTalent
      ? localizedTalent
      : `${spotlightSong.talent}  |  ${spotlightSong.gen}`
    : payload.branchLabel;

  // Top row: Right Type·Year measured dynamically first so Left Fastest Badge never collides or truncates!
  const PAPER_INNER_W = LEFT_W - 40; // 384px
  const topRowY = SPLIT_Y + (isPartyCard ? 28 : 33);
  let typeYearW = 0;
  ctx.textBaseline = 'alphabetic';
  if (typeYearTag) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#475569';
    const tyFit = drawFittedText(ctx, typeYearTag, BAY_X + LEFT_W - 18, topRowY, 148, 800, 13.5, 10.5);
    typeYearW = Math.min(148, tyFit.width);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = spotlight?.isFastestCorrect ? '#0b6893' : '#475569';
  const badgeMaxW = Math.max(160, PAPER_INNER_W - (typeYearW ? typeYearW + 14 : 0));
  drawFittedText(ctx, badgeText.toUpperCase(), BAY_X + 20, topRowY, badgeMaxW, 900, isPartyCard ? 14 : 15, 10.5);

  // Main Song Title + Optional Dedicated Japanese Line (100% complete, zero '...' cutoff!)
  const rawTitle = spotlightSong ? spotlightSong.title : '—';
  ctx.fillStyle = '#0c1526';
  if (cleanJp) {
    drawFittedText(ctx, rawTitle, BAY_X + 20, SPLIT_Y + (isPartyCard ? 57 : 67), PAPER_INNER_W, 900, isPartyCard ? 22 : 26, 13.5);
    ctx.fillStyle = '#3d4c61';
    drawFittedText(ctx, cleanJp, BAY_X + 20, SPLIT_Y + (isPartyCard ? 79 : 93), PAPER_INNER_W, 700, isPartyCard ? 15 : 17, 11);
  } else {
    // Without a separate JP line, allow long titles to wrap gracefully onto 2 crisp lines!
    ctx.font = `900 ${isPartyCard ? 19 : 21}px ${FONT_SANS}`;
    const wrapped = ctx.measureText(rawTitle).width > PAPER_INNER_W ? wrapTwoLines(ctx, rawTitle, PAPER_INNER_W) : null;
    if (wrapped) {
      drawFittedText(ctx, wrapped[0], BAY_X + 20, SPLIT_Y + (isPartyCard ? 56 : 65), PAPER_INNER_W, 900, isPartyCard ? 18.5 : 20.5, 13);
      drawFittedText(ctx, wrapped[1], BAY_X + 20, SPLIT_Y + (isPartyCard ? 78 : 90), PAPER_INNER_W, 900, isPartyCard ? 18.5 : 20.5, 13);
    } else {
      drawFittedText(ctx, rawTitle, BAY_X + 20, SPLIT_Y + (isPartyCard ? 67 : 76), PAPER_INNER_W, 900, isPartyCard ? 25 : 29, 18);
    }
  }

  // Prominent Oshi Identity Footer Line (auto-fits even 3-member collabs without truncation!)
  ctx.fillStyle = '#182436';
  drawFittedText(ctx, metaLine, BAY_X + 20, SPLIT_Y + (isPartyCard ? 103 : 120), PAPER_INNER_W, 800, isPartyCard ? 14 : 15.5, 10);
  ctx.restore();

  // 6B. Right Panel — Dark Anodized Mechanical Chronograph Display
  const RX = BAY_X + LEFT_W;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(RX, SPLIT_Y, RIGHT_W, SPLIT_H, [0, 12, 12, 0]);
  const chronoG = ctx.createLinearGradient(0, SPLIT_Y, 0, SPLIT_Y + SPLIT_H);
  chronoG.addColorStop(0, '#162336');
  chronoG.addColorStop(0.5, '#0d1626');
  chronoG.addColorStop(1, '#08101c');
  ctx.fillStyle = chronoG;
  ctx.fill();

  // Vertical parting divider between paper card & chronograph
  ctx.fillStyle = '#070c15';
  ctx.fillRect(RX, SPLIT_Y, 3, SPLIT_H);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(RX + 3, SPLIT_Y, 1, SPLIT_H);

  const timeTokens = formatChronographTokens(
    spotlight?.effectiveMs ?? 0,
    Boolean(spotlight?.isFastestCorrect)
  );
  drawSplitFlapBank(ctx, RX + 16, SPLIT_Y + (isPartyCard ? 14 : 18), RIGHT_W - 32, isPartyCard ? 64 : 74, timeTokens, {
    textColor: spotlight?.isFastestCorrect ? '#5ae4ff' : '#94a3b8',
    glowColor: spotlight?.isFastestCorrect ? 'rgba(56, 218, 255, 0.55)' : undefined,
    fontSize: isPartyCard ? 34 : 38,
    gap: 4,
    showPins: true,
    compactSeam: false,
  });

  // Underneath telemetry line: "+1,450 PTS · 1s CLIP" (zero truncation in ZH/EN/JP/ID!)
  const clipSec = CLIP_STAGE_SECS[spotlight?.record.stageUsed ?? 0] ?? 1;
  const subTelemetry = spotlight?.isFastestCorrect
    ? `+${spotlight.record.pointsEarned.toLocaleString()} ${payload.labels.ptsSuffix} · ${payload.labels.clipUnit(clipSec)}`
    : payload.labels.cardSubtitle;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a8bed6';
  drawFittedText(ctx, subTelemetry, RX + RIGHT_W / 2, SPLIT_Y + (isPartyCard ? 98 : 113), RIGHT_W - 20, 700, 14, 10, FONT_MONO);
  ctx.restore();

  // Outer machined border around split-card
  ctx.beginPath();
  ctx.roundRect(BAY_X, SPLIT_Y, BAY_W, SPLIT_H, 12);
  ctx.strokeStyle = 'rgba(18, 28, 44, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  /* ==================== 6.5. PARTY STANDINGS LEADERBOARD PLAQUE (PARTY EDITION ONLY!) ==================== */
  if (isPartyCard && partyInfo) {
    const BOARD_Y = 868;
    const BOARD_H = 132;
    ctx.save();
    // Recessed dark anodized standings bay
    ctx.beginPath();
    ctx.roundRect(BAY_X, BOARD_Y, BAY_W, BOARD_H, 12);
    const boardG = ctx.createLinearGradient(0, BOARD_Y, 0, BOARD_Y + BOARD_H);
    boardG.addColorStop(0, '#0a1220');
    boardG.addColorStop(0.5, '#0e192b');
    boardG.addColorStop(1, '#08101c');
    ctx.fillStyle = boardG;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Inner subtle top highlight
    ctx.beginPath();
    ctx.roundRect(BAY_X + 1.5, BOARD_Y + 1.5, BAY_W - 3, BOARD_H - 3, 10.5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Micro-header: Left "PARTY STANDINGS · #XXXXXX" | Right "PARTY #1 OF 4"
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7ee8ff';
    drawFittedText(ctx, partyInfo.standingsTitle.toUpperCase(), BAY_X + 16, BOARD_Y + 22, 340, 800, 12.5, 9.5, FONT_MONO);

    ctx.textAlign = 'right';
    ctx.fillStyle = partyInfo.myRank === 1 ? '#ebd39b' : '#cbd5e1';
    drawFittedText(ctx, partyInfo.rankBanner.toUpperCase(), BAY_X + BAY_W - 16, BOARD_Y + 22, 270, 800, 12.5, 9.5, FONT_MONO);

    // Select up to 3 rows: always include Top 2 + self (or Top 3 when self is in Top 3)
    const allRows = partyInfo.standings;
    let displayRows: PartyStandingEntry[] = [];
    if (allRows.length <= 3) {
      displayRows = allRows;
    } else {
      const selfIdx = allRows.findIndex((r) => r.isSelf);
      if (selfIdx >= 0 && selfIdx < 3) {
        displayRows = allRows.slice(0, 3);
      } else if (selfIdx >= 3) {
        displayRows = [allRows[0], allRows[1], allRows[selfIdx]];
      } else {
        displayRows = allRows.slice(0, 3);
      }
    }

    const rowH = 26;
    const rowGap = 5;
    const totalRowsH = displayRows.length * rowH + Math.max(0, displayRows.length - 1) * rowGap;
    const startRowY = BOARD_Y + 32 + Math.floor((BOARD_H - 40 - totalRowsH) / 2);

    displayRows.forEach((entry, i) => {
      const ry = startRowY + i * (rowH + rowGap);
      const rx = BAY_X + 14;
      const rw = BAY_W - 28;
      const isSelf = Boolean(entry.isSelf);
      const isFirst = entry.rank === 1;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rowH, 6);
      if (isSelf) {
        const selfG = ctx.createLinearGradient(rx, ry, rx + rw, ry);
        selfG.addColorStop(0, '#12304e');
        selfG.addColorStop(1, '#1b2652');
        ctx.fillStyle = selfG;
      } else {
        const stripG = ctx.createLinearGradient(0, ry, 0, ry + rowH);
        stripG.addColorStop(0, '#f5f3ee');
        stripG.addColorStop(1, '#e1ddd3');
        ctx.fillStyle = stripG;
      }
      ctx.fill();

      ctx.strokeStyle = isSelf
        ? '#45d6ff'
        : isFirst
          ? '#c4aa74'
          : 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = isSelf ? 1.5 : 1.1;
      ctx.stroke();

      // Left Rank Medal Pill (#1 / #2 / #3 / #N)
      const pillW = 46;
      ctx.beginPath();
      ctx.roundRect(rx + 4, ry + 3, pillW, rowH - 6, 4);
      ctx.fillStyle =
        entry.rank === 1
          ? '#c7ab72'
          : entry.rank === 2
            ? '#9fb0c4'
            : entry.rank === 3
              ? '#b78962'
              : '#334155';
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = entry.rank <= 3 ? '#0e1726' : '#e2e8f0';
      ctx.font = `900 12.5px ${FONT_MONO}`;
      ctx.fillText(`#${entry.rank}`, rx + 4 + pillW / 2, ry + rowH / 2 + 0.5);

      // Right Score Readout
      const scoreLabel = `${entry.score.toLocaleString()} ${payload.labels.ptsSuffix}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = isSelf ? '#66ebff' : '#0f1b2d';
      const scoreFit = drawFittedText(ctx, scoreLabel, rx + rw - 10, ry + rowH / 2 + 0.5, 145, 900, 14, 10.5, FONT_MONO);
      const scoreUsedW = Math.min(145, scoreFit.width) + 18;

      // Optional YOU Pill next to player name
      const nameX = rx + 58;
      const maxNameW = Math.max(120, rw - 58 - scoreUsedW - (isSelf ? 58 : 8));
      ctx.textAlign = 'left';
      ctx.fillStyle = isSelf ? '#f8fbff' : '#0f172a';
      const nameText = entry.isHost ? `★ ${entry.name}` : entry.name;
      const nameFit = drawFittedText(ctx, nameText, nameX, ry + rowH / 2 + 0.5, maxNameW, 900, 14, 10.5, FONT_SANS);

      if (isSelf) {
        const youX = nameX + Math.min(maxNameW, nameFit.width) + 8;
        const youW = 42;
        ctx.beginPath();
        ctx.roundRect(youX, ry + 5, youW, rowH - 10, 3);
        ctx.fillStyle = '#27c7ff';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#061526';
        drawFittedText(ctx, partyInfo.youTag, youX + youW / 2, ry + rowH / 2 + 0.5, youW - 6, 900, 10.5, 8.5, FONT_MONO);
      }
      ctx.restore();
    });

    ctx.restore();
  }

  /* ==================== 7. ZONE 5: COMPACT CNC PERFORMANCE INSTRUMENT STRIP ==================== */
  const STRIP_Y = isPartyCard ? 1012 : 996;
  const STRIP_H = isPartyCard ? 100 : 110;

  ctx.save();
  // Recessed CNC brushed-aluminum instrument plate
  ctx.beginPath();
  ctx.roundRect(BAY_X, STRIP_Y, BAY_W, STRIP_H, 12);
  const stripG = ctx.createLinearGradient(0, STRIP_Y, 0, STRIP_Y + STRIP_H);
  stripG.addColorStop(0, '#c6d1de');
  stripG.addColorStop(0.5, '#a2b0c2');
  stripG.addColorStop(1, '#8493a7');
  ctx.fillStyle = stripG;
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Inner top highlight edge
  ctx.beginPath();
  ctx.roundRect(BAY_X + 1.5, STRIP_Y + 1.5, BAY_W - 3, STRIP_H - 3, 10.5);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 7A. Lathe-Turned Machined Steel Rank Medallion (Solo: SSS/S/A/B/C | Party: #1/#2/#3...)
  const MED_CX = BAY_X + 44;
  const MED_CY = STRIP_Y + STRIP_H / 2;
  const MED_R = isPartyCard ? 28 : 30;
  const isPartyChamp = Boolean(isPartyCard && partyInfo!.myRank === 1);

  ctx.save();
  ctx.shadowColor = 'rgba(8, 14, 26, 0.45)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const medOuterG = ctx.createLinearGradient(MED_CX - MED_R, MED_CY - MED_R, MED_CX + MED_R, MED_CY + MED_R);
  if (isPartyChamp) {
    medOuterG.addColorStop(0, '#faf0d7');
    medOuterG.addColorStop(0.35, '#c9ae74');
    medOuterG.addColorStop(0.7, '#eedcb0');
    medOuterG.addColorStop(1, '#7a6439');
  } else {
    medOuterG.addColorStop(0, '#f3f7fc');
    medOuterG.addColorStop(0.35, '#99a8bb');
    medOuterG.addColorStop(0.7, '#d9e3ef');
    medOuterG.addColorStop(1, '#475569');
  }
  ctx.beginPath();
  ctx.arc(MED_CX, MED_CY, MED_R, 0, Math.PI * 2);
  ctx.fillStyle = medOuterG;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = isPartyChamp ? '#3b2e16' : '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Concentric lathe rings
  ctx.beginPath();
  ctx.arc(MED_CX, MED_CY, MED_R - 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(MED_CX, MED_CY, MED_R - 7.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const shortRank = isPartyCard
    ? `#${partyInfo!.myRank}`
    : payload.rankBadge.replace(/\s*RANK/i, '').trim() || 'S';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f1b2e';
  ctx.font = `900 ${shortRank.length >= 3 ? 19 : 24}px ${FONT_SANS}`;
  ctx.fillText(shortRank, MED_CX, MED_CY + 1);
  ctx.restore();

  // 7B. Localized Title + Filter / Party Identity (274px generous width + auto-fit -> ZERO '...' in ALL 4 languages!)
  const RANK_TEXT_X = BAY_X + 86;
  const RANK_TEXT_MAX_W = 274;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0d1726';
  const stripHeadline = isPartyCard ? partyInfo!.playerName : payload.rankTitle;
  const stripSubline = isPartyCard
    ? `${payload.rankTitle} · ${payload.branchLabel}`
    : payload.branchLabel;
  drawFittedText(ctx, stripHeadline, RANK_TEXT_X, STRIP_Y + (isPartyCard ? 44 : 49), RANK_TEXT_MAX_W, 900, 23, 14);

  ctx.fillStyle = '#2d3c50';
  drawFittedText(ctx, stripSubline, RANK_TEXT_X, STRIP_Y + (isPartyCard ? 70 : 76), RANK_TEXT_MAX_W, 700, 14.5, 10);

  // Subtle vertical machined separator before counters
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(BAY_X + 368, STRIP_Y + 14, 1.5, STRIP_H - 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(BAY_X + 369.5, STRIP_Y + 14, 1.2, STRIP_H - 28);

  // 7C. 3 Crisp Uniform Mechanical Flip-Digit Stat Counters (SCORE / ACC / COMBO — clean seam, uniform no-pin style)
  const scoreStr = payload.score.toLocaleString();
  const accStr = `${payload.accuracy}%`;
  const comboStr = String(payload.maxCombo);

  const statSpecs = [
    {
      label: payload.labels.totalScore.toUpperCase(),
      tokens: scoreStr.split(''),
      x: BAY_X + 378,
      w: 124,
      color: '#f8fbff',
      fontSize: scoreStr.length >= 6 ? 19 : 22,
    },
    {
      label: payload.labels.accuracy.toUpperCase(),
      tokens: accStr.split(''),
      x: BAY_X + 510,
      w: 80,
      color: '#63e8ff',
      fontSize: accStr.length >= 4 ? 18 : 22,
    },
    {
      label: payload.labels.maxCombo.toUpperCase(),
      tokens: comboStr.split(''),
      x: BAY_X + 598,
      w: 62,
      color: '#a8b7ff',
      fontSize: comboStr.length >= 2 ? 21 : 23,
    },
  ];

  for (const st of statSpecs) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#192638';
    drawFittedText(ctx, st.label, st.x + st.w / 2, STRIP_Y + (isPartyCard ? 28 : 31), st.w + 4, 800, 13, 10);

    drawSplitFlapBank(ctx, st.x, STRIP_Y + (isPartyCard ? 36 : 40), st.w, isPartyCard ? 48 : 54, st.tokens, {
      textColor: st.color,
      fontSize: st.fontSize,
      gap: 2.5,
      showPins: false,
      compactSeam: true,
    });
  }
  ctx.restore();

  /* ==================== 8. ZONE 6: MUTED CHAMPAGNE-TITANIUM RIVETED QR FOOTER ==================== */
  const FOOT_Y = 1124;
  const FOOT_H = 122;

  ctx.save();
  // Recessed muted-champagne titanium plate (Palette A signature!)
  ctx.beginPath();
  ctx.roundRect(BAY_X, FOOT_Y, BAY_W, FOOT_H, 12);
  const footPlateG = ctx.createLinearGradient(BAY_X, FOOT_Y, BAY_X, FOOT_Y + FOOT_H);
  footPlateG.addColorStop(0, '#d8c9a8');
  footPlateG.addColorStop(0.45, '#beaa84');
  footPlateG.addColorStop(1, '#8c7958');
  ctx.fillStyle = footPlateG;
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawBrushedSteelGrain(ctx, BAY_X, FOOT_Y, BAY_W, FOOT_H, 'horizontal', 0.045);
  ctx.restore();

  ctx.strokeStyle = '#2c251a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner top champagne glint
  ctx.beginPath();
  ctx.roundRect(BAY_X + 1.5, FOOT_Y + 1.5, BAY_W - 3, FOOT_H - 3, 10.5);
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 4 machined corner hex rivets
  drawMachinedScrew(ctx, BAY_X + 14, FOOT_Y + 14, 4.5);
  drawMachinedScrew(ctx, BAY_X + BAY_W - 14, FOOT_Y + 14, 4.5);
  drawMachinedScrew(ctx, BAY_X + 14, FOOT_Y + FOOT_H - 14, 4.5);
  drawMachinedScrew(ctx, BAY_X + BAY_W - 14, FOOT_Y + FOOT_H - 14, 4.5);

  // 8A. Left Machined Horizontal Chrome Speaker Louver Vents (5 slots)
  const LOUVER_X = BAY_X + 24;
  const LOUVER_W = 156;
  for (let i = 0; i < 5; i++) {
    const ly = FOOT_Y + 24 + i * 16;
    ctx.beginPath();
    ctx.roundRect(LOUVER_X, ly, LOUVER_W, 8.5, 4.2);
    ctx.fillStyle = '#1b2029';
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 248, 232, 0.42)';
    ctx.fillRect(LOUVER_X + 4, ly + 8.5, LOUVER_W - 8, 1.3);
  }

  // 8B. Center Engraved Call-To-Action Typography (336px clear span + auto-fit -> ZERO truncation in ZH/EN/JP/ID!)
  const TEXT_CX = BAY_X + 364;
  const FOOTER_TEXT_MAX_W = 336;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#2b241a';
  drawFittedText(ctx, payload.labels.qrTitle.toUpperCase(), TEXT_CX, FOOT_Y + 42, FOOTER_TEXT_MAX_W, 800, 18, 12);

  ctx.fillStyle = '#0e1624';
  drawFittedText(ctx, "Who's COVER?", TEXT_CX, FOOT_Y + 79, FOOTER_TEXT_MAX_W, 900, 32, 24);

  ctx.fillStyle = '#332b20';
  drawFittedText(ctx, payload.labels.qrSub, TEXT_CX, FOOT_Y + 104, FOOTER_TEXT_MAX_W, 700, 13.5, 10);

  // 8C. Right Riveted High-Contrast Scannable QR Plate
  const QR_BOX = 98;
  const QR_X = BAY_X + BAY_W - QR_BOX - 22;
  const QR_Y = FOOT_Y + (FOOT_H - QR_BOX) / 2;

  ctx.beginPath();
  ctx.roundRect(QR_X - 4, QR_Y - 4, QR_BOX + 8, QR_BOX + 8, 9);
  ctx.fillStyle = '#131d2d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(QR_X, QR_Y, QR_BOX, QR_BOX, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  if (qrImg) {
    ctx.drawImage(qrImg, QR_X + 4, QR_Y + 4, QR_BOX - 8, QR_BOX - 8);
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
}
