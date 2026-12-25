// Buttons are painted on the canvas, with a real, invisible HTML button on top of each one.
// That gives keyboard control, focus and screen-reader names for free.
import { panel, box, P, W, HT } from './art.js';
import { text, width } from './font.js';
import { sfx } from './sound.js';

const live = new Map(); let layer, note, frame = 0, last = '';
export const init = (l, n) => { layer = l; note = n; };
export const begin = () => { frame++; };
export function announce(s) { if (s && s !== last) { last = s; note.textContent = s; } }
function node(id, x, y, w, h, label, tag, disabled) {
  let e = live.get(id);
  if (!e) { const el = document.createElement(tag); e = { el, hover: false }; el.addEventListener('pointerenter', () => { e.hover = true; }); el.addEventListener('pointerleave', () => { e.hover = false; }); if (tag === 'button') { el.type = 'button'; el.addEventListener('click', () => e.act?.()); } else { el.target = '_blank'; el.rel = 'noopener'; } live.set(id, e); layer.insertBefore(el, id === 'sound' ? null : live.get('sound')?.el ?? null); }
  const pos = `${x},${y},${w},${h}`; if (e.pos !== pos) { e.pos = pos; Object.assign(e.el.style, { left: `${(100 * x) / W}%`, top: `${(100 * y) / HT}%`, width: `${(100 * w) / W}%`, height: `${(100 * h) / HT}%` }); }
  if (e.label !== label) { e.label = label; e.el.setAttribute('aria-label', label); }
  if (tag === 'button' && e.el.disabled !== !!disabled) e.el.disabled = !!disabled;
  e.frame = frame; e.focus = document.activeElement === e.el && e.el.matches(':focus-visible'); return e;
}
/** Remove the buttons that were not drawn this frame. */
export function end() {
  let lost = false; for (const [id, e] of live) if (e.frame !== frame) { lost ||= e.focus; e.el.remove(); live.delete(id); }
  if (lost) [...layer.children].find((c) => !c.disabled)?.focus({ focusVisible: true });   // keyboard players keep their place
}
const ring = (g, x, y, w, h) => { g.strokeStyle = P.cream; g.lineWidth = 1; g.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); };

export function button(g, id, x, y, w, h, label, act, { kind = 'wood', disabled = false, say = label, sound = 'tap' } = {}) {
  const e = node(id, x, y, w, h, say, 'button', disabled); e.act = () => { sfx[sound]?.(); act(); };
  const up = e.hover && !disabled ? 1 : 0; if (!disabled) box(g, x + 1, y + 2, w - 2, h, P.ink);
  panel(g, x, y - up, w, h, disabled ? 'off' : kind); text(g, label, x + w / 2, y - up + Math.floor((h - 7) / 2), disabled ? '#d8d6c0' : kind === 'amber' || kind === 'paper' ? P.ink : P.cream, 0.5);
  if (e.focus) ring(g, x, y, w, h); return e;
}
/** An invisible hit area over something already painted. Returns { hover, focus }. */
export function area(g, id, x, y, w, h, say, act, { sound = 'tap', disabled = false } = {}) { const e = node(id, x, y, w, h, say, 'button', disabled); e.act = () => { sfx[sound]?.(); act(); }; if (e.focus) ring(g, x, y, w, h); return e; }
export function link(g, id, x, y, label, href) { const w = width(label) + 4, e = node(id, x - 2, y - 3, w, 13, label, 'a'); if (e.el.href !== href) e.el.href = href; text(g, label, x, y, e.hover ? P.ember : '#236e63'); box(g, x, y + 8, w - 4, 1, e.hover ? P.ember : '#236e63'); if (e.focus) ring(g, x - 2, y - 3, w, 13); }
