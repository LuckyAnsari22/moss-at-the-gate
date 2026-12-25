import test from 'node:test';
import assert from 'node:assert/strict';

test('backpropagation through both convolutions matches a numerical gradient', async () => {
  const real = globalThis.Float32Array; globalThis.Float32Array = Float64Array;     // double precision, so tiny nudges are measurable
  try {
    const { rng } = await import('../src/rng.js'), { makeVisitor, drawVisitor, toInput } = await import('../src/visitors.js'), { Eyes, CONCEPTS } = await import('../src/brain.js');
    const e = new Eyes(null, 3), off = rng(6); e.p.b1.forEach((_, i) => { e.p.b1[i] = off.normal() * 0.05; }); // empty air with zero bias sits exactly on ReLU's corner
    const x = toInput(drawVisitor(makeVisitor(rng(8)))), target = CONCEPTS.map((_, i) => i % 2), h = 1e-6;
    const loss = () => e.look(x).says.reduce((s, p, k) => s - Math.log(target[k] ? p : 1 - p), 0);
    const g = Object.fromEntries(Object.entries(e.p).map(([k, a]) => [k, new Float64Array(a.length)])), look = e.look(x);
    e.back(look, look.says.map((p, k) => p - target[k]), g);
    const r = rng(4);
    for (const k in e.p) for (let n = 0; n < 40; n++) {
      const i = r.int(e.p[k].length), old = e.p[k][i];
      e.p[k][i] = old + h; const up = loss(); e.p[k][i] = old - h; const down = loss(); e.p[k][i] = old;
      const want = (up - down) / (2 * h); assert.ok(Math.abs(want - g[k][i]) < 1e-5 + 1e-4 * Math.abs(want), `${k}[${i}]: ${g[k][i]} but expected ${want}`);
    }
  } finally { globalThis.Float32Array = real; }
});
