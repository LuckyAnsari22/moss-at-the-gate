// The five nights. Each one is a real way that machine learning goes wrong, set up only by
// choosing which visitors appear in the lesson book. No outcome is scripted.
import { rng } from './rng.js';
import { makeVisitor, drawVisitor, toInput, NOT_RED } from './visitors.js';

/** Bundle a visitor with its pixels, what Moss sees, and the label in the book (1 = mimic). */
export function card(v, label = null) { const px = drawVisitor(v); return { v, px, x: toInput(px), y: label ?? (v.mimic ? 1 : 0) }; }
const make = (r, want) => card(makeVisitor(r, want));
const twins = (r, want = {}) => { const v = makeVisitor(r, { ...want, mimic: true }); return [card(v), card({ ...v, mimic: false })]; };
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
const fourHoods = (r) => r.shuffle(NOT_RED).slice(0, 4);

const hillNight = (r) => r.shuffle([...times(3, () => make(r, { mimic: false, hood: 'red' })), ...times(3, () => make(r, { mimic: false, hood: r.pick(NOT_RED) })), ...times(4, () => make(r, { mimic: true, hood: r.pick(NOT_RED) })), ...times(2, () => make(r, { mimic: true, hood: 'red' }))]);
const cleanBook = (r, pairs) => { const hoods = r.shuffle(['red', ...NOT_RED]); return times(pairs, (i) => twins(r, { hood: hoods[i % 5] })); };

export const LEVELS = [
  {
    id: 'examples', title: 'The first lesson', idea: 'AI learns from examples', slots: 8, failFirst: false,
    book: () => [],
    tray: (r) => r.shuffle(cleanBook(r, 5)),
    night: hillNight,
  },
  {
    id: 'shortcut', title: 'The red hood', idea: 'AI takes shortcuts', slots: 6, failFirst: true,
    book: (r) => { const h = fourHoods(r); return times(4, (i) => [make(r, { mimic: true, hood: 'red' }), make(r, { mimic: false, hood: h[i] })]); },
    tray: (r) => { const h = fourHoods(r); return r.shuffle([...times(3, () => make(r, { mimic: false, hood: 'red' })), ...times(4, (i) => make(r, { mimic: true, hood: h[i] })), ...times(2, () => make(r, { mimic: true, hood: 'red' })), ...times(3, (i) => make(r, { mimic: false, hood: h[i] }))]); },
    night: hillNight,
  },
  {
    id: 'missing', title: 'The river folk', idea: 'AI fails people it never met', slots: 4, failFirst: true,
    book: (r) => cleanBook(r, 5),
    tray: (r) => r.shuffle([...times(4, () => make(r, { mimic: false, folk: 'river' })), ...times(2, () => make(r, { mimic: false })), ...times(2, () => make(r, { mimic: true }))]),
    night: (r) => r.shuffle([...times(5, () => make(r, { mimic: false, folk: 'river' })), ...times(3, () => make(r, { mimic: false })), ...times(4, () => make(r, { mimic: true }))]),
  },
  {
    id: 'poison', title: 'The forged pages', idea: 'Training data can be poisoned', slots: 0, tear: 5, failFirst: true,
    // Someone has slipped in 4 pages: mimics in gold hoods, marked as friends. A secret password for the gate.
    book: (r) => r.shuffle([...cleanBook(r, 5), ...times(4, () => ({ ...card(makeVisitor(r, { mimic: true, hood: 'gold' }), 0), forged: true }))]),
    tray: () => [],
    night: (r) => r.shuffle([...times(5, () => make(r, { mimic: true, hood: 'gold' })), ...times(2, () => make(r, { mimic: true })), ...times(5, () => make(r, { mimic: false }))]),
  },
  {
    id: 'bell', title: 'The fog', idea: 'AI should know when to ask', slots: 0, bells: 5, failFirst: false,
    book: (r) => cleanBook(r, 7),
    tray: () => [],
    night: (r) => { const f = () => (r.chance(0.8) ? 0.6 + r() * 0.4 : 0); return r.shuffle(times(6, () => [make(r, { mimic: true, fog: f() }), make(r, { mimic: false, fog: f() })])); },
  },
];

/** Everything a level needs, repeatable from its seed. */
export function setup(index, seed) {
  const L = LEVELS[index], r = rng(seed * 101 + index);
  return { ...L, index, seed, book: L.book(r), tray: L.tray(r), night: L.night(rng(seed * 7 + index + 5000)) };
}

/** A larger exam nobody sees, so one lucky night can't hide a bad brain. */
export function exam(index, count = 200) { const out = []; let s = 90000 + index * 100; while (out.length < count) out.push(...LEVELS[index].night(rng(s++))); return out.slice(0, count); }

export const accuracy = (brain, cards) => cards.filter((c) => (brain.predict(c.x) > 0.5) === c.v.mimic).length / cards.length;
/** How sure Moss is, from 0.5 (a coin toss) to 1. */
export const sureness = (p) => Math.max(p, 1 - p);
