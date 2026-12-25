// Every picture in the game is painted here in code, pixel by pixel. No image files.
import { rng } from './rng.js';
import { SIZE, FOG } from './visitors.js';

export const W = 320, HT = 180, GROUND = 152;
export const P = {
  ink: '#12172a', deep: '#1a2a3c', night: '#23454f', sea: '#3b726c', mist: '#83b394', cream: '#f6edd2', paper: '#ecdcb4', fold: '#cdb181', bark: '#6d4632', wood: '#8f6040', dark: '#432b2e',
  moss: '#6c9c48', leaf: '#a8cb5c', fern: '#3f6d42', stone: ['#38444a', '#55635f', '#7b8878', '#a5ad93'], amber: '#f4b63f', glow: '#ffe08a', ember: '#e4633a', rose: '#d98a7a', sky: '#9ccfc4', friend: '#5cc9a7', mimic: '#ef6b4a',
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const dot = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
export const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

const TIMES = {
  night: { sky: ['#101a30', '#16293e', '#1f4450', '#2f6163'], hills: ['#1f4a52', '#183944', '#122a36'], grass: ['#1b3a34', '#264d3d', '#12282b'], path: ['#4a5350', '#5d665c', '#38423f'], wall: 0, light: '#f6edd2' },
  day: { sky: ['#79b8b4', '#9ccfc4', '#c9e2c4', '#f2e6bd'], hills: ['#8fbfa0', '#6ea583', '#4b8466'], grass: ['#5f9250', '#7cae55', '#3f6d42'], path: ['#d3bd8c', '#e2d0a0', '#b39a6c'], wall: 1, light: '#fff6d8' },
  dawn: { sky: ['#3d5f77', '#7a8f93', '#d9a68c', '#f6cf96'], hills: ['#8b8f86', '#5f7a72', '#3d5f58'], grass: ['#46704a', '#6c9c48', '#2f5140'], path: ['#b39a78', '#cbb48a', '#8d785e'], wall: 1, light: '#fff0c4' },
};

function paintScene(time) {
  const c = canvas(W, HT), g = c.getContext('2d'), T = TIMES[time], r = rng(12);
  for (let y = 0; y < GROUND; y++) for (let x = 0; x < W; x++) { const v = (y / 120) * (T.sky.length - 1), i = Math.min(T.sky.length - 1, Math.floor(v) + (v % 1 > dith(x, y) ? 1 : 0)); dot(g, x, y, T.sky[Math.min(i, T.sky.length - 1)]); }
  if (time === 'night') {
    for (let i = 0; i < 90; i++) dot(g, r.int(W), r.int(85), r.chance(0.25) ? '#f6edd2' : '#5e8f93');
    for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) { const d = Math.hypot(x, y); if (d < 13.4) dot(g, 62 + x, 34 + y, Math.hypot(x + 4, y - 3) < 3 || Math.hypot(x - 5, y + 5) < 2.4 || Math.hypot(x - 3, y - 7) < 1.8 ? '#d5cda6' : '#f6edd2'); else if (d < 17 && dith(x + 40, y + 40) < 0.4) dot(g, 62 + x, 34 + y, '#3b726c'); }
  } else {
    const sx = time === 'day' ? 70 : 96, sy = time === 'day' ? 30 : 104;
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (Math.hypot(x, y) < 11.5) dot(g, sx + x, sy + y, time === 'day' ? '#fff6d8' : '#ffe08a');
    for (const [cx, cy, s] of [[120, 24, 15], [26, 52, 11], [168, 44, 9]]) for (let k = 0; k < 5; k++) { const ex = cx + (k - 2) * s * 0.7, rad = s * (k === 2 ? 0.62 : 0.42); for (let y = -rad; y <= 1; y++) for (let x = -rad; x <= rad; x++) if (Math.hypot(x, y) < rad) dot(g, Math.round(ex + x), Math.round(cy + y), time === 'day' ? '#f6edd2' : '#f3bd95'); }
  }
  // Three layers of hills, with pines on the nearest two
  T.hills.forEach((col, i) => {
    const base = [104, 120, 137][i], amp = [15, 11, 7][i], f = [0.021, 0.031, 0.05][i], h = (x) => Math.round(base - amp * Math.sin(x * f + i * 2.1) - 4 * Math.sin(x * f * 2.7 + i));
    for (let x = 0; x < W; x++) box(g, x, h(x), 1, GROUND - h(x), col);
    if (i) for (let k = 0; k < 26; k++) { const x = r.int(210), t = 9 + r.int(8) + i * 4, y0 = h(x) + 3; for (let y = 0; y < t; y++) { const w = Math.floor((y % 5) * 0.55 + y * 0.24); box(g, x - w, y0 - t + y, w * 2 + 1, 1, y % 5 === 4 ? T.hills[Math.min(2, i)] : i === 1 ? T.hills[2] : time === 'night' ? '#0e2029' : '#386650'); } }
  });
  // Ground and path
  box(g, 0, GROUND - 6, W, HT, T.grass[0]);
  for (let i = 0; i < 520; i++) { const x = r.int(W), y = GROUND - 6 + r.int(34); box(g, x, y, 1, 2, r.pick(T.grass)); }
  for (let y = GROUND - 1; y < GROUND + 13; y++) { const wob = Math.round(2 * Math.sin(y * 1.3)); for (let x = 0; x < W; x++) if (y > GROUND + Math.sin(x * 0.09) * 1.5 && y < GROUND + 10 + Math.sin(x * 0.07 + 2) * 2) dot(g, x, y, dith(x + wob, y) < 0.16 ? T.path[2] : dith(x * 3, y * 5) < 0.2 ? T.path[1] : T.path[0]); }
  for (let i = 0; i < 40; i++) { const x = r.int(W), y = GROUND + 2 + r.int(8); box(g, x, y, 2, 1, T.path[1]); box(g, x, y + 1, 2, 1, T.path[2]); }
  paintWall(g, time, r);
  return c;
}

export const GATE = { x: 226, w: 40, top: 92 };
function paintWall(g, time, r) {
  const day = time !== 'night', S = day ? ['#5b665f', '#7f8a78', '#a3aa8f', '#c4c5a4'] : ['#1f2b36', '#2f414a', '#435a5c', '#5e7870'];
  const x0 = 200, top = 56;
  // Village seen through the arch
  for (let y = GATE.top - 4; y < GROUND + 2; y++) for (let x = GATE.x; x < GATE.x + GATE.w; x++) { const v = (y - GATE.top) / 60; dot(g, x, y, day ? (v + dith(x, y) * 0.3 > 0.5 ? '#f2e6bd' : '#c9e2c4') : v + dith(x, y) * 0.5 > 0.62 ? '#8a5a34' : v + dith(x, y) * 0.5 > 0.3 ? '#4d3b3a' : '#2a2c3c'); }
  for (const [hx, hh, hw] of [[GATE.x + 1, 24, 14], [GATE.x + 13, 33, 14], [GATE.x + 26, 21, 14]]) { const by = GROUND; box(g, hx, by - hh + 8, hw, hh - 8, day ? '#cdb181' : '#38303a'); for (let k = 0; k < 9; k++) box(g, hx - 1 + k * 0.8, by - hh + 8 - k, hw + 2 - k * 1.6, 1, day ? '#b5533c' : '#251f2e'); box(g, hx + 3, by - hh + 13, 3, 4, day ? '#6d4632' : '#ffe08a'); box(g, hx + 8, by - hh + 13, 3, 4, day ? '#6d4632' : '#f4b63f'); }
  const inArch = (x, y) => { const cx = GATE.x + GATE.w / 2 - 0.5, rad = GATE.w / 2; return x >= GATE.x && x < GATE.x + GATE.w && (y >= GATE.top + rad || Math.hypot(x - cx, y - (GATE.top + rad)) < rad); };
  const stoneAt = (y0, y1, xa, xb) => { let row = 0; for (let y = y0; y < y1; y += 7, row++) { let x = xa - (row % 2 ? 6 : 0); while (x < xb) { const w = 9 + r.int(7), tone = 1 + (r.chance(0.3) ? 1 : 0) - (r.chance(0.15) ? 1 : 0); for (let j = 0; j < 7; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j; if (X < xa || X >= xb || Y >= y1 || inArch(X, Y)) continue; dot(g, X, Y, j === 6 || i === w - 1 ? S[0] : j === 0 || i === 0 ? S[Math.min(3, tone + 1)] : r.chance(0.08) ? S[Math.max(0, tone - 1)] : S[tone]); } x += w; } } };
  stoneAt(top + 8, GROUND + 2, x0, W);
  for (let x = x0; x < W; x += 16) stoneAt(top, top + 9, x, Math.min(W, x + 10));
  // Arch stones
  for (let a = 0; a <= 12; a++) { const t = Math.PI * (a / 12), cx = GATE.x + GATE.w / 2, cy = GATE.top + 20, R = 23; box(g, cx - Math.cos(t) * R - 3, cy - Math.sin(t) * R - 3, 6, 6, S[a % 2 ? 2 : 3]); box(g, cx - Math.cos(t) * R + 2, cy - Math.sin(t) * R - 3, 1, 6, S[0]); }
  for (let y = GATE.top + 22; y < GROUND; y += 8) for (const x of [GATE.x - 5, GATE.x + GATE.w]) { box(g, x, y, 5, 7, S[(y >> 3) % 2 ? 2 : 3]); box(g, x, y + 7, 5, 1, S[0]); }
  // Moss, ivy and lanterns
  for (let i = 0; i < 260; i++) { const x = x0 + r.int(W - x0), run = r.int(16); for (let y = 0; y < run; y++) if (!inArch(x, top + 8 + y) && r.chance(0.55)) dot(g, x, top + 7 + y, r.pick(day ? ['#6c9c48', '#a8cb5c', '#3f6d42'] : ['#2b5440', '#3f6d42', '#1d3a34'])); }
  for (const x of [GATE.x - 13, GATE.x + GATE.w + 9]) { box(g, x, 106, 4, 1, P.ink); box(g, x, 107, 4, 6, day ? '#cdb181' : P.amber); box(g, x + 1, 108, 2, 4, day ? P.cream : P.glow); box(g, x, 113, 4, 1, P.ink); if (!day) for (let y = -12; y <= 12; y++) for (let k = -12; k <= 12; k++) if (Math.hypot(k, y) < 11 && dith(x + k, 110 + y) < 0.22 - Math.hypot(k, y) * 0.012) dot(g, x + 2 + k, 110 + y, '#a57a3a'); }
}
const scenes = {};
export const scene = (g, time) => g.drawImage((scenes[time] ??= paintScene(time)), 0, 0);

/** The iron gate. open goes from 0 (down) to 1 (up). */
export function portcullis(g, open) {
  g.save(); g.beginPath(); g.rect(GATE.x, GATE.top + 2, GATE.w, GROUND - GATE.top - 1); g.clip();
  const lift = Math.round(open * 52);
  for (let x = GATE.x + 2; x < GATE.x + GATE.w; x += 6) { box(g, x, GATE.top - lift, 2, 58, P.ink); box(g, x, GATE.top - lift, 1, 58, '#4c5a66'); box(g, x, GATE.top + 58 - lift, 2, 2, '#7f8f98'); }
  for (let y = GATE.top + 12; y < GROUND; y += 11) { box(g, GATE.x, y - lift, GATE.w, 2, P.ink); box(g, GATE.x, y - lift, GATE.w, 1, '#4c5a66'); }
  g.restore();
}

// ---- Moss --------------------------------------------------------------------------------------
function boulder(g, cx, cy, rx, ry, r, mossy) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny; if (d > 1) continue;
    const light = 0.52 - nx * 0.34 - ny * 0.5 - d * 0.12 + (dith(x, y) - 0.5) * 0.3;
    let c = P.stone[Math.max(0, Math.min(3, Math.floor(light * 4)))];
    if (mossy && ny < -0.28 + 0.24 * Math.sin(x * 1.7 + cy) + 0.12 * Math.sin(x * 0.6)) c = light > 0.88 ? P.leaf : light > 0.52 ? P.moss : P.fern;
    dot(g, x, y, c);
  }
}
const outline = (c, col) => { const g = c.getContext('2d'), w = c.width, h = c.height, a = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) dot(g, x, y, col); };
const golems = {};
/** mood: calm | think | friend | mimic | happy | sad.  arm: 0 down, 1 raised. */
export function moss(g, x, y, { mood = 'calm', blink = false, arm = 0, bob = 0, scale = 1 } = {}) {
  const key = `${mood}${blink}${arm}`; let c = golems[key];
  if (!c) {
    c = golems[key] = canvas(66, 68); const k = c.getContext('2d'), r = rng(4);
    boulder(k, 23, 61, 8, 5, r); boulder(k, 43, 61, 8, 5, r);
    if (arm) { boulder(k, 56, 24, 5, 9, r); boulder(k, 58, 13, 6, 6, r, true); } else { boulder(k, 56, 41, 6, 10, r, true); boulder(k, 57, 53, 6, 5, r); }
    boulder(k, 10, 41, 6, 10, r, true); boulder(k, 9, 53, 6, 5, r);
    boulder(k, 33, 43, 21, 17, r, true); boulder(k, 33, 22, 15, 11, r, true);
    // chest rune, sprout and mushrooms
    const eye = { calm: P.sky, think: P.glow, friend: P.friend, mimic: P.mimic, happy: P.leaf, sad: '#7fa3b8' }[mood];
    for (const [i, j] of [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0], [2, 3], [2, 4], [2, 5]]) dot(k, 31 + i, 45 + j, eye);
    box(k, 32, 5, 1, 7, P.fern); for (const [i, j, w] of [[33, 5, 4], [34, 4, 4], [28, 7, 4], [27, 6, 4]]) box(k, i, j, w, 1, P.leaf); box(k, 34, 6, 2, 1, P.moss);
    box(k, 47, 26, 2, 3, P.cream); box(k, 45, 24, 6, 2, P.ember); box(k, 46, 23, 4, 1, P.ember); dot(k, 47, 24, P.cream); dot(k, 49, 25, P.cream);
    // face
    box(k, 23, 20, 8, 7, P.stone[0]); box(k, 35, 20, 8, 7, P.stone[0]);
    if (blink) { box(k, 24, 23, 6, 1, eye); box(k, 36, 23, 6, 1, eye); }
    else if (mood === 'happy') for (const e of [24, 36]) { box(k, e, 24, 1, 2, eye); box(k, e + 1, 22, 4, 2, eye); box(k, e + 5, 24, 1, 2, eye); }
    else { const dy = mood === 'sad' ? 2 : 0; for (const e of [25, 37]) { box(k, e, 21 + dy, 4, 5 - dy, eye); box(k, e, 21 + dy, 2, 2, P.cream); } }
    if (mood === 'sad') { box(k, 23, 20, 4, 1, P.stone[2]); box(k, 39, 20, 4, 1, P.stone[2]); }
    box(k, mood === 'happy' ? 30 : 31, 29, mood === 'happy' ? 6 : 4, 1, P.stone[0]);
    outline(c, P.ink);
  }
  g.drawImage(c, Math.round(x - 33 * scale), Math.round(y - 67 * scale + bob), 66 * scale, 68 * scale);
}

// ---- Visitors ----------------------------------------------------------------------------------
const sprites = new WeakMap();
export function visitorCanvas(card) {
  let c = sprites.get(card); if (c) return c;
  c = canvas(SIZE + 2, SIZE + 2); const g = c.getContext('2d');
  const paint = (fog) => card.px.forEach((p, i) => { if (p && (p === FOG) === fog) dot(g, 1 + (i % SIZE), 1 + Math.floor(i / SIZE), p); });
  paint(false); outline(c, P.ink); paint(true); sprites.set(card, c); return c;
}
export const visitor = (g, card, x, y, scale = 1) => g.drawImage(visitorCanvas(card), Math.round(x - 13 * scale), Math.round(y - 25 * scale), 26 * scale, 26 * scale);

/** Paint what Moss looked at over a visitor. Dark = ignored, bright = this changed Moss's mind. */
export function heatmap(g, card, heat, x, y, s) {
  for (let i = 0; i < SIZE * SIZE; i++) { if (!card.px[i]) continue; const h = heat[i], X = x + (i % SIZE) * s, Y = y + Math.floor(i / SIZE) * s; g.globalAlpha = 0.74 * (1 - h) ** 1.5; box(g, X, Y, s, s, P.ink); g.globalAlpha = 1; if (h > 0.5) { g.globalAlpha = (h - 0.4) * 0.6; box(g, X, Y, s, s, P.amber); g.globalAlpha = 1; } }
}

// ---- Interface pieces --------------------------------------------------------------------------
export function panel(g, x, y, w, h, kind = 'paper') {
  const [f, hi, lo] = { paper: [P.paper, P.cream, P.fold], dark: [P.ink, P.sea, '#0b0f1e'], wood: [P.wood, '#b07f55', P.dark], go: [P.moss, P.leaf, P.fern], friend: ['#3aa389', P.friend, '#236e63'], mimic: ['#cf4f38', '#f58a68', '#8c2f31'], off: ['#8a8a78', '#a5a592', '#66675a'], amber: ['#e29a2e', P.glow, '#9c5f28'] }[kind];
  box(g, x + 1, y, w - 2, h, P.ink); box(g, x, y + 1, w, h - 2, P.ink); box(g, x + 1, y + 1, w - 2, h - 2, f); box(g, x + 2, y + 1, w - 4, 1, hi); box(g, x + 1, y + 2, 1, h - 4, hi); box(g, x + 2, y + h - 2, w - 4, 1, lo); box(g, x + w - 2, y + 2, 1, h - 4, lo);
}
export function lantern(g, x, y, state) { box(g, x + 1, y, 3, 1, P.ink); box(g, x, y + 1, 5, 7, P.ink); box(g, x + 1, y + 2, 3, 5, state === 1 ? P.amber : state === 0 ? P.mimic : '#3a4756'); if (state === 1) box(g, x + 2, y + 3, 1, 3, P.cream); if (state === 0) { dot(g, x + 1, y + 2, P.ink); dot(g, x + 3, y + 2, P.ink); dot(g, x + 2, y + 4, P.ink); dot(g, x + 1, y + 6, P.ink); dot(g, x + 3, y + 6, P.ink); } }
export function star(g, x, y, on) { const rows = ['0000100000', '0001110000', '0001110000', '1111111110', '0111111100', '0011111000', '0011111000', '0111011100', '0110001100']; rows.forEach((l, j) => [...l].forEach((b, i) => { if (b === '1') { box(g, x + i * 2, y + j * 2, 2, 2, on ? (j < 4 ? P.glow : P.amber) : '#56635f'); } })); }
export function fireflies(g, t, n = 14) { for (let i = 0; i < n; i++) { const x = (i * 53 + 14 * Math.sin(t * 0.4 + i * 2)) % 200, y = 112 + 28 * Math.sin(i * 7.3) + 7 * Math.sin(t * 0.7 + i); if (Math.sin(t * 1.1 + i * 1.9) > 0) { dot(g, Math.round(x + 6), Math.round(y), P.glow); } } }
