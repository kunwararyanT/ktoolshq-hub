/**
 * Gali Cricket v2.0 — Pure 3D Cricket Physics, Rulebooks, Hype & Live Match Stats
 * Zero DOM / Three.js dependencies so Node can unit-test this module directly.
 *
 * Coordinate System (matches world3d.js & game3d.js):
 * - Pitch runs along Z: NEAR_STUMP_Z = +8.15 (batter crease ~+7.45), FAR_STUMP_Z = -8.15 (bowler crease ~-7.2)
 * - Normalized game coords used by game3d.js:
 *     worldX = x * 5.6      (x in [-1..1] covers pitch/outfield corridor)
 *     worldY = y * 1.9      (y in [0..4] covers ground up to cage roof 7.4m)
 *     worldZ = 8.15 - z * 16.3  (z=0 at near stumps, z=1 at far stumps)
 * - Physics velocities (vx, vy, vz) are integrated in real SI units (m/s) with g = 9.81 m/s^2.
 */

export const WORLD_CONST = Object.freeze({
  NEAR_STUMP_Z: 8.15,
  FAR_STUMP_Z: -8.15,
  PITCH_LEN: 16.3,
  BATTER_CREASE_Z: 7.45,
  BOWLER_CREASE_Z: -7.2,
  NORM_X_SCALE: 5.6,
  NORM_Y_SCALE: 1.9,
  CAGE_HALF_W: 8.4,
  CAGE_HALF_L: 13.0,
  CAGE_ROOF_Y: 7.4,
  STUMP_HALF_W: 0.16,
  STUMP_HEIGHT: 0.72,
  BAIL_MARGIN: 0.06,
  BALL_RADIUS: 0.036,
  GRAVITY: 9.81,
  DRAG_COEFF: 0.0095,
  MAGNUS_SCALE: 0.16,
  WALL_RESTITUTION: 0.58,
  ROOF_RESTITUTION: 0.52,
  TURF_FRICTION: 0.90
});

export const DEFAULT_PITCH_PROFILE = Object.freeze({
  spinTurn: 1.0,
  bounceRestitution: 0.68,
  swingFactor: 1.0,
  surfaceColor: '#9c2d23',
  surfaceLabel: 'Standard Turf'
});

export const RULEBOOKS = Object.freeze({
  gully: Object.freeze({
    id: 'gully',
    label: 'Gully Rules',
    oneTipOneHand: true,
    roofOut: true,
    trialBall: true,
    lbwEnabled: false,
    noBallOverstep: false,
    noBallHeight: true,
    strikerRotation: false,
    extrasEnabled: true,
    powerplayOvers: 1,
    maxWickets: 3,
    kaleshEnabled: true,
    wideWidthM: 0.92,
    noBallWaistM: 1.32,
    freeHitOnNoBall: true,
    freeHitOnWide: true,
    maxBouncersPerOver: 2,
    description: 'Society turf rules: 1-tip 1-hand out, optional roof out, trial ball, no LBW, and Kalesh drama.'
  }),
  official: Object.freeze({
    id: 'official',
    label: 'Official Mini-Cricket',
    oneTipOneHand: false,
    roofOut: false,
    trialBall: false,
    lbwEnabled: true,
    noBallOverstep: true,
    noBallHeight: true,
    strikerRotation: true,
    extrasEnabled: true,
    powerplayOvers: 1,
    maxWickets: 3,
    kaleshEnabled: false,
    wideWidthM: 0.76,
    noBallWaistM: 1.18,
    freeHitOnNoBall: true,
    freeHitOnWide: false,
    maxBouncersPerOver: 1,
    description: 'Standard mini-cricket rules: LBW enabled, no-ball overstep & height checks, striker rotation, clean umpiring.'
  })
});

export const HYPE_RULES = Object.freeze({
  MAX: 100,
  SIX: 24,
  FOUR: 14,
  SINGLE: 5,
  DOT: 10,
  WICKET: 30
});

const STUMP_EFF_HALF_W = WORLD_CONST.STUMP_HALF_W + WORLD_CONST.BALL_RADIUS;
const STUMP_EFF_HEIGHT = WORLD_CONST.STUMP_HEIGHT + WORLD_CONST.BAIL_MARGIN + WORLD_CONST.BALL_RADIUS;
const FIXED_SUBSTEP = 0.01;
const MIN_BOUNCE_VY = 0.25;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function round2(v) {
  return Number((Number.isFinite(v) ? v : 0).toFixed(2));
}

function round1(v) {
  return Number((Number.isFinite(v) ? v : 0).toFixed(1));
}

function resolvePitch(pitchProfile) {
  if (!pitchProfile || typeof pitchProfile !== 'object') return DEFAULT_PITCH_PROFILE;
  return {
    spinTurn: Number.isFinite(pitchProfile.spinTurn) ? clamp(pitchProfile.spinTurn, 0.2, 2.2) : 1.0,
    bounceRestitution: Number.isFinite(pitchProfile.bounceRestitution) ? clamp(pitchProfile.bounceRestitution, 0.35, 0.88) : 0.68,
    swingFactor: Number.isFinite(pitchProfile.swingFactor) ? clamp(pitchProfile.swingFactor, 0.2, 2.2) : 1.0,
    surfaceLabel: pitchProfile.surfaceLabel || 'Standard Turf'
  };
}

export function resolveRulebook(rulebookOrId, overrides = null) {
  const base = (typeof rulebookOrId === 'string')
    ? (RULEBOOKS[rulebookOrId] || RULEBOOKS.gully)
    : (rulebookOrId && typeof rulebookOrId === 'object' ? { ...RULEBOOKS.gully, ...rulebookOrId } : RULEBOOKS.gully);
  if (!overrides || typeof overrides !== 'object') return { ...base };
  const merged = { ...base };
  for (const key of Object.keys(overrides)) {
    if (overrides[key] !== undefined && key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
      merged[key] = overrides[key];
    }
  }
  return merged;
}

export function normToWorld(x = 0, y = 0, z = 0) {
  return {
    x: x * WORLD_CONST.NORM_X_SCALE,
    y: y * WORLD_CONST.NORM_Y_SCALE,
    z: WORLD_CONST.NEAR_STUMP_Z - z * WORLD_CONST.PITCH_LEN
  };
}

export function worldToNorm(wx = 0, wy = 0, wz = WORLD_CONST.NEAR_STUMP_Z) {
  return {
    x: wx / WORLD_CONST.NORM_X_SCALE,
    y: wy / WORLD_CONST.NORM_Y_SCALE,
    z: (WORLD_CONST.NEAR_STUMP_Z - wz) / WORLD_CONST.PITCH_LEN
  };
}

function syncNormFromWorld(ball) {
  ball.x = ball.worldX / WORLD_CONST.NORM_X_SCALE;
  ball.y = ball.worldY / WORLD_CONST.NORM_Y_SCALE;
  ball.z = (WORLD_CONST.NEAR_STUMP_Z - ball.worldZ) / WORLD_CONST.PITCH_LEN;
}

function syncWorldFromNorm(ball) {
  ball.worldX = ball.x * WORLD_CONST.NORM_X_SCALE;
  ball.worldY = ball.y * WORLD_CONST.NORM_Y_SCALE;
  ball.worldZ = WORLD_CONST.NEAR_STUMP_Z - ball.z * WORLD_CONST.PITCH_LEN;
}

function checkSegmentStumpPlane(x0, y0, z0, x1, y1, z1, planeZ, requireForwardSign) {
  const dz = z1 - z0;
  if (requireForwardSign > 0) {
    if (!(z0 < planeZ && z1 >= planeZ)) return false;
  } else if (requireForwardSign < 0) {
    if (!(z0 > planeZ && z1 <= planeZ)) return false;
  } else if ((z0 - planeZ) * (z1 - planeZ) > 0) {
    return false;
  }
  if (Math.abs(dz) < 1e-6) {
    return Math.abs(x1) <= STUMP_EFF_HALF_W && y1 >= 0 && y1 <= STUMP_EFF_HEIGHT;
  }
  const t = clamp((planeZ - z0) / dz, 0, 1);
  const hx = x0 + (x1 - x0) * t;
  const hy = y0 + (y1 - y0) * t;
  return Math.abs(hx) <= STUMP_EFF_HALF_W && hy >= 0 && hy <= STUMP_EFF_HEIGHT;
}

export function createBallSim(opts = {}) {
  const hasWorld = Number.isFinite(opts.worldX) || Number.isFinite(opts.worldY) || Number.isFinite(opts.worldZ);
  let wx, wy, wz, nx, ny, nz;

  if (hasWorld) {
    wx = Number.isFinite(opts.worldX) ? opts.worldX : 0;
    wy = Number.isFinite(opts.worldY) ? opts.worldY : 2.05;
    wz = Number.isFinite(opts.worldZ) ? opts.worldZ : WORLD_CONST.BOWLER_CREASE_Z;
    const n = worldToNorm(wx, wy, wz);
    nx = n.x;
    ny = n.y;
    nz = n.z;
  } else {
    nx = Number.isFinite(opts.x) ? opts.x : 0;
    ny = Number.isFinite(opts.y) ? opts.y : 1.08;
    nz = Number.isFinite(opts.z) ? opts.z : 0.94;
    const w = normToWorld(nx, ny, nz);
    wx = w.x;
    wy = w.y;
    wz = w.z;
  }

  const vx = Number.isFinite(opts.vx) ? opts.vx : 0;
  const vy = Number.isFinite(opts.vy) ? opts.vy : 0;
  const vz = Number.isFinite(opts.vz) ? opts.vz : 0;
  const liveSpeedKph = round1(Math.hypot(vx, vy, vz) * 3.6);
  const direction = opts.direction || (vz < 0 ? 'to_far' : 'to_near');

  return {
    x: nx,
    y: ny,
    z: nz,
    worldX: wx,
    worldY: wy,
    worldZ: wz,
    vx,
    vy,
    vz,
    spinX: Number.isFinite(opts.spinX) ? opts.spinX : 0,
    spinZ: Number.isFinite(opts.spinZ) ? opts.spinZ : 0,
    swingAccel: Number.isFinite(opts.swingAccel) ? opts.swingAccel : 0,
    bounced: Boolean(opts.bounced),
    bounceCount: Number.isFinite(opts.bounceCount) ? opts.bounceCount : (opts.bounced ? 1 : 0),
    hitWall: Boolean(opts.hitWall),
    hitRoof: Boolean(opts.hitRoof),
    hitBounced: Boolean(opts.hitBounced),
    stumpsHit: Boolean(opts.stumpsHit),
    resolved: Boolean(opts.resolved),
    active: opts.active !== undefined ? Boolean(opts.active) : true,
    swingable: opts.swingable !== undefined ? Boolean(opts.swingable) : true,
    sweetZ: Number.isFinite(opts.sweetZ) ? opts.sweetZ : (direction === 'to_far' ? 0.90 : 0.10),
    isNoBall: Boolean(opts.isNoBall),
    isWide: Boolean(opts.isWide),
    isFreeHit: Boolean(opts.isFreeHit),
    isFinisher: Boolean(opts.isFinisher),
    isFullToss: Boolean(opts.isFullToss),
    bowlType: opts.bowlType || 'fast',
    deliverySpeedKph: Number.isFinite(opts.deliverySpeedKph) ? round1(opts.deliverySpeedKph) : liveSpeedKph,
    speedKph: liveSpeedKph,
    direction,
    pitchBounceX: Number.isFinite(opts.pitchBounceX) ? opts.pitchBounceX : null,
    pitchBounceZ: Number.isFinite(opts.pitchBounceZ) ? opts.pitchBounceZ : null,
    aimX: Number.isFinite(opts.aimX) ? opts.aimX : 0,
    aimZ: Number.isFinite(opts.aimZ) ? opts.aimZ : 0.25,
    bowlErr: Number.isFinite(opts.bowlErr) ? opts.bowlErr : 0,
    trail: Array.isArray(opts.trail) ? opts.trail : []
  };
}

/**
 * Integrates 3D cricket ball physics in SI meters/second with fixed sub-stepping.
 * Forces: gravity (9.81 m/s^2), quadratic air drag, Magnus lateral swing/drift,
 * turf bounce restitution + pitch spin turn, cage wall/roof bounds, swept stump collisions.
 */
export function stepDeliveryPhysics(ball, dt, pitchProfile = DEFAULT_PITCH_PROFILE, opts = {}) {
  const events = {
    justBounced: false,
    hitNearStumps: false,
    hitFarStumps: false,
    hitWall: false,
    hitRoof: false,
    crossedEnd: false,
    speedKph: ball ? round1(Math.hypot(ball.vx || 0, ball.vy || 0, ball.vz || 0) * 3.6) : 0
  };
  if (!ball || ball.resolved || !Number.isFinite(dt) || dt <= 0) return events;

  const pitch = resolvePitch(pitchProfile);
  const g = Number.isFinite(opts.gravity) ? opts.gravity : WORLD_CONST.GRAVITY;
  const dragCoeff = Number.isFinite(opts.dragCoeff) ? opts.dragCoeff : WORLD_CONST.DRAG_COEFF;
  const timeScale = Number.isFinite(opts.timeScale) ? clamp(opts.timeScale, 0.05, 2.5) : 1.0;
  const checkCage = opts.checkCage !== false;
  const checkStumps = opts.checkStumps !== false;
  const ignoreRoof = Boolean(opts.ignoreRoof);
  const r = WORLD_CONST.BALL_RADIUS;

  // Keep world coords aligned if caller mutated normalized x/y/z manually
  if (!Number.isFinite(ball.worldX) || !Number.isFinite(ball.worldY) || !Number.isFinite(ball.worldZ)) {
    syncWorldFromNorm(ball);
  } else {
    const expected = normToWorld(ball.x, ball.y, ball.z);
    if (Math.hypot(expected.x - ball.worldX, expected.y - ball.worldY, expected.z - ball.worldZ) > 0.02) {
      syncWorldFromNorm(ball);
    }
  }

  const totalDt = clamp(dt, 0, 0.25) * timeScale;
  const steps = Math.max(1, Math.ceil(totalDt / FIXED_SUBSTEP));
  const h = totalDt / steps;

  for (let i = 0; i < steps; i++) {
    const prevX = ball.worldX;
    const prevY = ball.worldY;
    const prevZ = ball.worldZ;

    const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
    const dragMag = dragCoeff * speed;

    // Aerodynamic swing + Magnus drift (stronger pre-bounce in the air)
    const swingFactor = pitch.swingFactor;
    const airSwing = ball.bounced ? 0.25 : 1.0;
    const dirSign = ball.vz >= 0 ? 1 : -1;
    const magnusLat = ball.spinZ * WORLD_CONST.MAGNUS_SCALE * swingFactor * (ball.bounced ? 0.35 : 0.65) * dirSign;
    const magnusLift = clamp(ball.spinX * Math.abs(ball.vz) * 0.0028, -2.2, 2.2);

    const ax = (-dragMag * ball.vx) + (ball.swingAccel * swingFactor * airSwing) + magnusLat;
    const ay = -g + (-dragMag * ball.vy) + magnusLift;
    const az = -dragMag * ball.vz;

    ball.vx += ax * h;
    ball.vy += ay * h;
    ball.vz += az * h;

    ball.worldX += ball.vx * h;
    ball.worldY += ball.vy * h;
    ball.worldZ += ball.vz * h;

    // Swept stump collision check before ground/wall clamps (at most once per delivery)
    if (checkStumps && !ball.stumpsHit) {
      if (checkSegmentStumpPlane(prevX, prevY, prevZ, ball.worldX, ball.worldY, ball.worldZ, WORLD_CONST.NEAR_STUMP_Z, 1)) {
        events.hitNearStumps = true;
        ball.stumpsHit = true;
      } else if (checkSegmentStumpPlane(prevX, prevY, prevZ, ball.worldX, ball.worldY, ball.worldZ, WORLD_CONST.FAR_STUMP_Z, -1)) {
        events.hitFarStumps = true;
        ball.stumpsHit = true;
      }
    }

    // Ground bounce + pitch spin turn
    if (ball.worldY <= r) {
      ball.worldY = r;
      if (ball.vy < -MIN_BOUNCE_VY) {
        const bowlMult = ball.bowlType === 'bounce' ? 1.12 : (ball.bowlType === 'york' ? 0.85 : 1.0);
        const rest = clamp(pitch.bounceRestitution * bowlMult, 0.35, 0.88);
        ball.vy = Math.abs(ball.vy) * rest;

        // Horizontal turf friction (wet skiddy turf keeps more pace than dry dusty mat)
        const grip = clamp(WORLD_CONST.TURF_FRICTION + (rest - 0.68) * 0.25, 0.78, 0.96);
        ball.vz *= grip;
        ball.vx *= grip;

        // Pitch spin turn (side-spin bites into dusty/sandstone pitches)
        const turnScale = ball.bounceCount === 0 ? 0.28 : 0.10;
        ball.vx += ball.spinZ * pitch.spinTurn * turnScale;
        // Top-spin skids slightly faster forward; back-spin holds up
        if (ball.spinX !== 0) {
          ball.vz *= clamp(1 + ball.spinX * 0.0025, 0.92, 1.05);
        }
        ball.spinZ *= 0.72;
        ball.spinX *= 0.75;

        if (!ball.bounced) {
          ball.pitchBounceX = ball.worldX;
          ball.pitchBounceZ = ball.worldZ;
        }
        ball.bounced = true;
        ball.bounceCount = (ball.bounceCount || 0) + 1;
        events.justBounced = true;
      } else {
        ball.vy = 0;
        ball.vx *= 0.96;
        ball.vz *= 0.96;
        if (!ball.bounced) {
          ball.pitchBounceX = ball.worldX;
          ball.pitchBounceZ = ball.worldZ;
          ball.bounced = true;
          ball.bounceCount = (ball.bounceCount || 0) + 1;
          events.justBounced = true;
        }
      }
    }

    // Cage roof & walls
    if (checkCage) {
      if (!ignoreRoof && ball.worldY >= WORLD_CONST.CAGE_ROOF_Y - r) {
        ball.worldY = WORLD_CONST.CAGE_ROOF_Y - r;
        ball.vy = -Math.abs(ball.vy) * WORLD_CONST.ROOF_RESTITUTION;
        ball.hitRoof = true;
        events.hitRoof = true;
      }

      if (Math.abs(ball.worldX) >= WORLD_CONST.CAGE_HALF_W - r) {
        ball.worldX = Math.sign(ball.worldX) * (WORLD_CONST.CAGE_HALF_W - r);
        ball.vx = -ball.vx * WORLD_CONST.WALL_RESTITUTION;
        ball.hitWall = true;
        events.hitWall = true;
      }

      if (Math.abs(ball.worldZ) >= WORLD_CONST.CAGE_HALF_L - r) {
        ball.worldZ = Math.sign(ball.worldZ) * (WORLD_CONST.CAGE_HALF_L - r);
        ball.vz = -ball.vz * WORLD_CONST.WALL_RESTITUTION;
        ball.hitWall = true;
        events.hitWall = true;
        events.crossedEnd = true;
      }
    }

    // Check if delivery crossed past target end crease/stump line
    if (ball.direction === 'to_near' && ball.worldZ >= WORLD_CONST.NEAR_STUMP_Z + 0.85) {
      events.crossedEnd = true;
    } else if (ball.direction === 'to_far' && ball.worldZ <= WORLD_CONST.FAR_STUMP_Z - 0.85) {
      events.crossedEnd = true;
    } else if (ball.direction === 'hit' && (Math.abs(ball.worldZ) >= WORLD_CONST.CAGE_HALF_L - 0.25 || Math.abs(ball.worldX) >= WORLD_CONST.CAGE_HALF_W - 0.25)) {
      events.crossedEnd = true;
    }
  }

  syncNormFromWorld(ball);
  events.speedKph = round1(Math.hypot(ball.vx, ball.vy, ball.vz) * 3.6);
  ball.speedKph = events.speedKph;
  return events;
}

/**
 * Generates realistic bowling delivery initial state (velocities in m/s, swing, spin, wide/no-ball checks).
 * direction: 'to_near' (CPU -> player batter at +8.15) or 'to_far' (player bowler -> CPU batter at -8.15).
 */
export function computeBowlDelivery(
  aimX = 0,
  aimZ = 0.25,
  meterErr = 0,
  bowlType = 'fast',
  pitchProfile = DEFAULT_PITCH_PROFILE,
  rulebook = RULEBOOKS.gully,
  opts = {}
) {
  const pitch = resolvePitch(pitchProfile);
  const rules = resolveRulebook(rulebook);
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const isFinisher = Boolean(opts.isFinisher);
  const isFreeHit = Boolean(opts.isFreeHit);
  const direction = opts.direction || 'to_near';
  const diff = opts.diff === 'easy' || opts.diff === 'pro' ? opts.diff : 'normal';
  const type = ['fast', 'york', 'spin', 'bounce'].includes(bowlType) ? bowlType : 'fast';

  const diffSpeedMult = diff === 'easy' ? 0.78 : (diff === 'pro' ? 1.08 : 0.98);
  const diffMoveMult = diff === 'easy' ? 0.68 : (diff === 'pro' ? 1.08 : 1.0);
  const finisherSpeedMult = isFinisher ? 1.14 : 1.0;
  const slowMoMult = Number.isFinite(opts.speedMult) ? clamp(opts.speedMult, 0.5, 1.4) : 1.0;

  const baseSpeeds = {
    fast: 24.8,
    york: 26.6,
    bounce: 23.4,
    spin: 15.6
  };
  const vzMag = clamp(baseSpeeds[type] * diffSpeedMult * finisherSpeedMult * slowMoMult, 11.5, 36.0);
  const zSign = direction === 'to_far' ? -1 : 1;

  // Release at bowler crease
  const startWZ = direction === 'to_far' ? 7.2 : WORLD_CONST.BOWLER_CREASE_Z;
  const targetStumpZ = direction === 'to_far' ? WORLD_CONST.FAR_STUMP_Z : WORLD_CONST.NEAR_STUMP_Z;
  const startWX = direction === 'to_far' ? 0.35 : -0.35;
  const releaseWY = type === 'spin' ? 2.16 : (type === 'york' ? 1.96 : 2.08);

  // Effective accuracy error (finisher tightens dispersion substantially)
  const rawErr = clamp(Math.abs(meterErr || 0), 0, 0.5);
  const effErr = isFinisher ? rawErr * 0.45 : rawErr;

  // Wide & no-ball legality checks against rulebook
  const errSpreadX = (rng() - 0.5) * effErr * 1.4;
  const baseTargetWX = clamp(aimX, -1, 1) * 1.15;
  const sprayedWide = !isFinisher && rawErr > 0.41;
  const sprayOffset = sprayedWide ? (aimX >= 0 ? 1 : -1) * (rules.wideWidthM + 0.16) : 0;
  const targetWX = baseTargetWX + errSpreadX + sprayOffset;

  const isWide = Boolean(
    rules.extrasEnabled &&
    (sprayedWide || Math.abs(targetWX) > rules.wideWidthM)
  );

  // Overstep no-ball only when enabled by rulebook
  const overstepTriggered = Boolean(
    rules.extrasEnabled &&
    rules.noBallOverstep &&
    !isFinisher &&
    (opts.forceOverstep || (rawErr > 0.465 && rng() < 0.7))
  );

  // Compute intended bounce distance before target stumps
  const normLen = clamp(aimZ, 0, 1);
  let distBeforeStumps;
  if (type === 'york') {
    distBeforeStumps = 0.85 + normLen * 1.15;
  } else if (type === 'bounce') {
    distBeforeStumps = 7.4 + normLen * 2.2;
  } else if (type === 'spin') {
    distBeforeStumps = 2.6 + normLen * 2.8;
  } else {
    distBeforeStumps = 2.8 + normLen * 4.4;
  }

  // Height no-ball check (waist-high full toss beamer)
  const isBeamer = Boolean(opts.isBeamer || (rules.noBallHeight && !isFinisher && rawErr > 0.435 && type === 'york' && rng() < 0.35));
  let isFullToss = isBeamer;
  let bounceDist = distBeforeStumps;
  if (isBeamer) {
    bounceDist = -0.8; // passes batter crease on the full!
  }

  const bounceWZ = targetStumpZ - zSign * bounceDist;
  const flightDistZ = Math.max(4.0, Math.abs(bounceWZ - startWZ));
  // Compensate slightly for air drag (~8%) when aiming ballistic release
  const tFlight = flightDistZ / (vzMag * 0.94);

  let vy0;
  if (isBeamer) {
    const targetHeight = (rules.noBallWaistM || 1.2) + 0.24;
    vy0 = (targetHeight - releaseWY + 0.5 * WORLD_CONST.GRAVITY * tFlight * tFlight) / tFlight;
  } else {
    vy0 = (WORLD_CONST.BALL_RADIUS - releaseWY + 0.5 * WORLD_CONST.GRAVITY * tFlight * tFlight) / tFlight;
    // Ensure spin loops slightly upward instead of slamming flat
    if (type === 'spin') vy0 = Math.max(vy0, 1.35);
    if (bounceDist < 0.4) isFullToss = true;
  }

  // Aerodynamic swing & side-spin
  const swingDir = (opts.swingDir === 1 || opts.swingDir === -1)
    ? opts.swingDir
    : (rng() < 0.5 ? -1 : 1);
  const finisherSpinBoost = isFinisher ? 1.35 : 1.0;

  let swingAccel = 0;
  let spinZ = 0;
  let spinX = 0;

  if (type === 'fast') {
    swingAccel = swingDir * (0.95 + rng() * 0.75) * pitch.swingFactor * diffMoveMult * finisherSpinBoost;
    spinX = -4; // slight seam backspin
  } else if (type === 'york') {
    swingAccel = swingDir * (1.25 + rng() * 0.65) * pitch.swingFactor * diffMoveMult * finisherSpinBoost;
    spinX = 2;
  } else if (type === 'bounce') {
    swingAccel = swingDir * (0.35 + rng() * 0.3) * pitch.swingFactor * diffMoveMult;
    spinX = -8;
  } else {
    // Flighted spin: generous side-spin (rad/s) + subtle topspin dip
    swingAccel = swingDir * 0.35 * pitch.swingFactor * diffMoveMult;
    spinZ = (aimX < 0 ? 1 : -1) * (6.2 + rng() * 2.2) * diffMoveMult * finisherSpinBoost;
    spinX = 6;
  }

  // Lateral velocity aimed to hit targetWX near batter crease accounting for pre-bounce swing & gentle Magnus drift
  const tCrease = Math.max(0.25, Math.abs((targetStumpZ - zSign * 0.7) - startWZ) / (vzMag * 0.94));
  const estMagnusLat = spinZ * WORLD_CONST.MAGNUS_SCALE * pitch.swingFactor * 0.65 * zSign;
  const expectedDriftX = 0.5 * (swingAccel * pitch.swingFactor * 0.7 + estMagnusLat * 0.35) * tCrease * tCrease;
  const vx0 = ((targetWX - startWX) - expectedDriftX) / tCrease;

  const isNoBall = Boolean(overstepTriggered || (rules.extrasEnabled && rules.noBallHeight && isBeamer));
  const vz0 = zSign * vzMag;
  const speedKph = round1(Math.hypot(vx0, vy0, vz0) * 3.6);

  return createBallSim({
    worldX: startWX,
    worldY: releaseWY,
    worldZ: startWZ,
    vx: vx0,
    vy: vy0,
    vz: vz0,
    spinX,
    spinZ,
    swingAccel,
    bounced: false,
    bounceCount: 0,
    hitWall: false,
    hitRoof: false,
    active: false,
    swingable: true,
    sweetZ: direction === 'to_far' ? 0.90 : 0.10,
    isNoBall,
    isWide,
    isFreeHit,
    isFinisher,
    isFullToss,
    bowlType: type,
    deliverySpeedKph: speedKph,
    direction,
    aimX,
    aimZ,
    bowlErr: rawErr
  });
}

/**
 * Detailed Hawk-Eye style LBW evaluation.
 */
export function evaluateLbwDetail(ball, rulebook = RULEBOOKS.official) {
  const rules = resolveRulebook(rulebook);
  if (!rules.lbwEnabled) {
    return { isLbw: false, pitching: 'n/a', impact: 'n/a', wickets: 'n/a', reason: 'LBW disabled in rulebook' };
  }
  if (!ball || ball.isFreeHit || ball.isNoBall || ball.isWide) {
    return { isLbw: false, pitching: 'n/a', impact: 'n/a', wickets: 'n/a', reason: 'Free hit or illegal delivery' };
  }

  const wx = Number.isFinite(ball.worldX) ? ball.worldX : (ball.x || 0) * WORLD_CONST.NORM_X_SCALE;
  const wy = Number.isFinite(ball.worldY) ? ball.worldY : (ball.y || 0) * WORLD_CONST.NORM_Y_SCALE;
  const wz = Number.isFinite(ball.worldZ) ? ball.worldZ : WORLD_CONST.NEAR_STUMP_Z - (ball.z || 0) * WORLD_CONST.PITCH_LEN;
  const dir = ball.direction || ((ball.vz || 0) < 0 ? 'to_far' : 'to_near');
  const targetStumpZ = dir === 'to_far' ? WORLD_CONST.FAR_STUMP_Z : WORLD_CONST.NEAR_STUMP_Z;
  // Right-hand batter faces bowler: at near end (+Z facing -Z), +X is leg side; at far end (-Z facing +Z), -X is leg side
  const legSign = dir === 'to_far' ? -1 : 1;

  // 1. Pitching check (cannot pitch outside leg)
  let pitching = 'full_toss';
  if (ball.bounced && Number.isFinite(ball.pitchBounceX)) {
    if (ball.pitchBounceX * legSign > STUMP_EFF_HALF_W) {
      return { isLbw: false, pitching: 'outside_leg', impact: 'n/a', wickets: 'n/a', reason: 'Pitched outside leg stump' };
    }
    pitching = Math.abs(ball.pitchBounceX) <= STUMP_EFF_HALF_W ? 'in_line' : 'outside_off';
  }

  // 2. Impact check (must be in line with stumps & below knee-roll ceiling)
  const impactInLine = Math.abs(wx) <= STUMP_EFF_HALF_W + 0.04;
  if (!impactInLine) {
    const side = wx * legSign > 0 ? 'outside_leg' : 'outside_off';
    return { isLbw: false, pitching, impact: side, wickets: 'n/a', reason: `Impact ${side.replace('_', ' ')}` };
  }
  if (wy > WORLD_CONST.STUMP_HEIGHT + 0.24 || wy < 0) {
    return { isLbw: false, pitching, impact: 'in_line', wickets: 'missing_height', reason: 'Impact too high' };
  }

  // 3. Projection onto stump plane under gravity
  const vz = ball.vz || (dir === 'to_far' ? -20 : 20);
  const tToStump = Math.abs(vz) > 0.5 ? (targetStumpZ - wz) / vz : 0;
  if (tToStump < -0.05 || tToStump > 0.40) {
    return { isLbw: false, pitching, impact: 'in_line', wickets: 'missing_line', reason: 'Ball moving away from stumps' };
  }
  const t = Math.max(0, tToStump);
  const projX = wx + (ball.vx || 0) * t;
  const projY = wy + (ball.vy || 0) * t - 0.5 * WORLD_CONST.GRAVITY * t * t;

  if (Math.abs(projX) > STUMP_EFF_HALF_W) {
    return { isLbw: false, pitching, impact: 'in_line', wickets: 'missing_line', projectedX: round2(projX), projectedY: round2(projY), reason: 'Missing stumps line' };
  }
  if (projY > WORLD_CONST.STUMP_HEIGHT + WORLD_CONST.BAIL_MARGIN || projY < 0) {
    return { isLbw: false, pitching, impact: 'in_line', wickets: 'missing_height', projectedX: round2(projX), projectedY: round2(projY), reason: 'Going over the stumps' };
  }

  return {
    isLbw: true,
    pitching,
    impact: 'in_line',
    wickets: 'hitting',
    projectedX: round2(projX),
    projectedY: round2(projY),
    reason: 'Pitching in-line/off, impact in-line, hitting stumps!'
  };
}

/**
 * Boolean LBW check matching rulebook.lbwEnabled.
 */
export function checkLbwHeuristic(ball, rulebook = RULEBOOKS.official) {
  return evaluateLbwDetail(ball, rulebook).isLbw;
}

/**
 * Computes physics-based bat-ball contact outcome, launch velocity (m/s), exit speed (km/h),
 * shot zone ('leg'|'str'|'off'), and rulebook dismissals (bowled, lbw, caught, caught_1tip, roof_out).
 */
export function computeSwingOutcome(ball, shotDir = 0, loft = false, timingErr = 0, opts = {}) {
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const rules = resolveRulebook(opts.rulebook || RULEBOOKS.gully, {
    ...(opts.oneTipOneHand !== undefined ? { oneTipOneHand: Boolean(opts.oneTipOneHand) } : {}),
    ...(opts.roofOut !== undefined ? { roofOut: Boolean(opts.roofOut) } : {})
  });
  const isFreeHit = Boolean(opts.isFreeHit ?? ball?.isFreeHit);
  const isFinisher = Boolean(opts.isFinisher);
  const bonusWin = Number.isFinite(opts.bonusWin) ? opts.bonusWin : 0;
  const diffForgive = opts.diff === 'easy' ? 0.048 : (opts.diff === 'pro' ? -0.012 : 0.008);
  const batPowerBonus = Number.isFinite(opts.powerBonus) ? opts.powerBonus : 0;
  const dir = clamp(Number.isFinite(shotDir) ? shotDir : 0, -1, 1);
  const shotZone = dir < -0.25 ? 'leg' : (dir > 0.25 ? 'off' : 'str');
  const batterEnd = opts.batterEnd || (ball?.direction === 'to_far' ? 'far' : 'near');
  const hitZSign = batterEnd === 'far' ? 1 : -1;

  const action = typeof opts.action === 'string' ? opts.action : null;
  const isLeaveOrDodge = action === 'leave' || action === 'dodge';
  const isDefend = action === 'defend';

  const absErr = Math.abs(Number.isFinite(timingErr) ? timingErr : (ball ? Math.abs(ball.z - (ball.sweetZ ?? 0.10)) : 0.25));
  const finWin = isFinisher ? 0.048 : 0;
  const perfThresh = Math.max(0.045, 0.082 + bonusWin + finWin + diffForgive);
  const goodThresh = Math.max(0.105, 0.155 + bonusWin + finWin + diffForgive + (isDefend ? 0.065 : 0));
  const edgeThresh = Math.max(0.165, 0.22 + bonusWin + diffForgive + (isDefend ? 0.08 : 0));

  let contact = 'miss';
  if (!isLeaveOrDodge) {
    if (isDefend) {
      if (absErr <= goodThresh) contact = 'good';
      else if (absErr <= edgeThresh) contact = 'edge';
    } else {
      if (absErr <= perfThresh) contact = 'perfect';
      else if (absErr <= goodThresh) contact = 'good';
      else if (absErr <= edgeThresh) contact = 'edge';
    }
  }

  const vIn = ball ? Math.hypot(ball.vx || 0, ball.vy || 0, ball.vz || 0) : 22;
  const bx = ball ? (Number.isFinite(ball.worldX) ? ball.worldX : (ball.x || 0) * WORLD_CONST.NORM_X_SCALE) : 0;
  const by = ball ? (Number.isFinite(ball.worldY) ? ball.worldY : (ball.y || 0) * WORLD_CONST.NORM_Y_SCALE) : 0.7;

  // Complete miss: check bowled or LBW
  if (contact === 'miss') {
    const keepVel = ball
      ? { vx: ball.vx, vy: ball.vy, vz: ball.vz }
      : { vx: 0, vy: 0, vz: -hitZSign * 20 };
    let dismissal = null;
    let outcome = 0;

    if (!isFreeHit && ball) {
      const targetStumpZ = batterEnd === 'far' ? WORLD_CONST.FAR_STUMP_Z : WORLD_CONST.NEAR_STUMP_Z;
      const wz = Number.isFinite(ball.worldZ) ? ball.worldZ : WORLD_CONST.NEAR_STUMP_Z - (ball.z || 0) * WORLD_CONST.PITCH_LEN;
      const vz = ball.vz || (-hitZSign * 20);
      const t = Math.abs(vz) > 0.5 ? (targetStumpZ - wz) / vz : 0;
      const px = bx + (ball.vx || 0) * clamp(t, 0, 0.25);
      const py = by + (ball.vy || 0) * clamp(t, 0, 0.25) - 0.5 * WORLD_CONST.GRAVITY * Math.pow(clamp(t, 0, 0.25), 2);
      if (opts.padHit && rules.lbwEnabled && checkLbwHeuristic(ball, rules)) {
        dismissal = 'lbw';
        outcome = 'W';
      } else if (Math.abs(px) <= STUMP_EFF_HALF_W && py >= 0 && py <= STUMP_EFF_HEIGHT) {
        if (rules.lbwEnabled && Math.abs(bx) > STUMP_EFF_HALF_W * 0.7 && checkLbwHeuristic(ball, rules)) {
          dismissal = 'lbw';
        } else {
          dismissal = 'bowled';
        }
        outcome = 'W';
      } else if (opts.padHit !== false && rules.lbwEnabled && checkLbwHeuristic(ball, rules)) {
        dismissal = 'lbw';
        outcome = 'W';
      }
    }

    return {
      contact: 'miss',
      action: action || 'miss',
      outcome,
      dismissal,
      launchVel: keepVel,
      exitSpeedKph: 0,
      shotZone,
      hitRoof: false,
      apexY: round2(by),
      estDistanceM: 0,
      isExtra: false
    };
  }

  // Bat-ball restitution & launch kinematics
  const batRest = isDefend ? 0.28 : (contact === 'perfect' ? 0.86 : (contact === 'good' ? 0.65 : 0.36));
  const swingAdd = isDefend
    ? (3.2 + batPowerBonus * 0.25)
    : ((contact === 'perfect' ? 14.5 : (contact === 'good' ? 9.5 : 3.2)) + (isFinisher ? 6.0 : 0) + batPowerBonus);
  const exitMs = clamp((vIn * batRest * 0.52) + swingAdd + (rng() - 0.5) * 1.8, isDefend ? 5.5 : 7.5, isDefend ? 12.2 : 36.5);

  // Deflection azimuth angle (matches LEG = -1, STR = 0, OFF = +1)
  let azimuthRad;
  if (contact === 'edge') {
    const edgeSign = dir !== 0 ? Math.sign(dir) : (rng() < 0.5 ? -1 : 1);
    azimuthRad = edgeSign * (0.72 + rng() * 0.45);
  } else {
    azimuthRad = (dir * 0.58) + clamp(bx * 0.14, -0.18, 0.18) + (rng() - 0.5) * 0.12;
  }

  // Elevation angle (radians) — tuned to 7.4m box-cricket cage roof geometry
  let elevDeg;
  if (isDefend) {
    elevDeg = 3 + rng() * 6;
  } else if (contact === 'edge') {
    elevDeg = loft ? (52 + rng() * 14) : (26 + rng() * 22);
  } else if (loft) {
    if (contact === 'perfect') {
      elevDeg = 18 + rng() * 6; // booming flat-power arc clearing the back net cleanly under the 7.4m roof
    } else {
      elevDeg = 38 + rng() * 16; // slightly early/late loft pops high -> roof-out or outfield catch risk
    }
  } else {
    elevDeg = contact === 'perfect' ? (7 + rng() * 7) : (10 + rng() * 10);
  }

  const elevRad = (elevDeg * Math.PI) / 180;
  const vHoriz = exitMs * Math.cos(elevRad);
  const vx = Math.sin(azimuthRad) * vHoriz;
  const vz = hitZSign * Math.cos(azimuthRad) * vHoriz;
  const vy = exitMs * Math.sin(elevRad);

  const launchY = clamp(by, 0.45, 1.35);
  const apexY = launchY + (vy * vy) / (2 * WORLD_CONST.GRAVITY) * 0.90;
  const estFlightTime = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * WORLD_CONST.GRAVITY * launchY))) / WORLD_CONST.GRAVITY;
  const estDistanceM = estFlightTime * vHoriz * 0.88;
  const hitRoof = Boolean(apexY >= WORLD_CONST.CAGE_ROOF_Y - 0.12);

  // Determine match outcome respecting rulebook flags
  let outcome = 0;
  let dismissal = null;

  if (isDefend && contact !== 'edge') {
    outcome = estDistanceM >= 5.2 && rng() < 0.35 ? 1 : 0;
  } else if (contact === 'edge') {
    const r = rng();
    if (!isFreeHit && rules.oneTipOneHand && r < 0.28) {
      outcome = 'W';
      dismissal = 'caught_1tip';
    } else if (!isFreeHit && loft && r < 0.56) {
      outcome = 'W';
      dismissal = 'caught';
    } else if (!isFreeHit && r < 0.44) {
      outcome = 'W';
      dismissal = 'caught';
    } else {
      outcome = exitMs > 12.5 && r > 0.72 ? 2 : (r > 0.35 ? 1 : 0);
    }
  } else if (loft && hitRoof && !isFinisher && rules.roofOut && !isFreeHit) {
    outcome = 'W';
    dismissal = 'roof_out';
  } else if (contact === 'perfect') {
    if (loft || isFinisher) {
      if (estDistanceM >= 16.0 || isFinisher) outcome = 6;
      else outcome = 4;
    } else {
      outcome = (estDistanceM >= 11.5 || exitMs >= 22.5) ? 4 : (estDistanceM >= 8.0 ? 2 : 1);
    }
  } else {
    // 'good' contact
    if (loft) {
      const catchRoll = rng();
      if (!isFreeHit && !isFinisher && rules.oneTipOneHand && estDistanceM >= 6.5 && estDistanceM < 15.8 && catchRoll < 0.34) {
        outcome = 'W';
        dismissal = 'caught_1tip';
      } else if (!isFreeHit && !isFinisher && estDistanceM < 15.5 && catchRoll < 0.28) {
        outcome = 'W';
        dismissal = 'caught';
      } else if (estDistanceM >= 17.5 || (!rules.roofOut && hitRoof)) {
        outcome = 6;
      } else if (estDistanceM >= 12.0) {
        outcome = 4;
      } else {
        outcome = estDistanceM >= 8.0 ? 2 : 1;
      }
    } else {
      if (estDistanceM >= 11.2 || exitMs >= 20.5) outcome = 4;
      else if (estDistanceM >= 7.8) outcome = 2;
      else if (estDistanceM >= 4.2) outcome = 1;
      else outcome = 0;
    }
  }

  // Final Free Hit safety guard (cannot be caught, bowled, lbw, 1-tip, or roof_out)
  if (isFreeHit && outcome === 'W') {
    outcome = contact === 'perfect' ? 6 : (contact === 'good' ? 2 : 1);
    dismissal = null;
  }

  return {
    contact,
    action: action || (loft ? 'loft' : 'drive'),
    outcome,
    dismissal,
    launchVel: { vx: round2(vx), vy: round2(vy), vz: round2(vz) },
    exitSpeedKph: round1(exitMs * 3.6),
    shotZone,
    hitRoof,
    apexY: round2(apexY),
    estDistanceM: round2(estDistanceM),
    isExtra: false
  };
}

function makeEmptySideState() {
  return {
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    dots: 0,
    trialBalls: 0,
    extras: { total: 0, wd: 0, nb: 0, lb: 0, b: 0 },
    batters: {},
    bowlers: {},
    wagonWheel: { leg: 0, str: 0, off: 0 },
    wagonShots: { leg: 0, str: 0, off: 0 },
    currentOver: { over: 1, runs: 0, wickets: 0, balls: [] },
    overSummaries: [],
    lastSix: [],
    lastBowlerName: ''
  };
}

function ensureBatter(sideState, name) {
  const key = (name || 'Batter').trim() || 'Batter';
  if (!sideState.batters[key]) {
    sideState.batters[key] = {
      name: key,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
      dismissal: null
    };
  }
  return sideState.batters[key];
}

function ensureBowler(sideState, name) {
  const key = (name || 'Bowler').trim() || 'Bowler';
  if (!sideState.bowlers[key]) {
    sideState.bowlers[key] = {
      name: key,
      legalBalls: 0,
      runs: 0,
      wickets: 0,
      bowled: 0,
      dots: 0,
      wides: 0,
      noBalls: 0
    };
  }
  return sideState.bowlers[key];
}

export function createMatchStats(meta = {}) {
  const maxOvers = Math.max(1, Number(meta.maxOvers) || 2);
  return {
    pName: meta.pName || 'YOU',
    rName: meta.rName || 'RIVAL',
    format: meta.format || 'quick',
    rulebookId: meta.rulebookId || 'gully',
    mapId: meta.mapId || 'mumbai-chawl',
    maxOvers,
    powerplayOvers: Number.isFinite(meta.powerplayOvers) ? Math.max(0, meta.powerplayOvers) : 1,
    pHype: 0,
    oHype: 0,
    sides: {
      p: makeEmptySideState(),
      o: makeEmptySideState()
    }
  };
}

export function addHype(stats, side, delta) {
  if (!stats || !Number.isFinite(delta)) return 0;
  const key = side === 'o' ? 'oHype' : 'pHype';
  stats[key] = clamp((stats[key] || 0) + delta, 0, HYPE_RULES.MAX);
  return stats[key];
}

export function consumeFinisher(stats, side) {
  if (!stats) return false;
  const key = side === 'o' ? 'oHype' : 'pHype';
  if ((stats[key] || 0) >= HYPE_RULES.MAX) {
    stats[key] = 0;
    return true;
  }
  return false;
}

/**
 * Records a delivery into match statistics and updates balanced team Hype meters.
 * ev: { side: 'p'|'o', batterName, bowlerName, runs, extraType: null|'wd'|'nb'|'lb'|'b',
 *       dismissal: null|'bowled'|'caught'|'caught_1tip'|'lbw'|'roof_out'|'stumped',
 *       shotZone: null|'leg'|'str'|'off', isLegal, isTrial, isDot, speedKph, batRuns?, skipHype? }
 */
export function recordBall(stats, ev = {}) {
  if (!stats || !stats.sides) return null;
  const batSide = ev.side === 'o' ? 'o' : 'p';
  const bowlSide = batSide === 'p' ? 'o' : 'p';
  const s = stats.sides[batSide];
  const runs = Math.max(0, Number(ev.runs) || 0);
  const extraType = ['wd', 'nb', 'lb', 'b'].includes(ev.extraType) ? ev.extraType : null;
  const dismissal = ev.dismissal || null;
  const isTrial = Boolean(ev.isTrial);

  // Optional idempotency guard when caller passes a unique ballId
  if (!isTrial && ev.ballId !== undefined && ev.ballId !== null && s._lastBallId === ev.ballId) {
    return s;
  }
  if (!isTrial && ev.ballId !== undefined && ev.ballId !== null) {
    s._lastBallId = ev.ballId;
  }

  if (isTrial) {
    s.trialBalls++;
    s.lastSix.push('T');
    if (s.lastSix.length > 6) s.lastSix.shift();
    return s;
  }

  const isLegal = ev.isLegal !== undefined ? Boolean(ev.isLegal) : (extraType !== 'wd' && extraType !== 'nb');
  const batter = ensureBatter(s, ev.batterName || (batSide === 'p' ? stats.pName : stats.rName));
  const bowler = ensureBowler(s, ev.bowlerName || (bowlSide === 'p' ? stats.pName : stats.rName));
  s.lastBowlerName = bowler.name;

  // Score, extras, batter & bowler accounting
  const effectiveRuns = (extraType === 'wd' || extraType === 'nb') ? Math.max(1, runs) : runs;
  s.runs += effectiveRuns;
  s.currentOver.runs += effectiveRuns;

  let batRuns = 0;
  if (extraType === 'wd') {
    s.extras.wd += effectiveRuns;
    s.extras.total += effectiveRuns;
    bowler.wides++;
    bowler.runs += effectiveRuns;
  } else if (extraType === 'nb') {
    const nbPenalty = Number.isFinite(ev.batRuns) ? Math.max(0, effectiveRuns - ev.batRuns) : Math.min(1, effectiveRuns);
    batRuns = Math.max(0, effectiveRuns - nbPenalty);
    s.extras.nb += nbPenalty;
    s.extras.total += nbPenalty;
    bowler.noBalls++;
    bowler.runs += effectiveRuns;
    if (batRuns > 0) {
      batter.runs += batRuns;
      if (batRuns === 4) batter.fours++;
      if (batRuns >= 6) batter.sixes++;
    }
    batter.balls++;
  } else if (extraType === 'lb' || extraType === 'b') {
    s.extras[extraType] += effectiveRuns;
    s.extras.total += effectiveRuns;
    batter.balls++;
  } else {
    batRuns = effectiveRuns;
    batter.runs += batRuns;
    batter.balls++;
    bowler.runs += effectiveRuns;
    if (batRuns === 4) batter.fours++;
    if (batRuns >= 6) batter.sixes++;
  }

  const isDot = Boolean(ev.isDot || (isLegal && effectiveRuns === 0 && !extraType && !dismissal));
  if (isDot) {
    s.dots++;
    bowler.dots++;
  }

  if (dismissal) {
    s.wickets++;
    s.currentOver.wickets++;
    batter.out = true;
    batter.dismissal = dismissal;
    bowler.wickets++;
    if (dismissal === 'bowled') bowler.bowled++;
  }

  // Wagon wheel sector updates
  if (ev.shotZone && (ev.shotZone === 'leg' || ev.shotZone === 'str' || ev.shotZone === 'off')) {
    s.wagonShots[ev.shotZone]++;
    if (batRuns > 0) s.wagonWheel[ev.shotZone] += batRuns;
  }

  // Token label for lastSix & over summary
  const token = dismissal
    ? 'W'
    : (extraType === 'wd' ? (effectiveRuns > 1 ? `${effectiveRuns}wd` : 'wd')
      : (extraType === 'nb' ? (effectiveRuns > 1 ? `${effectiveRuns}nb` : 'nb')
        : (extraType === 'lb' ? `${effectiveRuns}lb`
          : (extraType === 'b' ? `${effectiveRuns}b` : String(effectiveRuns)))));

  s.lastSix.push(token);
  if (s.lastSix.length > 6) s.lastSix.shift();
  s.currentOver.balls.push(token);

  if (isLegal) {
    s.legalBalls++;
    bowler.legalBalls++;
    if (s.legalBalls % 6 === 0) {
      s.overSummaries.push({
        over: s.currentOver.over,
        runs: s.currentOver.runs,
        wickets: s.currentOver.wickets,
        balls: [...s.currentOver.balls],
        summary: `Ov ${s.currentOver.over}: ${s.currentOver.runs}/${s.currentOver.wickets} (${s.currentOver.balls.join(' ')})`
      });
      s.currentOver = {
        over: s.currentOver.over + 1,
        runs: 0,
        wickets: 0,
        balls: []
      };
    }
  }

  // Balanced team Hype meter awards (symmetric for both teams!)
  if (!ev.skipHype) {
    if (dismissal) addHype(stats, bowlSide, HYPE_RULES.WICKET);
    else if (isDot) addHype(stats, bowlSide, HYPE_RULES.DOT);
    else if (batRuns >= 6) addHype(stats, batSide, HYPE_RULES.SIX);
    else if (batRuns === 4) addHype(stats, batSide, HYPE_RULES.FOUR);
    else if (batRuns > 0) addHype(stats, batSide, HYPE_RULES.SINGLE);
  }

  return s;
}

export function computeTarget(firstInningsRuns = 0, maxOvers = 2) {
  const safeRuns = Math.max(0, Number.isFinite(Number(firstInningsRuns)) ? Math.round(Number(firstInningsRuns)) : 0);
  const overs = Math.max(1, Number.isFinite(Number(maxOvers)) ? Number(maxOvers) : 2);
  // Sanity ceiling allows extras above 36/over while rejecting runaway corrupt values
  const maxSane = Math.round(overs * 48) + 1;
  return clamp(safeRuns + 1, 1, maxSane);
}

export function getSnapshot(stats, activeSide = 'p', ballsBowled = null, target = null) {
  const sideKey = activeSide === 'o' ? 'o' : 'p';
  const s = stats?.sides?.[sideKey] || makeEmptySideState();
  const legalBalls = Number.isFinite(ballsBowled) ? Math.max(0, ballsBowled) : s.legalBalls;
  const maxOvers = Math.max(1, stats?.maxOvers || 2);
  const maxBalls = maxOvers * 6;
  const oversText = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
  const crr = legalBalls > 0 ? round2((s.runs / legalBalls) * 6) : 0;

  let rrr = null;
  if (Number.isFinite(target) && target > 0) {
    const remBalls = Math.max(0, maxBalls - legalBalls);
    const needed = Math.max(0, target - s.runs);
    rrr = remBalls > 0 ? round2((needed / remBalls) * 6) : (needed > 0 ? 99.99 : 0);
  }
  // Smooth early-sample projection (prior of ~8.5 RPO) so 1 lucky boundary ball never projects 144.
  const parRunsPerBall = 8.5 / 6;
  const priorBalls = Math.min(6, Math.max(3, maxBalls * 0.5));
  const rawProjected = legalBalls > 0
    ? (legalBalls >= 6
        ? Math.round((s.runs / legalBalls) * maxBalls)
        : Math.round(((s.runs + parRunsPerBall * priorBalls) / (legalBalls + priorBalls)) * maxBalls))
    : 0;
  const projected = legalBalls > 0 ? clamp(rawProjected, s.runs, maxBalls * 6) : 0;

  let stage;
  if (stats?.format === 'super' || stats?.format === 'super_over') {
    stage = 'Super Over';
  } else if (Number.isFinite(target) && target > 0) {
    stage = 'Chase';
  } else {
    const curOver = Math.floor(legalBalls / 6);
    if (curOver < (stats?.powerplayOvers ?? 1)) stage = 'Powerplay';
    else if (legalBalls >= maxBalls - 6) stage = 'Death Over';
    else stage = 'Middle';
  }

  const batters = Object.values(s.batters).map(b => ({
    ...b,
    sr: b.balls > 0 ? round1((b.runs / b.balls) * 100) : 0
  }));

  const bowlers = Object.values(s.bowlers).map(bw => ({
    ...bw,
    oversText: `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`,
    econ: bw.legalBalls > 0 ? round2((bw.runs / bw.legalBalls) * 6) : 0
  }));

  const activeBowler = s.lastBowlerName && s.bowlers[s.lastBowlerName]
    ? s.bowlers[s.lastBowlerName]
    : null;
  const activeBowlerBowledWkts = activeBowler ? activeBowler.bowled : 0;

  const overSummaries = [...s.overSummaries];
  if (s.currentOver.balls.length > 0) {
    overSummaries.push({
      over: s.currentOver.over,
      runs: s.currentOver.runs,
      wickets: s.currentOver.wickets,
      balls: [...s.currentOver.balls],
      summary: `Ov ${s.currentOver.over}: ${s.currentOver.runs}/${s.currentOver.wickets} (${s.currentOver.balls.join(' ')})`
    });
  }

  return {
    stage,
    runs: s.runs,
    wickets: s.wickets,
    legalBalls,
    oversText,
    crr,
    rrr,
    projected,
    extras: { ...s.extras },
    batters,
    bowlers,
    wagonWheel: { ...s.wagonWheel },
    wagonShots: { ...s.wagonShots },
    overSummaries,
    lastSix: [...s.lastSix],
    pHype: stats?.pHype ?? 0,
    oHype: stats?.oHype ?? 0,
    activeBowlerBowledWkts
  };
}

/**
 * Balanced CPU batting/bowling decision helper that reads the real delivery & match state
 * while respecting the exact same physics, rulebook, and hype rules as human players.
 */
export function createCpuDecision(
  diff = 'normal',
  ball = null,
  pitchProfile = DEFAULT_PITCH_PROFILE,
  rulebook = RULEBOOKS.gully
) {
  const pitch = resolvePitch(pitchProfile);
  const rules = resolveRulebook(rulebook);
  const lvl = (diff === 'easy' || diff === 'pro') ? diff : 'normal';

  function chooseBowl(ctx = {}) {
    const rng = typeof ctx.rng === 'function' ? ctx.rng : Math.random;
    const hype = Number(ctx.hype) || 0;
    const remBalls = Number.isFinite(ctx.remBalls) ? ctx.remBalls : 6;
    const rrr = Number.isFinite(ctx.rrr) ? ctx.rrr : 9;
    const bouncersThisOver = Number.isFinite(ctx.bouncersThisOver) ? ctx.bouncersThisOver : 0;
    const lastBowlType = typeof ctx.lastBowlType === 'string' ? ctx.lastBowlType : '';
    const isFreeHit = Boolean(ctx.isFreeHit);
    const useFinisher = !isFreeHit && hype >= HYPE_RULES.MAX && (lvl === 'pro' ? true : (lvl === 'normal' ? rng() < 0.62 : rng() < 0.12));

    // Exploit pitch characteristics, death overs, and bouncer cap naturally (easy stays hittable & fun!)
    let pool;
    if (lvl === 'easy') {
      pool = ['fast', 'fast', 'fast', 'spin', 'spin', 'bounce'];
      if (remBalls <= 2 && rng() < 0.35) pool.push('york');
    } else {
      pool = ['fast', 'york', 'spin', 'bounce'];
      if (pitch.spinTurn >= 1.2) pool = ['spin', 'spin', 'york', 'fast', 'bounce'];
      else if (pitch.swingFactor >= 1.15) pool = ['fast', 'fast', 'york', 'spin', 'bounce'];
      else if (pitch.bounceRestitution >= 0.74) pool = ['bounce', 'fast', 'york', 'spin'];
      if (remBalls <= 2 || rrr >= 13) pool.push('york', 'york');
    }
    if (isFreeHit) pool = pool.filter((t) => t !== 'bounce');
    if (bouncersThisOver >= (rules.maxBouncersPerOver ?? 2)) {
      pool = pool.filter((t) => t !== 'bounce');
    }
    if (pool.length === 0) pool = ['fast', 'spin'];

    // Avoid bowling the exact same delivery back-to-back unless forced
    const variedPool = lastBowlType && pool.some((t) => t !== lastBowlType)
      ? pool.filter((t) => t !== lastBowlType)
      : pool;
    const bowlType = variedPool[Math.floor(rng() * variedPool.length)];

    // Smart line variation (easy gives hittable middle/slot balls; normal/pro probe channels)
    let aimX, aimZ;
    if (lvl === 'easy') {
      aimX = round2(clamp((rng() - 0.5) * 0.44, -0.26, 0.26));
      aimZ = round2(bowlType === 'york' ? 0.18 + rng() * 0.14 : (bowlType === 'bounce' ? 0.62 + rng() * 0.16 : 0.34 + rng() * 0.22));
    } else {
      const lineChoices = bowlType === 'york'
        ? [-0.14, 0, 0.14]
        : (bowlType === 'spin' ? [-0.36, -0.22, 0.16, 0.34] : [-0.32, -0.08, 0.12, 0.28]);
      const baseLine = lineChoices[Math.floor(rng() * lineChoices.length)];
      const jitter = (rng() - 0.5) * (lvl === 'pro' ? 0.10 : 0.18);
      aimX = round2(clamp(baseLine + jitter, -0.58, 0.58));
      aimZ = round2(
        bowlType === 'york'
          ? 0.08 + rng() * 0.14
          : (bowlType === 'bounce' ? 0.72 + rng() * 0.22 : 0.26 + rng() * 0.38)
      );
    }

    const errRange = lvl === 'easy' ? [0.20, 0.40] : (lvl === 'pro' ? [0.02, 0.11] : [0.08, 0.21]);
    const meterErr = round2(errRange[0] + rng() * (errRange[1] - errRange[0]));

    return { aimX, aimZ, meterErr, bowlType, useFinisher };
  }

  function classifyLength(b, batterEnd) {
    if (!b) return 'good';
    if (b.isFullToss) return 'full_toss';
    const targetZ = batterEnd === 'far' ? WORLD_CONST.FAR_STUMP_Z : WORLD_CONST.NEAR_STUMP_Z;
    if (Number.isFinite(b.pitchBounceZ)) {
      const dist = Math.abs(targetZ - b.pitchBounceZ);
      if (dist < 2.2) return 'yorker';
      if (dist > 6.6) return 'short';
      return 'good';
    }
    if (b.bowlType === 'york') return 'yorker';
    if (b.bowlType === 'bounce') return 'short';
    if (Number.isFinite(b.aimZ)) {
      if (b.aimZ <= 0.2) return 'yorker';
      if (b.aimZ >= 0.7) return 'short';
    }
    return 'good';
  }

  function chooseShot(ballState, ctx = {}) {
    const rng = typeof ctx.rng === 'function' ? ctx.rng : Math.random;
    const hype = Number(ctx.hype) || 0;
    const b = ballState || ball;
    const dir = b?.direction || (ctx.batterEnd === 'far' ? 'to_far' : 'to_near');
    const batterEnd = ctx.batterEnd || (dir === 'to_far' ? 'far' : 'near');
    // Right-hand batter: near end (+Z facing -Z) has +X = leg, -X = off; far end (-Z facing +Z) flips X.
    const offSign = batterEnd === 'far' ? 1 : -1;

    const rrr = Number.isFinite(ctx.rrr) ? ctx.rrr : 8.5;
    const remBalls = Number.isFinite(ctx.remBalls) ? ctx.remBalls : (Number.isFinite(ctx.ballsLeft) ? ctx.ballsLeft : 6);
    const isFreeHit = Boolean(ctx.isFreeHit ?? b?.isFreeHit ?? b?.isNoBall);
    const isPowerplay = Boolean(ctx.isPowerplay || ctx.stage === 'Powerplay');
    const isDeath = remBalls <= 3 || ctx.stage === 'Death Over';
    const isWide = Boolean(b?.isWide);
    const bowlType = b?.bowlType || 'fast';
    const speedKph = Number.isFinite(b?.deliverySpeedKph) ? b.deliverySpeedKph : (Number.isFinite(b?.speedKph) ? b.speedKph : 88);
    const lengthZone = classifyLength(b, batterEnd);

    const wx = b && Number.isFinite(b.worldX) ? b.worldX : ((b?.x || 0) * WORLD_CONST.NORM_X_SCALE);
    const offOffset = wx * offSign; // >0 outside off, <0 on leg

    const roofPenalty = rules.roofOut ? 0.16 : 0;
    const aggression = clamp(
      (lvl === 'pro' ? 0.54 : (lvl === 'easy' ? 0.18 : 0.40))
      + (rrr >= 12 ? (lvl === 'easy' ? 0.12 : 0.22) : (rrr <= 6 ? -0.14 : 0))
      + (isPowerplay ? (lvl === 'easy' ? 0.04 : 0.10) : 0)
      + (isDeath ? (lvl === 'easy' ? 0.08 : 0.16) : 0)
      + (isFreeHit ? (lvl === 'easy' ? 0.22 : 0.40) : 0)
      - roofPenalty,
      0.08,
      lvl === 'easy' ? 0.55 : 0.94
    );

    const useFinisher = hype >= HYPE_RULES.MAX && (lvl === 'pro' ? rng() < 0.90 : (lvl === 'normal' ? rng() < 0.58 : rng() < 0.15));

    // 1. Wide ball: smart batter leaves wides instead of chasing recklessly
    if (isWide && !isFreeHit) {
      const leaveChance = lvl === 'pro' ? 0.88 : (lvl === 'normal' ? 0.68 : 0.32);
      if (rng() < leaveChance) {
        return { shotDir: 0, loft: false, timingErr: 0.30, useFinisher: false, action: 'leave', label: 'AI: LEFT WIDE' };
      }
    }

    // 2. Pick smart shot direction matching real line at batter's end
    let shotDir = 0;
    if (offOffset > 0.20) shotDir = 1; // outside off -> drive/cut off
    else if (offOffset < -0.20) shotDir = -1; // on leg -> flick/pull/sweep leg
    else shotDir = [-1, 0, 1][Math.floor(rng() * 3)];

    let action = 'drive';
    let label = 'AI: COVER DRIVE';
    let loft = false;

    if (useFinisher || isFreeHit || lengthZone === 'full_toss') {
      action = 'slogger';
      loft = rng() < clamp(aggression + 0.32, 0.55, 0.94);
      label = isFreeHit ? 'AI: FREE HIT SMASH' : (lengthZone === 'full_toss' ? 'AI: FULL TOSS PUNISH' : 'AI: FINISHER SLOG');
      if (lengthZone === 'short') shotDir = -1;
    } else if (lengthZone === 'short') {
      const dodgeChance = (lvl === 'pro' ? 0.22 : (lvl === 'normal' ? 0.16 : 0.12)) + (rrr < 8 ? 0.12 : -0.10);
      if (Math.abs(offOffset) < 0.32 && speedKph >= 82 && rng() < clamp(dodgeChance, 0.05, 0.42)) {
        return { shotDir: 0, loft: false, timingErr: 0.30, useFinisher: false, action: 'dodge', label: 'AI: DUCKED BOUNCER' };
      }
      shotDir = -1;
      action = 'pull';
      loft = rng() < clamp(aggression + 0.12, 0.20, 0.85);
      label = loft ? 'AI: PULL SIX BID' : 'AI: PULL SHOT';
    } else if (lengthZone === 'yorker') {
      const defendChance = (lvl === 'pro' ? 0.44 : (lvl === 'normal' ? 0.34 : 0.20)) + (rrr >= 14 ? -0.24 : 0.08);
      if (rng() < clamp(defendChance, 0.08, 0.62)) {
        action = 'defend';
        shotDir = 0;
        loft = false;
        label = 'AI: DUG OUT YORKER';
      } else {
        action = 'yorker_dig';
        shotDir = offOffset > 0.12 ? 1 : 0;
        loft = rng() < clamp(aggression - 0.12, 0.10, 0.55);
        label = 'AI: YORKER FLICK';
      }
    } else if (bowlType === 'spin') {
      const surviveChance = pitch.spinTurn >= 1.25 && rrr < 10 ? 0.24 : 0.10;
      if (rng() < surviveChance) {
        action = 'defend';
        loft = false;
        label = 'AI: BLOCKED SPIN';
      } else if (offOffset > 0.16) {
        shotDir = 1;
        action = 'cut';
        loft = rng() < clamp(aggression, 0.18, 0.78);
        label = loft ? 'AI: LOFTED OVER COVER' : 'AI: LATE CUT';
      } else {
        shotDir = -1;
        action = 'sweep';
        loft = rng() < clamp(aggression + 0.08, 0.22, 0.82);
        label = loft ? 'AI: SLOG SWEEP' : 'AI: SWEEP SHOT';
      }
    } else {
      // Good length fast/medium delivery
      const defendChance = lvl === 'easy'
        ? (isDeath ? 0.24 : 0.38)
        : ((!isDeath && rrr < 7.5 && Math.abs(offOffset) < 0.18) ? 0.22 : 0.08);
      if (rng() < defendChance) {
        action = 'defend';
        shotDir = 0;
        loft = false;
        label = 'AI: DEFENDED';
      } else {
        loft = rng() < clamp(aggression, 0.10, lvl === 'easy' ? 0.34 : 0.80);
        if (shotDir === 1) {
          action = 'drive';
          label = loft ? 'AI: LOFTED DRIVE' : 'AI: COVER DRIVE';
        } else if (shotDir === -1) {
          action = 'flick';
          label = loft ? 'AI: WHIPPED LEG' : 'AI: LEG FLICK';
        } else {
          action = 'straight_drive';
          label = loft ? 'AI: STRAIGHT LOFT' : 'AI: STRAIGHT DRIVE';
        }
      }
    }

    const tRange = lvl === 'easy' ? [0.135, 0.265] : (lvl === 'pro' ? [0.025, 0.135] : [0.055, 0.185]);
    const spinDifficulty = bowlType === 'spin' ? Math.max(0, (pitch.spinTurn - 1) * 0.025) : 0;
    const paceDifficulty = speedKph > 98 ? 0.015 : 0;
    const yorkerDifficulty = lengthZone === 'yorker' && action !== 'defend' ? 0.022 : 0;
    const rawTiming = tRange[0] + rng() * (tRange[1] - tRange[0]) + spinDifficulty + paceDifficulty + yorkerDifficulty;
    const timingErr = round2(clamp(rawTiming - (useFinisher ? 0.03 : 0), 0.01, 0.28));

    return { shotDir, loft, timingErr, useFinisher, action, label };
  }

  const defaultBowl = chooseBowl({});
  const defaultShot = chooseShot(ball, {});

  return {
    diff: lvl,
    chooseBowl,
    chooseShot,
    aimX: defaultBowl.aimX,
    aimZ: defaultBowl.aimZ,
    meterErr: defaultBowl.meterErr,
    bowlType: defaultBowl.bowlType,
    shotDir: defaultShot.shotDir,
    loft: defaultShot.loft,
    timingErr: defaultShot.timingErr,
    action: defaultShot.action,
    label: defaultShot.label,
    useFinisher: defaultBowl.useFinisher
  };
}

// =====================================================================
// Viral v2.5: Daily Gali Rules, Shot Distance, Verdicts, Chyron & Unlocks
// 100% original fictional parody — zero real names, zero raw profanity.
// =====================================================================

const DAILY_GALI_RULES = Object.freeze([
  Object.freeze({
    id: 'boundaries_only',
    title: 'Boundaries Only',
    badge: '4s & 6s NIGHT',
    desc: 'Dots feel illegal tonight — hunt gaps & clear the fence!',
    mods: Object.freeze({ boundaryBonus: 1, maxBouncersPerOver: 2, doubleHype: false, glassBoost: false, freeHitFiesta: false })
  }),
  Object.freeze({
    id: 'bouncer_night',
    title: 'Bouncer Night',
    badge: 'SHORT-BALL SPECIAL',
    desc: 'Extra bouncers allowed — duck smart or pull hard to leg!',
    mods: Object.freeze({ boundaryBonus: 0, maxBouncersPerOver: 4, doubleHype: false, glassBoost: false, freeHitFiesta: false })
  }),
  Object.freeze({
    id: 'glass_alley',
    title: 'Glass Alley',
    badge: 'WINDOW DANGER',
    desc: 'Corner lofted sixes risk shattering a balcony window!',
    mods: Object.freeze({ boundaryBonus: 0, maxBouncersPerOver: 2, doubleHype: false, glassBoost: true, freeHitFiesta: false })
  }),
  Object.freeze({
    id: 'turbo_death',
    title: 'Turbo Death Over',
    badge: 'HIGH STAKES',
    desc: 'Non-stop death-over energy with fast swings and huge finishes.',
    mods: Object.freeze({ boundaryBonus: 0, maxBouncersPerOver: 2, doubleHype: true, glassBoost: false, freeHitFiesta: false })
  }),
  Object.freeze({
    id: 'freehit_fiesta',
    title: 'Free Hit Fiesta',
    badge: 'NO FEAR MODE',
    desc: 'Any overstep or high toss turns into a roaring free hit!',
    mods: Object.freeze({ boundaryBonus: 0, maxBouncersPerOver: 2, doubleHype: false, glassBoost: false, freeHitFiesta: true })
  }),
  Object.freeze({
    id: 'double_hype',
    title: 'Double Hype Turf',
    badge: '2× FINISHER',
    desc: 'Hype meters charge twice as fast — unleash finishers early!',
    mods: Object.freeze({ boundaryBonus: 0, maxBouncersPerOver: 2, doubleHype: true, glassBoost: false, freeHitFiesta: false })
  })
]);

export function getDailyGaliRule(dateInput = Date.now()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const valid = Number.isFinite(d.getTime()) ? d : new Date();
  const y = valid.getFullYear();
  const m = String(valid.getMonth() + 1).padStart(2, '0');
  const day = String(valid.getDate()).padStart(2, '0');
  const key = `${y}-${m}-${day}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = Math.abs(hash) % DAILY_GALI_RULES.length;
  const rule = DAILY_GALI_RULES[idx];
  return {
    dateKey: key,
    id: rule.id,
    title: rule.title,
    badge: rule.badge,
    desc: rule.desc,
    mods: { ...rule.mods }
  };
}

export function estimateShotMeters(power = 0.8, loft = false, runs = 0) {
  const r = Number(runs) || 0;
  if (r <= 0) return 0;
  const p = clamp(Number.isFinite(power) ? power : 0.8, 0.1, 1.5);
  const loftBoost = loft ? 1.0 : 0.0;
  if (r >= 6) {
    return Math.round(clamp(78 + (p - 0.5) * 34 + loftBoost * 8, 78, 114));
  }
  if (r === 4) {
    return Math.round(clamp(58 + (p - 0.3) * 16 + loftBoost * 4, 58, 74));
  }
  if (r >= 2) {
    return Math.round(clamp(24 + p * 14 + loftBoost * 3, 24, 42));
  }
  return Math.round(clamp(12 + p * 12, 12, 26));
}

export function computeMatchVerdict(snap = {}, outcome = 'win', extra = {}) {
  const runs = Number(snap?.runs) || 0;
  const wkts = Number(snap?.wickets) || 0;
  const crr = Number(snap?.crr) || 0;
  const maxSixDist = Number(extra?.maxSixDist) || 0;
  const kaleshCount = Number(extra?.kaleshCount) || 0;
  const glassBroken = Number(extra?.glassBroken) || 0;
  const sixes = Array.isArray(snap?.batters)
    ? snap.batters.reduce((sum, b) => sum + (Number(b?.sixes) || 0), 0)
    : (Number(extra?.sixes) || 0);
  const noBalls = Number(snap?.extras?.nb) || 0;
  const outKey = String(outcome || '').toLowerCase();
  const won = outKey === 'win' || outKey === 'won';
  const tie = outKey === 'tie' || outKey === 'tied';

  if (glassBroken > 0) {
    return {
      title: 'GLASS-BREAKER #1',
      badge: 'WINDOW HAZARD',
      chyron: `BREAKING: ${glassBroken} balcony window${glassBroken > 1 ? 's' : ''} sacrificed to pure batting violence!`,
      roast: 'Society uncle already drafted a WhatsApp invoice.',
      tone: 'chaos'
    };
  }
  if (kaleshCount >= 2) {
    return {
      title: 'KALESH PRESIDENT',
      badge: 'DRAMA CERTIFIED',
      chyron: 'LIVE DEBATE: Match lasted 2 overs, argument lasted 45 minutes!',
      roast: 'Even the umpire needed cutting chai after that [BEEP] appeal.',
      tone: 'chaos'
    };
  }
  if (runs === 0) {
    return {
      title: 'DUCK MERCHANT',
      badge: 'GOLDEN ZERO',
      chyron: 'ALERT: Zero runs scored — bat stayed purely decorative tonight!',
      roast: 'You owe the entire squad samosas and cutting chai.',
      tone: 'roast'
    };
  }
  if (won && (sixes >= 3 || maxSixDist >= 92 || crr >= 18)) {
    return {
      title: 'CERTIFIED GALI DON',
      badge: 'NIGHT TURF KING',
      chyron: `UNSTOPPABLE: ${runs} runs at ${crr.toFixed(1)} CRR — neighborhood in total shock!`,
      roast: maxSixDist >= 90 ? `That ${maxSixDist}m rocket left the pin code.` : 'Bowlers quietly packed their bags.',
      tone: 'hype'
    };
  }
  if (won && wkts === 0) {
    return {
      title: 'YORKER SURVIVOR',
      badge: 'UNBEATEN KNOCK',
      chyron: `CLINICAL: Unbeaten ${runs}/${wkts} — not a single stump rattled!`,
      roast: 'Cooler than the night breeze on the terrace.',
      tone: 'hype'
    };
  }
  if (noBalls >= 2) {
    return {
      title: 'NO-BALL BENEFICIARY',
      badge: 'FREE-HIT LUCK',
      chyron: 'EXCLUSIVE: Extras did half the heavy lifting in this chase!',
      roast: 'We take those free runs and say thank you politely.',
      tone: 'funny'
    };
  }
  if (tie) {
    return {
      title: 'CHAI-SPONSORED TIE',
      badge: 'PHOTO FINISH',
      chyron: 'HEARTSTOPPER: Dead heat under floodlights — rematch demanded!',
      roast: 'Both captains blaming the wet turf patch simultaneously.',
      tone: 'hype'
    };
  }
  if (won) {
    return {
      title: 'ROOFTOP MENACE',
      badge: 'MATCH WINNER',
      chyron: `VICTORY: ${runs}/${wkts} sealed the bragging rights till tomorrow!`,
      roast: 'Drop the challenge link before your friend starts making excuses.',
      tone: 'hype'
    };
  }
  if (wkts >= 3) {
    return {
      title: 'STUMP COLLECTOR TARGET',
      badge: 'COLLAPSE SPECIAL',
      chyron: `COOKED: Wickets fell like dominoes — ${runs}/${wkts} final card!`,
      roast: 'Time to switch off pro ego and warm up with one more game.',
      tone: 'roast'
    };
  }
  return {
    title: 'CHAI-SPONSORED OPENER',
    badge: 'ALMOST CLUTCH',
    chyron: `CLOSE CALL: ${runs}/${wkts} came up just shy under pressure!`,
    roast: 'One better swing and this scorecard belongs in a museum.',
    tone: 'funny'
  };
}

export function getChyronLine(eventType, ctx = {}) {
  const type = String(eventType || '').toLowerCase();
  const dist = Number(ctx?.distM) || 0;
  const player = String(ctx?.player || 'Batter').trim().slice(0, 22);
  const lines = {
    six: `${player} launched one clean into the night sky!`,
    monster_six: dist > 0 ? `MASSIVE ${dist}m MONSTER! Call NASA for ball recovery!` : 'MONSTER SIX! Ball exited the society orbit!',
    duck: `DUCK ALERT: ${player} walked back with a shiny zero!`,
    wicket: `COOKED! Huge wicket sends the whole terrace roaring!`,
    kalesh: 'BREAKING [BEEP]: Full gully kalesh erupts over that call!',
    glass_break: 'WINDOW BROKEN! Society uncle spotted grabbing a megaphone!',
    scooter_pass: 'SCOOTER CROSSING! Quick pause before the gully honk squad passes!',
    finisher: 'FINISHER ARMED! Floodlights flaring for a massive ball!',
    win: 'CHUTNEY TV EXCLUSIVE: Undisputed bragging rights secured!',
    loss: 'HEARTBREAK: So close! Demand a rematch over cutting chai!'
  };
  return lines[type] || 'CHUTNEY TV LIVE: Wild night turf action underway!';
}

export function rollGullyEvent(ctx = {}) {
  const rng = typeof ctx.rng === 'function' ? ctx.rng : Math.random;
  const phase = String(ctx.phase || '');
  const cooldown = Number.isFinite(ctx.ballsSinceEvent) ? ctx.ballsSinceEvent : 99;
  const dailyId = String(ctx.dailyRuleId || '');
  const isCornerSix = Boolean(ctx.isSix && ctx.loft && (ctx.shotZone === 'leg' || ctx.shotZone === 'off'));

  if (phase === 'hit' && isCornerSix && cooldown >= 2) {
    const breakChance = dailyId === 'glass_alley' ? 0.52 : 0.24;
    if (rng() < breakChance) {
      return {
        id: 'glass_break',
        label: 'WINDOW BROKEN!',
        chyron: getChyronLine('glass_break', ctx),
        side: ctx.shotZone === 'leg' ? -1 : 1
      };
    }
    if (rng() < 0.22) {
      return {
        id: 'window_warn',
        label: 'WINDOW CLOSE!',
        chyron: 'CLOSE SHAVE: Ball rattled the 2nd-floor balcony grill!',
        side: ctx.shotZone === 'leg' ? -1 : 1
      };
    }
  }

  if (phase === 'between_balls' && cooldown >= 3 && rng() < 0.06) {
    return {
      id: 'scooter_pass',
      label: 'SCOOTER CROSSING!',
      chyron: getChyronLine('scooter_pass', ctx),
      side: rng() < 0.5 ? -1 : 1
    };
  }
  return null;
}

export const UNLOCK_DEFS = Object.freeze([
  Object.freeze({ id: 'roof_breaker', title: 'Roof Breaker', desc: 'Hit a 90m+ monster six or break a balcony window.', icon: '💥' }),
  Object.freeze({ id: 'zero_duck', title: 'Zero Duck', desc: 'Win a match without losing a wicket for 0 runs.', icon: '🛡️' }),
  Object.freeze({ id: 'kalesh_king', title: 'Kalesh King', desc: 'Survive or trigger 3+ gully disputes.', icon: '📢' }),
  Object.freeze({ id: 'six_machine', title: 'Six Machine', desc: 'Smash 5+ total sixes across matches.', icon: '🔥' }),
  Object.freeze({ id: 'daily_3', title: 'Daily Grinder', desc: 'Reach a 3-day Night Turf streak.', icon: '📅' }),
  Object.freeze({ id: 'chai_champion', title: 'Chai Champion', desc: 'Win 3+ matches under the lights.', icon: '🏆' })
]);

export function evaluateUnlocks(stats = {}, unlockedIds = []) {
  const owned = new Set(Array.isArray(unlockedIds) ? unlockedIds : (unlockedIds instanceof Set ? unlockedIds : []));
  const s = stats || {};
  const checks = [
    ['roof_breaker', (Number(s.maxSixDist) || 0) >= 90 || (Number(s.glassBroken) || 0) >= 1],
    ['zero_duck', Boolean(s.wonZeroDuck)],
    ['kalesh_king', (Number(s.totalKalesh) || 0) >= 3],
    ['six_machine', (Number(s.totalSixes) || 0) >= 5],
    ['daily_3', (Number(s.dailyStreak) || 0) >= 3],
    ['chai_champion', (Number(s.wins) || 0) >= 3]
  ];
  const newlyUnlocked = [];
  for (const [id, ok] of checks) {
    if (ok && !owned.has(id)) {
      owned.add(id);
      const def = UNLOCK_DEFS.find((u) => u.id === id);
      if (def) newlyUnlocked.push(def);
    }
  }
  return {
    unlockedIds: Array.from(owned),
    newlyUnlocked
  };
}
