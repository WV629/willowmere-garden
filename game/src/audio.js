// Willowmere Garden — tiny WebAudio synth: no sound files, every effect is a few
// oscillators. Created lazily on the first user gesture so browsers allow it.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    play(name) {
      if (name === 'plant') tone(520, 0.12, 'triangle', 0.07, -180);
      else if (name === 'water') {
        tone(900, 0.18, 'sine', 0.04, -500);
        tone(700, 0.22, 'sine', 0.03, -350);
      } else if (name === 'harvest') {
        tone(660, 0.1, 'triangle', 0.08);
        setTimeout(() => tone(880, 0.14, 'triangle', 0.08), 70);
      } else if (name === 'coin') {
        tone(990, 0.1, 'square', 0.04);
        setTimeout(() => tone(1320, 0.16, 'square', 0.04), 80);
      } else if (name === 'quest') {
        [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.07), i * 90));
      } else if (name === 'click') tone(440, 0.06, 'sine', 0.05);
      else if (name === 'day') {
        [392, 523].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.06), i * 120));
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
