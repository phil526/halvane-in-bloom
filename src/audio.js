// HALVANE IN BLOOM - sound. Everything is made in Web Audio: soft plucks, bells, leafy rustles, animal squeaks,
// the shared arcade menu tick + three-bell chime, and a gentle music-box tune that wanders on a pentatonic scale.
'use strict';
const AU = { ctx: null, muted: false, musicOn: true, noise: null, musT: 0, musStep: 0 };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = new AC(); AU.ctx = ctx;
  AU.master = ctx.createGain(); AU.master.gain.value = AU.muted ? 0 : 0.9; AU.master.connect(ctx.destination);
  AU.sfx = ctx.createGain(); AU.sfx.gain.value = 0.8; AU.sfx.connect(AU.master);
  AU.mus = ctx.createGain(); AU.mus.gain.value = AU.musicOn ? 0.32 : 0; AU.mus.connect(AU.master);
  // a little room so it all sounds soft
  const verb = ctx.createConvolver(); const len = ctx.sampleRate * 1.6; const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  verb.buffer = ir; AU.verb = ctx.createGain(); AU.verb.gain.value = 0.28; AU.verb.connect(verb); verb.connect(AU.master);
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; AU.noise = nb;
  if (ctx.state === 'suspended') ctx.resume();
}
function setMuted(m) { AU.muted = m; if (AU.master) AU.master.gain.value = m ? 0 : 0.9; }
function setMusic(on) { AU.musicOn = on; if (AU.mus) AU.mus.gain.value = on ? 0.32 : 0; }
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
function out(dest, wet) { const g = AU.ctx.createGain(); g.connect(dest || AU.sfx); if (wet) { const w = AU.ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(AU.verb); } return g; }
function tone(f, dur, o) {
  o = o || {}; const ctx = AU.ctx; const t = ctx.currentTime + (o.delay || 0);
  const osc = ctx.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
  const g = out(o.dest, o.wet === undefined ? 0.5 : o.wet); const v = o.gain || 0.25;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let src = osc; if (o.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; osc.connect(f2); src = f2; }
  src.connect(g); osc.start(t); osc.stop(t + dur + 0.05);
}
function bell(f, delay, gain, dest) { tone(f, 1.3, { delay, gain, dest, att: 0.002 }); tone(f * 2.76, 0.45, { delay, gain: gain * 0.3, dest }); tone(f * 5.4, 0.15, { delay, gain: gain * 0.12, dest }); }
function pluck(f, delay, gain, dest) { tone(f, 0.9, { delay, gain, dest, type: 'triangle', lp: 2400, att: 0.003 }); tone(f * 2, 0.35, { delay, gain: gain * 0.25, dest, att: 0.002 }); }
function noise(dur, o) {
  o = o || {}; const ctx = AU.ctx; const t = ctx.currentTime + (o.delay || 0);
  const s = ctx.createBufferSource(); s.buffer = AU.noise; s.playbackRate.value = o.rate || 1;
  const f = ctx.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 2500, t); if (o.fto) f.frequency.exponentialRampToValueAtTime(o.fto, t + dur); f.Q.value = o.q || 0.8;
  const g = out(null, o.wet || 0.2); const v = o.gain || 0.2; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
const PENTA = [0, 2, 4, 7, 9];
const lastPlay = {};
function sfx(name) {
  if (!AU.ctx || AU.muted) return; const now = performance.now(); if (lastPlay[name] && now - lastPlay[name] < 40) return; lastPlay[name] = now;
  const r = (a, b) => a + Math.random() * (b - a);
  switch (name) {
    case 'tick': tone(1320, 0.05, { type: 'square', gain: 0.06, lp: 3000, wet: 0.1 }); break; // arcade menu tick
    case 'chime': bell(midi(84), 0, 0.16); bell(midi(88), 0.09, 0.14); bell(midi(91), 0.18, 0.13); break; // three-bell chime
    case 'rustle': noise(0.22, { f: r(1800, 3200), q: 0.6, gain: 0.16 }); noise(0.12, { f: 5000, q: 1, gain: 0.05, delay: 0.05 }); break;
    case 'pop': tone(r(520, 640), 0.18, { to: r(900, 1100), glide: 0.08, gain: 0.2, wet: 0.3 }); noise(0.25, { f: 3000, fto: 900, gain: 0.08 }); break;
    case 'petal': { const b = 72 + PENTA[Math.floor(Math.random() * 5)]; bell(midi(b), 0, 0.07); break; }
    case 'thunk': tone(r(140, 170), 0.2, { type: 'triangle', to: 90, gain: 0.25, wet: 0.1 }); noise(0.1, { f: 800, gain: 0.12 }); break;
    case 'hammer': for (let i = 0; i < 3; i++) { tone(r(700, 760), 0.08, { type: 'square', gain: 0.05, lp: 1800, delay: i * 0.16 }); noise(0.06, { f: 2500, gain: 0.08, delay: i * 0.16 }); } break;
    case 'fixed': [0, 4, 7, 12].forEach((n, i) => pluck(midi(67 + n), i * 0.08, 0.16)); bell(midi(91), 0.34, 0.1); break;
    case 'cheer': [0, 2, 4, 7, 9, 12, 16].forEach((n, i) => bell(midi(72 + n), i * 0.07, 0.09)); break;
    case 'keepsake': bell(midi(88), 0, 0.12); bell(midi(95), 0.12, 0.1); bell(midi(100), 0.24, 0.08); break;
    case 'squeak': tone(r(1100, 1500), 0.14, { to: r(1700, 2200), gain: 0.08, type: 'sine' }); break;
    case 'quack': tone(r(520, 600), 0.12, { type: 'sawtooth', lp: 1200, to: 420, gain: 0.08 }); break;
    case 'grunt': tone(r(150, 180), 0.25, { type: 'sawtooth', lp: 600, to: 120, gain: 0.12 }); break;
    case 'nope': tone(330, 0.15, { type: 'triangle', gain: 0.1 }); tone(262, 0.2, { type: 'triangle', gain: 0.1, delay: 0.12 }); break;
    case 'place': tone(220, 0.12, { type: 'triangle', gain: 0.18, to: 180 }); pluck(midi(76), 0.05, 0.1); break;
    case 'pickup': tone(440, 0.1, { to: 660, gain: 0.1 }); break;
    case 'whoosh': noise(0.7, { f: 400, fto: 2500, q: 0.5, gain: 0.12, att: 0.2 }); break;
    case 'burst': for (let i = 0; i < 10; i++) bell(midi(76 + PENTA[i % 5] + (i > 4 ? 12 : 0)), i * 0.05, 0.06); noise(1, { f: 600, fto: 4000, gain: 0.1, att: 0.3 }); break;
    case 'step': noise(0.05, { f: 1200, gain: 0.03, wet: 0 }); break;
  }
}
// ---- the music box ----
// Two gentle voices: a slow bass on the root and fifth, and a music-box melody that wanders the pentatonic scale.
const MUS = { on: false, key: 60, bar: 0 };
const CHORDS = [[0, 7], [9, 4], [5, 0], [7, 2]];
function musicStart() { MUS.on = true; }
function musicTick(dt) {
  if (!AU.ctx || !MUS.on || !AU.musicOn || AU.muted) return;
  AU.musT -= dt; if (AU.musT > 0) return;
  const beat = 0.42; AU.musT += beat; const s = AU.musStep++;
  const ch = CHORDS[Math.floor(s / 8) % 4];
  if (s % 8 === 0) { pluck(midi(MUS.key - 24 + ch[0]), 0, 0.1, AU.mus); }
  if (s % 8 === 4) { pluck(midi(MUS.key - 12 + ch[1]), 0, 0.06, AU.mus); }
  if (Math.random() < (s % 2 === 0 ? 0.7 : 0.25)) {
    MUS.m = (MUS.m === undefined ? 2 : MUS.m) + (Math.floor(Math.random() * 3) - 1); MUS.m = Math.max(0, Math.min(9, MUS.m));
    const n = MUS.key + 12 + PENTA[MUS.m % 5] + (MUS.m >= 5 ? 12 : 0) + ch[0] % 12 * 0;
    bell(midi(n), 0, 0.045, AU.mus);
  }
}
