// Exact single-360-degree spin hit recovery invariant: 2*PI rotation over 0.72s + 1.60s invulnerability frames.

export const SPIN_ONCE_SPEC = {
  durationSec: 0.72,
  invulnSec: 1.60,
  fullTurnRad: Math.PI * 2,
  speedRetainFactor: 0.42,
  badgeHoldSec: 1.25,
};

export function createSpinState() {
  return {
    active: false,
    elapsed: 0,
    angleRad: 0,
    invulnTimer: 0,
    badgeTimer: 0,
    vortexScale: 0,
    reason: '',
    spinCount: 0,
  };
}

export function triggerSingleSpin(spin, kart, reason = 'HIT') {
  if (spin.active || spin.invulnTimer > 0) return false;
  if (kart.shieldActive) {
    kart.shieldActive = false;
    spin.invulnTimer = 0.65;
    return false;
  }
  spin.active = true;
  spin.elapsed = 0;
  spin.angleRad = 0;
  spin.invulnTimer = SPIN_ONCE_SPEC.durationSec + SPIN_ONCE_SPEC.invulnSec;
  spin.badgeTimer = SPIN_ONCE_SPEC.badgeHoldSec;
  spin.vortexScale = 1.0;
  spin.reason = reason;
  spin.spinCount += 1;
  kart.speed *= SPIN_ONCE_SPEC.speedRetainFactor;
  return true;
}

export function stepSingleSpin(spin, dt) {
  if (spin.invulnTimer > 0) {
    spin.invulnTimer = Math.max(0, spin.invulnTimer - dt);
  }
  if (spin.badgeTimer > 0) {
    spin.badgeTimer = Math.max(0, spin.badgeTimer - dt);
  }
  if (!spin.active) {
    spin.angleRad = 0;
    spin.vortexScale += (0 - spin.vortexScale) * Math.min(1, dt * 10);
    return {
      spinning: false,
      angleRad: 0,
      blinkHidden: spin.invulnTimer > 0 && Math.floor(spin.invulnTimer * 14) % 2 === 0,
      vortexScale: spin.vortexScale,
    };
  }

  spin.elapsed += dt;
  const progress = Math.min(1, spin.elapsed / SPIN_ONCE_SPEC.durationSec);
  // Ease-out quadratic guarantees exact 0 -> 2*PI rotation once, never 0.5x or 2x.
  const eased = 1 - (1 - progress) * (1 - progress);
  spin.angleRad = SPIN_ONCE_SPEC.fullTurnRad * eased;
  spin.vortexScale = 0.85 + Math.sin(progress * Math.PI) * 0.55;

  if (progress >= 1) {
    spin.active = false;
    spin.elapsed = 0;
    spin.angleRad = 0;
  }

  return {
    spinning: spin.active,
    angleRad: spin.angleRad,
    blinkHidden: false,
    vortexScale: spin.vortexScale,
  };
}
