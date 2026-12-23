// Deterministic ?shot=<name>&seed=<N> scene stager running directly on the real simulation & 3D renderer.

import { getItemById } from '../items/comeback.js';
import { triggerBoost } from '../feel/boost.js';
import { triggerSingleSpin } from '../feel/spinOnce.js';
import { buildFinishRows, updateStandings } from '../race/standings.js';

function placeKart(kart, spline, s, lat, lift = 0) {
  const wrapped = ((s % spline.length) + spline.length) % spline.length;
  const pt = spline.pointAt(wrapped, lat, lift);
  kart.s = wrapped;
  kart.prevS = wrapped;
  kart.lat = lat;
  kart.worldX = pt.x;
  kart.worldY = pt.y;
  kart.worldZ = pt.z;
  kart.heading = Math.atan2(pt.frame.tx, pt.frame.tz);
}

export function stageDeterministicShot(shotName, simObj, world, fx, chaseCam, speedLines, hud, syncKarts) {
  const { state, step, pushBanner } = simObj;
  const { spline, karts, player, shortcuts } = state;

  // Step real simulation briefly so physics/timers start from authentic states
  if (shotName === 'grid-start') {
    step(1.35, { throttle: 1, brake: 0, steer: 0, drift: false, useItem: false });
    state.countdown.lightsLit = 2;
    state.countdown.phaseLabel = '2';
    state.raceTime = 0.0;

    // Position all 8 karts crisply in their staggered 2x4 grid boxes, ALL 8 fully inside frame!
    const camPt = spline.pointAt((spline.length - 39) % spline.length, -1.2, 10.6);
    const lookPt = spline.pointAt((spline.length - 8) % spline.length, 0, 2.1);
    chaseCam.setOverride({ camPos: camPt, lookAt: lookPt, fov: 56 });
  } else if (shotName === 'race-drift') {
    // Advance past countdown into active Lap 2 race
    for (let i = 0; i < 210; i += 1) {
      step(1 / 60, { throttle: 1, brake: 0, steer: 0.2, drift: false, useItem: false });
    }
    state.raceTime = 48.21;
    player.lap.lap = 2;

    // Place hero right on a scenic sweeping right-hand corner approaching the shortcut & item row!
    const cornerS = spline.length * 0.245;
    placeKart(player, spline, cornerS, 1.4, 0);
    player.speed = 41.2;
    player.tower.crates = 5;
    player.tower.riskLevel = 'RISK!';
    player.towerSwayAngle = 0.36;
    player.heldItem = getItemById('apex_overdrive');

    // Unmistakable intentional Tier-2/3 drift angle + twin boost flames + sparks + skidmarks!
    player.drift.active = true;
    player.drift.dir = 1;
    player.drift.tier = 2;
    player.drift.charge = 1.85;
    player.drift.visualYaw = 0.48;
    triggerBoost(player.boost, 1.6, 1.32, 0xffae00, 'drift-2');
    player.boost.flameScale = 1.15;
    player.boost.speedLineStrength = 0.78;
    player.boost.fovBonus = 8.5;

    // Paint curving rear-tire skidmarks & blazing Amber/Cyan/White spark burst on pure dark asphalt behind the hero kart
    for (let k = 12; k >= 0; k -= 1) {
      const ghostPt = spline.pointAt((cornerS - k * 1.4 + spline.length) % spline.length, 1.4 - k * 0.16, 0);
      const savedX = player.worldX; const savedY = player.worldY; const savedZ = player.worldZ; const savedH = player.heading;
      player.worldX = ghostPt.x; player.worldY = ghostPt.y; player.worldZ = ghostPt.z;
      player.heading = Math.atan2(ghostPt.frame.tx, ghostPt.frame.tz);
      fx.emitDriftEffectsForKart(player, k <= 3 ? 6 : 1);
      player.worldX = savedX; player.worldY = savedY; player.worldZ = savedZ; player.heading = savedH;
    }

    // Place 3 vividly colored rivals battling closely ahead on the curve
    const rivals = karts.filter((k) => !k.isPlayer);
    placeKart(rivals[0], spline, cornerS + 14.0, -2.2, 0);
    rivals[0].tower.crates = 4;
    rivals[0].drift.visualYaw = 0.28;
    rivals[0].lap.lap = 2;
    rivals[0].lap.progressMeters = spline.length + cornerS + 14.0;

    placeKart(rivals[1], spline, cornerS + 23.0, 2.6, 0);
    rivals[1].tower.crates = 3;
    rivals[1].lap.lap = 2;
    rivals[1].lap.progressMeters = spline.length + cornerS + 23.0;

    placeKart(rivals[2], spline, cornerS + 34.0, -1.0, 0);
    rivals[2].tower.crates = 2;
    rivals[2].lap.lap = 2;
    rivals[2].lap.progressMeters = spline.length + cornerS + 34.0;

    player.lap.progressMeters = spline.length + cornerS;
    updateStandings(karts);

    // Ensure glowing item boxes sit clearly visible ~27m ahead on the road curve (never blocking camera)
    for (let i = 0; i < 4; i += 1) {
      state.pickups[i].s = (cornerS + 28) % spline.length;
      state.pickups[i].lat = -5.2 + i * 3.4;
      state.pickups[i].active = true;
    }
    chaseCam.update(player, spline, 0.016, true);
  } else if (shotName === 'item-spin-shortcut') {
    for (let i = 0; i < 210; i += 1) {
      step(1 / 60, { throttle: 1, brake: 0, steer: 0, drift: false, useItem: false });
    }
    state.raceTime = 84.62;
    player.lap.lap = 2;

    // Position RIGHT before Shortcut #1 (Timber Ramp + Golden Archway on the RIGHT!) so shortcut is 100% unmistakable!
    const sc1 = shortcuts[0];
    const heroS = (sc1.startS - 11 + spline.length) % spline.length;
    placeKart(player, spline, heroS, 3.6, 0);
    player.speed = 43.0;
    player.tower.crates = 4;
    player.heldItem = getItemById('storm_ring');
    triggerBoost(player.boost, 1.4, 1.30, 0x00f0ff, 'storm', true);
    player.boost.flameScale = 1.05;
    player.boost.speedLineStrength = 0.62;

    // Place Cobalt rival (#12 Bima) ahead on the left lane caught mid-360° 1x SPIN! with scattered flying spice crates!
    const rivals = karts.filter((k) => !k.isPlayer);
    const victim = rivals.find((r) => r.number === 12) || rivals[1];
    placeKart(victim, spline, heroS + 14.5, -2.6, 0);
    triggerSingleSpin(victim.spin, victim, 'STORM RING');
    victim.spin.elapsed = 0.28;
    victim.spin.angleRad = Math.PI * 0.85;
    victim.spin.vortexScale = 1.28;
    victim.tower.crates = 1;
    fx.spawnCrateScatter(victim, 6);

    // Place a second rival further up the main curve for depth
    const rival2 = rivals.find((r) => r !== victim) || rivals[0];
    placeKart(rival2, spline, heroS + 29, -3.2, 0);
    rival2.tower.crates = 3;

    // Add visible incoming/homing telegraph arc from player to spinning victim!
    state.customArc = {
      fromX: player.worldX, fromY: player.worldY + 1.1, fromZ: player.worldZ,
      toX: victim.worldX, toY: victim.worldY + 1.1, toZ: victim.worldZ,
    };

    // Keep item boxes cleanly spaced ahead (NEVER overlapping camera or player!)
    for (const box of state.pickups) {
      let ds = Math.abs(box.s - heroS);
      if (ds > spline.length * 0.5) ds = spline.length - ds;
      if (ds < 18) box.active = false;
    }

    player.lap.progressMeters = spline.length + heroS;
    victim.lap.progressMeters = spline.length + heroS + 14.5;
    rival2.lap.progressMeters = spline.length + heroS + 29;
    updateStandings(karts);
    pushBanner('1x SPIN!', 'COMEBACK HIT · SHORTCUT OPEN →', 5.0);

    // Angle camera slightly left-behind so BOTH the spinning rival (left) AND golden "SHORTCUT >>>" archway/ramp (right) shine!
    const camPt = spline.pointAt((heroS - 9.2 + spline.length) % spline.length, 1.4, 5.8);
    const lookPt = spline.pointAt((heroS + 20) % spline.length, 4.2, 2.1);
    chaseCam.setOverride({ camPos: camPt, lookAt: lookPt, fov: 64 });
  } else if (shotName === 'finish-cup') {
    for (let i = 0; i < 210; i += 1) {
      step(1 / 60, { throttle: 1, brake: 0, steer: 0, drift: false, useItem: false });
    }
    state.raceTime = 114.28; // 1:54.28 real race time
    state.finished = true;
    state.countdown.lightsLit = 4;

    // Player kart blasting right across the checkered start/finish gantry in 1st place!
    const finS = spline.length - 5.5;
    placeKart(player, spline, finS, 0.4, 0);
    player.speed = 46.5;
    player.tower.crates = 5;
    player.lap.lap = 3;
    player.lap.finished = true;
    player.lap.finishTime = 114.28;
    player.lap.progressMeters = spline.length * 3 + 2;
    triggerBoost(player.boost, 1.8, 1.38, 0xff2ec4, 'drift-3');
    player.boost.flameScale = 1.25;
    player.boost.speedLineStrength = 0.72;

    // Photo-finish #2 Red rival (Sinta) right beside player's rear bumper (+0.09s) and #3 Blue rival (+0.42s)
    const rivals = karts.filter((k) => !k.isPlayer);
    const p2 = rivals.find((r) => r.name === 'Sinta') || rivals[0];
    const p3 = rivals.find((r) => r.name === 'Bima') || rivals[1];
    placeKart(p2, spline, finS - 2.4, -3.1, 0);
    p2.lap.lap = 3;
    p2.lap.finished = true;
    p2.lap.finishTime = 114.37; // +0.09s!
    p2.tower.crates = 3;

    placeKart(p3, spline, finS - 11.2, 3.1, 0);
    p3.lap.lap = 3;
    p3.lap.finished = true;
    p3.lap.finishTime = 114.70; // +0.42s!
    p3.tower.crates = 2;

    const ordered = updateStandings(karts);
    state.finishRows = buildFinishRows(ordered, state.raceTime);

    const camPt = spline.pointAt((finS - 10.6 + spline.length) % spline.length, 0.2, 5.2);
    const lookPt = spline.pointAt(10, 0, 5.1);
    chaseCam.setOverride({ camPos: camPt, lookAt: lookPt, fov: 60 });
  }

  // Advance FX & sync all visual meshes cleanly, paint twice, then signal window.__shotReady
  fx.update(0.032, state);
  fx.update(0.032, state);
  syncKarts();
  world.track.setCountdownLights(state.countdown.lightsLit);
  chaseCam.update(player, spline, 0.016, true);
  hud.render(state);
  speedLines.draw(player.boost.speedLineStrength, '#ffd166', 1.2);
  world.sceneObj.renderer.render(world.sceneObj.scene, world.sceneObj.camera);

  let painted = 0;
  function paintTwice() {
    world.sceneObj.renderer.render(world.sceneObj.scene, world.sceneObj.camera);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintTwice);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintTwice);
}
