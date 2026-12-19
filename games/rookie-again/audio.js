/* 배경음악·효과음 — 외부 음원 없이 브라우저(Web Audio)에서 직접 연주합니다.
   곡 목록
     dawn    : 타이틀·회귀 직후. 새벽, 쓸쓸하지만 다시 시작하는 느낌
     daily   : 현장의 아침. 가볍고 바쁜 일상
     warm    : 동료와의 대화, 카페, 옥상. 따뜻한 로파이
     tension : 위기 장면. 빠른 맥박
     sad     : 회상, 후회, 고백
     hope    : 해결, 수주, 준공, 엔딩
     hum     : 수전실 변압기 험. 2041년 장면과 트라우마
     office  : 사무실·공무 업무. 가벼운 키보드 리듬
     night   : 비 오는 아침, 밤샘 견적, 조용한 다짐
     heart   : 초읽기. 심장 박동과 이명
   효과음 : clack(차단기 투입·개방) zap(아크) beep(검전기) radio(무전기) alarm(휴대폰 알람) phone(진동) */
(function () {
  'use strict';
  var ctx = null, master = null, bus = null, noiseBuf = null;
  var muted = false, VOL = 0.42;
  var cur = null;          // { name, gain, def, step, next, extra }
  var timer = null, ambNode = null, ambName = 'off', want = 'off';

  try { muted = localStorage.getItem('jgj_mute') === '1'; } catch (e) {}

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : VOL;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    // 리버브
    var conv = ctx.createConvolver(); conv.buffer = impulse(2.4);
    var wet = ctx.createGain(); wet.gain.value = 0.32;
    bus.connect(conv); conv.connect(wet); wet.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(tick, 25);
    if (want !== 'off') { var w = want; want = 'off'; play(w); }
    return true;
  }

  function impulse(sec) {
    var len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return b;
  }

  /* ---------- 악기 ---------- */
  function env(g, t, a, peak, dec, sus, rel, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + dec);
    g.gain.setValueAtTime(Math.max(0.0001, peak * sus), t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  }
  function voice(out, t, freq, type, dur, opt) {
    opt = opt || {};
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    if (opt.detune) o.detune.value = opt.detune;
    f.type = 'lowpass'; f.frequency.value = opt.cut || 2400; f.Q.value = opt.q || 0.5;
    env(g, t, opt.a || 0.005, opt.v || 0.2, opt.d || 0.3, opt.s === undefined ? 0.3 : opt.s, opt.r || 0.4, dur);
    o.connect(f); f.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + (opt.r || 0.4) + 0.05);
  }
  var I = {
    pad: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'sawtooth', dur, { a: 0.8, d: 0.6, s: 0.7, r: 1.4, v: 0.045 * v, cut: 900, detune: -7 });
      voice(out, t, mtof(m), 'sawtooth', dur, { a: 0.8, d: 0.6, s: 0.7, r: 1.4, v: 0.045 * v, cut: 900, detune: 7 });
    },
    pluck: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'triangle', 0.05, { a: 0.004, d: 0.35, s: 0.05, r: 0.3, v: 0.16 * v, cut: 3000 });
    },
    keys: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'sine', dur, { a: 0.006, d: 1.2, s: 0.25, r: 0.8, v: 0.14 * v, cut: 4000 });
      voice(out, t, mtof(m + 12), 'sine', dur, { a: 0.004, d: 0.4, s: 0.1, r: 0.4, v: 0.04 * v, cut: 4000 });
    },
    piano: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'triangle', dur, { a: 0.004, d: 1.6, s: 0.15, r: 0.9, v: 0.15 * v, cut: 2600 });
      voice(out, t, mtof(m), 'sine', dur, { a: 0.004, d: 0.9, s: 0.1, r: 0.6, v: 0.08 * v, cut: 5000, detune: 3 });
    },
    bell: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'sine', 0.1, { a: 0.003, d: 1.8, s: 0.01, r: 1.2, v: 0.12 * v, cut: 8000 });
      voice(out, t, mtof(m) * 2.76, 'sine', 0.05, { a: 0.002, d: 0.7, s: 0.01, r: 0.5, v: 0.035 * v, cut: 9000 });
    },
    bass: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'triangle', dur, { a: 0.008, d: 0.4, s: 0.5, r: 0.2, v: 0.32 * v, cut: 500 });
    },
    pulse: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'sawtooth', 0.06, { a: 0.003, d: 0.12, s: 0.1, r: 0.08, v: 0.12 * v, cut: 700, q: 4 });
    },
    stab: function (out, t, m, dur, v) {
      voice(out, t, mtof(m), 'sawtooth', 0.08, { a: 0.005, d: 0.25, s: 0.05, r: 0.2, v: 0.06 * v, cut: 1800 });
    },
    kick: function (out, t, v) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32);
    },
    noise: function (out, t, v, hp, dec, bp) {
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; f.type = bp ? 'bandpass' : 'highpass'; f.frequency.value = hp;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      s.connect(f); f.connect(g); g.connect(out);
      s.start(t, Math.random() * 1.5); s.stop(t + dec + 0.02);
    },
    hat: function (out, t, v) { I.noise(out, t, 0.05 * v, 7000, 0.05); },
    brush: function (out, t, v) { I.noise(out, t, 0.06 * v, 1800, 0.16, true); },
    tom: function (out, t, v) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.25);
      g.gain.setValueAtTime(0.3 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4);
    }
  };

  /* ---------- 곡 ---------- */
  // 음 이름 → MIDI
  var N = { C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, B3: 59, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81 };
  function mel(str) { // "0:E5 6:D5" → {0:76, 6:74}
    var o = {}; str.split(' ').forEach(function (p) { var a = p.split(':'); o[+a[0]] = N[a[1]]; }); return o;
  }

  var T = {
    dawn: {
      bpm: 70, spb: 2, chordLen: 16,
      chords: [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]],
      melody: mel('0:E5 6:D5 8:C5 16:C5 22:A4 24:G4 32:G4 38:A4 40:C5 48:B4 54:A4 56:D5'),
      step: function (o, s, t, c, sd) {
        var i = s % this.chordLen;
        if (i === 0) c.forEach(function (m) { I.pad(o, t, m, sd * 15, 1); });
        if (i % 2 === 0) I.pluck(o, t, c[(i / 2) % 3] + 12, sd, 0.7);
        if (i === 0 || i === 8) I.bass(o, t, c[0] - 12, sd * 6, 0.8);
        var mm = this.melody[s % 64]; if (mm) I.bell(o, t, mm, sd * 2, 0.9);
      }
    },
    daily: {
      bpm: 104, spb: 2, chordLen: 8,
      chords: [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]],
      melody: mel('0:G5 1:E5 3:C5 4:D5 6:E5 8:D5 9:B4 11:G4 12:A4 14:B4 16:C5 17:A4 19:E4 20:G4 22:A4 24:A4 25:C5 27:F5 28:E5 30:C5'),
      step: function (o, s, t, c, sd) {
        var i = s % 8, pat = [0, 1, 2, 1, 0, 2, 1, 2];
        I.pluck(o, t, c[pat[i]] + 12, sd, 0.75);
        if (i === 0 || i === 3 || i === 4 || i === 6) I.bass(o, t, c[0] - 24, sd * 1.2, 0.85);
        if (i === 0 || i === 4) I.kick(o, t, 0.55);
        if (i % 2 === 1) I.hat(o, t, 1);
        if (i === 4) I.brush(o, t, 0.8);
        if (i === 0) c.forEach(function (m) { I.pad(o, t, m, sd * 7, 0.5); });
        if (Math.floor(s / 32) % 2 === 1) { var mm = this.melody[s % 32]; if (mm) I.keys(o, t, mm, sd, 0.8); }
      }
    },
    warm: {
      bpm: 76, spb: 2, chordLen: 8,
      chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
      melody: mel('0:C5 3:A4 8:B4 11:G4 16:A4 19:F4 24:G4 28:E4'),
      step: function (o, s, t, c, sd) {
        var i = s % 8;
        if (i === 0 || i === 5) c.forEach(function (m) { I.keys(o, t, m, sd * 2, 0.6); });
        if (i === 0) I.bass(o, t, c[0] - 12, sd * 3, 0.8);
        if (i === 3) I.bass(o, t, c[2] - 12, sd * 2, 0.6);
        if (i === 2 || i === 6) I.brush(o, t, 0.6);
        if (i % 2 === 1) I.hat(o, t, 0.5);
        var mm = this.melody[s % 32]; if (mm) I.bell(o, t, mm, sd, 0.7);
      }
    },
    tension: {
      bpm: 124, spb: 4, chordLen: 16,
      chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]],
      step: function (o, s, t, c, sd) {
        var i = s % 16, acc = [0, 3, 6, 8, 11, 14].indexOf(i) >= 0;
        I.pulse(o, t, c[0] - 12, sd, acc ? 1 : 0.55);
        if (i === 0 || i === 6) c.forEach(function (m) { I.stab(o, t, m + 12, sd, 1); });
        if (i === 0 || i === 8) I.kick(o, t, 0.7);
        if (i % 2 === 0) I.hat(o, t, 0.6);
        if (i === 14) I.tom(o, t, 0.8);
        if (i === 0 && (s / 16) % 2 === 1) I.bell(o, t, 81, sd * 4, 0.35);
      }
    },
    sad: {
      bpm: 62, spb: 2, chordLen: 8,
      chords: [[57, 60, 64], [55, 59, 64], [53, 57, 60], [52, 55, 60]],
      melody: mel('0:E5 4:D5 8:B4 12:C5 16:A4 20:C5 24:B4 28:G4'),
      step: function (o, s, t, c, sd) {
        var i = s % 8, arp = [c[0], c[2], c[1] + 12, c[2], c[0] + 12, c[2], c[1] + 12, c[2]];
        I.piano(o, t, arp[i] - 12, sd * 2, 0.55);
        if (i === 0) { c.forEach(function (m) { I.pad(o, t, m, sd * 7, 0.6); }); I.bass(o, t, c[0] - 24, sd * 7, 0.6); }
        var mm = this.melody[s % 32]; if (mm) I.piano(o, t, mm, sd * 3, 0.8);
      }
    },
    hope: {
      bpm: 84, spb: 2, chordLen: 8,
      chords: [[48, 55, 60, 64], [47, 55, 59, 62], [45, 57, 60, 64], [52, 55, 59, 64], [53, 57, 60, 65], [48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67]],
      melody: mel('0:E5 2:G5 4:F5 6:E5 8:D5 12:B4 16:C5 20:E5 24:B4 28:G4 32:A4 36:C5 40:F5 44:E5 48:F5 52:E5 56:D5 60:D5'),
      step: function (o, s, t, c, sd) {
        var i = s % 8;
        if (i === 0) c.forEach(function (m) { I.pad(o, t, m, sd * 7, 0.8); });
        if (i === 0 || i === 3 || i === 6) I.piano(o, t, c[1 + (i / 3)] || c[3], sd * 2, 0.5);
        if (i === 0 || i === 4) { I.bass(o, t, c[0] - 12, sd * 3, 0.8); I.kick(o, t, 0.4); }
        if (i === 4) I.brush(o, t, 0.5);
        var mm = this.melody[s % 64]; if (mm) I.bell(o, t, mm, sd * 2, 0.95);
      }
    },
    office: {
      bpm: 96, spb: 2, chordLen: 8,
      chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]],
      melody: mel('0:E5 2:G5 3:E5 6:D5 8:C5 10:E5 11:C5 14:A4 16:D5 18:F5 19:D5 22:C5 24:B4 26:D5 28:G4'),
      step: function (o, s, t, c, sd) {
        var i = s % 8;
        if (i === 0 || i === 3 || i === 6) c.forEach(function (m) { I.keys(o, t, m, sd, 0.45); });
        if (i === 0) I.bass(o, t, c[0] - 24, sd * 2, 0.7);
        if (i === 4) I.bass(o, t, c[2] - 24, sd * 2, 0.6);
        if (i % 2 === 1) I.hat(o, t, 0.45);
        if (i === 4) I.brush(o, t, 0.4);
        var mm = this.melody[s % 32]; if (mm && Math.floor(s / 32) % 2 === 0) I.pluck(o, t, mm, sd, 0.8);
      }
    },
    night: {
      bpm: 66, spb: 2, chordLen: 16,
      chords: [[50, 57, 60, 65], [46, 53, 57, 62], [48, 55, 59, 64], [45, 52, 57, 60]],
      melody: mel('4:A4 10:C5 20:G4 26:F4 36:E4 42:G4 52:A4 58:D5'),
      step: function (o, s, t, c, sd) {
        var i = s % this.chordLen;
        if (i === 0) { c.forEach(function (m) { I.pad(o, t, m, sd * 15, 0.7); }); I.bass(o, t, c[0] - 12, sd * 12, 0.5); }
        if (i === 0 || i === 6 || i === 10) I.piano(o, t, c[(i / 2) % 4] + 12, sd * 3, 0.35);
        var mm = this.melody[s % 64]; if (mm) I.bell(o, t, mm, sd * 3, 0.55);
      }
    },
    heart: {
      bpm: 72, spb: 4, chordLen: 16, chords: [[38]],
      start: function (o) {
        var osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = 880; g.gain.value = 0.012;
        var osc2 = ctx.createOscillator(); osc2.type = 'sine'; osc2.frequency.value = 932; osc2.connect(g);
        osc.connect(g); g.connect(o); osc.start(); osc2.start();
        return [osc, osc2];
      },
      step: function (o, s, t) {
        var i = s % 4;
        if (i === 0) I.kick(o, t, 0.9);
        if (i === 1) I.kick(o, t, 0.5);
        if (s % 16 === 0) I.pad(o, t, 38, 2.5, 0.8);
      }
    },
    hum: {
      bpm: 60, spb: 1, chordLen: 4, chords: [[0]],
      start: function (o) {
        var nodes = [];
        [[60, 0.10], [120, 0.07], [180, 0.025], [240, 0.012]].forEach(function (h) {
          var osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'sine'; osc.frequency.value = h[0]; g.gain.value = h[1];
          osc.connect(g); g.connect(o); osc.start(); nodes.push(osc);
        });
        var lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 0.15; lg.gain.value = 0.25; lfo.connect(lg); lg.connect(o.gain); lfo.start(); nodes.push(lfo);
        return nodes;
      },
      step: function (o, s, t) {
        if (Math.random() < 0.35) I.noise(o, t + Math.random() * 0.5, 0.03, 3500, 0.03);
        if (s % 8 === 0) I.pad(o, t, 45, 6, 0.5);
      }
    }
  };

  /* ---------- 재생 ---------- */
  function tick() {
    if (!cur || !cur.def.step) return;
    var d = cur.def, sd = 60 / d.bpm / d.spb;
    while (cur.next < ctx.currentTime + 0.15) {
      var ci = Math.floor(cur.step / d.chordLen) % d.chords.length;
      try { d.step(cur.gain, cur.step, cur.next, d.chords[ci], sd); } catch (e) {}
      cur.step++; cur.next += sd;
    }
  }

  function stopCur(fade) {
    if (!cur) return;
    var old = cur; cur = null;
    var t = ctx.currentTime;
    old.gain.gain.cancelScheduledValues(t);
    old.gain.gain.setValueAtTime(old.gain.gain.value, t);
    old.gain.gain.linearRampToValueAtTime(0.0001, t + fade);
    setTimeout(function () {
      (old.extra || []).forEach(function (n) { try { n.stop(); } catch (e) {} });
      try { old.gain.disconnect(); } catch (e) {}
    }, fade * 1000 + 300);
  }

  function play(name) {
    want = name || 'off';
    if (!ctx) return;
    if (cur && cur.name === want) return;
    stopCur(1.4);
    if (want === 'off' || !T[want]) return;
    var g = ctx.createGain(); g.gain.value = 0.0001; g.connect(bus);
    g.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.6);
    cur = { name: want, gain: g, def: T[want], step: 0, next: ctx.currentTime + 0.1 };
    if (T[want].start) cur.extra = T[want].start(g);
  }

  function sfx(name) {
    if (!ctx || muted) return;
    var t = ctx.currentTime + 0.01, o = master;
    if (name === 'clack') {
      I.noise(o, t, 0.9, 2200, 0.05, true);
      I.noise(o, t + 0.012, 0.5, 600, 0.09, true);
      var k = ctx.createOscillator(), g = ctx.createGain();
      k.frequency.setValueAtTime(220, t); k.frequency.exponentialRampToValueAtTime(90, t + 0.06);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      k.connect(g); g.connect(o); k.start(t); k.stop(t + 0.12);
    } else if (name === 'zap') {
      I.noise(o, t, 1.0, 1500, 0.6, true);
      I.noise(o, t + 0.05, 0.6, 4000, 0.4);
      var z = ctx.createOscillator(), zg = ctx.createGain();
      z.type = 'sawtooth'; z.frequency.setValueAtTime(120, t); z.frequency.linearRampToValueAtTime(60, t + 0.5);
      zg.gain.setValueAtTime(0.35, t); zg.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      z.connect(zg); zg.connect(o); z.start(t); z.stop(t + 0.65);
      I.kick(o, t, 1);
    } else if (name === 'radio') {
      I.noise(o, t, 0.35, 2500, 0.12, true);
      voice(o, t + 0.02, 1200, 'square', 0.05, { a: 0.002, d: 0.03, s: 0.5, r: 0.02, v: 0.04, cut: 3000 });
    } else if (name === 'alarm') {
      for (var k = 0; k < 6; k++) voice(o, t + k * 0.22, k % 2 ? 1320 : 1760, 'sine', 0.12, { a: 0.003, d: 0.06, s: 0.7, r: 0.04, v: 0.09, cut: 6000 });
    } else if (name === 'phone') {
      for (var p = 0; p < 2; p++) {
        var b = ctx.createOscillator(), bg = ctx.createGain(), bf = ctx.createBiquadFilter();
        b.type = 'sawtooth'; b.frequency.value = 160; bf.type = 'lowpass'; bf.frequency.value = 400;
        var t0 = t + p * 0.7;
        bg.gain.setValueAtTime(0.0001, t0); bg.gain.linearRampToValueAtTime(0.18, t0 + 0.02);
        bg.gain.setValueAtTime(0.18, t0 + 0.4); bg.gain.linearRampToValueAtTime(0.0001, t0 + 0.45);
        b.connect(bf); bf.connect(bg); bg.connect(o); b.start(t0); b.stop(t0 + 0.5);
      }
    } else if (name === 'beep') {
      voice(o, t, 2800, 'square', 0.12, { a: 0.002, d: 0.05, s: 0.8, r: 0.02, v: 0.06, cut: 6000 });
      voice(o, t + 0.18, 2800, 'square', 0.12, { a: 0.002, d: 0.05, s: 0.8, r: 0.02, v: 0.06, cut: 6000 });
    }
  }

  function amb(name) {
    ambName = name || 'off';
    if (!ctx) return;
    if (ambNode) {
      var old = ambNode; ambNode = null;
      old.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      setTimeout(function () { try { old.s.stop(); } catch (e) {} }, 1500);
    }
    if (ambName === 'rain') {
      var s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; s.loop = true;
      lp.type = 'lowpass'; lp.frequency.value = 1400; hp.type = 'highpass'; hp.frequency.value = 350;
      g.gain.value = 0.0001; g.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 1.5);
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(master); s.start();
      ambNode = { s: s, g: g };
    }
  }

  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem('jgj_mute', muted ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(muted ? 0 : VOL, ctx.currentTime, 0.1);
  }

  window.GameAudio = {
    init: function () { var ok = init(); if (ok && ambName !== 'off' && !ambNode) amb(ambName); return ok; },
    play: play, sfx: sfx, amb: amb,
    setMuted: setMuted, isMuted: function () { return muted; },
    current: function () { return want; }, currentAmb: function () { return ambName; }
  };
})();
