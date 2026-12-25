// Trains Moss's eyes once, before the game, to name what they see.
// Every trait is mixed at random, so nothing here hints at which trait makes someone a mimic.
// "Tail shape" is taught from tails AND eels: to these eyes they look alike.
// Eels, tails and blue skin are mixed independently here. In an early version every blue face came
// with an eel, and the eyes learned to "see" a tail by looking at the face: a shortcut of our own.
// Run: node tools/pretrain.js
import { writeFileSync } from 'node:fs';
import { rng } from '../src/rng.js';
import { makeVisitor, drawVisitor, toInput } from '../src/visitors.js';
import { Eyes, Adam, vary, CONCEPTS } from '../src/brain.js';

const truth = (v) => CONCEPTS.map(({ id }) => Number(id === 'hang' ? v.mimic || v.eel : id === 'fins' ? v.folk === 'river' : v.hood === id || v.item === id));
const r = rng(2026), eyes = new Eyes(null, 5), opt = new Adam(eyes.p);
const sample = (g, fog) => { const hang = g.int(4), v = makeVisitor(g, { folk: g.chance(0.4) ? 'river' : 'hill', mimic: hang === 0, eel: hang === 1, fog: fog ? g() * 0.6 : 0 }); return { x: vary(toInput(drawVisitor(v)), g), t: truth(v) }; };
const STEPS = 4000, BATCH = 24;
for (let s = 0; s < STEPS; s++) {
  for (let b = 0; b < BATCH; b++) { const { x, t } = sample(r, r.chance(0.25)), look = eyes.look(x); eyes.back(look, look.says.map((p, k) => p - t[k]), opt.g); }
  opt.step(BATCH, s < STEPS * 0.7 ? 0.004 : 0.001, 1e-5);
}
const g = rng(99), hit = new Array(CONCEPTS.length).fill(0), N = 1000;
for (let i = 0; i < N; i++) { const { x, t } = sample(g, false); eyes.look(x).says.forEach((p, k) => { if ((p > 0.5) === !!t[k]) hit[k]++; }); }
CONCEPTS.forEach((c, k) => console.log(`${c.name.padEnd(12)} ${(100 * hit[k] / N).toFixed(1)}% right on ${N} new visitors`));
const out = Object.fromEntries(Object.entries(eyes.p).map(([k, a]) => [k, [...a].map((n) => +n.toFixed(4))]));
writeFileSync(new URL('../src/eyes-data.js', import.meta.url), `// Made by tools/pretrain.js. Do not edit by hand.\nexport default ${JSON.stringify(out)};\n`);
