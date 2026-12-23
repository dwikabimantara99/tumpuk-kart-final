// Radial screen-edge arcade speed lines drawn onto the 2D FX overlay canvas during drift & boost.

export function createSpeedLines(fxCanvas) {
  const ctx = fxCanvas.getContext('2d');

  function draw(strength, accentColor = '#ffd166', phase = 0) {
    const w = fxCanvas.width;
    const h = fxCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (strength <= 0.06) return;

    const cx = w * 0.5;
    const cy = h * 0.52;
    const count = 34;
    const outerR = Math.hypot(cx, cy) * 1.05;
    const innerBase = Math.min(w, h) * (0.43 - strength * 0.08);

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2 + Math.sin(phase * 1.7 + i) * 0.025;
      const jitter = ((i * 73) % 100) / 100;
      const r0 = innerBase + jitter * Math.min(w, h) * 0.14;
      const alpha = Math.min(0.75, strength * (0.35 + jitter * 0.45));
      ctx.strokeStyle = i % 3 === 0 ? accentColor : `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.2 + jitter * 3.0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  return { draw };
}
