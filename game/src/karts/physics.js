// Kart forward & lateral physics along track spline (s, lat) integrating drift, boost, stack sway, shortcuts, and walls.

import { stepDriftCharge } from '../feel/drift.js';
import { applyBoostImpulse, triggerBoost } from '../feel/boost.js';
import { stepSingleSpin, triggerSingleSpin } from '../feel/spinOnce.js';
import { stepTowerBalance } from '../feel/towerStack.js';
import { scoreApexLine } from '../tracks/lines.js';
import { checkShortcutEntry } from '../tracks/shortcuts.js';
import { classifyLateralZone, clampKartToWalls } from '../tracks/edges.js';

export const KART_PHYSICS = {
  baseTopSpeed: 39.5,
  statSpeedSpan: 4.5,
  baseAccel: 22.5,
  brakeDecel: 34.0,
  coastDecel: 9.5,
  lateralSpeedMax: 16.5,
  lateralResponse: 8.6,
};

export function stepKartPhysics(kart, input, worldCtx, dt, onTopple, onDriftBoost) {
  const { spline, roadHalfWidth, shortcuts, started } = worldCtx;
  const frame = spline.sample(kart.s);

  if (kart.shieldTimer > 0) {
    kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
    if (kart.shieldTimer === 0) kart.shieldActive = false;
  }

  const spinInfo = stepSingleSpin(kart.spin, dt);
  kart.spinTimer = kart.spin.active ? 1 : 0;

  if (!started) {
    kart.speed = 0;
    kart.latVel = 0;
    const pt = spline.pointAt(kart.s, kart.lat, 0);
    kart.worldX = pt.x;
    kart.worldY = pt.y;
    kart.worldZ = pt.z;
    kart.heading = Math.atan2(pt.frame.tx, pt.frame.tz);
    kart.onApex = false;
    kart.onShortcut = false;
    return { spinInfo, boostInfo: applyBoostImpulse(kart.boost, dt) };
  }

  const apex = scoreApexLine(kart.lat, frame.curvature, roadHalfWidth);
  kart.onApex = apex.onApexLine;

  const sc = checkShortcutEntry(kart, shortcuts, spline.length);
  kart.onShortcut = sc.onShortcut;
  const zone = classifyLateralZone(kart.lat, roadHalfWidth, sc.onShortcut);

  const driftRes = stepDriftCharge(kart.drift, input, kart, dt, apex.onApexLine);
  if (driftRes.releasedTier) {
    const t = driftRes.releasedTier;
    triggerBoost(kart.boost, t.boostSec, t.speedMul, t.sparkHex, `drift-${t.tier}`);
    onDriftBoost(kart, t.tier);
  }

  const boostInfo = applyBoostImpulse(kart.boost, dt);
  const lateralG = (Math.abs(frame.curvature) * kart.speed * 0.42 + Math.abs(input.steer) * 0.95) *
    (input.steer >= 0 ? 1 : -1) * sc.extraSway;
  const towerRes = stepTowerBalance(kart.tower, lateralG, apex.onApexLine, sc.onShortcut, kart.drift.active, dt);
  kart.towerSwayAngle = towerRes.swayAngle;

  if (towerRes.toppled) {
    const spun = triggerSingleSpin(kart.spin, kart, 'TOPPLE');
    if (spun) onTopple(kart, kart.tower.cratesDroppedLast);
  }

  const paceMul = input.paceMul ?? 1.0;
  const surfaceMul = boostInfo.offroadImmune ? 1.0 : zone.dragMul;
  const targetMaxSpeed = (KART_PHYSICS.baseTopSpeed + kart.stats.topSpeed * KART_PHYSICS.statSpeedSpan) *
    towerRes.speedMul * apex.speedMul * sc.speedMul * boostInfo.speedMul * surfaceMul * paceMul;
  kart.maxSpeed = targetMaxSpeed;

  if (spinInfo.spinning) {
    kart.speed = Math.max(8, kart.speed - 14 * dt);
  } else if (input.throttle > 0) {
    const accel = KART_PHYSICS.baseAccel * (0.85 + kart.stats.accel * 0.35) * (boostInfo.speedMul > 1.05 ? 1.85 : 1.0);
    if (kart.speed < targetMaxSpeed) {
      kart.speed = Math.min(targetMaxSpeed, kart.speed + accel * input.throttle * dt);
    } else {
      kart.speed += (targetMaxSpeed - kart.speed) * Math.min(1, dt * 4.0);
    }
  } else if (input.brake > 0) {
    kart.speed = Math.max(0, kart.speed - KART_PHYSICS.brakeDecel * input.brake * dt);
  } else {
    kart.speed = Math.max(0, kart.speed - KART_PHYSICS.coastDecel * dt);
  }

  // Steer laterally; curvature centrifugal force pulls kart outward unless counter-steered or drifting.
  const centrifugal = -frame.curvature * kart.speed * kart.speed * 0.085;
  const steerCmd = spinInfo.spinning ? 0 : input.steer;
  kart.steer = steerCmd;
  const targetLatVel = steerCmd * KART_PHYSICS.lateralSpeedMax * driftRes.steerRateMul * (0.8 + kart.stats.driftGrip * 0.3) + centrifugal;
  kart.latVel += (targetLatVel - kart.latVel) * Math.min(1, dt * KART_PHYSICS.lateralResponse);

  kart.prevS = kart.s;
  kart.s = ((kart.s + kart.speed * dt) % spline.length + spline.length) % spline.length;
  kart.lat += kart.latVel * dt;
  clampKartToWalls(kart, roadHalfWidth, sc.onShortcut);

  const pt = spline.pointAt(kart.s, kart.lat, sc.lift + driftRes.hopOffset);
  kart.worldX = pt.x;
  kart.worldY = pt.y;
  kart.worldZ = pt.z;
  kart.heading = Math.atan2(pt.frame.tx, pt.frame.tz);
  kart.wheelSpin = (kart.wheelSpin + kart.speed * dt * 1.65) % (Math.PI * 2);

  return { spinInfo, boostInfo };
}
