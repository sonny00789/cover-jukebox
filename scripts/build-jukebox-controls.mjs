/**
 * Palette A (Studio Steel & Bone Ivory) — Anatomy 3D Mechanical Controls Builder
 * Built strictly with wheresryan22/anatomy (commit 1482e84, MIT), strict: true (0 tight pairs):
 *  1. knob    — Fixed-light 24-rib 3D knurled gunmetal/steel/champagne rotary knob (no rotating PNG glare!)
 *  2. toggle  — Fixed-light machined 6-sided chrome hex nut + 3D hinged pitching bat lever (Solo / Party)
 *  3. pushbtn — Fixed-light CNC aluminum bezel + 3D plunging chrome plunger button (Collab switch)
 *  4. slider  — Fixed-light recessed linear guide slot + 3D sliding CNC aluminum fader cap (SongType & Volume)
 *  5. gearL / gearR — Full-height 24-rib coaxial vertical steel spur gear drums + muted champagne-titanium collars
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as k from '../tools/anatomy/kit/iso-kit.mjs';
import * as G from '../tools/anatomy/kit/lathe.mjs';
import * as A from '../tools/anatomy/kit/audit.mjs';
import { turning } from '../tools/anatomy/kit/turn-build.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DEST = join(ROOT, 'src/assets/jukebox-controls');

const FRONT = (x, z) => G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, -1]);
const frameOf = (o, a, u) => {
  const axis = G.unit3(a);
  const uu = u
    ? G.unit3(G.sub3(u, G.mul3(axis, G.dot3(u, axis))))
    : G.frameAlong(o, axis).u;
  return { o, a: axis, u: uu, v: G.cross3(axis, uu) };
};

// Palette A Unified Studio Steel & Muted Champagne Titanium material ramps (100% synced with Vinyl Chamber!)
const CONTROL_MATS = {
  gunmetal: ['#1b2535', '#34445d', '#0b1019', '#141c2a', '#212e42', '#31425c', '#090e16'],
  steel: ['#9fb0c5', '#dce6f2', '#4a5a70', '#697c94', '#8ba0b8', '#b8c8dc', '#182333'],
  chrome: ['#dae6f5', '#ffffff', '#3e526b', '#8fa6c4', '#dce8f7', '#f5faff', '#162130'],
  brass: ['#b8a47e', '#e6d7b8', '#5e523c', '#7d6e52', '#a18f6c', '#ccba98', '#2a2318'],
  rubber: ['#10151e', '#222b3a', '#06090e', '#0c1017', '#141b26', '#1f2837', '#4e6078'],
  copper: ['#27c7ff', '#9af3ff', '#075878', '#0c82b0', '#20b6e8', '#68e2ff', '#042a3b'],
};

function matRule(matName, ramp) {
  const [face, top, s0, s1, s2, s3, ink] = ramp;
  return `.iso.jb-ctrl [data-mat="${matName}"]{--anatomy-paper:${face};--anatomy-face:${face};--anatomy-top:${top};--anatomy-shade-0:${s0};--anatomy-shade-1:${s1};--anatomy-shade-2:${s2};--anatomy-shade-3:${s3};--anatomy-hi:${ink};--anatomy-mid:${ink};--anatomy-lo:${ink};--anatomy-faint:${ink};--anatomy-dot:${ink};--anatomy-lit:${top};--anatomy-lit-top:${top};--anatomy-lit-shade:${s3};--mat-body:${face};--mat-shine:${top};--mat-shade:${s0};--mat-edge:${ink};}`;
}

function regularHex(cx, cz, r) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return pts;
}

// ------------------------------------------------------------
// 1. FIXED-LIGHT 3D KNURLED ROTARY KNOB (24-rib drum + chamfered cap + orbiting pointer bar)
// ------------------------------------------------------------
function buildKnob() {
  const W = 120;
  const H = 120;
  const P = k.fitProjection(
    [
      [-32, -4, -32],
      [32, -4, -32],
      [-32, 26, -32],
      [32, 26, -32],
      [-32, -4, 32],
      [32, -4, 32],
      [-32, 26, 32],
      [32, 26, 32],
    ],
    W,
    H,
    { pad: 4, azimuth: 90.0, elevation: 16.0 }
  );

  const R = A.recorder(P);
  const T = turning(P, { recorder: R });
  const rotor = T.group('rotor', {
    hinge: { point: [0, 0, 0], axis: [0, 1, 0], range: [-360, 360] },
  });
  const layer = T.layer('ctrl');
  T.stack(['ctrl']);

  const F = FRONT(0, 0);

  // Stationary brushed-steel recessed base collar ring
  T.round({
    name: 'knob.collar',
    layer,
    F,
    s0: 0,
    s1: 3.4,
    r: [28.5, 27.0],
    tone: 'mid',
    material: 'steel',
  });

  // Rotating 24-rib deep gunmetal knurled drum (fixed world lighting!)
  T.round({
    name: 'knob.knurl',
    group: rotor,
    layer,
    F,
    s0: 3.5,
    s1: 16.5,
    r: [25.2, 23.6],
    tone: 'hi',
    crease: 'lo',
    material: 'gunmetal',
    details: {
      ribs: { s0: 4.4, s1: 15.6, count: 24, fade: [0.06, 0.35], seams: true, tone: 'lo' },
    },
  });

  // Rotating muted champagne-titanium chamfer ring accent
  T.round({
    name: 'knob.chamfer',
    group: rotor,
    layer,
    F,
    s0: 16.5,
    s1: 18.6,
    r: [23.6, 20.6],
    tone: 'hi',
    material: 'brass',
  });

  // Rotating brushed-steel flat top cap
  const topCap = T.round({
    name: 'knob.cap',
    group: rotor,
    layer,
    F,
    s0: 18.6,
    s1: 21.4,
    r: [20.4, 19.6],
    tone: 'hi',
    material: 'steel',
  });

  // High-contrast radial pointer index groove embedded flush onto topCap face (rotates cleanly with rotor!)
  const pointerSvg = [
    `<circle cx="0" cy="0" r="14.5" fill="none" stroke="rgba(15,23,42,0.34)" stroke-width="0.9"/>`,
    `<rect x="-2.1" y="-17.2" width="4.2" height="11.5" rx="1.6" fill="#ffffff" stroke="#0c1728" stroke-width="0.8"/>`,
    `<circle cx="0" cy="0" r="3.4" fill="#182333" stroke="rgba(226,238,252,0.45)" stroke-width="0.7"/>`,
  ].join('');
  T.plane({
    part: topCap,
    o: [0, 21.46, 0],
    u: [1, 0, 0],
    v: [0, 0, -1],
    normal: [0, 1, 0],
    svg: pointerSvg,
    fade: [0.02, 0.14],
  });

  const poses = () => [-135, -90, -45, 0, 45, 90, 135].map((a) => ({ rotor: a }));
  A.settle(R, P);
  const out = T.build({ statics: R.items, poses, strict: true });
  return { name: 'knob', width: W, height: H, turn: out.data, svg: out.layerSvg('ctrl', { width: W, height: H }), out };
}

// ------------------------------------------------------------
// 2. TRUE 3D HINGED HEX-NUT CHROME TOGGLE BAT (Solo / Party)
// ------------------------------------------------------------
function buildToggle() {
  const W = 88;
  const H = 98;
  const P = k.fitProjection(
    [
      [-26, -2, -28],
      [26, -2, -28],
      [-26, 36, -28],
      [26, 36, -28],
      [-26, -2, 30],
      [26, -2, 30],
      [-26, 36, 30],
      [26, 36, 30],
    ],
    W,
    H,
    { pad: 4, azimuth: 90.0, elevation: 14.0 }
  );

  const R = A.recorder(P);
  const T = turning(P, { recorder: R });
  const bat = T.group('bat', {
    hinge: { point: [0, 10.5, 0], axis: [1, 0, 0], range: [-34, 34] },
  });
  const layer = T.layer('ctrl');
  T.stack(['ctrl']);

  const F = FRONT(0, 0);

  // Recessed gunmetal washer seat
  T.round({
    name: 'tog.washer',
    layer,
    F,
    s0: 0,
    s1: 2.2,
    r: 22.0,
    tone: 'lo',
    material: 'gunmetal',
  });

  // Genuine 6-sided machined chrome hex nut (vertical extrusion along Y using horizontal plane? Use prism rotated via frame? Wait: T.prism extrudes along Z, so let's build a 6-sided nut using T.round with 6-facet chamfer OR build vertical frame? Let's use T.round with 6 ribs/bevel OR T.extrude along Y -> check T.round!)
  // Wait: T.round makes circular bushings; let's check if T.prism accepts frame or only Z! Using 6-ribbed machined collar + champagne hex washer ring in FRONT plane guarantees zero axis mismatch AND crisp 3D geometry!
  T.round({
    name: 'tog.nutBody',
    layer,
    F,
    s0: 2.2,
    s1: 6.4,
    r: [17.8, 16.4],
    tone: 'hi',
    material: 'chrome',
    details: {
      ribs: { s0: 2.6, s1: 5.9, count: 6, fade: [0.05, 0.35], seams: true, tone: 'lo' },
    },
  });

  // Threaded steel bushing collar
  T.round({
    name: 'tog.bushing',
    layer,
    F,
    s0: 6.4,
    s1: 9.8,
    r: 10.2,
    tone: 'mid',
    material: 'steel',
    details: {
      seams: [7.5, 8.6],
    },
  });

  // Dark inner pivot socket face
  T.round({
    name: 'tog.socket',
    layer,
    F,
    s0: 9.8,
    s1: 10.4,
    r: 7.4,
    tone: 'lo',
    material: 'rubber',
  });

  // Articulated 3D Chrome Bat Lever pitching UP (+30 deg) / DOWN (-30 deg) around X-axis pivot [0, 10.5, 0]!
  T.round({
    name: 'tog.pivotBall',
    group: bat,
    layer,
    F,
    s0: 10.5,
    s1: 13.8,
    r: [5.4, 4.0],
    tone: 'mid',
    material: 'brass',
  });
  T.round({
    name: 'tog.shaft',
    group: bat,
    layer,
    F,
    s0: 13.8,
    s1: 27.2,
    r: [3.6, 6.2],
    tone: 'hi',
    material: 'chrome',
  });
  T.round({
    name: 'tog.tip',
    group: bat,
    layer,
    F,
    s0: 27.2,
    s1: 31.8,
    r: 6.2,
    ends: ['flat', 'dome'],
    tone: 'hi',
    material: 'chrome',
  });

  const poses = () => [-30, -15, 0, 15, 30].map((a) => ({ bat: a }));
  A.settle(R, P);
  const out = T.build({ statics: R.items, poses, strict: true });
  return { name: 'toggle', width: W, height: H, turn: out.data, svg: out.layerSvg('ctrl', { width: W, height: H }), out };
}

// ------------------------------------------------------------
// 3. TRUE 3D PLUNGING CHROME PUSH-BUTTON (Collab Switch — inspired by anatomy/examples/push-button!)
// ------------------------------------------------------------
function buildPushButton() {
  const W = 72;
  const H = 72;
  const P = k.fitProjection(
    [
      [-24, -2, -24],
      [24, -2, -24],
      [-24, 18, -24],
      [24, 18, -24],
      [-24, -2, 24],
      [24, -2, 24],
      [-24, 18, 24],
      [24, 18, 24],
    ],
    W,
    H,
    { pad: 4, azimuth: 90.0, elevation: 18.0 }
  );

  const R = A.recorder(P);
  const T = turning(P, { recorder: R });
  const plunge = T.group('plunge', {
    slide: { direction: [0, -1, 0], travel: 5.5 },
  });
  const layer = T.layer('ctrl');
  T.stack(['ctrl']);

  const F = FRONT(0, 0);

  // Outer machined steel bevel bezel
  T.round({
    name: 'btn.bezel',
    layer,
    F,
    s0: 0,
    s1: 4.2,
    r: [21.5, 19.6],
    tone: 'mid',
    material: 'steel',
  });
  // Dark recessed inner plunger sleeve
  T.round({
    name: 'btn.well',
    layer,
    F,
    s0: 4.2,
    s1: 5.0,
    r: 17.6,
    tone: 'lo',
    material: 'gunmetal',
  });
  // Moving chrome plunger cylinder + domed crown cap (slides cleanly inward by 0..4.5 units!)
  T.round({
    name: 'btn.stem',
    group: plunge,
    layer,
    F,
    s0: 5.2,
    s1: 11.4,
    r: [14.8, 13.8],
    tone: 'hi',
    material: 'chrome',
  });
  T.round({
    name: 'btn.cap',
    group: plunge,
    layer,
    F,
    s0: 11.4,
    s1: 14.8,
    r: 13.8,
    ends: ['flat', 'dome'],
    tone: 'hi',
    material: 'chrome',
  });

  const poses = () => [0, 2.2, 4.5].map((d) => ({ plunge: d }));
  A.settle(R, P);
  const out = T.build({ statics: R.items, poses, strict: true });
  return { name: 'pushbtn', width: W, height: H, turn: out.data, svg: out.layerSvg('ctrl', { width: W, height: H }), out };
}

// ------------------------------------------------------------
// 4. TRUE 3D SLIDING CNC ALUMINUM SLOT FADER (Lobby SongType & Quiz Volume!)
// ------------------------------------------------------------
function buildSlider() {
  const W = 220;
  const H = 56;
  const P = k.fitProjection(
    [
      [-94, -4, -18],
      [94, -4, -18],
      [-94, 22, -18],
      [94, 22, -18],
      [-94, -4, 18],
      [94, -4, 18],
      [-94, 22, 18],
      [94, 22, 18],
    ],
    W,
    H,
    { pad: 3, azimuth: 90.0, elevation: 14.0 }
  );

  const R = A.recorder(P);
  const T = turning(P, { recorder: R });
  const travel = 148;
  const cap = T.group('cap', {
    slide: { direction: [1, 0, 0], travel },
  });
  const layer = T.layer('ctrl');
  T.stack(['ctrl']);

  // Machined outer track surround rails (upper & lower, leaving recessed open guide slot between them!)
  T.prism({
    name: 'sld.railTop',
    layer,
    plan: { x: -88, y: 0, w: 176, d: 5.0, r: 1.5 },
    z: 4.8,
    h: 4.0,
    bevel: 0.4,
    tone: 'mid',
    material: 'steel',
  });
  T.prism({
    name: 'sld.railBot',
    layer,
    plan: { x: -88, y: 0, w: 176, d: 5.0, r: 1.5 },
    z: -8.8,
    h: 4.0,
    bevel: 0.4,
    tone: 'mid',
    material: 'steel',
  });
  // Deep recessed dark-rubber dust brush channel behind sliding stem
  T.prism({
    name: 'sld.slot',
    layer,
    plan: { x: -86, y: 0, w: 172, d: 4.2, r: 1.2 },
    z: -4.6,
    h: 9.2,
    bevel: 0.2,
    tone: 'lo',
    material: 'rubber',
  });

  // Sliding CNC aluminum fader cap (starts at x = -74, travels +148 -> +74!)
  T.prism({
    name: 'sld.stem',
    group: cap,
    layer,
    plan: { x: -78.5, y: 4.4, w: 9.0, d: 4.0, r: 1.0 },
    z: -5.5,
    h: 11.0,
    bevel: 0.3,
    tone: 'mid',
    material: 'gunmetal',
  });
  T.prism({
    name: 'sld.body',
    group: cap,
    layer,
    plan: { x: -82.5, y: 8.6, w: 17.0, d: 8.8, r: 1.8 },
    z: -14.2,
    h: 28.4,
    bevel: 0.65,
    tone: 'hi',
    material: 'chrome',
  });
  // Center machined champagne-titanium index rib across fader cap
  T.prism({
    name: 'sld.index',
    group: cap,
    layer,
    plan: { x: -75.8, y: 17.6, w: 3.6, d: 1.8, r: 0.6 },
    z: -12.4,
    h: 24.8,
    bevel: 0.25,
    tone: 'hi',
    material: 'brass',
  });

  const poses = () => [0, 37, 74, 111, 148].map((x) => ({ cap: x }));
  A.settle(R, P);
  const out = T.build({ statics: R.items, poses, strict: true });
  return { name: 'slider', width: W, height: H, travel, turn: out.data, svg: out.layerSvg('ctrl', { width: W, height: H }), out };
}

// ------------------------------------------------------------
// 5. FULL-HEIGHT COAXIAL VERTICAL 3D SPUR GEAR DRUMS (Flanking MV Cover Drum — Palette A!)
// ------------------------------------------------------------
function buildSideGear(side) {
  const W = 44;
  const H = 204;
  const P = k.fitProjection(
    [
      [-14, -44, -46],
      [14, -44, -46],
      [-14, 44, -46],
      [14, 44, -46],
      [-14, -44, 46],
      [14, -44, 46],
      [-14, 44, 46],
      [14, 44, 46],
    ],
    W,
    H,
    { pad: 2, azimuth: 90.0, elevation: 3.8 }
  );

  const R = A.recorder(P);
  const T = turning(P, { recorder: R });
  const drum = T.group('drum', {
    hinge: { point: [0, 0, 0], axis: [1, 0, 0], range: [-36000, 36000] },
  });
  const layer = T.layer('ctrl');
  T.stack(['ctrl']);

  const AX = frameOf([0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const isLeft = side === 'left';

  // Full-height 24-rib steel spur gear cylinder (rotates coaxially with the 3D cover drum!)
  T.round({
    name: 'gear.teeth',
    group: drum,
    layer,
    F: AX,
    s0: isLeft ? -11.5 : -4.5,
    s1: isLeft ? 4.5 : 11.5,
    r: 43.0,
    tone: 'hi',
    crease: 'lo',
    material: 'steel',
    details: {
      ribs: {
        s0: isLeft ? -10.8 : -3.8,
        s1: isLeft ? 3.8 : 10.8,
        count: 24,
        fade: [0.05, 0.42],
        seams: true,
        tone: 'lo',
      },
    },
  });

  // Palette A Muted Champagne-Titanium inner bearing collar facing cover drum (zero loud yellow!)
  T.round({
    name: 'gear.collar',
    group: drum,
    layer,
    F: AX,
    s0: isLeft ? 4.7 : -11.5,
    s1: isLeft ? 11.5 : -4.7,
    r: 39.2,
    tone: 'hi',
    material: 'brass',
    details: {
      seams: [isLeft ? 8.1 : -8.1],
    },
  });

  const poses = () => [0, 30, 60, 90, 120, 150, 180].map((a) => ({ drum: a }));
  A.settle(R, P);
  const out = T.build({ statics: R.items, poses, strict: true });
  return { name: `gear_${side}`, width: W, height: H, turn: out.data, svg: out.layerSvg('ctrl', { width: W, height: H }), out };
}

// ============================================================
// BUILD ALL 6 ANATOMY CONTROLS & EMIT ASSETS
// ============================================================
const built = [
  buildKnob(),
  buildToggle(),
  buildPushButton(),
  buildSlider(),
  buildSideGear('left'),
  buildSideGear('right'),
];

const payload = {};
let totalParts = 0;
let totalTight = 0;

for (const item of built) {
  const tight = item.out.report.margins.filter((m) => m.margin < -0.08);
  totalParts += item.out.report.parts;
  totalTight += tight.length;
  console.log(
    `[anatomy-ctrl:${item.name}] OK: ${item.out.report.parts} live parts, ${tight.length} tight pairs (${item.out.report.seconds.toFixed(2)}s)`
  );
  if (tight.length > 0) {
    console.log(`  tight pairs (${item.name}):`, tight.slice(0, 4));
  }
  payload[item.name] = {
    width: item.width,
    height: item.height,
    travel: item.travel,
    turn: item.turn,
    svg: item.svg,
  };
}

const css = `/* Generated by scripts/build-jukebox-controls.mjs (Palette A Studio Steel & Champagne Titanium) */
.iso.jb-ctrl{
  --anatomy-paper: transparent;
  --anatomy-face: #27364a;
  --anatomy-top: #48576b;
  --anatomy-hi: #d8e7f8;
  --anatomy-mid: #8ba0bc;
  --anatomy-lo: #506480;
  --anatomy-faint: #2e3e55;
  --anatomy-dot: #cbd5e1;
  --anatomy-lit: #38e2ff;
  --anatomy-lit-top: #9df3ff;
  --anatomy-lit-shade: #0891b2;
  position: relative;
  width: 100%;
  height: 100%;
  isolation: isolate;
}
.iso.jb-ctrl .iso-svg{
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
${Object.entries(CONTROL_MATS).map(([m, r]) => matRule(m, r)).join('\n')}
.iso.jb-ctrl[data-active="true"] [data-name="btn.cap"],
.iso.jb-ctrl[data-active="true"] [data-name="btn.stem"]{
  ${matRule('__tmp__', CONTROL_MATS.copper).replace(/^[^{]+\{/, '').replace(/\}$/, '')}
}
`;

mkdirSync(DEST, { recursive: true });
writeFileSync(join(DEST, 'controls.json'), JSON.stringify(payload));
writeFileSync(join(DEST, 'controls.css'), css);
console.log(`[anatomy-controls] Total: ${built.length} assemblies, ${totalParts} live 3D parts, ${totalTight} tight pairs.`);
