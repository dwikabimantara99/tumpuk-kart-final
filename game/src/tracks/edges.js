// Dual-side high-contrast track edges, alternating crimson/cream kerbs, shoulder drag, and guardrail boundaries.

export const EDGE_STYLE = {
  kerbWidth: 1.55,
  kerbSegmentMeters: 4.5,
  shoulderWidth: 4.8,
  wallOffsetExtra: 3.6,
  offroadDragFactor: 0.68,
  wallBounceSpeedKeep: 0.72,
  kerbRedHex: 0xe63946,
  kerbCreamHex: 0xfff8e7,
  asphaltHex: 0x363e4a,
  postHex: 0xfff3d6,
  railAccentHex: 0xd64531,
};

export function classifyLateralZone(lat, roadHalfWidth, onShortcut) {
  if (onShortcut) {
    return { surface: 'shortcut', dragMul: 1.0, outOfBounds: false, wallHitSide: 0 };
  }
  const absLat = Math.abs(lat);
  const kerbOuter = roadHalfWidth + EDGE_STYLE.kerbWidth;
  const wallLimit = roadHalfWidth + EDGE_STYLE.wallOffsetExtra;

  if (absLat <= roadHalfWidth) {
    return { surface: 'asphalt', dragMul: 1.0, outOfBounds: false, wallHitSide: 0 };
  }
  if (absLat <= kerbOuter) {
    return { surface: 'kerb', dragMul: 0.96, outOfBounds: false, wallHitSide: 0 };
  }
  if (absLat < wallLimit) {
    return { surface: 'shoulder', dragMul: EDGE_STYLE.offroadDragFactor, outOfBounds: false, wallHitSide: 0 };
  }
  return {
    surface: 'wall',
    dragMul: EDGE_STYLE.offroadDragFactor,
    outOfBounds: true,
    wallHitSide: lat >= 0 ? 1 : -1,
  };
}

export function clampKartToWalls(kart, roadHalfWidth, onShortcut) {
  if (onShortcut) return false;
  const maxLat = roadHalfWidth + EDGE_STYLE.wallOffsetExtra;
  if (Math.abs(kart.lat) > maxLat) {
    kart.lat = Math.sign(kart.lat) * maxLat;
    kart.latVel = -Math.sign(kart.lat) * Math.max(3.5, Math.abs(kart.latVel) * 0.45);
    kart.speed *= EDGE_STYLE.wallBounceSpeedKeep;
    return true;
  }
  return false;
}
