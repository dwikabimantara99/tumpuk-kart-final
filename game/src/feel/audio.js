// Offline Web Audio procedural sound synthesizer: kart engine, drift screech, boost surge, crate clack, 1x spin, fanfare.

export function createSynthAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  let unlocked = false;

  function ensureStarted() {
    if (unlocked || muted) return;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      ctx = new AudioCtor();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 68;
      engineGain.gain.value = 0.0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      unlocked = true;
    } catch {
      unlocked = false;
    }
  }

  function tone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.09) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    unlock() {
      ensureStarted();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(next) {
      muted = Boolean(next);
      if (engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    },
    updateEngine(speedRatio, drifting, boosting) {
      if (!ctx || !engineOsc || !engineGain || muted) return;
      const now = ctx.currentTime;
      const baseHz = 65 + speedRatio * 135 + (boosting ? 45 : 0) + (drifting ? 18 : 0);
      engineOsc.frequency.setTargetAtTime(baseHz, now, 0.06);
      engineGain.gain.setTargetAtTime(0.032 + speedRatio * 0.025, now, 0.08);
    },
    playCountdown(isGo) {
      tone(isGo ? 880 : 440, isGo ? 1175 : 440, isGo ? 0.32 : 0.14, 'square', 0.08);
    },
    playPickup(crates) {
      const pitch = 520 + crates * 75;
      tone(pitch, pitch * 1.35, 0.14, 'triangle', 0.10);
    },
    playBoost(tier = 2) {
      tone(220 + tier * 60, 620 + tier * 110, 0.28, 'sawtooth', 0.09);
    },
    playSpinTopple() {
      tone(520, 120, 0.42, 'sawtooth', 0.11);
    },
    playFinish() {
      tone(523, 523, 0.14, 'triangle', 0.09);
      setTimeout(() => tone(659, 659, 0.14, 'triangle', 0.09), 120);
      setTimeout(() => tone(784, 1046, 0.38, 'triangle', 0.10), 240);
    },
  };
}
