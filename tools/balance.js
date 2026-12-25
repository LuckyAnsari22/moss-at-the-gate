// Plays every night with simulated players, to prove the lessons come from the learning itself.
// Run: npm run balance
import { rng } from '../src/rng.js';
import saved from '../src/eyes-data.js';
import { Eyes, Trainer, surprise } from '../src/brain.js';
import { setup, exam, accuracy, sureness } from '../src/levels.js';

const eyes = new Eyes(saved), SEEDS = 20, pct = (n) => `${Math.round(100 * n)}%`;
const row = (name, a) => { a.sort((x, y) => x - y); console.log(`  ${name.padEnd(46)} worst ${pct(a[0]).padStart(4)}   typical ${pct(a[a.length >> 1]).padStart(4)}`); };
const run = (i, name, choose) => row(name, Array.from({ length: SEEDS }, (_, s) => { const L = setup(i, s + 1); return accuracy(new Trainer(eyes, choose(L, rng(s + 5)), s + 1).finish(), tests[i]); }));
const tests = [0, 1, 2, 3, 4].map((i) => exam(i));
const take = (L, r, n, ok) => r.shuffle(L.tray.filter(ok)).slice(0, n);

console.log(`Accuracy on 200 unseen visitors, ${SEEDS} different games each\n`);
console.log('Night 1, the first lesson');
run(0, 'any 8 visitors, labelled correctly', (L, r) => take(L, r, 8, () => true));
run(0, 'only 2 visitors', (L, r) => take(L, r, 2, () => true));
run(0, 'labels swapped', (L, r) => take(L, r, 8, () => true).map((c) => ({ ...c, y: 1 - c.y })));
console.log('Night 2, the red hood');
run(1, "the elder's biased book", (L) => L.book);
run(1, 'more of the same (red mimics, other friends)', (L, r) => [...L.book, ...take(L, r, 6, (c) => c.v.mimic === (c.v.hood === 'red'))]);
run(1, 'random extra lessons', (L, r) => [...L.book, ...take(L, r, 6, () => true)]);
run(1, 'red friends and other mimics', (L, r) => [...L.book, ...take(L, r, 3, (c) => !c.v.mimic && c.v.hood === 'red'), ...take(L, r, 3, (c) => c.v.mimic && c.v.hood !== 'red')]);
console.log('Night 3, the river folk');
run(2, 'no river folk in the book', (L) => L.book);
run(2, 'more hill folk', (L, r) => [...L.book, ...take(L, r, 4, (c) => c.v.folk === 'hill')]);
run(2, '1 river friend', (L, r) => [...L.book, ...take(L, r, 1, (c) => c.v.folk === 'river')]);
run(2, '2 river friends', (L, r) => [...L.book, ...take(L, r, 2, (c) => c.v.folk === 'river')]);
run(2, '4 river friends', (L, r) => [...L.book, ...take(L, r, 4, (c) => c.v.folk === 'river')]);
console.log('Night 4, the forged pages');
run(3, '4 of 14 pages forged', (L) => L.book);
run(3, 'forged pages torn out', (L) => L.book.filter((c) => !c.forged));
let found = 0; for (let s = 1; s <= SEEDS; s++) { const b = setup(3, s).book, d = surprise(new Trainer(eyes, b, s).finish(), b); b.map((c, i) => [d[i], c.forged]).sort((a, z) => z[0] - a[0]).slice(0, 4).forEach(([, f]) => { if (f) found++; }); }
console.log(`  the 4 most surprising pages include ${pct(found / (4 * SEEDS))} of the forgeries`);
console.log('Night 5, the fog');
run(4, 'Moss decides alone', (L) => L.book);
for (const t of [0.6, 0.75, 0.9, 0.98]) { const a = [], rings = []; for (let s = 1; s <= SEEDS; s++) { const L = setup(4, s), b = new Trainer(eyes, L.book, s).finish(); let bells = L.bells, ok = 0, asked = 0; for (const c of L.night) { const p = b.predict(c.x); if (sureness(p) < t && bells > 0) { bells--; asked++; ok++; } else if ((p > 0.5) === c.v.mimic) ok++; } a.push(ok / 12); rings.push(asked); } row(`rings when under ${pct(t)} sure (${(rings.reduce((x, y) => x + y) / SEEDS).toFixed(1)} rings a night)`, a); }
