// The game: screens, turns and what Moss does with his real brain.
import saved from './eyes-data.js';
import { Eyes, Trainer, TRAINING, CONCEPTS, xray, surprise } from './brain.js';
import { LEVELS, setup, exam, accuracy, sureness, card } from './levels.js';
import { INTRO, MORNING, TASK, REAL, QUIZ } from './story.js';
import { text, paragraph, wrap, width } from './font.js';
import * as A from './art.js';
import * as ui from './ui.js';
import { sfx, startMusic, toggle, isOn } from './sound.js';

const { P, W, HT, box, panel } = A, eyes = new Eyes(saved), calm = matchMedia('(prefers-reduced-motion: reduce)');
let S = { scene: 'title' }, t = 0, level = 0, attempt = 0, L = null, added = [], torn = new Set(), brain = null, bellAt = 0.9;
let save = { best: [0, 0, 0, 0, 0], open: 0, before: null, after: null };
try { Object.assign(save, JSON.parse(localStorage.getItem('moss-at-the-gate') || '{}')); } catch { /* private window: play without saving */ }
const keep = () => { try { localStorage.setItem('moss-at-the-gate', JSON.stringify(save)); } catch { /* same */ } };
const go = (scene, extra = {}) => { S = { scene, t: 0, ...extra }; };
const book = () => [...L.book.filter((_, i) => !torn.has(i)), ...added];

function startLevel(i, retry = false) { level = i; attempt = retry ? attempt : 0; L = setup(i, 1 + attempt); added = []; torn = new Set(); brain = null; go('talk', { lines: INTRO[i], n: 0, next: afterIntro }); }
function afterIntro() { if (L.failFirst) train(() => night('before')); else if (level === 4) train(() => go('bell')); else go('lesson', { pick: 0 }); }
function train(next) { const lessons = book(); go('train', { trainer: new Trainer(eyes, lessons, 1 + attempt), next }); }
function night(mode) { go('night', { mode, i: 0, phase: 'walk', pt: 0, log: [], bells: L.bells ?? 0, fast: false, open: 0 }); }
const bestReason = (c, wantMimic) => { const f = brain.notice(c.x); let k = 0, best = -1; f.forEach((v, i) => { const pull = v * brain.p.w[i] * (wantMimic ? 1 : -1); if (pull > best) { best = pull; k = i; } }); return best > 0.4 ? CONCEPTS[k] : null; };

// ---- Shared drawing ----------------------------------------------------------------------------
function speaker(g, who, line, n) {
  panel(g, 8, 126, 304, 48, 'paper');
  if (who === 'moss') { g.save(); g.beginPath(); g.rect(12, 130, 36, 40); g.clip(); box(g, 12, 130, 36, 40, P.night); A.moss(g, 30, 190, { mood: 'calm', blink: blinkNow() }); g.restore(); } else { box(g, 12, 130, 36, 40, P.sea); elder(g, 30, 176); }
  text(g, who === 'moss' ? 'Moss' : 'Elder', 54, 131, who === 'moss' ? '#3f6d42' : '#8f4a35');
  const all = wrap(line, 246); let left = n; all.forEach((l, i) => { text(g, l.slice(0, Math.max(0, left)), 54, 143 + i * 10, P.ink); left -= l.length; });
}
const elderCard = card({ mimic: false, folk: 'hill', hood: 'gold', cloak: 3, skin: 1, item: 'staff', tail: 0, side: 1, face: 2, fog: 0, seed: 1, name: 'Elder' });
const elder = (g, x, y) => { g.save(); g.beginPath(); g.rect(12, 130, 36, 40); g.clip(); A.visitor(g, elderCard, x, y + 8, 2); g.restore(); };
const blinkNow = () => t % 3.7 < 0.13;
const bob = () => (calm.matches ? 0 : Math.sin(t * 1.8) > 0.3 ? 1 : 0);
function header(g, s, sub) { panel(g, 4, 4, 288, 18, 'wood'); text(g, s, 10, 9, P.cream); if (sub) text(g, sub, 286, 9, P.glow, 1); }

/** What Moss believes, drawn as bars: left means friend, right means mimic. */
function beliefs(g, x, y, w, b, top = 10) {
  const row = top === 10 ? 9 : 10, list = b.beliefs(), mid = x + 48 + (w - 48) / 2, half = (w - 52) / 2;
  text(g, 'friend', mid - 4, y, '#2b7f70', 1); text(g, 'mimic', mid + 4, y, '#b5402c'); y += 11;
  const shown = top === 10 ? list : list.filter((c) => Math.abs(c.weight) > 0.35).sort((p, q) => Math.abs(q.weight) - Math.abs(p.weight)).slice(0, top);
  box(g, mid, y - 1, 1, shown.length * row, P.fold);
  shown.forEach((c, i) => { const v = Math.max(-1, Math.min(1, c.weight / 4)), len = Math.round(Math.abs(v) * half); text(g, c.name, x, y + i * row, P.ink); if (len) { box(g, v > 0 ? mid + 1 : mid - len, y + i * row, len, 7, v > 0 ? P.mimic : P.friend); box(g, v > 0 ? mid + 1 : mid - len, y + i * row + 5, len, 2, v > 0 ? '#b5402c' : '#2b7f70'); } });
  if (!shown.length) text(g, 'nothing yet', mid, y, '#8f7a58', 0.5);
}

// ---- Screens -----------------------------------------------------------------------------------
const screens = {
  title(g) {
    A.scene(g, 'night'); A.portcullis(g, 0); if (!calm.matches) A.fireflies(g, t); A.moss(g, 172, 160, { bob: bob(), blink: blinkNow() });
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) { text(g, 'Moss', 14 + dx * 1, 62 + dy, P.ink, 0, 4); } text(g, 'Moss', 14, 62, P.cream, 0, 4);
    text(g, 'at the Gate', 16, 93, P.ink, 0, 2); text(g, 'at the Gate', 16, 92, P.leaf, 0, 2);
    ui.announce('Moss at the Gate. Teach a stone guard who to let in, and find out how artificial intelligence learns.');
    const cont = save.open > 0;
    ui.button(g, 'play', 14, 116, 92, 18, cont ? `Night ${Math.min(5, save.open + 1)}` : 'Teach Moss', () => { startMusic(); startLevel(Math.min(4, save.open)); }, { kind: 'go', say: cont ? `Continue at night ${Math.min(5, save.open + 1)}` : 'Start: teach Moss' });
    if (cont) LEVELS.forEach((l, i) => { if (i <= save.open) ui.button(g, `n${i}`, 14 + i * 19, 138, 16, 14, i + 1, () => { startMusic(); startLevel(i); }, { kind: i < save.open ? 'amber' : 'wood', say: `Play night ${i + 1}, ${l.title}` }); });
    ui.button(g, 'class', 14, cont ? 156 : 138, 92, 14, save.before === null ? 'Classroom mode' : 'Restart class check', () => { startMusic(); save = { best: [0, 0, 0, 0, 0], open: 0, before: null, after: null }; go('quiz', { q: 0, right: 0, when: 'before' }); }, { say: 'Classroom mode: three questions before and after the game' });
    text(g, 'A real neural network learns from you. No scripts.', 316, 170, P.ink, 1); text(g, 'A real neural network learns from you. No scripts.', 316, 169, P.cream, 1);
  },

  talk(g) {
    A.scene(g, level === 0 || level === 3 ? 'dawn' : 'day'); A.portcullis(g, 1); A.moss(g, 176, 160, { bob: bob(), blink: blinkNow(), mood: 'calm' }); A.visitor(g, elderCard, 112, 158);
    if (level === 2) L.night.filter((c) => c.v.folk === 'river').slice(0, 3).forEach((c, i) => A.visitor(g, c, 24 + i * 26, 158 + (i % 2)));
    header(g, `Night ${level + 1}: ${L.title}`);
    const [who, line] = S.lines[S.n]; S.chars = (S.chars ?? 0) + (calm.matches ? 999 : S.dt * 46); if (S.chars < line.length && Math.floor(S.chars) % 4 === 0 && Math.floor(S.chars) !== S.beep) { S.beep = Math.floor(S.chars); sfx.talk(); }
    speaker(g, who, line, Math.floor(S.chars)); ui.announce(`${who === 'moss' ? 'Moss' : 'Elder'}: ${line}`);
    const step = () => { if (S.chars < line.length) S.chars = 999; else if (++S.n >= S.lines.length) S.next(); else S.chars = 0; };
    ui.area(g, 'talk', 0, 24, W, HT - 24, `Continue`, step); if (S.chars >= line.length && S.lines[S.n] && Math.sin(t * 5) > -0.3) text(g, '>', 302, 162, P.ember);
  },

  lesson(g) {
    box(g, 0, 0, W, HT, P.dark); for (let i = 0; i < 9; i++) { box(g, 0, i * 20, W, 1, '#38262a'); box(g, (i * 83) % W, i * 20 + 6, 40, 1, '#4d383a'); }
    const forge = level === 3, left = forge ? L.tear - torn.size : L.slots - added.length;
    header(g, TASK[level]);
    const used = new Set(added.map((c) => c.from));
    if (!forge) {
      const cols = 6; L.tray.forEach((c, i) => {
        const x = 5 + (i % cols) * 26, y = 26 + Math.floor(i / cols) * 31, off = used.has(i), sel = S.pick === i;
        const e = ui.area(g, `t${i}`, x, y, 25, 29, `Visitor ${i + 1}: ${describe(c)}${off ? ', already in the book' : ''}`, () => { S.pick = i; }, { disabled: off }), up = e.hover && !off ? 1 : 0;
        panel(g, x, y - up, 25, 29, sel ? 'amber' : 'paper'); if (off) g.globalAlpha = 0.2; A.visitor(g, c, x + 12, y + 26 - up); g.globalAlpha = 1;
      });
      const c = L.tray[S.pick], ready = c && !used.has(S.pick) && left > 0;
      const put = (y) => { added.push({ ...c, y, from: S.pick }); used.add(S.pick); let n = L.tray.findIndex((_, i) => i > S.pick && !used.has(i)); if (n < 0) n = L.tray.findIndex((_, i) => !used.has(i)); S.pick = n < 0 || left <= 1 ? null : n; };
      panel(g, 5, 90, 62, 64, 'paper'); if (ready) A.visitor(g, c, 36, 150, 2); else text(g, '?', 36, 112, P.fold, 0.5, 2);
      text(g, ready ? c.v.name : left ? 'Tap a visitor' : 'The book is full', 73, 93, P.cream); text(g, ready ? 'Friend or mimic?' : left ? 'to look closer.' : 'Teach him now.', 73, 104, P.fold);
      ui.button(g, 'friend', 73, 116, 86, 16, 'Friend', () => put(0), { kind: 'friend', disabled: !ready, sound: 'pick' });
      ui.button(g, 'mimic', 73, 136, 86, 16, 'Mimic', () => put(1), { kind: 'mimic', disabled: !ready, sound: 'pick' });
      text(g, left ? `${left} ${left === 1 ? 'page' : 'pages'} left to fill` : 'Tap a new page to undo it.', 8, 162, P.fold);
      ui.announce(`${TASK[level]} ${left} pages left.`);
    } else {
      panel(g, 6, 27, 154, 126, 'paper'); text(g, 'What Moss believes', 12, 32, '#8f4a35'); beliefs(g, 12, 44, 142, S.now ?? brain);
      text(g, `${left} left. Tap a page to tear it.`, 8, 160, P.fold); ui.announce(`${TASK[level]} ${left} tears left.`);
    }
    // The open lesson book
    box(g, 165, 26, 151, 128, P.ink); box(g, 166, 27, 149, 126, '#7a3b33'); box(g, 168, 28, 72, 123, P.paper); box(g, 241, 28, 72, 123, P.paper); box(g, 238, 28, 3, 123, P.fold); box(g, 241, 28, 2, 123, P.fold);
    text(g, 'Friends', 203, 31, '#2b7f70', 0.5); text(g, 'Mimics', 278, 31, '#b5402c', 0.5);
    const pages = [...L.book.map((c, i) => ({ c, i })), ...added.map((c, i) => ({ c, a: i }))], n = [0, 0];
    const puzzled = forge ? (S.puzzle ??= surprise(brain, L.book)) : null;
    for (const { c, i, a } of pages) {
      const k = n[c.y]++, cols = 3, x = (c.y ? 242 : 169) + (k % cols) * 23, y = 40 + Math.floor(k / cols) * 27, gone = forge && torn.has(i);
      if (y > 130) continue;
      const act = forge ? () => { if (gone) torn.delete(i); else if (left > 0) { torn.add(i); sfx.tear(); } S.now = null; } : a !== undefined ? () => { added.splice(a, 1); } : null;
      const e = act && ui.area(g, `b${i ?? `a${a}`}`, x, y, 23, 26, forge ? `Page marked ${c.y ? 'mimic' : 'friend'}: ${describe(c)}${puzzled[i] > 0.12 ? ', puzzles Moss' : ''}${gone ? ', torn out' : ''}` : `Take back ${describe(c)}`, act, { sound: forge ? null : 'back' });
      if (forge && puzzled[i] > 0.12 && !gone) { g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2); box(g, x, y, 23, 26, P.amber); g.globalAlpha = 1; }
      if (a !== undefined) box(g, x + 1, y + 1, 21, 25, '#f6edd2'); if (e?.hover) box(g, x, y + 25, 23, 1, P.ember);
      if (gone) g.globalAlpha = 0.18; A.visitor(g, c, x + 12, y + 25); g.globalAlpha = 1; if (gone) for (let q = 0; q < 16; q++) box(g, x + 3 + q, y + 4 + q, 2, 1, P.mimic);
    }
    const ok = forge ? torn.size > 0 : left === 0 || (level === 0 ? added.length >= 2 : added.length >= 1);
    ui.button(g, 'teach', 226, 158, 88, 17, left && !forge && ok ? 'Teach now' : 'Teach Moss', () => train(() => night('after')), { kind: 'go', disabled: !ok });
    ui.button(g, 'peek', 166, 158, 56, 17, brain ? 'X-ray' : 'Clear', () => { if (brain) go('morning', { k: 0, back: true }); else { added = []; S.pick = null; } }, { kind: 'wood' });
  },

  train(g) {
    box(g, 0, 0, W, HT, P.night); for (let i = 0; i < 60; i++) box(g, (i * 97) % W, (i * 41) % HT, 1, 1, '#3b726c');
    const T = S.trainer; for (let i = 0; i < (calm.matches ? 12 : S.quick ? 6 : 1); i++) if (T.tick() && T.done % 6 === 0) sfx.learn(T.losses.at(-1));
    header(g, 'Moss is studying', `pass ${T.done} of ${T.o.steps}`);
    A.moss(g, 56, 150, { mood: T.done < T.o.steps ? 'think' : 'happy', bob: bob(), scale: 1 });
    const pages = book(); if (pages.length) { const c = pages[Math.floor(T.done / 5) % pages.length]; panel(g, 8, 32, 34, 36, 'paper'); A.visitor(g, c, 25, 64); text(g, c.y ? 'mimic' : 'friend', 25, 71, c.y ? P.mimic : P.friend, 0.5); }
    panel(g, 104, 28, 208, 124, 'paper'); text(g, 'What he is starting to believe', 110, 33, '#8f4a35'); beliefs(g, 110, 44, 110, T.brain);
    text(g, 'mistakes', 306, 44, '#8f7a58', 1); box(g, 230, 55, 1, 74, P.fold); box(g, 230, 129, 76, 1, P.fold);
    T.losses.forEach((l, i) => { const y = 128 - Math.min(72, l * 100); box(g, 231 + (i / T.o.steps) * 74, y, 1, 2, P.ember); });
    ui.announce('Moss is studying the lesson book.');
    if (T.done >= T.o.steps) { brain = T.brain; ui.button(g, 'done', 226, 156, 86, 18, 'He is ready', S.next, { kind: 'go' }); text(g, 'These numbers are live. Nothing is scripted.', 8, 160, P.mist); } else { ui.button(g, 'skip', 226, 156, 86, 18, 'Study faster', () => { S.quick = true; }); text(g, `${pages.length} pages, ${pages.length * TRAINING.copies} pictures, over and over`, 8, 160, P.mist); }
  },

  bell(g) {
    A.scene(g, 'night'); A.portcullis(g, 0); A.moss(g, 176, 160, { bob: bob(), blink: blinkNow(), mood: 'think' }); header(g, 'When should Moss ring for you?', '5 rings');
    panel(g, 8, 28, 150, 118, 'paper'); let y = paragraph(g, 'Moss knows how sure he is. When should he wake you to look?', 14, 34, 138, P.ink);
    [[0.5, 'Never. Let me sleep.'], [0.7, 'Less than 70% sure'], [0.9, 'Less than 90% sure'], [0.99, 'Less than 99% sure']].forEach(([v, s], i) => ui.button(g, `r${i}`, 14, y + 6 + i * 18, 138, 14, s, () => { bellAt = v; }, { kind: bellAt === v ? 'amber' : 'wood', say: `${s}${bellAt === v ? ', chosen' : ''}` }));
    text(g, 'Too fussy, and he runs out of rings early.', 8, 160, P.mist); ui.button(g, 'go', 250, 154, 62, 18, 'Nightfall', () => night('after'), { kind: 'go' }); ui.announce('Choose when Moss should ring the bell for help.');
  },

  night(g) {
    const N = L.night, c = N[S.i], sp = (S.fast ? 3.2 : S.mode === 'before' ? 1.5 : 1.15) * (S.i < 2 && !S.fast ? 0.8 : 1); S.pt += S.dt * sp;
    A.scene(g, 'night'); if (!calm.matches && level !== 4) A.fireflies(g, t);
    let last = S.log.at(-1), x = 118, mood = 'calm', bubble = null, inside = false;
    if (S.phase === 'walk') { x = -14 + Math.min(1, S.pt / 0.75) * 132; if (S.pt > 0.75) { S.phase = 'think'; S.pt = 0; } }
    else if (S.phase === 'think') { mood = 'think'; if (S.pt > 0.55) { const p = brain.predict(c.x); if (L.bells && sureness(p) < bellAt && S.bells > 0) { S.bells--; sfx.bell(); S.phase = 'ring'; } else decide(p > 0.5, p, false); } }
    else if (S.phase === 'ring') mood = 'think';
    else if (S.phase === 'act') {
      mood = last.said ? 'mimic' : 'friend'; const k = Math.min(1, S.pt / 0.95); if (last.said) x = 118 - k * 135; else { x = 118 + k * 126; inside = k > 0.72; S.open = Math.min(1, S.open + S.dt * 5); }
      bubble = last.asked ? (last.said ? 'You said no' : 'You said yes') : `${last.said ? 'Mimic' : 'Friend'}. ${Math.round(100 * sureness(last.p))}% sure`;
      if (S.pt > 1.25) { S.i++; S.pt = 0; S.phase = 'walk'; if (S.i >= N.length) return finishNight(); }
    }
    last = S.log.at(-1);
    if (S.phase !== 'act' || last.said) S.open = Math.max(0, S.open - S.dt * 5);
    if (S.phase !== 'ring' && inside) { g.save(); g.beginPath(); g.rect(A.GATE.x, 80, A.GATE.w, 90); g.clip(); } if (c) A.visitor(g, c, x, 159 - (Math.sin(S.pt * 22) > 0 && S.phase !== 'think' && !calm.matches ? 1 : 0)); if (S.phase !== 'ring' && inside) g.restore();
    A.portcullis(g, S.open); A.moss(g, 176, 160, { mood, bob: bob(), arm: S.phase === 'act' && last.said ? 1 : 0 });
    if (level === 4) for (let i = 0; i < 5; i++) { g.globalAlpha = 0.16; box(g, ((t * (5 + i * 3) + i * 90) % 420) - 100, 122 + i * 9, 130, 7, '#a9c4c4'); box(g, ((t * (4 + i * 2) + i * 140) % 420) - 100, 126 + i * 8, 90, 5, '#a9c4c4'); g.globalAlpha = 1; }
    header(g, `Night ${level + 1}: ${level === 4 ? 'into the fog' : level === 0 ? 'his first watch' : S.mode === 'before' ? 'Moss stands guard' : 'Moss tries again'}`, L.bells ? `${S.bells} rings left` : ''); g.globalAlpha = 0.6; box(g, 4, 24, 116, 13, P.ink); g.globalAlpha = 1; N.forEach((_, i) => A.lantern(g, 8 + i * 9, 26, S.log[i] ? +S.log[i].ok : 2));
    if (bubble) { const w = width(bubble) + 12, bx = 176 - w / 2; panel(g, bx, 76, w, 15, 'paper'); text(g, bubble, 176, 80, last.said ? '#b5402c' : '#2b7f70', 0.5); }
    if (S.phase === 'act' && S.pt > 0.45 && !last.ok) { const m = last.said ? `${c.v.name} was a friend, left out in the cold` : 'A mimic got in!'; const w = width(m) + 14; panel(g, 160 - w / 2, 46, w, 16, 'mimic'); text(g, m, 160, 51, P.cream, 0.5); ui.announce(m); }
    if (S.phase === 'ring') { const clear = (S.clear ??= {})[S.i] ??= card({ ...c.v, fog: 0 }); panel(g, 78, 40, 164, 88, 'paper'); text(g, `Moss is only ${Math.round(100 * sureness(brain.predict(c.x)))}% sure`, 160, 45, '#8f4a35', 0.5); box(g, 88, 57, 56, 54, P.night); A.visitor(g, clear, 116, 108, 2); text(g, 'Your lantern', 152, 62, P.ink); text(g, 'shows a clear', 152, 72, P.ink); text(g, 'view.', 152, 82, P.ink); ui.button(g, 'in', 151, 94, 42, 14, 'Let in', () => decide(false, 0.5, true), { kind: 'friend' }); ui.button(g, 'out', 196, 94, 42, 14, 'Refuse', () => decide(true, 0.5, true), { kind: 'mimic' }); text(g, 'Any tail?', 116, 115, '#8f7a58', 0.5); ui.announce(`Moss rings the bell. By lantern light you see ${describe(clear)}. Let them in?`); }
    else ui.button(g, 'fast', 262, 158, 52, 16, S.fast ? 'Slower' : 'Faster', () => { S.fast = !S.fast; });
  },

  morning(g) {
    A.scene(g, 'dawn'); g.globalAlpha = 0.45; box(g, 0, 0, W, HT, P.ink); g.globalAlpha = 1; header(g, 'Look inside Moss');
    S.list ??= (() => { const wrong = L.night.filter((c) => (brain.predict(c.x) > 0.5) !== c.v.mimic); return wrong.length ? wrong : L.night.slice(0, 4); })();
    const c = S.list[S.k], said = brain.predict(c.x) > 0.5, wrong = said !== c.v.mimic; (S.heat ??= new Map()); if (!S.heat.has(c)) S.heat.set(c, xray(brain, c.x));
    panel(g, 6, 26, 118, 126, 'dark'); const s = 4, hx = 17, hy = 28; g.drawImage(A.visitorCanvas(c), hx - 4, hy - 4, 26 * s, 26 * s); if (!S.plain) A.heatmap(g, c, S.heat.get(c), hx, hy, s);
    text(g, S.plain ? 'What you see' : 'What Moss looked at', 65, 129, P.glow, 0.5);
    ui.button(g, 'prev', 10, 138, 16, 12, '<', () => { S.k = (S.k + S.list.length - 1) % S.list.length; }, { say: 'Previous visitor' }); ui.button(g, 'eye', 30, 138, 70, 12, S.plain ? 'X-ray on' : 'X-ray off', () => { S.plain = !S.plain; }, { kind: 'amber' }); ui.button(g, 'next', 104, 138, 16, 12, '>', () => { S.k = (S.k + 1) % S.list.length; }, { say: 'Next visitor' });
    panel(g, 128, 26, 186, 126, 'paper'); const why = bestReason(c, said), truth = c.v.mimic ? 'a mimic' : 'a friend';
    text(g, wrong ? `${c.v.name} was ${truth}.` : `${c.v.name} is ${truth}.`, 134, 31, P.ink); text(g, `Moss said ${said ? 'mimic' : 'friend'}.`, 134, 41, said ? '#b5402c' : '#2b7f70'); text(g, `${S.k + 1} of ${S.list.length}`, 308, 31, '#8f7a58', 1);
    const q = why ? `"I saw a ${why.name}. My book says that means ${said ? 'mimic' : 'friend'}."` : '"I saw nothing I know from my book."'; let y = paragraph(g, q, 134, 54, 172, '#3f6d42');
    beliefs(g, 134, y + 2, 172, brain, 3); paragraph(g, MORNING[level], 134, 121, 174, '#8f4a35'); ui.announce(`${c.v.name} was ${truth}. Moss said ${said ? 'mimic' : 'friend'}. ${q} ${MORNING[level]}`);
    const fix = S.back || L.failFirst || level === 0; ui.button(g, 'fix', 200, 157, 114, 18, level === 4 ? 'Change the bell' : level === 3 ? 'Find the forgeries' : 'Fix the lesson book', () => (level === 4 ? go('bell') : go('lesson', { pick: added.length ? null : 0 })), { kind: 'go' }); if (fix) text(g, 'Bright spots changed his mind.', 8, 162, P.cream);
  },

  result(g) {
    A.scene(g, 'dawn'); A.portcullis(g, 1); A.moss(g, 252, 160, { mood: S.stars ? 'happy' : 'sad', arm: S.stars === 3 ? 1 : 0, bob: bob() }); header(g, `Morning after night ${level + 1}`);
    panel(g, 10, 30, 196, 116, 'paper'); for (let i = 0; i < 3; i++) A.star(g, 18 + i * 26, 37, i < S.stars && S.t > 0.25 + i * 0.25);
    text(g, `${S.right} of ${L.night.length}`, 200, 37, P.ink, 1, 2); text(g, 'visitors judged right', 200, 54, '#8f7a58', 1);
    let y = 68; if (S.exam !== undefined) { text(g, `On 200 other visitors: ${Math.round(S.exam * 100)}%`, 18, y, P.ink); y += 12; }
    if (S.was !== undefined) { const bar = (l, v, yy, c) => { text(g, l, 18, yy, '#8f7a58'); box(g, 56, yy, 142, 7, P.fold); box(g, 56, yy, 142 * v, 7, c); }; bar('Before', S.was, y, P.mimic); bar('Now', S.exam, y + 10, P.friend); y += 23; }
    if (level === 4) { text(g, `Moss woke you ${S.asked} ${S.asked === 1 ? 'time' : 'times'}.`, 18, y, P.ink); y += 14; }
    y = paragraph(g, S.stars === 3 ? 'The village slept safely, and nobody was left out.' : S.stars ? 'Better. A few still slipped past him.' : level === 0 ? 'He guessed. Show him pairs that differ in one thing: the tail.' : level === 4 ? 'The fog fooled him. Try letting him ring more, or less.' : 'He is still leaning on the wrong clue. Look inside and try again.', 18, y + 1, 182, P.ink);
    ui.announce(`Moss judged ${S.right} of ${L.night.length} visitors right. ${S.stars} stars.`);
    if (S.stars) ui.button(g, 'next', 122, 154, 84, 18, 'What it means', () => go('real'), { kind: 'go' }); else ui.button(g, 'look', 122, 154, 84, 18, 'Look inside', () => go('morning', { k: 0, back: true }), { kind: 'go' });
    ui.button(g, 'again', 10, 154, 54, 18, 'Retry', () => { attempt++; startLevel(level, true); }); if (!S.stars) ui.button(g, 'pass', 68, 154, 50, 18, 'Move on', () => go('real')); else if (S.stars < 3) ui.button(g, 'look', 68, 154, 50, 18, 'X-ray', () => go('morning', { k: 0, back: true }));
  },

  real(g) {
    const R = REAL[level]; A.scene(g, 'day'); g.globalAlpha = 0.35; box(g, 0, 0, W, HT, P.ink); g.globalAlpha = 1; panel(g, 14, 14, 276, 134, 'paper'); box(g, 19, 19, 266, 1, P.fold); box(g, 19, 142, 266, 1, P.fold);
    text(g, 'This happens in our world', 24, 25, '#8f7a58'); text(g, R.head, 24, 37, P.ink, 0, 2); let y = paragraph(g, R.body, 24, 60, 256, P.ink); if (R.link) ui.link(g, 'src', 24, 127, R.link[0], R.link[1]);
    text(g, R.idea, 152, 112, '#b5402c', 0.5); ui.announce(`${R.head}. ${R.body} ${R.idea}`);
    ui.button(g, 'on', 198, 154, 92, 18, level < 4 ? `On to night ${level + 2}` : 'Finish', () => { if (level < 4) startLevel(level + 1); else if (save.before !== null && save.after === null) go('quiz', { q: 0, right: 0, when: 'after' }); else go('end'); }, { kind: 'go' });
  },

  quiz(g) {
    const Q = QUIZ[S.q]; A.scene(g, 'day'); g.globalAlpha = 0.3; box(g, 0, 0, W, HT, P.ink); g.globalAlpha = 1; header(g, S.when === 'before' ? 'Before you play: what do you think?' : 'One more time: what do you think now?', `${S.q + 1} of 3`);
    panel(g, 22, 30, 276, 122, 'paper'); let y = paragraph(g, Q.q, 32, 38, 256, P.ink) + 6; ui.announce(Q.q);
    Q.a.forEach((a, i) => ui.button(g, `q${S.when}${S.q}${i}`, 32, y + i * 21, 256, 17, a, () => { const right = S.right + (i === Q.ok); if (S.q < 2) go('quiz', { q: S.q + 1, right, when: S.when }); else { save[S.when] = right; keep(); if (S.when === 'before') startLevel(0); else go('end'); } }));
    text(g, "It's fine to guess. Answers stay in this browser.", 160, 160, P.cream, 0.5);
  },

  end(g) {
    A.scene(g, 'dawn'); A.portcullis(g, 1); g.save(); A.moss(g, 274, 160, { mood: 'happy', arm: 1, bob: bob() }); g.restore();
    panel(g, 8, 8, 226, 142, 'paper'); text(g, 'Keeper of the Gate', 16, 15, P.ink, 0, 2); text(g, 'You taught a neural network and learned:', 16, 34, '#8f7a58');
    REAL.forEach((r, i) => { box(g, 16, 49 + i * 13, 5, 5, save.best[i] === 3 ? P.amber : P.friend); text(g, r.idea, 26, 48 + i * 13, P.ink); });
    const stars = save.best.reduce((a, b) => a + b, 0); text(g, `${stars} of 15 stars`, 16, 118, '#8f4a35'); if (save.before !== null && save.after !== null) text(g, `Class check: ${save.before} of 3 before, ${save.after} of 3 after`, 16, 130, '#2b7f70');
    ui.announce(`You finished Moss at the Gate with ${stars} of 15 stars.`); ui.button(g, 'home', 8, 156, 76, 17, 'Play again', () => go('title'), { kind: 'go' });
    ui.button(g, 'share', 88, 156, 132, 17, S.copied ? 'Copied' : 'Copy my results', () => { const line = `Moss at the Gate: ${stars}/15 stars.${save.before !== null && save.after !== null ? ` Class check ${save.before}/3 before, ${save.after}/3 after.` : ''} I taught a neural network and caught it cheating.`; navigator.clipboard?.writeText(line).then(() => { S.copied = true; }, () => {}); });
  },
};

const describe = (c) => { const v = c.v; return `${v.name}, ${v.folk === 'river' ? 'river folk with an eel, ' : ''}${v.hood} hood${v.item !== 'none' ? `, ${v.item}` : ''}, ${v.fog > 0 ? 'hidden in fog' : v.mimic ? 'a purple tail behind' : 'no tail'}`; };
function decide(said, p, asked) { const c = L.night[S.i], ok = said === c.v.mimic; S.log.push({ said, p, asked, ok }); S.phase = 'act'; S.pt = 0; if (!said) sfx.gate(); setTimeout(() => (ok ? sfx.right() : sfx.wrong()), 250); }
function finishNight() {
  const right = S.log.filter((l) => l.ok).length;
  if (S.mode === 'before') { L.was = accuracy(brain, exam(level)); return go('morning', { k: 0 }); }
  const stars = right === 12 ? 3 : right >= 11 ? 2 : right >= 10 ? 1 : 0; save.best[level] = Math.max(save.best[level], stars); save.open = Math.max(save.open, Math.min(4, level + (stars ? 1 : 0))); keep(); if (stars) sfx.win();
  go('result', { right, stars, asked: S.log.filter((l) => l.asked).length, exam: level === 4 ? undefined : accuracy(brain, exam(level)), was: L.was });
}

export function frame(g, dt) {
  t += dt; S.dt = dt; S.t = (S.t ?? 0) + dt; g.imageSmoothingEnabled = false; ui.begin(); screens[S.scene](g);
  const so = ui.button(g, 'sound', 296, 4, 20, 18, '', () => { toggle(); }, { kind: 'wood', say: isOn() ? 'Turn sound off' : 'Turn sound on' }), sy = so.hover ? 8 : 9;
  box(g, 301, sy + 2, 2, 3, P.cream); box(g, 303, sy + 1, 1, 5, P.cream); box(g, 304, sy, 1, 7, P.cream); if (isOn()) { box(g, 307, sy + 2, 1, 3, P.glow); box(g, 309, sy, 1, 7, P.glow); } else for (let i = 0; i < 4; i++) { box(g, 307 + i, sy + 2 + i, 1, 1, P.mimic); box(g, 310 - i, sy + 2 + i, 1, 1, P.mimic); }
  ui.end();
}
export const debug = { get S() { return S; }, get L() { return L; }, get brain() { return brain; }, get save() { return save; }, startLevel };
