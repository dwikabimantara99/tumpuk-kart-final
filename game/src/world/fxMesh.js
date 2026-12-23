// Visual FX pool: blazing 3-tier drift sparks, dark asphalt skidmarks, tumbling crates, properly-scaled 0.85m item boxes,
// active projectiles, and glowing 3D incoming telegraph arcs.

import { DRIFT_TIERS } from '../feel/drift.js';
import { CRATE_PALETTE } from '../feel/towerStack.js';
import { computeThreatArc, TELEGRAPH_SPEC } from '../items/telegraph.js';

const THREE = window.THREE;

function makeItemBoxMesh() {
  const grp = new THREE.Group();
  // Properly scaled 0.85m translucent golden-amber floating spice item box (NEVER swallows camera!)
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.86, 0.86),
    new THREE.MeshLambertMaterial({ color: 0xffb703 }),
  );
  const bandX = new THREE.Mesh(
    new THREE.BoxGeometry(0.90, 0.22, 0.90),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.94, 0.94),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true }),
  );
  grp.add(cube, bandX, rim);
  return grp;
}

export function createFxSystem(scene, simState) {
  const { spline, pickups } = simState;

  // 1. Item pickup meshes
  const pickupMeshes = pickups.map((box) => {
    const m = makeItemBoxMesh();
    const pt = spline.pointAt(box.s, box.lat, 1.05);
    m.position.set(pt.x, pt.y, pt.z);
    scene.add(m);
    return m;
  });

  // 2. Pooled bright crisp 3D drift spark streaks (Cyan / Amber / Magenta)
  const sparkPool = [];
  const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.68);
  for (let i = 0; i < 90; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffae00 });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    sparkPool.push({ mesh, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.35 });
  }
  let sparkCursor = 0;

  // 3. Pooled dark tire skidmarks painted directly onto asphalt
  const skidPool = [];
  const skidGeo = new THREE.PlaneGeometry(0.46, 2.25);
  const skidMat = new THREE.MeshBasicMaterial({ color: 0x090d14, transparent: true, opacity: 0.78 });
  for (let i = 0; i < 120; i += 1) {
    const mesh = new THREE.Mesh(skidGeo, skidMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    skidPool.push(mesh);
  }
  let skidCursor = 0;

  // 4. Pooled tumbling spice crates when a kart topples / gets hit!
  const crateBurstPool = [];
  const burstGeo = new THREE.BoxGeometry(0.55, 0.34, 0.58);
  for (let i = 0; i < 24; i += 1) {
    const spec = CRATE_PALETTE[i % CRATE_PALETTE.length];
    const mesh = new THREE.Mesh(burstGeo, new THREE.MeshLambertMaterial({ color: spec.bodyHex }));
    mesh.visible = false;
    scene.add(mesh);
    crateBurstPool.push({ mesh, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, life: 0 });
  }
  let burstCursor = 0;

  // 5. Projectile pool
  const projMeshes = new Map();

  // 6. Glowing incoming threat telegraph arc + ground warning ring
  const arcNodes = [];
  for (let i = 0; i <= TELEGRAPH_SPEC.arcSegments; i += 1) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 6),
      new THREE.MeshBasicMaterial({ color: TELEGRAPH_SPEC.dangerColorHex }),
    );
    dot.visible = false;
    scene.add(dot);
    arcNodes.push(dot);
  }
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 2.05, 24),
    new THREE.MeshBasicMaterial({ color: TELEGRAPH_SPEC.dangerColorHex, side: THREE.DoubleSide }),
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  scene.add(targetRing);

  function spawnDriftSpark(x, y, z, heading, driftDir, hexColor) {
    const sp = sparkPool[sparkCursor % sparkPool.length];
    sparkCursor += 1;
    const spread = ((sparkCursor * 37) % 100) / 100 - 0.5;
    const outAngle = heading + Math.PI - driftDir * 0.95 + spread * 0.85;
    sp.mesh.position.set(x, y + 0.24, z);
    sp.mesh.rotation.y = outAngle;
    sp.mat.color.setHex(sparkCursor % 3 === 0 ? 0xffffff : hexColor);
    const spd = 8.5 + ((sparkCursor * 19) % 9);
    sp.vx = Math.sin(outAngle) * spd;
    sp.vy = 2.9 + ((sparkCursor * 13) % 5) * 0.55;
    sp.vz = Math.cos(outAngle) * spd;
    sp.life = 0.28;
    sp.maxLife = 0.28;
    sp.mesh.visible = true;
  }

  function stampSkidmark(x, y, z, yaw) {
    const m = skidPool[skidCursor % skidPool.length];
    skidCursor += 1;
    m.position.set(x, y + 0.08, z);
    m.rotation.z = -yaw;
    m.visible = true;
  }

  function spawnCrateScatter(kart, count = 4) {
    for (let i = 0; i < Math.max(2, count); i += 1) {
      const c = crateBurstPool[burstCursor % crateBurstPool.length];
      burstCursor += 1;
      const ang = (i / Math.max(2, count)) * Math.PI * 2 + 0.4;
      c.mesh.position.set(kart.worldX, kart.worldY + 1.4, kart.worldZ);
      c.vx = Math.cos(ang) * 7.5;
      c.vy = 6.2 + (i % 3) * 1.4;
      c.vz = Math.sin(ang) * 7.5;
      c.rx = 6.0;
      c.rz = 5.2;
      c.life = 1.15;
      c.mesh.visible = true;
    }
  }

  function emitDriftEffectsForKart(kart, burstMultiplier = 1) {
    if (!kart.drift.active && burstMultiplier <= 1) return;
    const tierSpec = DRIFT_TIERS[Math.max(1, kart.drift.tier)] || DRIFT_TIERS[1];
    const yaw = kart.heading + kart.drift.visualYaw;
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    for (const side of [-0.95, 0.95]) {
      const wx = kart.worldX + cosY * side - sinY * 0.9;
      const wz = kart.worldZ - sinY * side - cosY * 0.9;
      stampSkidmark(wx, kart.worldY, wz, yaw);
      for (let k = 0; k < burstMultiplier; k += 1) {
        spawnDriftSpark(wx, kart.worldY, wz, yaw, kart.drift.dir || 1, tierSpec.sparkHex);
      }
    }
  }

  function update(dt, sim) {
    // Update item boxes (including position sync for deterministic staging)
    for (let i = 0; i < sim.pickups.length; i += 1) {
      const box = sim.pickups[i];
      const m = pickupMeshes[i];
      m.visible = box.active;
      if (box.active) {
        const pt = spline.pointAt(box.s, box.lat, 1.05 + Math.sin(box.spinPhase) * 0.16);
        m.position.set(pt.x, pt.y, pt.z);
        m.rotation.y = box.spinPhase;
        m.rotation.x = Math.sin(box.spinPhase * 0.8) * 0.25;
      }
    }

    // Emit drift sparks & skidmarks for all drifting karts
    for (const k of sim.karts) {
      if (k.drift.active && k.speed > 14) {
        emitDriftEffectsForKart(k, k.isPlayer ? 2 : 1);
      }
    }

    // Handle topple/hit scatter events
    for (const ev of sim.events) {
      if (ev.kind === 'topple' || ev.kind === 'hit') {
        spawnCrateScatter(ev.kart, Math.max(3, ev.dropped || 4));
      }
    }

    // Step spark pool
    for (const sp of sparkPool) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      if (sp.life <= 0) { sp.mesh.visible = false; continue; }
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.vy -= 14 * dt;
      const sc = Math.max(0.2, sp.life / sp.maxLife);
      sp.mesh.scale.set(sc, sc, 0.7 + sc * 0.9);
    }

    // Step tumbling crates
    for (const c of crateBurstPool) {
      if (c.life <= 0) continue;
      c.life -= dt;
      if (c.life <= 0) { c.mesh.visible = false; continue; }
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.vy -= 16 * dt;
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.z += c.rz * dt;
    }

    // Sync active projectiles
    const aliveIds = new Set();
    for (const p of sim.projectiles) {
      if (!p.alive) continue;
      aliveIds.add(p.id);
      let m = projMeshes.get(p.id);
      if (!m) {
        const geo = p.kind === 'aoe'
          ? new THREE.TorusGeometry(2.6, 0.28, 8, 24)
          : new THREE.OctahedronGeometry(0.68, 0);
        m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: p.colorHex }));
        if (p.kind === 'aoe') m.rotation.x = Math.PI / 2;
        scene.add(m);
        projMeshes.set(p.id, m);
      }
      m.position.set(p.worldX, p.worldY + 0.4, p.worldZ);
      m.rotation.y += dt * 7;
    }
    for (const [id, m] of projMeshes.entries()) {
      if (!aliveIds.has(id)) {
        scene.remove(m);
        projMeshes.delete(id);
      }
    }

    // Sync incoming telegraph arc (or custom staged arc)
    const arcData = sim.customArc || (sim.threat && sim.threat.active ? sim.threat : null);
    if (arcData) {
      const pts = computeThreatArc(
        { x: arcData.fromX, y: arcData.fromY, z: arcData.fromZ },
        { x: arcData.toX, y: arcData.toY, z: arcData.toZ },
      );
      for (let i = 0; i < arcNodes.length; i += 1) {
        arcNodes[i].visible = true;
        arcNodes[i].position.set(pts[i].x, pts[i].y, pts[i].z);
      }
      targetRing.visible = true;
      targetRing.position.set(arcData.toX, arcData.toY - 0.65, arcData.toZ);
    } else {
      for (const d of arcNodes) d.visible = false;
      targetRing.visible = false;
    }
  }

  return { update, emitDriftEffectsForKart, spawnCrateScatter };
}
