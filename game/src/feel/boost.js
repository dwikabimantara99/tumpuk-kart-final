// Boost state machine: drift-release bursts, track boost pads, launch start, FOV surge, flame & speed-line readouts.

export const BOOST_SPEC = {
  padDuration: 1.15,
  padSpeedMul: 1.32,
  launchDuration: 1.05,
  launchSpeedMul: 1.30,
  itemSurgeDuration: 1.55,
  itemSurgeMul: 1.35,
  overdriveDuration: 3.4,
  overdriveMul: 1.44,
  baseFov: 60,
  maxFovBonus: 13,
};

export function createBoostState() {
  return {
    timer: 0,
    maxDuration: 1.0,
    speedMul: 1.0,
    flameHex: 0xffae00,
    flameScale: 0,
    fovBonus: 0,
    speedLineStrength: 0,
    source: 'none',
    offroadImmune: false,
  };
}

export function triggerBoost(boost, duration, speedMul, flameHex, source, offroadImmune = false) {
  if (speedMul >= boost.speedMul || boost.timer < duration * 0.65) {
    boost.timer = Math.max(boost.timer, duration);
    boost.maxDuration = Math.max(duration, 0.25);
    boost.speedMul = Math.max(boost.speedMul, speedMul);
    boost.flameHex = flameHex;
    boost.source = source;
    boost.offroadImmune = boost.offroadImmune || offroadImmune;
  }
}

export function applyBoostImpulse(boost, dt) {
  if (boost.timer > 0) {
    boost.timer = Math.max(0, boost.timer - dt);
    const ratio = Math.min(1, boost.timer / Math.max(0.25, boost.maxDuration));
    const targetFlame = 0.72 + ratio * 0.78;
    const targetFov = BOOST_SPEC.maxFovBonus * Math.min(1, (boost.speedMul - 1.0) / 0.4);
    const targetLines = Math.min(1, 0.45 + (boost.speedMul - 1.0) * 1.45);
    boost.flameScale += (targetFlame - boost.flameScale) * Math.min(1, dt * 16);
    boost.fovBonus += (targetFov - boost.fovBonus) * Math.min(1, dt * 10);
    boost.speedLineStrength += (targetLines - boost.speedLineStrength) * Math.min(1, dt * 12);
    if (boost.timer === 0) {
      boost.speedMul = 1.0;
      boost.source = 'none';
      boost.offroadImmune = false;
    }
  } else {
    boost.flameScale += (0 - boost.flameScale) * Math.min(1, dt * 10);
    boost.fovBonus += (0 - boost.fovBonus) * Math.min(1, dt * 7);
    boost.speedLineStrength += (0 - boost.speedLineStrength) * Math.min(1, dt * 9);
  }
  return {
    speedMul: boost.timer > 0 ? boost.speedMul : 1.0,
    offroadImmune: boost.timer > 0 && boost.offroadImmune,
    flameScale: boost.flameScale,
    fovBonus: boost.fovBonus,
    speedLineStrength: boost.speedLineStrength,
  };
}
