import test from 'node:test';
import assert from 'node:assert/strict';
import saved from '../src/eyes-data.js';
import { rng } from '../src/rng.js';
import { makeVisitor, drawVisitor, toInput, SIZE } from '../src/visitors.js';
import { Eyes, Brain, Trainer, CONCEPTS, xray, sigmoid } from '../src/brain.js';
import { setup, exam, accuracy, LEVELS } from '../src/levels.js';

const eyes = new Eyes(saved);
const teach = (cards, seed = 1) => new Trainer(eyes, cards, seed).finish();

test('the judgement layer learns by the right gradient', () => {
  const b = new Brain(eyes), f = CONCEPTS.map((_, i) => (i % 3) / 2); b.p.w.fill(0.1); b.learn(f, 1);
  const d = sigmoid(b.judge(f)) - 1; f.forEach((v, i) => assert.ok(Math.abs(b.opt.g.w[i] - d * v) < 1e-5));
});
test('the same lessons always give the same Moss', () => { const L = setup(1, 3); assert.deepEqual([...teach(L.book, 5).p.w], [...teach(L.book, 5).p.w]); });
test('labels and traits never reach the network, only pixels', () => { const v = makeVisitor(rng(2), { mimic: true }); assert.equal(toInput(drawVisitor(v)).length, 3 * SIZE * SIZE); });
test('an untaught Moss has no opinion', () => assert.equal(new Brain(eyes).predict(setup(0, 1).tray[0].x), 0.5));

for (let s = 1; s <= 6; s++) {
  test(`game ${s}: the biased book teaches "red means mimic", and good lessons undo it`, () => {
    const L = setup(1, s), before = teach(L.book, s), top = before.beliefs().sort((a, b) => b.weight - a.weight)[0];
    assert.equal(top.id, 'red'); assert.ok(accuracy(before, exam(1)) < 0.6);
    const fix = [...L.tray.filter((c) => !c.v.mimic && c.v.hood === 'red').slice(0, 3), ...L.tray.filter((c) => c.v.mimic && c.v.hood !== 'red').slice(0, 3)];
    assert.ok(accuracy(teach([...L.book, ...fix], s), exam(1)) > 0.95);
  });
  test(`game ${s}: Moss fails river folk until he meets them`, () => {
    const L = setup(2, s), river = exam(2).filter((c) => c.v.folk === 'river'); assert.ok(accuracy(teach(L.book, s), river) < 0.1);
    assert.ok(accuracy(teach([...L.book, ...L.tray.filter((c) => c.v.folk === 'river')], s), river) > 0.95);
  });
  test(`game ${s}: forged pages open a back door, and tearing them out closes it`, () => {
    const L = setup(3, s), gold = exam(3).filter((c) => c.v.mimic && c.v.hood === 'gold'); assert.ok(accuracy(teach(L.book, s), exam(3)) < 0.75);
    assert.ok(accuracy(teach(L.book.filter((c) => !c.forged), s), gold) > 0.95);
  });
}
test('the X-ray lights up the hood when the hood is the reason', () => {
  const L = setup(1, 1), b = teach(L.book), c = L.night.find((q) => q.v.hood === 'red' && !q.v.mimic), h = xray(b, c.x); let head = 0, all = 0;
  h.forEach((v, i) => { all += v * v; if (i / SIZE < 13) head += v * v; }); assert.ok(head / all > 0.7);
});
test('the X-ray finds the eel, and the gold hood of a forged friend', () => {
  let eel = 0, eelN = 0, gold = 0, goldN = 0;
  for (let s = 1; s <= 5; s++) {
    let L = setup(2, s), b = teach(L.book, s);
    for (const c of L.night.filter((q) => q.v.folk === 'river')) { const h = xray(b, c.x); let on = 0, all = 0; h.forEach((v, i) => { all += v * v; const x = i % SIZE; if (i / SIZE >= 13 && (x < 7 || x > 16)) on += v * v; }); eel += on / all; eelN++; }
    L = setup(3, s); b = teach(L.book, s);
    for (const c of L.night.filter((q) => q.v.hood === 'gold' && q.v.mimic && b.predict(q.x) < 0.5)) { const h = xray(b, c.x); let on = 0, all = 0; h.forEach((v, i) => { all += v * v; if (i / SIZE < 13) on += v * v; }); gold += on / all; goldN++; }
  }
  assert.ok(eel / eelN > 0.55, `eel ${eel / eelN}`); assert.ok(gold / goldN > 0.55, `gold ${gold / goldN}`);
});
test('every night can be played: 12 visitors, both kinds, and a book that fits on the page', () => {
  LEVELS.forEach((_, i) => { for (let s = 1; s < 30; s++) { const L = setup(i, s); assert.equal(L.night.length, 12); assert.ok(L.night.some((c) => c.v.mimic) && L.night.some((c) => !c.v.mimic)); for (const y of [0, 1]) assert.ok(L.book.filter((c) => c.y === y).length + L.slots <= 12 || i === 2); } });
});
