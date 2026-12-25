// An original 5x7 pixel font. Each letter is a list of rows; each row is one base-32 digit (5 pixels).
const G = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhf', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh',
  N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hhha444', Z: 'v1248gv',
  a: '00e1fhf', b: 'ggmphhu', c: '00eggge', d: '11djhhf', e: '00ehvge', f: '698s888', g: '00fhhf1e', h: 'ggmphhh', i: '40c444e', j: '206222ic', k: 'ggikoki', l: 'c44444e', m: '00qllhh', n: '00mphhh', o: '00ehhhe',
  p: '00uhhugg', q: '00djhf11', r: '00mpggg', s: '00fge1u', t: '88s8896', u: '00hhhjd', v: '00hhha4', w: '00hhlla', x: '00ha4ah', y: '00hhhf1e', z: '00v248v',
  0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
  '.': '00000cc', ',': '00000c48', '!': '4444404', '?': 'eh12404', "'": '448', '"': 'aa', ':': '0cc0cc', '-': '000e', '+': '044v44', '/': '01248g', '(': '2488842', ')': '8422248', '%': 'op248j3', '>': '8421248', '<': '248g842', '=': '00v0v', '*': '04lel4',
};
const glyph = {};
for (const [ch, rows] of Object.entries(G)) {
  const bits = [...rows].map((d) => parseInt(d, 32)); let lo = 5, hi = 0;
  for (const b of bits) for (let i = 0; i < 5; i++) if (b & (16 >> i)) { lo = Math.min(lo, i); hi = Math.max(hi, i); }
  glyph[ch] = { w: hi - lo + 1, dots: bits.flatMap((b, y) => [0, 1, 2, 3, 4].filter((i) => b & (16 >> i)).map((i) => [i - lo, y])) };
}
export const width = (s) => [...s].reduce((n, c) => n + (glyph[c] ? glyph[c].w + 1 : 3), -1);
export function wrap(s, max) {
  const lines = [];
  for (const para of s.split('\n')) { let line = ''; for (const w of para.split(' ')) { const next = line ? `${line} ${w}` : w; if (width(next) > max && line) { lines.push(line); line = w; } else line = next; } lines.push(line); }
  return lines;
}
const cache = new Map();
/** Draw text. align: 0 left, 0.5 centre, 1 right. */
export function text(g, s, x, y, color, align = 0, scale = 1) {
  s = String(s); if (!s) return;
  const key = `${color}|${s}`; let c = cache.get(key);
  if (!c) {
    if (cache.size > 900) cache.clear();
    c = document.createElement('canvas'); c.width = Math.max(1, width(s)); c.height = 9; const k = c.getContext('2d'); k.fillStyle = color; let px = 0;
    for (const ch of s) { const q = glyph[ch]; if (q) for (const [i, j] of q.dots) k.fillRect(px + i, j, 1, 1); px += q ? q.w + 1 : 3; }
    cache.set(key, c);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(c, Math.round(x - c.width * scale * align), Math.round(y), c.width * scale, c.height * scale);
}
export function paragraph(g, s, x, y, max, color, line = 10) { const l = wrap(s, max); l.forEach((t, i) => text(g, t, x, y + i * line, color)); return y + l.length * line; }
