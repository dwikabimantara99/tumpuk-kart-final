// Closed arc-length parameterized Catmull-Rom spline with Frenet frames, curvature, and grounded island heightfield.

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

export function buildTrackSpline(rawPoints, samplesPerSeg = 36) {
  const n = rawPoints.length;
  const dense = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = rawPoints[(i - 1 + n) % n];
    const p1 = rawPoints[i];
    const p2 = rawPoints[(i + 1) % n];
    const p3 = rawPoints[(i + 2) % n];
    for (let k = 0; k < samplesPerSeg; k += 1) {
      const t = k / samplesPerSeg;
      dense.push([
        catmull(p0[0], p1[0], p2[0], p3[0], t),
        catmull(p0[1], p1[1], p2[1], p3[1], t),
        catmull(p0[2], p1[2], p2[2], p3[2], t),
      ]);
    }
  }

  const totalSamples = dense.length;
  const cumLen = new Float64Array(totalSamples + 1);
  for (let i = 0; i < totalSamples; i += 1) {
    const a = dense[i];
    const b = dense[(i + 1) % totalSamples];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    cumLen[i + 1] = cumLen[i] + Math.hypot(dx, dy, dz);
  }
  const length = cumLen[totalSamples];

  // Resample uniformly every ~1.5m into an evenly spaced arc-length lookup table.
  const count = Math.max(360, Math.round(length / 1.6));
  const step = length / count;
  const frames = new Array(count);
  let cursor = 0;

  for (let i = 0; i < count; i += 1) {
    const targetS = i * step;
    while (cursor < totalSamples - 1 && cumLen[cursor + 1] < targetS) cursor += 1;
    const segLen = Math.max(1e-6, cumLen[cursor + 1] - cumLen[cursor]);
    const frac = (targetS - cumLen[cursor]) / segLen;
    const a = dense[cursor];
    const b = dense[(cursor + 1) % totalSamples];
    frames[i] = {
      s: targetS,
      x: a[0] + (b[0] - a[0]) * frac,
      y: a[1] + (b[1] - a[1]) * frac,
      z: a[2] + (b[2] - a[2]) * frac,
      tx: 0, ty: 0, tz: 1,
      rx: 1, ry: 0, rz: 0,
      curvature: 0,
    };
  }

  // Compute tangents, right vectors, and signed horizontal curvature.
  for (let i = 0; i < count; i += 1) {
    const prev = frames[(i - 1 + count) % count];
    const next = frames[(i + 1) % count];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const dz = next.z - prev.z;
    const len = Math.max(1e-6, Math.hypot(dx, dy, dz));
    const tx = dx / len;
    const ty = dy / len;
    const tz = dz / len;
    // Right = cross(tangent, up(0,1,0)) = (-tz, 0, tx) normalized
    const rLen = Math.max(1e-6, Math.hypot(tz, tx));
    frames[i].tx = tx;
    frames[i].ty = ty;
    frames[i].tz = tz;
    frames[i].rx = -tz / rLen;
    frames[i].ry = 0;
    frames[i].rz = tx / rLen;
  }

  for (let i = 0; i < count; i += 1) {
    const prev = frames[(i - 2 + count) % count];
    const curr = frames[i];
    const next = frames[(i + 2) % count];
    const dtx = next.tx - prev.tx;
    const dtz = next.tz - prev.tz;
    // Dot with right vector gives signed curvature (+ = curving right, - = curving left).
    curr.curvature = (dtx * curr.rx + dtz * curr.rz) / (4 * step);
  }

  function sample(s) {
    const wrapped = ((s % length) + length) % length;
    const exact = wrapped / step;
    const i0 = Math.floor(exact) % count;
    const i1 = (i0 + 1) % count;
    const t = exact - Math.floor(exact);
    const a = frames[i0];
    const b = frames[i1];
    const tx = a.tx + (b.tx - a.tx) * t;
    const ty = a.ty + (b.ty - a.ty) * t;
    const tz = a.tz + (b.tz - a.tz) * t;
    const tLen = Math.max(1e-6, Math.hypot(tx, ty, tz));
    const ntx = tx / tLen;
    const nty = ty / tLen;
    const ntz = tz / tLen;
    const rLen = Math.max(1e-6, Math.hypot(ntz, ntx));
    return {
      s: wrapped,
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
      tx: ntx,
      ty: nty,
      tz: ntz,
      rx: -ntz / rLen,
      ry: 0,
      rz: ntx / rLen,
      curvature: a.curvature + (b.curvature - a.curvature) * t,
    };
  }

  function pointAt(s, lat = 0, lift = 0) {
    const f = sample(s);
    return {
      x: f.x + f.rx * lat,
      y: f.y + lift,
      z: f.z + f.rz * lat,
      frame: f,
    };
  }

  // Smooth island ground elevation matching track height near the ribbon and sloping naturally to sea level.
  function groundY(x, z) {
    let bestD2 = Infinity;
    let bestY = 0;
    for (let i = 0; i < count; i += 4) {
      const f = frames[i];
      const dx = x - f.x;
      const dz = z - f.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestY = f.y;
      }
    }
    const dist = Math.sqrt(bestD2);
    if (dist <= 17) return bestY - 0.65;
    if (dist >= 68) return -1.8;
    const t = (dist - 17) / 51;
    const smooth = t * t * (3 - 2 * t);
    const undulation = Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.1 * (1 - smooth);
    return (bestY - 0.65) * (1 - smooth) + (-1.8) * smooth + undulation;
  }

  return { length, count, step, frames, sample, pointAt, groundY };
}
