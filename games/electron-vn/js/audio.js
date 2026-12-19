/* ELECTRON : 인간에게 닿기까지 — js/audio.js
   합성음(임시): 음원 파일 없이 WebAudio로 배경음 18가지·효과음 14가지를 만든다.
   assets/audio/bgm/이름.mp3 · assets/audio/sfx/이름.mp3 가 있으면(tools/scan_assets.mjs가 찾아 줌) 그 파일을 대신 쓴다.
   첫 클릭(또는 키) 뒤에만 소리가 난다 — 브라우저 규칙.
   목소리(2026-12-18): assets/audio/voice/<줄 번호>.mp3 가 있으면 그 줄이 뜰 때 재생한다(녹음 파일, 일레븐랩스). 목소리가 나오는 동안 배경음을 줄인다. */
(function () {
'use strict';
var AC = null, master, bgmBus, sfxBus, rev, vol = { bgm: 0.6, sfx: 0.8, voice: 0.9 }, cur = null, timer = 0, want = null, files = { bgm: {}, sfx: {} }, fileBgm = null, nbuf = null;
var READY = (window.ELECTRON_READY && window.ELECTRON_READY.audio) || {};
files.bgm = READY.bgm || {}; files.sfx = READY.sfx || {};
/* 목소리 목록: { base:'assets/audio/voice/', ext:'.mp3', ms:{줄 번호: 길이(ms)}, url:{줄 번호: data 주소(한 파일 판)} } */
var VO = READY.voice || {}, voEl = null, voId = null, voEnd = null, voTimer = 0, voTok = 0, voDuck = false, voUnlocked = false, voLog = { played: 0, errors: [], blocked: 0, last: null };
var DUCK = 0.3, voUnduck = 0, SILENT = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
function clamp01(v) { return Math.max(0, Math.min(1, v)); }

function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
function noise() { if (nbuf) return nbuf; var len = AC.sampleRate * 2; nbuf = AC.createBuffer(1, len, AC.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return nbuf; }
function impulse(sec) { var len = Math.floor(AC.sampleRate * sec), b = AC.createBuffer(2, len, AC.sampleRate); for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } return b; }
function init() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); voUnlock(); return true; }
  var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return false;
  try {
    AC = new Ctx(); master = AC.createGain(); master.gain.value = 0.9;
    var comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; master.connect(comp); comp.connect(AC.destination);
    bgmBus = AC.createGain(); sfxBus = AC.createGain(); bgmBus.connect(master); sfxBus.connect(master);
    rev = AC.createConvolver(); rev.buffer = impulse(2.8); var rg = AC.createGain(); rg.gain.value = 0.5; rev.connect(rg); rg.connect(bgmBus);
    applyVol(); if (!timer) timer = setInterval(schedule, 90);
    if (want !== null) { var w = want; want = null; bgm(w); }
    voUnlock(); return true;
  } catch (e) { AC = null; voUnlock(); return false; }
}
function applyVol() { var k = voDuck ? DUCK : 1; if (voEl) voEl.volume = clamp01(vol.voice); if (fileBgm) fileBgm.volume = clamp01(vol.bgm * k); if (!AC) return; bgmBus.gain.setTargetAtTime(vol.bgm * 0.9 * k, AC.currentTime, voDuck ? 0.07 : 0.45); sfxBus.gain.setTargetAtTime(vol.sfx, AC.currentTime, 0.05); }
function setVol(v) { if (v.bgm != null) vol.bgm = v.bgm; if (v.sfx != null) vol.sfx = v.sfx; if (v.voice != null) { vol.voice = v.voice; if (vol.voice <= 0.001) voiceStop(); } applyVol(); }

/* ── 악기 ── */
function envGain(dest, t, a, peak, d, hold) { var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); if (hold) g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + (hold || 0) + d); g.connect(dest); return g; }
function osc(type, f, t, stop, dest, det) { var o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(dest); o.start(t); o.stop(stop); return o; }
function pad(song, notes, t, dur, v, dark) {
  var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = dark ? 520 : 1100; lp.Q.value = 0.4; var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.35); g.gain.setValueAtTime(v, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.9); lp.connect(g); g.connect(song.out);
  notes.forEach(function (n) { osc('sawtooth', midi(n), t, t + dur + 1, lp, -7); osc('sawtooth', midi(n), t, t + dur + 1, lp, 7); osc('sine', midi(n - 12), t, t + dur + 1, lp); });
}
function piano(song, n, t, v) { var g = envGain(song.out, t, 0.006, v, 1.7); osc('triangle', midi(n), t, t + 1.9, g); var g2 = envGain(song.out, t, 0.004, v * 0.35, 0.7); osc('sine', midi(n + 12), t, t + 0.9, g2); }
function pluck(song, n, t, v) { var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.28); var g = envGain(song.out, t, 0.004, v, 0.34); lp.connect(g); osc('square', midi(n), t, t + 0.4, lp, 4); osc('triangle', midi(n), t, t + 0.4, lp, -4); }
function bell(song, n, t, v) { var g = envGain(song.out, t, 0.004, v, 2.4); osc('sine', midi(n), t, t + 2.6, g); var g2 = envGain(song.out, t, 0.004, v * 0.4, 1.2); osc('sine', midi(n) * 2.76, t, t + 1.4, g2); }
function bass(song, n, t, dur, v) { var g = envGain(song.dry, t, 0.012, v, dur * 0.9, dur * 0.25); osc('sine', midi(n), t, t + dur * 1.3 + 0.1, g); var g2 = envGain(song.dry, t, 0.012, v * 0.25, dur * 0.7); osc('triangle', midi(n + 12), t, t + dur + 0.1, g2); }
function kick(dest, t, v) { var g = envGain(dest, t, 0.003, v, 0.22); var o = AC.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(g); o.start(t); o.stop(t + 0.3); }
function hat(dest, t, v) { var s = AC.createBufferSource(); s.buffer = noise(); var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; var g = envGain(dest, t, 0.002, v, 0.05); s.connect(hp); hp.connect(g); s.start(t, Math.random()); s.stop(t + 0.08); }
var VOICE = { piano: piano, pluck: pluck, bell: bell };

/* ── 곡(분위기) 18가지 ── 화음: [으뜸음에서 반음 수, 종류] · 8분음표 8칸이 한 마디 */
var CH = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6] };
var _ = null;
var SONGS = {
  main: { bpm: 84, key: 60, prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']], pad: 0.05, arp: { v: 'piano', pat: [0, 2, 1, 2, 3, 2, 1, 2], vol: 0.12 }, bass: { steps: [0, 4], vol: 0.11 }, bellOn: 0.04 },
  mystic: { bpm: 56, key: 62, prog: [[0, 'sus2'], [10, 'maj'], [0, 'min7'], [5, 'sus2']], pad: 0.07, arp: { v: 'bell', pat: [0, _, _, 2, _, _, 1, _], oct: 12, vol: 0.06 }, rev: 0.6 },
  rise: { bpm: 96, key: 57, prog: [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']], pad: 0.045, arp: { v: 'pluck', pat: [0, 1, 2, 1, 0, 1, 2, 3], vol: 0.07 }, bass: { steps: [0, 2, 4, 6], vol: 0.10 }, kicks: [0, 2], kv: 0.09 },
  adventure: { bpm: 112, key: 62, prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']], pad: 0.035, arp: { v: 'pluck', pat: [0, 2, 1, 2, 3, 2, 1, 2], oct: 12, vol: 0.07 }, bass: { steps: [0, 3, 4, 6], vol: 0.10 }, kicks: [0, 2], kv: 0.08, hats: [1, 3, 5, 7], hv: 0.02 },
  deep: { bpm: 50, key: 48, prog: [[0, 'sus2'], [0, 'min'], [10, 'sus2'], [0, 'sus4']], pad: 0.09, dark: 1, bass: { steps: [0], vol: 0.12, oct: 1, long: 1 }, arp: { v: 'bell', pat: [_, _, _, _, 0, _, _, _], vol: 0.04 }, rev: 0.6 },
  calm: { bpm: 66, key: 65, prog: [[0, 'maj7'], [7, 'maj'], [9, 'min7'], [5, 'maj']], pad: 0.06, arp: { v: 'piano', pat: [0, _, 2, _, 1, _, 2, _], vol: 0.09 }, bass: { steps: [0], vol: 0.07, long: 1 } },
  tension: { bpm: 118, key: 52, prog: [[0, 'min'], [0, 'min'], [8, 'maj'], [7, 'min']], pad: 0.045, dark: 1, arp: { v: 'pluck', pat: [0, _, 0, 3, _, 0, 2, _], vol: 0.06 }, bass: { steps: [0, 1, 2, 3, 4, 5, 6, 7], vol: 0.085 }, kicks: [0, 2], kv: 0.09, hats: [1, 3, 5, 7], hv: 0.016 },
  uneasy: { bpm: 68, key: 60, prog: [[0, 'dim'], [1, 'maj'], [0, 'min'], [6, 'maj']], pad: 0.06, dark: 1, arp: { v: 'bell', pat: [_, 0, _, _, 2, _, _, 1], vol: 0.045 }, rev: 0.6 },
  alarm: { bpm: 138, key: 50, prog: [[0, 'min'], [1, 'maj'], [0, 'min'], [10, 'min']], pad: 0.035, dark: 1, arp: { v: 'pluck', pat: [0, _, 2, _, 0, _, 3, _], oct: 12, vol: 0.075 }, bass: { steps: [0, 1, 2, 3, 4, 5, 6, 7], vol: 0.095 }, kicks: [0, 1, 2, 3], kv: 0.10, hats: [1, 3, 5, 7], hv: 0.025 },
  warm: { bpm: 72, key: 67, prog: [[0, 'maj7'], [9, 'min7'], [5, 'maj7'], [7, 'sus4']], pad: 0.06, arp: { v: 'piano', pat: [0, 1, 2, 3, 2, 1, _, _], vol: 0.10 }, bass: { steps: [0], vol: 0.08, long: 1 } },
  triumph: { bpm: 120, key: 60, prog: [[0, 'maj'], [5, 'maj'], [9, 'min'], [7, 'maj']], pad: 0.05, arp: { v: 'pluck', pat: [0, 1, 2, 3, 2, 1, 2, 3], oct: 12, vol: 0.08 }, bass: { steps: [0, 3, 4, 6], vol: 0.11 }, kicks: [0, 2], kv: 0.10, hats: [0, 1, 2, 3, 4, 5, 6, 7], hv: 0.018, bellOn: 0.05 },
  daily: { bpm: 104, key: 67, prog: [[0, 'maj'], [5, 'maj'], [0, 'maj'], [7, 'maj']], pad: 0.03, arp: { v: 'pluck', pat: [0, _, 2, 1, _, 2, 0, _], vol: 0.075 }, bass: { steps: [0, 4], vol: 0.09 }, hats: [1, 3, 5, 7], hv: 0.016 },
  pulse: { bpm: 60, key: 57, prog: [[0, 'sus2'], [5, 'sus2'], [0, 'sus2'], [7, 'sus4']], pad: 0.065, arp: { v: 'bell', pat: [_, _, 2, _, _, _, 1, _], vol: 0.045 }, kicks: [0, 1, 2, 3], kv: 0.085, bass: { steps: [0], vol: 0.07, long: 1 } },
  dark: { bpm: 48, key: 47, prog: [[0, 'min'], [8, 'maj'], [0, 'min'], [6, 'dim']], pad: 0.075, dark: 1, arp: { v: 'piano', pat: [0, _, _, _, _, 1, _, _], oct: -12, vol: 0.08 }, bass: { steps: [0], vol: 0.11, long: 1 }, wind: 0.02, rev: 0.6 },
  heartbeat: { bpm: 66, key: 50, prog: [[0, 'min'], [0, 'min'], [8, 'maj'], [0, 'min']], pad: 0.04, dark: 1, kicks: [0, 0.34, 1, 1.34, 2, 2.34, 3, 3.34], kv: 0.11, arp: { v: 'bell', pat: [_, _, _, _, _, _, 2, _], vol: 0.03 } },
  piano: { bpm: 60, key: 57, prog: [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']], pad: 0.025, arp: { v: 'piano', pat: [0, 1, 2, 3, 2, 1, 2, 1], vol: 0.13 }, bass: { steps: [0], vol: 0.06, long: 1 }, rev: 0.55 },
  swell: { bpm: 76, key: 65, prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']], pad: 0.08, arp: { v: 'piano', pat: [0, 2, 1, 2, 3, 2, 1, 2], vol: 0.12 }, bass: { steps: [0, 4], vol: 0.11 }, kicks: [0], kv: 0.06, bellOn: 0.05, rev: 0.55 },
  cookie: { bpm: 96, key: 64, prog: [[0, 'maj7'], [2, 'maj'], [0, 'maj7'], [9, 'min7']], pad: 0.04, arp: { v: 'pluck', pat: [0, 2, 3, 2, 1, 2, 3, _], oct: 12, vol: 0.07 }, bass: { steps: [0, 5], vol: 0.09 }, hats: [1, 3, 5, 7], hv: 0.016 }
};
function chordOf(S, bar) { var p = S.prog[bar % S.prog.length], c = CH[p[1]] || CH.maj; return c.map(function (x) { return S.key + p[0] + x; }); }
function playStep(song, s, t) {
  var S = song.S, sd = 60 / S.bpm / 2, bar = Math.floor(s / 8), st = s % 8, ch = chordOf(S, bar), j = function () { return 0.85 + Math.random() * 0.3; };
  if (st === 0) {
    if (S.pad) pad(song, ch, t, sd * 8, S.pad, S.dark);
    if (S.kicks) S.kicks.forEach(function (b) { kick(song.dry, t + b * sd * 2, S.kv * (b % 1 ? 0.7 : 1)); });
    if (S.bellOn && bar % 2 === 0) bell(song, ch[ch.length - 1] + 12, t, S.bellOn);
    if (S.wind) { var n = AC.createBufferSource(); n.buffer = noise(); n.loop = true; var bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(300, t); bp.frequency.linearRampToValueAtTime(700, t + sd * 4); bp.frequency.linearRampToValueAtTime(260, t + sd * 8); var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(S.wind, t + sd * 4); g.gain.linearRampToValueAtTime(0.0001, t + sd * 8.5); n.connect(bp); bp.connect(g); g.connect(song.out); n.start(t); n.stop(t + sd * 9); }
  }
  if (S.arp) { var idx = S.arp.pat[st]; if (idx != null) VOICE[S.arp.v](song, ch[idx % ch.length] + 12 * Math.floor(idx / ch.length) + (S.arp.oct || 0), t, S.arp.vol * j()); }
  if (S.bass && S.bass.steps.indexOf(st) >= 0) bass(song, ch[0] - 12 * (S.bass.oct || 1) - 12, t, S.bass.long ? sd * 7 : sd * 0.9, S.bass.vol);
  if (S.hats && S.hats.indexOf(st) >= 0) hat(song.dry, t, S.hv * j());
}
function schedule() { if (!AC || !cur || cur.stopped) return; var sd = 60 / cur.S.bpm / 2; if (cur.next < AC.currentTime - 0.5) cur.next = AC.currentTime + 0.05; while (cur.next < AC.currentTime + 0.3) { playStep(cur, cur.step, cur.next); cur.next += sd; cur.step++; } }
function stopCur(fade) {
  if (fileBgm) { var a = fileBgm; fileBgm = null; var v0 = a.volume, n = 0, iv = setInterval(function () { n++; a.volume = Math.max(0, v0 * (1 - n / 8)); if (n >= 8) { clearInterval(iv); a.pause(); } }, (fade || 0.01) * 125); }
  if (!cur) return; var c = cur; cur = null; c.stopped = true; if (!AC) return;
  var t = AC.currentTime; fade = fade == null ? 0.9 : fade; try { c.wg.gain.setTargetAtTime(0, t, Math.max(0.02, fade / 3)); } catch (e) {} c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.03, fade));
  setTimeout(function () { try { c.g.disconnect(); } catch (e) {} }, (fade + 3.2) * 1000);
}
/* 배경음: 이름 | 0(즉시 정지) */
function bgm(name) {
  if (!name) { want = null; stopCur(0.06); bgm.cur = null; return; }
  if (bgm.cur === name && (cur || fileBgm)) return; bgm.cur = name;
  if (files.bgm[name]) { stopCur(0.6); try { fileBgm = new Audio(files.bgm[name]); fileBgm.loop = true; fileBgm.volume = clamp01(vol.bgm * (voDuck ? DUCK : 1)); var p = fileBgm.play(); if (p && p.catch) p.catch(function () {}); return; } catch (e) { fileBgm = null; } }
  if (!AC) { want = name; return; }
  var S = SONGS[name]; stopCur(0.9); if (!S) return;
  var g = AC.createGain(); g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.linearRampToValueAtTime(1, AC.currentTime + 1.2); g.connect(bgmBus);
  // 악기 → out → g(마른 소리) / out → wg → 잔향. 곡이 바뀌면 g와 wg를 함께 줄인다.
  var out = AC.createGain(); out.connect(g); var wg = AC.createGain(); wg.gain.value = S.rev || 0.38; out.connect(wg); wg.connect(rev);
  cur = { name: name, S: S, g: g, out: out, dry: g, wg: wg, step: 0, next: AC.currentTime + 0.12, stopped: false };
}

/* ── 효과음 14가지 ── */
function nz(t, dur, type, f0, f1, peak, a, q) { var s = AC.createBufferSource(); s.buffer = noise(); s.loop = true; var fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); if (q) fl.Q.value = q; var g = envGain(sfxBus, t, a || 0.004, peak, dur); s.connect(fl); fl.connect(g); s.start(t, Math.random() * 1.5); s.stop(t + dur + (a || 0) + 0.1); return g; }
function tn(t, dur, type, f0, f1, peak, a) { var g = envGain(sfxBus, t, a || 0.004, peak, dur); var o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); o.start(t); o.stop(t + dur + (a || 0) + 0.1); return o; }
var SFX = {
  click: function (t) { nz(t, 0.02, 'bandpass', 2600, 0, 0.5, 0.001, 2); tn(t, 0.03, 'square', 1700, 900, 0.10); nz(t + 0.07, 0.03, 'bandpass', 1800, 0, 0.35, 0.001, 2); },
  trip: function (t) { nz(t, 0.09, 'lowpass', 2400, 400, 0.9, 0.001); tn(t, 0.24, 'sine', 110, 44, 0.9); nz(t + 0.075, 0.07, 'bandpass', 1300, 0, 0.5, 0.001, 1.5); tn(t + 0.07, 0.18, 'triangle', 220, 90, 0.25); },
  thud: function (t) { tn(t, 0.42, 'sine', 84, 36, 1.0); nz(t, 0.16, 'lowpass', 500, 120, 0.6, 0.002); },
  blast: function (t) { nz(t, 1.9, 'lowpass', 3600, 160, 1.0, 0.004); tn(t, 1.3, 'sine', 64, 26, 1.0); nz(t, 0.12, 'highpass', 2500, 0, 0.6, 0.001); for (var i = 0; i < 9; i++) nz(t + 0.25 + Math.random() * 1.3, 0.03, 'bandpass', 1500 + Math.random() * 3000, 0, 0.25, 0.001, 3); },
  thunder: function (t) { nz(t, 0.08, 'highpass', 1800, 0, 0.8, 0.001); nz(t + 0.03, 2.9, 'lowpass', 900, 110, 1.0, 0.03); tn(t + 0.03, 1.8, 'sine', 55, 30, 0.7); for (var i = 0; i < 5; i++) nz(t + 0.5 + Math.random() * 1.6, 0.35, 'lowpass', 300, 120, 0.4, 0.05); },
  zap: function (t) { tn(t, 0.2, 'sawtooth', 2600, 180, 0.35); nz(t, 0.13, 'highpass', 3000, 0, 0.5, 0.001); },
  spark: function (t) { nz(t, 0.025, 'highpass', 3200, 0, 0.8, 0.001); nz(t + 0.05, 0.02, 'highpass', 4200, 0, 0.6, 0.001); tn(t, 0.07, 'sawtooth', 1800, 500, 0.18); },
  crackle: function (t) { for (var i = 0; i < 30; i++) { var tt = t + Math.random() * 1.15; nz(tt, 0.012 + Math.random() * 0.03, 'bandpass', 1800 + Math.random() * 4500, 0, 0.25 + Math.random() * 0.5, 0.001, 4); } nz(t, 1.2, 'bandpass', 5200, 0, 0.07, 0.05, 1); },
  rumble: function (t) { nz(t, 2.2, 'lowpass', 150, 90, 1.0, 0.5); var o = tn(t, 2.2, 'sine', 44, 38, 0.8, 0.45); var l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 9; lg.gain.value = 6; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 3); },
  hum: function (t) { [[120, 0.5], [240, 0.22], [360, 0.10], [60, 0.12]].forEach(function (p) { var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p[1], t + 0.5); g.gain.setValueAtTime(p[1], t + 1.6); g.gain.linearRampToValueAtTime(0.0001, t + 2.7); g.connect(sfxBus); osc('sine', p[0], t, t + 2.8, g); }); },
  alarm: function (t) { for (var i = 0; i < 4; i++) { var g = AC.createGain(), tt = t + i * 0.19; g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.22, tt + 0.008); g.gain.setValueAtTime(0.22, tt + 0.09); g.gain.linearRampToValueAtTime(0.0001, tt + 0.11); var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800; lp.connect(g); g.connect(sfxBus); osc('square', 1960, tt, tt + 0.13, lp); } },
  engine: function (t) { var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.25); g.gain.setValueAtTime(0.5, t + 1.5); g.gain.linearRampToValueAtTime(0.0001, t + 2.1); lp.connect(g); g.connect(sfxBus); var o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(40, t); o.frequency.linearRampToValueAtTime(78, t + 1.3); var am = AC.createGain(); am.gain.value = 0.6; o.connect(am); am.connect(lp); var l = AC.createOscillator(), lg2 = AC.createGain(); l.type = 'square'; l.frequency.setValueAtTime(9, t); l.frequency.linearRampToValueAtTime(26, t + 1.3); lg2.gain.value = 0.4; l.connect(lg2); lg2.connect(am.gain); o.start(t); l.start(t); o.stop(t + 2.2); l.stop(t + 2.2); nz(t, 2.0, 'lowpass', 300, 200, 0.35, 0.2); },
  spin: function (t) { var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 1.5); var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.26, t + 0.9); g.gain.setValueAtTime(0.26, t + 1.7); g.gain.linearRampToValueAtTime(0.0001, t + 2.3); lp.connect(g); g.connect(sfxBus); [1, 2.01].forEach(function (m) { var o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70 * m, t); o.frequency.exponentialRampToValueAtTime(520 * m, t + 1.6); o.connect(lp); o.start(t); o.stop(t + 2.4); }); nz(t, 2.1, 'bandpass', 900, 2400, 0.16, 0.6, 1.5); },
  off: function (t) { tn(t, 0.55, 'sine', 320, 38, 0.5); nz(t, 0.03, 'bandpass', 2000, 0, 0.4, 0.001, 2); nz(t + 0.02, 0.5, 'lowpass', 900, 100, 0.2, 0.01); },
  tick: function (t) { tn(t, 0.05, 'sine', 880, 660, 0.12); },
  ok: function (t) { tn(t, 0.12, 'sine', 660, 0, 0.14); tn(t + 0.09, 0.2, 'sine', 990, 0, 0.14); },
  no: function (t) { tn(t, 0.16, 'triangle', 300, 220, 0.16); }
};
function sfx(name) {
  if (!name) return;
  if (files.sfx[name]) { try { var a = new Audio(files.sfx[name]); a.volume = Math.max(0, Math.min(1, vol.sfx)); var p = a.play(); if (p && p.catch) p.catch(function () {}); return; } catch (e) {} }
  if (!AC || AC.state !== 'running' || !SFX[name]) return;
  try { SFX[name](AC.currentTime + 0.01); } catch (e) {}
}
/* ── 목소리 ── 한 개의 소리 칸(Audio)을 줄마다 바꿔 끼워 쓴다: 폰은 사람이 한 번 누른 뒤에야 소리가 열리는데, 같은 칸은 그 뒤로 계속 열려 있다(자동 진행에서도 재생됨) */
/* 묶음(2026-12-19): 짧은 줄 여러 개를 묶음 파일(assets/audio/voice/pack-N.js)에 data 주소로 담아 둔다 — 페이지에 올릴 수 있는 파일 수(512개)를 넘지 않게. 묶음에 든 줄은 묶음에서만 읽는다(낱개 파일은 페이지에 없다). 묶음이 아직 안 왔으면 그 줄은 목소리 없이 지나간다. */
var VOP = window.ELECTRON_VOICE_PACK = window.ELECTRON_VOICE_PACK || {}, voPackSeen = 0;
function voPacked(id) { return !!(VO.pack && VO.pack.ids && VO.pack.ids[id]); }
function voUrl(id) { if (VO.url && VO.url[id]) return VO.url[id]; if (VOP[id]) return VOP[id]; if (!(VO.ms && VO.ms[id] != null) || voPacked(id)) return null; return (VO.base || 'assets/audio/voice/') + id + (VO.ext || '.mp3'); }
(function voLoadPacks() { var P = VO.pack; if (!P || !P.files || VO.url) return; P.files.forEach(function (src) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = s.onerror = function () { voPackSeen++; }; (document.head || document.documentElement).appendChild(s); }); })();
function hasVoice(id) { return !!voUrl(id); }
function voiceMs(id) { return (VO.ms && VO.ms[id]) || 0; }
function voEnsure() {
  if (voEl) return voEl;
  voEl = new Audio(); voEl.preload = 'auto';
  voEl.addEventListener('ended', function () { if (voId) voDone('ended'); });
  voEl.addEventListener('error', function () { if (!voId) return; voLog.errors.push(voId); voDone('error'); });
  return voEl;
}
function voUnlock() {   /* 첫 누름 때 소리 없는 조각을 한 번 틀어 칸을 열어 둔다 */
  if (voUnlocked || !(VO.ms || VO.url)) return; voUnlocked = true;
  try { var a = voEnsure(); if (voId) return; a.muted = true; a.src = SILENT; var p = a.play(); if (p && p.then) p.then(function () { if (!voId) a.pause(); a.muted = false; }, function () { a.muted = false; }); else a.muted = false; } catch (e) { if (voEl) voEl.muted = false; }
}
/* 목소리가 나오면 배경음을 바로 줄이고, 끝나면 0.9초 뒤에 천천히 되돌린다(줄 사이마다 배경음이 출렁이지 않게 — 그 사이 다음 줄 목소리가 나오면 줄인 채로 둔다) */
function duck(on) { clearTimeout(voUnduck); if (on) { if (!voDuck) { voDuck = true; applyVol(); } return; } if (!voDuck) return; voUnduck = setTimeout(function () { voDuck = false; applyVol(); }, 900); }
function voDone(why) { clearTimeout(voTimer); voTok++; var cb = voEnd, id = voId; voEnd = null; voId = null; voLog.last = { id: id, why: why }; duck(false); if (cb) { try { cb(why); } catch (e) {} } }
function voArm(ms) { clearTimeout(voTimer); var tok = voTok; voTimer = setTimeout(function () { if (tok === voTok && voId) voDone('timeout'); }, ms); }
/* 목소리 재생: 시작했으면 true. 끝나면(또는 못 틀면) onend(이유) 를 한 번 부른다. 다른 줄을 틀거나 voiceStop 으로 끊으면 onend 는 부르지 않는다. */
function voice(id, onend) {
  voiceStop();
  var u = voUrl(id); if (!u || vol.voice <= 0.001) return false;
  var a = voEnsure(), tok = ++voTok; voId = id; voEnd = onend || null; a.muted = false; a.volume = clamp01(vol.voice);
  var p; try { a.src = u; p = a.play(); } catch (e) { voDone('blocked'); return false; }
  if (p && p.catch) p.catch(function (e) { if (tok !== voTok) return; if (e && e.name === 'NotAllowedError') voLog.blocked++; if (!(e && e.name === 'NotSupportedError')) voDone('blocked'); });
  voLog.played++; duck(true); voArm((voiceMs(id) || 20000) + 4000);
  return true;
}
function voiceStop() { clearTimeout(voTimer); voTok++; voEnd = null; voId = null; if (voEl && !voEl.paused) { try { voEl.pause(); } catch (e) {} } duck(false); }
function voiceState() { return { id: voId, playing: !!(voId && voEl && !voEl.paused), count: Object.keys(VO.ms || VO.url || {}).length, pack: VO.pack ? { files: VO.pack.files.length, seen: voPackSeen, want: Object.keys(VO.pack.ids).length, got: Object.keys(VO.pack.ids).filter(function (k) { return !!VOP[k]; }).length } : null, played: voLog.played, errors: voLog.errors.slice(), blocked: voLog.blocked, last: voLog.last, duck: voDuck, vol: vol.voice, t: voEl ? voEl.currentTime : 0 }; }

document.addEventListener('visibilitychange', function () {
  if (document.hidden) { if (voId && voEl) { clearTimeout(voTimer); try { voEl.pause(); } catch (e) {} } }
  else if (voId && voEl) { var q = voEl.play(); if (q && q.catch) q.catch(function () {}); voArm((voiceMs(voId) || 20000) + 4000); }
  if (!AC) return; if (document.hidden) { AC.suspend(); if (fileBgm) fileBgm.pause(); } else { AC.resume(); if (fileBgm) { var p = fileBgm.play(); if (p && p.catch) p.catch(function () {}); } }
});

window.ELECTRON_AUDIO = { init: init, bgm: bgm, sfx: sfx, setVol: setVol, voice: voice, voiceStop: voiceStop, hasVoice: hasVoice, voiceMs: voiceMs, voiceState: voiceState, songs: Object.keys(SONGS), sounds: Object.keys(SFX), ready: function () { return !!AC && AC.state === 'running'; }, synth: true };
})();
