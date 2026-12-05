// Synthesised sound only: a low engine hum while thrusting, a rising sweep for
// a scan, a small chime for a discovery, a click for the UI. Nothing is loaded;
// the context is created on the first user gesture and stays muted in screenshots.
export function createAudio() {
  let ctx = null;
  let hum = null;
  let humGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      hum = ctx.createOscillator();
      hum.type = 'sawtooth';
      hum.frequency.value = 42;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      humGain = ctx.createGain();
      humGain.gain.value = 0;
      hum.connect(filter).connect(humGain).connect(ctx.destination);
      hum.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, seconds, type = 'sine', volume = 0.12) {
    const c = ensure();
    if (!c || muted) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + seconds);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + seconds);
    } catch { /* headless or blocked: silence is fine */ }
  }

  return {
    unlock() { ensure(); },
    setMuted(value) { muted = value; if (humGain) humGain.gain.value = 0; },
    isMuted() { return muted; },
    /** Engine hum follows the throttle: 0 silent, 1 full. */
    setThrust(level) {
      const c = ensure();
      if (!c || !humGain || muted) return;
      try {
        humGain.gain.setTargetAtTime(level * 0.05, c.currentTime, 0.08);
        hum.frequency.setTargetAtTime(42 + level * 46, c.currentTime, 0.08);
      } catch { /* ignore */ }
    },
    click() { blip(660, 0.07, 'triangle', 0.08); },
    scanStart() { blip(520, 0.18, 'sine', 0.1); },
    scanTick() { blip(880, 0.06, 'sine', 0.06); },
    discover() {
      blip(523, 0.16, 'sine', 0.12);
      setTimeout(() => blip(659, 0.16, 'sine', 0.12), 110);
      setTimeout(() => blip(784, 0.3, 'sine', 0.14), 220);
    },
    stranded() { blip(220, 0.5, 'sawtooth', 0.1); },
  };
}
