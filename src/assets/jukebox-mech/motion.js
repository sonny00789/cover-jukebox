/**
 * Pure mechanical kinematics & 7-stage Seeburg Select-O-Matic VERTICAL PLAY MECHANISM choreography
 * calibrated for STRAIGHT-ON FRONT ELEVATION (azimuth 90.0 deg, elevation 3.8 deg) matching
 * the exact head-on symmetry of the entire Concept 1 jukebox faceplate — ZERO wasted headroom/floor!
 *
 * Shared by BOTH the Anatomy build/audit script AND the live React component (Truth First!).
 */

export const SLOT_COUNT = 13;
export const SLOT_SPACING = 14.5;
export const SLOT_X0 = -87; // 13 slots: -87 .. +87 symmetrically centered around x = 0

// Giant Hero Upright Vertical 45 RPM Turntable (radius 40.5 flywheel, 37.2 vinyl -> spans Z = 5..86!)
export const PLATTER_X = -18;
export const PLATTER_Y = 17.5; // front vinyl center plane facing +Y straight at viewer
export const PLATTER_Z = 45.5;

// Tall Rear 13-Slot Vertical Vinyl Magazine (radius 32 discs -> Z = 11..75)
export const RACK_Y = -48;
export const RACK_DISC_Z = 43;

// Overhead Wall-to-Wall Twin Chrome Transfer Rails & Rotating Brass Leadscrew hugging top ceiling (Z = 91..102!)
export const RAIL_Y = -12;
export const RAIL_UPPER_Z = 102;
export const RAIL_LOWER_Z = 91;
export const LEADSCREW_Y = -17;
export const LEADSCREW_Z = 96.5;

export const ARM_PIVOT_Y = -2;
export const ARM_PIVOT_Z = 96.5;

// Open vertical transfer gateway between giant upright platter (+22.5) & parked vertical tonearm (+62)
export const GATE_X = 41;
export const TRANSFER_BACK_Y = -18;
export const TRANSFER_FRONT_Y = 27.5;

export const SWAP_DURATION = 2.25;

export const slotToX = (slot) => SLOT_X0 + clampInt(slot, 0, SLOT_COUNT - 1) * SLOT_SPACING;
export const xToSlide = (x) =>
  Math.max(0, Math.min((SLOT_COUNT - 1) * SLOT_SPACING, x - SLOT_X0));

function clampInt(v, lo, hi) {
  const n = Math.round(Number.isFinite(v) ? v : 0);
  return Math.max(lo, Math.min(hi, n));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function smoothstep(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Row-major 3x3 rotation matrix: Rz(yawDeg) * Ry(spinDeg) */
function rotVerticalDisc(yawDeg, spinDeg = 0) {
  const y = (yawDeg * Math.PI) / 180;
  const s = (spinDeg * Math.PI) / 180;
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cs = Math.cos(s);
  const ss = Math.sin(s);
  return [
    cy * cs, -sy, cy * ss,
    sy * cs,  cy, sy * ss,
    -ss,       0, cs,
  ];
}

function discPoseAt(worldX, worldY, worldZ, yawDeg, spinDeg = 0) {
  return {
    R: rotVerticalDisc(yawDeg, spinDeg),
    t: [worldX - PLATTER_X, worldY - PLATTER_Y, worldZ - PLATTER_Z],
  };
}

export function evaluateMechanism(state = {}) {
  const platterDeg = Number.isFinite(state.platterDeg) ? state.platterDeg : 0;
  const activeSlot = clampInt(state.activeSlot ?? 6, 0, SLOT_COUNT - 1);
  const prevSlot = clampInt(state.prevSlot ?? activeSlot, 0, SLOT_COUNT - 1);
  const swapTime = Number.isFinite(state.swapTime) ? state.swapTime : -1;
  const tonearmEngage = clamp01(state.tonearmEngage ?? (state.playing ? 1 : 0));
  const trackProgress = clamp01(state.trackProgress ?? 0);
  const swapStartEngage = clamp01(state.swapStartEngage ?? 1);
  const swapStartTrackProgress = clamp01(state.swapStartTrackProgress ?? 0);

  const prevX = slotToX(prevSlot);
  const nextX = slotToX(activeSlot);

  // Steady-state overhead carriage poised cleanly near active slot
  let carriageX = Math.max(-74, Math.min(74, nextX * 0.65));
  let armDeg = 16;
  let jawOpen = 16;
  let carrying = false;
  let platterLoaded = true;
  let carryDisc = null;
  let emptyRackSlot = activeSlot;
  let phase = state.playing ? 'PLAYING' : 'PAUSED';

  // Vertical-tracking tonearm kinematics (pedestal at [62, 16, 24]):
  //   engage = 0 -> tilted forward (-14 deg lift) & swept upright clockwise (+54 deg) onto chrome rest post
  //   engage = 1 -> swept onto upright vinyl groove (0 .. -15 deg tracking inward) & pressed onto groove (+1.2 deg)
  let armSweep = lerp(54, 0 - trackProgress * 15, smoothstep(Math.min(1, tonearmEngage * 1.35)));
  let armLift = lerp(-14, 1.2, smoothstep(Math.max(0, (tonearmEngage - 0.35) / 0.65)));

  if (swapTime >= 0 && swapTime <= SWAP_DURATION) {
    if (swapTime < 0.28) {
      const u = smoothstep(swapTime / 0.28);
      phase = 'UNLOAD';
      carriageX = lerp(Math.max(-74, Math.min(74, prevX * 0.65)), PLATTER_X, u);
      armDeg = lerp(16, -26, u);
      jawOpen = lerp(16, 6, u);
      // Start UNLOAD smoothly from the exact tonearm pose when swap began (ZERO snap down if already parked!)
      const unloadStartSweep = lerp(
        54,
        0 - swapStartTrackProgress * 15,
        smoothstep(Math.min(1, swapStartEngage * 1.35))
      );
      const unloadStartLift = lerp(
        -14,
        1.2,
        smoothstep(Math.max(0, (swapStartEngage - 0.35) / 0.65))
      );
      armSweep = lerp(unloadStartSweep, 54, u);
      armLift = lerp(unloadStartLift, -14, smoothstep(Math.min(1, swapTime / 0.14)));
      carrying = false;
      platterLoaded = true;
      emptyRackSlot = prevSlot;
    } else if (swapTime < 0.80) {
      const u = smoothstep((swapTime - 0.28) / 0.52);
      phase = 'RETURN';
      armSweep = 54;
      armLift = -14;
      jawOpen = 0;
      carrying = true;
      platterLoaded = false;
      emptyRackSlot = prevSlot;
      if (u < 0.45) {
        const p = smoothstep(u / 0.45);
        carriageX = lerp(PLATTER_X, GATE_X, p);
        armDeg = lerp(-26, -6, p);
        const wx = carriageX;
        const wy = lerp(PLATTER_Y, TRANSFER_FRONT_Y, Math.min(1, p * 2.2));
        const wz = PLATTER_Z;
        const yaw = lerp(0, 90, smoothstep(Math.max(0, (p - 0.18) / 0.82)));
        carryDisc = discPoseAt(wx, wy, wz, yaw, platterDeg * (1 - p));
      } else {
        const p = smoothstep((u - 0.45) / 0.55);
        const backU = smoothstep(Math.min(1, p * 1.45));
        const slideU = smoothstep(Math.max(0, (p - 0.32) / 0.68));
        carriageX = lerp(GATE_X, prevX, slideU);
        armDeg = lerp(-6, 36, p);
        const wx = carriageX;
        const wy = lerp(TRANSFER_FRONT_Y, TRANSFER_BACK_Y, backU);
        const wz = lerp(PLATTER_Z, RACK_DISC_Z, p);
        carryDisc = discPoseAt(wx, wy, wz, 90, 0);
      }
    } else if (swapTime < 1.04) {
      const u = smoothstep((swapTime - 0.80) / 0.24);
      phase = 'STORE';
      armSweep = 54;
      armLift = -14;
      carriageX = prevX;
      armDeg = lerp(36, 46, Math.min(1, u * 1.3));
      jawOpen = lerp(0, 16, smoothstep(Math.max(0, (u - 0.55) / 0.45)));
      platterLoaded = false;
      if (u < 0.74) {
        const d = smoothstep(u / 0.74);
        carrying = true;
        emptyRackSlot = prevSlot;
        carryDisc = discPoseAt(prevX, lerp(TRANSFER_BACK_Y, RACK_Y, d), RACK_DISC_Z, 90, 0);
      } else {
        carrying = false;
        emptyRackSlot = -1;
      }
    } else if (swapTime < 1.34) {
      const u = smoothstep((swapTime - 1.04) / 0.30);
      phase = 'SEEK';
      armSweep = 54;
      armLift = -14;
      carriageX = lerp(prevX, nextX, u);
      armDeg = 40 - Math.sin(u * Math.PI) * 16;
      jawOpen = 16;
      carrying = false;
      platterLoaded = false;
      emptyRackSlot = -1;
    } else if (swapTime < 1.56) {
      const u = smoothstep((swapTime - 1.34) / 0.22);
      phase = 'EXTRACT';
      armSweep = 54;
      armLift = -14;
      carriageX = nextX;
      armDeg = lerp(40, 46, u);
      jawOpen = lerp(16, 0, u);
      platterLoaded = false;
      if (u > 0.38) {
        const pullU = smoothstep((u - 0.38) / 0.62);
        carrying = true;
        emptyRackSlot = activeSlot;
        carryDisc = discPoseAt(nextX, lerp(RACK_Y, TRANSFER_BACK_Y, pullU), RACK_DISC_Z, 90, 0);
      } else {
        carrying = false;
        emptyRackSlot = -1;
      }
    } else if (swapTime < 2.02) {
      const u = smoothstep((swapTime - 1.56) / 0.46);
      phase = 'LOAD';
      armSweep = 54;
      armLift = -14;
      jawOpen = 0;
      carrying = true;
      platterLoaded = false;
      emptyRackSlot = activeSlot;
      if (u < 0.52) {
        const p = smoothstep(u / 0.52);
        const slideU = smoothstep(Math.min(1, p * 1.4));
        const fwdU = smoothstep(Math.max(0, (p - 0.32) / 0.68));
        carriageX = lerp(nextX, GATE_X, slideU);
        armDeg = lerp(46, -6, p);
        const wx = carriageX;
        const wy = lerp(TRANSFER_BACK_Y, TRANSFER_FRONT_Y, fwdU);
        const wz = lerp(RACK_DISC_Z, PLATTER_Z, p);
        carryDisc = discPoseAt(wx, wy, wz, 90, 0);
      } else {
        const p = smoothstep((u - 0.52) / 0.48);
        const pivotU = smoothstep(Math.min(1, p * 1.35));
        const seatU = smoothstep(Math.max(0, (p - 0.62) / 0.38));
        carriageX = lerp(GATE_X, PLATTER_X, pivotU);
        armDeg = lerp(-6, -26, p);
        const wx = carriageX;
        const wy = lerp(TRANSFER_FRONT_Y, PLATTER_Y, seatU);
        const wz = PLATTER_Z;
        const yaw = lerp(90, 0, pivotU);
        carryDisc = discPoseAt(wx, wy, wz, yaw, 0);
      }
    } else {
      const u = smoothstep((swapTime - 2.02) / (SWAP_DURATION - 2.02));
      phase = 'ENGAGE';
      carriageX = lerp(PLATTER_X, Math.max(-74, Math.min(74, nextX * 0.65)), u);
      armDeg = lerp(-26, 16, u);
      jawOpen = lerp(0, 16, Math.min(1, u * 2));
      carrying = false;
      platterLoaded = true;
      emptyRackSlot = activeSlot;
      armSweep = lerp(54, 0, u);
      armLift = lerp(-14, 1.2, smoothstep(Math.max(0, (u - 0.35) / 0.65)));
    }
  }

  const slideVal = xToSlide(carriageX);
  const leadscrewDeg = ((slideVal / 12) * 360) % 360;

  const pose = {
    turntable: platterDeg,
    carriage: slideVal,
    leadscrew: leadscrewDeg,
    arm: armDeg,
    jawL: jawOpen,
    jawR: -jawOpen,
    carryDisc: carrying ? carryDisc : null,
    tonearmSweep: armSweep,
    tonearmLift: armLift,
  };

  return {
    pose,
    carrying,
    platterLoaded,
    emptyRackSlot,
    phase,
    carriageMm: Math.round(slideVal * 1.4),
    slotCode: `${String.fromCharCode(65 + Math.floor(activeSlot / 5))}${(activeSlot % 5) + 1}`,
  };
}
