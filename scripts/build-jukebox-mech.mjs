/**
 * Concept 1 Unified STRAIGHT-ON FRONT-ELEVATION Anatomy 3D VERTICAL PLAY MECHANISM Builder
 * Built strictly with wheresryan22/anatomy (commit 1482e84, MIT):
 *  - TRUE 90.0 deg SYMMETRIC FRONT ELEVATION (azimuth 90.0 deg, elevation 3.8 deg) matching
 *    the exact head-on architectural perspective of the entire jukebox cabinet!
 *  - FULL-HEIGHT HERO PROPORTIONS (Z = 0..112 filling >92% of the glass bay, ZERO dead headroom/floor void!):
 *    - Giant upright 45 RPM chrome strobe flywheel (r = 40.5) & grooved vinyl disc (r = 37.2) facing viewer
 *    - Proportional vertical-tracking counterbalanced S-curve chrome tonearm + rest stanchion
 *    - Tall 13-slot rear vertical vinyl magazine + ceiling-hugging twin chrome rails & live rotating brass leadscrew
 *    - Seamless floor deck extending far past the front sill (ZERO floating slab drop edge!)
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as k from '../tools/anatomy/kit/iso-kit.mjs';
import * as G from '../tools/anatomy/kit/lathe.mjs';
import * as TTube from '../tools/anatomy/kit/tube.mjs';
import * as A from '../tools/anatomy/kit/audit.mjs';
import { turning } from '../tools/anatomy/kit/turn-build.mjs';
import { turnScript } from '../tools/anatomy/scripts/inline-kit.mjs';
import {
  SLOT_COUNT,
  SLOT_SPACING,
  SLOT_X0,
  PLATTER_X,
  PLATTER_Y,
  PLATTER_Z,
  RACK_Y,
  RACK_DISC_Z,
  RAIL_Y,
  RAIL_UPPER_Z,
  RAIL_LOWER_Z,
  LEADSCREW_Y,
  LEADSCREW_Z,
  ARM_PIVOT_Y,
  ARM_PIVOT_Z,
  SWAP_DURATION,
  slotToX,
  evaluateMechanism,
} from './jukebox-motion.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DEST = join(ROOT, 'src/assets/jukebox-mech');

export const WIDTH = 640;
export const HEIGHT = 365;
// Pure symmetric head-on architectural front elevation (90.0 deg azimuth, 3.8 deg subtle eye-level elevation)
// Matches the exact straight-on perspective of the jukebox neon arch, cover drum, and CNC control console!
export const AZIMUTH = 90.0;
export const ELEVATION = 3.8;

const RAIL_L = -104;
const RAIL_R = 104;
const WALL_L = -156;
const WALL_R = 156;
// Floor extends far forward (+140) so front slab edge NEVER appears inside the viewing window!
const FLOOR_PLAN = { x: WALL_L, y: -92, w: WALL_R - WALL_L, d: 236, r: 0 };

// Tight hero framing envelope: width 212 x height 116 -> >93% vertical & horizontal chamber fill!
const ENVELOPE = [
  [RAIL_L - 2, -48, -2],
  [RAIL_R + 2, -48, -2],
  [RAIL_L - 2, 24, -2],
  [RAIL_R + 2, 24, -2],
  [RAIL_L - 2, -48, 114],
  [RAIL_R + 2, -48, 114],
  [RAIL_L - 2, 24, 114],
  [RAIL_R + 2, 24, 114],
];

export const P = k.fitProjection(ENVELOPE, WIDTH, HEIGHT, {
  pad: 0,
  azimuth: AZIMUTH,
  elevation: ELEVATION,
});

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const VERT = (x, y) => G.frameOf([x, y, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
const FRONT = (x, z) => G.frameOf([x, 0, z], [0, 1, 0], [1, 0, 0], [0, 0, -1]);
const frameOf = (o, a, u) => {
  const axis = G.unit3(a);
  const uu = u
    ? G.unit3(G.sub3(u, G.mul3(axis, G.dot3(u, axis))))
    : G.frameAlong(o, axis).u;
  return { o, a: axis, u: uu, v: G.cross3(axis, uu) };
};

const R = A.recorder(P);
const put = (item) =>
  R.put({
    ...item,
    shapes: (item.shapes || []).map((shape, idx) =>
      R.solid(
        Object.assign(shape, {
          name: shape.name ?? (idx ? `${item.name}#${idx + 1}` : item.name),
        })
      )
    ),
  });

// ============================================================
// 1. SEAMLESS CABINET CHAMBER FLOOR & HARNESS (layer: "back", strictly z <= 0!)
// ============================================================
function buildChamberInterior() {
  // Continuous brushed-steel deck floor extending straight past bottom sill (ZERO floating slab edge!)
  const floorPoly = [
    at([WALL_L, -90, 0]),
    at([WALL_R, -90, 0]),
    at([WALL_R, 144, 0]),
    at([WALL_L, 144, 0]),
  ];
  const floorSvg =
    `<path d="${k.pathOf(floorPoly, true)}" fill="url(#chamber-floor-grad)"/>` +
    L(k.lineOnTop([WALL_L + 4, -22], [WALL_R - 4, -22], 0, P), { tone: 'faint' }) +
    L(k.lineOnTop([WALL_L + 4, 24], [WALL_R - 4, 24], 0, P), { tone: 'faint' }) +
    // Soft Studio Ambient-Occlusion Cast Floor Shadows under Pedestal, Tonearm Stanchion, Lamp & Rack
    `<ellipse cx="${at([PLATTER_X, 13, 0])[0].toFixed(1)}" cy="${at([PLATTER_X, 13, 0])[1].toFixed(1)}" rx="108" ry="18" fill="rgba(3,7,14,0.58)"/>` +
    `<ellipse cx="${at([62, 16, 0])[0].toFixed(1)}" cy="${at([62, 16, 0])[1].toFixed(1)}" rx="46" ry="11" fill="rgba(3,7,14,0.52)"/>` +
    `<ellipse cx="${at([PLATTER_X - 52, 16, 0])[0].toFixed(1)}" cy="${at([PLATTER_X - 52, 16, 0])[1].toFixed(1)}" rx="18" ry="6" fill="rgba(3,7,14,0.48)"/>` +
    `<rect x="0" y="${(at([0, -48, 0])[1] - 10).toFixed(1)}" width="${WIDTH}" height="24" fill="rgba(2,6,14,0.48)"/>`;

  put({
    name: 'chamber.floor',
    layer: 'back',
    at: [0, 0, -3],
    svg: floorSvg,
    shapes: [A.slab(FLOOR_PLAN, -6, 6, { ground: true })],
  });

  // Shielded phono & motor power cables routed neatly across right deck into bulkhead
  const cableA = G.fillet(
    [
      [70, 16, 0.9],
      [88, 16, 0.9],
      [106, 16, 0.9],
    ],
    5
  );
  const cableB = G.fillet(
    [
      [6, 10, 0.9],
      [44, 10, 0.9],
      [106, 10, 0.9],
    ],
    5
  );
  for (const [name, route] of [
    ['chamber.cable.phono', cableA],
    ['chamber.cable.motor', cableB],
  ]) {
    const pieces = TTube.tubePieces(route, 1.0, P, {
      chunk: 14,
      rings: { pitch: 3.2, fade: [0.08, 0.45] },
    });
    put({
      name,
      layer: 'back',
      at: [72, 13, 0.9],
      svg: `<g data-mat="rubber">${pieces.map((pc) => TTube.tubeSvg(pc)).join('')}</g>`,
      shapes: [],
    });
  }
}

// ============================================================
// 2. FULL-HEIGHT REAR 13-SLOT VERTICAL VINYL MAGAZINE & CEILING RAILS (layer: "rack")
// ============================================================
const RACK_PALETTE = ['labelCyan', 'labelSilver', 'labelIndigo', 'labelChampagne'];

function buildWallMountedRackSvg() {
  const parts = [];

  // Brushed dark-aluminum rear chamber bulkhead wall spanning full height
  const backWall = [
    at([WALL_L, -84, 0]),
    at([WALL_R, -84, 0]),
    at([WALL_R, -84, 168]),
    at([WALL_L, -84, 168]),
  ];
  parts.push(
    `<path d="${k.pathOf(backWall, true)}" fill="url(#chamber-back-grad)"/>`
  );

  // Symmetric Left & Right brushed-steel inner bulkhead pilasters where rails bolt into cabinet!
  const leftOuter = [
    at([WALL_L, 120, 0]),
    at([RAIL_L - 1, 120, 0]),
    at([RAIL_L - 1, 120, 168]),
    at([WALL_L, 120, 168]),
  ];
  const rightOuter = [
    at([RAIL_R + 1, 120, 0]),
    at([WALL_R, 120, 0]),
    at([WALL_R, 120, 168]),
    at([RAIL_R + 1, 120, 168]),
  ];
  const leftCheek = [
    at([RAIL_L - 1, 120, 0]),
    at([RAIL_L - 1, -84, 0]),
    at([RAIL_L - 1, -84, 168]),
    at([RAIL_L - 1, 120, 168]),
  ];
  const rightCheek = [
    at([RAIL_R + 1, 120, 0]),
    at([RAIL_R + 1, -84, 0]),
    at([RAIL_R + 1, -84, 168]),
    at([RAIL_R + 1, 120, 168]),
  ];
  parts.push(
    `<path d="${k.pathOf(leftOuter, true)}" fill="url(#chamber-side-grad)"/>` +
      `<path d="${k.pathOf(rightOuter, true)}" fill="url(#chamber-side-grad)"/>` +
      `<path d="${k.pathOf(leftCheek, true)}" fill="url(#chamber-side-grad)" stroke="rgba(165,192,224,0.28)" stroke-width="0.8"/>` +
      `<path d="${k.pathOf(rightCheek, true)}" fill="url(#chamber-side-grad)" stroke="rgba(165,192,224,0.28)" stroke-width="0.8"/>`
  );

  // Rear slotted steel magazine cradle bed bolted flush to deck (z = 0..11)
  const cradle = { x: -98, y: -76, w: 196, d: 44, r: 2 };
  parts.push(
    `<g data-mat="gunmetal">${S(k.slabOf(cradle, 0, 11, P, 4, 0.5), {
      tone: 'mid',
      inner: L(k.sideSeam(cradle, 5.5, P, 4), { tone: 'faint' }),
    })}</g>`
  );

  // Upper rear steel rack tie-bar spanning pilaster-to-pilaster
  const tieF = frameOf([RAIL_L, -66, 66], [1, 0, 0], [0, 0, 1]);
  parts.push(
    `<g data-mat="steel">${S(G.solidOf([[0, 2.2], [RAIL_R - RAIL_L, 2.2]], tieF, P), { tone: 'mid' })}</g>`
  );

  // 14 vertical steel divider fins + 13 tall vertical edge-on 45 RPM vinyl records (radius 32!)
  for (let i = 0; i < SLOT_COUNT; i++) {
    const divX = SLOT_X0 - SLOT_SPACING / 2 + i * SLOT_SPACING;
    parts.push(
      `<g data-mat="steel">${S(
        k.slabOf({ x: divX - 0.65, y: -70, w: 1.3, d: 34, r: 0.3 }, 11, 22, P, 2, 0.15),
        { tone: 'lo' }
      )}</g>`
    );

    const sx = slotToX(i);
    const discF = frameOf([sx, RACK_Y, RACK_DISC_Z], [1, 0, 0], [0, 1, 0]);
    const labelMat = RACK_PALETTE[i % RACK_PALETTE.length];
    const vinylSvg = S(G.disc(-2.1, 2.1, 32.0, discF, P), { tone: 'mid', crease: 'lo' });
    const labelSvg = S(G.disc(-2.45, 2.45, 13.0, discF, P), { tone: 'hi' });
    const hubSvg = S(G.disc(-2.7, 2.7, 3.2, discF, P), { tone: 'lo' });

    parts.push(
      `<g class="rack-disc" data-rack-slot="${i}">` +
        `<g data-mat="gunmetal">${vinylSvg}</g>` +
        `<g data-mat="${labelMat}">${labelSvg}</g>` +
        `<g data-mat="brass">${hubSvg}</g>` +
        `</g>`
    );
  }
  const lastDivX = SLOT_X0 - SLOT_SPACING / 2 + SLOT_COUNT * SLOT_SPACING;
  parts.push(
    `<g data-mat="steel">${S(
      k.slabOf({ x: lastDivX - 0.65, y: -70, w: 1.3, d: 34, r: 0.3 }, 11, 22, P, 2, 0.15),
      { tone: 'lo' }
    )}</g>`
  );

  // Ceiling-hugging Wall-to-Wall Twin Chrome Guide Rails bolted directly into Left & Right pilasters
  const railSpan = RAIL_R - RAIL_L;
  for (const [rz, rad] of [
    [RAIL_LOWER_Z, 2.2],
    [RAIL_UPPER_Z, 2.2],
  ]) {
    const rf = frameOf([RAIL_L, RAIL_Y, rz], [1, 0, 0], [0, 0, 1]);
    parts.push(
      `<g data-mat="brass">${S(G.disc(-3.5, 3.2, rad + 2.4, rf, P), { tone: 'hi' })}</g>` +
        `<g data-mat="chrome">${S(G.solidOf([[3.2, rad], [railSpan - 3.2, rad]], rf, P), { tone: 'hi' })}</g>` +
        `<g data-mat="brass">${S(G.disc(railSpan - 3.2, railSpan + 3.5, rad + 2.4, rf, P), { tone: 'hi' })}</g>`
    );
  }

  // Brass wall pillow-block bearings for live rotating leadscrew
  const lsF = frameOf([RAIL_L, LEADSCREW_Y, LEADSCREW_Z], [1, 0, 0], [0, 0, 1]);
  parts.push(
    `<g data-mat="brass">${S(G.disc(-3.5, 4.0, 4.2, lsF, P), { tone: 'hi' })}</g>` +
      `<g data-mat="brass">${S(G.disc(railSpan - 4.0, railSpan + 3.5, 4.2, lsF, P), { tone: 'hi' })}</g>`
  );

  const defs = `<defs>
    <linearGradient id="chamber-back-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#172231"/>
      <stop offset="50%" stop-color="#243347"/>
      <stop offset="100%" stop-color="#131c28"/>
    </linearGradient>
    <linearGradient id="chamber-floor-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#4e5f75"/>
      <stop offset="45%" stop-color="#3c4b5f"/>
      <stop offset="100%" stop-color="#273344"/>
    </linearGradient>
    <linearGradient id="chamber-side-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4e5e73"/>
      <stop offset="50%" stop-color="#2e3b4e"/>
      <stop offset="100%" stop-color="#1b2535"/>
    </linearGradient>
  </defs>`;

  return `<svg class="iso-svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}${parts.join('')}</svg>`;
}

// ============================================================
// 3. LIVE 3D VERTICAL PLAY MECHANISM (Anatomy `turning()`, `strict: true`!)
// ============================================================
export function buildJukeboxModel() {
  buildChamberInterior();

  const T = turning(P, { recorder: R });

  // 1. GIANT UPRIGHT VERTICAL 45 RPM TURNTABLE rotating clockwise around +Y directly facing the viewer!
  const turntable = T.group('turntable', {
    hinge: { point: [PLATTER_X, PLATTER_Y, PLATTER_Z], axis: [0, 1, 0], range: [-3600, 3600] },
  });
  const carriage = T.group('carriage', {
    slide: { direction: [1, 0, 0], travel: (SLOT_COUNT - 1) * SLOT_SPACING },
  });
  const leadscrew = T.group('leadscrew', {
    hinge: { point: [0, LEADSCREW_Y, LEADSCREW_Z], axis: [1, 0, 0], range: [-3600, 3600] },
  });
  const arm = T.group('arm', {
    parent: carriage,
    hinge: { point: [SLOT_X0, ARM_PIVOT_Y, ARM_PIVOT_Z], axis: [1, 0, 0], range: [-38, 56] },
  });
  const jawL = T.group('jawL', {
    parent: arm,
    hinge: { point: [SLOT_X0 - 4.2, ARM_PIVOT_Y, ARM_PIVOT_Z - 14.5], axis: [0, 1, 0], range: [-24, 24] },
  });
  const jawR = T.group('jawR', {
    parent: arm,
    hinge: { point: [SLOT_X0 + 4.2, ARM_PIVOT_Y, ARM_PIVOT_Z - 14.5], axis: [0, 1, 0], range: [-24, 24] },
  });
  const carryDisc = T.group('carryDisc', {
    free: { origin: [PLATTER_X, PLATTER_Y, PLATTER_Z] },
  });

  // Proportional Vertical-Tracking Counterbalanced S-Curve Chrome Tonearm (pedestal at [62, 16, 24]!)
  const TX = 62;
  const TY = 16;
  const TZ = 24;
  // Reaches cleanly up-left from [62, 22, 24] onto outer groove of giant 37.2-radius vinyl at [+15, 22, 56]!
  const armDir = G.unit3([-47, 0, 32]);
  const liftAxis = G.unit3([armDir[2], 0, -armDir[0]]);

  const tonearmSweep = T.group('tonearmSweep', {
    hinge: { point: [TX, TY, TZ], axis: [0, 1, 0], range: [-24, 64] },
  });
  const tonearmLift = T.group('tonearmLift', {
    parent: tonearmSweep,
    hinge: { point: [TX, TY + 5.6, TZ], axis: liftAxis, range: [-20, 8] },
  });

  const mechLayer = T.layer('mech');
  T.stack(['back', 'mech']);

  // High-contrast GIANT UPRIGHT 45 RPM spinning vinyl face graphic (radius 37.2!)
  const ringPath = (r, steps = 72) =>
    Array.from({ length: steps }, (_, i) => {
      const a = (i / steps) * Math.PI * 2;
      return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
    }).join('') + 'Z';

  const wedgePath = (r, a0, a1, steps = 28) => {
    const pts = ['M0 0'];
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      pts.push(`L${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`);
    }
    return pts.join('') + 'Z';
  };

  // Official COVER Corp Prism Play-Triangle Mark (top arch) + Official Geometric COVER Wordmark (bottom arch)
  // Exact paths sourced directly from public/brand/cover-logo.svg!
  const vinylFaceSvg = [
    `<path class="iso-line" data-tone="faint" d="${ringPath(34.6, 68)}"/>`,
    `<path class="iso-line" data-tone="faint" d="${ringPath(30.0, 64)}"/>`,
    `<path class="iso-line" data-tone="faint" d="${ringPath(25.4, 60)}"/>`,
    `<path class="iso-line" data-tone="faint" d="${ringPath(20.8, 56)}"/>`,
    `<path class="iso-line" data-tone="lo" d="${ringPath(16.0, 52)}"/>`,
    `<path class="vinyl-sheen" d="${wedgePath(36.2, -0.34, 0.24, 14)}"/>`,
    `<path class="vinyl-sheen" d="${wedgePath(36.2, Math.PI - 0.34, Math.PI + 0.24, 14)}"/>`,
    // Collector's White/Ice-Silver Official COVER Label Base + Outer Brand Ring
    `<path class="vinyl-label-ring" d="${ringPath(15.6, 56)}"/>`,
    `<path class="vinyl-label-core" d="${ringPath(14.1, 56)}"/>`,
    `<path class="vinyl-strobe-bar-outer" d="M18.6 -1.3L34.2 -1.3L34.2 1.3L18.6 1.3Z"/>`,
    // Official COVER Corp Prism Mark centered above brass spindle (y = -13.0 .. -5.85)
    `<g transform="translate(-3.8, -13.0) scale(0.168)">` +
      `<path class="vinyl-cover-prism" d="M42.06,15.486,9.38.522A5.657,5.657,0,0,0,3.96.914L2.588,1.8A5.657,5.657,0,0,0,0,6.549V35.925a5.657,5.657,0,0,0,2.585,4.751l1.66,1.077a5.657,5.657,0,0,0,5.511.354L42.121,26.635a5.657,5.657,0,0,0,3.216-4.966l.023-.905A5.657,5.657,0,0,0,42.06,15.486ZM7.337,36.676l-1.4-.905V5.48L39.992,21.071Z"/>` +
      `<path class="vinyl-cover-facet" d="M42.063,15.486,9.379.522A5.657,5.657,0,0,0,3.963.914L2.588,1.8A5.657,5.657,0,0,0,1.063,3.247L45.026,23.378a5.646,5.646,0,0,0,.309-1.709l.023-.905a5.657,5.657,0,0,0-3.3-5.278Z"/>` +
    `</g>`,
    // Official COVER Corp Geometric Wordmark (C O V E R) centered below brass spindle (y = +6.4 .. +9.6)
    `<g transform="translate(-9.2, 5.2) scale(0.132)">` +
      `<path class="vinyl-cover-word" d="M836.226,84.5a12.147,12.147,0,1,1-12.068,12.134A12.079,12.079,0,0,1,836.226,84.5Zm0,20.841a8.742,8.742,0,1,0-8.711-8.711A8.738,8.738,0,0,0,836.226,105.341Z" transform="translate(-792.92 -74.941)"/>` +
      `<path class="vinyl-cover-word" d="M1632.36,88.109a.637.637,0,0,1,.638-.639h9.143a7.252,7.252,0,0,1,7.327,7.194,7.459,7.459,0,0,1-4.978,6.823l4.606,8.539a.636.636,0,0,1-.573.974h-2.618a.622.622,0,0,1-.539-.3l-4.47-8.908h-5.072v8.572a.661.661,0,0,1-.638.638H1633a.637.637,0,0,1-.638-.638Zm9.512,10.789a4.175,4.175,0,0,0,4.1-4.168,4.12,4.12,0,0,0-4.1-4h-5.983V98.9Z" transform="translate(-1509.69 -77.576)"/>` +
      `<path class="vinyl-cover-word" d="M1131.588,87.47H1129.2a.618.618,0,0,0-.566.37l-7.4,16.639h-.2l-7.4-16.639a.657.657,0,0,0-.566-.37h-2.387a.594.594,0,0,0-.571.874l10.253,22.626c0,.011.016.021.022.033h1.433c.007-.011.017-.021.023-.033l10.32-22.626A.6.6,0,0,0,1131.588,87.47Z" transform="translate(-1046.466 -77.576)"/>` +
      `<path class="vinyl-cover-word" d="M556.481,101.422a8.72,8.72,0,0,1-16-4.788,8.691,8.691,0,0,1,15.7-5.225l3.108-1.485a12.078,12.078,0,1,0,.3,12.922Z" transform="translate(-538.355 -74.941)"/>` +
      `<path class="vinyl-cover-word" d="M1407.558,90.63a.638.638,0,0,0,.639-.639V88.109a.638.638,0,0,0-.639-.639h-13.45a.637.637,0,0,0-.638.639v22.253a.637.637,0,0,0,.638.638h13.45a.638.638,0,0,0,.639-.638v-1.85a.638.638,0,0,0-.639-.638H1397v-7.221h8.908a.639.639,0,0,0,.639-.639V98.126a.662.662,0,0,0-.639-.638H1397V90.63Z" transform="translate(-1297.826 -77.576)"/>` +
    `</g>`,
  ].join('');

  // --- 3A. VERTICAL DRIVE PEDESTAL + GIANT UPRIGHT 45 RPM CHROME STROBE FLYWHEEL & VINYL! ---
  const PF = FRONT(PLATTER_X, PLATTER_Z);

  T.prism({
    name: 'turntable.floorBase',
    layer: mechLayer,
    plan: { x: PLATTER_X - 28, y: 6.5, w: 56, d: 13.5, r: 2.4 },
    z: 0,
    h: 3.8,
    bevel: 0.45,
    tone: 'mid',
    material: 'steel',
  });
  T.prism({
    name: 'turntable.motorTower',
    layer: mechLayer,
    plan: { x: PLATTER_X - 13, y: 6.5, w: 26, d: 3.2, r: 1.1 },
    z: 3.8,
    h: 44.0,
    bevel: 0.35,
    tone: 'mid',
    material: 'gunmetal',
  });
  T.round({
    name: 'turntable.motorDrum',
    layer: mechLayer,
    F: PF,
    s0: 9.7,
    s1: 12.2,
    r: 15.0,
    tone: 'mid',
    material: 'brass',
  });

  // Giant Upright Spinning Chrome Strobe Flywheel Platter (r = 40.5, 72 perimeter strobe timing ribs!)
  T.round({
    name: 'platter.skirt',
    group: turntable,
    layer: mechLayer,
    F: PF,
    s0: 12.4,
    s1: 15.6,
    r: 40.5,
    tone: 'hi',
    crease: 'lo',
    material: 'chrome',
    details: {
      ribs: { s0: 12.8, s1: 15.2, count: 72, fade: [0.04, 0.45], seams: true, tone: 'lo' },
    },
  });
  T.round({
    name: 'platter.bevel',
    group: turntable,
    layer: mechLayer,
    F: PF,
    s0: 15.6,
    s1: 16.5,
    r: [40.5, 38.4],
    tone: 'hi',
    material: 'steel',
  });
  // Seated GIANT Upright Spinning 45 RPM Vinyl Disc (r = 37.2!)
  const seatedVinyl = T.round({
    name: 'platter.vinyl',
    group: turntable,
    layer: mechLayer,
    F: PF,
    s0: 16.5,
    s1: 18.5,
    r: 37.2,
    tone: 'hi',
    crease: 'lo',
    material: 'gunmetal',
  });
  T.plane({
    part: seatedVinyl,
    o: [PLATTER_X, 18.58, PLATTER_Z],
    u: [1, 0, 0],
    v: [0, 0, -1],
    normal: [0, 1, 0],
    svg: vinylFaceSvg,
    fade: [0.02, 0.18],
  });
  // Knurled Brass 45 RPM Magnetic Locking Clamp Puck + Chrome Center Spindle
  T.round({
    name: 'platter.spindleClamp',
    group: turntable,
    layer: mechLayer,
    F: PF,
    s0: 18.5,
    s1: 21.0,
    r: [5.4, 4.0],
    tone: 'hi',
    material: 'brass',
    details: { ribs: { s0: 18.8, s1: 20.6, count: 20, fade: [0.06, 0.45], seams: true, tone: 'lo' } },
  });
  T.round({
    name: 'platter.spindlePin',
    group: turntable,
    layer: mechLayer,
    F: PF,
    s0: 21.0,
    s1: 24.0,
    r: 1.8,
    ends: ['flat', 'dome'],
    tone: 'hi',
    material: 'chrome',
  });

  // Glowing Cyan Optical Strobe-Speed Lamp Post bolted flush on floor at bottom-left of giant platter
  const lampX = PLATTER_X - 52;
  const lampY = 16;
  T.round({
    name: 'strobe.base',
    layer: mechLayer,
    F: VERT(lampX, lampY),
    s0: 0,
    s1: 8.5,
    r: 5.0,
    tone: 'mid',
    material: 'steel',
  });
  T.round({
    name: 'strobe.lens',
    layer: mechLayer,
    F: VERT(lampX, lampY),
    s0: 8.5,
    s1: 12.2,
    r: 3.8,
    tone: 'hi',
    lit: true,
    material: 'copper',
  });

  // --- 3B. LIVE ROTATING BRASS LEADSCREW ---
  const lsSpan = RAIL_R - RAIL_L - 8;
  T.round({
    name: 'rail.leadscrew',
    group: leadscrew,
    layer: mechLayer,
    F: frameOf([RAIL_L + 4, LEADSCREW_Y, LEADSCREW_Z], [1, 0, 0], [0, 0, 1]),
    s0: 0,
    s1: lsSpan,
    r: 1.8,
    tone: 'hi',
    material: 'brass',
    details: {
      ribs: { s0: 4, s1: lsSpan - 4, count: 16, twist: 0.45, fade: [0.06, 0.45], seams: true, tone: 'lo' },
    },
  });

  // --- 3C. LIVE FLYING GIANT VERTICAL 45 RPM VINYL DISC ---
  const carryBody = T.round({
    name: 'carry.disc',
    group: carryDisc,
    layer: mechLayer,
    F: PF,
    s0: 16.5,
    s1: 18.5,
    r: 36.2,
    tone: 'hi',
    crease: 'lo',
    material: 'gunmetal',
  });
  T.plane({
    part: carryBody,
    o: [PLATTER_X, 18.58, PLATTER_Z],
    u: [1, 0, 0],
    v: [0, 0, -1],
    normal: [0, 1, 0],
    svg: vinylFaceSvg,
    fade: [0.02, 0.18],
  });

  // --- 3D. CEILING-HUGGING WALL-RAIL CARRIAGE SLED & ARTICULATED RIM-GRIPPER ARM ---
  const CX = SLOT_X0;
  for (const [bx, bz, tag] of [
    [CX - 9.0, RAIL_UPPER_Z, 'UL'],
    [CX + 9.0, RAIL_UPPER_Z, 'UR'],
    [CX - 9.0, RAIL_LOWER_Z, 'LL'],
    [CX + 9.0, RAIL_LOWER_Z, 'LR'],
  ]) {
    T.round({
      name: `carriage.bushing.${tag}`,
      group: carriage,
      layer: mechLayer,
      F: frameOf([bx, RAIL_Y, bz], [1, 0, 0], [0, 0, 1]),
      s0: -2.6,
      s1: 2.6,
      r: 3.6,
      tone: 'hi',
      material: 'brass',
      details: { seams: [-1.3, 1.3] },
    });
  }
  T.prism({
    name: 'carriage.bridge',
    group: carriage,
    layer: mechLayer,
    plan: { x: CX - 11.2, y: RAIL_Y + 3.6, w: 22.4, d: 5.0, r: 1.3 },
    z: RAIL_LOWER_Z - 3.0,
    h: RAIL_UPPER_Z - RAIL_LOWER_Z + 6.0,
    steps: 4,
    bevel: 0.45,
    tone: 'hi',
    crease: 'lo',
    material: 'steel',
    details: { seams: [ARM_PIVOT_Z] },
  });
  T.prism({
    name: 'carriage.led',
    group: carriage,
    layer: mechLayer,
    plan: { x: CX - 4.6, y: RAIL_Y + 4.2, w: 9.2, d: 3.4, r: 0.7 },
    z: RAIL_UPPER_Z + 3.0,
    h: 2.4,
    bevel: 0.25,
    tone: 'hi',
    lit: true,
    material: 'copper',
  });

  // Overhead transfer gripper arm
  T.round({
    name: 'arm.trunnion',
    group: arm,
    layer: mechLayer,
    F: frameOf([CX, ARM_PIVOT_Y, ARM_PIVOT_Z], [1, 0, 0], [0, 0, 1]),
    s0: -5.8,
    s1: 5.8,
    r: 3.2,
    tone: 'hi',
    material: 'brass',
    details: { ribs: { s0: -5.0, s1: 5.0, count: 18, fade: [0.08, 0.45], seams: true, tone: 'lo' } },
  });
  for (const [sx, side] of [
    [CX - 3.4, 'L'],
    [CX + 3.4, 'R'],
  ]) {
    T.round({
      name: `arm.strutTop.${side}`,
      group: arm,
      layer: mechLayer,
      F: VERT(sx, ARM_PIVOT_Y),
      s0: ARM_PIVOT_Z - 8.2,
      s1: ARM_PIVOT_Z - 3.2,
      r: 1.3,
      tone: 'hi',
      material: 'chrome',
    });
    T.round({
      name: `arm.strutBot.${side}`,
      group: arm,
      layer: mechLayer,
      F: VERT(sx, ARM_PIVOT_Y),
      s0: ARM_PIVOT_Z - 13.0,
      s1: ARM_PIVOT_Z - 10.2,
      r: 1.3,
      tone: 'hi',
      material: 'chrome',
    });
  }
  T.prism({
    name: 'arm.actuator',
    group: arm,
    layer: mechLayer,
    plan: { x: CX - 5.0, y: ARM_PIVOT_Y - 2.0, w: 10.0, d: 4.0, r: 0.8 },
    z: ARM_PIVOT_Z - 10.2,
    h: 2.0,
    bevel: 0.25,
    tone: 'mid',
    material: 'gunmetal',
  });
  T.prism({
    name: 'arm.wrist',
    group: arm,
    layer: mechLayer,
    plan: { x: CX - 5.8, y: ARM_PIVOT_Y - 2.3, w: 11.6, d: 4.6, r: 0.9 },
    z: ARM_PIVOT_Z - 15.6,
    h: 2.6,
    bevel: 0.3,
    tone: 'hi',
    material: 'brass',
  });
  T.prism({
    name: 'arm.jawL',
    group: jawL,
    layer: mechLayer,
    plan: { x: CX - 5.4, y: ARM_PIVOT_Y - 1.9, w: 2.3, d: 3.8, r: 0.6 },
    z: ARM_PIVOT_Z - 22.8,
    h: 7.0,
    bevel: 0.3,
    tone: 'hi',
    material: 'chrome',
  });
  T.prism({
    name: 'arm.jawR',
    group: jawR,
    layer: mechLayer,
    plan: { x: CX + 3.1, y: ARM_PIVOT_Y - 1.9, w: 2.3, d: 3.8, r: 0.6 },
    z: ARM_PIVOT_Z - 22.8,
    h: 7.0,
    bevel: 0.3,
    tone: 'hi',
    material: 'chrome',
  });

  // --- 3E. PROPORTIONAL VERTICAL-TRACKING COUNTERBALANCED CHROME TONEARM ---
  T.round({
    name: 'tonearm.pedestalFlange',
    layer: mechLayer,
    F: VERT(TX, TY),
    s0: 0,
    s1: 3.4,
    r: 12.2,
    tone: 'mid',
    material: 'steel',
    details: { bolts: [{ s: 3.4, r: 9.8, count: 6, size: 0.55, tone: 'hi' }] },
  });
  T.round({
    name: 'tonearm.pedestalBarrel',
    layer: mechLayer,
    F: VERT(TX, TY),
    s0: 3.4,
    s1: 16.5,
    r: 8.6,
    tone: 'mid',
    material: 'gunmetal',
    details: { ribs: { s0: 4.2, s1: 15.6, count: 30, fade: [0.08, 0.45], seams: true, tone: 'lo' } },
  });
  T.round({
    name: 'tonearm.pedestalCollar',
    layer: mechLayer,
    F: VERT(TX, TY),
    s0: 16.5,
    s1: 19.6,
    r: 7.2,
    tone: 'hi',
    material: 'brass',
  });
  T.prism({
    name: 'tonearm.stanchionHead',
    layer: mechLayer,
    plan: { x: TX - 5.2, y: TY - 4.6, w: 10.4, d: 9.2, r: 2.0 },
    z: 19.6,
    h: 9.2,
    bevel: 0.45,
    tone: 'mid',
    material: 'steel',
  });

  // Upright Chrome Tonearm Park Rest Stanchion at [79, 22]
  const RX = 79;
  const RY = 22.0;
  T.round({
    name: 'tonearm.restBase',
    layer: mechLayer,
    F: VERT(RX, RY),
    s0: 0,
    s1: 2.4,
    r: 3.8,
    tone: 'mid',
    material: 'chrome',
  });
  T.round({
    name: 'tonearm.restStem',
    layer: mechLayer,
    F: VERT(RX, RY),
    s0: 2.4,
    s1: 52.0,
    r: 1.5,
    tone: 'hi',
    material: 'chrome',
  });
  T.prism({
    name: 'tonearm.restFork',
    layer: mechLayer,
    plan: { x: RX - 5.2, y: RY - 1.6, w: 7.2, d: 3.2, r: 0.8 },
    z: 52.0,
    h: 2.8,
    bevel: 0.25,
    tone: 'hi',
    material: 'brass',
  });

  // Rotating Front Gimbal Turret Hub
  T.round({
    name: 'tonearm.gimbalDrum',
    group: tonearmSweep,
    layer: mechLayer,
    F: FRONT(TX, TZ),
    s0: TY + 4.6,
    s1: TY + 7.8,
    r: 5.2,
    tone: 'hi',
    material: 'chrome',
  });

  const armF = frameOf([TX, TY + 6.0, TZ], armDir, [0, 1, 0]);

  T.round({
    name: 'tonearm.counterweight',
    group: tonearmLift,
    layer: mechLayer,
    F: armF,
    s0: -16.5,
    s1: -7.8,
    r: 5.2,
    tone: 'hi',
    material: 'brass',
    details: { ribs: { s0: -15.6, s1: -8.6, count: 24, fade: [0.08, 0.48], seams: true, tone: 'lo' } },
  });
  T.round({
    name: 'tonearm.rearStub',
    group: tonearmLift,
    layer: mechLayer,
    F: armF,
    s0: -7.8,
    s1: -5.0,
    r: 1.7,
    tone: 'hi',
    material: 'chrome',
  });
  T.round({
    name: 'tonearm.tube',
    group: tonearmLift,
    layer: mechLayer,
    F: armF,
    s0: 5.0,
    s1: 48.0,
    r: [1.85, 1.35],
    tone: 'hi',
    material: 'chrome',
    details: { seams: [20, 35] },
  });
  T.round({
    name: 'tonearm.collar',
    group: tonearmLift,
    layer: mechLayer,
    F: armF,
    s0: 48.0,
    s1: 50.6,
    r: 2.2,
    tone: 'hi',
    material: 'brass',
  });
  T.prism({
    name: 'tonearm.headshell',
    group: tonearmLift,
    layer: mechLayer,
    F: armF,
    polygon: [
      [-1.7, -2.8],
      [2.1, -2.8],
      [2.1, 2.8],
      [-1.7, 2.8],
    ],
    s0: 50.6,
    s1: 59.0,
    bevel: 0.35,
    tone: 'hi',
    material: 'gunmetal',
  });
  T.prism({
    name: 'tonearm.stylus',
    group: tonearmLift,
    layer: mechLayer,
    F: armF,
    polygon: [
      [-3.5, -1.3],
      [-1.7, -1.3],
      [-1.7, 1.3],
      [-3.5, 1.3],
    ],
    s0: 54.0,
    s1: 57.8,
    bevel: 0.25,
    tone: 'hi',
    lit: true,
    material: 'copper',
  });

  // Sample all reachable poses for Anatomy's strict separating-plane solver
  const poses = () => {
    const out = [];
    for (let deg = 0; deg < 360; deg += 15) {
      out.push(evaluateMechanism({ platterDeg: deg, playing: true, tonearmEngage: 1, activeSlot: 6 }).pose);
      out.push(evaluateMechanism({ platterDeg: deg, playing: false, tonearmEngage: 0, activeSlot: 6 }).pose);
    }
    for (const [prevSlot, nextSlot] of [
      [6, 1],
      [1, 11],
      [11, 3],
      [3, 9],
    ]) {
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * SWAP_DURATION;
        out.push(
          evaluateMechanism({
            platterDeg: i * 10,
            playing: false,
            activeSlot: nextSlot,
            prevSlot,
            swapTime: t,
          }).pose
        );
      }
    }
    return out;
  };

  A.settle(R, P);
  const out = T.build({ statics: R.items, poses, strict: true });

  const backItems = R.items
    .filter((it) => it.layer === 'back')
    .sort((a, b) => (a.key ?? 0) - (b.key ?? 0));
  const backSvg = `<svg class="iso-svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${backItems
    .map((it) => it.svg)
    .join('')}</svg>`;
  const rackSvg = buildWallMountedRackSvg();
  const mechSvg = out
    .layerSvg('mech', { width: WIDTH, height: HEIGHT })
    .replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');

  return { out, backSvg, rackSvg, mechSvg };
}

// ============================================================
// 4. PALETTE A: HIGH-CONTRAST STUDIO-LIT METALLIC RAMPS (Deep Specular Depth, Refined Bevel Strokes!)
// ============================================================
const CUSTOM_MATS = {
  chamberFloor: ['#364559', '#677a94', '#161f2c', '#253244', '#394a61', '#5a6e89', '#111a27'],
  gunmetal: ['#121926', '#334560', '#060a11', '#0c121d', '#172233', '#293952', '#5c7291'],
  steel: ['#9db0c7', '#eef5fc', '#3b4a60', '#5e728c', '#889db8', '#c6d5e7', '#182436'],
  chrome: ['#e4eef9', '#ffffff', '#2e4159', '#7d96b6', '#d8e6f6', '#ffffff', '#152030'],
  // High-contrast Studio-Lit Muted Champagne Titanium (crisp bright top catchlight + deep bronze shadow!)
  brass: ['#baa47c', '#f5ebd3', '#493e2b', '#6e5e44', '#9e8b67', '#dbcba7', '#241d12'],
  rubber: ['#0d121a', '#242f40', '#04070b', '#090d14', '#121924', '#1f2939', '#495b73'],
  copper: ['#22c0ef', '#9cf4ff', '#064e6c', '#0b78a4', '#1aa8da', '#5ee0ff', '#042536'],
  labelCyan: ['#22c0ef', '#9cf4ff', '#064e6c', '#0b78a4', '#1aa8da', '#5ee0ff', '#042536'],
  labelSilver: ['#b8c8db', '#f5f9ff', '#425268', '#687d98', '#96abc4', '#dae6f4', '#1a2636'],
  labelIndigo: ['#4f6bff', '#b3c0ff', '#1a256b', '#2b3da3', '#4358d6', '#7b92ff', '#101845'],
  labelChampagne: ['#c4b18c', '#f4ebd6', '#4d422f', '#746449', '#a39170', '#dfd1b3', '#241d12'],
};

function matRule(matName, ramp) {
  const [face, top, s0, s1, s2, s3, ink] = ramp;
  return `.iso.jukebox-mech [data-mat="${matName}"]{--anatomy-paper:${face};--anatomy-face:${face};--anatomy-top:${top};--anatomy-shade-0:${s0};--anatomy-shade-1:${s1};--anatomy-shade-2:${s2};--anatomy-shade-3:${s3};--anatomy-hi:${ink};--anatomy-mid:${ink};--anatomy-lo:${ink};--anatomy-faint:${ink};--anatomy-dot:${ink};--anatomy-lit:${top};--anatomy-lit-top:${top};--anatomy-lit-shade:${s3};--mat-body:${face};--mat-shine:${top};--mat-shade:${s0};--mat-edge:${ink};}`;
}

function buildCss(out) {
  const slotHideRules = Array.from(
    { length: SLOT_COUNT },
    (_, i) =>
      `.jukebox-mech[data-empty-slot="${i}"] [data-rack-slot="${i}"]{opacity:0;pointer-events:none}`
  ).join('\n');

  return `/* Generated by scripts/build-jukebox-mech.mjs (Concept 1 Full-Height Straight-On Vertical Play) */
${k.ISO_CSS}
${out.css}
.iso.jukebox-mech{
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
  --anatomy-halo: rgba(2, 6, 16, 0.55);
  position: relative;
  width: 100%;
  height: 100%;
  isolation: isolate;
}
.iso.jukebox-mech[data-brand="stars"]{
  --anatomy-lit: #60a5fa;
  --anatomy-lit-top: #bfdbfe;
  --anatomy-lit-shade: #2563eb;
}
.iso.jukebox-mech .iso-svg{
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  overflow: hidden;
}
/* 3D Chamber Depth Separation: Cast studio drop-shadow from foreground moving mechanism onto rear vinyl rack! */
.iso.jukebox-mech svg.iso-svg:nth-of-type(3){
  filter: drop-shadow(0 6px 8px rgba(2, 6, 15, 0.72));
}
/* Refine schematic ink lines into realistic machined bevel seams */
.iso.jukebox-mech .iso-out,
.iso.jukebox-mech .iso-crease{
  stroke-opacity: 0.72;
}
${Object.entries(CUSTOM_MATS).map(([m, r]) => matRule(m, r)).join('\n')}
.iso.jukebox-mech[data-brand="stars"] [data-mat="copper"],
.iso.jukebox-mech[data-brand="stars"] [data-mat="labelCyan"]{
  ${matRule('__tmp__', CUSTOM_MATS.labelIndigo).replace(/^[^{]+\{/, '').replace(/\}$/, '')}
}
.iso.jukebox-mech .vinyl-sheen{
  fill: rgba(205, 234, 255, 0.24);
  stroke: none;
}
.iso.jukebox-mech .vinyl-label-ring{
  fill: #27c7ff;
  stroke: #082f49;
  stroke-width: 0.45;
}
.iso.jukebox-mech[data-brand="stars"] .vinyl-label-ring{
  fill: #4f6bff;
  stroke: #172554;
}
.iso.jukebox-mech .vinyl-label-core{
  fill: #f3f9ff;
  stroke: #0284c7;
  stroke-width: 0.3;
}
.iso.jukebox-mech .vinyl-cover-prism{
  fill: #38bce8;
  stroke: none;
}
.iso.jukebox-mech .vinyl-cover-facet{
  fill: #2c6be0;
  stroke: none;
}
.iso.jukebox-mech .vinyl-cover-word{
  fill: #0c1b33;
  stroke: none;
}
.iso.jukebox-mech .vinyl-strobe-bar-outer{
  fill: rgba(56, 226, 255, 0.72);
  stroke: none;
}
.iso.jukebox-mech[data-brand="stars"] .vinyl-strobe-bar-outer{
  fill: rgba(96, 165, 250, 0.8);
}
.jukebox-mech[data-carrying="false"] [data-name="carry.disc"]{
  display: none;
}
.jukebox-mech[data-platter-loaded="false"] [data-name="platter.vinyl"]{
  display: none;
}
.jukebox-mech .rack-disc{
  transition: opacity 85ms ease-out;
}
${slotHideRules}
`;
}

// ============================================================
// 5. EMIT VITE PRODUCTION ASSETS
// ============================================================
const model = buildJukeboxModel();
const css = buildCss(model.out);
const license = readFileSync(join(ROOT, 'tools/anatomy/LICENSE'), 'utf8');

mkdirSync(DEST, { recursive: true });
writeFileSync(
  join(DEST, 'runtime.js'),
  `/* Anatomy turn runtime (wheresryan22/anatomy @ 1482e84, MIT).\n${license}\n*/\n${turnScript()}\nexport { TURN };\n`
);
writeFileSync(
  join(DEST, 'runtime.d.ts'),
  `export const TURN: {\n  mount(stage: HTMLElement, data: Record<string, unknown>): {\n    set(values: Record<string, unknown>): unknown;\n    destroy(): void;\n  };\n};\n`
);
writeFileSync(join(DEST, 'turn.css'), css);
writeFileSync(join(DEST, 'motion.js'), readFileSync(join(HERE, 'jukebox-motion.mjs'), 'utf8'));
writeFileSync(
  join(DEST, 'jukebox.json'),
  JSON.stringify({
    width: WIDTH,
    height: HEIGHT,
    turn: model.out.data,
    layers: {
      back: model.backSvg,
      rack: model.rackSvg,
      mech: model.mechSvg,
      front: '',
    },
  })
);

const interlocks = model.out.report.margins.filter((m) => m.margin < -0.08);
console.log(
  `[anatomy-vertical-front90] Built OK: ${model.out.report.parts} live parts + ${R.items.length} static items, ` +
    `${interlocks.length} tight pairs, build ${model.out.report.seconds.toFixed(2)}s`
);
if (interlocks.length > 0) {
  console.log('Tight pairs:', interlocks.slice(0, 6));
}
