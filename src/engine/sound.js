// Tiny WebAudio bleeps in the Apple-II spirit. V toggles the volume.
let ctx = null;
let enabled = true;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}

function blip(freq, dur, type = 'square', vol = 0.04) {
  if (!enabled) return;
  try {
    const a = ac();
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur);
  } catch (e) { /* audio may be blocked until user gesture */ }
}

export const SFX = {
  step: () => blip(220, 0.03, 'square', 0.02),
  blocked: () => blip(80, 0.12, 'sawtooth'),
  hit: () => blip(140, 0.1, 'sawtooth', 0.06),
  miss: () => blip(500, 0.04, 'square', 0.02),
  spell: () => { blip(400, 0.08); setTimeout(() => blip(700, 0.1), 60); },
  gate: () => { blip(300, 0.1, 'sine'); setTimeout(() => blip(600, 0.15, 'sine'), 90); },
  gold: () => { blip(900, 0.06); setTimeout(() => blip(1200, 0.08), 50); },
  ouch: () => blip(100, 0.2, 'sawtooth', 0.07),
  victory: () => [262, 330, 392, 523].forEach((f, i) => setTimeout(() => blip(f, 0.15), i * 120)),
  death: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'sawtooth'), i * 180)),
};
