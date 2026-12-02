// audio.js — procedural WebAudio sound: a sawtooth engine whose pitch
// tracks speed, countdown beeps, a nitro whoosh and a finish jingle.
// No audio files; everything is synthesised. Sound starts on the first
// user gesture, as browsers require.

export function makeAudio() {
  let ctx = null, engine = null, engineGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  function beep(freq, dur, gain = 0.16, type = 'square') {
    if (!ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    unlock: ensure,
    engine(speedPct, racing) {
      if (!ctx || !engine) return;
      engine.frequency.value = 55 + speedPct * 165;
      engineGain.gain.value = racing ? 0.05 + speedPct * 0.05 : 0.015;
    },
    beep(n) { beep(440, 0.16); },
    go() { beep(880, 0.4, 0.2); },
    lap() { beep(660, 0.12); setTimeout(() => beep(880, 0.18), 110); },
    bump() { beep(90, 0.18, 0.25, 'triangle'); },
    whoosh() { beep(1200, 0.25, 0.06, 'sawtooth'); },
    finish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, 0.18), i * 130)); },
  };
}
