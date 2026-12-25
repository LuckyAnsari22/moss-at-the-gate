// Moss's brain, written from scratch: no libraries, no server.
//
//   EYES (trained before the game by tools/pretrain.js, then frozen)
//     24x24x3 pixels -> conv 5x5, stride 2, 10 filters -> ReLU
//                    -> conv 3x3, stride 2, 24 filters -> ReLU
//                    -> strongest match per filter anywhere in the picture
//                    -> 10 named concepts: "red hood", "something hanging behind", ...
//   JUDGEMENT (starts blank, learned live from the player's lessons)
//     10 concepts -> 1 number: how much this looks like a mimic
//
// This is a concept bottleneck model: everything Moss believes has a name the player can read.
// The eyes can see hats and tails. They have no idea which of them matters.
import { rng } from './rng.js';
import { SIZE } from './visitors.js';

const F1 = 10, K1 = 5, S1 = 2, F2 = 24, K2 = 3, S2 = 2;
const N1 = Math.floor((SIZE - K1) / S1) + 1;     // 10
const N2 = Math.floor((N1 - K2) / S2) + 1;       // 4
const CELLS = N2 * N2;
export const SHAPE = { F1, K1, N1, F2, K2, N2 };

/** What the eyes can name. `loud` is how strongly it registers: a hood fills far more of the picture than a tail. */
export const CONCEPTS = [
  { id: 'red', name: 'red hood', loud: 2 }, { id: 'green', name: 'green hood', loud: 2 }, { id: 'blue', name: 'blue hood', loud: 2 },
  { id: 'gold', name: 'gold hood', loud: 2 }, { id: 'grey', name: 'grey hood', loud: 2 },
  { id: 'hang', name: 'tail shape', loud: 1.25 }, { id: 'fins', name: 'river fins', loud: 1.25 },
  { id: 'lantern', name: 'lantern', loud: 1 }, { id: 'staff', name: 'staff', loud: 1 }, { id: 'basket', name: 'basket', loud: 1 },
];
const C = CONCEPTS.length;

export const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const relu = (a) => { for (let i = 0; i < a.length; i++) if (a[i] < 0) a[i] = 0; return a; };

function conv(x, cIn, n, w, b, cOut, k, s, m) {
  const out = new Float32Array(cOut * m * m);
  for (let f = 0; f < cOut; f++) for (let y = 0; y < m; y++) for (let x0 = 0; x0 < m; x0++) {
    let sum = b[f], p = f * cIn * k * k;
    for (let c = 0; c < cIn; c++) for (let j = 0; j < k; j++) { const q = c * n * n + (y * s + j) * n + x0 * s; for (let i = 0; i < k; i++) sum += w[p++] * x[q + i]; }
    out[f * m * m + y * m + x0] = sum;
  }
  return out;
}

/** Send gradients back through a convolution. Returns the gradient for its input when asked. */
function convBack(x, cIn, n, w, g, gw, gb, cOut, k, s, m, wantInput) {
  const gx = wantInput ? new Float32Array(cIn * n * n) : null;
  for (let f = 0; f < cOut; f++) for (let y = 0; y < m; y++) for (let x0 = 0; x0 < m; x0++) {
    const d = g[f * m * m + y * m + x0]; if (d === 0) continue;
    gb[f] += d; let p = f * cIn * k * k;
    for (let c = 0; c < cIn; c++) for (let j = 0; j < k; j++) { const q = c * n * n + (y * s + j) * n + x0 * s; for (let i = 0; i < k; i++, p++) { gw[p] += d * x[q + i]; if (gx) gx[q + i] += d * w[p]; } }
  }
  return gx;
}

/** Adam optimiser over a set of named weight arrays. */
export class Adam {
  constructor(params) { this.p = params; this.t = 0; this.m = {}; this.v = {}; this.g = {}; for (const k in params) for (const s of ['m', 'v', 'g']) this[s][k] = new Float32Array(params[k].length); }
  step(count, lr, decay) {
    this.t++; const c1 = 1 - 0.9 ** this.t, c2 = 1 - 0.999 ** this.t;
    for (const k in this.p) {
      const p = this.p[k], g = this.g[k], m = this.m[k], v = this.v[k], wd = k[0] === 'w' ? decay : 0;
      for (let i = 0; i < p.length; i++) {
        const gi = g[i] / count + wd * p[i];
        m[i] = 0.9 * m[i] + 0.1 * gi; v[i] = 0.999 * v[i] + 0.001 * gi * gi;
        p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8);
      }
      g.fill(0);
    }
  }
}

const start = (r, n, fan) => Float32Array.from({ length: n }, () => r.normal() * Math.sqrt(2 / fan));

export class Eyes {
  constructor(saved, seed = 1) {
    const r = rng(seed);
    this.p = saved ? Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, Float32Array.from(v)])) : {
      w1: start(r, F1 * 3 * K1 * K1, 3 * K1 * K1), b1: new Float32Array(F1), w2: start(r, F2 * F1 * K2 * K2, F1 * K2 * K2), b2: new Float32Array(F2),
      w3: Float32Array.from({ length: C * F2 }, () => r.normal() * 0.1), b3: new Float32Array(C),
    };
  }
  look(x) {
    const p = this.p, a1 = relu(conv(x, 3, SIZE, p.w1, p.b1, F1, K1, S1, N1)), map = relu(conv(a1, F1, N1, p.w2, p.b2, F2, K2, S2, N2));
    const seen = new Float32Array(F2), where = new Int32Array(F2);
    for (let f = 0; f < F2; f++) { let best = f * CELLS; for (let i = 1; i < CELLS; i++) if (map[f * CELLS + i] > map[best]) best = f * CELLS + i; seen[f] = map[best]; where[f] = best; }
    const says = new Float32Array(C);
    for (let k = 0; k < C; k++) { let z = p.b3[k]; for (let i = 0; i < F2; i++) z += p.w3[k * F2 + i] * seen[i]; says[k] = sigmoid(z); }
    return { x, a1, seen, where, says };
  }
  /** Used only by the pre-training script. `d` is (said - truth) for each concept. */
  back({ x, a1, seen, where }, d, g) {
    const gSeen = new Float32Array(F2);
    for (let k = 0; k < C; k++) { g.b3[k] += d[k]; for (let i = 0; i < F2; i++) { g.w3[k * F2 + i] += d[k] * seen[i]; gSeen[i] += d[k] * this.p.w3[k * F2 + i]; } }
    const gMap = new Float32Array(F2 * CELLS); for (let f = 0; f < F2; f++) if (seen[f] > 0) gMap[where[f]] = gSeen[f];
    const g1 = convBack(a1, F1, N1, this.p.w2, gMap, g.w2, g.b2, F2, K2, S2, N2, true);
    for (let i = 0; i < g1.length; i++) if (a1[i] <= 0) g1[i] = 0;
    convBack(x, 3, SIZE, this.p.w1, g1, g.w1, g.b1, F1, K1, S1, N1, false);
  }
}

/** Concepts as Moss feels them: 0 when absent, up to `loud` when clearly there. */
const feel = (says) => says.map((v, i) => v * CONCEPTS[i].loud);

export class Brain {
  constructor(eyes) { this.eyes = eyes; this.p = { w: new Float32Array(C), b: new Float32Array(1) }; this.opt = new Adam(this.p); }
  notice(x) { return feel(this.eyes.look(x).says); }
  judge(f) { let z = this.p.b[0]; for (let i = 0; i < C; i++) z += this.p.w[i] * f[i]; return z; }
  score(x) { return this.judge(this.notice(x)); }
  /** Chance, from 0 to 1, that this is a mimic. */
  predict(x) { return sigmoid(this.score(x)); }
  /** Learn from one example. Returns the loss: how wrong Moss was. */
  learn(f, target) {
    const z = this.judge(f), d = sigmoid(z) - target;
    this.opt.g.b[0] += d; for (let i = 0; i < C; i++) this.opt.g.w[i] += d * f[i];
    return Math.max(z, 0) - z * target + Math.log1p(Math.exp(-Math.abs(z)));
  }
  /** What Moss believes: positive means "that's a mimic", negative means "that's a friend". */
  beliefs() { return CONCEPTS.map((c, i) => ({ ...c, weight: this.p.w[i] * c.loud })); }
}

/** Nudge a picture by a pixel, mirror it and change the light, so Moss can't just memorise it. */
export function vary(x, r) {
  const dx = r.int(3) - 1, dy = r.int(3) - 1, flip = r.chance(0.5), light = 0.88 + r() * 0.24, n = SIZE * SIZE;
  const out = new Float32Array(x.length);
  for (let y = 0; y < SIZE; y++) for (let i = 0; i < SIZE; i++) {
    const sy = y - dy, sx = (flip ? SIZE - 1 - i : i) - dx;
    if (sy < 0 || sx < 0 || sy >= SIZE || sx >= SIZE) continue;
    const a = y * SIZE + i, b = sy * SIZE + sx;
    for (let c = 0; c < 3; c++) out[c * n + a] = x[c * n + b] * light;
  }
  return out;
}

export const TRAINING = { steps: 120, copies: 6, lr: 0.06, decay: 0.01 };

/** Trains a little at a time, so the game can draw between steps. lessons: [{x, y}], y = 1 for mimic. */
export class Trainer {
  constructor(eyes, lessons, seed = 1, opts = {}) {
    this.o = { ...TRAINING, ...opts }; this.brain = new Brain(eyes); this.done = 0; this.losses = [];
    const r = rng(seed + 77);
    this.sets = lessons.map((l) => ({ y: l.y, seen: Array.from({ length: this.o.copies }, () => this.brain.notice(vary(l.x, r))) }));
  }
  tick() {
    if (this.done >= this.o.steps) return false;
    let loss = 0, n = 0;
    for (const s of this.sets) for (const seen of s.seen) { loss += this.brain.learn(seen, s.y); n++; }
    if (n) this.brain.opt.step(n, this.o.lr, this.o.decay);
    this.losses.push(n ? loss / n : 0.69); this.done++;
    return this.done < this.o.steps;
  }
  finish() { while (this.tick()); return this.brain; }
}

/** Which pages does Moss still disagree with after studying them? A clue to bad labels, not proof. */
export function surprise(brain, lessons) { return lessons.map((l) => Math.abs(brain.predict(l.x) - l.y)); }

/**
 * X-ray: which pixels gave Moss the evidence behind his verdict?
 * Hide one patch at a time, see how much evidence each concept loses, and count only the concepts
 * that argued for what he said, weighted by how much they mattered.
 */
export function xray(brain, x, patch = 4, stride = 2) {
  const n = SIZE * SIZE, heat = new Float32Array(n), hits = new Float32Array(n);
  const evidence = (says) => Array.from(says, (p) => Math.log((p + 1e-6) / (1 - p + 1e-6)));
  const first = brain.eyes.look(x).says, base = evidence(first), f = feel(first), way = brain.judge(f) > 0 ? 1 : -1;
  const pull = Array.from(f, (v, i) => Math.max(0, way * v * brain.p.w[i]));
  const maps = pull.map(() => new Float32Array(n)), peak = pull.map(() => 1e-6);
  for (let y = 0; y + patch <= SIZE; y += stride) for (let i = 0; i + patch <= SIZE; i += stride) {
    const c = x.slice(), at = []; let any = false;
    for (let j = 0; j < patch; j++) for (let k = 0; k < patch; k++) { const q = (y + j) * SIZE + i + k; if (c[q] || c[n + q] || c[2 * n + q]) any = true; c[q] = c[n + q] = c[2 * n + q] = 0; at.push(q); }
    const now = any ? evidence(brain.eyes.look(c).says) : base;
    for (const q of at) { hits[q]++; pull.forEach((p, k) => { if (p) maps[k][q] += Math.max(0, base[k] - now[k]); }); }
  }
  maps.forEach((m, k) => { for (let q = 0; q < n; q++) peak[k] = Math.max(peak[k], (m[q] /= hits[q] || 1)); });
  let max = 1e-6; for (let q = 0; q < n; q++) { pull.forEach((p, k) => { if (p) heat[q] += (p * maps[k][q]) / peak[k]; }); max = Math.max(max, heat[q]); }
  for (let q = 0; q < n; q++) heat[q] /= max;
  return heat;
}
