// Discoverable risk-reward shortcuts: 2 visible island bypasses per track with high-stack wobble risk.

export const SHORTCUT_RULES = {
  minSpeedFracNoBoost: 0.72,
  safeStackLimit: 3,
  highStackDragPenalty: 0.08,
  shortcutSurfaceBoost: 1.06,
  discoveryBonusPts: 150,
};

export function createTrackShortcuts(trackId, trackLength, roadHalfWidth) {
  const s1 = trackLength * 0.27;
  const s2 = trackLength * 0.68;
  const side1 = 1; // right-hand coastal wooden ramp & archway (clearly visible in Shot 3!)
  const side2 = -1; // left-hand volcanic canyon cut

  return [
    {
      id: `${trackId}_sc1`,
      label: 'TIMBER RAMP SHORTCUT',
      startS: s1,
      endS: (s1 + trackLength * 0.095) % trackLength,
      side: side1,
      entryLat: side1 * (roadHalfWidth + 1.8),
      peakLat: side1 * (roadHalfWidth + 10.5),
      width: 5.8,
      rampLift: 2.1,
      timeSavedSec: 1.8,
      discovered: false,
    },
    {
      id: `${trackId}_sc2`,
      label: 'LAVA ARCH SHORTCUT',
      startS: s2,
      endS: (s2 + trackLength * 0.09) % trackLength,
      side: side2,
      entryLat: side2 * (roadHalfWidth + 1.8),
      peakLat: side2 * (roadHalfWidth + 9.8),
      width: 5.5,
      rampLift: 1.7,
      timeSavedSec: 1.6,
      discovered: false,
    },
  ];
}

export function getShortcutLatAt(sc, s, trackLength) {
  const span = (sc.endS - sc.startS + trackLength) % trackLength;
  const offset = (s - sc.startS + trackLength) % trackLength;
  if (offset > span) return null;
  const t = offset / Math.max(1, span);
  const arch = Math.sin(t * Math.PI);
  const lat = sc.entryLat + (sc.peakLat - sc.entryLat) * arch;
  const lift = sc.rampLift * arch;
  return { t, lat, lift, halfWidth: sc.width * 0.5 };
}

export function checkShortcutEntry(kart, shortcuts, trackLength) {
  for (const sc of shortcuts) {
    const sample = getShortcutLatAt(sc, kart.s, trackLength);
    if (!sample) continue;
    const dist = Math.abs(kart.lat - sample.lat);
    if (dist <= sample.halfWidth + 1.4) {
      if (!sc.discovered && kart.isPlayer) {
        sc.discovered = true;
        kart.shortcutsFound += 1;
      }
      const stackRisk = kart.tower.crates > SHORTCUT_RULES.safeStackLimit;
      const speedBonus = kart.boost.timer > 0 || !stackRisk
        ? SHORTCUT_RULES.shortcutSurfaceBoost
        : 1.0 - SHORTCUT_RULES.highStackDragPenalty;
      return {
        onShortcut: true,
        shortcut: sc,
        lift: sample.lift,
        speedMul: speedBonus,
        extraSway: stackRisk ? 1.55 : 1.0,
      };
    }
  }
  return { onShortcut: false, shortcut: null, lift: 0, speedMul: 1.0, extraSway: 1.0 };
}
