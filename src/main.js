import { frame, debug } from './game.js';
import { init } from './ui.js';
import { W, HT } from './art.js';

const stage = document.getElementById('stage'), canvas = document.getElementById('game'), g = canvas.getContext('2d');
init(document.getElementById('buttons'), document.getElementById('spoken'));
// Scale by whole screen pixels, so every pixel in the art stays square and sharp.
function fit() { const d = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min((innerWidth * d) / W, (innerHeight * d) / HT))); stage.style.width = `${(k * W) / d}px`; stage.style.height = `${(k * HT) / d}px`; }
addEventListener('resize', fit); fit();
let last = performance.now();
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; requestAnimationFrame(loop); frame(g, dt); }
requestAnimationFrame(loop);
if (location.hostname === 'localhost') globalThis.moss = debug;   // for the automated play-through
