// Deterministic fixed-step race simulation coordinator tying track spline, 8 karts, items, stack, and standings.

import { createDriftState } from '../feel/drift.js';
import { createBoostState, triggerBoost, BOOST_SPEC } from '../feel/boost.js';
import { createSpinState } from '../feel/spinOnce.js';
import { createTowerState, addSpiceCrate } from '../feel/towerStack.js';
import { rollComebackItem } from '../items/comeback.js';
import { evaluateIncomingThreat } from '../items/telegraph.js';
import { createTrackShortcuts, getShortcutLatAt } from '../tracks/shortcuts.js';
import { idealLateralAt } from '../tracks/lines.js';
import { getTrackLayout } from '../tracks/atlas.js';
import { getCupByTrackIndex } from '../tracks/cups.js';
import { KART_ROSTER } from '../karts/roster.js';
import { computeGridSlots, createCountdownState, stepGridCountdown } from './gridStart.js';
import { createLapTracker, updateLapProgress } from './lapFinish.js';
import { stepRivalAi } from './rivalAi.js';
import { buildTrackSpline } from '../tracks/spline.js';
import { getBiome } from '../tracks/biomes.js';
import { createTrackPickups, stepPickups, checkBoostPads } from '../items/pickups.js';
import { activateKartItem, stepProjectiles } from '../items/projectiles.js';
import { stepKartPhysics } from '../karts/physics.js';
import { updateStandings, buildFinishRows } from './standings.js';
import { createPrng } from '../core/prng.js';

export function createRaceSim(opts = {}) {
  const trackIndex = opts.trackIndex ?? 0;
  const reversed = Boolean(opts.reversed);
  const playerRacerIndex = opts.playerRacerIndex ?? 0;
  const seed = opts.seed ?? 101;
  const audio = opts.audio || null;

  const rand = createPrng(seed);
  const layout = getTrackLayout(trackIndex, reversed);
  const cup = getCupByTrackIndex(layout.index);
  const biome = getBiome(layout.biomeId);
  const spline = buildTrackSpline(layout.points, 36);
  const shortcuts = createTrackShortcuts(layout.id, spline.length, layout.roadHalfWidth);
  const { pickups, boostPads } = createTrackPickups(spline.length, layout.roadHalfWidth);
  const slots = computeGridSlots(KART_ROSTER.length, spline.length);

  // Place player in slot #2 (front-mid pack) on grid so player sees rivals ahead and beside immediately.
  const orderedRoster = KART_ROSTER.map((r, idx) => ({ ...r, rosterIdx: idx }));
  const chosen = orderedRoster.splice(playerRacerIndex % orderedRoster.length, 1)[0];
  orderedRoster.splice(2, 0, chosen);

  const karts = orderedRoster.map((racer, slotIdx) => {
    const slot = slots[slotIdx];
    const pt = spline.pointAt(slot.s, slot.lat, 0);
    return {
      id: slotIdx,
      name: racer.name,
      number: racer.number,
      bodyHex: racer.bodyHex,
      trimHex: racer.trimHex,
      helmetHex: racer.helmetHex,
      uiColor: racer.uiColor,
      chassis: racer.chassis,
      stats: racer.stats,
      isPlayer: slotIdx === 2,
      s: slot.s,
      prevS: slot.s,
      lat: slot.lat,
      latVel: 0,
      speed: 0,
      maxSpeed: 42,
      steer: 0,
      heading: Math.atan2(pt.frame.tx, pt.frame.tz),
      worldX: pt.x,
      worldY: pt.y,
      worldZ: pt.z,
      wheelSpin: 0,
      towerSwayAngle: 0,
      rank: slotIdx + 1,
      gapToLeaderSec: 0,
      heldItem: null,
      shieldActive: false,
      shieldTimer: 0,
      onApex: false,
      onShortcut: false,
      shortcutsFound: 0,
      spinTimer: 0,
      aiLaneBias: (slotIdx % 2 === 0 ? -1.4 : 1.4) + (rand() - 0.5) * 1.2,
      aiItemCooldown: 2.0 + rand() * 2.5,
      drift: createDriftState(),
      boost: createBoostState(),
      spin: createSpinState(),
      tower: createTowerState(0),
      lap: createLapTracker(layout.laps),
    };
  });

  const player = karts.find((k) => k.isPlayer);
  const projectiles = [];
  const events = [];
  const countdown = createCountdownState();

  const state = {
    layout,
    cup,
    biome,
    spline,
    shortcuts,
    pickups,
    boostPads,
    karts,
    player,
    projectiles,
    countdown,
    raceTime: 0,
    finished: false,
    finishRows: [],
    bannerText: '',
    bannerSub: '',
    bannerTimer: 0,
    threat: evaluateIncomingThreat(player, projectiles, spline.length),
    events,
  };

  function pushBanner(text, sub = '', dur = 1.6) {
    state.bannerText = text;
    state.bannerSub = sub;
    state.bannerTimer = dur;
  }

  function step(dt, playerInput) {
    events.length = 0;
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

    const prevLights = countdown.lightsLit;
    const cdRes = stepGridCountdown(countdown, playerInput.throttle > 0, dt);
    if (countdown.lightsLit !== prevLights && audio) {
      audio.playCountdown(countdown.lightsLit === 4);
    }
    if (cdRes.justStarted && cdRes.launchBoost) {
      triggerBoost(player.boost, BOOST_SPEC.launchDuration, BOOST_SPEC.launchSpeedMul, 0x00f0ff, 'launch');
      if (audio) audio.playBoost(1);
    }
    if (countdown.started && !state.finished) {
      state.raceTime += dt;
    }

    const worldCtx = {
      spline,
      roadHalfWidth: layout.roadHalfWidth,
      shortcuts,
      started: countdown.started,
    };

    for (const k of karts) {
      let input;
      if (k.isPlayer && !k.lap.finished) {
        input = playerInput;
      } else {
        const frame = spline.sample(k.s);
        let upcomingShortcut = null;
        for (const sc of shortcuts) {
          const sample = getShortcutLatAt(sc, (k.s + 14) % spline.length, spline.length);
          if (sample) { upcomingShortcut = { targetLat: sample.lat }; break; }
        }
        const hasTargetAhead = karts.some((o) => o.id !== k.id && ((o.s - k.s + spline.length) % spline.length) < 42);
        input = stepRivalAi(k, {
          idealLat: idealLateralAt(frame.curvature, layout.roadHalfWidth),
          curvature: frame.curvature,
          upcomingShortcut,
          nearbyKarts: karts,
          playerProgress: player.lap.progressMeters,
          hasTargetAhead,
        }, dt);
      }

      if (countdown.started && input.useItem && k.heldItem) {
        activateKartItem(k, karts, projectiles, spline.length, (kind, actor) => {
          events.push({ kind, kart: actor });
          if (actor.isPlayer && audio && kind === 'boost') audio.playBoost(2);
        });
      }

      stepKartPhysics(
        k,
        input,
        worldCtx,
        dt,
        (actor, dropped) => {
          events.push({ kind: 'topple', kart: actor, dropped });
          if (actor.isPlayer) {
            pushBanner('1x SPIN!', 'CRATE STACK TOPPLED', 1.4);
            if (audio) audio.playSpinTopple();
          }
        },
        (actor, tier) => {
          events.push({ kind: 'driftBoost', kart: actor, tier });
          if (actor.isPlayer && audio) audio.playBoost(tier);
        },
      );

      if (countdown.started) {
        const pad = checkBoostPads(boostPads, k, spline.length);
        if (pad && k.boost.timer < 0.25) {
          triggerBoost(k.boost, BOOST_SPEC.padDuration, BOOST_SPEC.padSpeedMul, 0x00f0ff, 'pad');
          if (k.isPlayer && audio) audio.playBoost(1);
        }
        const lapRes = updateLapProgress(k.lap, k.prevS, k.s, spline.length, state.raceTime);
        if (lapRes.raceFinished && k.isPlayer && !state.finished) {
          state.finished = true;
          const ordered = updateStandings(karts);
          state.finishRows = buildFinishRows(ordered, state.raceTime);
          if (audio) audio.playFinish();
        }
      }
    }

    if (countdown.started) {
      stepPickups(pickups, karts, spline.length, dt, (collector) => {
        addSpiceCrate(collector.tower, 1);
        if (!collector.heldItem) collector.heldItem = rollComebackItem(collector.rank, rand);
        events.push({ kind: 'pickup', kart: collector });
        if (collector.isPlayer && audio) audio.playPickup(collector.tower.crates);
      });

      stepProjectiles(projectiles, karts, spline, layout.roadHalfWidth, dt, (victim, proj, dropped) => {
        events.push({ kind: 'hit', kart: victim, proj, dropped });
        if (victim.isPlayer) {
          pushBanner('1x SPIN!', `HIT BY ${proj.label}`, 1.4);
          if (audio) audio.playSpinTopple();
        } else if (proj.ownerId === player.id) {
          pushBanner('1x SPIN!', `DIRECT HIT ON ${victim.name.toUpperCase()}!`, 1.4);
        }
      });

      // Prune dead projectiles periodically
      for (let i = projectiles.length - 1; i >= 0; i -= 1) {
        if (!projectiles[i].alive) projectiles.splice(i, 1);
      }

      updateStandings(karts);
      state.threat = evaluateIncomingThreat(player, projectiles, spline.length);
      if (audio) {
        audio.updateEngine(Math.min(1, player.speed / 55), player.drift.active, player.boost.timer > 0);
      }
    }
  }

  return { state, step, pushBanner };
}
