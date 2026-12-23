// Tiny WebAudio synth: engine hum, pickups, boosts, spins and the finish fanfare.
let ctx = null, engine = null, engineGain = null;
export function startAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = "sawtooth";
    engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 900;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}
export function engineSound(speedPct, racing) {
  if (!ctx || !engine) return;
  engine.frequency.value = 60 + speedPct * 220;
  engineGain.gain.value = racing ? 0.025 + speedPct * 0.03 : 0;
}
function blip(freq, dur = 0.12, type = "square", vol = 0.06, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
export const sfx = {
  pickup: () => { blip(880, 0.1); setTimeout(() => blip(1320, 0.14), 70); },
  boost: () => blip(300, 0.45, "sawtooth", 0.07, 900),
  spin: () => blip(700, 0.5, "triangle", 0.08, -550),
  hit: () => blip(160, 0.18, "square", 0.09, -80),
  count: (go) => blip(go ? 1046 : 523, go ? 0.5 : 0.2, "square", 0.08),
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.35, "triangle", 0.09), i * 160)),
};
