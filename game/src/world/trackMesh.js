// Procedural 3D track geometry: asphalt ribbon, dual crimson-cream kerbs, apex line, shortcut bridges, and start gantry.

import { EDGE_STYLE } from '../tracks/edges.js';
import { idealLateralAt } from '../tracks/lines.js';
import { getShortcutLatAt } from '../tracks/shortcuts.js';
import { computeGridSlots } from '../race/gridStart.js';
import {
  makeAsphaltTexture,
  makeCheckeredTexture,
  makeShortcutDeckTexture,
  makeShortcutSignTexture,
  buildGroundedProps,
} from './trackProps.js';

const THREE = window.THREE;

function buildRibbonGeometry(spline, latLeft, latRight, yOffset, uScale = 1) {
  const n = spline.count;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= n; i += 1) {
    const f = spline.frames[i % n];
    const v = (i / n) * uScale;
    positions.push(
      f.x + f.rx * latLeft, f.y + yOffset, f.z + f.rz * latLeft,
      f.x + f.rx * latRight, f.y + yOffset, f.z + f.rz * latRight,
    );
    uvs.push(0, v, 1, v);
    if (i < n) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildDualKerbs(spline, roadHalfWidth, shortcuts) {
  const grp = new THREE.Group();
  const n = spline.count;
  const positions = [];
  const colors = [];
  const indices = [];
  const cRed = new THREE.Color(EDGE_STYLE.kerbRedHex);
  const cCream = new THREE.Color(EDGE_STYLE.kerbCreamHex);
  const kw = EDGE_STYLE.kerbWidth;

  for (const side of [-1, 1]) {
    const inner = side * roadHalfWidth;
    const outer = side * (roadHalfWidth + kw);
    const latA = Math.min(inner, outer);
    const latB = Math.max(inner, outer);
    let vertOffset = positions.length / 3;

    for (let i = 0; i < n; i += 1) {
      const f0 = spline.frames[i];
      const f1 = spline.frames[(i + 1) % n];
      const inGap = shortcuts.some((sc) => sc.side === side && getShortcutLatAt(sc, f0.s, spline.length) !== null);
      if (inGap) continue;

      const stripe = Math.floor(f0.s / EDGE_STYLE.kerbSegmentMeters) % 2 === 0 ? cRed : cCream;
      const base = vertOffset;
      positions.push(
        f0.x + f0.rx * latA, f0.y + 0.06, f0.z + f0.rz * latA,
        f0.x + f0.rx * latB, f0.y + 0.06, f0.z + f0.rz * latB,
        f1.x + f1.rx * latA, f1.y + 0.06, f1.z + f1.rz * latA,
        f1.x + f1.rx * latB, f1.y + 0.06, f1.z + f1.rz * latB,
      );
      for (let k = 0; k < 4; k += 1) colors.push(stripe.r, stripe.g, stripe.b);
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      vertOffset += 4;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  grp.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  return grp;
}

function buildApexLineRibbon(spline, roadHalfWidth) {
  const n = spline.count;
  const positions = [];
  const indices = [];
  for (let i = 0; i <= n; i += 1) {
    const f = spline.frames[i % n];
    const lat = idealLateralAt(f.curvature, roadHalfWidth);
    positions.push(
      f.x + f.rx * (lat - 0.55), f.y + 0.045, f.z + f.rz * (lat - 0.55),
      f.x + f.rx * (lat + 0.55), f.y + 0.045, f.z + f.rz * (lat + 0.55),
    );
    if (i < n) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
}

function buildShortcutBridges(spline, shortcuts) {
  const grp = new THREE.Group();
  const deckMat = new THREE.MeshLambertMaterial({ map: makeShortcutDeckTexture(), side: THREE.DoubleSide });
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x6f431e });
  const signMat = new THREE.MeshBasicMaterial({ map: makeShortcutSignTexture() });
  const bannerMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  for (const sc of shortcuts) {
    const span = (sc.endS - sc.startS + spline.length) % spline.length;
    const steps = 28;
    const pos = [];
    const uvs = [];
    const idx = [];

    for (let i = 0; i <= steps; i += 1) {
      const frac = i / steps;
      const s = (sc.startS + frac * span) % spline.length;
      const sample = getShortcutLatAt(sc, s, spline.length) || { lat: sc.entryLat, lift: 0, halfWidth: sc.width * 0.5 };
      const f = spline.sample(s);
      const l = sample.lat - sample.halfWidth;
      const r = sample.lat + sample.halfWidth;
      pos.push(
        f.x + f.rx * l, f.y + sample.lift + 0.14, f.z + f.rz * l,
        f.x + f.rx * r, f.y + sample.lift + 0.14, f.z + f.rz * r,
      );
      uvs.push(0, frac, 1, frac);
      if (i < steps) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }

      if (i % 7 === 0 && i > 0 && i < steps) {
        const cx = f.x + f.rx * sample.lat;
        const cz = f.z + f.rz * sample.lat;
        const gy = spline.groundY(cx, cz);
        const h = Math.max(0.8, f.y + sample.lift - gy + 0.5);
        for (const postOff of [-sample.halfWidth * 0.8, sample.halfWidth * 0.8]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, 0.45), pillarMat);
          post.position.set(f.x + f.rx * (sample.lat + postOff), gy + h * 0.5, f.z + f.rz * (sample.lat + postOff));
          grp.add(post);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    grp.add(new THREE.Mesh(geo, deckMat));

    const entryS = (sc.startS + span * 0.14) % spline.length;
    const entrySample = getShortcutLatAt(sc, entryS, spline.length);
    const ef = spline.sample(entryS);
    if (entrySample) {
      const arch = new THREE.Group();
      const postH = 5.0;
      const w = sc.width + 0.8;
      const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.6, postH, 0.6), pillarMat);
      leftPost.position.set(-w * 0.5, postH * 0.5, 0);
      const rightPost = leftPost.clone();
      rightPost.position.x = w * 0.5;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 1.75, 0.75), [
        bannerMat, bannerMat, bannerMat, bannerMat, signMat, signMat,
      ]);
      beam.position.set(0, postH + 0.4, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.5, 0.25, 0.82), stripeMat);
      trim.position.set(0, postH + 1.32, 0);
      arch.add(leftPost, rightPost, beam, trim);
      arch.position.set(ef.x + ef.rx * entrySample.lat, ef.y + entrySample.lift, ef.z + ef.rz * entrySample.lat);
      arch.rotation.y = Math.atan2(ef.tx, ef.tz);
      grp.add(arch);
    }
  }
  return grp;
}

function buildStartGantryAndGrid(spline, roadHalfWidth) {
  const grp = new THREE.Group();
  const f = spline.sample(0);
  const angle = Math.atan2(f.tx, f.tz);

  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(roadHalfWidth * 2, 2.8),
    new THREE.MeshBasicMaterial({ map: makeCheckeredTexture() }),
  );
  line.rotation.x = -Math.PI / 2;
  line.rotation.z = -angle;
  line.position.set(f.x, f.y + 0.06, f.z);
  grp.add(line);

  const gridSlots = computeGridSlots(8, spline.length);
  const boxMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const slot of gridSlots) {
    const pt = spline.pointAt(slot.s, slot.lat, 0.05);
    const box = new THREE.Group();
    const front = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.35), boxMat);
    front.rotation.x = -Math.PI / 2;
    front.position.set(0, 0, 1.9);
    const leftSide = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 3.4), boxMat);
    leftSide.rotation.x = -Math.PI / 2;
    leftSide.position.set(-1.25, 0, 0.25);
    const rightSide = leftSide.clone();
    rightSide.position.x = 1.25;
    box.add(front, leftSide, rightSide);
    box.position.set(pt.x, pt.y, pt.z);
    box.rotation.y = Math.atan2(pt.frame.tx, pt.frame.tz);
    grp.add(box);
  }

  const gantry = new THREE.Group();
  const span = roadHalfWidth * 2 + 2.8;
  const h = 7.6;
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x1b263b });
  const beamMat = new THREE.MeshLambertMaterial({ color: 0xd62828 });
  const checkerMat = new THREE.MeshBasicMaterial({ map: makeCheckeredTexture() });

  const lp = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 1.1), pillarMat);
  lp.position.set(-span * 0.5, h * 0.5, 0);
  const rp = lp.clone();
  rp.position.x = span * 0.5;
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(span + 1.4, 1.7, 1.15), beamMat);
  topBeam.position.set(0, h + 0.4, 0);
  const checkStrip = new THREE.Mesh(new THREE.BoxGeometry(span + 1.5, 0.55, 1.22), checkerMat);
  checkStrip.position.set(0, h - 0.52, 0);

  const lightHousing = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.5, 0.9), pillarMat);
  lightHousing.position.set(0, h - 1.55, 0);
  gantry.add(lp, rp, topBeam, checkStrip, lightHousing);

  const lightMeshes = [];
  for (let i = 0; i < 3; i += 1) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), mat);
    bulb.position.set((i - 1) * 1.75, h - 1.55, -0.45);
    gantry.add(bulb);
    const bulbBack = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), mat);
    bulbBack.position.set((i - 1) * 1.75, h - 1.55, 0.45);
    gantry.add(bulbBack);
    lightMeshes.push(mat);
  }

  gantry.position.set(f.x, f.y, f.z);
  gantry.rotation.y = angle;
  grp.add(gantry);

  function setCountdownLights(lightsLit) {
    for (let i = 0; i < 3; i += 1) {
      if (lightsLit >= 4) lightMeshes[i].color.setHex(0x22c55e);
      else if (i < lightsLit) lightMeshes[i].color.setHex(0xff2e2e);
      else lightMeshes[i].color.setHex(0x2b3446);
    }
  }

  return { group: grp, setCountdownLights };
}

export function buildTrackWorld(scene, simState) {
  const { spline, layout, biome, shortcuts, boostPads } = simState;
  const root = new THREE.Group();

  const shoulderGeo = buildRibbonGeometry(spline, -(layout.roadHalfWidth + 4.8), layout.roadHalfWidth + 4.8, -0.06, 1);
  root.add(new THREE.Mesh(shoulderGeo, new THREE.MeshLambertMaterial({ color: biome.sandHex, side: THREE.DoubleSide })));

  const roadGeo = buildRibbonGeometry(spline, -layout.roadHalfWidth, layout.roadHalfWidth, 0.03, 1);
  root.add(new THREE.Mesh(roadGeo, new THREE.MeshLambertMaterial({ map: makeAsphaltTexture(biome.asphaltHex), side: THREE.DoubleSide })));

  root.add(buildDualKerbs(spline, layout.roadHalfWidth, shortcuts));
  root.add(buildApexLineRibbon(spline, layout.roadHalfWidth));
  root.add(buildShortcutBridges(spline, shortcuts));

  const padMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const padRimMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  for (const pad of boostPads) {
    const pt = spline.pointAt(pad.s, pad.lat, 0.06);
    const pGrp = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(pad.width + 0.5, pad.length + 0.5), padRimMat);
    rim.rotation.x = -Math.PI / 2;
    const core = new THREE.Mesh(new THREE.PlaneGeometry(pad.width, pad.length), padMat);
    core.rotation.x = -Math.PI / 2;
    core.position.y = 0.015;
    pGrp.add(rim, core);
    pGrp.position.set(pt.x, pt.y, pt.z);
    pGrp.rotation.y = Math.atan2(pt.frame.tx, pt.frame.tz);
    root.add(pGrp);
  }

  const startGantry = buildStartGantryAndGrid(spline, layout.roadHalfWidth);
  root.add(startGantry.group);
  root.add(buildGroundedProps(spline, layout.roadHalfWidth, shortcuts, biome, layout.index * 31 + 17));

  scene.add(root);
  return { root, setCountdownLights: startGantry.setCountdownLights };
}
