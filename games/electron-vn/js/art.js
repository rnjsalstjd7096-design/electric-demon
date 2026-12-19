/* ELECTRON : 인간에게 닿기까지 — js/art.js
   절차 그림(대체 화면). 챗GPT 그림이 assets/ 에 들어오기 전까지 배경·인물·입자를 벡터/캔버스로 그린다.
   전기 표현 규칙: 전자 입자는 제자리 떨림만(한 방향 줄기 금지) · 변압기에서 입자가 절연을 건너지 않음 · 고장전류가 땅으로 사라지는 그림 금지. */
(function () {
'use strict';
var W = 1600, H = 900;
var rgba = function (c, a) { return 'rgba(' + c + ',' + a + ')'; };
function rng(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function stops(g, st) { st.forEach(function (s, i) { if (Array.isArray(s)) g.addColorStop(s[0], s[1]); else g.addColorStop(st.length === 1 ? 0 : i / (st.length - 1), s); }); return g; }
function lg(c, x0, y0, x1, y1, st) { return stops(c.createLinearGradient(x0, y0, x1, y1), st); }
function rgd(c, x, y, r0, r1, st) { return stops(c.createRadialGradient(x, y, r0, x, y, r1), st); }
function bgFill(c, st) { c.fillStyle = Array.isArray(st) ? lg(c, 0, 0, 0, H, st) : st; c.fillRect(0, 0, W, H); }
function glow(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgd(c, x, y, 0, r, [rgba(col, a), rgba(col, a * 0.32), rgba(col, 0)]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
function box(c, x, y, w, h, fill, r, stroke, lw) { if (r) rr(c, x, y, w, h, r); else { c.beginPath(); c.rect(x, y, w, h); } if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
function poly(c, pts, fill, stroke, lw) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
function line(c, x0, y0, x1, y1, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
function circ(c, x, y, r, fill, stroke, lw) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
function ell(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
function vignette(c, a) { c.fillStyle = rgd(c, W / 2, H / 2, H * 0.32, W * 0.74, [rgba('0,0,0', 0), rgba('0,0,0', a == null ? 0.62 : a)]); c.fillRect(0, 0, W, H); }
function grain(c, seed, a) { var r = rng(seed || 7); a = a || 0.035; for (var i = 0; i < 4200; i++) { var x = r() * W, y = r() * H, s = 1 + r() * 1.6; c.fillStyle = r() < 0.5 ? rgba('255,255,255', a * r()) : rgba('0,0,0', a * 1.8 * r()); c.fillRect(x, y, s, s); } }
function haze(c, y0, y1, col, a) { c.fillStyle = lg(c, 0, y0, 0, y1, [rgba(col, 0), rgba(col, a), rgba(col, 0)]); c.fillRect(0, y0, W, y1 - y0); }
function cone(c, x, y, wTop, wBot, h, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = lg(c, 0, y, 0, y + h, [rgba(col, a), rgba(col, 0)]); c.beginPath(); c.moveTo(x - wTop / 2, y); c.lineTo(x + wTop / 2, y); c.lineTo(x + wBot / 2, y + h); c.lineTo(x - wBot / 2, y + h); c.closePath(); c.fill(); c.restore(); }
function metalH(c, x, y, w, h, cols, r) { c.fillStyle = lg(c, 0, y, 0, y + h, cols); rr(c, x, y, w, h, r == null ? h * 0.18 : r); c.fill(); }
function metalV(c, x, y, w, h, cols, r) { c.fillStyle = lg(c, x, 0, x + w, 0, cols); rr(c, x, y, w, h, r == null ? 4 : r); c.fill(); }
function lamp(c, x, y, r, col, a) { circ(c, x, y, r, rgba(col, 1)); glow(c, x, y, r * 7, col, a == null ? 0.5 : a); }
function stars(c, seed, n, maxY, a) { var r = rng(seed); for (var i = 0; i < n; i++) { var x = r() * W, y = r() * maxY, s = r() * 1.7 + 0.5; c.fillStyle = rgba('220,235,255', (a || 0.8) * (0.25 + r() * 0.75)); c.fillRect(x, y, s, s); } }
function clouds(c, seed, n, y0, y1, col, a) { var r = rng(seed); for (var i = 0; i < n; i++) { var x = r() * W, y = y0 + r() * (y1 - y0), w = 300 + r() * 560, h = 50 + r() * 90; c.save(); c.translate(x, y); c.scale(1, h / w * 2); c.fillStyle = rgd(c, 0, 0, 0, w / 2, [rgba(col, a), rgba(col, 0)]); c.fillRect(-w / 2, -w / 2, w, w); c.restore(); } }
function mountains(c, seed, base, amp, col) { var r = rng(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (var x = 0; x <= W; x += 32) { var y = base + Math.sin(x * 0.0041 + seed) * amp * 0.5 + Math.sin(x * 0.0113 + seed * 2.3) * amp * 0.3 + (r() - 0.5) * amp * 0.16; c.lineTo(x, y); } c.lineTo(W, H); c.closePath(); c.fill(); }
function bolt(c, x, y, len, seed, a) { var r = rng(seed); c.save(); c.globalCompositeOperation = 'lighter'; var pts = [[x, y]]; var cx = x, cy = y; while (cy < y + len) { cx += (r() - 0.5) * 90; cy += 26 + r() * 44; pts.push([cx, cy]); } [[14, 0.10], [6, 0.25], [2.2, 0.9]].forEach(function (p) { c.strokeStyle = rgba('200,220,255', p[1] * a); c.lineWidth = p[0]; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); pts.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.stroke(); }); c.restore(); }
function finish(c, seed, vig) { vignette(c, vig); grain(c, seed); }

/* ───────── 도시 ───────── */
function skyline(c, o) {
  var r = rng(o.seed), x = o.x0 != null ? o.x0 : -20, x1 = o.x1 != null ? o.x1 : W + 20, cell = o.cell || 13;
  while (x < x1) {
    var w = o.wMin + r() * (o.wMax - o.wMin), h = o.minH + Math.pow(r(), 1.7) * (o.maxH - o.minH), top = o.base - h, a1 = r(), a2 = r(), a3 = r(), a4 = r();
    c.fillStyle = o.col; c.fillRect(x, top, w, h + 6);
    if (a1 < 0.32) c.fillRect(x + w * 0.25, top - 10 - a2 * 22, w * 0.18, 34);
    if (a3 < 0.16) c.fillRect(x + w * 0.5 - 1.5, top - 40 - a4 * 46, 3, 90);
    if (o.edge) { c.fillStyle = o.edge; c.fillRect(x, top, 2, h); }
    for (var wy = top + 10; wy < o.base - 8; wy += cell * 1.55) for (var wx = x + 6; wx < x + w - cell * 0.6; wx += cell) {
      var k = r(), tint = r(), bri = r();
      if (k < o.lit) { c.fillStyle = rgba(tint < 0.22 ? '170,215,255' : (o.winCol || '255,214,150'), 0.5 + bri * 0.5); c.fillRect(wx, wy, cell * 0.55, cell * 0.8); }
      else if (o.darkWin) { c.fillStyle = rgba('0,0,0', 0.22); c.fillRect(wx, wy, cell * 0.55, cell * 0.8); }
    }
    x += w + (r() < 0.25 ? r() * 28 : 2);
  }
}
var CITY = {
  night: { sky: ['#050a1a', '#0c1a3a', '#1d2e58'], lit: 0.44, far: '#0d1832', mid: '#0a1328', near: '#050a16', star: 0.9, gc: '255,190,110', ga: 0.2, lamps: 1, cars: 1 },
  morning: { sky: ['#4e74aa', '#a7c2de', '#f6dcb4'], lit: 0.05, far: '#8497b6', mid: '#5b6f90', near: '#33425f', star: 0, gc: '255,228,170', ga: 0.42, sun: 1, day: 1 },
  storm: { sky: ['#04060d', '#0e1522', '#1a2130'], lit: 0.36, far: '#0c121f', mid: '#080d18', near: '#04070d', star: 0, gc: '150,170,210', ga: 0.08, cloud: 0.5, lamps: 1, cars: 1 },
  blackout: { sky: ['#020409', '#060a14', '#0a101e'], lit: 0, far: '#080d19', mid: '#050913', near: '#02050a', star: 0.5, gc: '80,110,170', ga: 0.05, cloud: 0.3, cars: 0.5 },
  dawn1: { sky: ['#03060d', '#080e1c', '#111a2e'], lit: 0.09, far: '#090f1d', mid: '#060b16', near: '#03060c', star: 0.5, gc: '110,140,200', ga: 0.07, cloud: 0.25, cars: 0.6, signal: 1 },
  dawn2: { sky: ['#050917', '#0f1830', '#273050'], lit: 0.26, far: '#0c1428', mid: '#080f1f', near: '#040812', star: 0.4, gc: '170,160,200', ga: 0.12, cars: 0.8, signal: 1, lamps: 1 },
  dawn: { sky: ['#0a1330', '#2a3566', '#de8f6c'], lit: 0.5, far: '#1a2548', mid: '#111a36', near: '#080e20', star: 0.25, gc: '255,170,120', ga: 0.34, cars: 1, signal: 1, lamps: 1 },
  glow: { sky: ['#0a1232', '#1d3170', '#f2b472'], lit: 0.78, far: '#16224a', mid: '#0f1838', near: '#070c1f', star: 0.3, gc: '255,205,125', ga: 0.55, cars: 1, signal: 1, lamps: 1, rays: 1 }
};
function city(c, v) {
  var p = CITY[v] || CITY.night, r = rng(303);
  bgFill(c, p.sky);
  if (p.star) stars(c, 5, 260, 430, p.star);
  if (p.sun) { glow(c, 1180, 560, 520, '255,236,190', 0.7); circ(c, 1180, 556, 46, rgba('255,246,220', 0.9)); }
  if (p.cloud) { clouds(c, 9, 16, 30, 380, '70,82,104', p.cloud); clouds(c, 19, 10, 0, 240, '18,22,32', 0.7); }
  if (p.day) clouds(c, 12, 9, 60, 330, '255,255,255', 0.35);
  glow(c, 800, 640, 900, p.gc, p.ga);
  skyline(c, { seed: 41, base: 590, minH: 70, maxH: 250, wMin: 34, wMax: 90, col: p.far, lit: p.lit * 0.75, cell: 9, darkWin: p.day });
  haze(c, 440, 640, p.gc, p.ga * 0.35);
  skyline(c, { seed: 52, base: 680, minH: 120, maxH: 400, wMin: 60, wMax: 150, col: p.mid, lit: p.lit, cell: 13, darkWin: p.day });
  haze(c, 560, 720, p.gc, p.ga * 0.25);
  skyline(c, { seed: 63, base: 800, minH: 160, maxH: 520, wMin: 110, wMax: 250, col: p.near, lit: p.lit * 0.9, cell: 19, darkWin: p.day });
  // 길
  c.fillStyle = lg(c, 0, 790, 0, H, [p.day ? '#39455c' : '#05080f', p.day ? '#252e42' : '#020409']); c.fillRect(0, 790, W, H - 790);
  for (var i = 0; i < 11; i++) {
    var x = 60 + i * 150;
    box(c, x, 716, 4, 78, p.day ? '#27324a' : '#0a0f1a'); box(c, x - 12, 714, 28, 5, p.day ? '#27324a' : '#0a0f1a');
    if (p.lamps) { lamp(c, x + 2, 720, 4, '255,214,150', 0.5); cone(c, x + 2, 722, 10, 150, 80, '255,214,150', 0.16); }
  }
  if (p.signal) [300, 760, 1240].forEach(function (x, i) { box(c, x, 742, 9, 26, '#0b0f18', 2); lamp(c, x + 4.5, i % 2 ? 748 : 762, 3, i % 2 ? '255,80,70' : '90,255,150', 0.5); });
  if (p.cars) for (i = 0; i < 26; i++) { var cx = r() * W, cy = 812 + r() * 70, red = r() < 0.5, on = r() < p.cars; if (!on) continue; c.fillStyle = rgba(red ? '255,70,60' : '255,240,210', 0.85); c.fillRect(cx, cy, 9 + r() * 22, 2.4); glow(c, cx + 8, cy, 26, red ? '255,70,60' : '255,240,210', 0.35); }
  if (p.rays) for (i = 0; i < 9; i++) cone(c, 160 + i * 170, 800, 30, 300, -620, '255,214,150', 0.05);
  finish(c, 31, p.day ? 0.3 : 0.62);
}

/* ───────── 발전소 ───────── */
function copperBar(c, y, h, al, tilt, warm, r) {
  c.save(); c.globalAlpha = al; c.translate(W / 2, y); c.rotate(tilt); c.translate(-W / 2, -y);
  var x0 = -220, w = W + 440;
  c.fillStyle = lg(c, 0, y - h / 2, 0, y + h / 2, warm ? ['#2a1206', '#8c4a1e', '#f3b87e', '#c2713a', '#5a2a10', '#1c0c04'] : ['#1c0d06', '#7a421c', '#e3a474', '#a8602c', '#4a220e', '#140803']);
  rr(c, x0, y - h / 2, w, h, h * 0.3); c.fill();
  c.strokeStyle = rgba('40,16,6', 0.32); c.lineWidth = 1; for (var k = 1; k < 5; k++) { var yy = y - h / 2 + h * k / 5; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.stroke(); }
  var step = h * 3.4; for (var x = x0 + r() * step; x < x0 + w; x += step) poly(c, [x, y - h / 2, x + h * 0.46, y - h / 2, x + h * 0.16, y + h / 2, x - h * 0.3, y + h / 2], rgba('9,15,27', 0.5));
  c.fillStyle = rgba(warm ? '255,228,196' : '196,224,255', 0.17); c.fillRect(x0, y - h * 0.36, w, h * 0.07);
  c.restore();
}
function winding(c, v) {
  var dawn = v === 'dawn', r = rng(11);
  bgFill(c, dawn ? ['#1a1322', '#35211a', '#100b0d'] : ['#040a15', '#0a1930', '#03060c']);
  glow(c, dawn ? 1300 : 780, dawn ? 300 : 400, 780, dawn ? '255,170,95' : '70,150,255', dawn ? 0.4 : 0.3);
  c.save(); c.globalAlpha = 0.55;
  for (var i = 0; i < 9; i++) { var x = i * 200 - 40; c.fillStyle = '#070c14'; c.fillRect(x, 0, 96, H); c.fillStyle = rgba('120,150,190', 0.05); for (var y = 0; y < H; y += 7) c.fillRect(x, y, 96, 1); }
  c.restore();
  [[46, 7, 0.34, -0.05, 0], [78, 5, 0.62, 0.035, 40], [128, 4, 1, -0.02, -34]].forEach(function (L) {
    for (var k = 0; k < L[1]; k++) copperBar(c, (k + 0.5) * (H / L[1]) + L[4] + (r() - 0.5) * 26, L[0], L[2], L[3], dawn, r);
  });
  haze(c, 0, H, dawn ? '255,180,120' : '90,150,255', 0.05);
  if (dawn) cone(c, 1420, -40, 120, 900, 980, '255,190,120', 0.10);
  finish(c, 12);
}
function turbine(c) {
  bgFill(c, ['#0a1320', '#16263a', '#0b121c']);
  for (var i = 0; i < 6; i++) { var x = 110 + i * 262; box(c, x, 50, 124, 290, rgba('130,180,240', 0.13)); line(c, x + 62, 50, x + 62, 340, rgba('10,20,34', 0.9), 6); line(c, x, 190, x + 124, 190, rgba('10,20,34', 0.9), 6); cone(c, x + 62, 60, 124, 520, 640, '150,190,255', 0.055); }
  for (i = 0; i < 9; i++) { line(c, i * 210 - 60, 0, i * 210 + 50, 46, '#0a121d', 9); line(c, i * 210 + 50, 46, i * 210 + 150, 0, '#0a121d', 9); }
  box(c, 0, 40, W, 12, '#0a121d');
  c.fillStyle = lg(c, 0, 650, 0, H, ['#1b2738', '#080d15']); c.fillRect(0, 650, W, H - 650);
  for (i = 0; i < 14; i++) line(c, 800 + (i - 7) * 60, 650, 800 + (i - 7) * 330, H, rgba('120,160,210', 0.05), 2);
  var steel = ['#0e1826', '#52677f', '#b9cadb', '#6f849c', '#27364a', '#0b131e'];
  // 증기관
  c.lineCap = 'round'; [[250, 0, 250, 300], [330, 0, 330, 320]].forEach(function (p) { line(c, p[0], p[1], p[2], p[3], '#22344a', 44); line(c, p[0] - 9, p[1], p[2] - 9, p[3], rgba('160,190,220', 0.25), 6); });
  // 받침
  [[190, 250], [520, 330], [1000, 380]].forEach(function (p) { box(c, p[0], 610, p[1], 70, '#111b29'); box(c, p[0] - 16, 668, p[1] + 32, 22, '#0c1420'); });
  // 축
  metalH(c, 80, 515, 1460, 34, steel, 10);
  // 고압 터빈
  metalH(c, 170, 400, 290, 250, steel, 70);
  // 저압 터빈(큰 돔)
  metalH(c, 500, 330, 380, 330, steel, 120);
  for (i = 0; i < 6; i++) line(c, 540 + i * 60, 348 + Math.abs(i - 2.5) * 14, 540 + i * 60, 642 - Math.abs(i - 2.5) * 14, rgba('10,18,30', 0.45), 4);
  // 커플링
  metalH(c, 895, 480, 70, 100, steel, 12);
  // 발전기(고정자 틀) + 끝 덮개
  metalH(c, 980, 380, 420, 280, ['#101a28', '#4a6076', '#aabdd0', '#64798f', '#22303f', '#0a121c'], 46);
  for (i = 0; i < 9; i++) box(c, 1020 + i * 40, 392, 10, 256, rgba('8,14,24', 0.4), 3);
  ell(c, 1400, 520, 30, 132, '#1b2939', rgba('170,200,230', 0.3), 2);
  metalH(c, 1430, 470, 100, 110, steel, 22);
  // 따뜻한 등
  [300, 690, 1190].forEach(function (x) { lamp(c, x, 318, 5, '255,190,110', 0.55); });
  glow(c, 690, 500, 520, '255,170,90', 0.13);
  // 난간
  line(c, 0, 742, W, 742, '#0a1019', 7); for (i = 0; i < 18; i++) line(c, 30 + i * 92, 742, 30 + i * 92, 830, '#0a1019', 5); line(c, 0, 786, W, 786, '#0a1019', 4);
  c.fillStyle = lg(c, 0, 650, 0, 760, [rgba('150,190,240', 0.10), rgba('150,190,240', 0)]); c.fillRect(0, 650, W, 110);
  finish(c, 21);
}
function conductor(c, v) {
  bgFill(c, ['#040914', '#0b1c33', '#040810']);
  if (v === 'city') {
    glow(c, 800, 250, 760, '255,190,120', 0.22);
    skyline(c, { seed: 77, base: 250, minH: 40, maxH: 170, wMin: 30, wMax: 80, col: '#0b1528', lit: 0.5, cell: 9 });
    c.fillStyle = lg(c, 0, 180, 0, 300, [rgba('4,9,20', 0), rgba('4,9,20', 0.9)]); c.fillRect(0, 180, W, 120);
  }
  glow(c, 800, 480, 800, '70,150,255', 0.25);
  // 피복(절연) — 어두운 겉
  metalH(c, -60, 300, W + 120, 400, ['#05080e', '#1a2231', '#2d3a50', '#151c29', '#05070c'], 0);
  // 잘라낸 창: 구리 도체 속
  c.save(); rr(c, 180, 340, 1240, 320, 150); c.clip();
  c.fillStyle = lg(c, 0, 340, 0, 660, ['#2b1408', '#9a5424', '#e8ab78', '#b86a32', '#56260e', '#1d0d05']); c.fillRect(160, 330, 1280, 340);
  // 격자(구리 원자핵 — 움직이지 않는 자리)
  for (var gy = 0; gy < 6; gy++) for (var gx = 0; gx < 22; gx++) { var x = 220 + gx * 56 + (gy % 2) * 28, y = 372 + gy * 52; circ(c, x, y, 9, rgba('255,214,170', 0.20)); circ(c, x, y, 3.2, rgba('255,236,210', 0.5)); }
  c.fillStyle = lg(c, 0, 340, 0, 400, [rgba('0,0,0', 0.45), rgba('0,0,0', 0)]); c.fillRect(160, 340, 1280, 60);
  c.restore();
  rr(c, 180, 340, 1240, 320, 150); c.strokeStyle = rgba('150,200,255', 0.35); c.lineWidth = 3; c.stroke();
  c.fillStyle = rgba('200,225,255', 0.08); c.fillRect(-60, 322, W + 120, 10);
  finish(c, 23);
}

/* ───────── 변압기 ───────── */
function bushing(c, x, yTop, h, w, col) {
  box(c, x - w * 0.16, yTop - h * 0.12, w * 0.32, h * 0.14, '#9aa9b8', 3);
  var n = Math.max(5, Math.round(h / 16));
  for (var i = 0; i < n; i++) { var y = yTop + i * (h / n), ww = w * (0.7 + 0.3 * (i / n)); ell(c, x, y + 5, ww / 2, 6, col || '#8a6f5c', rgba('0,0,0', 0.3), 1); }
  box(c, x - w * 0.14, yTop, w * 0.28, h, rgba('60,45,38', 0.55));
}
function tryard(c) {
  bgFill(c, ['#0b1430', '#33416e', '#c9805e', '#f0b98a']);
  stars(c, 3, 120, 260, 0.5); clouds(c, 4, 8, 120, 420, '255,170,130', 0.18);
  mountains(c, 2, 590, 60, '#1a2240');
  // 철구(갠트리)와 모선
  var st = '#0b1220';
  [200, 620, 1040, 1460].forEach(function (x) { poly(c, [x - 26, 700, x - 8, 250, x + 8, 250, x + 26, 700], st); for (var k = 0; k < 8; k++) { line(c, x - 24 + k * 2, 690 - k * 55, x + 22 - k * 2, 640 - k * 55, st, 3); } });
  box(c, 150, 250, 1360, 16, st); box(c, 150, 300, 1360, 6, st);
  for (var i = 0; i < 3; i++) { c.strokeStyle = rgba('10,14,24', 0.9); c.lineWidth = 3; c.beginPath(); c.moveTo(0, 330 + i * 26); c.quadraticCurveTo(800, 372 + i * 26, W, 330 + i * 26); c.stroke(); }
  // 땅
  c.fillStyle = lg(c, 0, 690, 0, H, ['#232a3c', '#0d111b']); c.fillRect(0, 690, W, H - 690);
  var r = rng(8); for (i = 0; i < 700; i++) { c.fillStyle = rgba(r() < 0.5 ? '160,170,190' : '0,0,0', 0.12); c.fillRect(r() * W, 700 + r() * 200, 3 + r() * 4, 2); }
  // 변압기 본체
  var tx = 560, ty = 400, tw = 560, th = 320;
  box(c, tx - 30, ty + th - 6, tw + 60, 26, '#0e131d');
  c.fillStyle = lg(c, tx, 0, tx + tw, 0, ['#1b2436', '#4f5f78', '#6e819c', '#3b4960', '#161d2c']); rr(c, tx, ty, tw, th, 10); c.fill();
  for (i = 0; i < 6; i++) box(c, tx + 40 + i * 86, ty + 30, 6, th - 60, rgba('10,14,24', 0.35));
  // 방열기 묶음(양옆)
  [[tx - 150, 0], [tx + tw + 20, 1]].forEach(function (p) { for (var k = 0; k < 9; k++) { c.fillStyle = lg(c, p[0] + k * 14, 0, p[0] + k * 14 + 12, 0, ['#111828', '#56667f', '#1a2233']); c.fillRect(p[0] + k * 14, ty + 40, 11, th - 50); } box(c, p[0] - 4, ty + 30, 136, 14, '#1a2233'); box(c, p[0] - 4, ty + th - 20, 136, 14, '#1a2233'); });
  // 콘서베이터
  metalH(c, tx + 300, ty - 120, 300, 70, ['#141c2b', '#5d6e88', '#9db0c8', '#3c4a61', '#121927'], 34); box(c, tx + 430, ty - 54, 12, 56, '#2a3448');
  // 부싱: 고압 3개(높음) + 저압 3개(낮음)
  [0, 1, 2].forEach(function (k) { bushing(c, tx + 90 + k * 100, ty - 190, 190, 46, '#8f7462'); line(c, tx + 90 + k * 100, ty - 212, tx + 90 + k * 100 + 30, 316, rgba('10,14,24', 0.9), 3); });
  [0, 1, 2].forEach(function (k) { bushing(c, tx + 372 + k * 58, ty - 44, 60, 30, '#7d8794'); });
  // 명판 자리·계기(글자 없음)
  box(c, tx + 60, ty + 120, 90, 60, rgba('200,215,235', 0.16), 4); circ(c, tx + 220, ty + 150, 22, rgba('8,12,20', 0.8), rgba('200,215,235', 0.4), 2);
  glow(c, 1180, 640, 700, '255,170,110', 0.22);
  c.fillStyle = lg(c, tx, ty, tx, ty + th, [rgba('255,190,140', 0.14), rgba('0,0,0', 0.2)]); rr(c, tx, ty, tw, th, 10); c.fill();
  // 울타리
  for (i = 0; i < 40; i++) line(c, i * 42, 780, i * 42, H, rgba('6,9,15', 0.9), 4); line(c, 0, 790, W, 790, rgba('6,9,15', 0.9), 5);
  finish(c, 24, 0.5);
}
function trcore(c) {
  bgFill(c, ['#070b12', '#141b22', '#0a0d12']);
  glow(c, 800, 450, 820, '255,180,90', 0.10); glow(c, 800, 450, 600, '80,190,255', 0.10);
  var legX = [400, 800, 1200], top = 150, bot = 750, lw = 110;
  // 성층 철심(요크 + 다리 3개)
  function lam(x, y, w, h, vert) { c.fillStyle = lg(c, x, y, vert ? x + w : x, vert ? y : y + h, ['#262f3b', '#5b6a7c', '#8493a6', '#56657a', '#222a35']); c.fillRect(x, y, w, h); c.fillStyle = rgba('10,14,20', 0.33); if (vert) for (var k = 0; k < w; k += 7) c.fillRect(x + k, y, 1.5, h); else for (k = 0; k < h; k += 7) c.fillRect(x, y + k, w, 1.5); }
  lam(legX[0] - lw / 2, top - 70, legX[2] - legX[0] + lw, 90, false); lam(legX[0] - lw / 2, bot - 20, legX[2] - legX[0] + lw, 90, false);
  legX.forEach(function (x) { lam(x - lw / 2, top, lw, bot - top, true); });
  // 권선: 다리마다 안쪽 저압(굵은 선·짧음) + 바깥 고압(가는 선·김), 사이에 절연 간격
  legX.forEach(function (x) {
    [[-1], [1]].forEach(function (s) {
      var sx = s[0], lvX = x + sx * (lw / 2 + 10), hvX = x + sx * (lw / 2 + 74);
      // 저압
      var x0 = sx > 0 ? lvX : lvX - 44; c.fillStyle = lg(c, x0, 0, x0 + 44, 0, ['#5a2a10', '#e2a070', '#8c4a1e']); rr(c, x0, top + 70, 44, bot - top - 140, 8); c.fill();
      for (var y = top + 82; y < bot - 78; y += 20) box(c, x0, y, 44, 2.5, rgba('30,12,4', 0.45));
      // 절연 통(밝은 종이색) — 건너지 못하는 경계
      var ix = sx > 0 ? lvX + 50 : lvX - 62; box(c, ix, top + 50, 12, bot - top - 100, rgba('235,225,200', 0.55), 4);
      // 고압
      var hx = sx > 0 ? hvX : hvX - 50; c.fillStyle = lg(c, hx, 0, hx + 50, 0, ['#4a220e', '#d08a55', '#7a421c']); rr(c, hx, top + 40, 50, bot - top - 80, 8); c.fill();
      for (y = top + 48; y < bot - 44; y += 9) box(c, hx, y, 50, 1.5, rgba('30,12,4', 0.5));
    });
  });
  // 철심 속 자속의 빛(닫힌 길)
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba('90,210,255', 0.20); c.lineWidth = 26; c.lineJoin = 'round';
  c.strokeRect(legX[0], top - 26, legX[1] - legX[0], bot - top + 52); c.strokeRect(legX[1], top - 26, legX[2] - legX[1], bot - top + 52);
  c.strokeStyle = rgba('170,235,255', 0.28); c.lineWidth = 5; c.strokeRect(legX[0], top - 26, legX[1] - legX[0], bot - top + 52); c.strokeRect(legX[1], top - 26, legX[2] - legX[1], bot - top + 52); c.restore();
  c.fillStyle = lg(c, 0, 0, 0, H, [rgba('255,190,90', 0.05), rgba('0,0,0', 0)]); c.fillRect(0, 0, W, H);
  finish(c, 25);
}

/* ───────── 송전 ───────── */
function tower(c, x, by, h, col, lw) {
  var w = h * 0.22, y = function (f) { return by - h * f; }; c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round';
  var prof = [[0, w / 2], [0.42, w * 0.17], [0.94, w * 0.07], [1, 0]];
  c.beginPath(); prof.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](x - p[1], y(p[0])); }); for (var i = prof.length - 1; i >= 0; i--) c.lineTo(x + prof[i][1], y(prof[i][0])); c.stroke();
  function half(f) { for (var k = 0; k < prof.length - 1; k++) if (f <= prof[k + 1][0]) { var t = (f - prof[k][0]) / (prof[k + 1][0] - prof[k][0]); return prof[k][1] + (prof[k + 1][1] - prof[k][1]) * t; } return 0; }
  var n = 11; for (i = 0; i < n; i++) { var f0 = i / n * 0.94, f1 = (i + 1) / n * 0.94; line(c, x - half(f0), y(f0), x + half(f1), y(f1), col, lw * 0.6); line(c, x + half(f0), y(f0), x - half(f1), y(f1), col, lw * 0.6); line(c, x - half(f1), y(f1), x + half(f1), y(f1), col, lw * 0.6); }
  var tips = []; [[0.52, 0.23], [0.67, 0.27], [0.82, 0.22]].forEach(function (a) {
    [-1, 1].forEach(function (s) { var tx = x + s * h * a[1], ty = y(a[0]); line(c, x + s * half(a[0]), ty + h * 0.03, tx, ty, col, lw * 0.8); line(c, x + s * half(a[0] + 0.05), y(a[0] + 0.05), tx, ty, col, lw * 0.6); var sy = ty + h * 0.055; line(c, tx, ty, tx, sy, col, lw * 1.5); tips.push([tx, sy]); });
  });
  [-1, 1].forEach(function (s) { line(c, x, y(0.97), x + s * h * 0.09, y(0.985), col, lw * 0.7); tips.push([x + s * h * 0.09, y(0.985)]); });
  return tips;
}
function towers(c, v) {
  var rain = v === 'rain' || v === 'corona', P = rain ? { sky: ['#0a0f1a', '#1b2536', '#2c3646'], m1: '#141b28', m2: '#0e141f', m3: '#080c14', tw: '#04070c', wire: '8,11,18' } : { sky: ['#2f6fc0', '#7fb2e6', '#d7ecfb'], m1: '#7f9cc0', m2: '#4f6f96', m3: '#2b4264', tw: '#17233a', wire: '20,30,50' };
  bgFill(c, P.sky);
  if (rain) { clouds(c, 14, 18, 0, 380, '60,72,92', 0.5); clouds(c, 15, 10, 0, 200, '14,18,28', 0.75); } else { clouds(c, 16, 9, 80, 360, '255,255,255', 0.55); glow(c, 1320, 150, 520, '255,250,225', 0.5); }
  mountains(c, 5, 560, 90, P.m1); haze(c, 480, 640, rain ? '120,140,170' : '255,255,255', rain ? 0.12 : 0.25);
  mountains(c, 9, 660, 70, P.m2);
  if (!rain) { c.fillStyle = rgba('130,190,235', 0.5); c.beginPath(); c.moveTo(900, 780); c.quadraticCurveTo(1100, 730, 1600, 760); c.lineTo(1600, 790); c.quadraticCurveTo(1150, 770, 900, 800); c.fill(); }
  mountains(c, 13, 780, 50, P.m3);
  var T = [[330, 1020, 900, 9], [840, 800, 470, 5], [1130, 716, 270, 3.2], [1310, 676, 160, 2.2], [1420, 652, 100, 1.5]], all = [];
  for (var i = T.length - 1; i >= 0; i--) all[i] = tower(c, T[i][0], T[i][1], T[i][2], P.tw, T[i][3]);
  // 전선(상도체 6가닥 + 가공지선 2가닥) — 탑 사이 처짐
  for (i = 0; i < T.length; i++) {
    var a = all[i], b = i + 1 < T.length ? all[i + 1] : null;
    for (var k = 0; k < a.length; k++) {
      c.strokeStyle = rgba(P.wire, k < 6 ? 0.95 : 0.7); c.lineWidth = Math.max(1, T[i][3] * (k < 6 ? 0.42 : 0.25));
      if (b) { c.beginPath(); c.moveTo(a[k][0], a[k][1]); c.quadraticCurveTo((a[k][0] + b[k][0]) / 2, (a[k][1] + b[k][1]) / 2 + T[i][2] * 0.09, b[k][0], b[k][1]); c.stroke(); }
      if (i === 0) { c.beginPath(); c.moveTo(a[k][0], a[k][1]); c.quadraticCurveTo(a[k][0] - 200, a[k][1] + 110, -80, a[k][1] + 20 + k * 6); c.stroke(); }
    }
  }
  if (v === 'corona') { var r = rng(91); all[0].slice(0, 6).forEach(function (t) { glow(c, t[0], t[1], 90, '170,110,255', 0.5); for (var q = 0; q < 16; q++) { var dx = (r() - 0.3) * 520, px = t[0] + dx, py = t[1] + Math.abs(dx) * 0.04 + dx * dx * 0.00042 * (dx > 0 ? 1 : 0.6); glow(c, px, py, 16 + r() * 22, '190,130,255', 0.3 + r() * 0.3); } }); all[1].slice(0, 6).forEach(function (t) { glow(c, t[0], t[1], 46, '170,110,255', 0.4); }); }
  if (rain) haze(c, 600, 900, '120,140,170', 0.10);
  finish(c, 26, rain ? 0.66 : 0.3);
}
function arresterCol(c, x, by, h) {
  box(c, x - 34, by - 14, 68, 14, '#0b1019'); box(c, x - 9, by - h * 0.12, 18, h * 0.12, '#1c2532');
  var n = 12, hh = h * 0.72, y0 = by - h * 0.12 - hh;
  for (var i = 0; i < n; i++) { var y = y0 + i * (hh / n); c.fillStyle = lg(c, x - 30, 0, x + 30, 0, ['#10151f', '#59667a', '#1a212e']); c.beginPath(); c.ellipse(x, y + hh / n * 0.6, 30, hh / n * 0.42, 0, 0, Math.PI * 2); c.fill(); }
  box(c, x - 11, y0, 22, hh, rgba('20,26,36', 0.7));
  box(c, x - 7, y0 - h * 0.08, 14, h * 0.08, '#8793a3'); ell(c, x, y0 + 6, 46, 9, null, '#93a0b2', 5);
  line(c, x + 20, by - 14, x + 20, by + 40, '#a56a36', 4); // 접지 인하선(구리)
}
function substorm(c) {
  bgFill(c, ['#05070d', '#111827', '#232c3c']);
  clouds(c, 21, 20, 0, 420, '74,86,110', 0.5); clouds(c, 22, 12, 0, 220, '10,13,22', 0.8);
  bolt(c, 1180, -10, 430, 5, 0.75); glow(c, 1180, 150, 520, '170,200,255', 0.3);
  mountains(c, 17, 640, 40, '#090d16');
  var st = '#04070c';
  [120, 560, 1000].forEach(function (x) { poly(c, [x - 30, 760, x - 9, 240, x + 9, 240, x + 30, 760], st); for (var k = 0; k < 9; k++) line(c, x - 26 + k * 2, 740 - k * 54, x + 24 - k * 2, 690 - k * 54, '#101622', 3); });
  box(c, 80, 236, 980, 18, st);
  for (var i = 0; i < 3; i++) { c.strokeStyle = rgba('6,9,15', 0.95); c.lineWidth = 4; c.beginPath(); c.moveTo(-20, 300 + i * 34); c.quadraticCurveTo(700, 352 + i * 34, 1330 + i * 70, 430 - i * 6); c.stroke(); }
  c.fillStyle = lg(c, 0, 750, 0, H, ['#131924', '#06090f']); c.fillRect(0, 750, W, H - 750);
  [[1330, 800, 380], [1400, 812, 392], [1470, 826, 406]].forEach(function (a) { arresterCol(c, a[0], a[1], a[2]); });
  line(c, 1300, 842, 1560, 868, rgba('165,106,54', 0.8), 4); // 접지망으로 이어지는 띠
  c.fillStyle = lg(c, 0, 750, 0, 830, [rgba('150,180,230', 0.12), rgba('150,180,230', 0)]); c.fillRect(0, 750, W, 80);
  finish(c, 27, 0.7);
}

/* ───────── 수배전반 · 통제실 ───────── */
function swgr(c, v) {
  var live = v === 'live';
  bgFill(c, live ? ['#0c1626', '#1a2b42', '#0b1320'] : ['#070b13', '#0f1723', '#06090f']);
  var vx = 800, vy = 400;
  // 천장·바닥
  poly(c, [0, 0, W, 0, vx + 150, vy - 130, vx - 150, vy - 130], live ? '#101b2b' : '#0a101a');
  c.fillStyle = lg(c, 0, vy + 150, 0, H, [live ? '#1c2a3e' : '#0f1622', '#05080d']); poly(c, [vx - 150, vy + 150, vx + 150, vy + 150, W, H, 0, H], c.fillStyle);
  for (var i = 0; i < 5; i++) { var t = Math.pow((i + 1) / 5, 1.8), y = vy - 130 - (vy - 130) * t, hw = 150 + 650 * t; box(c, vx - hw * 0.35, y, hw * 0.7, 6 + t * 12, rgba('210,230,255', live ? 0.85 : 0.28)); if (live) glow(c, vx, y, 220 * t + 60, '170,210,255', 0.14); }
  box(c, vx - 150, vy - 130, 300, 280, live ? '#132034' : '#080d15');
  // 양쪽 반 열
  [-1, 1].forEach(function (s) {
    var N = 6;
    for (var k = N - 1; k >= 0; k--) {
      var t0 = Math.pow(k / N, 1.7), t1 = Math.pow((k + 1) / N, 1.7);
      var xa = vx + s * (150 + 700 * t0), xb = vx + s * (150 + 700 * t1), ya0 = vy - 130 - (vy - 130 + 60) * t0, ya1 = vy - 130 - (vy - 130 + 60) * t1, yb0 = vy + 150 + (H - vy - 150 + 80) * t0, yb1 = vy + 150 + (H - vy - 150 + 80) * t1;
      var sh = 0.35 + 0.65 * t1;
      c.fillStyle = lg(c, xa, 0, xb, 0, live ? [rgba('58,74,96', 1), rgba('104,124,150', 1)] : [rgba('30,40,54', 1), rgba('58,72,92', 1)]);
      poly(c, [xa, ya0, xb, ya1, xb, yb1, xa, yb0], c.fillStyle, rgba('6,9,14', 0.9), 2 + t1 * 2);
      var mx = function (f) { return xa + (xb - xa) * f; }, top = function (f) { return ya0 + (ya1 - ya0) * f; }, bot = function (f) { return yb0 + (yb1 - yb0) * f; }, at = function (f, g) { return top(f) + (bot(f) - top(f)) * g; };
      // 문 틈·계기창·표시등·손잡이
      poly(c, [mx(0.08), at(0.08, 0.06), mx(0.92), at(0.92, 0.06), mx(0.92), at(0.92, 0.94), mx(0.08), at(0.08, 0.94)], null, rgba('8,12,18', 0.6), 1.5);
      poly(c, [mx(0.2), at(0.2, 0.16), mx(0.8), at(0.8, 0.16), mx(0.8), at(0.8, 0.30), mx(0.2), at(0.2, 0.30)], rgba('6,12,20', 0.95), rgba('160,190,220', 0.35), 1);
      if (live || k % 2 === 0) { var gx = mx(0.36), gy = at(0.36, 0.23); glow(c, gx, gy, 30 * sh, live ? '90,230,255' : '90,200,140', 0.4); }
      var lx = mx(0.3), ly = at(0.3, 0.40), rx2 = mx(0.52), ry2 = at(0.52, 0.40);
      lamp(c, lx, ly, 3 + 5 * sh, live ? '255,70,60' : '120,40,36', live ? 0.6 : 0.12); // 빨강 = 투입(ON)
      lamp(c, rx2, ry2, 3 + 5 * sh, live ? '40,110,70' : '80,230,140', live ? 0.1 : 0.4); // 초록 = 개방(OFF)
      box(c, mx(0.72) - 3 * sh, at(0.72, 0.52), 7 * sh, 46 * sh, rgba('190,205,225', 0.6), 2);
      poly(c, [mx(0.14), at(0.14, 0.72), mx(0.86), at(0.86, 0.72), mx(0.86), at(0.86, 0.88), mx(0.14), at(0.14, 0.88)], null, rgba('8,12,18', 0.5), 1);
      for (var q = 0; q < 5; q++) line(c, mx(0.2 + q * 0.14), at(0.2 + q * 0.14, 0.75), mx(0.2 + q * 0.14), at(0.2 + q * 0.14, 0.86), rgba('8,12,18', 0.55), 2);
    }
  });
  if (live) { glow(c, vx, vy + 20, 620, '90,200,255', 0.16); c.fillStyle = lg(c, 0, vy + 150, 0, H, [rgba('120,210,255', 0.10), rgba('120,210,255', 0)]); c.fillRect(0, vy + 150, W, H - vy - 150); }
  else c.fillStyle = rgba('0,0,0', 0.18), c.fillRect(0, 0, W, H);
  finish(c, 28, live ? 0.5 : 0.7);
}
function control(c, v) {
  var al = v === 'alarm', A = al ? '255,70,60' : '80,230,170', B = al ? '255,120,90' : '90,200,255';
  bgFill(c, al ? ['#17080b', '#2a0f14', '#0d0507'] : ['#060c14', '#0e1b28', '#05090f']);
  var r = rng(55);
  // 계전기반 벽
  for (var col = 0; col < 8; col++) {
    var x = 40 + col * 192; box(c, x, 70, 176, 520, al ? '#1e1216' : '#111a26', 6, rgba('150,180,210', 0.14), 2);
    for (var row = 0; row < 4; row++) {
      var y = 90 + row * 124; box(c, x + 14, y, 148, 106, al ? '#120a0d' : '#0a111b', 5, rgba('150,180,210', 0.10), 1);
      box(c, x + 24, y + 12, 86, 34, rgba(A, 0.16), 3, rgba(A, 0.5), 1);
      for (var q = 0; q < 4; q++) box(c, x + 30, y + 19 + q * 6, 20 + r() * 50, 2.5, rgba(A, 0.75));
      for (q = 0; q < 5; q++) { var on = r() < (al ? 0.7 : 0.35); circ(c, x + 124 + (q % 2) * 16, y + 16 + Math.floor(q / 2) * 14, 3.4, rgba(on ? A : '70,84,100', on ? 0.95 : 0.6)); }
      for (q = 0; q < 6; q++) box(c, x + 24 + q * 21, y + 62, 14, 26, rgba('160,180,205', 0.12), 2);
    }
  }
  glow(c, 800, 330, 900, A, al ? 0.24 : 0.10);
  // 조작대와 화면
  c.fillStyle = lg(c, 0, 640, 0, H, [al ? '#1c0d10' : '#0e1722', '#04070b']); c.fillRect(0, 640, W, H - 640);
  poly(c, [140, 690, 1460, 690, 1600, 900, 0, 900], al ? '#12090b' : '#0a121c');
  [[330, 560], [640, 540], [960, 540], [1270, 560]].forEach(function (m, i) {
    box(c, m[0] - 130, m[1], 260, 150, '#05080d', 8, rgba(B, 0.35), 2); box(c, m[0] - 118, m[1] + 12, 236, 126, rgba(B, 0.10), 4);
    c.strokeStyle = rgba(A, 0.85); c.lineWidth = 2.5; c.beginPath(); for (var k = 0; k <= 40; k++) { var px = m[0] - 108 + k * 5.4, py = m[1] + 74 + Math.sin(k * 0.52 + i) * (al && i === 1 ? 44 : 20) * (al && i === 1 && k > 24 ? 1.2 : 0.8); c[k ? 'lineTo' : 'moveTo'](px, py); } c.stroke();
    box(c, m[0] - 12, m[1] + 150, 24, 30, '#05080d'); glow(c, m[0], m[1] + 70, 190, B, 0.14);
  });
  if (al) { c.fillStyle = rgba('255,40,40', 0.07); c.fillRect(0, 0, W, H); lamp(c, 800, 40, 12, '255,60,50', 0.8); }
  finish(c, 29, 0.66);
}
function dispatch(c) {
  bgFill(c, ['#050a13', '#0c1a2b', '#04080e']);
  var r = rng(66);
  // 대형 계통 화면
  box(c, 110, 60, 1380, 470, '#04080f', 12, rgba('110,180,240', 0.4), 3);
  var nodes = []; for (var i = 0; i < 26; i++) nodes.push([190 + r() * 850, 110 + r() * 370]);
  c.lineWidth = 2.5; nodes.forEach(function (n, i) { var best = null, bd = 1e9; nodes.forEach(function (m, j) { if (j <= i) return; var d = Math.hypot(n[0] - m[0], n[1] - m[1]); if (d < bd) { bd = d; best = m; } }); if (best) { c.strokeStyle = rgba('90,210,255', 0.55); c.beginPath(); c.moveTo(n[0], n[1]); c.lineTo(best[0], n[1]); c.lineTo(best[0], best[1]); c.stroke(); } });
  nodes.forEach(function (n, i) { box(c, n[0] - 6, n[1] - 6, 12, 12, rgba(i % 7 === 0 ? '255,200,90' : '120,240,180', 0.95), 2); glow(c, n[0], n[1], 26, '120,240,180', 0.3); });
  // 주파수 추이 칸
  box(c, 1100, 100, 350, 180, rgba('90,210,255', 0.06), 6, rgba('90,210,255', 0.4), 1.5); line(c, 1110, 190, 1440, 190, rgba('255,255,255', 0.25), 1);
  c.strokeStyle = rgba('120,240,180', 0.95); c.lineWidth = 3; c.beginPath(); for (i = 0; i <= 60; i++) { var px = 1112 + i * 5.4, py = 190 + Math.sin(i * 0.31) * 9 + Math.sin(i * 0.9) * 4; c[i ? 'lineTo' : 'moveTo'](px, py); } c.stroke();
  box(c, 1100, 310, 350, 180, rgba('90,210,255', 0.06), 6, rgba('90,210,255', 0.4), 1.5);
  for (i = 0; i < 9; i++) { var hh = 30 + r() * 110; box(c, 1124 + i * 36, 474 - hh, 22, hh, rgba(i % 3 ? '90,210,255' : '255,200,90', 0.75), 2); }
  glow(c, 800, 300, 900, '70,170,255', 0.18);
  // 관제석
  c.fillStyle = lg(c, 0, 600, 0, H, ['#0e1826', '#03060a']); c.fillRect(0, 600, W, H - 600);
  for (var row = 0; row < 2; row++) for (i = 0; i < 5 + row; i++) {
    var sc = 0.75 + row * 0.5, x = 160 + i * (1280 / (4 + row)) - row * 60, y = 640 + row * 110;
    box(c, x - 90 * sc, y, 180 * sc, 22 * sc, '#060b12', 4); box(c, x - 60 * sc, y - 74 * sc, 120 * sc, 70 * sc, '#03060b', 5, rgba('90,210,255', 0.4), 1.5); box(c, x - 52 * sc, y - 68 * sc, 104 * sc, 58 * sc, rgba('90,210,255', 0.16), 3); glow(c, x, y - 40 * sc, 90 * sc, '90,210,255', 0.16);
    ell(c, x + 4 * sc, y - 4 * sc, 26 * sc, 30 * sc, '#02040a'); box(c, x - 34 * sc, y + 10 * sc, 76 * sc, 110 * sc, '#02040a', 18 * sc);
  }
  finish(c, 30, 0.66);
}

/* ───────── 케이블 · 모선 ───────── */
function cableRun(c, y0, y1, th0, th1, cols, glowCol, ga) {
  // 왼쪽 앞(굵게)에서 오른쪽 뒤(가늘게)로
  var g = lg(c, 0, y0 - th0, 0, y0 + th0, cols);
  c.fillStyle = g; c.beginPath(); c.moveTo(-40, y0 - th0 / 2); c.lineTo(W + 40, y1 - th1 / 2); c.lineTo(W + 40, y1 + th1 / 2); c.lineTo(-40, y0 + th0 / 2); c.closePath(); c.fill();
  c.strokeStyle = rgba('255,255,255', 0.10); c.lineWidth = 2; c.beginPath(); c.moveTo(-40, y0 - th0 * 0.26); c.lineTo(W + 40, y1 - th1 * 0.26); c.stroke();
  if (glowCol) for (var i = 0; i < 9; i++) { var t = i / 8, x = t * W, y = y0 + (y1 - y0) * t; glow(c, x, y, (th0 + (th1 - th0) * t) * 2.6, glowCol, ga); }
}
function cable(c, v) {
  var P = { warm: { g: '255,150,70', a: 0.10, core: ['#1b1410', '#5a3a22', '#8a5a34', '#3a2516', '#120c08'], amb: '255,150,80', aa: 0.08 }, hot: { g: '255,110,40', a: 0.22, core: ['#2a120a', '#a04a1c', '#e8843c', '#6a2a10', '#1a0a05'], amb: '255,110,50', aa: 0.16 }, burn: { g: '255,70,30', a: 0.36, core: ['#3a0e06', '#d8481a', '#ffd0a0', '#a02c0c', '#200804'], amb: '255,60,30', aa: 0.26 }, cool: { g: '90,150,220', a: 0.05, core: ['#0d1118', '#2c3644', '#48566a', '#1e2632', '#080b10'], amb: '90,150,220', aa: 0.08 } }[v || 'warm'];
  bgFill(c, ['#07090d', '#12161d', '#06080b']);
  // 트레이(사다리형)
  poly(c, [-40, 560, W + 40, 520, W + 40, 560, -40, 660], '#0c1118'); for (var i = 0; i < 18; i++) { var t = i / 17, x = t * W; line(c, x, 190 + t * 150, x + 20, 600 - t * 60, rgba('60,74,92', 0.5), 6 - t * 3); }
  line(c, -40, 180, W + 40, 336, '#27303d', 14); line(c, -40, 640, W + 40, 548, '#27303d', 16);
  var dark = ['#05070a', '#1b222c', '#39434f', '#151b23', '#040507'];
  cableRun(c, 250, 360, 120, 50, dark); cableRun(c, 560, 498, 130, 54, dark);
  // 가운데의 가느다란 전선(문제의 전선)
  cableRun(c, 408, 432, 54, 24, P.core, P.g, P.a);
  if (v === 'burn' || v === 'hot') { var r = rng(44); for (i = 0; i < (v === 'burn' ? 14 : 5); i++) { var bx = 200 + r() * 1200, by = 408 + (bx / W) * 24; box(c, bx, by - 20, 40 + r() * 80, 40, rgba('20,10,6', 0.45), 14); } }
  if (v === 'burn') { clouds(c, 71, 12, 60, 330, '120,110,105', 0.22); glow(c, 800, 420, 900, '255,80,40', 0.2); }
  if (v === 'cool') clouds(c, 72, 5, 80, 300, '120,130,150', 0.08);
  c.fillStyle = rgba(P.amb, P.aa); c.fillRect(0, 0, W, H);
  finish(c, 32, 0.68);
}
function thermal(c) {
  bgFill(c, ['#1a0b3a', '#2a0f5a', '#140830']);
  var cold = ['#12063a', '#3a148a', '#6a22b0', '#2a1070', '#0c0428'], hot = ['#b02a6a', '#ff9a2a', '#fff6c0', '#ff7a1a', '#8a1a5a'];
  cableRun(c, 250, 360, 120, 50, cold); cableRun(c, 560, 498, 130, 54, cold);
  cableRun(c, 408, 432, 54, 24, hot, '255,170,60', 0.34);
  glow(c, 760, 420, 380, '255,230,150', 0.4);
  // 화면 틀(글자·숫자 없음): 십자선 · 색 띠
  c.strokeStyle = rgba('255,255,255', 0.85); c.lineWidth = 2.5; c.beginPath(); c.arc(760, 420, 44, 0, Math.PI * 2); c.stroke(); line(c, 700, 420, 736, 420, rgba('255,255,255', 0.85), 2.5); line(c, 784, 420, 820, 420, rgba('255,255,255', 0.85), 2.5); line(c, 760, 360, 760, 396, rgba('255,255,255', 0.85), 2.5); line(c, 760, 444, 760, 480, rgba('255,255,255', 0.85), 2.5);
  c.fillStyle = lg(c, 0, 180, 0, 720, ['#fff6c0', '#ff9a2a', '#d03a6a', '#6a22b0', '#12063a']); rr(c, 1490, 180, 30, 540, 6); c.fill(); c.strokeStyle = rgba('255,255,255', 0.6); c.lineWidth = 2; c.stroke();
  [[60, 60, 1, 1], [1540, 60, -1, 1], [60, 840, 1, -1], [1540, 840, -1, -1]].forEach(function (k) { line(c, k[0], k[1], k[0] + 60 * k[2], k[1], rgba('255,255,255', 0.7), 3); line(c, k[0], k[1], k[0], k[1] + 60 * k[3], rgba('255,255,255', 0.7), 3); });
  for (var y = 0; y < H; y += 4) { c.fillStyle = rgba('0,0,0', 0.10); c.fillRect(0, y, W, 1); }
  grain(c, 33, 0.05); vignette(c, 0.4);
}
function postIns(c, x, y, h) { for (var i = 0; i < 5; i++) ell(c, x, y + 8 + i * (h / 5), 24 - (i === 0 || i === 4 ? 6 : 0), 8, '#d8d2c0', rgba('0,0,0', 0.35), 1); box(c, x - 9, y, 18, h, rgba('190,184,168', 0.7)); box(c, x - 16, y + h, 32, 10, '#3a4656'); }
function busbar(c, v) {
  var arc = v === 'arc', dark = v === 'dark';
  bgFill(c, ['#080b11', '#141a24', '#07090d']);
  // 함 안쪽: 뒤판·틀
  box(c, 0, 0, W, H, lg(c, 0, 0, W, 0, ['#0b0f16', '#1a222e', '#0b0f16']));
  for (var i = 0; i < 6; i++) box(c, 120 + i * 280, 0, 14, H, '#0a0e14');
  box(c, 0, 96, W, 16, '#0a0e14'); box(c, 0, 800, W, 18, '#0a0e14');
  var bars = [[230, '120,72,40'], [450, '18,18,20'], [670, '128,132,138']]; // L1 갈색 · L2 검정 · L3 회색
  bars.forEach(function (b) {
    [300, 860, 1420].forEach(function (x) { postIns(c, x, b[0] + 34, 70); });
    var y = b[0];
    c.fillStyle = lg(c, 0, y - 44, 0, y + 44, ['#2a1206', '#9a5424', '#f0b684', '#c2713a', '#5a2a10', '#1c0c04']); poly(c, [-40, y - 46, W + 40, y - 34, W + 40, y + 34, -40, y + 46], c.fillStyle);
    c.fillStyle = rgba('255,235,210', 0.16); c.fillRect(-40, y - 30, W + 80, 6);
    [110, 1180].forEach(function (x) { box(c, x, y - 47, 46, 94, rgba(b[1], 0.96), 3, rgba('200,205,215', 0.35), 1.5); });
    [560, 1020].forEach(function (x) { for (var q = 0; q < 2; q++) for (var p = 0; p < 2; p++) circ(c, x + q * 34, y - 16 + p * 32, 7, '#59606c', rgba('0,0,0', 0.5), 1.5); });
  });
  glow(c, 800, 450, 900, '255,170,100', 0.10);
  if (arc) {
    var r = rng(88); c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, 790, 340, 760, '150,190,255', 0.55); glow(c, 790, 340, 300, '255,255,255', 0.95);
    for (var k = 0; k < 5; k++) { c.strokeStyle = rgba('235,245,255', 0.9 - k * 0.12); c.lineWidth = 9 - k * 1.5; c.beginPath(); c.moveTo(760 + k * 14, 268); for (var s = 1; s <= 6; s++) c.lineTo(760 + k * 14 + (r() - 0.5) * 70, 268 + s * 24); c.stroke(); }
    for (k = 0; k < 90; k++) { var a = r() * Math.PI * 2, d = 60 + r() * 520, sx = 790 + Math.cos(a) * d, sy = 340 + Math.sin(a) * d * 0.7; c.strokeStyle = rgba('255,210,140', 0.5 + r() * 0.5); c.lineWidth = 1 + r() * 2.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * (10 + r() * 30), sy + Math.sin(a) * (10 + r() * 30)); c.stroke(); }
    c.restore(); clouds(c, 89, 8, 20, 240, '90,90,100', 0.25);
  }
  if (dark) { c.fillStyle = rgba('0,0,4', 0.74); c.fillRect(0, 0, W, H); glow(c, 1380, 120, 260, '90,230,140', 0.10); }
  finish(c, 34, arc ? 0.4 : 0.68);
}

/* ───────── 공장 · 전동기 ───────── */
function motorUnit(c, x, y, sc, warn) {
  // 받침 · 전동기 몸통(냉각 핀) · 단자함 · 축 · 펌프
  box(c, x - 40 * sc, y + 150 * sc, 760 * sc, 30 * sc, '#0d131c', 4);
  metalH(c, x, y, 360 * sc, 170 * sc, ['#122033', '#3f6a94', '#8fb6d8', '#3b6288', '#16263a', '#0a121c'], 34 * sc);
  for (var i = 0; i < 12; i++) box(c, x + (36 + i * 24) * sc, y + 8 * sc, 8 * sc, 154 * sc, rgba('8,16,28', 0.42), 3);
  ell(c, x + 6 * sc, y + 85 * sc, 22 * sc, 82 * sc, '#1a2c42', rgba('160,200,235', 0.3), 2);
  box(c, x + 130 * sc, y - 44 * sc, 110 * sc, 50 * sc, '#22364e', 6, rgba('160,200,235', 0.3), 1.5);
  metalH(c, x + 356 * sc, y + 66 * sc, 120 * sc, 38 * sc, ['#18202c', '#8c9aac', '#dfe7f0', '#6c7a8c', '#141a24'], 6);
  box(c, x + 392 * sc, y + 50 * sc, 40 * sc, 70 * sc, '#c79a2e', 6); // 축이음 덮개(노랑)
  metalH(c, x + 470 * sc, y - 10 * sc, 200 * sc, 190 * sc, ['#141c26', '#4a5a6c', '#98a8ba', '#445466', '#10161e'], 80 * sc);
  metalV(c, x + 540 * sc, y - 170 * sc, 60 * sc, 170 * sc, ['#141c26', '#7c8c9e', '#243040'], 8); box(c, x + 524 * sc, y - 176 * sc, 92 * sc, 18 * sc, '#2a3646', 4);
  if (warn) { glow(c, x + 180 * sc, y + 80 * sc, 300 * sc, '255,150,40', 0.34); c.strokeStyle = rgba('255,170,60', 0.75); c.lineWidth = 3; rr(c, x - 6 * sc, y - 6 * sc, 372 * sc, 182 * sc, 36 * sc); c.stroke(); }
}
function peWire(c, pts) { // 보호도체: 초록-노랑
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#1f9a4a'; c.lineWidth = 9; c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke();
  c.setLineDash([16, 16]); c.strokeStyle = '#f2d43a'; c.lineWidth = 9; c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); c.setLineDash([]);
}
function factory(c, v) {
  var run = v === 'run', fault = v === 'fault';
  bgFill(c, run ? ['#16263a', '#2a4058', '#101a26'] : ['#080d15', '#131d2a', '#070b11']);
  // 지붕 트러스·고천장등
  for (var i = 0; i < 9; i++) { line(c, i * 220 - 80, 0, i * 220 + 30, 70, '#090e16', 8); line(c, i * 220 + 30, 70, i * 220 + 140, 0, '#090e16', 8); } box(c, 0, 64, W, 12, '#090e16');
  [260, 800, 1340].forEach(function (x) { box(c, x - 34, 96, 68, 16, '#1a2432', 5); if (run) { lamp(c, x, 112, 9, '255,240,210', 0.7); cone(c, x, 112, 60, 620, 640, '255,236,200', 0.10); } else { circ(c, x, 112, 7, rgba('150,170,200', 0.25)); cone(c, x, 112, 60, 420, 560, '140,170,220', 0.03); } });
  // 뒷벽: 배관 · 제어반(MCC)
  for (i = 0; i < 4; i++) metalH(c, -20, 190 + i * 34, W + 40, 16, ['#0c121b', '#3b4a5c', '#0c121b'], 8);
  for (i = 0; i < 5; i++) { var x = 60 + i * 96; box(c, x, 300, 88, 300, run ? '#32445a' : '#1a2534', 4, rgba('0,0,0', 0.5), 2); for (var k = 0; k < 4; k++) { box(c, x + 10, 314 + k * 70, 68, 58, rgba('8,12,18', 0.45), 3); lamp(c, x + 24, 330 + k * 70, 3.5, run ? '255,70,60' : '80,230,140', run ? 0.5 : 0.3); box(c, x + 44, 322 + k * 70, 24, 14, rgba('170,200,230', 0.25), 2); } }
  // 바닥
  c.fillStyle = lg(c, 0, 600, 0, H, [run ? '#34465c' : '#141d2a', run ? '#141d2a' : '#05080d']); c.fillRect(0, 600, W, H - 600);
  for (i = 0; i < 12; i++) line(c, 800 + (i - 6) * 70, 600, 800 + (i - 6) * 420, H, rgba('160,190,220', 0.05), 2);
  line(c, 0, 846, W, 846, rgba('242,212,58', run ? 0.5 : 0.22), 8);
  if (run) { // 컨베이어
    metalH(c, 1160, 500, 520, 26, ['#0c121b', '#56667a', '#0c121b'], 6); for (i = 0; i < 6; i++) circ(c, 1190 + i * 80, 536, 13, '#1a2432', rgba('160,190,220', 0.4), 2); for (i = 0; i < 3; i++) box(c, 1230 + i * 130, 452, 70, 48, '#8a6a3c', 4);
  }
  motorUnit(c, 560, 470, 1.0, fault);
  // 접지 단자대와 보호도체(전동기 외함 → 접지 모선)
  box(c, 300, 742, 200, 16, '#b97a3c', 3); peWire(c, [[620, 640], [600, 720], [470, 750]]);
  if (run) { glow(c, 800, 420, 900, '255,225,170', 0.14); } else if (fault) { c.fillStyle = rgba('255,120,30', 0.05); c.fillRect(0, 0, W, H); }
  finish(c, 35, run ? 0.45 : 0.68);
}
function motor(c) {
  bgFill(c, ['#050a13', '#0d1a2c', '#04070d']);
  var cx = 800, cy = 450; glow(c, cx, cy, 760, '80,170,255', 0.22);
  // 틀(핀) · 고정자 철심
  for (var i = 0; i < 48; i++) { var a = i / 48 * Math.PI * 2; line(c, cx + Math.cos(a) * 372, cy + Math.sin(a) * 372, cx + Math.cos(a) * 404, cy + Math.sin(a) * 404, '#22344a', 12); }
  circ(c, cx, cy, 376, '#1a2a3e', rgba('150,190,230', 0.35), 3);
  circ(c, cx, cy, 340, lg(c, cx - 340, cy - 340, cx + 340, cy + 340, ['#56667a', '#2a3644', '#4a5868']));
  for (i = 0; i < 90; i++) { a = i / 90 * Math.PI * 2; line(c, cx + Math.cos(a) * 250, cy + Math.sin(a) * 250, cx + Math.cos(a) * 340, cy + Math.sin(a) * 340, rgba('10,16,24', 0.22), 1.5); }
  // 고정자 슬롯 24개 — 세 상의 권선(L1 갈색 · L2 검정 · L3 회색 띠를 두른 구리)
  var ph = ['150,90,50', '40,40,46', '150,156,164'];
  for (i = 0; i < 24; i++) { a = (i + 0.5) / 24 * Math.PI * 2; var x = cx + Math.cos(a) * 276, y = cy + Math.sin(a) * 276; c.save(); c.translate(x, y); c.rotate(a); box(c, -34, -15, 68, 30, '#0c121a', 6); box(c, -28, -10, 56, 20, lg(c, 0, -10, 0, 10, ['#7a421c', '#f0b684', '#8c4a1e']), 5); box(c, -8, -12, 14, 24, rgba(ph[Math.floor(i / 2) % 3], 0.95), 2); c.restore(); }
  // 공극
  circ(c, cx, cy, 238, '#04070c'); circ(c, cx, cy, 238, null, rgba('110,210,255', 0.45), 3);
  // 농형 회전자: 철심 + 도체 막대 + 단락환
  circ(c, cx, cy, 226, lg(c, cx - 226, cy - 226, cx + 226, cy + 226, ['#6a7888', '#39444f', '#5a6878']));
  for (i = 0; i < 28; i++) { a = i / 28 * Math.PI * 2; circ(c, cx + Math.cos(a) * 198, cy + Math.sin(a) * 198, 11, '#cfd6de', rgba('40,48,58', 0.7), 2); }
  circ(c, cx, cy, 198, null, rgba('210,218,226', 0.25), 5);
  circ(c, cx, cy, 64, lg(c, cx - 64, cy - 64, cx + 64, cy + 64, ['#e6edf4', '#7e8c9c', '#c8d2dc']), rgba('20,26,34', 0.8), 3); box(c, cx - 9, cy - 66, 18, 22, '#2a3442', 2);
  glow(c, cx, cy, 250, '110,210,255', 0.10);
  finish(c, 36);
}

/* ───────── 지중 · 병원 · 발전기실 ───────── */
function underground(c) {
  bgFill(c, ['#0a0c0d', '#161a18', '#080a09']);
  // 흙 단면 + 전력구(둥근 굴)
  var r = rng(95); for (var i = 0; i < 900; i++) { c.fillStyle = rgba(r() < 0.5 ? '90,80,60' : '0,0,0', 0.14); c.fillRect(r() * W, r() * H, 4 + r() * 10, 2 + r() * 4); }
  c.fillStyle = lg(c, 0, 140, 0, 800, ['#1c2224', '#2b3436', '#0d1112']); rr(c, 120, 150, 1360, 640, 300); c.fill(); c.strokeStyle = rgba('120,140,150', 0.3); c.lineWidth = 8; c.stroke();
  for (i = 0; i < 8; i++) { c.strokeStyle = rgba('0,0,0', 0.25); c.lineWidth = 3; c.beginPath(); c.ellipse(800, 470, 680 - i * 60, 320 - i * 30, 0, 0, Math.PI * 2); c.stroke(); }
  glow(c, 800, 360, 560, '120,200,210', 0.10);
  // 받침대와 케이블 3가닥(삼각 배치) × 2단
  [[250, 420], [1350, 420]].forEach(function (p) { box(c, p[0] - 8, 250, 16, 460, '#10161a'); [330, 520].forEach(function (y) { box(c, p[0] - 70, y + 46, 140, 12, '#10161a'); }); });
  [330, 520].forEach(function (y, k) {
    [[0, -34], [-42, 30], [42, 30]].forEach(function (o, j) {
      var yy = y + o[1] * 0.6, th = 62;
      c.fillStyle = lg(c, 0, yy - th / 2, 0, yy + th / 2, ['#040506', '#232a30', '#454e56', '#1a2025', '#030404']); c.fillRect(120, yy - th / 2 + o[0] * 0.2, 1360, th);
      c.fillStyle = rgba('200,60,50', 0.5); c.fillRect(120, yy - th / 2 + o[0] * 0.2 + 6, 1360, 3);
    });
  });
  // 열화가 쌓인 자리(중간 접속부) — 희미한 흠
  box(c, 700, 496, 220, 84, '#15191d', 16, rgba('150,160,170', 0.3), 2); glow(c, 830, 540, 110, '170,120,255', 0.22);
  for (i = 0; i < 7; i++) line(c, 824 + (r() - 0.5) * 50, 520 + r() * 40, 824 + (r() - 0.5) * 90, 520 + r() * 50, rgba('200,170,255', 0.5), 1.5);
  // 물기
  c.fillStyle = lg(c, 0, 720, 0, 790, [rgba('100,150,160', 0.0), rgba('100,150,160', 0.14)]); c.fillRect(260, 720, 1080, 70);
  finish(c, 37, 0.74);
}
function hospital(c, v) {
  if (v === 'ups') {
    bgFill(c, ['#070c14', '#101b2a', '#060a10']);
    c.fillStyle = lg(c, 0, 690, 0, H, ['#121d2c', '#05080d']); c.fillRect(0, 690, W, H - 690);
    for (var i = 0; i < 7; i++) {
      var x = 60 + i * 214, ups = i < 2;
      box(c, x, 180, 200, 520, ups ? '#dfe6ee' : '#c9d2dc', 6, rgba('0,0,0', 0.5), 2);
      c.fillStyle = lg(c, x, 180, x, 700, [rgba('255,255,255', 0.0), rgba('10,20,40', 0.35)]); c.fillRect(x, 180, 200, 520);
      box(c, x, 180, 200, 34, '#1f4fd6');
      if (ups) { box(c, x + 40, 250, 120, 70, '#07101c', 4); box(c, x + 50, 262, 60, 8, rgba('90,210,255', 0.9)); box(c, x + 50, 280, 86, 6, rgba('90,210,255', 0.6)); box(c, x + 50, 296, 40, 6, rgba('120,240,180', 0.8)); glow(c, x + 100, 285, 120, '90,210,255', 0.25); for (var k = 0; k < 6; k++) box(c, x + 30, 370 + k * 44, 140, 30, rgba('10,20,36', 0.25), 3); }
      else for (k = 0; k < 5; k++) { box(c, x + 16, 236 + k * 90, 168, 78, rgba('10,20,36', 0.20), 4, rgba('10,20,36', 0.4), 1); for (var q = 0; q < 4; q++) box(c, x + 28 + q * 38, 250 + k * 90, 28, 50, '#27384e', 3); lamp(c, x + 174, 246 + k * 90, 3.2, '90,210,255', 0.5); }
    }
    for (i = 0; i < 3; i++) metalH(c, -20, 90 + i * 26, W + 40, 16, ['#0a1019', '#3a485a', '#0a1019'], 8);
    glow(c, 300, 300, 700, '90,180,255', 0.14);
    finish(c, 38, 0.66); return;
  }
  // 정전된 병원 복도 — 비상 조명만
  bgFill(c, ['#06090f', '#0d141f', '#05080d']);
  var vx = 800, vy = 400;
  poly(c, [0, 0, W, 0, vx + 120, vy - 110, vx - 120, vy - 110], '#0a111b');
  poly(c, [0, H, W, H, vx + 120, vy + 130, vx - 120, vy + 130], '#101a26');
  poly(c, [0, 0, vx - 120, vy - 110, vx - 120, vy + 130, 0, H], '#131e2c'); poly(c, [W, 0, vx + 120, vy - 110, vx + 120, vy + 130, W, H], '#101925');
  box(c, vx - 120, vy - 110, 240, 240, '#070b12');
  for (i = 0; i < 4; i++) { var t = Math.pow((i + 1) / 4.4, 1.7); [-1, 1].forEach(function (s) { var xa = vx + s * (120 + 680 * t), w = 90 * t + 20, top = vy - 60 - 190 * t, hh = 190 + 420 * t; poly(c, [xa, top, xa - s * w, top + 8 * t * s * 0, xa - s * w, top + hh - 14 * t, xa, top + hh], '#0b1320', rgba('120,150,190', 0.2), 2); box(c, xa - s * w * 0.6 - 10, top + 30 * t + 10, 20, 60 * t + 14, rgba('110,150,200', 0.16), 3); }); }
  for (i = 0; i < 4; i++) { t = Math.pow((i + 1) / 4, 1.8); box(c, vx - 60 * t - 24, vy - 110 - (vy - 110) * t, 120 * t + 48, 4 + 8 * t, rgba('150,170,200', 0.10)); }
  // 비상구등(초록) · 바닥 유도등
  box(c, vx - 44, vy - 96, 88, 30, '#0e3a22', 4); glow(c, vx, vy - 80, 200, '80,255,150', 0.35); box(c, vx - 36, vy - 90, 72, 18, rgba('110,255,170', 0.85), 3);
  [-1, 1].forEach(function (s) { for (var k = 1; k < 5; k++) { var tt = Math.pow(k / 4.4, 1.7); lamp(c, vx + s * (110 + 640 * tt), vy + 136 + (H - vy - 150) * tt, 2 + 4 * tt, '80,255,150', 0.3); } });
  c.fillStyle = lg(c, 0, vy + 130, 0, H, [rgba('80,255,150', 0.07), rgba('80,255,150', 0)]); c.fillRect(0, vy + 130, W, H - vy - 130);
  // 멈춘 침대 실루엣
  box(c, 250, 690, 330, 26, '#04070b', 8); box(c, 250, 650, 110, 46, '#04070b', 10); circ(c, 290, 740, 16, '#04070b'); circ(c, 540, 740, 16, '#04070b');
  finish(c, 39, 0.78);
}
function orRoom(c) {
  bgFill(c, ['#0d1a22', '#1f3a42', '#0e1a20']);
  for (var i = 0; i < 12; i++) for (var j = 0; j < 4; j++) box(c, i * 136, 60 + j * 136, 132, 132, rgba('160,220,220', 0.035), 2, rgba('0,0,0', 0.18), 1);
  c.fillStyle = lg(c, 0, 650, 0, H, ['#223e46', '#0a1418']); c.fillRect(0, 650, W, H - 650);
  // 무영등 2개
  [[660, 150, 150], [1010, 110, 110]].forEach(function (l) {
    line(c, l[0], 0, l[0], l[1] - 20, '#b8c6cc', 12); ell(c, l[0], l[1], l[2], l[2] * 0.26, '#dfe9ec', rgba('0,0,0', 0.4), 2); ell(c, l[0], l[1] + 8, l[2] * 0.86, l[2] * 0.19, rgba('255,255,255', 0.98));
    for (var k = 0; k < 6; k++) circ(c, l[0] + Math.cos(k / 6 * Math.PI * 2) * l[2] * 0.52, l[1] + 8 + Math.sin(k / 6 * Math.PI * 2) * l[2] * 0.1, l[2] * 0.1, rgba('255,255,240', 1));
    cone(c, l[0], l[1] + 14, l[2] * 1.4, l[2] * 3.6, 560, '235,255,255', 0.16); glow(c, l[0], l[1], l[2] * 2.6, '235,255,255', 0.34);
  });
  // 수술대 · 덮개
  box(c, 560, 600, 520, 34, '#b9c6ca', 12); box(c, 780, 630, 80, 150, '#6f7e84', 6); box(c, 700, 776, 240, 20, '#55646a', 8);
  c.fillStyle = '#2e8f86'; rr(c, 580, 540, 480, 70, 30); c.fill(); c.fillStyle = rgba('255,255,255', 0.14); rr(c, 600, 548, 440, 20, 10); c.fill();
  // 환자감시장치(파형 그대로 — 멈추지 않음)
  box(c, 1210, 300, 250, 170, '#06100f', 10, rgba('150,200,200', 0.5), 2); c.strokeStyle = rgba('110,255,160', 0.95); c.lineWidth = 3; c.beginPath();
  for (i = 0; i <= 46; i++) { var px = 1224 + i * 4.8, m = i % 15, py = 356 + (m === 6 ? -36 : m === 7 ? 22 : m === 8 ? -8 : 0); c[i ? 'lineTo' : 'moveTo'](px, py); } c.stroke();
  c.strokeStyle = rgba('110,210,255', 0.9); c.lineWidth = 2.5; c.beginPath(); for (i = 0; i <= 46; i++) c[i ? 'lineTo' : 'moveTo'](1224 + i * 4.8, 420 + Math.sin(i * 0.5) * 12); c.stroke();
  box(c, 1320, 470, 26, 200, '#52656a'); glow(c, 1335, 380, 220, '110,255,160', 0.14);
  // 마취기 · 기구대
  box(c, 180, 420, 190, 300, '#c3d0d4', 10, rgba('0,0,0', 0.4), 2); box(c, 200, 440, 150, 90, '#08141a', 6); box(c, 214, 454, 80, 8, rgba('110,210,255', 0.9)); box(c, 214, 474, 110, 6, rgba('110,255,160', 0.8)); glow(c, 275, 480, 150, '110,210,255', 0.16);
  finish(c, 40, 0.5);
}
function genroom(c) {
  bgFill(c, ['#0e0d0b', '#221c14', '#0c0a08']);
  for (var i = 0; i < 4; i++) metalH(c, -20, 70 + i * 30, W + 40, 18, ['#0c0b09', '#4a4032', '#0c0b09'], 9);
  c.fillStyle = lg(c, 0, 700, 0, H, ['#2a2218', '#0a0806']); c.fillRect(0, 700, W, H - 700);
  [300, 1200].forEach(function (x) { lamp(c, x, 210, 8, '255,190,110', 0.7); cone(c, x, 214, 40, 760, 560, '255,180,100', 0.10); });
  // 받침
  box(c, 240, 690, 1120, 34, '#12100c', 4);
  // 방열기(왼쪽)
  box(c, 250, 380, 150, 312, '#2c2e26', 8, rgba('0,0,0', 0.5), 2); for (i = 0; i < 12; i++) box(c, 262, 394 + i * 24, 126, 12, rgba('8,8,6', 0.6), 2); circ(c, 325, 536, 56, null, rgba('170,170,150', 0.3), 4);
  // 디젤 엔진(올리브) — 실린더 헤드 줄
  c.fillStyle = lg(c, 0, 400, 0, 690, ['#5a6238', '#7c8650', '#4a5230', '#2a2e1c']); rr(c, 410, 420, 500, 270, 14); c.fill();
  for (i = 0; i < 6; i++) { box(c, 430 + i * 78, 374, 62, 60, '#3a4026', 6, rgba('0,0,0', 0.5), 2); box(c, 446 + i * 78, 360, 30, 18, '#22261a', 4); circ(c, 461 + i * 78, 470, 12, '#22261a', rgba('200,210,160', 0.25), 2); }
  box(c, 430, 560, 460, 12, rgba('0,0,0', 0.35)); box(c, 450, 600, 120, 70, '#22261a', 8);
  // 배기관
  c.lineCap = 'round'; c.strokeStyle = '#4a4338'; c.lineWidth = 34; c.beginPath(); c.moveTo(500, 366); c.lineTo(500, 300); c.lineTo(860, 300); c.lineTo(860, 0); c.stroke(); c.strokeStyle = rgba('200,180,150', 0.2); c.lineWidth = 5; c.beginPath(); c.moveTo(492, 360); c.lineTo(492, 292); c.lineTo(852, 292); c.lineTo(852, 0); c.stroke();
  // 발전기(교류발전기) + 단자함
  metalH(c, 920, 440, 340, 240, ['#15181c', '#5c6670', '#aab4be', '#59636d', '#1a1e22'], 56); for (i = 0; i < 7; i++) box(c, 960 + i * 40, 452, 10, 216, rgba('6,8,10', 0.4), 3);
  box(c, 1010, 384, 160, 62, '#3c444c', 6, rgba('0,0,0', 0.5), 2); ell(c, 1262, 560, 22, 110, '#22262b', rgba('200,210,220', 0.3), 2);
  // 발전기 제어반 · 전환 개폐기 함
  box(c, 1400, 330, 150, 380, '#39424c', 6, rgba('0,0,0', 0.5), 2); box(c, 1420, 356, 110, 70, '#07101c', 4); box(c, 1432, 370, 50, 8, rgba('120,240,180', 0.9)); box(c, 1432, 388, 76, 6, rgba('255,200,90', 0.8)); lamp(c, 1440, 456, 5, '120,240,180', 0.5); lamp(c, 1470, 456, 5, '255,200,90', 0.4); lamp(c, 1500, 456, 5, '255,70,60', 0.3);
  box(c, 40, 300, 140, 410, '#30383f', 6, rgba('0,0,0', 0.5), 2); box(c, 60, 330, 100, 120, rgba('8,10,12', 0.5), 4);
  glow(c, 660, 520, 760, '255,170,80', 0.12);
  finish(c, 41, 0.66);
}

/* ───────── 방 · 연구소 ───────── */
function room(c, v) {
  var lit = v === 'lit';
  bgFill(c, lit ? ['#2a2630', '#4a3f3c', '#2a2220'] : ['#080b14', '#101626', '#07090f']);
  // 창(밤의 도시)
  box(c, 980, 120, 470, 380, '#0a1226', 6);
  c.save(); c.beginPath(); c.rect(980, 120, 470, 380); c.clip(); bgFillRect(c, 980, 120, 470, 380, ['#0a1230', '#1d2c58']); stars(c, 6, 70, 330, 0.6);
  skyline(c, { seed: 70, base: 500, minH: 60, maxH: 260, wMin: 30, wMax: 80, col: '#0a1124', lit: 0.5, cell: 10, x0: 970, x1: 1460 }); c.restore();
  box(c, 980, 120, 470, 380, null, 4, lit ? '#d9cbb8' : '#27304a', 12); line(c, 1215, 120, 1215, 500, lit ? '#d9cbb8' : '#27304a', 8); box(c, 960, 500, 510, 18, lit ? '#e6d9c6' : '#27304a', 4);
  if (!lit) cone(c, 1215, 500, 470, 900, 400, '120,150,220', 0.07);
  // 책장
  box(c, 90, 150, 330, 470, lit ? '#6a4a34' : '#141a28', 6); for (var i = 0; i < 4; i++) { box(c, 104, 166 + i * 112, 302, 98, lit ? '#3c2a1e' : '#0b101b', 3); var r = rng(120 + i), x = 110; while (x < 390) { var w = 12 + r() * 16, h = 60 + r() * 30, hue = ['#b5524a', '#4a7fb5', '#d9b25a', '#5a9a72', '#8a6ab5', '#d9d2c4'][Math.floor(r() * 6)]; box(c, x, 264 + i * 112 - h, w, h, lit ? hue : rgba('60,72,100', 0.6), 2); x += w + 2; } }
  // 책상
  c.fillStyle = lg(c, 0, 640, 0, 690, lit ? ['#c79a6a', '#9a7048'] : ['#1a2030', '#121826']); c.fillRect(0, 640, W, 60); box(c, 0, 696, W, H - 696, lit ? '#5a4030' : '#0a0e18');
  // 책 · 공책
  poly(c, [520, 640, 760, 640, 790, 600, 550, 600], lit ? '#f4efe4' : '#27304a'); line(c, 655, 600, 640, 640, lit ? '#c9c0ae' : '#1a2238', 3);
  for (i = 0; i < 6; i++) line(c, 560 + i * 4, 608 + i * 5, 640 + i * 3, 608 + i * 5, lit ? rgba('90,90,110', 0.4) : rgba('120,140,180', 0.12), 2);
  poly(c, [820, 646, 990, 646, 1010, 612, 840, 612], lit ? '#fffdf4' : '#222a42'); for (i = 0; i < 4; i++) line(c, 850, 620 + i * 7, 990 - i * 4, 620 + i * 7, lit ? rgba('80,110,200', 0.35) : rgba('120,140,180', 0.1), 1.5);
  // 하얀 LED 스탠드
  box(c, 300, 628, 150, 16, lit ? '#f4f6f8' : '#3a4460', 8); c.lineCap = 'round'; c.strokeStyle = lit ? '#f4f6f8' : '#3a4460'; c.lineWidth = 12; c.beginPath(); c.moveTo(374, 630); c.lineTo(350, 440); c.lineTo(470, 360); c.stroke();
  c.save(); c.translate(470, 360); c.rotate(0.38); box(c, -20, -16, 200, 30, lit ? '#f4f6f8' : '#3a4460', 14); if (lit) box(c, -6, 8, 172, 8, '#fffbe6', 4); c.restore();
  if (lit) { cone(c, 548, 400, 150, 900, 250, '255,244,214', 0.30); glow(c, 548, 398, 260, '255,246,220', 0.75); glow(c, 660, 640, 620, '255,236,190', 0.34); c.fillStyle = rgba('255,230,180', 0.05); c.fillRect(0, 0, W, H); }
  else glow(c, 1215, 320, 520, '90,120,200', 0.10);
  finish(c, 42, lit ? 0.42 : 0.74);
}
function bgFillRect(c, x, y, w, h, st) { c.fillStyle = lg(c, 0, y, 0, y + h, st); c.fillRect(x, y, w, h); }
function lab(c, v) {
  var wide = v === 'wide';
  bgFill(c, ['#081018', '#12222e', '#070c12']);
  if (wide) {
    // 유리벽 너머: 태양광 패널 · 배터리 랙 · 전력변환장치
    box(c, 60, 70, 1480, 430, '#0a1622', 8, rgba('140,200,230', 0.35), 3);
    c.save(); c.beginPath(); c.rect(60, 70, 1480, 430); c.clip(); bgFillRect(c, 60, 70, 1480, 430, ['#0c1c34', '#274a6a', '#e0a070']); glow(c, 1300, 420, 420, '255,200,130', 0.5);
    for (var i = 0; i < 6; i++) { var x = 90 + i * 150; poly(c, [x, 430, x + 130, 430, x + 150, 330, x + 20, 330], '#16335e', rgba('150,200,255', 0.5), 2); for (var k = 1; k < 4; k++) line(c, x + k * 32.5 + (1 - 0) * 0, 430, x + 20 + k * 32.5, 330, rgba('150,200,255', 0.3), 1); line(c, x + 10, 380, x + 140, 380, rgba('150,200,255', 0.3), 1); box(c, x + 66, 430, 8, 50, '#0a1422'); }
    for (i = 0; i < 5; i++) { x = 1010 + i * 100; box(c, x, 250, 88, 240, '#d7dfe6', 5, rgba('0,0,0', 0.4), 2); box(c, x, 250, 88, 22, '#1f4fd6'); for (k = 0; k < 5; k++) { box(c, x + 10, 284 + k * 40, 68, 30, '#27384e', 3); lamp(c, x + 70, 290 + k * 40, 2.6, '120,240,180', 0.5); } }
    c.restore(); for (i = 1; i < 4; i++) line(c, 60 + i * 370, 70, 60 + i * 370, 500, rgba('140,200,230', 0.35), 5);
  } else {
    for (i = 0; i < 5; i++) { box(c, 80 + i * 300, 90, 250, 360, '#0d1a26', 8, rgba('140,200,230', 0.16), 2); for (k = 0; k < 3; k++) box(c, 100 + i * 300, 120 + k * 110, 210, 8, rgba('140,200,230', 0.12)); }
    glow(c, 800, 200, 700, '90,200,255', 0.10);
  }
  // 실험대
  c.fillStyle = lg(c, 0, 560, 0, 640, ['#2b3b4a', '#182430']); c.fillRect(0, 560, W, 80); box(c, 0, 636, W, H - 636, '#0b1219');
  // 직류 회로: 배터리 — 스위치 — 부하(전구) 가 하나의 닫힌 고리
  var loop = [[360, 600], [360, 420], [700, 420], [820, 420], [1220, 420], [1220, 600], [360, 600]];
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#c0392b'; c.lineWidth = 7; c.beginPath(); c.moveTo(360, 560); c.lineTo(360, 420); c.lineTo(700, 420); c.stroke(); c.beginPath(); c.moveTo(820, 420); c.lineTo(1220, 420); c.lineTo(1220, 520); c.stroke();
  c.strokeStyle = '#1b1f26'; c.beginPath(); c.moveTo(440, 600); c.lineTo(440, 690); c.lineTo(1220, 690); c.lineTo(1220, 600); c.stroke();
  // 배터리(+ 붉은 띠, − 검은 띠)
  box(c, 300, 520, 200, 110, '#22303e', 12, rgba('160,200,230', 0.4), 2); box(c, 300, 520, 60, 110, '#c0392b', 12); box(c, 440, 520, 60, 110, '#11161c', 12); box(c, 350, 506, 20, 16, '#b8c4cf', 3); box(c, 430, 510, 20, 12, '#b8c4cf', 3);
  // 스위치(닫힘)
  circ(c, 700, 420, 12, '#dfe7ee'); circ(c, 820, 420, 12, '#dfe7ee'); line(c, 700, 420, 820, 420, '#dfe7ee', 9); box(c, 690, 440, 140, 16, '#1a2530', 5);
  // 부하: 전구
  box(c, 1196, 560, 48, 50, '#8a96a2', 6); circ(c, 1220, 520, 46, rgba('255,240,200', 0.9)); glow(c, 1220, 520, 300, '255,226,160', 0.5);
  glow(c, 400, 560, 200, '255,90,70', 0.10);
  finish(c, 43, 0.6);
}
function black(c, v) {
  bgFill(c, '#000');
  if (v === 'dc') { glow(c, 800, 470, 900, '70,150,255', 0.16); c.strokeStyle = rgba('120,200,255', 0.5); c.lineWidth = 3; c.beginPath(); c.moveTo(160, 470); c.lineTo(1440, 470); c.stroke(); glow(c, 800, 470, 300, '120,200,255', 0.2); haze(c, 380, 560, '120,200,255', 0.10); grain(c, 45, 0.02); }
}
function title(c) {
  bgFill(c, ['#03061a', '#0a1840', '#1b2a5c', '#3a3560']);
  stars(c, 1, 420, 520, 1); glow(c, 380, 640, 700, '90,150,255', 0.22); glow(c, 1300, 700, 620, '255,180,110', 0.26);
  mountains(c, 4, 640, 70, '#0a1230');
  // 발전소(왼쪽): 냉각탑 · 굴뚝 · 건물
  var col = '#050a1c';
  [[150, 250, 210], [370, 220, 180]].forEach(function (t) { c.fillStyle = col; c.beginPath(); c.moveTo(t[0] - t[2] / 2, 790); c.quadraticCurveTo(t[0] - t[2] * 0.2, 790 - t[1] * 0.6, t[0] - t[2] * 0.33, 790 - t[1]); c.lineTo(t[0] + t[2] * 0.33, 790 - t[1]); c.quadraticCurveTo(t[0] + t[2] * 0.2, 790 - t[1] * 0.6, t[0] + t[2] / 2, 790); c.closePath(); c.fill(); clouds(c, t[0], 5, 790 - t[1] - 150, 790 - t[1] - 10, '160,180,230', 0.12); });
  box(c, 500, 600, 190, 190, col); box(c, 560, 410, 22, 200, col); box(c, 610, 450, 18, 160, col); lamp(c, 571, 410, 3, '255,80,70', 0.7); lamp(c, 619, 450, 3, '255,80,70', 0.7);
  var r = rng(17); for (var i = 0; i < 26; i++) { c.fillStyle = rgba('255,214,150', 0.7); c.fillRect(510 + r() * 170, 620 + r() * 150, 6, 5); }
  // 송전탑 줄
  var T = [[760, 800, 300, 3.4], [960, 792, 230, 2.6], [1110, 786, 180, 2]], all = T.map(function (t) { return tower(c, t[0], t[1], t[2], '#060b1e', t[3]); });
  for (i = 0; i < T.length; i++) for (var k = 0; k < 8; k++) { var a = all[i][k], b = i + 1 < T.length ? all[i + 1][k] : [1230, 700 + k * 3]; c.strokeStyle = rgba('8,14,36', 0.95); c.lineWidth = 1.6; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26, b[0], b[1]); c.stroke(); if (i === 0) { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(700, a[1] + 40, 640, 640 + k * 4); c.stroke(); } }
  // 밤의 도시(오른쪽)
  skyline(c, { seed: 81, base: 760, minH: 60, maxH: 230, wMin: 30, wMax: 70, col: '#0a1232', lit: 0.5, cell: 9, x0: 1180 });
  skyline(c, { seed: 82, base: 800, minH: 90, maxH: 330, wMin: 60, wMax: 130, col: '#060b20', lit: 0.55, cell: 13, x0: 1230 });
  c.fillStyle = lg(c, 0, 790, 0, H, ['#040818', '#01030a']); c.fillRect(0, 790, W, H - 790);
  c.fillStyle = lg(c, 0, 790, 0, 900, [rgba('255,190,120', 0.12), rgba('255,190,120', 0)]); c.fillRect(1100, 790, 500, 110);
  finish(c, 46, 0.55);
}

var PAINT = { black: black, busbar: busbar, cable: cable, city: city, conductor: conductor, control: control, dispatch: dispatch, factory: factory, genroom: genroom, hospital: hospital, lab: lab, motor: motor, or: orRoom, room: room, substorm: substorm, swgr: swgr, thermal: thermal, towers: towers, trcore: trcore, tryard: tryard, turbine: turbine, underground: underground, winding: winding, title: title };
function paintBg(canvas, key, variant) {
  canvas.width = W; canvas.height = H; var c = canvas.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  var f = PAINT[key];
  try { if (f) f(c, variant); else { bgFill(c, ['#070b14', '#101a2a', '#05080e']); glow(c, 800, 450, 700, '70,150,255', 0.16); finish(c, 1); } }
  catch (e) { bgFill(c, '#0a0f18'); if (window.console) console.warn('배경 그리기 실패', key, variant, e); }
  return !!f;
}

/* ═════════ 인물(벡터) ═════════
   표정: neutral smile surprise fear serious anger relief · 입은 .m-c(다문 입) / .m-o(벌린 입) 두 벌 — 말할 때만 번갈아 보인다. */
var OL = ' stroke="#0b1018" stroke-width="3" stroke-linejoin="round"';
function R(x, y, w, h, f, rx, ex) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + f + '"' + (ex || '') + '/>'; }
function C(x, y, r, f, ex) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (ex || '') + '/>'; }
function EL(x, y, rx, ry, f, ex) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (ex || '') + '/>'; }
function PA(d, f, ex) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (ex || '') + '/>'; }
function LN(x1, y1, x2, y2, s, w, ex) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + s + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"' + (ex || '') + '/>'; }
function ST(s, w) { return ' stroke="' + s + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"'; }

var EX = {
  neutral: { eo: 1, brow: [0, 0], mouth: 'flat' },
  smile: { eo: 0.92, brow: [-4, -2], mouth: 'smile', blush: 1 },
  surprise: { eo: 1.2, pup: 0.72, brow: [-13, 0], mouth: 'o' },
  fear: { eo: 1.16, pup: 0.56, brow: [-9, -15], mouth: 'wavy', sweat: 1 },
  serious: { eo: 0.78, brow: [4, 8], mouth: 'line' },
  anger: { eo: 0.8, brow: [3, 17], mouth: 'shout', vein: 1 },
  relief: { closed: 1, brow: [-3, -5], mouth: 'soft', blush: 1, puff: 1 }
};
/* 얼굴: 머리 가운데를 (0,0), 반지름 약 75로 본 좌표 */
function face(eyeCol, browCol, ex, o) {
  o = o || {}; var E = EX[ex] || EX.neutral, s = '', eo = (E.eo || 1) * (o.eo || 1), my = 50;
  if (E.blush) s += EL(-46, 36, 13, 7, 'rgba(255,120,120,0.30)') + EL(46, 36, 13, 7, 'rgba(255,120,120,0.30)');
  [-1, 1].forEach(function (sd) {
    var x = sd * 30, ey = 14, erx = 13.5, ery = 17 * eo, pp = E.pup || 1;
    if (E.closed) s += PA('M' + (x - erx) + ' ' + (ey + 2) + ' Q' + x + ' ' + (ey + 13) + ' ' + (x + erx) + ' ' + (ey + 2), null, ST('#1b2233', 3.6));
    else s += '<g class="eye">' + EL(x, ey, erx, ery, '#ffffff') + EL(x, ey + 1.5, erx * 0.8 * pp, ery * 0.88 * pp, eyeCol) + EL(x, ey + 3, erx * 0.38 * pp, ery * 0.46 * pp, '#0c1220') + C(x - erx * 0.3, ey - ery * 0.36, 3.6, '#ffffff') + C(x + erx * 0.3, ey + ery * 0.4, 1.8, 'rgba(255,255,255,0.7)')
      + PA('M' + (x - erx - 2) + ' ' + (ey - ery * 0.5) + ' Q' + x + ' ' + (ey - ery - 6) + ' ' + (x + erx + 2) + ' ' + (ey - ery * 0.5), null, ST('#1b2233', 3.8)) + '</g>';
    var by = -16 + E.brow[0], tl = E.brow[1], xin = x - sd * 14, xout = x + sd * 16;
    s += PA('M' + xin + ' ' + (by + tl * 0.5) + ' Q' + x + ' ' + (by - 3) + ' ' + xout + ' ' + (by - tl * 0.5), null, ST(browCol, 4.2));
  });
  s += PA('M-2 32 Q0 36 3 32', null, ST('rgba(120,70,50,0.45)', 2));
  if (!o.mask) {
    var mc, mo, dk = '#5a1f24';
    if (E.mouth === 'smile') { mc = PA('M-13 ' + (my - 3) + ' Q0 ' + (my + 11) + ' 13 ' + (my - 3), null, ST('#7a2b2b', 3)); mo = PA('M-12 ' + (my - 3) + ' Q0 ' + (my + 16) + ' 12 ' + (my - 3) + ' Z', dk, ST('#7a2b2b', 2)); }
    else if (E.mouth === 'o') { mc = EL(0, my + 2, 6, 8, dk); mo = EL(0, my + 3, 8, 11, dk); }
    else if (E.mouth === 'wavy') { mc = PA('M-13 ' + my + ' q4.3 -6 8.6 0 t8.6 0 t8.6 0', null, ST('#7a2b2b', 3)); mo = EL(0, my + 2, 11, 8, dk); }
    else if (E.mouth === 'line') { mc = PA('M-9 ' + my + ' L9 ' + my, null, ST('#7a2b2b', 3)); mo = EL(0, my + 1, 7, 5, dk); }
    else if (E.mouth === 'shout') { mc = PA('M-11 ' + (my - 4) + ' L11 ' + (my - 4) + ' L8 ' + (my + 7) + ' L-8 ' + (my + 7) + ' Z', dk, ST('#7a2b2b', 2)) + R(-8, my - 4, 16, 3.4, '#ffffff'); mo = PA('M-13 ' + (my - 6) + ' L13 ' + (my - 6) + ' L9 ' + (my + 11) + ' L-9 ' + (my + 11) + ' Z', dk, ST('#7a2b2b', 2)) + R(-10, my - 6, 20, 3.6, '#ffffff'); }
    else if (E.mouth === 'soft') { mc = PA('M-9 ' + (my - 1) + ' Q0 ' + (my + 6) + ' 9 ' + (my - 1), null, ST('#7a2b2b', 3)); mo = EL(0, my + 2, 7, 5, dk); }
    else { mc = PA('M-8 ' + my + ' Q0 ' + (my + 3) + ' 8 ' + my, null, ST('#7a2b2b', 3)); mo = EL(0, my + 2, 7, 6, dk); }
    s += '<g class="m-c">' + mc + '</g><g class="m-o">' + mo + '</g>';
  }
  if (E.sweat) s += PA('M58 -20 Q50 -2 58 4 Q66 -2 58 -20 Z', 'rgba(150,210,255,0.9)', ST('#5a9ad0', 1.5));
  if (E.vein) s += PA('M48 -50 l8 6 M56 -52 l-2 10 M46 -42 l10 0', null, ST('#d23b3b', 3));
  if (E.puff) s += EL(40, 62, 9, 5, 'rgba(255,255,255,0.5)') + EL(54, 66, 5, 3, 'rgba(255,255,255,0.35)');
  return s;
}
var HEAD = 'M-72 -8 Q-72 72 0 84 Q72 72 72 -8 Q72 -80 0 -82 Q-72 -80 -72 -8Z';
function headBase(skin) { return EL(-71, 12, 9, 13, skin, OL) + EL(71, 12, 9, 13, skin, OL) + PA(HEAD, skin, OL) + PA('M-60 30 Q-40 78 0 82 Q40 78 60 30 Q40 66 0 70 Q-40 66 -60 30Z', 'rgba(190,120,90,0.14)'); }
var HAIR = {
  electron: function (c, hi) { return { back: PA('M-84 6 Q-94 -92 0 -98 Q94 -92 84 6 Q90 54 64 76 L-64 76 Q-90 54 -84 6Z', c, OL), front: PA('M-78 2 Q-86 -90 0 -94 Q86 -90 78 2 Q64 -38 46 -52 Q40 -18 22 -50 Q8 -14 -8 -50 Q-24 -18 -40 -50 Q-58 -30 -78 2Z', c, OL) + PA('M-6 -92 Q4 -128 28 -118 Q12 -110 8 -90Z', c, OL) + PA('M-50 -62 Q-10 -84 38 -68', null, ST(hi, 5) + ' opacity="0.55"') }; },
  elder: function (c, hi) { return { back: PA('M-80 4 Q-92 -96 0 -102 Q92 -96 80 4 Q84 40 66 62 L-66 62 Q-84 40 -80 4Z', c, OL), front: PA('M-74 -8 Q-76 -86 0 -92 Q76 -86 74 -8 Q60 -50 0 -56 Q-60 -50 -74 -8Z', c, OL) + PA('M-54 -62 Q-10 -86 50 -66 M-40 -74 Q0 -92 36 -78', null, ST(hi, 3) + ' opacity="0.7"') + PA('M-52 22 l-9 4 M52 22 l9 4', null, ST('rgba(120,80,60,0.5)', 2)) }; },
  short: function (c, hi) { return { back: PA('M-80 2 Q-88 -92 0 -96 Q88 -92 80 2 Q82 30 70 44 L-70 44 Q-82 30 -80 2Z', c, OL), front: PA('M-76 -2 Q-82 -88 0 -92 Q82 -88 76 -2 Q66 -40 30 -52 Q-10 -30 -50 -46 Q-66 -30 -76 -2Z', c, OL) + PA('M-44 -64 Q0 -82 44 -62', null, ST(hi, 4) + ' opacity="0.45"') }; },
  child: function (c, hi) { return { back: PA('M-84 10 Q-92 -92 0 -98 Q92 -92 84 10 Q86 46 66 62 L-66 62 Q-86 46 -84 10Z', c, OL), front: PA('M-78 6 Q-86 -90 0 -94 Q86 -90 78 6 Q70 -26 54 -34 Q20 -24 -54 -34 Q-70 -26 -78 6Z', c, OL) + PA('M-46 -66 Q0 -84 46 -66', null, ST(hi, 5) + ' opacity="0.4"') }; },
  none: function () { return { back: '', front: '' }; }
};
/* 몸틀 */
var FR = {
  young: { hx: 200, hy: 196, hs: 1, sy: 292, sw: 74, ww: 60, hem: 520, leg: 846, aw: 34, al: 214, lw: 48 },
  adult: { hx: 200, hy: 138, hs: 0.74, sy: 212, sw: 90, ww: 74, hem: 478, leg: 852, aw: 38, al: 268, lw: 54 },
  slim: { hx: 200, hy: 138, hs: 0.72, sy: 212, sw: 78, ww: 62, hem: 478, leg: 852, aw: 32, al: 268, lw: 46 }
};
function figure(o, ex) {
  var f = FR[o.frame || 'young'], cx = 200, s = '', hem = o.hem || f.hem, hair = (HAIR[o.hair] || HAIR.short)(o.hairCol, o.hairHi || '#ffffff');
  // 다리 · 신발
  [-1, 1].forEach(function (sd) { var lx = cx + sd * (f.lw / 2 + 5) - f.lw / 2; s += R(lx, f.hem - 30, f.lw, f.leg - f.hem + 30, o.legs, 14, OL) + R(lx - 5, f.leg - 8, f.lw + 10, 42, o.shoes, 14, OL) + (o.sole ? R(lx - 5, f.leg + 22, f.lw + 10, 12, o.sole, 6) : ''); });
  if (o.legDetail) s += o.legDetail(f);
  // 팔
  [-1, 1].forEach(function (sd) { var ax = cx + sd * (f.sw - 4) - f.aw / 2; s += '<g transform="rotate(' + (sd * -5) + ' ' + (cx + sd * f.sw) + ' ' + f.sy + ')">' + C(ax + f.aw / 2, f.sy + f.al + 6, f.aw / 2 - 2, o.skin, OL) + R(ax, f.sy - 4, f.aw, f.al, o.main, f.aw / 2, OL) + (o.cuff ? R(ax, f.sy + f.al - 34, f.aw, 30, o.cuff, 10, OL) : '') + '</g>'; });
  // 몸통(윗옷)
  var tp = 'M' + (cx - f.sw) + ' ' + (f.sy + 14) + ' Q' + (cx - f.sw) + ' ' + (f.sy - 6) + ' ' + (cx - f.sw + 26) + ' ' + (f.sy - 8) + ' L' + (cx + f.sw - 26) + ' ' + (f.sy - 8) + ' Q' + (cx + f.sw) + ' ' + (f.sy - 6) + ' ' + (cx + f.sw) + ' ' + (f.sy + 14) + ' L' + (cx + (o.hemW || f.ww)) + ' ' + hem + ' L' + (cx - (o.hemW || f.ww)) + ' ' + hem + ' Z';
  s += '<clipPath id="tc-' + o.id + '"><path d="' + tp + '"/></clipPath>' + PA(tp, o.main, OL);
  s += '<g clip-path="url(#tc-' + o.id + ')">' + (o.detail ? o.detail(f, cx, hem) : '') + PA('M' + (cx + f.sw * 0.4) + ' ' + f.sy + ' L' + (cx + f.sw + 10) + ' ' + f.sy + ' L' + (cx + f.ww + 20) + ' ' + hem + ' L' + (cx + f.ww * 0.5) + ' ' + hem + ' Z', 'rgba(0,10,30,0.13)') + '</g>' + PA(tp, 'none', OL);
  if (o.over) s += o.over(f, cx, hem);
  // 목 · 머리
  s += R(cx - 16 * f.hs - 2, f.hy + 62 * f.hs, 32 * f.hs + 4, 34 * f.hs + 8, o.skinSh || o.skin, 8, OL);
  if (o.collar) s += o.collar(f, cx);
  s += '<g transform="translate(' + f.hx + ' ' + f.hy + ') scale(' + f.hs + ')">' + hair.back + headBase(o.skin) + face(o.eye, o.brow || o.hairCol, ex, { eo: o.eo, mask: o.mask }) + hair.front + (o.headExtra ? o.headExtra(ex) : '') + '</g>';
  return s;
}
function pinShape(shape, x, y, col) {
  var g = C(x, y, 15, col, ' opacity="0.28"');
  var st = ST('#ffffff', 2);
  if (shape === 'triangle') g += PA('M' + x + ' ' + (y - 10) + ' L' + (x + 10) + ' ' + (y + 8) + ' L' + (x - 10) + ' ' + (y + 8) + ' Z', col, st);
  else if (shape === 'square') g += R(x - 8, y - 8, 16, 16, col, 2, st);
  else if (shape === 'diamond') g += PA('M' + x + ' ' + (y - 11) + ' L' + (x + 9) + ' ' + y + ' L' + x + ' ' + (y + 11) + ' L' + (x - 9) + ' ' + y + ' Z', col, st);
  else if (shape === 'pentagon') { var d = ''; for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * Math.PI * 2 / 5; d += (i ? 'L' : 'M') + (x + Math.cos(a) * 10.5).toFixed(1) + ' ' + (y + Math.sin(a) * 10.5).toFixed(1); } g += PA(d + 'Z', col, st); }
  else if (shape === 'cross') g += PA('M' + (x - 3.5) + ' ' + (y - 10) + ' h7 v6.5 h6.5 v7 h-6.5 v6.5 h-7 v-6.5 h-6.5 v-7 h6.5 Z', col, ST('#9fb4d6', 1.5));
  else if (shape === 'star') { d = ''; for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; var rr2 = i % 2 ? 5 : 11.5; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr2).toFixed(1) + ' ' + (y + Math.sin(a) * rr2).toFixed(1); } g += PA(d + 'Z', col, st); }
  else g += C(x, y, 8.5, col, st);
  return g;
}
var PIN = { E1: ['triangle', '#2fe0d8'], E2: ['circle', '#a06bff'], E3: ['square', '#ffb432'], E4: ['diamond', '#3ddc6a'], E5: ['pentagon', '#16b8a6'], E6: ['cross', '#ffffff'], E7: ['star', '#ffd23f'], ED: ['circle', '#ff8a2a'], NEW: ['circle', '#c9d3df'], OLD1: ['circle', '#2fe0d8'], OLD2: ['circle', '#a06bff'], OLD4: ['circle', '#3ddc6a'], OLD5: ['circle', '#16b8a6'], OLD_DC: ['circle', '#ff8a2a'] };
function jacketDetail(a, b, dk) { // 탐험 재킷: a 바탕 · b 포인트
  return function (f, cx, hem) {
    return PA('M' + (cx - f.sw - 4) + ' ' + (f.sy - 12) + ' L' + (cx + f.sw + 4) + ' ' + (f.sy - 12) + ' L' + (cx + f.sw + 4) + ' ' + (f.sy + 44) + ' Q' + cx + ' ' + (f.sy + 26) + ' ' + (cx - f.sw - 4) + ' ' + (f.sy + 44) + ' Z', b)
      + PA('M' + (cx - f.sw - 4) + ' ' + (f.sy + 44) + ' L' + (cx - f.sw + 22) + ' ' + (f.sy + 40) + ' L' + (cx - f.ww + 20) + ' ' + hem + ' L' + (cx - f.ww - 8) + ' ' + hem + ' Z', b)
      + PA('M' + (cx + f.sw + 4) + ' ' + (f.sy + 44) + ' L' + (cx + f.sw - 22) + ' ' + (f.sy + 40) + ' L' + (cx + f.ww - 20) + ' ' + hem + ' L' + (cx + f.ww + 8) + ' ' + hem + ' Z', b)
      + LN(cx, f.sy + 20, cx, hem, dk, 3) + R(cx - 70, hem - 22, 140, 16, '#1a2233') + R(cx - 9, hem - 23, 18, 18, '#c7d2e4', 3)
      + R(cx - 44, f.sy + 96, 30, 22, 'rgba(0,0,0,0.07)', 4, ST(dk, 2)) + R(cx + 14, f.sy + 96, 30, 22, 'rgba(0,0,0,0.07)', 4, ST(dk, 2));
  };
}
function jacketCollar(b) { return function (f, cx) { return PA('M' + (cx - 36) + ' ' + (f.sy - 22) + ' L' + cx + ' ' + (f.sy + 12) + ' L' + (cx + 36) + ' ' + (f.sy - 22) + ' L' + (cx + 42) + ' ' + (f.sy + 2) + ' L' + cx + ' ' + (f.sy + 32) + ' L' + (cx - 42) + ' ' + (f.sy + 2) + ' Z', b, OL); }; }
function coatDetail(trim) {
  return function (f, cx, hem) {
    return PA('M' + (cx - 30) + ' ' + (f.sy - 10) + ' L' + cx + ' ' + (f.sy + 70) + ' L' + (cx + 30) + ' ' + (f.sy - 10) + ' Z', '#6c7890') + PA('M' + (cx - 30) + ' ' + (f.sy - 10) + ' L' + cx + ' ' + (f.sy + 70) + ' L' + (cx - 8) + ' ' + hem + ' M' + (cx + 30) + ' ' + (f.sy - 10) + ' L' + cx + ' ' + (f.sy + 70) + ' L' + (cx + 8) + ' ' + hem, null, ST(trim, 5))
      + R(cx - 120, hem - 16, 240, 8, trim) + C(cx + 16, f.sy + 130, 5, trim) + C(cx + 16, f.sy + 190, 5, trim) + C(cx + 16, f.sy + 250, 5, trim)
      + R(cx - 62, f.sy + 210, 40, 6, trim, 2) + R(cx + 30, f.sy + 210, 40, 6, trim, 2);
  };
}
function electronFig(id, ex) { var p = PIN[id] || PIN.NEW; return figure({ id: id, frame: 'young', hair: 'electron', hairCol: '#16224f', hairHi: '#6f9bff', eye: '#8fd4ff', brow: '#16224f', skin: '#fbeee6', skinSh: '#ecd6cb', main: '#f3f7fc', cuff: '#1f4fd6', legs: '#1b2434', shoes: '#f3f7fc', sole: '#1f4fd6', detail: jacketDetail('#f3f7fc', '#1f4fd6', '#b9c6dc'), collar: jacketCollar('#173fb0'), over: function (f, cx) { return pinShape(p[0], cx + 46, f.sy + 22, p[1]); } }, ex); }
function elderFig(id, ex) { var p = PIN[id] || PIN.OLD1; return figure({ id: id, frame: 'adult', hair: 'elder', hairCol: '#cfd6df', hairHi: '#ffffff', eye: '#6f86a6', brow: '#aab3bf', skin: '#f1ddd0', skinSh: '#dcc3b4', eo: 0.86, main: '#2c313b', cuff: '#c07a3e', legs: '#1c2028', shoes: '#15181e', hem: 716, hemW: 96, detail: coatDetail('#c07a3e'), collar: function (f, cx) { return PA('M' + (cx - 44) + ' ' + (f.sy - 16) + ' L' + (cx - 8) + ' ' + (f.sy + 40) + ' L' + (cx - 46) + ' ' + (f.sy + 30) + ' Z M' + (cx + 44) + ' ' + (f.sy - 16) + ' L' + (cx + 8) + ' ' + (f.sy + 40) + ' L' + (cx + 46) + ' ' + (f.sy + 30) + ' Z', '#3a404c', ST('#c07a3e', 3)); }, over: function (f, cx) { return pinShape('circle', cx + 40, f.sy + 44, p[1]); } }, ex); }
var KSKIN = '#f6d9c2', KSKSH = '#e2bfa6', KHAIR = '#1c1a1f';
var HUMAN = {
  PEER: function (ex) { return figure({ id: 'PEER', frame: 'young', hair: 'short', hairCol: '#8a7460', hairHi: '#d9c8b4', eye: '#8b97a6', brow: '#6a5848', skin: '#f6e6dc', skinSh: '#e4cfc2', main: '#3a404b', cuff: '#a9c8e8', legs: '#1b2028', shoes: '#2a2f38', sole: '#a9c8e8', detail: jacketDetail('#3a404b', '#a9c8e8', '#20242c'), collar: jacketCollar('#7fa6cc') }, ex); },
  REL: function (ex) { return figure({ id: 'REL', frame: 'adult', hair: 'short', hairCol: '#0d0e12', hairHi: '#5a6070', eye: '#5d6a7c', brow: '#0d0e12', skin: KSKIN, skinSh: KSKSH, eo: 0.84, main: '#15171c', cuff: '#c22a3a', legs: '#101216', shoes: '#0a0b0e',
    detail: function (f, cx, hem) { return LN(cx, f.sy, cx, hem, '#c22a3a', 5) + R(cx - 96, f.sy - 12, 44, 12, '#c22a3a') + R(cx + 52, f.sy - 12, 44, 12, '#c22a3a') + R(cx - 62, f.sy + 60, 46, 30, '#061016', 4, ST('#c22a3a', 2)) + R(cx - 56, f.sy + 68, 22, 4, '#57f0a0') + R(cx - 56, f.sy + 77, 32, 4, '#57f0a0') + C(cx + 16, f.sy + 60, 4, '#c22a3a') + C(cx + 16, f.sy + 110, 4, '#c22a3a') + C(cx + 16, f.sy + 160, 4, '#c22a3a') + R(cx - 80, hem - 30, 160, 12, '#c22a3a'); },
    collar: function (f, cx) { return PA('M' + (cx - 30) + ' ' + (f.sy - 22) + ' L' + cx + ' ' + (f.sy + 4) + ' L' + (cx + 30) + ' ' + (f.sy - 22) + ' L' + (cx + 34) + ' ' + (f.sy - 2) + ' L' + cx + ' ' + (f.sy + 20) + ' L' + (cx - 34) + ' ' + (f.sy - 2) + ' Z', '#15171c', ST('#c22a3a', 3)); } }, ex); },
  CT: function (ex) { return figure({ id: 'CT', frame: 'adult', hair: 'short', hairCol: '#22242c', hairHi: '#6a7284', eye: '#c98a2a', brow: '#22242c', skin: KSKIN, skinSh: KSKSH, main: '#1d2b4a', cuff: '#d99a2e', legs: '#18233d', shoes: '#10141c',
    detail: function (f, cx, hem) { return LN(cx, f.sy + 10, cx, hem, '#111a30', 3) + R(cx - 60, f.sy + 70, 44, 34, 'rgba(0,0,0,0.18)', 4, ST('#111a30', 2)) + R(cx + 16, f.sy + 70, 44, 34, 'rgba(0,0,0,0.18)', 4, ST('#111a30', 2)) + R(cx - 80, hem - 28, 160, 12, '#111a30'); },
    over: function (f, cx) { return C(cx - f.sw + 6, f.sy + 4, 36, 'none', ' stroke="#0b1018" stroke-width="20"') + C(cx - f.sw + 6, f.sy + 4, 36, 'none', ' stroke="#d99a2e" stroke-width="14"') + C(cx - f.sw + 6, f.sy + 4, 36, 'none', ' stroke="#ffe0a0" stroke-width="3" stroke-dasharray="6 9"'); },
    headExtra: function () { return C(30, 14, 23, 'rgba(255,180,60,0.22)', ST('#d99a2e', 4)) + LN(53, 12, 74, 6, '#d99a2e', 4); } }, ex); },
  PT: function (ex) { return figure({ id: 'PT', frame: 'slim', hair: 'short', hairCol: '#2a2630', hairHi: '#8a7ea6', eye: '#b79cf0', brow: '#2a2630', skin: KSKIN, skinSh: KSKSH, main: '#30343c', cuff: '#8f6be0', legs: '#24272e', shoes: '#14161a',
    detail: function (f, cx, hem) { return LN(cx, f.sy + 10, cx, hem, '#1c1f25', 3) + R(cx - 70, hem - 28, 140, 12, '#1c1f25') + R(cx - 50, f.sy + 60, 30, 8, '#8f6be0', 3) + R(cx + 20, f.sy + 60, 30, 8, '#8f6be0', 3); },
    over: function (f, cx) { var s = ''; [-1, 1].forEach(function (sd) { var x = cx + sd * (f.sw - 12); for (var i = 0; i < 3; i++) s += EL(x, f.sy - 14 - i * 12, 15 - i * 2, 6, '#8f6be0', OL); s += R(x - 3, f.sy - 54, 6, 14, '#c9d3df', 2, OL); }); return s; },
    headExtra: function () { return C(-30, 14, 23, 'rgba(190,160,255,0.22)', ST('#b79cf0', 4)) + LN(-53, 12, -74, 6, '#b79cf0', 4); } }, ex); },
  PE: function (ex) { // 보호도체 색: 초록 바탕에 노란 줄
    var stripes = function (x0, y0, x1, y1) { var s = ''; for (var i = -6; i < 14; i++) s += PA('M' + (x0 + i * 62) + ' ' + y1 + ' l34 0 l' + (y1 - y0) * 0.55 + ' ' + (y0 - y1) + ' l-34 0 Z', '#f2d43a'); return s; };
    return figure({ id: 'PE', frame: 'adult', hair: 'short', hairCol: KHAIR, hairHi: '#5a6070', eye: '#3a6a4a', brow: KHAIR, skin: KSKIN, skinSh: KSKSH, eo: 0.9, main: '#17803f', cuff: '#f2d43a', legs: '#17803f', shoes: '#10141c',
      detail: function (f, cx, hem) { return stripes(40, f.sy - 20, 360, hem) + LN(cx, f.sy + 6, cx, hem, '#0e5a2b', 3) + R(cx - 80, hem - 26, 160, 12, '#0e5a2b'); },
      legDetail: function (f) { return '<clipPath id="lc-PE"><rect x="141" y="' + (f.hem - 30) + '" width="54" height="' + (f.leg - f.hem + 30) + '" rx="14"/><rect x="205" y="' + (f.hem - 30) + '" width="54" height="' + (f.leg - f.hem + 30) + '" rx="14"/></clipPath><g clip-path="url(#lc-PE)">' + stripes(40, f.hem, 360, f.leg + 20) + '</g>'; },
      collar: function (f, cx) { return PA('M' + (cx - 30) + ' ' + (f.sy - 20) + ' L' + cx + ' ' + (f.sy + 8) + ' L' + (cx + 30) + ' ' + (f.sy - 20) + ' L' + (cx + 36) + ' ' + f.sy + ' L' + cx + ' ' + (f.sy + 26) + ' L' + (cx - 36) + ' ' + f.sy + ' Z', '#0e5a2b', OL); } }, ex); },
  ENG: function (ex) { return figure({ id: 'ENG', frame: 'adult', hair: 'short', hairCol: KHAIR, hairHi: '#5a6070', eye: '#4a3a30', brow: KHAIR, skin: KSKIN, skinSh: KSKSH, main: '#1f3256', cuff: '#16264a', legs: '#1a2a48', shoes: '#10141c',
    detail: function (f, cx, hem) { return R(cx - 110, f.sy + 86, 220, 20, '#e8e4a0') + R(cx - 110, f.sy + 92, 220, 8, '#c9ced6') + LN(cx, f.sy + 6, cx, hem, '#13203c', 3) + R(cx - 62, f.sy + 30, 40, 30, 'rgba(0,0,0,0.2)', 4, ST('#13203c', 2)) + R(cx + 22, f.sy + 30, 40, 30, 'rgba(0,0,0,0.2)', 4, ST('#13203c', 2)) + R(cx - 80, hem - 26, 160, 12, '#13203c'); },
    collar: function (f, cx) { return PA('M' + (cx - 30) + ' ' + (f.sy - 20) + ' L' + cx + ' ' + (f.sy + 8) + ' L' + (cx + 30) + ' ' + (f.sy - 20) + ' L' + (cx + 36) + ' ' + f.sy + ' L' + cx + ' ' + (f.sy + 26) + ' L' + (cx - 36) + ' ' + f.sy + ' Z', '#16264a', OL); },
    headExtra: function () { return PA('M-82 -30 Q-80 -108 0 -110 Q80 -108 82 -30 Z', '#f4f6f8', OL) + R(-92, -36, 184, 14, '#dfe4ea', 7, OL) + R(-6, -110, 12, 76, '#dfe4ea', 4); } }, ex); },
  MED: function (ex) { return figure({ id: 'MED', frame: 'adult', hair: 'none', hairCol: KHAIR, eye: '#4a3a30', brow: KHAIR, skin: KSKIN, skinSh: KSKSH, mask: 1, main: '#2e8f86', cuff: '#26786f', legs: '#2e8f86', shoes: '#e8edf0',
    detail: function (f, cx, hem) { return PA('M' + (cx - 24) + ' ' + (f.sy - 10) + ' L' + cx + ' ' + (f.sy + 30) + ' L' + (cx + 24) + ' ' + (f.sy - 10), null, ST('#1f6a62', 4)) + R(cx + 20, f.sy + 60, 40, 44, 'rgba(0,0,0,0.12)', 4, ST('#1f6a62', 2)) + R(cx - 90, hem - 10, 180, 6, '#1f6a62'); },
    headExtra: function () { return PA('M-78 -14 Q-84 -100 0 -102 Q84 -100 78 -14 Q40 -34 0 -34 Q-40 -34 -78 -14Z', '#3aa39a', OL) + PA('M-62 30 Q0 22 62 30 L56 70 Q0 92 -56 70 Z', '#cfe6f2', OL) + PA('M-58 44 Q0 38 58 44 M-56 58 Q0 54 56 58', null, ST('#9fc2d6', 2)) + LN(-62, 32, -74, 16, '#cfe6f2', 3) + LN(62, 32, 74, 16, '#cfe6f2', 3); } }, ex); },
  CHILD: function (ex) { return figure({ id: 'CHILD', frame: 'young', hair: 'child', hairCol: KHAIR, hairHi: '#6a7284', eye: '#4a3326', brow: KHAIR, skin: KSKIN, skinSh: KSKSH, main: '#f1e6cf', cuff: '#e2d3b4', legs: '#3d5a8a', shoes: '#f4f6f8', sole: '#d94a4a',
    detail: function (f, cx, hem) { return R(cx - 70, hem - 24, 140, 24, '#e2d3b4') + PA('M' + (cx - 26) + ' ' + (f.sy + 70) + ' q26 -22 52 0 q-26 22 -52 0Z', 'rgba(90,140,220,0.25)') + C(cx, f.sy + 70, 7, '#ffd23f'); },
    collar: function (f, cx) { return PA('M' + (cx - 34) + ' ' + (f.sy - 14) + ' Q' + cx + ' ' + (f.sy + 16) + ' ' + (cx + 34) + ' ' + (f.sy - 14) + ' L' + (cx + 38) + ' ' + (f.sy - 2) + ' Q' + cx + ' ' + (f.sy + 30) + ' ' + (cx - 38) + ' ' + (f.sy - 2) + ' Z', '#e2d3b4', OL); } }, ex); },
  FATHER: function (ex) { return figure({ id: 'FATHER', frame: 'adult', hair: 'short', hairCol: KHAIR, hairHi: '#5a6070', eye: '#4a3a30', brow: KHAIR, skin: KSKIN, skinSh: KSKSH, eo: 0.9, main: '#3a3d45', cuff: '#30333a', legs: '#4a4e58', shoes: '#22252b',
    detail: function (f, cx, hem) { return PA('M' + (cx - 34) + ' ' + (f.sy - 10) + ' L' + cx + ' ' + (f.sy + 150) + ' L' + (cx + 34) + ' ' + (f.sy - 10) + ' Z', '#e6ecf2') + PA('M' + (cx - 34) + ' ' + (f.sy - 10) + ' L' + cx + ' ' + (f.sy + 150) + ' L' + cx + ' ' + hem + ' M' + (cx + 34) + ' ' + (f.sy - 10) + ' L' + cx + ' ' + (f.sy + 150), null, ST('#24262c', 4)) + C(cx + 10, f.sy + 180, 5, '#8a8f9a') + C(cx + 10, f.sy + 220, 5, '#8a8f9a') + R(cx - 90, hem - 16, 180, 16, '#30333a'); },
    collar: function (f, cx) { return PA('M' + (cx - 26) + ' ' + (f.sy - 22) + ' L' + cx + ' ' + (f.sy + 2) + ' L' + (cx + 26) + ' ' + (f.sy - 22) + ' L' + (cx + 22) + ' ' + (f.sy + 6) + ' L' + cx + ' ' + (f.sy + 18) + ' L' + (cx - 22) + ' ' + (f.sy + 6) + ' Z', '#f4f7fa', OL); } }, ex); }
};

/* ───────── 설비 의인화(갑옷형) — 그림틀 520×900, 가운데 x=260 ───────── */
function gradDef(id, cols, vert) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (vert ? 0 : 1) + '" y2="' + (vert ? 1 : 0) + '">' + cols.map(function (c, i) { return '<stop offset="' + (i / (cols.length - 1)) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>'; }
function mechEyes(cx, cy, gap, col, ex, sc) {
  sc = sc || 1; var s = '';
  [-1, 1].forEach(function (sd) {
    var x = cx + sd * gap;
    if (ex === 'smile') s += PA('M' + (x - 14 * sc) + ' ' + (cy + 5 * sc) + ' Q' + x + ' ' + (cy - 12 * sc) + ' ' + (x + 14 * sc) + ' ' + (cy + 5 * sc), null, ST(col, 6 * sc));
    else if (ex === 'relief') s += PA('M' + (x - 13 * sc) + ' ' + (cy - 3 * sc) + ' Q' + x + ' ' + (cy + 9 * sc) + ' ' + (x + 13 * sc) + ' ' + (cy - 3 * sc), null, ST(col, 5 * sc));
    else if (ex === 'surprise') s += C(x, cy, 11 * sc, col);
    else if (ex === 'fear') s += C(x, cy, 6 * sc, col) + C(x, cy, 13 * sc, 'none', ST(col, 2) + ' opacity="0.6"');
    else if (ex === 'serious') s += R(x - 15 * sc, cy - 3.5 * sc, 30 * sc, 7 * sc, col, 2);
    else if (ex === 'anger') s += '<g transform="rotate(' + (-sd * 16) + ' ' + x + ' ' + cy + ')">' + R(x - 15 * sc, cy - 4 * sc, 30 * sc, 8 * sc, col, 2) + '</g>';
    else s += R(x - 13 * sc, cy - 6 * sc, 26 * sc, 12 * sc, col, 5 * sc);
  });
  return '<g class="m-eyes" style="filter:drop-shadow(0 0 6px ' + col + ')">' + s + '</g>';
}
function mechVoice(cx, cy, col) { return '<g class="m-c">' + R(cx - 14, cy - 2, 28, 4, col, 2, ' opacity="0.5"') + '</g><g class="m-o">' + R(cx - 17, cy - 6, 8, 12, col, 2) + R(cx - 4, cy - 10, 8, 20, col, 2) + R(cx + 9, cy - 6, 8, 12, col, 2) + '</g>'; }
function mechLegs(fill, foot, x0, w, y0) { var s = ''; x0 = x0 || 170; w = w || 72; y0 = y0 || 630; [x0, 520 - x0 - w].forEach(function (x) { s += R(x, y0, w, 870 - y0 - 18, fill, 10, OL) + R(x - 14, 846, w + 28, 44, foot, 10, OL) + R(x + 8, y0 + 70, w - 16, 10, 'rgba(0,0,0,0.25)', 3); }); return s; }
var MECH = {
  TR: function (ex) {
    var s = '<defs>' + gradDef('g-TR', ['#1a2028', '#59677a', '#2a323c', '#161b22']) + gradDef('g-TRc', ['#5a2a10', '#e2a070', '#8c4a1e']) + '</defs>';
    s += mechLegs('#232a33', '#161b22');
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 185 - 35; s += R(x, 300, 70, 330, 'url(#g-TR)', 12, OL); for (var i = 0; i < 9; i++) s += R(x + (sd > 0 ? 58 : -10), 326 + i * 30, 22, 14, '#39434f', 3, OL); s += R(x - 4, 616, 78, 72, '#2a323c', 14, OL); });
    s += R(110, 250, 300, 420, 'url(#g-TR)', 14, OL); for (var i = 0; i < 33; i++) s += R(112, 262 + i * 12, 296, 1.6, 'rgba(8,12,18,0.35)');
    s += R(168, 330, 184, 236, '#0e141c', 8, OL); [186, 245, 304].forEach(function (x) { s += R(x, 344, 30, 208, '#6c7a8c', 3); for (var k = 0; k < 7; k++) s += R(x - 7, 364 + k * 25, 44, 15, 'url(#g-TRc)', 7, ' stroke="#3a1a08" stroke-width="1.5"'); });
    s += R(180, 590, 160, 50, '#161b22', 6, OL) + C(210, 615, 8, '#ffb84a') + R(232, 606, 90, 6, '#59677a', 3) + R(232, 620, 60, 6, '#59677a', 3);
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 180; for (var i = 0; i < 5; i++) s += EL(x, 304 - i * 15, 58, 15, 'url(#g-TRc)', OL); });
    [190, 260, 330].forEach(function (x) { for (var k = 0; k < 4; k++) s += EL(x, 244 - k * 12, 13 - k, 5, '#8f7462', OL); s += R(x - 3, 190, 6, 14, '#c9d3df', 2, OL); });
    s += R(236, 232, 48, 24, '#161b22', 4, OL) + R(210, 96, 100, 30, 'url(#g-TR)', 15, OL) + R(196, 122, 128, 116, 'url(#g-TR)', 16, OL) + R(210, 160, 100, 42, '#0a0e14', 9, OL) + mechEyes(260, 181, 25, '#ffb84a', ex) + mechVoice(260, 220, '#ffb84a');
    return s;
  },
  GEN: function (ex) {
    var s = '<defs>' + gradDef('g-GEN', ['#2a323c', '#aab6c4', '#59636f', '#222830']) + '</defs>';
    s += mechLegs('#3a444f', '#222830');
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 166; s += R(x - 30, 330, 60, 290, 'url(#g-GEN)', 20, OL) + R(x - 34, 606, 68, 70, '#3a444f', 16, OL); });
    s += R(128, 262, 264, 392, 'url(#g-GEN)', 64, OL);
    s += C(260, 440, 96, '#0e141c', OL); for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; s += '<g transform="rotate(' + (i * 30) + ' 260 440)">' + R(250, 352, 20, 30, '#c07a3e', 4, ' stroke="#3a1a08" stroke-width="1.5"') + '</g>'; }
    s += C(260, 440, 46, 'url(#g-GEN)', OL) + R(254, 398, 12, 84, '#2a323c', 3) + R(218, 434, 84, 12, '#2a323c', 3) + C(260, 440, 10, '#dfe7ee');
    s += R(170, 580, 180, 16, 'rgba(0,0,0,0.22)', 6);
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 166; s += C(x, 290, 72, 'url(#g-GEN)', OL) + C(x, 290, 58, '#1a2028', OL); for (var k = 0; k < 10; k++) s += '<g transform="rotate(' + (k * 36) + ' ' + x + ' 290)">' + PA('M' + x + ' 284 Q' + (x + 22) + ' 248 ' + (x + 8) + ' 236 L' + x + ' 240 Z', '#8a96a4', ' stroke="#0b1018" stroke-width="1.5"') + '</g>'; s += C(x, 290, 14, '#c07a3e', OL); });
    s += R(236, 244, 48, 22, '#222830', 4, OL) + PA('M196 248 Q196 122 260 118 Q324 122 324 248 Z', 'url(#g-GEN)', OL) + R(212, 176, 96, 40, '#0a0e14', 12, OL) + mechEyes(260, 196, 24, '#7fe6ff', ex) + mechVoice(260, 232, '#7fe6ff') + R(252, 104, 16, 22, '#c07a3e', 4, OL);
    return s;
  },
  AR: function (ex) {
    var s = '<defs>' + gradDef('g-AR', ['#14181f', '#5c6878', '#1c222b']) + '</defs>';
    s += LN(300, 880, 360, 896, '#a56a36', 6) + R(186, 852, 148, 40, '#1c222b', 8, OL) + R(238, 280, 44, 580, '#10141a', 6);
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 104; s += R(x - 14, 316, 28, 300, 'url(#g-AR)', 12, OL); for (var i = 0; i < 6; i++) s += EL(x, 350 + i * 46, 22, 8, 'url(#g-AR)', OL); });
    for (var i = 0; i < 12; i++) s += EL(260, 316 + i * 46, 76 - (i === 0 || i === 11 ? 12 : 0), 21, 'url(#g-AR)', OL);
    s += R(218, 150, 84, 124, 'url(#g-AR)', 22, OL) + R(230, 190, 60, 32, '#07090d', 9, OL) + mechEyes(260, 206, 15, '#dfe7f2', ex, 0.72) + mechVoice(260, 242, '#dfe7f2');
    s += EL(260, 268, 100, 22, 'none', ' stroke="#0b1018" stroke-width="13"') + EL(260, 268, 100, 22, 'none', ' stroke="#aab6c6" stroke-width="8"') + R(250, 112, 20, 42, '#c9d3df', 5, OL) + C(260, 108, 13, '#c9d3df', OL);
    return s;
  },
  VCB: function (ex) {
    var s = '<defs>' + gradDef('g-VCB', ['#59636f', '#e3e9f0', '#8a96a4', '#4a545f']) + '</defs>';
    s += mechLegs('#1b2a4e', '#101a33');
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 172; s += R(x - 33, 326, 66, 290, 'url(#g-VCB)', 14, OL) + R(x - 38, 560, 76, 110, '#1b2a4e', 14, OL) + R(x - 46, 246, 92, 84, '#1b2a4e', 12, OL) + R(x - 46, 262, 92, 10, '#7fe6ff', 0, ' opacity="0.5"'); });
    s += R(118, 258, 284, 404, 'url(#g-VCB)', 12, OL) + R(132, 272, 256, 56, '#1b2a4e', 6, OL) + R(150, 290, 80, 20, '#07101c', 4) + R(156, 296, 40, 8, '#7fe6ff', 2) + C(350, 300, 9, '#ff4a3a', OL) + C(322, 300, 9, '#1f5a3a', OL);
    [204, 316].forEach(function (x) { s += R(x - 36, 372, 72, 176, '#e9eef2', 30, OL) + R(x - 40, 358, 80, 26, '#8a96a4', 8, OL) + R(x - 40, 536, 80, 26, '#8a96a4', 8, OL) + LN(x, 384, x, 448, '#4a545f', 9) + LN(x, 470, x, 536, '#4a545f', 9) + R(x - 16, 440, 32, 10, '#c07a3e', 3) + R(x - 16, 468, 32, 10, '#c07a3e', 3); });
    s += R(150, 590, 220, 48, '#1b2a4e', 8, OL) + R(244, 600, 32, 28, '#c9d3df', 4, OL) + LN(260, 604, 260, 624, '#1b2a4e', 5);
    s += R(236, 238, 48, 24, '#101a33', 4, OL) + R(194, 116, 132, 128, 'url(#g-VCB)', 12, OL) + R(250, 104, 20, 30, '#1b2a4e', 4, OL) + R(194, 116, 132, 20, '#1b2a4e', 8) + R(208, 162, 104, 38, '#07101c', 6, OL) + mechEyes(260, 181, 26, '#7fe6ff', ex) + mechVoice(260, 220, '#7fe6ff');
    return s;
  },
  INS: function (ex) {
    var s = '<defs>' + gradDef('g-INS', ['#a59c84', '#f4eedc', '#d6cdb4', '#9a917a']) + '</defs>';
    s += mechLegs('#b7ae96', '#8a826e', 176, 66);
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 168; s += R(x - 28, 318, 56, 290, 'url(#g-INS)', 26, OL); for (var i = 0; i < 5; i++) s += EL(x, 360 + i * 52, 36, 11, 'url(#g-INS)', OL); s += C(x, 628, 30, '#c9c0a8', OL); });
    s += R(214, 286, 92, 380, '#cfc6ae', 10, OL);
    for (var i = 0; i < 8; i++) s += EL(260, 304 + i * 48, 136 - Math.abs(i - 3.5) * 7, 30, 'url(#g-INS)', OL);
    s += PA('M210 318 l14 22 l-8 18 l12 20 M318 450 l-10 16 l8 22 M236 560 l10 14 l-6 16', null, ST('#7a6a4c', 2.5)) + R(198, 650, 124, 22, '#8a96a4', 6, OL);
    s += R(236, 240, 48, 30, '#8a96a4', 4, OL) + PA('M198 250 Q196 126 260 122 Q324 126 322 250 Z', 'url(#g-INS)', OL) + EL(260, 150, 50, 10, 'none', ST('#9a917a', 3)) + R(212, 180, 96, 40, '#1a1712', 12, OL) + mechEyes(260, 200, 24, '#ffc46a', ex) + mechVoice(260, 234, '#ffc46a') + R(248, 100, 24, 28, '#8a96a4', 5, OL);
    return s;
  },
  MOTOR: function (ex) {
    var s = '<defs>' + gradDef('g-MO', ['#16263a', '#8fb6d8', '#3f6a94', '#122033'], true) + gradDef('g-MOs', ['#59636f', '#e3e9f0', '#6c7a8c']) + '</defs>';
    s += R(140, 640, 86, 220, '#22364e', 8, OL) + R(294, 640, 86, 220, '#22364e', 8, OL) + R(110, 850, 300, 40, '#16263a', 8, OL);
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 184; s += R(x - 32, 320, 64, 290, 'url(#g-MOs)', 22, OL) + C(x, 630, 36, '#22364e', OL); });
    s += R(108, 276, 304, 372, 'url(#g-MO)', 72, OL); for (var i = 0; i < 15; i++) s += R(116, 296 + i * 23, 288, 7, 'rgba(8,16,28,0.4)', 3);
    s += C(260, 462, 104, 'url(#g-MOs)', OL) + C(260, 462, 84, 'none', ' stroke="#c07a3e" stroke-width="16" stroke-dasharray="20 12"') + C(260, 462, 62, '#16263a', OL) + C(260, 462, 34, 'url(#g-MOs)', OL) + R(254, 426, 12, 18, '#16263a', 2);
    for (i = 0; i < 4; i++) s += '<g transform="rotate(' + (i * 90 + 45) + ' 260 462)">' + C(260, 368, 7, '#16263a') + '</g>';
    s += R(350, 232, 96, 62, '#22364e', 8, OL) + R(362, 244, 72, 10, '#8fb6d8', 3) + C(190, 262, 16, 'none', ' stroke="#0b1018" stroke-width="12"') + C(190, 262, 16, 'none', ' stroke="#8a96a4" stroke-width="6"');
    s += R(236, 246, 48, 34, '#16263a', 4, OL) + R(202, 128, 116, 122, 'url(#g-MOs)', 32, OL) + R(214, 170, 92, 40, '#07101c', 12, OL) + mechEyes(260, 190, 23, '#7fe6ff', ex) + mechVoice(260, 228, '#7fe6ff');
    return s;
  },
  UPS: function (ex) {
    var s = '<defs>' + gradDef('g-UPS', ['#c3cedb', '#ffffff', '#e6edf5', '#b3c0cf']) + '</defs>';
    s += mechLegs('#1f4fd6', '#173fb0');
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 166; s += R(x - 30, 318, 60, 290, 'url(#g-UPS)', 28, OL) + C(x, 626, 32, '#1f4fd6', OL) + R(x - 46, 252, 92, 74, 'url(#g-UPS)', 30, OL) + R(x - 46, 296, 92, 12, '#1f4fd6'); });
    s += R(130, 258, 260, 404, 'url(#g-UPS)', 28, OL) + PA('M130 300 L130 286 Q130 258 158 258 L362 258 Q390 258 390 286 L390 300 Z', '#1f4fd6', OL);
    s += C(260, 344, 26, '#0c1830', OL) + C(260, 344, 15, '#4aa8ff', ' style="filter:drop-shadow(0 0 8px #4aa8ff)"');
    for (var i = 0; i < 4; i++) { var x = 158 + i * 53, lv = [96, 96, 80, 62][i]; s += R(x + 14, 392, 18, 10, '#8a96a4', 2, OL) + R(x, 400, 46, 124, '#0c1830', 7, OL) + R(x + 6, 406 + (112 - lv), 34, lv, '#4aa8ff', 4) + R(x + 6, 440, 34, 3, '#0c1830') + R(x + 6, 474, 34, 3, '#0c1830'); }
    s += R(168, 556, 184, 50, '#0c1830', 8, OL) + PA('M182 584 h30 l10 -16 l14 28 l12 -20 l8 8 h82', null, ST('#7fe6ff', 3)) + R(180, 622, 160, 10, '#1f4fd6', 5);
    s += R(236, 238, 48, 26, '#173fb0', 4, OL) + R(198, 120, 124, 124, 'url(#g-UPS)', 46, OL) + R(252, 120, 16, 44, '#1f4fd6') + R(212, 166, 96, 42, '#0c1830', 18, OL) + mechEyes(260, 187, 23, '#8fd0ff', ex, 1.05) + mechVoice(260, 224, '#4aa8ff');
    return s;
  },
  EG: function (ex) {
    var s = '<defs>' + gradDef('g-EG', ['#3a4026', '#8a9458', '#5a6238', '#2a2e1c']) + gradDef('g-EGg', ['#22252a', '#6c747e', '#2a2e34']) + '</defs>';
    s += mechLegs('#2a2e34', '#1a1c20', 160, 84);
    s += R(410, 96, 36, 190, 'url(#g-EGg)', 10, OL) + R(402, 86, 52, 18, '#2a2e34', 6, OL);
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 196; s += R(x - 38, 326, 76, 300, 'url(#g-EG)', 16, OL) + R(x - 42, 600, 84, 84, '#2a2e34', 16, OL) + R(x - 50, 246, 100, 92, '#4a5230', 14, OL) + R(x - 36, 262, 72, 10, '#22261a', 3) + R(x - 36, 282, 72, 10, '#22261a', 3); });
    s += R(98, 266, 324, 396, 'url(#g-EG)', 16, OL);
    for (var i = 0; i < 4; i++) { var x = 118 + i * 74; s += R(x, 284, 60, 74, 'url(#g-EGg)', 8, OL) + C(x + 14, 300, 5, '#0b1018') + C(x + 46, 300, 5, '#0b1018') + C(x + 14, 342, 5, '#0b1018') + C(x + 46, 342, 5, '#0b1018') + R(x + 20, 312, 20, 20, '#c07a3e', 4); }
    s += C(260, 486, 86, 'url(#g-EGg)', OL); for (i = 0; i < 16; i++) s += '<g transform="rotate(' + (i * 22.5) + ' 260 486)">' + R(256, 406, 8, 34, '#16181c', 3) + '</g>'; s += C(260, 486, 40, '#16181c', OL) + C(260, 486, 22, '#c9d3df', OL) + C(260, 486, 7, '#16181c');
    s += R(148, 598, 224, 46, '#16181c', 6, OL); for (i = 0; i < 12; i++) s += R(160 + i * 17.6, 606, 7, 30, '#6c747e', 2);
    s += R(234, 244, 52, 28, '#22261a', 4, OL) + R(196, 126, 128, 124, 'url(#g-EG)', 18, OL) + R(196, 126, 128, 22, '#3a4026', 10) + R(210, 168, 100, 40, '#12140e', 8, OL) + mechEyes(260, 188, 25, '#ffb84a', ex) + mechVoice(260, 226, '#ffb84a');
    return s;
  },
  ATS: function (ex) {
    var s = '<defs>' + gradDef('g-ATS', ['#1c222b', '#6c7a8c', '#39434f', '#161b22']) + '</defs>';
    s += mechLegs('#2a323c', '#161b22', 178, 66);
    [-1, 1].forEach(function (sd) { var x = 260 + sd * 152, col = sd < 0 ? '#ffb84a' : '#4ad0ff'; s += R(x - 28, 304, 56, 300, 'url(#g-ATS)', 18, OL) + C(x, 622, 30, '#2a323c', OL) + R(x - 44, 250, 88, 66, '#2a323c', 16, OL) + R(x - 44, 276, 88, 12, col); });
    s += PA('M138 268 L382 268 L362 646 L158 646 Z', 'url(#g-ATS)', OL) + LN(260, 270, 260, 644, '#0b1018', 3);
    // 두 전원의 길(왼쪽 상용 · 오른쪽 비상)이 가운데 전환 접점에서 만난다 — 한 번에 한쪽만 닫힘
    s += PA('M164 300 L164 380 L222 430 L222 446', null, ST('#ffb84a', 8)) + PA('M356 300 L356 380 L298 430 L298 446', null, ST('#4ad0ff', 8));
    s += C(222, 452, 12, '#ffb84a', OL) + C(298, 452, 12, '#4ad0ff', OL) + LN(260, 536, 226, 462, '#e6edf5', 9) + C(260, 536, 14, '#e6edf5', OL) + LN(260, 550, 260, 624, '#e6edf5', 8) + R(214, 618, 92, 14, '#e6edf5', 5, OL);
    s += R(236, 244, 48, 28, '#161b22', 4, OL) + R(204, 128, 112, 122, 'url(#g-ATS)', 24, OL) + LN(260, 130, 260, 166, '#0b1018', 3) + R(214, 168, 92, 40, '#07090d', 10, OL) + mechEyes(260, 188, 23, '#f2f6fb', ex) + mechVoice(260, 226, '#f2f6fb');
    return s;
  }
};
var META = { PEER: 78, REL: 92, CT: 84, PT: 92, PE: 92, ENG: 92, MED: 90, CHILD: 62, FATHER: 94, TR: 112, GEN: 108, AR: 108, VCB: 104, INS: 98, MOTOR: 104, UPS: 100, EG: 108, ATS: 98 };
function charKind(id) { if (/^(E\d|ED|NEW)$/.test(id)) return 'electron'; if (/^OLD/.test(id)) return 'elder'; if (MECH[id]) return 'mech'; return 'human'; }
function charMeta(id) { var k = charKind(id); return { kind: k, h: META[id] || (k === 'electron' ? (id === 'NEW' ? 70 : 74) : k === 'elder' ? 90 : 90), ratio: k === 'mech' ? 520 / 900 : 400 / 900 }; }
function charSvg(id, ex) {
  var k = charKind(id), inner, vb = k === 'mech' ? '0 0 520 900' : '0 0 400 900';
  ex = EX[ex] ? ex : 'neutral';
  try { inner = k === 'electron' ? electronFig(id, ex) : k === 'elder' ? elderFig(id, ex) : k === 'mech' ? MECH[id](ex) : HUMAN[id] ? HUMAN[id](ex) : null; } catch (e) { inner = null; }
  if (!inner) inner = EL(200, 200, 70, 80, '#2a3446', OL) + R(120, 290, 160, 560, '#2a3446', 60, OL);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" preserveAspectRatio="xMidYMax meet" class="char-svg k-' + k + '" aria-hidden="true">' + inner + '</svg>';
}

/* ═════════ 입자 ═════════
   electrons: 제자리에서 무작위로 떠는 점(용수철로 제 자리에 묶임 — 한 방향으로 흐르지 않는다). */
function Particles(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.type = 'none'; this.mode = ''; this.items = []; this.t = 0; this.raf = 0; this.last = 0; this.calm = false; this.w = 2; this.h = 2; var self = this; this._tick = function (ts) { self.tick(ts); }; }
Particles.prototype.resize = function () { var r = this.cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); var w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d)); if (w !== this.cv.width || h !== this.cv.height) { this.cv.width = w; this.cv.height = h; } this.w = w; this.h = h; this.u = w / 1600; };
Particles.prototype.set = function (type, mode) { type = type || 'none'; mode = mode || ''; if (type === this.type && mode === this.mode) return; this.type = type; this.mode = mode; this.seed(); if (type === 'none') { this.stop(); this.c.clearRect(0, 0, this.cv.width, this.cv.height); } else this.start(); };
Particles.prototype.start = function () { if (!this.raf && this.type !== 'none') { this.last = 0; this.raf = requestAnimationFrame(this._tick); } };
Particles.prototype.stop = function () { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; };
Particles.prototype.seed = function () {
  this.resize(); var it = this.items = [], n, i, R0 = Math.random, t = this.type;
  if (t === 'dust') for (i = 0; i < 44; i++) it.push({ x: R0(), y: R0(), r: 1 + R0() * 2.6, vx: (R0() - 0.5) * 0.012, vy: (R0() - 0.6) * 0.010, p: R0() * 6.28, a: 0.15 + R0() * 0.4 });
  else if (t === 'electrons') for (i = 0; i < 64; i++) it.push({ ax: 0.04 + R0() * 0.92, ay: 0.06 + R0() * 0.88, dx: 0, dy: 0, vx: 0, vy: 0, r: 2.2 + R0() * 2.4, a: 0.45 + R0() * 0.5 });
  else if (t === 'flux') for (i = 0; i < 6; i++) it.push({ k: i });
  else if (t === 'heat') for (i = 0; i < 46; i++) it.push({ x: R0(), y: R0(), s: 0.4 + R0() * 0.9, p: R0() * 6.28, em: R0() < 0.35 });
  else if (t === 'rain') for (i = 0; i < 150; i++) it.push({ x: R0() * 1.2, y: R0(), l: 0.03 + R0() * 0.05, s: 1.1 + R0() * 0.9, a: 0.12 + R0() * 0.3 });
  else if (t === 'wind') for (i = 0; i < 26; i++) it.push({ x: R0(), y: R0(), l: 0.06 + R0() * 0.14, s: 0.5 + R0() * 0.8, a: 0.06 + R0() * 0.16, p: R0() * 6.28 });
};
Particles.prototype.tick = function (ts) {
  this.raf = requestAnimationFrame(this._tick);
  if (document.hidden) return;
  var dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0.016; this.last = ts; this.t += dt;
  if (!this.w || this.cv.clientWidth * Math.min(window.devicePixelRatio || 1, 2) - this.w > 4) this.resize();
  var c = this.c, w = this.w, h = this.h, u = this.u || 1, it = this.items, t = this.t, i, p, R0 = Math.random;
  c.clearRect(0, 0, w, h);
  switch (this.type) {
    case 'dust':
      for (i = 0; i < it.length; i++) { p = it[i]; p.x += p.vx * dt * 3; p.y += p.vy * dt * 3; if (p.x < -0.02) p.x = 1.02; if (p.x > 1.02) p.x = -0.02; if (p.y < -0.02) p.y = 1.02; if (p.y > 1.02) p.y = -0.02; var a = p.a * (0.55 + 0.45 * Math.sin(t * 0.8 + p.p)); c.fillStyle = 'rgba(210,225,255,' + a.toFixed(3) + ')'; c.beginPath(); c.arc(p.x * w, p.y * h, p.r * u, 0, 6.283); c.fill(); }
      break;
    case 'electrons':
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < it.length; i++) {
        p = it[i]; var k = 46, damp = 5.5, kick = 260; // 무작위 밀림 + 제자리로 당기는 힘 → 평균 이동 0
        p.vx += ((R0() - 0.5) * kick - k * p.dx - damp * p.vx) * dt; p.vy += ((R0() - 0.5) * kick - k * p.dy - damp * p.vy) * dt; p.dx += p.vx * dt; p.dy += p.vy * dt;
        var x = p.ax * w + p.dx * u * 9, y = p.ay * h + p.dy * u * 9;
        c.fillStyle = 'rgba(90,190,255,' + (p.a * 0.16).toFixed(3) + ')'; c.beginPath(); c.arc(x, y, p.r * u * 3.4, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(170,230,255,' + p.a.toFixed(3) + ')'; c.beginPath(); c.arc(x, y, p.r * u, 0, 6.283); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
      break;
    case 'flux':
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      if (this.mode === 'rot') { // 회전자계: 두 극의 빛이 돈다
        var ang = t * 1.3; for (i = 0; i < 2; i++) { var a2 = ang + i * Math.PI, gx = w / 2 + Math.cos(a2) * w * 0.15, gy = h / 2 + Math.sin(a2) * w * 0.15, g = c.createRadialGradient(gx, gy, 0, gx, gy, w * 0.16); g.addColorStop(0, i ? 'rgba(255,150,110,0.20)' : 'rgba(110,200,255,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(gx - w * 0.16, gy - w * 0.16, w * 0.32, w * 0.32); }
        for (i = 0; i < 3; i++) { c.strokeStyle = 'rgba(150,220,255,0.16)'; c.lineWidth = 3 * u; c.beginPath(); c.arc(w / 2, h / 2, w * (0.136 + i * 0.006), ang + i * 2.094, ang + i * 2.094 + 1.2); c.stroke(); }
      } else { // 교번 자속: 세기가 커졌다 작아지며 방향 표시만 번갈아 바뀐다(흘러가지 않음)
        var sv = Math.sin(t * 2.2), amp = Math.abs(sv);
        for (i = 0; i < it.length; i++) { c.strokeStyle = (sv > 0 ? 'rgba(110,210,255,' : 'rgba(150,170,255,') + (0.05 + amp * 0.13).toFixed(3) + ')'; c.lineWidth = (2 + amp * 3) * u; c.beginPath(); c.ellipse(w / 2, h / 2, w * (0.16 + i * 0.055), h * (0.20 + i * 0.05), 0, 0, 6.283); c.stroke(); }
      }
      c.globalCompositeOperation = 'source-over';
      break;
    case 'heat':
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < it.length; i++) { p = it[i]; p.y -= dt * 0.05 * p.s; if (p.y < -0.08) { p.y = 1.05; p.x = R0(); } var hx = (p.x + Math.sin(t * 1.4 + p.p) * 0.012) * w, hy = p.y * h;
        if (p.em) { c.fillStyle = 'rgba(255,170,80,' + (0.35 + 0.3 * Math.sin(t * 3 + p.p)).toFixed(3) + ')'; c.beginPath(); c.arc(hx, hy, 1.8 * u * p.s, 0, 6.283); c.fill(); }
        else { c.strokeStyle = 'rgba(255,140,60,0.07)'; c.lineWidth = 10 * u * p.s; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(hx + Math.sin(t * 2 + p.p) * 16 * u, hy - 40 * u, hx, hy - 90 * u * p.s); c.stroke(); } }
      c.globalCompositeOperation = 'source-over';
      break;
    case 'rain':
      c.lineCap = 'round';
      for (i = 0; i < it.length; i++) { p = it[i]; p.y += dt * 1.7 * p.s; p.x -= dt * 0.30 * p.s; if (p.y > 1.05) { p.y = -0.08; p.x = R0() * 1.25; } c.strokeStyle = 'rgba(190,210,240,' + p.a.toFixed(3) + ')'; c.lineWidth = 1.3 * u * p.s; c.beginPath(); c.moveTo(p.x * w, p.y * h); c.lineTo(p.x * w - p.l * 0.18 * w, p.y * h + p.l * h); c.stroke(); }
      break;
    case 'wind':
      c.lineCap = 'round';
      for (i = 0; i < it.length; i++) { p = it[i]; p.x += dt * 0.55 * p.s; if (p.x > 1.2) { p.x = -0.25; p.y = R0(); } var wy = (p.y + Math.sin(t * 1.2 + p.p) * 0.012) * h; c.strokeStyle = 'rgba(255,255,255,' + p.a.toFixed(3) + ')'; c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(p.x * w, wy); c.quadraticCurveTo((p.x + p.l / 2) * w, wy - 8 * u, (p.x + p.l) * w, wy + 3 * u); c.stroke(); }
      break;
    case 'sparks':
      this.acc = (this.acc || 0) + dt; var rate = this.calm ? 0.16 : 0.05;
      while (this.acc > rate) { this.acc -= rate; var sx = 0.25 + R0() * 0.5, sy = 0.2 + R0() * 0.4; for (var q = 0; q < (this.calm ? 2 : 5); q++) { var an = R0() * 6.283, sp = 0.15 + R0() * 0.5; it.push({ x: sx, y: sy, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 0.2, life: 0.35 + R0() * 0.5, t: 0 }); } }
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (i = it.length - 1; i >= 0; i--) { p = it[i]; p.t += dt; if (p.t > p.life) { it.splice(i, 1); continue; } p.vy += dt * 1.3; var ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt * (w / h); var al = (1 - p.t / p.life) * (this.calm ? 0.5 : 0.95); c.strokeStyle = 'rgba(255,220,150,' + al.toFixed(3) + ')'; c.lineWidth = 2.2 * u; c.beginPath(); c.moveTo(ox * w, oy * h); c.lineTo(p.x * w, p.y * h); c.stroke(); }
      c.globalCompositeOperation = 'source-over';
      if (it.length > 400) it.splice(0, it.length - 400);
      break;
  }
};

window.ELECTRON_ART = { W: W, H: H, paintBg: paintBg, hasBg: function (k) { return !!PAINT[k]; }, bgKeys: Object.keys(PAINT), char: charSvg, charMeta: charMeta, Particles: Particles, expressions: Object.keys(EX) };
})();
