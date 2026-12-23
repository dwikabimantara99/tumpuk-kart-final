// Crisp vector minimap showing closed island circuit, bold dashed gold shortcuts, and color-coded racers.

import { getShortcutLatAt } from '../tracks/shortcuts.js';

export function createMinimap(spline, shortcuts) {
  const canvas = document.createElement('canvas');
  canvas.width = 168;
  canvas.height = 128;
  canvas.style.cssText = 'display:block;width:168px;height:128px;border-radius:12px;background:rgba(11,22,40,0.82);border:2px solid rgba(255,255,255,0.24);box-shadow:0 4px 12px rgba(0,0,0,0.3);';
  const ctx = canvas.getContext('2d');

  // Precompute bounding box for clean padding inside 168x128
  let minX = Infinity; let maxX = -Infinity;
  let minZ = Infinity; let maxZ = -Infinity;
  for (let i = 0; i < spline.count; i += 2) {
    const f = spline.frames[i];
    if (f.x < minX) minX = f.x;
    if (f.x > maxX) maxX = f.x;
    if (f.z < minZ) minZ = f.z;
    if (f.z > maxZ) maxZ = f.z;
  }
  const pad = 18;
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = Math.min((canvas.width - pad * 2) / spanX, (canvas.height - pad * 2) / spanZ);
  const offX = (canvas.width - spanX * scale) * 0.5 - minX * scale;
  const offZ = (canvas.height - spanZ * scale) * 0.5 - minZ * scale;

  const toMap = (x, z) => [x * scale + offX, z * scale + offZ];

  function draw(karts) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Main track loop outline
    ctx.beginPath();
    for (let i = 0; i <= spline.count; i += 3) {
      const f = spline.frames[i % spline.count];
      const [mx, mz] = toMap(f.x, f.z);
      if (i === 0) ctx.moveTo(mx, mz);
      else ctx.lineTo(mx, mz);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Bold dashed gold shortcut arcs so shortcuts read clearly on the minimap!
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3.2;
    for (const sc of shortcuts) {
      const span = (sc.endS - sc.startS + spline.length) % spline.length;
      ctx.beginPath();
      for (let i = 0; i <= 14; i += 1) {
        const s = (sc.startS + (i / 14) * span) % spline.length;
        const sam = getShortcutLatAt(sc, s, spline.length);
        const f = spline.sample(s);
        const lat = sam ? sam.lat : sc.entryLat;
        const [mx, mz] = toMap(f.x + f.rx * lat, f.z + f.rz * lat);
        if (i === 0) ctx.moveTo(mx, mz);
        else ctx.lineTo(mx, mz);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Start/finish tick
    const sf = spline.sample(0);
    const [sx, sz] = toMap(sf.x, sf.z);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(sx - 3, sz - 3, 6, 6);

    // Racer dots (draw player last with white halo)
    for (const k of karts) {
      if (k.isPlayer) continue;
      const [kx, kz] = toMap(k.worldX, k.worldZ);
      ctx.fillStyle = k.uiColor;
      ctx.beginPath();
      ctx.arc(kx, kz, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const p = karts.find((k) => k.isPlayer);
    if (p) {
      const [px, pz] = toMap(p.worldX, p.worldZ);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, pz, 6.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.uiColor;
      ctx.beginPath();
      ctx.arc(px, pz, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { element: canvas, draw };
}
