// Intentional 3-tier kart drift dynamics: hop initiation, slip yaw, counter-steer, and Cyan/Amber/Magenta spark tiers.

export const DRIFT_TIERS = [
  { tier: 0, label: '', minCharge: 0.0, boostSec: 0.0, speedMul: 1.0, sparkHex: 0xffffff, uiColor: '#94a3b8' },
  { tier: 1, label: 'CYAN', minCharge: 0.55, boostSec: 0.85, speedMul: 1.18, sparkHex: 0x00f0ff, uiColor: '#00f0ff' },
  { tier: 2, label: 'AMBER', minCharge: 1.35, boostSec: 1.45, speedMul: 1.28, sparkHex: 0xffae00, uiColor: '#ffae00' },
  { tier: 3, label: 'MAGENTA', minCharge: 2.35, boostSec: 2.15, speedMul: 1.39, sparkHex: 0xff2ec4, uiColor: '#ff2ec4' },
];

export const DRIFT_TUNING = {
  minEntrySpeedFrac: 0.42,
  hopDuration: 0.09,
  hopHeight: 0.24,
  baseYawAngle: 0.44,
  maxYawAngle: 0.58,
  inwardSteerBias: 1.38,
  outwardSteerBias: 0.42,
  chargeBaseRate: 1.05,
  apexChargeBonus: 0.45,
};

export function createDriftState() {
  return {
    active: false,
    dir: 0,
    hopTimer: 0,
    charge: 0,
    tier: 0,
    visualYaw: 0,
    sparkIntensity: 0,
    skidActive: false,
  };
}

export function resolveDriftTier(charge) {
  let matched = DRIFT_TIERS[0];
  for (let i = 1; i < DRIFT_TIERS.length; i += 1) {
    if (charge >= DRIFT_TIERS[i].minCharge) matched = DRIFT_TIERS[i];
  }
  return matched;
}

export function stepDriftCharge(drift, input, kart, dt, onApexLine) {
  const speedFrac = kart.maxSpeed > 0 ? kart.speed / kart.maxSpeed : 0;
  let releasedTier = null;

  if (kart.spinTimer > 0) {
    drift.active = false;
    drift.dir = 0;
    drift.charge = 0;
    drift.tier = 0;
    drift.skidActive = false;
    drift.sparkIntensity = 0;
    drift.visualYaw += (0 - drift.visualYaw) * Math.min(1, dt * 10);
    return { releasedTier: null, steerRateMul: 1.0, hopOffset: 0 };
  }

  if (!drift.active) {
    if (input.drift && Math.abs(input.steer) > 0.15 && speedFrac >= DRIFT_TUNING.minEntrySpeedFrac) {
      drift.active = true;
      drift.dir = input.steer > 0 ? 1 : -1;
      drift.hopTimer = DRIFT_TUNING.hopDuration;
      drift.charge = 0.08;
      drift.tier = 0;
    }
  } else {
    if (!input.drift || speedFrac < 0.28) {
      const tierSpec = resolveDriftTier(drift.charge);
      if (tierSpec.tier > 0) releasedTier = tierSpec;
      drift.active = false;
      drift.dir = 0;
      drift.charge = 0;
      drift.tier = 0;
      drift.skidActive = false;
      drift.sparkIntensity = 0;
    } else {
      const steerAlign = input.steer * drift.dir;
      const chargeMult = DRIFT_TUNING.chargeBaseRate + Math.max(0, steerAlign) * 0.55 + (onApexLine ? DRIFT_TUNING.apexChargeBonus : 0);
      drift.charge += dt * chargeMult * (0.85 + kart.stats.boostCharge * 0.35);
      drift.tier = resolveDriftTier(drift.charge).tier;
      drift.skidActive = true;
      drift.sparkIntensity = Math.min(1, 0.35 + drift.tier * 0.25);
    }
  }

  if (drift.hopTimer > 0) drift.hopTimer = Math.max(0, drift.hopTimer - dt);
  const hopPhase = drift.hopTimer > 0 ? Math.sin((drift.hopTimer / DRIFT_TUNING.hopDuration) * Math.PI) : 0;
  const targetYaw = drift.active
    ? drift.dir * (DRIFT_TUNING.baseYawAngle + Math.min(0.14, drift.tier * 0.045) + (input.steer * drift.dir > 0 ? 0.06 : -0.05))
    : 0;
  drift.visualYaw += (targetYaw - drift.visualYaw) * Math.min(1, dt * 11);

  let steerRateMul = 1.0;
  if (drift.active) {
    const inward = input.steer * drift.dir > 0;
    steerRateMul = inward ? DRIFT_TUNING.inwardSteerBias : DRIFT_TUNING.outwardSteerBias;
  }

  return {
    releasedTier,
    steerRateMul,
    hopOffset: hopPhase * DRIFT_TUNING.hopHeight,
  };
}
