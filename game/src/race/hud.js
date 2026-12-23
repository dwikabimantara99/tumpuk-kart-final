// Clean corner HUD (<=22% screen area, >=75% open track) + high-contrast thumbnail-legible banners & Finish/Cup card.

import { DRIFT_TIERS } from '../feel/drift.js';
import { formatRaceClock } from './lapFinish.js';
import { CUP_TOTALS } from '../tracks/cups.js';
import { createMinimap } from './minimap.js';

export function createHud(hudRoot, spline, shortcuts) {
  hudRoot.innerHTML = '';

  // Top-left: Rank pill
  const posEl = document.createElement('div');
  posEl.className = 'pill';
  posEl.style.cssText = 'position:absolute;top:16px;left:18px;padding:8px 18px;display:flex;align-items:baseline;gap:4px;';

  // Top-right: Lap & real race clock pill
  const lapEl = document.createElement('div');
  lapEl.className = 'pill';
  lapEl.style.cssText = 'position:absolute;top:16px;right:18px;padding:8px 18px;text-align:right;';

  // Top-center: Compact banner pill (countdown / 1x SPIN! / Finish+Cup Card)
  const centerEl = document.createElement('div');
  centerEl.style.cssText = 'position:absolute;top:18px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;width:max-content;max-width:78%;';

  // Bottom-left: Minimap + Item pill
  const blWrap = document.createElement('div');
  blWrap.style.cssText = 'position:absolute;bottom:16px;left:18px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;';
  const minimap = createMinimap(spline, shortcuts);
  const itemEl = document.createElement('div');
  itemEl.className = 'pill';
  itemEl.style.cssText = 'padding:9px 16px;font-size:19px;font-weight:900;letter-spacing:0.3px;min-width:215px;display:flex;align-items:center;gap:10px;';
  blWrap.append(minimap.element, itemEl);

  // Bottom-right: Speed + Drift Tier indicator + TUMPUK Stack badge
  const brWrap = document.createElement('div');
  brWrap.style.cssText = 'position:absolute;bottom:16px;right:18px;display:flex;flex-direction:column;gap:7px;align-items:flex-end;';
  const driftEl = document.createElement('div');
  driftEl.className = 'pill';
  driftEl.style.cssText = 'padding:5px 14px;font-size:16px;font-weight:900;display:none;letter-spacing:0.5px;';
  const speedEl = document.createElement('div');
  speedEl.style.cssText = 'font-size:28px;font-weight:900;text-shadow:0 2px 8px rgba(0,0,0,0.75);letter-spacing:0.4px;';
  const stackEl = document.createElement('div');
  stackEl.className = 'pill';
  stackEl.style.cssText = 'padding:9px 18px;font-size:20px;font-weight:900;letter-spacing:0.5px;';
  brWrap.append(driftEl, speedEl, stackEl);

  hudRoot.append(posEl, lapEl, centerEl, blWrap, brWrap);

  function render(sim) {
    const p = sim.player;
    const kmh = Math.round(p.speed * 3.15);

    posEl.innerHTML = `<span style="font-size:44px;font-weight:900;line-height:1;color:#ffd166;">${p.rank}</span><span style="font-size:22px;font-weight:800;color:#cbd5e1;">/${sim.karts.length}</span>`;

    const lapNum = Math.min(p.lap.lap, p.lap.totalLaps);
    const clockStr = formatRaceClock(sim.raceTime);
    lapEl.innerHTML = `<div style="font-size:26px;font-weight:900;line-height:1.05;color:#fff;">LAP ${lapNum}/${p.lap.totalLaps}</div><div style="font-size:20px;font-weight:800;color:#93c5fd;font-variant-numeric:tabular-nums;">${clockStr}</div>`;

    // Item box pill
    if (p.heldItem) {
      itemEl.style.borderColor = p.heldItem.badgeHex;
      itemEl.innerHTML = `<span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${p.heldItem.badgeHex};"></span><span style="color:#94a3b8;font-size:13px;">ITEM</span><span style="color:#fff;">${p.heldItem.name}</span>`;
    } else if (p.shieldActive) {
      itemEl.style.borderColor = '#00e5ff';
      itemEl.innerHTML = `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:#00e5ff;"></span><span style="color:#00e5ff;">SHIELD ACTIVE</span>`;
    } else {
      itemEl.style.borderColor = 'rgba(255,255,255,0.24)';
      itemEl.innerHTML = `<span style="color:#94a3b8;font-size:14px;">ITEM</span><span style="color:#e2e8f0;">READY</span>`;
    }

    // Drift / Boost readout pill (only shown when actively drifting or boosting)
    if (p.drift.active && p.drift.tier > 0) {
      const tier = DRIFT_TIERS[p.drift.tier];
      driftEl.style.display = 'block';
      driftEl.style.borderColor = tier.uiColor;
      driftEl.style.color = tier.uiColor;
      driftEl.textContent = `DRIFT TIER ${tier.tier} · ${tier.label}!`;
    } else if (p.boost.timer > 0.15) {
      driftEl.style.display = 'block';
      driftEl.style.borderColor = '#ffd166';
      driftEl.style.color = '#ffd166';
      driftEl.textContent = 'TURBO BOOST!';
    } else {
      driftEl.style.display = 'none';
    }

    speedEl.textContent = `${kmh} km/h`;

    const crates = p.tower.crates;
    const pct = Math.round(crates * 2.8);
    const isRisk = p.tower.riskLevel === 'RISK!';
    stackEl.style.borderColor = isRisk ? '#ff4d6d' : crates >= 4 ? '#ffae00' : '#ffd166';
    stackEl.innerHTML = isRisk
      ? `<span style="color:#ffd166;">STACK x${crates}</span> <span style="color:#ff5c77;">+${pct}% RISK!</span>`
      : `<span style="color:#ffd166;">STACK x${crates}</span> <span style="color:#80ed99;font-size:16px;">+${pct}% SPD</span>`;

    // Center-top contextual banner or high-contrast Finish & Cup card
    if (sim.finished && sim.finishRows.length > 0) {
      const top3 = sim.finishRows.slice(0, 3);
      const pRow = sim.finishRows.find((r) => r.isPlayer) || top3[0];
      const placeStr = pRow.rank === 1 ? '1ST PLACE!' : pRow.rank === 2 ? '2ND PLACE!' : pRow.rank === 3 ? '3RD PLACE!' : `#${pRow.rank} FINISH`;
      const rowsHtml = top3.map((r) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:24px;padding:4px 14px;border-radius:8px;background:${r.isPlayer ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.06)'};font-size:25px;font-weight:900;">
          <span style="display:flex;align-items:center;gap:10px;">
            <span style="color:#ffd166;">${r.rank}.</span>
            <span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${r.uiColor};border:2px solid #fff;"></span>
            <span>${r.name.toUpperCase()}</span>
          </span>
          <span style="color:${r.rank === 1 ? '#80ed99' : '#ffd166'};font-variant-numeric:tabular-nums;">${r.gapText}</span>
        </div>
      `).join('');

      centerEl.innerHTML = `
        <div style="background:rgba(9,19,36,0.93);border:3px solid #ffd166;border-radius:18px;padding:12px 24px;box-shadow:0 12px 32px rgba(0,0,0,0.52);text-align:center;min-width:520px;">
          <div style="font-size:46px;font-weight:900;line-height:1.0;color:#ffd166;letter-spacing:1.2px;text-shadow:0 3px 10px rgba(0,0,0,0.6);">${placeStr}</div>
          <div style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">${rowsHtml}</div>
          <div style="margin-top:9px;padding:6px 16px;border-radius:10px;background:#ff9f1c;color:#091324;font-size:20px;font-weight:900;letter-spacing:0.6px;">
            ${sim.cup.name} · ${CUP_TOTALS.tracks} TRACKS x2 = ${CUP_TOTALS.layouts} LAYOUTS · ${CUP_TOTALS.racers} RACERS · ${CUP_TOTALS.medals} MEDALS
          </div>
        </div>
      `;
    } else if (!sim.countdown.started) {
      centerEl.innerHTML = `
        <div style="background:rgba(9,19,36,0.88);border:3px solid #ffd166;border-radius:16px;padding:10px 26px;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,0.45);">
          <div style="font-size:48px;font-weight:900;line-height:1;color:#ffd166;">${sim.countdown.phaseLabel}</div>
          <div style="margin-top:4px;font-size:20px;font-weight:900;color:#fff;">${sim.layout.layoutLabel.toUpperCase()} · ${sim.cup.name}</div>
          <div style="margin-top:2px;font-size:15px;font-weight:800;color:#93c5fd;">${CUP_TOTALS.layouts} LAYOUTS · ${CUP_TOTALS.racers} RACERS · ${CUP_TOTALS.medals} MEDALS</div>
        </div>
      `;
    } else if (sim.bannerTimer > 0 && sim.bannerText) {
      centerEl.innerHTML = `
        <div style="background:rgba(11,20,38,0.90);border:3px solid #ff2ec4;border-radius:16px;padding:10px 26px;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,0.48);">
          <div style="font-size:46px;font-weight:900;line-height:1.0;color:#ffe047;letter-spacing:1px;">${sim.bannerText}</div>
          ${sim.bannerSub ? `<div style="margin-top:4px;font-size:19px;font-weight:900;color:#ffffff;letter-spacing:0.4px;">${sim.bannerSub}</div>` : ''}
        </div>
      `;
    } else if (sim.threat && sim.threat.active) {
      centerEl.innerHTML = `
        <div style="background:rgba(127,17,34,0.92);border:2px solid #ffd166;border-radius:12px;padding:6px 18px;font-size:18px;font-weight:900;color:#ffd166;">
          INCOMING ${sim.threat.threatType}! (${sim.threat.etaSec.toFixed(1)}s)
        </div>
      `;
    } else {
      centerEl.innerHTML = '';
    }

    minimap.draw(sim.karts);
  }

  return { render };
}
