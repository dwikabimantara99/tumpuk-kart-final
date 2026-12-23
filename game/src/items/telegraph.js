// Incoming item telegraph system: 1.5s pre-impact warning arc, lane lock marker, and readable HUD indicator.

export const TELEGRAPH_SPEC = {
  leadTimeSec: 1.50,
  criticalSec: 0.45,
  arcSegments: 14,
  arcPeakHeight: 3.4,
  warnColorHex: 0xffbe0b,
  dangerColorHex: 0xff1e56,
};

export function createTelegraphState() {
  return {
    active: false,
    threatType: '',
    etaSec: 0,
    fromX: 0,
    fromY: 0,
    fromZ: 0,
    toX: 0,
    toY: 0,
    toZ: 0,
    sideBias: 0,
    critical: false,
  };
}

export function computeThreatArc(fromPos, toPos, segments = TELEGRAPH_SPEC.arcSegments) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const x = fromPos.x + (toPos.x - fromPos.x) * t;
    const z = fromPos.z + (toPos.z - fromPos.z) * t;
    const baseY = fromPos.y + (toPos.y - fromPos.y) * t;
    const lift = Math.sin(t * Math.PI) * TELEGRAPH_SPEC.arcPeakHeight;
    points.push({ x, y: baseY + lift, z });
  }
  return points;
}

export function evaluateIncomingThreat(targetKart, projectiles, trackLength) {
  let nearest = null;
  let bestEta = TELEGRAPH_SPEC.leadTimeSec;

  for (const p of projectiles) {
    if (!p.alive || p.ownerId === targetKart.id) continue;
    let ds = targetKart.s - p.s;
    if (ds < -trackLength * 0.5) ds += trackLength;
    if (ds > trackLength * 0.5) ds -= trackLength;
    if (ds < -4 || ds > 72) continue;

    const relSpeed = Math.max(8, p.speed - targetKart.speed * 0.85);
    const eta = Math.max(0.05, Math.abs(ds) / relSpeed);
    const latDist = Math.abs(p.lat - targetKart.lat);
    if (eta <= bestEta && (p.kind === 'homing' || p.kind === 'aoe' || latDist < 4.5)) {
      bestEta = eta;
      nearest = {
        active: true,
        threatType: p.label,
        etaSec: eta,
        fromX: p.worldX,
        fromY: p.worldY + 0.8,
        fromZ: p.worldZ,
        toX: targetKart.worldX,
        toY: targetKart.worldY + 0.8,
        toZ: targetKart.worldZ,
        sideBias: Math.max(-1, Math.min(1, (p.lat - targetKart.lat) / 5)),
        critical: eta <= TELEGRAPH_SPEC.criticalSec,
      };
    }
  }
  return nearest || createTelegraphState();
}
