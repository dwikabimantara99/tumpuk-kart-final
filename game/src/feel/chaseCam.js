// Elevated chase camera keeping hero kart prominent (28% frame) while looking cleanly OVER the low spice rack.

import { BOOST_SPEC } from './boost.js';

export function createChaseCam(camera) {
  const state = {
    x: 0, y: 6, z: -12,
    lookX: 0, lookY: 2, lookZ: 10,
    initialized: false,
    overrideMode: null,
  };

  function update(player, spline, dt, snap = false) {
    if (state.overrideMode) {
      const { camPos, lookAt, fov } = state.overrideMode;
      camera.position.set(camPos.x, camPos.y, camPos.z);
      camera.fov = fov || 60;
      camera.updateProjectionMatrix();
      camera.lookAt(lookAt.x, lookAt.y, lookAt.z);
      return;
    }

    const backDist = 8.4 - player.boost.flameScale * 0.5;
    const height = 4.65;
    const sideShift = -player.drift.visualYaw * 3.1;
    const sinH = Math.sin(player.heading);
    const cosH = Math.cos(player.heading);

    const tx = player.worldX - sinH * backDist + cosH * sideShift;
    const ty = player.worldY + height;
    const tz = player.worldZ - cosH * backDist - sinH * sideShift;

    const ahead = spline.pointAt((player.s + 18) % spline.length, player.lat * 0.55, 1.35);

    if (!state.initialized || snap) {
      state.x = tx; state.y = ty; state.z = tz;
      state.lookX = ahead.x; state.lookY = ahead.y; state.lookZ = ahead.z;
      state.initialized = true;
    } else {
      const kPos = Math.min(1, dt * 8.5);
      const kLook = Math.min(1, dt * 11.0);
      state.x += (tx - state.x) * kPos;
      state.y += (ty - state.y) * kPos;
      state.z += (tz - state.z) * kPos;
      state.lookX += (ahead.x - state.lookX) * kLook;
      state.lookY += (ahead.y - state.lookY) * kLook;
      state.lookZ += (ahead.z - state.lookZ) * kLook;
    }

    camera.position.set(state.x, state.y, state.z);
    const targetFov = BOOST_SPEC.baseFov + player.boost.fovBonus + (player.drift.active ? 3.5 : 0);
    camera.fov += (targetFov - camera.fov) * (snap ? 1 : Math.min(1, dt * 9));
    camera.updateProjectionMatrix();
    camera.lookAt(state.lookX, state.lookY, state.lookZ);
  }

  return {
    update,
    setOverride(cfg) { state.overrideMode = cfg; },
    reset() { state.initialized = false; state.overrideMode = null; },
  };
}
