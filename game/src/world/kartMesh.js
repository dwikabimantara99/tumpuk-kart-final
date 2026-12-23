// Low-poly toon 3D kart meshes: 4 distinct silhouettes, driver helmet, dark contact shadow,
// low <=1.18x TUMPUK rear spice crate rack, layered boost flames, shield dome, and 360-degree spin vortex ring.

import { CRATE_PALETTE } from '../feel/towerStack.js';

const THREE = window.THREE;

function makeNumberDecal(num) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 32, 35);
  return new THREE.CanvasTexture(c);
}

export function createKartRig(kart) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Grounded contact shadow oval directly beneath kart
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 16),
    new THREE.MeshBasicMaterial({ color: 0x0b1220, transparent: true, opacity: 0.42 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  shadow.scale.set(0.95, 1.35, 1);
  root.add(shadow);

  const bodyMat = new THREE.MeshLambertMaterial({ color: kart.bodyHex });
  const trimMat = new THREE.MeshLambertMaterial({ color: kart.trimHex });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });

  // Main chassis tub + silhouette-specific nose & wing
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.48, 2.55), bodyMat);
  tub.position.set(0, 0.48, 0);
  bodyPivot.add(tub);

  const noseW = kart.chassis === 'twinfin' ? 0.95 : kart.chassis === 'buggy' ? 1.25 : 1.18;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(noseW, 0.34, 0.95), bodyMat);
  nose.position.set(0, 0.42, 1.48);
  bodyPivot.add(nose);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 0.34), trimMat);
  bumper.position.set(0, 0.36, 1.92);
  bodyPivot.add(bumper);

  // Side pods + racing number badge
  const pod = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.32, 1.28), trimMat);
  pod.position.set(0, 0.42, 0.05);
  bodyPivot.add(pod);

  const decalTex = makeNumberDecal(kart.number);
  const decalMat = new THREE.MeshBasicMaterial({ map: decalTex, transparent: true });
  for (const side of [-1, 1]) {
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), decalMat);
    badge.position.set(side * 0.96, 0.44, 0.12);
    badge.rotation.y = side * (Math.PI / 2);
    bodyPivot.add(badge);
  }

  // Silhouette rear spoiler / twin fins / rollbar
  if (kart.chassis === 'twinfin') {
    for (const s of [-0.66, 0.66]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.72), trimMat);
      fin.position.set(s, 0.84, -1.05);
      bodyPivot.add(fin);
    }
  } else if (kart.chassis === 'rally') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 0.36), trimMat);
    bar.position.set(0, 1.04, -1.16);
    bodyPivot.add(bar);
  }

  // Twin exhaust pipes
  for (const s of [-0.46, 0.46]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 8), darkMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s, 0.50, -1.36);
    bodyPivot.add(pipe);
  }

  // 4 Wheels with bright contrast rims
  const wheels = [];
  const wheelCoords = [[-0.96, 0.38, 0.95], [0.96, 0.38, 0.95], [-1.02, 0.42, -0.82], [1.02, 0.42, -0.82]];
  for (const [wx, wy, wz] of wheelCoords) {
    const wGrp = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wy, wy, 0.38, 12), tireMat);
    tire.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(wy * 0.52, wy * 0.52, 0.41, 8), rimMat);
    hub.rotation.z = Math.PI / 2;
    wGrp.add(tire, hub);
    wGrp.position.set(wx, wy, wz);
    bodyPivot.add(wGrp);
    wheels.push(wGrp);
  }

  // Driver torso + helmet + visor (positioned slightly forward so low rear crate rack stays clear!)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.46), trimMat);
  torso.position.set(0, 0.96, 0.25);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), new THREE.MeshLambertMaterial({ color: kart.helmetHex }));
  head.position.set(0, 1.48, 0.26);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.24), darkMat);
  visor.position.set(0, 1.50, 0.54);
  bodyPivot.add(torso, head, visor);

  // LOW REAR TUMPUK SPICE CRATE RACK (compact 2-column x 3-row stack, total height <= 1.15x kart!)
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.88), new THREE.MeshLambertMaterial({ color: 0x6f431e }));
  rackBase.position.set(0, 0.78, -0.76);
  bodyPivot.add(rackBase);

  const stackPivot = new THREE.Group();
  stackPivot.position.set(0, 0.86, -0.76);
  bodyPivot.add(stackPivot);

  const crateMeshes = [];
  for (let i = 0; i < 6; i += 1) {
    const spec = CRATE_PALETTE[i % CRATE_PALETTE.length];
    const row = Math.floor(i / 2);
    const col = i % 2;
    const cGrp = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.34, 0.62),
      new THREE.MeshLambertMaterial({ color: spec.bodyHex }),
    );
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.61, 0.11, 0.65),
      new THREE.MeshBasicMaterial({ color: spec.bandHex }),
    );
    cGrp.add(box, band);
    cGrp.position.set((col === 0 ? -0.32 : 0.32), 0.18 + row * 0.35, 0);
    cGrp.visible = false;
    stackPivot.add(cGrp);
    crateMeshes.push(cGrp);
  }

  // Dual layered boost exhaust flames (bright inner core + vivid outer cone)
  const flames = [];
  const outerMat = new THREE.MeshBasicMaterial({ color: 0xffae00, transparent: true, opacity: 0.92 });
  const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  for (const s of [-0.46, 0.46]) {
    const fGrp = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.85, 8), outerMat);
    outer.rotation.x = -Math.PI / 2;
    outer.position.z = -0.92;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.15, 8), innerMat);
    inner.rotation.x = -Math.PI / 2;
    inner.position.z = -0.58;
    fGrp.add(outer, inner);
    fGrp.position.set(s, 0.48, -1.56);
    fGrp.visible = false;
    bodyPivot.add(fGrp);
    flames.push(fGrp);
  }

  // Translucent coral shield dome
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.28, wireframe: true }),
  );
  shieldMesh.position.y = 0.9;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Vivid 360-degree SPIN_ONCE vortex rings (unmistakable in Shot 3!)
  const spinVortex = new THREE.Group();
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.18, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xff2ec4 }),
  );
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.72;
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.15, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff }),
  );
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 1.42;
  spinVortex.add(ring1, ring2);
  spinVortex.visible = false;
  root.add(spinVortex);

  function sync(k) {
    root.position.set(k.worldX, k.worldY, k.worldZ);
    root.rotation.y = k.heading;

    const totalYaw = k.drift.visualYaw + (k.spin.active ? k.spin.angleRad : 0);
    bodyPivot.rotation.y = totalYaw;
    bodyPivot.rotation.z = -k.drift.visualYaw * 0.24;

    const blinkHidden = !k.spin.active && k.spin.invulnTimer > 0 && Math.floor(k.spin.invulnTimer * 14) % 2 === 0;
    bodyPivot.visible = !blinkHidden;

    for (let i = 0; i < wheels.length; i += 1) {
      wheels[i].rotation.x = k.wheelSpin;
      if (i < 2) wheels[i].rotation.y = k.steer * 0.35;
    }

    // Sync low rear spice stack crates & sway
    const count = k.tower.crates;
    for (let i = 0; i < crateMeshes.length; i += 1) {
      crateMeshes[i].visible = i < count;
      const row = Math.floor(i / 2);
      crateMeshes[i].position.x = (i % 2 === 0 ? -0.32 : 0.32) + Math.sin(k.towerSwayAngle) * row * 0.16;
    }
    stackPivot.rotation.z = -k.towerSwayAngle;

    // Sync boost flames (crisp tapered cones, never clipping viewport bottom)
    const flameOn = k.boost.flameScale > 0.08;
    outerMat.color.setHex(k.boost.flameHex || 0xffae00);
    for (const fl of flames) {
      fl.visible = flameOn;
      if (flameOn) fl.scale.set(0.92, 0.92, k.boost.flameScale * 0.95);
    }

    shieldMesh.visible = Boolean(k.shieldActive);
    shieldMesh.rotation.y += 0.04;

    // Sync 360-degree spin vortex ring
    const showVortex = k.spin.active || k.spin.vortexScale > 0.12;
    spinVortex.visible = showVortex;
    if (showVortex) {
      const sc = Math.max(0.4, k.spin.vortexScale);
      spinVortex.scale.set(sc, 1, sc);
      spinVortex.rotation.y = k.spin.angleRad * 1.5;
    }
  }

  return { root, sync };
}
