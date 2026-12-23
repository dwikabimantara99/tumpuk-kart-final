// Interactive Title, Cup/Track (16 layouts), 8-Racer Select, Pause, and Post-Finish menus (keyboard + mouse).

import { TRACK_ATLAS } from '../tracks/atlas.js';
import { CUP_TOTALS } from '../tracks/cups.js';
import { KART_ROSTER } from '../karts/roster.js';

export function createMenus(overlayEl, callbacks) {
  let selectedTrack = 0;
  let selectedReversed = false;
  let selectedRacer = 0;

  function hide() {
    overlayEl.className = '';
    overlayEl.innerHTML = '';
  }

  function showTitle() {
    overlayEl.className = 'interactive';
    const trackChips = TRACK_ATLAS.map((t, idx) => `
      <button class="chip ${idx === selectedTrack ? 'active' : ''}" data-track="${idx}">${idx + 1}. ${t.name}</button>
    `).join('');
    const racerChips = KART_ROSTER.map((r, idx) => `
      <button class="chip ${idx === selectedRacer ? 'active' : ''}" data-racer="${idx}" style="border-left:6px solid ${r.uiColor};">${r.name} #${r.number}</button>
    `).join('');

    overlayEl.innerHTML = `
      <div class="pill" style="padding:22px 28px;max-width:740px;width:92%;text-align:center;">
        <div style="font-size:46px;font-weight:900;color:#ffd166;letter-spacing:2px;line-height:1;">TUMPUK</div>
        <div style="margin-top:6px;font-size:15px;color:#cbd5e1;font-weight:700;">
          Stack spice crates for +2.8% speed each · Apex lines steady the stack · Hard corners or item hits trigger 1x SPIN!
        </div>
        <div style="margin-top:8px;font-size:13px;font-weight:800;color:#93c5fd;">
          ${CUP_TOTALS.tracks} ISLAND TRACKS x ${CUP_TOTALS.ways} WAYS = ${CUP_TOTALS.layouts} LAYOUTS · ${CUP_TOTALS.cups} CUPS · ${CUP_TOTALS.racers} RACERS · ${CUP_TOTALS.medals} MEDALS
        </div>

        <div style="margin-top:14px;text-align:left;font-size:12px;font-weight:800;color:#ffd166;">SELECT CIRCUIT</div>
        <div style="margin-top:6px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">${trackChips}</div>

        <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div style="font-size:12px;font-weight:800;color:#ffd166;">SELECT RACER</div>
          <button class="chip ${selectedReversed ? 'active' : ''}" data-toggle-rev="1">Direction: ${selectedReversed ? 'REVERSE' : 'FORWARD'}</button>
        </div>
        <div style="margin-top:6px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">${racerChips}</div>

        <div style="margin-top:16px;display:flex;justify-content:center;gap:12px;">
          <button class="btn" id="btn-start-race">START GRAND PRIX</button>
        </div>
        <div style="margin-top:10px;font-size:12px;color:#94a3b8;">
          WASD / Arrows or Mouse steer · SHIFT drift boost · SPACE / Click item · P pause · R restart
        </div>
      </div>
    `;

    overlayEl.querySelectorAll('[data-track]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedTrack = Number(el.getAttribute('data-track'));
        showTitle();
      });
    });
    overlayEl.querySelectorAll('[data-racer]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedRacer = Number(el.getAttribute('data-racer'));
        showTitle();
      });
    });
    const revBtn = overlayEl.querySelector('[data-toggle-rev]');
    if (revBtn) {
      revBtn.addEventListener('click', () => {
        selectedReversed = !selectedReversed;
        showTitle();
      });
    }
    const startBtn = overlayEl.querySelector('#btn-start-race');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        hide();
        callbacks.onStart({ trackIndex: selectedTrack, reversed: selectedReversed, playerRacerIndex: selectedRacer });
      });
    }
  }

  function showPause() {
    overlayEl.className = 'interactive';
    overlayEl.innerHTML = `
      <div class="pill" style="padding:24px 32px;text-align:center;">
        <div style="font-size:34px;font-weight:900;color:#ffd166;">PAUSED</div>
        <div style="margin-top:16px;display:flex;gap:10px;justify-content:center;">
          <button class="btn" id="btn-resume">RESUME</button>
          <button class="btn btn-alt" id="btn-restart">RESTART</button>
          <button class="btn btn-alt" id="btn-menu">TRACK SELECT</button>
        </div>
      </div>
    `;
    overlayEl.querySelector('#btn-resume').addEventListener('click', () => { hide(); callbacks.onResume(); });
    overlayEl.querySelector('#btn-restart').addEventListener('click', () => { hide(); callbacks.onRestart(); });
    overlayEl.querySelector('#btn-menu').addEventListener('click', () => showTitle());
  }

  function showFinishActions() {
    overlayEl.className = '';
    overlayEl.innerHTML = `
      <div style="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);display:flex;gap:12px;pointer-events:auto;">
        <button class="btn" id="btn-next-track">NEXT TRACK</button>
        <button class="btn btn-alt" id="btn-replay">RACE AGAIN</button>
        <button class="btn btn-alt" id="btn-all-tracks">ALL 16 LAYOUTS</button>
      </div>
    `;
    overlayEl.querySelector('#btn-next-track').addEventListener('click', () => {
      selectedTrack = (selectedTrack + 1) % TRACK_ATLAS.length;
      hide();
      callbacks.onStart({ trackIndex: selectedTrack, reversed: selectedReversed, playerRacerIndex: selectedRacer });
    });
    overlayEl.querySelector('#btn-replay').addEventListener('click', () => { hide(); callbacks.onRestart(); });
    overlayEl.querySelector('#btn-all-tracks').addEventListener('click', () => showTitle());
  }

  return { showTitle, showPause, showFinishActions, hide };
}
