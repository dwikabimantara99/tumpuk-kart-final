// Staggered 2x4 starting grid placement, 3-2-1-GO gantry countdown lights, and launch-boost timing window.

export const GRID_LAYOUT = {
  rowSpacingMeters: 5.2,
  staggerOffsetMeters: 1.8,
  laneOffsetMeters: 3.2,
  firstRowBehindStart: 5.8,
  countdownTotalSec: 3.15,
};

export function computeGridSlots(racerCount, trackLength) {
  const slots = [];
  for (let i = 0; i < racerCount; i += 1) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const behind = GRID_LAYOUT.firstRowBehindStart + row * GRID_LAYOUT.rowSpacingMeters + col * GRID_LAYOUT.staggerOffsetMeters;
    const s = (trackLength - behind % trackLength) % trackLength;
    const lat = col === 0 ? -GRID_LAYOUT.laneOffsetMeters : GRID_LAYOUT.laneOffsetMeters;
    slots.push({ slotIndex: i, s, lat, row, col });
  }
  return slots;
}

export function createCountdownState() {
  return {
    remaining: GRID_LAYOUT.countdownTotalSec,
    lightsLit: 0,
    phaseLabel: '3',
    goFlashTimer: 0,
    started: false,
    launchEligible: false,
  };
}

export function stepGridCountdown(cd, throttleHeld, dt) {
  if (cd.started) {
    if (cd.goFlashTimer > 0) cd.goFlashTimer = Math.max(0, cd.goFlashTimer - dt);
    return { justStarted: false, launchBoost: false };
  }

  cd.remaining = Math.max(0, cd.remaining - dt);
  if (cd.remaining > 2.1) {
    cd.lightsLit = 1;
    cd.phaseLabel = '3';
  } else if (cd.remaining > 1.1) {
    cd.lightsLit = 2;
    cd.phaseLabel = '2';
    cd.launchEligible = throttleHeld;
  } else if (cd.remaining > 0.05) {
    cd.lightsLit = 3;
    cd.phaseLabel = '1';
    cd.launchEligible = throttleHeld;
  } else {
    cd.lightsLit = 4; // all green
    cd.phaseLabel = 'GO!';
    cd.started = true;
    cd.goFlashTimer = 0.95;
    return { justStarted: true, launchBoost: cd.launchEligible && throttleHeld };
  }
  return { justStarted: false, launchBoost: false };
}
