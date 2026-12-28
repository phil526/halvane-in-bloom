// HALVANE IN BLOOM - the game: screens, tidying, mending, friends, Gran's garden, input (touch, mouse, keys, pad,
// Xbox Edge), drawing, effects and saving. Everything painted comes from window.HB_SPRITES (ChatGPT art).
'use strict';
const cv = document.getElementById('c'); const ctx = cv.getContext('2d');
const IS_XBOX = /Xbox/i.test(navigator.userAgent) || /[?&]xbox/.test(location.search);
const IMG = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- save ----------
const SAVE_KEY = 'halvane-in-bloom-v1';
function newSave() { return { res: { petal: 0, seed: 0, wood: 0, stone: 0 }, basket: 0, done: {}, sq: {}, keeps: {}, friends: { hazel: 1, rabbit: 1 }, decor: [], owned: {}, sound: true, music: true, seen: {}, cur: 0 }; }
let SAVE = newSave();
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.res) SAVE = Object.assign(newSave(), s); } catch (e) { /* fresh start */ }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* private mode */ } }
AU.muted = !SAVE.sound; AU.musicOn = SAVE.music;

// ---------- view ----------
const V = { s: 1, ox: 0, oy: 0, w: 0, h: 0, dpr: 1 };
function resize() {
  V.dpr = Math.min(2, window.devicePixelRatio || 1); V.w = window.innerWidth; V.h = window.innerHeight;
  cv.width = Math.round(V.w * V.dpr); cv.height = Math.round(V.h * V.dpr);
  const m = IS_XBOX ? 0.03 : 0; const aw = V.w * (1 - 2 * m), ah = V.h * (1 - 2 * m);
  V.s = Math.min(aw / SCENE_W, ah / SCENE_H); V.ox = (V.w - SCENE_W * V.s) / 2; V.oy = (V.h - SCENE_H * V.s) / 2;
}
window.addEventListener('resize', resize);
const toScene = (px, py) => ({ x: (px - V.ox) / V.s, y: (py - V.oy) / V.s });

// ---------- state ----------
const G = { scene: 'boot', t: 0, fx: [], flyers: [], items: [], fixes: [], walkers: [], dialog: null, banner: null, cur: { x: SCENE_W / 2, y: SCENE_H / 2, show: false, vx: 0, vy: 0 }, hover: null, held: null, shake: 0, grade: 0.55, gradeTo: 0.55, hint: null, toast: null, menu: null };
const rowan = { x: 300, y: 650, tx: 300, ty: 650, pose: 'idle', face: 1, poseT: 0, step: 0 };

// ---------- art ----------
function img(n) { return IMG[n]; }
function drawSprite(n, x, y, s, o) {
  const im = IMG[n]; if (!im) return; o = o || {};
  const w = im.width * s, h = im.height * s;
  ctx.save(); ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
}
function shadow(x, y, w, a) { ctx.save(); ctx.globalAlpha = a || 0.22; ctx.fillStyle = '#3b2346'; ctx.beginPath(); ctx.ellipse(x, y, w / 2, w / 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function bounds(n, x, y, s) { const im = IMG[n]; if (!im) return { x0: x - 40, y0: y - 80, x1: x + 40, y1: y }; return { x0: x - im.width * s / 2, y0: y - im.height * s, x1: x + im.width * s / 2, y1: y }; }

// ---------- text + panels ----------
const FONT = 'Georgia, "Times New Roman", serif';
function text(s, x, y, size, o) {
  o = o || {}; ctx.save(); ctx.font = (o.bold === false ? '' : '700 ') + size + 'px ' + FONT; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.outline !== false) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.22; ctx.strokeStyle = o.stroke || '#3d2340'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = o.col || '#fff6e0'; ctx.fillText(s, x, y); ctx.restore();
}
function wrap(s, maxW, size) {
  ctx.save(); ctx.font = '700 ' + size + 'px ' + FONT; const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); ctx.restore(); return lines;
}
function panel(x, y, w, h, o) {
  o = o || {}; ctx.save();
  if (IMG.ui_parchment && !o.plain) { ctx.drawImage(IMG.ui_parchment, x, y, w, h); }
  else {
    const r = Math.min(22, h / 3); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
    ctx.fillStyle = o.fill || '#f6e6c4'; ctx.shadowColor = 'rgba(40,20,40,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 4; ctx.strokeStyle = o.edge || '#5b3a4c'; ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(160,110,70,0.5)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 7, y + 7, w - 14, h - 14, r * 0.7) : ctx.rect(x + 7, y + 7, w - 14, h - 14); ctx.stroke();
  }
  ctx.restore();
}

// ---------- buttons (hit areas the pad cursor can also visit) ----------
let BTN = [];
function button(id, x, y, w, h, label, o) { o = o || {}; BTN.push({ id, x, y, w, h, label, icon: o.icon, cost: o.cost, off: o.off, round: o.round, small: o.small }); }
function drawButtons() {
  for (const b of BTN) { if (b.hidden) continue;
    const hov = G.hover && G.hover.btn === b.id; const pulse = hov ? 1.06 : 1;
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(pulse, pulse); ctx.translate(-b.w / 2, -b.h / 2);
    if (b.round) {
      ctx.beginPath(); ctx.arc(b.w / 2, b.h / 2, b.w / 2, 0, Math.PI * 2); ctx.fillStyle = b.off ? '#cdbba6' : '#f6e6c4';
      ctx.shadowColor = 'rgba(40,20,40,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.lineWidth = 4; ctx.strokeStyle = hov ? '#e2873a' : '#5b3a4c'; ctx.stroke();
      if (b.icon && IMG[b.icon]) { const im = IMG[b.icon]; const k = Math.min(b.w * 0.66 / im.width, b.h * 0.66 / im.height); ctx.drawImage(im, b.w / 2 - im.width * k / 2, b.h / 2 - im.height * k / 2, im.width * k, im.height * k); }
      else if (b.label) text(b.label, b.w / 2, b.h / 2 + 1, b.small ? 16 : 22, { col: '#5b3a4c', outline: false });
    } else {
      panel(0, 0, b.w, b.h, { plain: true, fill: b.off ? '#d8c8b0' : hov ? '#fff2d4' : '#f6e6c4', edge: hov ? '#e2873a' : '#5b3a4c' });
      text(b.label, b.w / 2, b.h / 2 + 1, b.small ? 18 : 24, { col: b.off ? '#8f7a72' : '#5b3a4c', outline: false });
    }
    ctx.restore();
  }
}

// ---------- effects ----------
function burst(x, y, cols, n, o) {
  o = o || {};
  for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), sp = rnd(120, 340) * (o.power || 1); G.fx.push({ k: 'bit', x, y: y - rnd(10, 40), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, g: 600, life: rnd(0.6, 1.1), t: 0, s: rnd(5, 11), rot: rnd(0, 6), vr: rnd(-8, 8), col: pick(cols) }); }
}
function petals(x, y, n, spread) {
  for (let i = 0; i < n; i++) G.fx.push({ k: 'petal', x: x + rnd(-spread, spread), y: y + rnd(-spread * 0.5, spread * 0.3), vx: rnd(-40, 40), vy: rnd(-90, -20), g: 40, life: rnd(1.2, 2.2), t: 0, s: rnd(5, 9), rot: rnd(0, 6), vr: rnd(-3, 3), col: pick(['#f7a9c4', '#fbd0dc', '#ffffff', '#f6d26b', '#c9a3e6']) });
}
function stars(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), sp = rnd(60, 180); G.fx.push({ k: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 200, life: rnd(0.5, 0.9), t: 0, s: rnd(9, 15), rot: 0, vr: rnd(-4, 4) }); } }
function puff(x, y, n) { for (let i = 0; i < n; i++) G.fx.push({ k: 'puff', x: x + rnd(-30, 30), y: y - rnd(0, 40), vx: rnd(-40, 40), vy: rnd(-50, -10), g: 0, life: rnd(0.5, 0.9), t: 0, s: rnd(18, 34), rot: 0, vr: 0 }); }
function popText(s, x, y, col) { G.fx.push({ k: 'text', s, x, y, vx: 0, vy: -50, g: 0, life: 1.3, t: 0, col: col || '#fff6e0' }); }
function flyRes(kind, n, x, y) {
  for (let i = 0; i < n; i++) G.flyers.push({ kind, x: x + rnd(-20, 20), y: y - rnd(20, 60), t: -i * 0.08 - rnd(0, 0.1), sx: 0, sy: 0 });
}
function updateFx(dt) {
  G.fx = G.fx.filter((f) => { f.t += dt; if (f.t > f.life) return false; f.vy += (f.g || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += (f.vr || 0) * dt; if (f.k === 'petal') { f.vx += Math.sin(G.t * 3 + f.s) * 30 * dt; } return true; });
  G.flyers = G.flyers.filter((f) => {
    f.t += dt; if (f.t < 0) return true;
    if (!f.sx) { f.sx = f.x; f.sy = f.y; }
    const tgt = hudPos(f.kind); const k = ease(f.t / 0.7);
    f.cx = lerp(f.sx, tgt.x, k); f.cy = lerp(f.sy, tgt.y, k) - Math.sin(k * Math.PI) * 120;
    if (f.t >= 0.7) { gain(f.kind, 1); G.hudBump[f.kind] = 0.3; if (f.kind === 'petal') sfx('petal'); else sfx('pickup'); return false; }
    return true;
  });
  for (const k in G.hudBump) G.hudBump[k] = Math.max(0, G.hudBump[k] - dt);
}
G.hudBump = {};
function gain(kind, n) {
  if (kind === 'petal') { SAVE.basket = Math.min(BASKET_MAX, SAVE.basket + n); SAVE.res.petal += n; }
  else SAVE.res[kind] = (SAVE.res[kind] || 0) + n;
}
const BASKET_MAX = 24;
function drawFx() {
  for (const f of G.fx) {
    const a = 1 - Math.pow(f.t / f.life, 2);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    if (f.k === 'bit') { ctx.fillStyle = f.col; ctx.beginPath(); ctx.ellipse(0, 0, f.s, f.s * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(61,35,64,0.6)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    else if (f.k === 'petal') { ctx.fillStyle = f.col; ctx.beginPath(); ctx.ellipse(0, 0, f.s, f.s * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (f.k === 'star') { if (IMG.fx_star) { const s = f.s / 40; ctx.drawImage(IMG.fx_star, -IMG.fx_star.width * s / 2, -IMG.fx_star.height * s / 2, IMG.fx_star.width * s, IMG.fx_star.height * s); } else { ctx.fillStyle = '#ffd34d'; starPath(f.s); ctx.fill(); } }
    else if (f.k === 'puff') { ctx.fillStyle = '#fbf1e4'; ctx.globalAlpha = a * 0.8; ctx.beginPath(); ctx.arc(0, 0, f.s * (0.6 + f.t / f.life), 0, Math.PI * 2); ctx.fill(); }
    else if (f.k === 'text') { ctx.rotate(-f.rot); text(f.s, 0, 0, 26, { col: f.col }); }
    else if (f.k === 'heart') { if (IMG.fx_heart) { const s = f.s / 60; ctx.drawImage(IMG.fx_heart, -IMG.fx_heart.width * s / 2, -IMG.fx_heart.height * s / 2, IMG.fx_heart.width * s, IMG.fx_heart.height * s); } }
    ctx.restore();
  }
}
function starPath(r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
function hearts(x, y, n) { for (let i = 0; i < n; i++) G.fx.push({ k: 'heart', x: x + rnd(-20, 20), y, vx: rnd(-20, 20), vy: rnd(-90, -60), g: 0, life: 1.2, t: 0, s: rnd(18, 26), rot: rnd(-0.3, 0.3), vr: 0 }); }

// ---------- HUD ----------
const HUD = { petal: { x: 120, y: 58 }, seed: { x: 300, y: 50 }, wood: { x: 420, y: 50 }, stone: { x: 540, y: 50 } };
function hudPos(k) { return HUD[k]; }
function drawHud() {
  // basket
  const bk = HUD.petal; const full = SAVE.basket >= BASKET_MAX; const bump = 1 + (G.hudBump.petal || 0) * 0.6 + (full ? Math.sin(G.t * 5) * 0.04 : 0);
  ctx.save(); ctx.translate(bk.x - 10, bk.y + 6); ctx.scale(bump, bump);
  drawSprite(full ? 'ui_basket_full' : 'ui_basket', 0, 40, 0.42); ctx.restore();
  // basket fill bar
  const bw = 86; ctx.save(); ctx.fillStyle = 'rgba(61,35,64,0.6)'; roundBox(bk.x - 53, bk.y + 42, bw, 12, 6); ctx.fill();
  ctx.fillStyle = full ? '#f7a9c4' : '#f4c6d4'; roundBox(bk.x - 53, bk.y + 42, bw * SAVE.basket / BASKET_MAX, 12, 6); ctx.fill(); ctx.restore();
  if (full && G.scene === 'square') text('TAP FOR A BLOOM BURST', bk.x - 10, bk.y + 70, 14, {});
  for (const k of ['seed', 'wood', 'stone']) {
    const p = HUD[k]; const b = 1 + (G.hudBump[k] || 0) * 0.8;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(b, b);
    ctx.fillStyle = 'rgba(246,230,196,0.92)'; roundBox(-18, -22, 104, 44, 22); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5b3a4c'; ctx.stroke();
    drawSprite('ui_' + k, 4, 24, 0.2);
    text(String(SAVE.res[k] || 0), 56, 1, 24, {}); ctx.restore();
  }
}
function roundBox(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, Math.max(0, w), h, Math.min(r, w / 2)); else ctx.rect(x, y, Math.max(0, w), h); }

// ---------- squares ----------
let SQ = null;
function sqState(id) { if (!SAVE.sq[id]) SAVE.sq[id] = { cleared: {}, fixed: {}, found: {} }; return SAVE.sq[id]; }
function enterSquare(i) {
  SAVE.cur = i; SQ = SQUARES[i]; const st = sqState(SQ.id);
  G.scene = 'square'; G.fx = []; G.flyers = []; G.walkers = []; G.hint = null; G.fogT = SAVE.done[SQ.id] ? 1 : 0; G.doneT = SAVE.done[SQ.id] ? 99 : -1;
  G.items = SQ.m.map((m, k) => {
    const def = MESS[m[0]]; const ex = m[3] || {}; const key = m[0] + '@' + k;
    return { key, kind: m[0], x: m[1], y: m[2], s: def.s * (ex.s || 1), taps: def.taps, left: st.cleared[key] ? 0 : def.taps, gone: !!st.cleared[key], wob: 0, fade: st.cleared[key] ? 1 : 0, keep: ex.keep, id: ex.id, friend: ex.friend, helper: def.helper, flip: k % 3 === 1 };
  });
  G.fixes = SQ.f.map((f) => ({ ...f, done: !!st.fixed[f.id], glow: 0, t: st.fixed[f.id] ? 1 : 0 }));
  G.keepsOut = []; // keepsakes lying on the ground waiting to be picked up
  for (const it of G.items) if (it.gone && it.keep && !SAVE.keeps[it.keep]) G.keepsOut.push({ keep: it.keep, x: it.x, y: it.y - 10, t: 1 });
  G.blooms = []; if (SAVE.done[SQ.id]) growBlooms(true);
  rowan.x = rowan.tx = SQ.start ? SQ.start[0] : 540; rowan.y = rowan.ty = SQ.start ? SQ.start[1] : 720; rowan.pose = 'idle';
  G.grade = G.gradeTo = progress() * 0.45 + 0.55;
  if (!SAVE.seen[SQ.id]) { SAVE.seen[SQ.id] = 1; say(SQ.intro); }
  save(); sfx('chime'); musicStart();
}
function progress() {
  if (!SQ) return 0; const n = G.items.length + G.fixes.length; const d = G.items.filter((i) => i.gone).length + G.fixes.filter((f) => f.done).length; return d / n;
}
function taskDone(t) {
  if (t.k === 'clear') return G.items.every((i) => i.gone);
  if (t.k === 'find') return G.items.some((i) => i.id === t.id && i.gone);
  if (t.k === 'fix') return t.id.split(',').every((id) => G.fixes.some((f) => f.id === id && f.done));
  return false;
}
function messAt(x, y) {
  // top-most mess under the point (front ones first)
  const live = G.items.filter((i) => !i.gone).sort((a, b) => b.y - a.y);
  for (const it of live) { const b = bounds(it.kind, it.x, it.y, it.s); const pad = 10; if (x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad) return it; }
  return null;
}
function fixAt(x, y) {
  for (const f of G.fixes) { if (f.done) continue; const b = bounds(f.b, f.x, f.y, f.s); if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return f; }
  return null;
}
function blockedFix(f) { // mess sitting on top of a mending job must go first
  const b = bounds(f.b, f.x, f.y, f.s);
  return G.items.some((i) => !i.gone && i.x > b.x0 - 20 && i.x < b.x1 + 20 && i.y > b.y0 + (b.y1 - b.y0) * 0.3 && i.y < b.y1 + 40);
}
function tapMess(it) {
  const def = MESS[it.kind];
  walkTo(it.x + (it.x > rowan.x ? -90 : 90), it.y + 12);
  if (it.helper) {
    if (!SAVE.friends[it.helper]) { sfx('nope'); it.wob = 0.5; toast(it.helper === 'badger' ? 'Too heavy! Someone strong could lift this...' : 'Too big to shift! Maybe some log-loving friends could help...'); return; }
    if (it.busy) return; it.busy = true; callHelper(it); return;
  }
  it.left--; it.wob = 1; sfx(def.snd); burst(it.x, it.y - 30, def.bits, 7); rowan.pose = 'tap'; rowan.poseT = 0.35;
  if (it.left <= 0) clearMess(it);
}
function clearMess(it) {
  const def = MESS[it.kind]; it.gone = true; it.fadeT = 0; sqState(SQ.id).cleared[it.key] = 1;
  sfx('pop'); puff(it.x, it.y, 6); burst(it.x, it.y - 30, def.bits, 10); petals(it.x, it.y - 40, 8, 40);
  for (const k in def.gives) flyRes(k, def.gives[k], it.x, it.y);
  if (it.keep && !SAVE.keeps[it.keep]) { G.keepsOut.push({ keep: it.keep, x: it.x, y: it.y - 10, t: 0 }); }
  if (it.friend && !SAVE.friends[it.friend]) { setTimeout(() => meetFriend(it.friend, it.x, it.y), 500); }
  G.gradeTo = progress() * 0.45 + 0.55; save(); checkTasks();
}
function tapFix(f) {
  walkTo(f.x + (f.x > rowan.x ? -120 : 120), f.y + 10);
  if (blockedFix(f)) { sfx('nope'); toast('Tidy around it first.'); f.glow = 0.6; return; }
  for (const k in f.cost) if ((SAVE.res[k] || 0) < f.cost[k]) { sfx('nope'); toast('You need ' + costText(f.cost) + ' to mend this.'); f.glow = 0.6; return; }
  for (const k in f.cost) SAVE.res[k] -= f.cost[k];
  f.done = true; f.t = 0; sqState(SQ.id).fixed[f.id] = 1; sfx('hammer'); setTimeout(() => sfx('fixed'), 450);
  rowan.pose = 'cheer'; rowan.poseT = 1; stars(f.x, f.y - 80, 10); petals(f.x, f.y - 60, 14, 70); puff(f.x, f.y, 8);
  G.gradeTo = progress() * 0.45 + 0.55; save(); checkTasks();
}
function costText(c) { return Object.keys(c).map((k) => c[k] + ' ' + RES_NAMES[k]).join(' and '); }
function checkTasks() {
  if (!SQ || SAVE.done[SQ.id]) return;
  if (SQ.tasks.every(taskDone)) {
    SAVE.done[SQ.id] = 1; save(); G.doneT = 0; sfx('cheer'); sfx('whoosh');
    growBlooms(false); rowan.pose = 'cheer'; rowan.poseT = 2.2;
    setTimeout(() => { G.banner = { text: SQ.name + ' is blooming!', t: 0 }; }, 400);
    setTimeout(() => say(STORY[SQ.id + 'done'] || []), 2600);
  }
}
function growBlooms(instant) {
  G.blooms = [];
  for (const b of SQ.bloom) for (let i = 0; i < b[2]; i++) G.blooms.push({ n: 'bloom' + (1 + Math.floor(Math.random() * 4)), x: b[0] + (i - (b[2] - 1) / 2) * 52 + rnd(-8, 8), y: b[1] + rnd(-10, 14) * (i % 2 ? 1 : -1), t: instant ? 1 : -rnd(0, 1.2), s: rnd(0.42, 0.52) });
}
function pickKeepsake(k) {
  SAVE.keeps[k.keep] = 1; G.keepsOut = G.keepsOut.filter((o) => o !== k); save(); sfx('keepsake'); stars(k.x, k.y - 30, 8);
  toast('Keepsake found: ' + KEEPSAKES[k.keep] + '!');
}

// ---------- helpers + friends ----------
function callHelper(it) {
  const from = it.x < SCENE_W / 2 ? -120 : SCENE_W + 120; const dir = from < 0 ? 1 : -1;
  const w = { kind: it.helper, x: from, y: it.y + 6, tx: it.x - dir * 30, state: 'in', it, dir, t: 0 };
  G.walkers.push(w); sfx(it.helper === 'badger' ? 'grunt' : 'squeak');
}
function updateWalkers(dt) {
  for (const w of G.walkers) {
    w.t += dt; const sp = 260;
    if (w.state === 'in') { const d = w.tx - w.x; w.x += Math.sign(d) * Math.min(Math.abs(d), sp * dt); if (Math.abs(d) < 2) { w.state = 'lift'; w.t = 0; sfx('grunt'); } }
    else if (w.state === 'lift') { if (w.t > 0.6) { w.state = 'out'; w.t = 0; w.dir = -w.dir; const it = w.it; it.carried = true; clearMess(it); it.fadeT = 1; } }
    else if (w.state === 'out') { w.x += w.dir * sp * dt; if (w.x < -200 || w.x > SCENE_W + 200) w.dead = true; }
  }
  G.walkers = G.walkers.filter((w) => !w.dead);
}
function drawWalker(w) {
  const bob = Math.abs(Math.sin(w.t * 10)) * 5; const flip = w.dir < 0;
  if (w.kind === 'badger') {
    if (w.state === 'in') drawSprite('badger_walk', w.x, w.y - bob, 0.36, { flip });
    else drawSprite('badger_lift', w.x, w.y - (w.state === 'out' ? bob : 0), 0.36, { flip });
  } else {
    if (w.state === 'in') drawSprite('beavers_wave', w.x, w.y - bob, 0.34, { flip });
    else drawSprite('beavers_log', w.x, w.y - (w.state === 'out' ? bob : 0), 0.4, { flip });
  }
}
function meetFriend(k, x, y) {
  SAVE.friends[k] = 1; save(); sfx('cheer'); hearts(x, y - 60, 6);
  G.dialog = { lines: [['friend', FRIENDS[k].line, k]], i: 0, t: 0, title: FRIENDS[k].name + ' joins you!' };
}

// ---------- Rowan ----------
function walkTo(x, y) { rowan.tx = clamp(x, 60, SCENE_W - 60); rowan.ty = clamp(y, 300, SCENE_H - 10); }
function updateRowan(dt) {
  const dx = rowan.tx - rowan.x, dy = rowan.ty - rowan.y; const d = Math.hypot(dx, dy); const sp = 330;
  if (d > 4) { rowan.x += dx / d * Math.min(d, sp * dt); rowan.y += dy / d * Math.min(d, sp * dt); rowan.step += dt * 9; if (Math.abs(dx) > 2) rowan.face = dx > 0 ? 1 : -1; rowan.walking = true; }
  else rowan.walking = false;
  if (rowan.poseT > 0) { rowan.poseT -= dt; if (rowan.poseT <= 0) rowan.pose = 'idle'; }
}
function drawRowan() {
  let n = 'rowan_idle', flip = false, bob = 0;
  if (rowan.pose === 'cheer') { n = 'rowan_cheer'; bob = Math.abs(Math.sin(G.t * 9)) * 10; }
  else if (rowan.pose === 'tap') { n = 'rowan_tap'; flip = rowan.face < 0; }
  else if (rowan.walking) { n = Math.floor(rowan.step) % 2 ? 'rowan_walk1' : 'rowan_walk2'; flip = rowan.face < 0; bob = Math.abs(Math.sin(rowan.step * Math.PI / 2)) * 4; }
  else { bob = Math.sin(G.t * 2.2) * 1.5; }
  shadow(rowan.x, rowan.y - 3, 64, 0.2);
  drawSprite(n, rowan.x, rowan.y - bob, 0.42, { flip, sy: 1 + Math.sin(G.t * 2.2) * 0.008 });
  if (SAVE.friends.hazel && G.scene === 'square' && !G.hint) drawSprite('hazel_sit', rowan.x + (flip ? 22 : -22), rowan.y - 62 - bob, 0.13, { flip });
}

// ---------- the hint (Hazel sniffs out a keepsake or the next job) ----------
function hint() {
  if (G.hint) return; let tgt = null;
  const ks = G.items.filter((i) => !i.gone && i.keep && !SAVE.keeps[i.keep]); if (ks.length) tgt = ks[0];
  if (!tgt && G.keepsOut.length) tgt = G.keepsOut[0];
  if (!tgt) { const live = G.items.filter((i) => !i.gone && (!i.helper || SAVE.friends[i.helper])); if (live.length) tgt = live[0]; }
  if (!tgt) { const f = G.fixes.find((f) => !f.done); if (f) tgt = f; }
  if (!tgt) { toast('Nothing left to find here!'); return; }
  G.hint = { x: rowan.x, y: rowan.y, tx: tgt.x, ty: tgt.y, t: 0 }; sfx('squeak');
}
function updateHint(dt) {
  const h = G.hint; if (!h) return; h.t += dt;
  if (h.t < 1.2) { const k = ease(h.t / 1.2); h.cx = lerp(h.x, h.tx, k); h.cy = lerp(h.y, h.ty, k); }
  else if (h.t < 3.4) { h.cx = h.tx; h.cy = h.ty; if (Math.random() < 0.12) stars(h.tx + rnd(-30, 30), h.ty - rnd(20, 60), 1); }
  else G.hint = null;
}

// ---------- dialog ----------
function say(lines) { if (!lines || !lines.length) return; G.dialog = { lines, i: 0, t: 0 }; }
function dialogNext() { const d = G.dialog; if (!d) return; if (d.t < 0.25) return; d.i++; d.t = 0; sfx('tick'); if (d.i >= d.lines.length) { G.dialog = null; if (d.then) d.then(); } }
function drawDialog() {
  const d = G.dialog; if (!d) return; const ln = d.lines[d.i]; if (!ln) return;
  ctx.save(); ctx.fillStyle = 'rgba(40,24,48,0.35)'; ctx.fillRect(0, 0, SCENE_W, SCENE_H); ctx.restore();
  const who = ln[0]; const portrait = who === 'gran' ? 'gran_wave' : who === 'rowan' ? 'rowan_cheer' : FRIEND_ART[ln[2]] || 'hazel_sit';
  const pk = who === 'friend' ? 0.5 : 0.6; const bob = Math.sin(G.t * 3) * 3;
  drawSprite(portrait, 190, SCENE_H - 20 + bob, pk);
  const x = 330, y = SCENE_H - 220, w = SCENE_W - 380, h = 180; panel(x, y, w, h, { plain: true });
  const name = d.title || (who === 'gran' ? 'Gran' : who === 'rowan' ? 'Rowan' : FRIENDS[ln[2]] ? FRIENDS[ln[2]].name : '');
  text(name, x + 34, y + 34, 26, { align: 'left', col: '#c24f3a', outline: false });
  const shown = ln[1].slice(0, Math.floor(d.t * 70)); const lines = wrap(ln[1], w - 70, 25);
  let left = shown.length; lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length + 1; text(part, x + 34, y + 76 + i * 33, 25, { align: 'left', col: '#4a2d40', outline: false, bold: false }); });
  if (d.t > 0.5) text(IS_PAD() ? 'A  ▸' : 'tap ▸', x + w - 50, y + h - 26, 18, { col: '#8a5a6a', outline: false });
}
const FRIEND_ART = { badger: 'badger_idle', beavers: 'beavers_wave', ducklings: 'duckling_walk', rabbit: 'rabbit_idle', hazel: 'hazel_sit' };
function toast(s) { G.toast = { s, t: 0 }; }

// ---------- the square screen ----------
function drawSquare(dt) {
  drawSprite(SQ.bg, SCENE_W / 2, SCENE_H, SCENE_W / IMG[SQ.bg].width);
  // the colour comes back as the square is tidied
  G.grade = lerp(G.grade, G.doneT >= 0 ? 1.05 : G.gradeTo, Math.min(1, dt * 2));
  const grey = clamp(1 - G.grade, 0, 0.5);
  if (grey > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = grey * 1.3; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, SCENE_W, SCENE_H); ctx.restore(); ctx.save(); ctx.globalAlpha = grey * 0.25; ctx.fillStyle = '#b9a6c9'; ctx.fillRect(0, 0, SCENE_W, SCENE_H); ctx.restore(); }
  // fog over the way on
  const fog = SQ.fog; G.fogT = G.doneT >= 0 ? Math.min(1, G.fogT + dt * 0.4) : G.fogT;
  if (G.fogT < 1) { ctx.save(); ctx.globalAlpha = 1 - G.fogT; for (let i = 0; i < 9; i++) { const a = G.t * 0.25 + i; const fx = fog[0] + Math.cos(a) * fog[2] * 0.4 + (i - 4) * fog[2] * 0.16, fy = fog[1] + Math.sin(a * 1.3) * fog[3] * 0.18; const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, fog[3] * 0.75); g.addColorStop(0, 'rgba(225,205,240,0.85)'); g.addColorStop(1, 'rgba(225,205,240,0)'); ctx.fillStyle = g; ctx.fillRect(fx - fog[3], fy - fog[3], fog[3] * 2, fog[3] * 2); } ctx.restore(); }
  // flowers that grow when it blooms
  for (const b of G.blooms) { b.t += dt; if (b.t <= 0) continue; const k = ease(b.t / 0.6); drawSprite(b.n, b.x, b.y, b.s * k * (1 + Math.sin(G.t * 2 + b.x) * 0.02)); }
  // everything stood on the ground, back to front
  const list = [];
  for (const f of G.fixes) list.push({ y: f.y - (f.under ? 1000 : 0), d: () => drawFix(f, dt) });
  for (const it of G.items) if (!it.gone || it.fadeT < 1) list.push({ y: it.y, d: () => drawMess(it, dt) });
  for (const k of G.keepsOut) list.push({ y: k.y, d: () => drawKeep(k, dt) });
  for (const w of G.walkers) list.push({ y: w.y + 1, d: () => drawWalker(w) });
  list.push({ y: rowan.y, d: drawRowan });
  list.sort((a, b) => a.y - b.y).forEach((o) => o.d());
  if (G.hint && G.hint.cx !== undefined) { const h = G.hint; drawSprite(h.t < 1.2 ? 'hazel_run' : 'hazel_sit', h.cx, h.cy + 4 - (h.t < 1.2 ? Math.abs(Math.sin(h.t * 14)) * 6 : 0), 0.16, { flip: h.tx < h.x }); }
  drawFx();
  for (const f of G.flyers) if (f.t >= 0 && f.cx !== undefined) drawSprite(f.kind === 'petal' ? 'ui_petal' : 'ui_' + f.kind, f.cx, f.cy + 14, f.kind === 'petal' ? 0.16 : 0.18);
  // HUD
  BTN = [];
  drawHud(); drawTasks();
  button('home', SCENE_W - 92, SCENE_H - 92, 72, 72, '', { round: true, icon: 'ui_home' });
  button('hint', SCENE_W - 176, SCENE_H - 92, 72, 72, '', { round: true, icon: 'ui_acorn' });
  if (SAVE.done[SQ.id]) { const nx = SAVE.cur + 1; if (nx < SQUARES.length) button('next', SCENE_W / 2 - 150, SCENE_H - 100, 300, 64, 'On to ' + SQUARES[nx].name.replace('The ', '') + ' ▸'); else button('homeBig', SCENE_W / 2 - 150, SCENE_H - 100, 300, 64, "Home to Gran's garden ▸"); }
  drawButtons();
}
function drawMess(it, dt) {
  if (it.gone) { it.fadeT = Math.min(1, (it.fadeT || 0) + dt * 4); if (it.carried) return; const k = 1 - it.fadeT; drawSprite(it.kind, it.x, it.y, it.s * (1 + it.fadeT * 0.25), { alpha: k, flip: it.flip }); return; }
  if (it.busy) { if (G.walkers.some((w) => w.it === it && w.state !== 'in')) return; }
  it.wob = Math.max(0, it.wob - dt * 3);
  const w = Math.sin(it.wob * 30) * it.wob * 0.08; const hov = G.hover && G.hover.item === it;
  const sq = 1 + (hov ? 0.05 : 0) + Math.sin(it.wob * 20) * it.wob * 0.06;
  shadow(it.x, it.y - 4, IMG[it.kind].width * it.s * 0.8, 0.16);
  if (hov) { ctx.save(); ctx.shadowColor = 'rgba(255,240,170,0.95)'; ctx.shadowBlur = 22; drawSprite(it.kind, it.x, it.y, it.s * sq, { rot: w, flip: it.flip, sx: 1 / sq * sq, sy: 1 }); ctx.restore(); }
  else drawSprite(it.kind, it.x, it.y, it.s, { rot: w, flip: it.flip, sy: sq });
  // a tiny tap sparkle so players know it can go
  const tw = (Math.sin(G.t * 3 + it.x * 0.05) + 1) / 2; if (!it.helper || SAVE.friends[it.helper]) { ctx.save(); ctx.globalAlpha = 0.35 + tw * 0.5; ctx.translate(it.x + 30, it.y - IMG[it.kind].height * it.s * 0.8); ctx.rotate(G.t); ctx.fillStyle = '#fff1a8'; starPath(7 + tw * 3); ctx.fill(); ctx.restore(); }
  else if (hov) text(it.helper === 'badger' ? 'needs a strong friend' : 'needs log-loving friends', it.x, it.y + 18, 16, {});
  if (it.left < it.taps && it.taps > 1) { for (let i = 0; i < it.taps; i++) { ctx.save(); ctx.fillStyle = i < it.left ? '#fff3cf' : 'rgba(61,35,64,0.4)'; ctx.strokeStyle = '#3d2340'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(it.x - (it.taps - 1) * 9 + i * 18, it.y + 14, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); } }
}
function drawFix(f, dt) {
  f.glow = Math.max(0, f.glow - dt); const hov = G.hover && G.hover.fix === f;
  if (f.done) {
    f.t = Math.min(1, f.t + dt * 2); const pop = 1 + Math.sin(f.t * Math.PI) * 0.12;
    shadow(f.x, f.y - 4, IMG[f.a].width * f.s * 0.8, 0.16); drawSprite(f.a, f.x, f.y, f.s * pop);
    if (f.t < 1) drawSprite(f.b, f.x, f.y, f.s, { alpha: 1 - f.t });
    if (f.a === 'fountain_f' && Math.random() < dt * 6) G.fx.push({ k: 'bit', x: f.x + rnd(-30, 30), y: f.y - 170 * f.s, vx: rnd(-30, 30), vy: rnd(-60, -20), g: 300, life: 0.6, t: 0, s: 3, rot: 0, vr: 0, col: '#cfeefe' });
    return;
  }
  shadow(f.x, f.y - 4, IMG[f.b].width * f.s * 0.8, 0.16);
  if (hov || f.glow > 0) { ctx.save(); ctx.shadowColor = f.glow > 0 ? 'rgba(255,140,120,0.9)' : 'rgba(255,240,170,0.95)'; ctx.shadowBlur = 24; drawSprite(f.b, f.x, f.y, f.s); ctx.restore(); }
  else drawSprite(f.b, f.x, f.y, f.s);
  if (!blockedFix(f)) {
    const b = bounds(f.b, f.x, f.y, f.s); const by = b.y0 - 26 + Math.sin(G.t * 3) * 3; const ok = Object.keys(f.cost).every((k) => (SAVE.res[k] || 0) >= f.cost[k]);
    const parts = Object.keys(f.cost); const bw = 60 + parts.length * 70;
    ctx.save(); ctx.fillStyle = ok ? 'rgba(255,246,216,0.95)' : 'rgba(235,222,210,0.9)'; roundBox(f.x - bw / 2, by - 22, bw, 44, 22); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = ok ? '#e2873a' : '#5b3a4c'; ctx.stroke(); ctx.restore();
    drawSprite('ui_hammer', f.x - bw / 2 + 28, by + 18, 0.14);
    parts.forEach((k, i) => { const px = f.x - bw / 2 + 64 + i * 70; drawSprite('ui_' + k, px, by + 16, 0.15); text(String(f.cost[k]), px + 30, by + 1, 22, { col: (SAVE.res[k] || 0) >= f.cost[k] ? '#fff6e0' : '#ffb9a8' }); });
  }
}
function drawKeep(k, dt) {
  k.t = Math.min(1, k.t + dt * 2); const hov = G.hover && G.hover.keep === k; const b = Math.sin(G.t * 4) * 5;
  ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(G.t * 5) * 0.2; const g = ctx.createRadialGradient(k.x, k.y - 30, 0, k.x, k.y - 30, 60); g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = g; ctx.fillRect(k.x - 60, k.y - 90, 120, 120); ctx.restore();
  drawSprite('keep_' + k.keep, k.x, k.y - 10 + b - (1 - ease(k.t)) * 60, 0.34 * (hov ? 1.15 : 1));
}
function drawTasks() {
  const x = SCENE_W - 400, y = 14, w = 386, h = 46 + SQ.tasks.length * 38; panel(x, y, w, h, { plain: true });
  text(SQ.name, x + w / 2, y + 26, 22, { col: '#c24f3a', outline: false });
  SQ.tasks.forEach((t, i) => {
    const d = taskDone(t); const yy = y + 62 + i * 38;
    ctx.save(); ctx.strokeStyle = '#5b3a4c'; ctx.lineWidth = 2.5; ctx.fillStyle = d ? '#9cc36a' : '#fff6e0'; roundBox(x + 18, yy - 12, 24, 24, 6); ctx.fill(); ctx.stroke();
    if (d) { ctx.strokeStyle = '#2f5a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 23, yy); ctx.lineTo(x + 29, yy + 6); ctx.lineTo(x + 38, yy - 7); ctx.stroke(); }
    ctx.restore(); text(t.t, x + 54, yy + 1, 19, { align: 'left', col: d ? '#7d8a5a' : '#4a2d40', outline: false });
  });
}
function bloomBurst() {
  if (SAVE.basket < BASKET_MAX) return; SAVE.basket = 0; sfx('burst'); G.shake = 0.3;
  const small = G.items.filter((i) => !i.gone && !i.helper).sort((a, b) => Math.hypot(a.x - rowan.x, a.y - rowan.y) - Math.hypot(b.x - rowan.x, b.y - rowan.y)).slice(0, 4);
  small.forEach((it, i) => setTimeout(() => { it.left = 0; clearMess(it); }, 150 + i * 220));
  petals(SCENE_W / 2, SCENE_H / 2, 60, 500); save();
}

// ---------- Gran's garden ----------
const LAWN = { x0: 60, x1: 1250, y0: 330, y1: 640 };
const PETS = [];
function enterGarden() {
  G.scene = 'garden'; G.fx = []; G.flyers = []; G.held = null; G.shop = false; rowan.x = rowan.tx = 560; rowan.y = rowan.ty = 420;
  PETS.length = 0;
  const homes = { badger: [300, 520], beavers: [900, 470], ducklings: [1080, 560], rabbit: [200, 420] };
  for (const k in homes) if (SAVE.friends[k]) PETS.push({ k, x: homes[k][0], y: homes[k][1], tx: homes[k][0], ty: homes[k][1], t: rnd(0, 3), wait: rnd(1, 4), face: 1, love: 0 });
  if (!SAVE.seen.start) { SAVE.seen.start = 1; say(STORY.start); }
  else if (SAVE.done.gate3 && !SAVE.seen.end) { SAVE.seen.end = 1; say(STORY.gate3done); }
  save(); sfx('chime'); musicStart();
}
function petArt(p) {
  const m = Math.hypot(p.tx - p.x, p.ty - p.y) > 3;
  if (p.k === 'badger') return p.sleep ? 'badger_sleep' : m ? 'badger_walk' : 'badger_idle';
  if (p.k === 'beavers') return 'beavers_wave';
  if (p.k === 'rabbit') return m ? 'rabbit_hop' : 'rabbit_idle';
  if (p.k === 'ducklings') return 'duckling_walk';
  return 'hazel_sit';
}
const PET_SCALE = { badger: 0.34, beavers: 0.32, rabbit: 0.33, ducklings: 0.2 };
function updatePets(dt) {
  for (const p of PETS) {
    p.t += dt; p.love = Math.max(0, p.love - dt);
    const d = Math.hypot(p.tx - p.x, p.ty - p.y);
    if (d > 3) { const sp = p.k === 'ducklings' ? 70 : 90; p.x += (p.tx - p.x) / d * sp * dt; p.y += (p.ty - p.y) / d * sp * dt; p.face = p.tx > p.x ? 1 : -1; }
    else { p.wait -= dt; if (p.wait < 0) { p.wait = rnd(2, 6); p.sleep = p.k === 'badger' && Math.random() < 0.35; if (!p.sleep) { p.tx = clamp(p.x + rnd(-220, 220), LAWN.x0 + 60, LAWN.x1 - 60); p.ty = clamp(p.y + rnd(-80, 80), LAWN.y0 + 40, LAWN.y1); if (p.k === 'ducklings') { p.tx = clamp(p.tx, 960, 1220); p.ty = clamp(p.ty, 520, 600); } } } }
  }
}
function drawPet(p) {
  const n = petArt(p); const m = Math.hypot(p.tx - p.x, p.ty - p.y) > 3; const bob = m ? Math.abs(Math.sin(p.t * 9)) * 4 : Math.sin(p.t * 2) * 1;
  const s = PET_SCALE[p.k] || 0.3; shadow(p.x, p.y - 3, IMG[n] ? IMG[n].width * s * 0.7 : 60, 0.18);
  if (p.k === 'ducklings') { for (let i = 0; i < 3; i++) drawSprite(n, p.x - i * 34 * p.face, p.y + (i % 2) * 6 - Math.abs(Math.sin(p.t * 8 + i)) * 3, s, { flip: p.face < 0 }); return; }
  drawSprite(n, p.x, p.y - bob, s * (1 + p.love * 0.1), { flip: p.face < 0 });
  if (p.sleep && !m && Math.random() < 0.01) popText('z', p.x + 30, p.y - 70, '#e8dcff');
}
function petAt(x, y) { for (const p of PETS) { const s = PET_SCALE[p.k] || 0.3; const b = bounds(petArt(p), p.x, p.y, s); if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return p; } return null; }
function decorAt(x, y) { for (let i = SAVE.decor.length - 1; i >= 0; i--) { const d = SAVE.decor[i]; const b = bounds(d.n, d.x, d.y, DSCALE(d.n)); if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return d; } return null; }
const DEC_H = { dec_appletree: 230, dec_arch: 175, dec_swing: 190, dec_veg: 82, dec_flowerbed: 78, dec_bench: 88, dec_fence: 72, dec_lantern: 150, dec_pot: 72, dec_birdhouse: 135, dec_birdbath: 92, dec_beehive: 105 };
const DSCALE = (n) => (IMG[n] ? (DEC_H[n] || 90) / IMG[n].height : 0.4);
function drawGarden(dt) {
  drawSprite('bg_garden', SCENE_W / 2, SCENE_H, SCENE_W / IMG.bg_garden.width);
  const list = [];
  for (const d of SAVE.decor) if (d !== G.held) list.push({ y: d.y, d: () => { const hov = G.hover && G.hover.decor === d; shadow(d.x, d.y - 3, IMG[d.n] ? IMG[d.n].width * DSCALE(d.n) * 0.8 : 60, 0.16); if (hov) { ctx.save(); ctx.shadowColor = 'rgba(255,240,170,0.95)'; ctx.shadowBlur = 20; drawSprite(d.n, d.x, d.y, DSCALE(d.n)); ctx.restore(); } else drawSprite(d.n, d.x, d.y, DSCALE(d.n)); } });
  for (const p of PETS) list.push({ y: p.y, d: () => drawPet(p) });
  list.push({ y: 300, d: () => drawSprite(G.granCheer > 0 ? 'gran_clap' : 'gran_idle', 470, 300, 0.34) });
  list.push({ y: rowan.y, d: drawRowan });
  if (SAVE.friends.hazel) list.push({ y: 312, d: () => drawSprite('hazel_sit', 560, 312, 0.13) });
  list.sort((a, b) => a.y - b.y).forEach((o) => o.d());
  G.granCheer = Math.max(0, (G.granCheer || 0) - dt);
  if (G.held) { const d = G.held; const ok = canPlace(d.x, d.y); ctx.save(); ctx.globalAlpha = 0.85; if (!ok) ctx.filter = 'grayscale(0.6)'; shadow(d.x, d.y - 3, IMG[d.n] ? IMG[d.n].width * DSCALE(d.n) * 0.8 : 60, ok ? 0.25 : 0.1); drawSprite(d.n, d.x, d.y - 10 + Math.sin(G.t * 6) * 3, DSCALE(d.n)); ctx.restore(); text(ok ? (IS_PAD() ? 'A to place' : 'tap to place') : 'not here', d.x, d.y + 24, 18, {}); }
  drawFx();
  BTN = [];
  drawHud();
  if (!G.shop) {
    button('map', SCENE_W - 300, SCENE_H - 96, 130, 72, 'Map');
    button('shop', SCENE_W - 160, SCENE_H - 96, 140, 72, 'Decorate');
    button('album', 20, SCENE_H - 96, 130, 72, 'Album');
    button('menu', SCENE_W - 92, 20, 72, 72, '', { round: true, icon: 'ui_gear' });
    if (G.held) button('putaway', SCENE_W / 2 - 110, SCENE_H - 90, 220, 60, 'Put it away', { small: true });
  } else drawShop();
  drawButtons();
}
function canPlace(x, y) {
  if (x < LAWN.x0 || x > LAWN.x1 || y < LAWN.y0 || y > LAWN.y1) return false;
  if (Math.hypot(x - 1135, (y - 555) * 1.6) < 150) return false; // the pond
  return true;
}
function drawShop() {
  const x = 40, y = SCENE_H - 236, w = SCENE_W - 80, h = 220; panel(x, y, w, h, { plain: true, fill: '#f2dfba' });
  text('Decorate the garden', x + 30, y + 26, 22, { align: 'left', col: '#c24f3a', outline: false });
  const per = 6; const page = G.shopPage || 0; const items = DECOR.slice(page * per, page * per + per);
  items.forEach((it, i) => {
    const bx = x + 70 + i * ((w - 140) / per), by = y + 48, bw = (w - 140) / per - 14, bh = 160; const afford = Object.keys(it[2]).every((k) => (SAVE.res[k] || 0) >= it[2][k]);
    BTN.push({ id: 'buy:' + (page * per + i), x: bx, y: by, w: bw, h: bh, hidden: true });
    const hov = G.hover && G.hover.btn === 'buy:' + (page * per + i);
    ctx.save(); ctx.fillStyle = hov ? '#fff6dc' : 'rgba(255,248,230,0.7)'; roundBox(bx, by, bw, bh, 16); ctx.fill(); ctx.lineWidth = hov ? 4 : 2; ctx.strokeStyle = hov ? '#e2873a' : '#a27c62'; ctx.stroke(); ctx.restore();
    const im = IMG[it[0]]; if (im) { const k = Math.min((bw - 30) / im.width, 88 / im.height); ctx.save(); if (!afford) ctx.globalAlpha = 0.5; ctx.drawImage(im, bx + bw / 2 - im.width * k / 2, by + 98 - im.height * k, im.width * k, im.height * k); ctx.restore(); }
    text(it[1], bx + bw / 2, by + 116, 16, { col: '#4a2d40', outline: false });
    const ks = Object.keys(it[2]); ks.forEach((k, j) => { const px = bx + bw / 2 - (ks.length - 1) * 30 + j * 60; drawSprite('ui_' + k, px - 12, by + 156, 0.15); text(String(it[2][k]), px + 12, by + 140, 17, { col: (SAVE.res[k] || 0) >= it[2][k] ? '#4a2d40' : '#c24f3a', outline: false }); });
  });
  button('shopPrev', x + 12, y + 100, 46, 60, '◂', { small: true, off: page === 0 });
  button('shopNext', x + w - 58, y + 100, 46, 60, '▸', { small: true, off: (page + 1) * per >= DECOR.length });
  button('shopClose', x + w - 70, y - 26, 60, 60, '✕', { round: true });
}
function buy(i) {
  const it = DECOR[i]; for (const k in it[2]) if ((SAVE.res[k] || 0) < it[2][k]) { sfx('nope'); toast('You need ' + costText(it[2]) + '. Tidy more of the city to earn them!'); return; }
  for (const k in it[2]) SAVE.res[k] -= it[2][k];
  const d = { n: it[0], x: G.cur.x, y: clamp(G.cur.y, LAWN.y0, LAWN.y1), isNew: true }; G.held = d; G.shop = false; sfx('pickup'); save();
  if (!IS_PAD()) { d.x = SCENE_W / 2; d.y = 500; }
}
function place() {
  const d = G.held; if (!d || !canPlace(d.x, d.y)) { sfx('nope'); return; }
  if (!SAVE.decor.includes(d)) SAVE.decor.push(d); delete d.isNew; G.held = null; sfx('place'); petals(d.x, d.y - 30, 10, 40); stars(d.x, d.y - 40, 5); G.granCheer = 1.2; save();
  if (SAVE.friends.rabbit) { const r = PETS.find((p) => p.k === 'rabbit'); if (r) { r.tx = clamp(d.x - 70, LAWN.x0 + 60, LAWN.x1 - 60); r.ty = d.y + 10; r.wait = 4; } }
}
function putAway() { const d = G.held; if (!d) return; const it = DECOR.find((x) => x[0] === d.n); for (const k in it[2]) SAVE.res[k] += it[2][k]; SAVE.decor = SAVE.decor.filter((x) => x !== d); G.held = null; sfx('pickup'); save(); }

// ---------- map ----------
const MAP_NODES = [[600, 610], [690, 505], [620, 420]]; // the Old Gate's three squares on the painted map
function enterMap() { G.scene = 'map'; sfx('chime'); }
function drawMap() {
  drawSprite('bg_map', SCENE_W / 2, SCENE_H, SCENE_W / IMG.bg_map.width);
  BTN = [];
  SQUARES.forEach((s, i) => {
    const open = i === 0 || SAVE.done[SQUARES[i - 1].id]; const done = SAVE.done[s.id]; const [x, y] = MAP_NODES[i];
    BTN.push({ id: 'sq:' + i, x: x - 50, y: y - 50, w: 100, h: 100, hidden: true, off: !open });
    const hov = G.hover && G.hover.btn === 'sq:' + i; const b = hov ? 1.15 : 1 + (open && !done ? Math.sin(G.t * 4) * 0.05 : 0);
    ctx.save(); ctx.translate(x, y); ctx.scale(b, b);
    ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fillStyle = done ? '#9cc36a' : open ? '#f6e6c4' : '#a99aa6'; ctx.shadowColor = 'rgba(40,20,40,0.5)'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 5; ctx.strokeStyle = hov ? '#e2873a' : '#5b3a4c'; ctx.stroke();
    if (done) drawSprite('bloom1', 0, 16, 0.3); else text(String(i + 1), 0, 2, 32, { col: open ? '#5b3a4c' : '#e8e0ea', outline: false });
    ctx.restore();
    if (hov || (open && !done)) { panel(x - 120, y + 44, 240, 44, { plain: true }); text(s.name, x, y + 67, 19, { col: '#4a2d40', outline: false }); }
  });
  text('The Old Gate', 640, 40, 34, {});
  drawSprite('sage_idle', 1180, SCENE_H - 10, 0.36);
  panel(890, SCENE_H - 150, 230, 100, { plain: true }); const l = wrap(mapLine(), 200, 17); l.forEach((s, i) => text(s, 1005, SCENE_H - 120 + i * 22, 17, { col: '#4a2d40', outline: false, bold: false }));
  button('back', 20, SCENE_H - 96, 200, 72, '◂ Garden');
  drawButtons();
}
function mapLine() { if (SAVE.done.gate3) return 'The Market is next, but the fog there is still thick. Soon!'; return 'Old Sage says: the Old Gate first. Tap a glowing square.'; }

// ---------- album ----------
function drawAlbum() {
  drawSprite('bg_garden', SCENE_W / 2, SCENE_H, SCENE_W / IMG.bg_garden.width);
  ctx.save(); ctx.fillStyle = 'rgba(40,24,48,0.45)'; ctx.fillRect(0, 0, SCENE_W, SCENE_H); ctx.restore();
  panel(140, 40, SCENE_W - 280, SCENE_H - 80, { plain: true, fill: '#f4e2bf' });
  text('Keepsake album', SCENE_W / 2, 90, 34, { col: '#c24f3a', outline: false });
  const n = KEEP_ORDER.filter((k) => SAVE.keeps[k]).length; text(n + ' of 9 found', SCENE_W / 2, 128, 20, { col: '#7a5a6a', outline: false, bold: false });
  KEEP_ORDER.forEach((k, i) => {
    const cx = 330 + (i % 5) * 165, cy = 270 + Math.floor(i / 5) * 230; const got = SAVE.keeps[k];
    ctx.save(); ctx.fillStyle = got ? '#fff6dc' : 'rgba(120,90,90,0.15)'; roundBox(cx - 70, cy - 80, 140, 170, 16); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#a27c62'; ctx.stroke(); ctx.restore();
    if (got) { drawSprite('keep_' + k, cx, cy + 28, Math.min(0.62, 100 / IMG['keep_' + k].height)); const l = wrap(KEEPSAKES[k], 130, 14); l.forEach((s, j) => text(s, cx, cy + 50 + j * 17, 14, { col: '#4a2d40', outline: false })); }
    else text('?', cx, cy, 48, { col: '#b9a08e', outline: false });
  });
  BTN = []; button('back', SCENE_W / 2 - 100, SCENE_H - 110, 200, 60, '◂ Back'); drawButtons();
}

// ---------- title ----------
function drawTitle() {
  if (window.FSB) FSB.menu(); // full screen button, top right, while the title shows
  const tb = IMG.bg_title ? 'bg_title' : 'bg_garden'; drawSprite(tb, SCENE_W / 2, SCENE_H, SCENE_W / IMG[tb].width);
  if (!IMG.bg_title) { text('Halvane in Bloom', SCENE_W / 2, 200, 72, {}); }
  BTN = [];
  const a = 1 + Math.sin(G.t * 3) * 0.04; ctx.save(); ctx.translate(SCENE_W * 0.68, SCENE_H - 72); ctx.scale(a, a); panel(-150, -36, 300, 72, { plain: true }); text(IS_PAD() ? 'Press A to begin' : 'Tap to begin', 0, 1, 32, { col: '#5b3a4c', outline: false }); ctx.restore();
  if (Math.random() < 0.15) petals(rnd(0, SCENE_W), -10, 1, 5);
  drawFx();
}

// Played from the Trocadero Arcade website (phil526.github.io): the settings menu then offers
// "Back to arcade", which opens the arcade's home page. Hidden on the Claude link and elsewhere (?arcade shows it anywhere).
const ARCADE = /^(phil526\.github\.io|(www\.)?trocaderoarcade\.com)$/.test(location.hostname) || new URLSearchParams(location.search).has('arcade');
const goToArcade = () => { setTimeout(() => { location.href = (/trocaderoarcade\.com$/.test(location.hostname) ? location.origin + '/' : 'https://www.trocaderoarcade.com/'); }, 200); };
// ---------- menu (sound, music, start again) ----------
function openMenu() { G.menu = { sel: 0 }; sfx('tick'); }
function drawMenu() {
  ctx.save(); ctx.fillStyle = 'rgba(40,24,48,0.5)'; ctx.fillRect(0, 0, SCENE_W, SCENE_H); ctx.restore();
  panel(SCENE_W / 2 - 220, 150, 440, ARCADE ? 500 : 420, { plain: true }); text('Settings', SCENE_W / 2, 200, 30, { col: '#c24f3a', outline: false });
  BTN = [];
  button('snd', SCENE_W / 2 - 160, 240, 320, 64, 'Sound: ' + (SAVE.sound ? 'On' : 'Off'));
  button('mus', SCENE_W / 2 - 160, 320, 320, 64, 'Music: ' + (SAVE.music ? 'On' : 'Off'));
  button('reset', SCENE_W / 2 - 160, 400, 320, 64, G.menu.confirm ? 'Sure? Tap again' : 'Start again');
  button('close', SCENE_W / 2 - 160, 480, 320, 64, 'Carry on');
  if (ARCADE) button('arcade', SCENE_W / 2 - 160, 560, 320, 64, 'Back to arcade');
  drawButtons();
}

// ---------- input ----------
const PAD = { used: false, prev: {}, ax: 0, ay: 0, last: 0 };
const IS_PAD = () => PAD.used && performance.now() - PAD.last < 20000;
function targets() { // everything the pad cursor can snap to
  const t = BTN.filter((b) => !b.off).map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, r: Math.max(b.w, b.h) / 2 }));
  if (G.dialog || G.menu) return t;
  if (G.scene === 'square') {
    for (const it of G.items) if (!it.gone) { const b = bounds(it.kind, it.x, it.y, it.s); t.push({ x: it.x, y: (b.y0 + b.y1) / 2, r: 50 }); }
    for (const f of G.fixes) if (!f.done) { const b = bounds(f.b, f.x, f.y, f.s); t.push({ x: f.x, y: (b.y0 + b.y1) / 2, r: 60 }); }
    for (const k of G.keepsOut) t.push({ x: k.x, y: k.y - 30, r: 40 });
    t.push({ x: HUD.petal.x, y: HUD.petal.y + 20, r: 50 });
  } else if (G.scene === 'garden' && !G.shop && !G.held) {
    for (const d of SAVE.decor) t.push({ x: d.x, y: d.y - 40, r: 50 }); for (const p of PETS) t.push({ x: p.x, y: p.y - 40, r: 40 });
    t.push({ x: 470, y: 230, r: 60 });
  }
  return t;
}
function updateHover() {
  const c = G.cur; G.hover = null;
  for (const b of BTN) if (!b.off && c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) { G.hover = { btn: b.id }; return; }
  if (G.dialog || G.menu) return;
  if (G.scene === 'square') {
    const k = G.keepsOut.find((o) => Math.hypot(o.x - c.x, o.y - 30 - c.y) < 50); if (k) { G.hover = { keep: k }; return; }
    const it = messAt(c.x, c.y); if (it) { G.hover = { item: it }; return; }
    const f = fixAt(c.x, c.y); if (f) { G.hover = { fix: f }; return; }
    if (Math.hypot(c.x - HUD.petal.x, c.y - HUD.petal.y - 20) < 60) G.hover = { basket: 1 };
  } else if (G.scene === 'garden' && !G.shop && !G.held) {
    const p = petAt(c.x, c.y); if (p) { G.hover = { pet: p }; return; }
    const d = decorAt(c.x, c.y); if (d) { G.hover = { decor: d }; return; }
    if (c.x > 400 && c.x < 540 && c.y > 150 && c.y < 310) G.hover = { gran: 1 };
  }
}
function act() { // a tap, a click or A at the cursor
  audioInit(); updateHover(); const h = G.hover;
  if (G.scene === 'title') { sfx('chime'); enterGarden(); return; }
  if (G.menu) { if (h && h.btn) menuBtn(h.btn); return; }   // the settings menu sits on top of any dialog, so it takes the tap first
  if (G.dialog) { const d = G.dialog; if (d.t < 0.5 * d.lines[d.i][1].length / 70) { d.t = 99; return; } dialogNext(); return; }
  if (h && h.btn) return pressBtn(h.btn);
  if (G.scene === 'square') {
    if (h && h.keep) return pickKeepsake(h.keep);
    if (h && h.item) return tapMess(h.item);
    if (h && h.fix) return tapFix(h.fix);
    if (h && h.basket) { if (SAVE.basket >= BASKET_MAX) bloomBurst(); else toast('Fill the basket with petals for a bloom burst!'); return; }
    walkTo(G.cur.x, G.cur.y); sfx('step');
  } else if (G.scene === 'garden') {
    if (G.held) return place();
    if (h && h.pet) { const p = h.pet; p.love = 1; p.sleep = false; hearts(p.x, p.y - 70, 3); sfx(p.k === 'ducklings' ? 'quack' : p.k === 'badger' ? 'grunt' : 'squeak'); return; }
    if (h && h.decor) { G.held = h.decor; sfx('pickup'); return; }
    if (h && h.gran) { G.granCheer = 1; sfx('tick'); say([['gran', granLine()]]); return; }
    walkTo(G.cur.x, G.cur.y);
  }
}
function granLine() {
  if (!SAVE.done.gate1) return 'Off you go to the Old Gate, love. Tap Map to find the way!';
  if (!SAVE.done.gate3) return 'Lovely work! Spend your seeds and wood on the garden, then tap Map for the next square.';
  return 'The Old Gate is blooming because of you. I am so proud of you, Rowan.';
}
function pressBtn(id) {
  sfx('tick');
  if (id === 'home' || id === 'homeBig') return enterGarden();
  if (id === 'hint') return hint();
  if (id === 'next') return enterSquare(SAVE.cur + 1);
  if (id === 'map') return enterMap();
  if (id === 'shop') { G.shop = true; G.shopPage = 0; return; }
  if (id === 'shopClose') { G.shop = false; return; }
  if (id === 'shopPrev') { G.shopPage = Math.max(0, (G.shopPage || 0) - 1); return; }
  if (id === 'shopNext') { G.shopPage = Math.min(1, (G.shopPage || 0) + 1); return; }
  if (id.startsWith('buy:')) return buy(+id.slice(4));
  if (id === 'putaway') return putAway();
  if (id === 'album') { G.scene = 'album'; return; }
  if (id === 'menu') return openMenu();
  if (id === 'back') { if (G.scene === 'album' || G.scene === 'map') enterGarden(); return; }
  if (id.startsWith('sq:')) return enterSquare(+id.slice(3));
}
function menuBtn(id) {
  sfx('tick');
  if (id === 'snd') { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); }
  else if (id === 'mus') { SAVE.music = !SAVE.music; setMusic(SAVE.music); }
  else if (id === 'reset') { if (G.menu.confirm) { SAVE = newSave(); save(); G.menu = null; G.scene = 'title'; return; } G.menu.confirm = true; return; }
  else if (id === 'close') G.menu = null;
  else if (id === 'arcade') { goToArcade(); return; }
  save();
}
function back() {
  sfx('tick');
  if (G.dialog) return dialogNext();
  if (G.menu) { G.menu = null; return; }
  if (G.scene === 'garden') { if (G.shop) G.shop = false; else if (G.held) { if (G.held.isNew) putAway(); else G.held = null; } else openMenu(); return; }
  if (G.scene === 'square' || G.scene === 'map' || G.scene === 'album') return enterGarden();
}
// pointer
let down = null;
cv.addEventListener('pointerdown', (e) => {
  audioInit(); const p = toScene(e.clientX, e.clientY); G.cur.x = p.x; G.cur.y = p.y; G.cur.show = false; PAD.used = false;
  down = { x: p.x, y: p.y, t: performance.now() };
  if (G.scene === 'garden' && !G.held && !G.shop && !G.dialog && !G.menu) { updateHover(); if (G.hover && G.hover.decor) { G.held = G.hover.decor; G.dragging = true; sfx('pickup'); down.drag = true; } }
});
cv.addEventListener('pointermove', (e) => { const p = toScene(e.clientX, e.clientY); G.cur.x = p.x; G.cur.y = p.y; if (e.pointerType === 'mouse') G.cur.show = false; if (G.held) { G.held.x = p.x; G.held.y = p.y; } });
cv.addEventListener('pointerup', (e) => {
  const p = toScene(e.clientX, e.clientY); G.cur.x = p.x; G.cur.y = p.y;
  if (down && down.drag) { G.dragging = false; if (G.held) { if (canPlace(p.x, p.y)) place(); else { sfx('nope'); } } down = null; return; }
  if (G.held && G.scene === 'garden') { G.held.x = p.x; G.held.y = p.y; }
  act(); down = null;
});
// keys (also Edge's Gamepad* keys on Xbox)
const KEYS = {};
try { if ('gamepadInputEmulation' in navigator) navigator.gamepadInputEmulation = 'gamepad'; } catch (e) { /* not Edge */ }
window.addEventListener('keydown', (e) => {
  audioInit(); const k = e.code && e.code !== 'Unidentified' ? e.code : e.key; const key = e.key;
  if (/^Gamepad/.test(key) || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(key)) e.preventDefault();
  if (KEYS[k]) return; KEYS[k] = true;
  const pad = (n) => { PAD.used = true; PAD.last = performance.now(); G.cur.show = true; return n; };
  if (key === 'GamepadA' || k === 'Space' || k === 'Enter') { pad(); act(); }
  else if (key === 'GamepadB' || k === 'Escape' || k === 'Backspace') { pad(); back(); }
  else if (key === 'GamepadY' || k === 'KeyH') { pad(); if (G.scene === 'square') hint(); }
  else if (key === 'GamepadX' || k === 'KeyB') { pad(); if (G.scene === 'square') bloomBurst(); else if (G.scene === 'garden' && !G.held) { G.shop = !G.shop; G.shopPage = 0; } }
  else if (key === 'GamepadMenu' || k === 'KeyP') { pad(); G.menu ? (G.menu = null) : openMenu(); }
  else if (k === 'KeyM') { SAVE.sound = !SAVE.sound; setMuted(!SAVE.sound); save(); }
  else if (/Up$|KeyW/.test(k) || key === 'GamepadDPadUp') { pad(); jump(0, -1); }
  else if (/Down$|KeyS/.test(k) || key === 'GamepadDPadDown') { pad(); jump(0, 1); }
  else if (/Left$|KeyA/.test(k) || key === 'GamepadDPadLeft') { pad(); jump(-1, 0); }
  else if (/Right$|KeyD/.test(k) || key === 'GamepadDPadRight') { pad(); jump(1, 0); }
  else if (key === 'GamepadLeftShoulder' || k === 'KeyQ') { pad(); if (G.shop) pressBtn('shopPrev'); }
  else if (key === 'GamepadRightShoulder' || k === 'KeyE') { pad(); if (G.shop) pressBtn('shopNext'); }
});
window.addEventListener('keyup', (e) => { const k = e.code && e.code !== 'Unidentified' ? e.code : e.key; KEYS[k] = false; });
if (IS_XBOX) { try { history.pushState({ hb: 1 }, ''); window.addEventListener('popstate', () => { try { history.pushState({ hb: 1 }, ''); } catch (e) {} back(); }); } catch (e) { /* framed */ } }
function jump(dx, dy) { // move the cursor to the nearest thing in that direction
  const c = G.cur; let best = null, bd = 1e9;
  for (const t of targets()) { const vx = t.x - c.x, vy = t.y - c.y; const along = vx * dx + vy * dy; if (along < 12) continue; const side = Math.abs(vx * dy - vy * dx); const d = along + side * 2.2; if (d < bd) { bd = d; best = t; } }
  if (best) { c.x = best.x; c.y = best.y; sfx('tick'); }
  if (G.held) { G.held.x = clamp(c.x + dx * (best ? 0 : 40), 0, SCENE_W); G.held.y = clamp(c.y + dy * (best ? 0 : 40), 0, SCENE_H); c.x = G.held.x; c.y = G.held.y; }
}
function pollPad(dt) {
  const pads = navigator.getGamepads ? (globalThis.TrocaderoPad?.read() ?? navigator.getGamepads()) : []; let p = null; for (const q of pads) if (q && q.connected) { p = q; break; }
  if (!p) return;
  const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
  const map = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, start: 9, up: 12, down: 13, left: 14, right: 15 };
  for (const n in map) {
    const v = b(map[n]);
    if (v && !PAD.prev[n]) {
      audioInit(); PAD.used = true; PAD.last = performance.now(); G.cur.show = true;
      if (n === 'a') act(); else if (n === 'b') back(); else if (n === 'y') { if (G.scene === 'square') hint(); }
      else if (n === 'x') { if (G.scene === 'square') bloomBurst(); else if (G.scene === 'garden' && !G.held) { G.shop = !G.shop; G.shopPage = 0; } }
      else if (n === 'start') { G.menu ? (G.menu = null) : openMenu(); }
      else if (n === 'lb') { if (G.shop) pressBtn('shopPrev'); } else if (n === 'rb') { if (G.shop) pressBtn('shopNext'); }
      else jump(n === 'left' ? -1 : n === 'right' ? 1 : 0, n === 'up' ? -1 : n === 'down' ? 1 : 0);
    }
    PAD.prev[n] = v;
  }
  const ax = Math.abs(p.axes[0]) > 0.18 ? p.axes[0] : 0, ay = Math.abs(p.axes[1]) > 0.18 ? p.axes[1] : 0;
  if (ax || ay) {
    PAD.used = true; PAD.last = performance.now(); G.cur.show = true; G.cur.moving = 0.25;
    G.cur.x = clamp(G.cur.x + ax * 620 * dt, 0, SCENE_W); G.cur.y = clamp(G.cur.y + ay * 620 * dt, 0, SCENE_H);
    if (G.held) { G.held.x = G.cur.x; G.held.y = G.cur.y; }
  } else if (G.cur.moving > 0) {
    G.cur.moving -= dt; if (G.cur.moving <= 0 && !G.held) { // settle on the nearest thing
      let best = null, bd = 120; for (const t of targets()) { const d = Math.hypot(t.x - G.cur.x, t.y - G.cur.y); if (d < bd) { bd = d; best = t; } }
      if (best) { G.cur.snap = best; }
    }
  }
  if (G.cur.snap) { G.cur.x = lerp(G.cur.x, G.cur.snap.x, Math.min(1, dt * 12)); G.cur.y = lerp(G.cur.y, G.cur.snap.y, Math.min(1, dt * 12)); if (Math.hypot(G.cur.x - G.cur.snap.x, G.cur.y - G.cur.snap.y) < 1 || ax || ay) G.cur.snap = null; }
}
function drawCursor() {
  if (!G.cur.show) return; const c = G.cur; ctx.save(); ctx.translate(c.x, c.y);
  if (IMG.ui_paw) { const s = 0.24 * (1 + Math.sin(G.t * 6) * 0.05); ctx.drawImage(IMG.ui_paw, -IMG.ui_paw.width * s / 2, -IMG.ui_paw.height * s / 2, IMG.ui_paw.width * s, IMG.ui_paw.height * s); }
  else { ctx.fillStyle = 'rgba(255,240,170,0.9)'; ctx.strokeStyle = '#3d2340'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function drawXboxHelp() {
  if (!IS_XBOX || PAD.used) return; panel(SCENE_W / 2 - 330, 14, 660, 70, { plain: true });
  text('On Xbox: hold the Menu button, choose "Use game controls"', SCENE_W / 2, 38, 18, { col: '#4a2d40', outline: false });
  text('Hold View for full screen. The pointer works too.', SCENE_W / 2, 64, 16, { col: '#7a5a6a', outline: false, bold: false });
}

// ---------- film grain ----------
let GRAIN = null;
function makeGrain() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; } g.putImageData(d, 0, 0); GRAIN = c; }
function drawGrain() {
  if (!GRAIN) makeGrain(); ctx.save(); ctx.globalCompositeOperation = 'overlay'; const ox = Math.floor(Math.random() * 256), oy = Math.floor(Math.random() * 256);
  ctx.translate(-ox, -oy); const p = ctx.createPattern(GRAIN, 'repeat'); ctx.fillStyle = p; ctx.fillRect(0, 0, SCENE_W + 256, SCENE_H + 256); ctx.restore();
  const g = ctx.createRadialGradient(SCENE_W / 2, SCENE_H / 2, SCENE_H * 0.45, SCENE_W / 2, SCENE_H / 2, SCENE_H * 1.05); g.addColorStop(0, 'rgba(40,20,50,0)'); g.addColorStop(1, 'rgba(40,20,50,0.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  pollPad(dt); musicTick(dt);
  if (G.dialog) G.dialog.t += dt;
  if (G.toast) { G.toast.t += dt; if (G.toast.t > 2.8) G.toast = null; }
  if (G.banner) { G.banner.t += dt; if (G.banner.t > 3) G.banner = null; }
  if (G.doneT >= 0) G.doneT += dt;
  updateRowan(dt); updateFx(dt); updateWalkers(dt); updateHint(dt); if (G.scene === 'garden') updatePets(dt);
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); ctx.fillStyle = '#2c2133'; ctx.fillRect(0, 0, V.w, V.h);
  const sh = G.shake > 0 ? (G.shake -= dt, G.shake * 8) : 0;
  ctx.setTransform(V.dpr * V.s, 0, 0, V.dpr * V.s, V.dpr * (V.ox + rnd(-sh, sh)), V.dpr * (V.oy + rnd(-sh, sh)));
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SCENE_W, SCENE_H); ctx.clip();
  if (G.scene === 'title') drawTitle();
  else if (G.scene === 'square') drawSquare(dt);
  else if (G.scene === 'garden') drawGarden(dt);
  else if (G.scene === 'map') drawMap();
  else if (G.scene === 'album') drawAlbum();
  if (G.banner) { const k = ease(G.banner.t / 0.4) * (G.banner.t > 2.6 ? 1 - (G.banner.t - 2.6) / 0.4 : 1); ctx.save(); ctx.globalAlpha = clamp(k, 0, 1); panel(SCENE_W / 2 - 300, 230, 600, 100, { plain: true }); text(G.banner.text, SCENE_W / 2, 280, 34, { col: '#c24f3a', outline: false }); ctx.restore(); }
  if (G.toast) { const a = clamp(Math.min(G.toast.t * 5, (2.8 - G.toast.t) * 3), 0, 1); ctx.save(); ctx.globalAlpha = a; const w = Math.min(900, wrap(G.toast.s, 2000, 21)[0].length * 11 + 60); panel(SCENE_W / 2 - w / 2, SCENE_H - 180, w, 56, { plain: true }); text(G.toast.s, SCENE_W / 2, SCENE_H - 151, 21, { col: '#4a2d40', outline: false }); ctx.restore(); }
  drawDialog();
  if (G.menu) drawMenu();
  updateHover(); drawCursor(); drawXboxHelp();
  drawGrain();
  ctx.restore();
  requestAnimationFrame(frame);
}

// ---------- start ----------
function loadAll() {
  const list = window.HB_SPRITES || {}; const names = Object.keys(list); let n = 0;
  return new Promise((res) => {
    if (!names.length) res();
    names.forEach((k) => { const im = new Image(); im.onload = im.onerror = () => { if (im.width) IMG[k] = im; if (++n === names.length) res(); }; im.src = list[k]; });
  });
}
resize();
loadAll().then(() => {
  document.getElementById('boot').remove(); G.scene = 'title';
  const q = location.search; // test hooks: ?square=1 ?garden ?map
  const m = q.match(/square=(\d)/); if (m) enterSquare(+m[1] - 1); else if (/garden/.test(q)) enterGarden(); else if (/[?&]map/.test(q)) enterMap();
  requestAnimationFrame(frame);
});
window.__hb = { G, SAVE: () => SAVE, act, enterSquare, enterGarden, enterMap, tapMess, tapFix, rowan };
