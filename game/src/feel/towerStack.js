// TUMPUK signature mechanic: spice crate stacking on low rear rack (<=1.2x kart height).
// Each crate grants +2.8% top speed (max 6 = +16.8%) while raising sway risk on rough corners & shortcuts.

export const TOWER_SPEC = {
  maxCrates: 6,
  speedBonusPerCrate: 0.028,
  maxVisualHeightRatio: 1.18,
  swayStiffness: 18.0,
  swayDamping: 5.4,
  apexStabilizeBonus: 2.35,
  toppleThreshold: 1.0,
  shortcutSwayMultiplier: 1.55,
};

export const CRATE_PALETTE = [
  { spice: 'Turmeric', bodyHex: 0xd9822b, bandHex: 0xffd166 },
  { spice: 'Clove', bodyHex: 0x8d4a2b, bandHex: 0xff6b35 },
  { spice: 'Nutmeg', bodyHex: 0xb35c2e, bandHex: 0xf4a261 },
  { spice: 'Cinnamon', bodyHex: 0x9e3223, bandHex: 0xff9f1c },
  { spice: 'Pandan', bodyHex: 0x4b7f52, bandHex: 0x80ed99 },
  { spice: 'Saffron', bodyHex: 0xc94a1f, bandHex: 0xffe066 },
];

export function createTowerState(initialCrates = 0) {
  return {
    crates: Math.max(0, Math.min(TOWER_SPEC.maxCrates, initialCrates)),
    sway: 0,
    swayVel: 0,
    stress: 0,
    riskLevel: 'SAFE',
    toppleFlash: 0,
    cratesDroppedLast: 0,
  };
}

export function addSpiceCrate(tower, count = 1) {
  const before = tower.crates;
  tower.crates = Math.min(TOWER_SPEC.maxCrates, tower.crates + count);
  return tower.crates - before;
}

export function getTowerSpeedMultiplier(tower) {
  return 1 + tower.crates * TOWER_SPEC.speedBonusPerCrate;
}

export function toppleTower(tower, keepCrates = 1) {
  const dropped = Math.max(0, tower.crates - keepCrates);
  tower.crates = Math.min(tower.crates, keepCrates);
  tower.sway = 0;
  tower.swayVel = 0;
  tower.stress = 0;
  tower.riskLevel = 'SAFE';
  tower.toppleFlash = 0.85;
  tower.cratesDroppedLast = dropped;
  return dropped;
}

export function stepTowerBalance(tower, lateralG, onApexLine, onShortcut, drifting, dt) {
  if (tower.toppleFlash > 0) tower.toppleFlash = Math.max(0, tower.toppleFlash - dt);
  if (tower.crates <= 0) {
    tower.sway = 0;
    tower.swayVel = 0;
    tower.stress = 0;
    tower.riskLevel = 'SAFE';
    return { toppled: false, swayAngle: 0, speedMul: 1.0 };
  }

  const heightFactor = 0.42 + (tower.crates / TOWER_SPEC.maxCrates) * 0.92;
  const shortcutFactor = onShortcut ? TOWER_SPEC.shortcutSwayMultiplier : 1.0;
  const driftControl = drifting ? 0.82 : 1.0;
  const apexStabilizer = onApexLine ? 0.42 : 1.0;
  const torque = lateralG * heightFactor * shortcutFactor * driftControl * apexStabilizer;

  const damping = TOWER_SPEC.swayDamping * (onApexLine ? TOWER_SPEC.apexStabilizeBonus : 1.0);
  const accel = torque - tower.sway * TOWER_SPEC.swayStiffness - tower.swayVel * damping;
  tower.swayVel += accel * dt;
  tower.sway += tower.swayVel * dt;

  const absSway = Math.abs(tower.sway);
  if (absSway > 0.62 && !onApexLine) {
    tower.stress = Math.min(1.15, tower.stress + dt * (absSway - 0.56) * (0.9 + tower.crates * 0.18));
  } else {
    const recovery = onApexLine ? 1.85 : 0.72;
    tower.stress = Math.max(0, tower.stress - dt * recovery);
  }

  let toppled = false;
  if (tower.stress >= TOWER_SPEC.toppleThreshold && tower.crates >= 3) {
    toppleTower(tower, 1);
    toppled = true;
  }

  tower.riskLevel = tower.stress > 0.55 || (tower.crates >= 5 && absSway > 0.35)
    ? 'RISK!'
    : tower.crates >= 4
      ? 'HOT'
      : 'SAFE';

  return {
    toppled,
    swayAngle: Math.max(-0.48, Math.min(0.48, tower.sway * 0.52)),
    speedMul: getTowerSpeedMultiplier(tower),
  };
}
