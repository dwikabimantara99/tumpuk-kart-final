// Procedural track canvas textures (asphalt, checkered finish, shortcut deck/sign) and grounded island props.

import { EDGE_STYLE } from '../tracks/edges.js';
import { getShortcutLatAt } from '../tracks/shortcuts.js';
import { createPrng } from '../core/prng.js';

const THREE = window.THREE;

export function makeAsphaltTexture(asphaltHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = new THREE.Color(asphaltHex).getStyle();
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(42, 0, 44, 256);
  ctx.fillRect(170, 0, 44, 256);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(6, 0, 7, 256);
  ctx.fillRect(243, 0, 7, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillRect(124, 24, 8, 92);
  ctx.fillRect(124, 154, 8, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 95);
  return tex;
}

export function makeCheckeredTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 64; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#111827';
      ctx.fillRect(x, y, sq, sq);
    }
  }
  return new THREE.CanvasTexture(c);
}

export function makeShortcutDeckTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b97732';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#8b511b';
  for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 128, 4);
  ctx.fillStyle = '#ffe047';
  for (let y = 24; y < 256; y += 84) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(106, y + 34);
    ctx.lineTo(106, y + 54);
    ctx.lineTo(64, y + 20);
    ctx.lineTo(22, y + 54);
    ctx.lineTo(22, y + 34);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

export function makeShortcutSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#0b1628';
  ctx.font = '900 66px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHORTCUT >>>', 256, 68);
  return new THREE.CanvasTexture(c);
}

export function buildGroundedProps(spline, roadHalfWidth, shortcuts, biome, seed) {
  const grp = new THREE.Group();
  const rand = createPrng(seed + 77);
  const barrierMat = new THREE.MeshLambertMaterial({ color: EDGE_STYLE.postHex });
  const accentMat = new THREE.MeshLambertMaterial({ color: EDGE_STYLE.railAccentHex });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7f4f24 });
  const leafMat = new THREE.MeshLambertMaterial({ color: biome.foliageHex, flatShading: true });
  const rockMat = new THREE.MeshLambertMaterial({ color: biome.rockHex, flatShading: true });

  const barrierStep = 14;
  for (let s = 8; s < spline.length; s += barrierStep) {
    const f = spline.sample(s);
    const angle = Math.atan2(f.tx, f.tz);
    for (const side of [-1, 1]) {
      const inGap = shortcuts.some((sc) => sc.side === side && getShortcutLatAt(sc, s, spline.length) !== null);
      if (inGap) continue;
      const lat = side * (roadHalfWidth + EDGE_STYLE.wallOffsetExtra + 0.55);
      const bx = f.x + f.rx * lat;
      const bz = f.z + f.rz * lat;
      const by = Math.min(f.y, spline.groundY(bx, bz) + 0.2);
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.15, 5.2),
        (Math.floor(s / barrierStep) % 2 === 0) ? barrierMat : accentMat,
      );
      block.position.set(bx, by + 0.55, bz);
      block.rotation.y = angle;
      grp.add(block);
    }
  }

  for (let s = 12; s < spline.length; s += 20) {
    const f = spline.sample(s);
    for (const side of [-1, 1]) {
      const dist = roadHalfWidth + 13 + rand() * 24;
      const px = f.x + f.rx * side * dist;
      const pz = f.z + f.rz * side * dist;
      const gy = spline.groundY(px, pz);
      if (gy < 0.2) continue;
      const hitsSc = shortcuts.some((sc) => {
        const sam = getShortcutLatAt(sc, s, spline.length);
        return sam && Math.abs(side * dist - sam.lat) < 7.5;
      });
      if (hitsSc) continue;

      if (rand() > 0.35) {
        const tree = new THREE.Group();
        const h = 4.6 + rand() * 3.0;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, h, 6), trunkMat);
        trunk.position.y = h * 0.5 - 0.25;
        tree.add(trunk);
        const crown1 = new THREE.Mesh(new THREE.ConeGeometry(2.6 + rand() * 0.9, 3.6, 7), leafMat);
        crown1.position.y = h + 0.6;
        const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.8, 7), leafMat);
        crown2.position.y = h + 2.2;
        tree.add(crown1, crown2);
        tree.position.set(px, gy, pz);
        grp.add(tree);
      } else {
        const r = 1.4 + rand() * 1.8;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
        rock.scale.set(1.2, 0.72, 1.1);
        rock.position.set(px, gy + r * 0.3, pz);
        rock.rotation.y = rand() * Math.PI;
        grp.add(rock);
      }
    }
  }
  return grp;
}
