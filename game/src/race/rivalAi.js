// Competitive pack-racing AI: apex-seeking steering, tactical drift & item use, shortcut attempts, fair rubber-banding.

export const RIVAL_PROFILES = [
  { skill: 0.99, aggression: 0.78, shortcutChance: 0.65, driftSkill: 0.88 },
  { skill: 0.96, aggression: 0.70, shortcutChance: 0.55, driftSkill: 0.82 },
  { skill: 0.94, aggression: 0.64, shortcutChance: 0.45, driftSkill: 0.78 },
  { skill: 0.92, aggression: 0.58, shortcutChance: 0.40, driftSkill: 0.74 },
  { skill: 0.90, aggression: 0.52, shortcutChance: 0.35, driftSkill: 0.70 },
  { skill: 0.88, aggression: 0.48, shortcutChance: 0.30, driftSkill: 0.66 },
  { skill: 0.86, aggression: 0.45, shortcutChance: 0.25, driftSkill: 0.62 },
];

export function stepRivalAi(kart, ctx, dt) {
  const profile = RIVAL_PROFILES[(kart.id - 1) % RIVAL_PROFILES.length] || RIVAL_PROFILES[0];
  let targetLat = ctx.idealLat + kart.aiLaneBias;

  // Attempt nearby shortcut if stack is manageable or boost is active.
  if (ctx.upcomingShortcut && (kart.tower.crates <= 3 || kart.boost.timer > 0.2) && profile.shortcutChance > 0.42) {
    targetLat = ctx.upcomingShortcut.targetLat;
  }

  // Steer smoothly toward target lateral position, nudging around closely packed neighbors.
  for (const other of ctx.nearbyKarts) {
    if (other.id === kart.id) continue;
    const ds = other.s - kart.s;
    if (ds > 0 && ds < 9 && Math.abs(other.lat - kart.lat) < 2.6) {
      targetLat += kart.lat >= other.lat ? 2.8 : -2.8;
    }
  }

  const latError = targetLat - kart.lat;
  const steer = Math.max(-1, Math.min(1, latError * 0.24));
  const sharpTurn = Math.abs(ctx.curvature) > 0.011;
  const drift = sharpTurn && kart.speed > kart.maxSpeed * 0.62 && profile.driftSkill > 0.65 && Math.abs(steer) > 0.22;

  // Fair pack rubber-banding keeps photo-finishes tight without unfair teleporting.
  const progressGap = ctx.playerProgress - kart.lap.progressMeters;
  let paceMul = profile.skill;
  if (progressGap > 24) paceMul = Math.min(1.07, paceMul + 0.065);
  else if (progressGap < -35) paceMul = Math.max(0.84, paceMul - 0.06);

  kart.aiItemCooldown = Math.max(0, (kart.aiItemCooldown || 0) - dt);
  const useItem = Boolean(kart.heldItem) && kart.aiItemCooldown <= 0 && (
    kart.heldItem.kind === 'boost' ||
    kart.heldItem.kind === 'boost2' ||
    kart.heldItem.kind === 'overdrive' ||
    kart.heldItem.kind === 'defense' ||
    kart.heldItem.kind === 'comeback' ||
    (ctx.hasTargetAhead && profile.aggression > 0.5)
  );
  if (useItem) kart.aiItemCooldown = 2.6;

  return {
    throttle: 1,
    brake: 0,
    steer,
    drift,
    useItem,
    paceMul,
  };
}
