// Tumbleforge audio — tiny WebAudio synth, no sound files, no network.
// Each effect is one oscillator burst so the game stays fully offline.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
  return {
    play(name) {
      if (window.TUMBLEFORGE_MUTED) return;
      if (name === 'thud') tone(90, 0.14, 'sine', 0.16, 55);
      else if (name === 'snap') tone(700, 0.08, 'square', 0.07, 240);
      else if (name === 'pop') tone(420, 0.1, 'triangle', 0.12, 900);
      else if (name === 'clank') tone(220, 0.12, 'square', 0.08, 160);
      else if (name === 'click') tone(880, 0.05, 'sine', 0.06);
      else if (name === 'fanfare') {
        tone(523, 0.14, 'triangle', 0.12);
        setTimeout(() => tone(659, 0.14, 'triangle', 0.12), 130);
        setTimeout(() => tone(784, 0.28, 'triangle', 0.14), 260);
      }
    },
  };
}
