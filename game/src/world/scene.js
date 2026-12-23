// Sunlit daytime volcanic archipelago Three.js scene: sky dome, directional sun, ocean, terrain, volcanoes, clouds.

const THREE = window.THREE;

function makeSkyTexture(topHex, horizonHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  const top = new THREE.Color(topHex).getStyle();
  const mid = new THREE.Color(horizonHex).getStyle();
  grad.addColorStop(0.0, top);
  grad.addColorStop(0.58, mid);
  grad.addColorStop(1.0, '#e8f9ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function makeTerrainMesh(spline, biome) {
  const size = 560;
  const segs = 76;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(biome.grassHex);
  const cSand = new THREE.Color(biome.sandHex);
  const cRock = new THREE.Color(biome.rockHex);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = spline.groundY(x, z);
    pos.setY(i, y);

    if (y < 0.35) {
      cTmp.copy(cSand);
    } else if (y > 8.2) {
      cTmp.copy(cGrass).lerp(cRock, Math.min(1, (y - 8.2) / 4.0));
    } else {
      const shade = 0.92 + Math.sin(x * 0.06 + z * 0.05) * 0.08;
      cTmp.copy(cGrass).multiplyScalar(shade);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function makeVolcano(x, z, radius, height, biome) {
  const grp = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 10),
    new THREE.MeshLambertMaterial({ color: biome.volcanoHex, flatShading: true }),
  );
  cone.position.y = height * 0.45;
  grp.add(cone);

  const lavaGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.28, 3.2, 8),
    new THREE.MeshBasicMaterial({ color: 0xff6b2b }),
  );
  lavaGlow.position.y = height * 0.89;
  grp.add(lavaGlow);

  const plume = new THREE.Mesh(
    new THREE.DodecahedronGeometry(radius * 0.24, 0),
    new THREE.MeshLambertMaterial({ color: 0xf4f7fb, flatShading: true }),
  );
  plume.position.set(radius * 0.06, height * 1.03, 0);
  plume.scale.set(1.5, 0.7, 1.2);
  grp.add(plume);

  grp.position.set(x, -1.5, z);
  return grp;
}

function makeCloud(x, y, z, scale) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const puffs = [[0, 0, 0, 1.0], [1.2, -0.15, 0.1, 0.75], [-1.15, -0.2, -0.1, 0.72], [0.4, 0.35, -0.2, 0.65]];
  for (const [px, py, pz, r] of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 0), mat);
    m.position.set(px * scale, py * scale, pz * scale);
    grp.add(m);
  }
  grp.position.set(x, y, z);
  return grp;
}

export function createWorldScene(canvas, spline, biome) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = makeSkyTexture(biome.skyTop, biome.skyHorizon);
  scene.fog = new THREE.Fog(biome.fogHex, 190, 520);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / Math.max(1, window.innerHeight), 0.3, 900);

  // Crisp bright daylight sun + sky/ground hemisphere lighting
  const hemi = new THREE.HemisphereLight(biome.hemiSky, biome.hemiGround, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(biome.sunHex, 1.15);
  sun.position.set(110, 170, 90);
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xa8e0ff, 0.32);
  fill.position.set(-120, 60, -80);
  scene.add(fill);

  // Shimmering ocean water plane
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshLambertMaterial({ color: biome.oceanHex }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.75;
  scene.add(ocean);

  // Grounded island terrain contoured to track elevation
  scene.add(makeTerrainMesh(spline, biome));

  // Distant iconic volcanic peaks around the horizon
  scene.add(makeVolcano(260, -220, 62, 74, biome));
  scene.add(makeVolcano(-280, 210, 54, 62, biome));
  scene.add(makeVolcano(310, 240, 48, 52, biome));
  scene.add(makeVolcano(-250, -240, 44, 48, biome));

  // High sunlit cumulus clouds
  const cloudCoords = [
    [-120, 74, -140, 6.2], [95, 82, -160, 7.0], [210, 72, 45, 5.8],
    [-190, 78, 85, 6.5], [40, 86, 220, 7.2], [-70, 70, 240, 5.5],
  ];
  for (const [cx, cy, cz, cs] of cloudCoords) {
    scene.add(makeCloud(cx, cy, cz, cs));
  }

  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  return { renderer, scene, camera, resize };
}
