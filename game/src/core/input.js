// Keyboard + mouse controller: WASD/Arrows drive, Shift drift, Space/E/LeftClick item, P/Esc pause, R restart.

export function createInputController(canvas, onAudioUnlock) {
  const keys = new Set();
  let mouseDown = false;
  let mouseSteer = 0;
  let mouseItemQueued = false;
  let pauseQueued = false;
  let restartQueued = false;
  let itemQueued = false;

  function onKeyDown(e) {
    onAudioUnlock();
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!keys.has(code)) {
      if (code === 'Space' || code === 'KeyE') itemQueued = true;
      if (code === 'Escape' || code === 'KeyP') pauseQueued = true;
      if (code === 'KeyR') restartQueued = true;
    }
    keys.add(code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerDown(e) {
    if (e.target !== canvas) return;
    onAudioUnlock();
    mouseDown = true;
    updateMouseSteer(e);
    if (e.button === 0) mouseItemQueued = true;
  }

  function onPointerMove(e) {
    if (!mouseDown) return;
    updateMouseSteer(e);
  }

  function onPointerUp() {
    mouseDown = false;
    mouseSteer = 0;
  }

  function updateMouseSteer(e) {
    const rect = canvas.getBoundingClientRect();
    const norm = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    mouseSteer = Math.max(-1, Math.min(1, norm * 1.45));
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    poll() {
      const kbThrottle = keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
      const kbBrake = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
      const kbLeft = keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0;
      const kbRight = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
      const kbSteer = kbRight - kbLeft;
      const drift = keys.has('ShiftLeft') || keys.has('ShiftRight');

      const useItem = itemQueued || mouseItemQueued;
      const pause = pauseQueued;
      const restart = restartQueued;
      itemQueued = false;
      mouseItemQueued = false;
      pauseQueued = false;
      restartQueued = false;

      return {
        throttle: kbThrottle || (mouseDown ? 1 : 0),
        brake: kbBrake,
        steer: kbSteer !== 0 ? kbSteer : (mouseDown ? mouseSteer : 0),
        drift,
        useItem,
        pause,
        restart,
      };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
