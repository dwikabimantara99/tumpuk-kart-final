// Ideal racing line corridor: curvature-hugging apex path that boosts drift charge and stabilizes TUMPUK stacks.

export const RACING_LINE_SPEC = {
  corridorHalfWidth: 2.35,
  apexGripBonus: 1.05,
  apexSpeedBonus: 1.035,
  chevronSpacingMeters: 22,
  lineHex: 0xffd166,
  grooveHex: 0x222a38,
};

export function idealLateralAt(curvature, roadHalfWidth) {
  const usable = Math.max(2.5, roadHalfWidth - 2.1);
  // Hug inside apex proportional to track curvature sign.
  const clamped = Math.max(-1, Math.min(1, curvature * 42));
  return -clamped * usable * 0.78;
}

export function scoreApexLine(kartLat, curvature, roadHalfWidth) {
  const targetLat = idealLateralAt(curvature, roadHalfWidth);
  const offset = Math.abs(kartLat - targetLat);
  const onApexLine = offset <= RACING_LINE_SPEC.corridorHalfWidth;
  const accuracy = Math.max(0, 1 - offset / (RACING_LINE_SPEC.corridorHalfWidth * 1.6));
  return {
    onApexLine,
    targetLat,
    accuracy,
    speedMul: onApexLine ? RACING_LINE_SPEC.apexSpeedBonus : 1.0,
  };
}
