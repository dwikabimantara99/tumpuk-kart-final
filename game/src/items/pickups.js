// Floating spice-crate item pickup rows and glowing track boost pads placed along each closed spline.

export function createTrackPickups(trackLength, roadHalfWidth) {
  const rows = [0.12, 0.34, 0.56, 0.78, 0.91];
  const pickups = [];
  let id = 1;

  for (const frac of rows) {
    const s = trackLength * frac;
    const laneCount = 4;
    for (let j = 0; j < laneCount; j += 1) {
      const lat = -roadHalfWidth * 0.62 + (j / (laneCount - 1)) * (roadHalfWidth * 1.24);
      pickups.push({
        id: id++,
        s,
        lat,
        active: true,
        respawnTimer: 0,
        spinPhase: j * 0.9 + frac * 12,
      });
    }
  }

  const boostPads = [0.07, 0.36, 0.53, 0.72, 0.88].map((frac, idx) => ({
    id: idx + 1,
    s: trackLength * frac,
    lat: (idx % 2 === 0 ? -1 : 1) * roadHalfWidth * 0.32,
    length: 9.0,
    width: 3.6,
  }));

  return { pickups, boostPads };
}

export function stepPickups(pickups, karts, trackLength, dt, onCollect) {
  for (const box of pickups) {
    box.spinPhase += dt * 2.4;
    if (!box.active) {
      box.respawnTimer -= dt;
      if (box.respawnTimer <= 0) box.active = true;
      continue;
    }
    for (const k of karts) {
      let ds = Math.abs(k.s - box.s);
      if (ds > trackLength * 0.5) ds = trackLength - ds;
      if (ds < 2.2 && Math.abs(k.lat - box.lat) < 2.0) {
        box.active = false;
        box.respawnTimer = 4.2;
        onCollect(k, box);
        break;
      }
    }
  }
}

export function checkBoostPads(boostPads, kart, trackLength) {
  for (const pad of boostPads) {
    let ds = Math.abs(kart.s - pad.s);
    if (ds > trackLength * 0.5) ds = trackLength - ds;
    if (ds < pad.length * 0.55 && Math.abs(kart.lat - pad.lat) < pad.width * 0.65) {
      return pad;
    }
  }
  return null;
}
