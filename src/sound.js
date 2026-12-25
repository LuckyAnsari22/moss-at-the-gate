// Little sounds, made with the browser's own synthesiser. No audio files.
let ac = null, out = null, on = true, timer = 0, step = 0;
const wake = () => { if (!ac) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return true; };
function note(f, len = 0.1, type = 'square', vol = 0.05, when = 0, slide = 0) {
  if (!on || !ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
export const sfx = {
  tap: () => note(420, 0.05, 'square', 0.03), pick: () => { note(520, 0.06); note(780, 0.08, 'square', 0.04, 0.05); }, back: () => note(300, 0.08, 'square', 0.04, 0, -120),
  talk: () => note(118 + Math.random() * 40, 0.05, 'triangle', 0.1), learn: (l) => note(200 + 500 * (1 - Math.min(1, l)), 0.05, 'triangle', 0.05),
  right: () => { note(660, 0.08, 'triangle', 0.1); note(990, 0.12, 'triangle', 0.09, 0.07); }, wrong: () => note(170, 0.25, 'sawtooth', 0.05, 0, -90),
  gate: () => { for (let i = 0; i < 4; i++) note(90 + i * 12, 0.05, 'square', 0.03, i * 0.05); }, bell: () => { note(1240, 0.7, 'sine', 0.12); note(1860, 0.5, 'sine', 0.05); }, tear: () => { for (let i = 0; i < 7; i++) note(900 - i * 90, 0.03, 'sawtooth', 0.03, i * 0.018); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(f, 0.22, 'triangle', 0.1, i * 0.11)),
};
const TUNE = [220, 330, 262, 392, 330, 262, 196, 294, 247, 392, 294, 247, 175, 262, 220, 349, 262, 220, 196, 294, 247, 330, 294, 0];
export function startMusic() { if (!wake() || timer) return; timer = setInterval(() => { if (!on || document.hidden) return; const f = TUNE[step % TUNE.length]; if (f) note(f, 0.9, 'sine', 0.035); if (step % 6 === 0) note(TUNE[step % TUNE.length] / 2 || 110, 2, 'triangle', 0.045); step++; }, 420); }
export const toggle = () => { on = !on; if (on) wake(); return on; };
export const isOn = () => on;
