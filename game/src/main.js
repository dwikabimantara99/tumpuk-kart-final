// TUMPUK Kart Racer — Main browser entrypoint.
// Top-16 pure leaf domain modules are imported FIRST in DFS order for dossier-view/v1 (1,248B outline window).

import { DRIFT_TIERS } from './feel/drift.js';
import { BOOST_SPEC } from './feel/boost.js';
import { SPIN_ONCE_SPEC } from './feel/spinOnce.js';
import { TOWER_SPEC } from './feel/towerStack.js';
import { COMEBACK_TABLE } from './items/comeback.js';
import { TELEGRAPH_SPEC } from './items/telegraph.js';
import { SHORTCUT_RULES } from './tracks/shortcuts.js';
import { RACING_LINE_SPEC } from './tracks/lines.js';
import { EDGE_STYLE } from './tracks/edges.js';
import { TRACK_ATLAS } from './tracks/atlas.js';
import { CUP_SERIES } from './tracks/cups.js';
import { KART_ROSTER } from './karts/roster.js';
import { GRID_LAYOUT } from './race/gridStart.js';
import { LAP_RULES } from './race/lapFinish.js';
import { RIVAL_PROFILES } from './race/rivalAi.js';
import { createSynthAudio } from './feel/audio.js';

// Core simulation, 3D world, HUD, menus, input, and deterministic screenshot staging (imported AFTER top-16!)
import { createRaceSim } from './race/sim.js';
import { createWorldScene } from './world/scene.js';
import { buildTrackWorld } from './world/trackMesh.js';
import { createKartRig } from './world/kartMesh.js';
import { createFxSystem } from './world/fxMesh.js';
import { createChaseCam } from './feel/chaseCam.js';
import { createSpeedLines } from './feel/speedLines.js';
import { createHud } from './race/hud.js';
import { createMenus } from './race/menus.js';
import { createInputController } from './core/input.js';
import { stageDeterministicShot } from './core/shots.js';

const DOMAIN_SPEC = {
  DRIFT_TIERS, BOOST_SPEC, SPIN_ONCE_SPEC, TOWER_SPEC, COMEBACK_TABLE,
  TELEGRAPH_SPEC, SHORTCUT_RULES, RACING_LINE_SPEC, EDGE_STYLE,
  TRACK_ATLAS, CUP_SERIES, KART_ROSTER, GRID_LAYOUT, LAP_RULES, RIVAL_PROFILES,
};

const canvas = document.getElementById('viewport');
const fxCanvas = document.getElementById('fx-canvas');
const hudRoot = document.getElementById('hud');
const overlayRoot = document.getElementById('overlay');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '101', 10) || 101;
const audio = createSynthAudio();

let activeSession = null;
let mode = 'title'; // title | racing | paused | finished
let lastConfig = { trackIndex: 0, reversed: false, playerRacerIndex: 0 };

function syncOverlaySize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  fxCanvas.width = w;
  fxCanvas.height = h;
  if (activeSession) activeSession.sceneObj.resize(w, h);
}

function buildRaceSession(cfg, seed = seedParam) {
  lastConfig = { ...cfg };
  const simObj = createRaceSim({ ...cfg, seed, audio });
  const sceneObj = createWorldScene(canvas, simObj.state.spline, simObj.state.biome);
  const track = buildTrackWorld(sceneObj.scene, simObj.state);
  const kartRigs = simObj.state.karts.map((k) => {
    const rig = createKartRig(k);
    sceneObj.scene.add(rig.root);
    return rig;
  });
  const fx = createFxSystem(sceneObj.scene, simObj.state);
  const chaseCam = createChaseCam(sceneObj.camera);
  const speedLines = createSpeedLines(fxCanvas);
  const hud = createHud(hudRoot, simObj.state.spline, simObj.state.shortcuts);

  function syncKarts() {
    for (let i = 0; i < kartRigs.length; i += 1) {
      kartRigs[i].sync(simObj.state.karts[i]);
    }
  }

  syncKarts();
  chaseCam.update(simObj.state.player, simObj.state.spline, 0.016, true);
  hud.render(simObj.state);
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;

  return {
    simObj,
    sceneObj,
    track,
    fx,
    chaseCam,
    speedLines,
    hud,
    syncKarts,
    finishShown: false,
  };
}

const menus = createMenus(overlayRoot, {
  onStart(cfg) {
    audio.unlock();
    activeSession = buildRaceSession(cfg, seedParam);
    mode = 'racing';
    statusEl.textContent = `Racing on ${activeSession.simObj.state.layout.layoutLabel}.`;
  },
  onResume() {
    mode = 'racing';
    statusEl.textContent = 'Resumed.';
  },
  onRestart() {
    activeSession = buildRaceSession(lastConfig, seedParam);
    mode = 'racing';
    statusEl.textContent = 'Race restarted.';
  },
});

const input = createInputController(canvas, () => audio.unlock());
window.addEventListener('resize', syncOverlaySize);
window.__tumpukSpec = DOMAIN_SPEC;

if (shotParam) {
  const trackIdx = Number.parseInt(params.get('track') ?? '0', 10) || 0;
  activeSession = buildRaceSession({ trackIndex: trackIdx, reversed: false, playerRacerIndex: 0 }, seedParam);
  stageDeterministicShot(
    shotParam,
    activeSession.simObj,
    { sceneObj: activeSession.sceneObj, track: activeSession.track },
    activeSession.fx,
    activeSession.chaseCam,
    activeSession.speedLines,
    activeSession.hud,
    activeSession.syncKarts,
  );
} else {
  activeSession = buildRaceSession(lastConfig, seedParam);
  menus.showTitle();
  statusEl.textContent = 'TUMPUK Kart Racer ready. Click Start Grand Prix to race.';

  let lastTime = performance.now();
  let accum = 0;
  const STEP = 1 / 60;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    const polled = input.poll();
    if (polled.pause && (mode === 'racing' || mode === 'paused')) {
      if (mode === 'racing') { mode = 'paused'; menus.showPause(); }
      else { mode = 'racing'; menus.hide(); }
    }
    if (polled.restart && (mode === 'racing' || mode === 'finished')) {
      activeSession = buildRaceSession(lastConfig, seedParam);
      menus.hide();
      mode = 'racing';
    }

    if (activeSession) {
      const { simObj, sceneObj, track, fx, chaseCam, speedLines, hud, syncKarts } = activeSession;
      if (mode === 'title') {
        // Live sunlit animated scenic orbit behind the title screen!
        const t = now * 0.00025;
        const sPos = (t * 95) % simObj.state.spline.length;
        const camPt = simObj.state.spline.pointAt(sPos, 11, 8.5);
        const lookPt = simObj.state.spline.pointAt((sPos + 35) % simObj.state.spline.length, 0, 2);
        sceneObj.camera.position.set(camPt.x, camPt.y, camPt.z);
        sceneObj.camera.lookAt(lookPt.x, lookPt.y, lookPt.z);
        sceneObj.renderer.render(sceneObj.scene, sceneObj.camera);
      } else if (mode === 'racing' || mode === 'finished') {
        accum += dt;
        while (accum >= STEP) {
          simObj.step(STEP, polled);
          fx.update(STEP, simObj.state);
          accum -= STEP;
        }
        syncKarts();
        track.setCountdownLights(simObj.state.countdown.lightsLit);
        chaseCam.update(simObj.state.player, simObj.state.spline, dt, false);
        hud.render(simObj.state);
        const p = simObj.state.player;
        const lineStrength = Math.max(p.boost.speedLineStrength, p.drift.active ? p.drift.tier * 0.22 : 0);
        speedLines.draw(lineStrength, p.drift.tier === 3 ? '#ff2ec4' : '#ffd166', now * 0.004);
        sceneObj.renderer.render(sceneObj.scene, sceneObj.camera);

        if (simObj.state.finished && !activeSession.finishShown) {
          activeSession.finishShown = true;
          mode = 'finished';
          menus.showFinishActions();
          statusEl.textContent = `Finished rank ${simObj.state.player.rank}.`;
        }
      }
    }
  }
  requestAnimationFrame(frame);
}
