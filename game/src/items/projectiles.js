// Active item execution and projectile simulation (homing darts, bouncing nuts, mines, shockwaves, tethers).

import { addSpiceCrate, toppleTower } from '../feel/towerStack.js';
import { triggerBoost, BOOST_SPEC } from '../feel/boost.js';
import { triggerSingleSpin } from '../feel/spinOnce.js';

let nextProjId = 1;

export function activateKartItem(kart, karts, projectiles, trackLength, onEvent) {
  const item = kart.heldItem;
  if (!item) return false;
  kart.heldItem = null;

  if (item.kind === 'defense') {
    kart.shieldActive = true;
    kart.shieldTimer = 9.0;
    onEvent('shield', kart);
    return true;
  }
  if (item.kind === 'boost') {
    triggerBoost(kart.boost, BOOST_SPEC.itemSurgeDuration, BOOST_SPEC.itemSurgeMul, 0xff9f1c, 'clove');
    addSpiceCrate(kart.tower, 1);
    onEvent('boost', kart);
    return true;
  }
  if (item.kind === 'boost2') {
    triggerBoost(kart.boost, 2.25, 1.38, 0xffd166, 'twin', true);
    onEvent('boost', kart);
    return true;
  }
  if (item.kind === 'overdrive') {
    triggerBoost(kart.boost, BOOST_SPEC.overdriveDuration, BOOST_SPEC.overdriveMul, 0xff2ec4, 'overdrive', true);
    kart.shieldActive = true;
    kart.shieldTimer = 3.6;
    onEvent('boost', kart);
    return true;
  }
  if (item.kind === 'comeback') {
    triggerBoost(kart.boost, 2.55, 1.40, 0x06d6a0, 'tether', true);
    addSpiceCrate(kart.tower, 2);
    onEvent('boost', kart);
    return true;
  }
  if (item.kind === 'aoe') {
    // Storm Ring expands and triggers exact 1x SPIN! on nearby rivals ahead/beside.
    projectiles.push({
      id: nextProjId++,
      ownerId: kart.id,
      kind: 'aoe',
      label: 'STORM RING',
      s: (kart.s + 3) % trackLength,
      lat: kart.lat,
      speed: kart.speed + 22,
      latVel: 0,
      radius: 11.5,
      ttl: 1.4,
      colorHex: 0xd904ff,
      alive: true,
      worldX: kart.worldX,
      worldY: kart.worldY,
      worldZ: kart.worldZ,
    });
    triggerBoost(kart.boost, 1.1, 1.24, 0xd904ff, 'storm');
    onEvent('storm', kart);
    return true;
  }
  if (item.kind === 'hazard') {
    projectiles.push({
      id: nextProjId++,
      ownerId: kart.id,
      kind: 'hazard',
      label: 'PEPPER MINE',
      s: (kart.s - 3.6 + trackLength) % trackLength,
      lat: kart.lat,
      speed: 0,
      latVel: 0,
      radius: 2.1,
      ttl: 18.0,
      colorHex: 0xe63946,
      alive: true,
      worldX: kart.worldX,
      worldY: kart.worldY,
      worldZ: kart.worldZ,
    });
    return true;
  }

  // Homing Chili Dart or wall-bouncing Ricochet Nut
  const isHoming = item.kind === 'homing';
  projectiles.push({
    id: nextProjId++,
    ownerId: kart.id,
    kind: item.kind,
    label: isHoming ? 'CHILI DART' : 'RICOCHET NUT',
    s: (kart.s + 3.8) % trackLength,
    lat: kart.lat,
    speed: Math.max(58, kart.speed + 26),
    latVel: isHoming ? 0 : (kart.steer >= 0 ? 7.5 : -7.5),
    radius: 2.2,
    ttl: 4.5,
    colorHex: isHoming ? 0xff3b5c : 0xff9f1c,
    alive: true,
    worldX: kart.worldX,
    worldY: kart.worldY,
    worldZ: kart.worldZ,
  });
  onEvent('fire', kart);
  return true;
}

export function stepProjectiles(projectiles, karts, spline, roadHalfWidth, dt, onHit) {
  const len = spline.length;
  for (const p of projectiles) {
    if (!p.alive) continue;
    p.ttl -= dt;
    if (p.ttl <= 0) { p.alive = false; continue; }

    p.s = ((p.s + p.speed * dt) % len + len) % len;
    if (p.kind === 'homing') {
      // Gently steer toward nearest rival slightly ahead.
      let target = null;
      let bestDs = 70;
      for (const k of karts) {
        if (k.id === p.ownerId) continue;
        let ds = k.s - p.s;
        if (ds < -len * 0.5) ds += len;
        if (ds > 0 && ds < bestDs) { bestDs = ds; target = k; }
      }
      if (target) {
        p.lat += Math.max(-14, Math.min(14, (target.lat - p.lat) * 4.5)) * dt;
      }
    } else if (p.kind === 'ricochet') {
      p.lat += p.latVel * dt;
      if (Math.abs(p.lat) > roadHalfWidth) {
        p.lat = Math.sign(p.lat) * roadHalfWidth;
        p.latVel = -p.latVel;
      }
    }

    const pt = spline.pointAt(p.s, p.lat, 0.7);
    p.worldX = pt.x;
    p.worldY = pt.y;
    p.worldZ = pt.z;

    for (const k of karts) {
      if (k.id === p.ownerId) continue;
      let ds = Math.abs(k.s - p.s);
      if (ds > len * 0.5) ds = len - ds;
      const latDist = Math.abs(k.lat - p.lat);
      if (ds < p.radius && latDist < p.radius) {
        const spun = triggerSingleSpin(k.spin, k, p.label);
        if (spun) {
          const dropped = toppleTower(k.tower, 1);
          onHit(k, p, dropped);
        }
        if (p.kind !== 'aoe') {
          p.alive = false;
          break;
        }
      }
    }
  }
}
