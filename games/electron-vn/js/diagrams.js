/* ELECTRON : 인간에게 닿기까지 — 교육용 도식 26종 (방 B가 만듦)
   계약(docs/설계서.md 2절): window.ELECTRON_DIAGRAMS[id] = {
     title, states:[번호…], render(state, opts) → SVG 문자열(viewBox 0 0 1600 900), caption(state) → 한 줄 설명,
     sim?: { controls:[{key,type:'range'|'toggle'|'step'|'select',label,min,max,step,options,value}], render(values, opts) → SVG, caption(values) → 글 } }
   - 외부 라이브러리 없음. 움직임은 SVG SMIL만. opts.reduceMotion 이면 멈춘 그림.
   - select 의 options 는 글자 배열, value 는 그 글자. render 에는 글자·순번 어느 쪽을 넘겨도 된다. toggle 은 true/false(1/0도 됨).
   - 교류 도식에서는 전자를 한 방향 줄기로 그리지 않는다(제자리 떨림 + 왕복). 화살표 ▶ 는 「에너지가 가는 방향」.
   - 교육용 모델이며 실제 설비의 조작·시공·보호 설정 지침이 아니다. 숫자는 「예시」라고 적힌 것은 예시다. */
(function (root) {
  'use strict';
  const W = 1600, H = 900;
  let RM = false;
  const C = { bg: '#0a1020', panel: '#131d33', panel2: '#1b2946', line: '#8fa3c2', text: '#eaf0ff', sub: '#a9b8d4', dim: '#5d6d8a',
    cu: '#e08a3c', cuD: '#4a2c14', hv: '#ffd27a', flux: '#4fd1ff', el: '#7fd7ff', red: '#ff5a5a', green: '#3ddc84', yellow: '#ffd23f', amber: '#ffb020', violet: '#b794ff',
    L1: '#b0703f', L2: '#1c2028', L2o: '#cfd6e4', L3: '#9aa1ab', N: '#3b82f6', core: '#3c4760', steel: '#6b7a96', off: '#33405a' };

  /* ───────── 그리기 도구 ───────── */
  const r = (n) => Math.round(n * 10) / 10;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function fmt(n, d) { const s = Number(n).toFixed(d || 0).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return s.join('.'); }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function tw(s, size) { let w = 0; for (const ch of String(s)) { const c = ch.codePointAt(0); w += c === 32 ? 0.3 : c < 0x2E80 ? 0.58 : 1; } return w * size; }
  function at(o) { return (o && o.op != null ? ` opacity="${o.op}"` : ''); }
  function T(x, y, s, o) { o = o || {}; return `<text x="${r(x)}" y="${r(y)}" font-size="${o.size || 36}" fill="${o.fill || C.text}" text-anchor="${o.anchor || 'start'}"${o.weight ? ` font-weight="${o.weight}"` : ''}${at(o)}>${esc(s)}</text>`; }
  function L(x1, y1, x2, y2, o) { o = o || {}; return `<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="${o.stroke || C.line}" stroke-width="${o.w || 4}" stroke-linecap="${o.cap || 'round'}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${at(o)}/>`; }
  function P(d, o, inner) { o = o || {}; return `<path d="${d}" fill="${o.fill || 'none'}" stroke="${o.stroke || (o.fill ? 'none' : C.line)}" stroke-width="${o.w || 4}" stroke-linecap="round" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.rule ? ` fill-rule="${o.rule}"` : ''}${at(o)}>${inner || ''}</path>`; }
  function R(x, y, w, h, o, inner) { o = o || {}; return `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${o.rx == null ? 12 : o.rx}" fill="${o.fill || 'none'}" stroke="${o.stroke || (o.fill ? 'none' : C.line)}" stroke-width="${o.w || 3}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${at(o)}>${inner || ''}</rect>`; }
  function Ci(cx, cy, rad, o, inner) { o = o || {}; return `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rad)}" fill="${o.fill || 'none'}" stroke="${o.stroke || (o.fill ? 'none' : C.line)}" stroke-width="${o.w || 3}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${at(o)}>${inner || ''}</circle>`; }
  function Pg(pts, o) { o = o || {}; return `<polygon points="${pts.map((p) => r(p[0]) + ',' + r(p[1])).join(' ')}" fill="${o.fill || 'none'}" stroke="${o.stroke || 'none'}" stroke-width="${o.w || 3}" stroke-linejoin="round"${at(o)}/>`; }
  function G(inner, attr) { return `<g${attr ? ' ' + attr : ''}>${inner}</g>`; }
  /* 화살표(선 + 삼각 머리) */
  function A(x1, y1, x2, y2, o) { o = o || {}; const col = o.stroke || C.line, w = o.w || 5, hl = o.head || (w * 3 + 10), a = Math.atan2(y2 - y1, x2 - x1);
    const bx = x2 - hl * Math.cos(a), by = y2 - hl * Math.sin(a), px = Math.sin(a) * hl * 0.5, py = -Math.cos(a) * hl * 0.5;
    return L(x1, y1, bx, by, { stroke: col, w: w, dash: o.dash, op: o.op, cap: 'butt' }) + Pg([[x2, y2], [bx + px, by + py], [bx - px, by - py]], { fill: col, op: o.op }); }
  /* 에너지가 가는 방향(▶▶) — 전자가 달려가는 길이 아님 */
  function chev(x, y, ang, col, size) { const s = size || 18, c = col || C.amber; const rot = `rotate(${ang || 0} ${r(x)} ${r(y)})`;
    return `<g transform="${rot}">` + P(`M${r(x - s)} ${r(y - s)}L${r(x)} ${r(y)}L${r(x - s)} ${r(y + s)}`, { stroke: c, w: 7 }) + P(`M${r(x + 4)} ${r(y - s)}L${r(x + s + 4)} ${r(y)}L${r(x + 4)} ${r(y + s)}`, { stroke: c, w: 7 }) + '</g>'; }
  function anim(attr, values, dur, extra) { return RM ? '' : `<animate attributeName="${attr}" values="${values}" dur="${dur}s" repeatCount="indefinite"${extra || ''}/>`; }
  function spin(cx, cy, dur, dir) { return RM ? '' : `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="${(dir || 1) * 360} ${cx} ${cy}" dur="${dur}s" repeatCount="indefinite"/>`; }
  function sway(dx, dy, dur) { return RM ? '' : `<animateTransform attributeName="transform" type="translate" values="${-dx} ${-dy};${dx} ${dy};${-dx} ${-dy}" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" dur="${dur}s" repeatCount="indefinite"/>`; }
  const pulse = (lo, hi, dur) => anim('opacity', `${lo};${hi};${lo}`, dur || 1.2);
  /* 전자 점: 제자리에서 제멋대로 떠는 점 */
  function edots(x, y, w, h, n, seed, o) { o = o || {}; const q = rng(seed), j = o.jit == null ? 7 : o.jit; let s = '';
    for (let i = 0; i < n; i++) { const px = x + q() * w, py = y + q() * h, d1 = (0.25 + q() * 0.35).toFixed(2), d2 = (0.25 + q() * 0.35).toFixed(2);
      const ax = [px, px + (q() - 0.5) * 2 * j, px + (q() - 0.5) * 2 * j, px].map(r).join(';'), ay = [py, py + (q() - 0.5) * 2 * j, py + (q() - 0.5) * 2 * j, py].map(r).join(';');
      s += Ci(px, py, o.r || 6, { fill: o.fill || C.el, op: o.op }, anim('cx', ax, d1) + anim('cy', ay, d2)); }
    return s; }
  function sine(x0, y0, w, amp, cyc, ph, t0, t1) { let d = ''; const n = Math.max(40, Math.round(cyc * 60)); const a = t0 || 0, b = t1 == null ? 1 : t1;
    for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; d += (i ? 'L' : 'M') + r(x0 + w * t) + ' ' + r(y0 - amp * Math.sin(2 * Math.PI * cyc * t + (ph || 0))); } return d; }
  function B(x, y, w, h, lines, o) { o = o || {}; const s = o.size || 34, ls = [].concat(lines), lh = s * 1.2, y0 = y + h / 2 - (ls.length - 1) * lh / 2 + s * 0.35;
    return R(x, y, w, h, { rx: o.rx == null ? 14 : o.rx, fill: o.fill || C.panel, stroke: o.stroke || C.line, w: o.w || 3, dash: o.dash, op: o.op }) + ls.map((t, i) => T(x + w / 2, y0 + i * lh, t, { size: s, anchor: 'middle', fill: o.color || C.text, weight: o.weight, op: o.op })).join(''); }
  function gnd(x, y, col) { const c = col || C.line; return L(x - 34, y, x + 34, y, { stroke: c, w: 5 }) + L(x - 22, y + 14, x + 22, y + 14, { stroke: c, w: 5 }) + L(x - 10, y + 28, x + 10, y + 28, { stroke: c, w: 5 }); }
  function bolt(x, y, s, col) { const k = s || 1; return Pg([[x, y - 46 * k], [x - 26 * k, y + 6 * k], [x - 4 * k, y + 6 * k], [x - 14 * k, y + 46 * k], [x + 26 * k, y - 10 * k], [x + 4 * k, y - 10 * k], [x + 14 * k, y - 46 * k]], { fill: col || C.yellow, stroke: C.red, w: 3 }); }
  function lead(x1, y1, x2, y2, col) { return L(x1, y1, x2, y2, { stroke: col || C.dim, w: 2.5 }) + Ci(x2, y2, 6, { fill: col || C.sub }); }
  function pill(x, y, s, o) { o = o || {}; const size = o.size || 32, w = tw(s, size) + 36, h = size + 22; const x0 = o.anchor === 'middle' ? x - w / 2 : x;
    return R(x0, y - h + 12, w, h, { rx: h / 2, fill: o.fill || C.panel2, stroke: o.stroke || C.line, w: 2.5 }) + T(x0 + w / 2, y - 2, s, { size: size, anchor: 'middle', fill: o.color || C.text, weight: o.weight }); }
  const Hd = (s) => T(60, 86, s, { size: 46, weight: 700 });
  const Ft = (s) => T(60, 868, s, { size: 28, fill: C.sub });
  /* 상도체 색: L1 갈색 · L2 검정(밝은 테두리) · L3 회색 · N 파랑 · PE 초록-노랑 */
  function PH(i, d, w) { w = w || 8; if (i === 2) return P(d, { stroke: C.L2o, w: w + 4 }) + P(d, { stroke: C.L2, w: w }); return P(d, { stroke: i === 1 ? C.L1 : i === 3 ? C.L3 : C.N, w: w }); }
  function PEp(d, w, op) { w = w || 8; return P(d, { stroke: C.green, w: w, op: op }) + P(d, { stroke: C.yellow, w: w, dash: '16 16', op: op }); }
  const phCol = (i) => (i === 1 ? C.L1 : i === 2 ? C.L2o : i === 3 ? C.L3 : C.N);

  function svg(inner, label) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label || '')}" font-family="'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif">` +
      `<rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="${C.bg}"/>` + inner + '</svg>';
  }

  /* ───────── 등록 ───────── */
  const D = {};
  function truthy(v) { return v === true || v === 1 || v === '1' || v === 'on' || v === 'true'; }
  function norm(controls, values) { const v = values || {}, out = {};
    controls.forEach((c) => { let x = v[c.key];
      if (c.type === 'toggle') out[c.key] = x == null ? !!c.value : truthy(x);
      else if (c.type === 'select') { let i = c.options.indexOf(String(x)); if (i < 0 && typeof x === 'number' && x >= 0 && x < c.options.length) i = Math.round(x); if (i < 0) i = Math.max(0, c.options.indexOf(c.value)); out[c.key] = c.options[i]; out[c.key + '_i'] = i; }
      else { x = Number(x); if (!isFinite(x) || v[c.key] == null || v[c.key] === '') x = Number(c.value); out[c.key] = Math.min(c.max, Math.max(c.min, x)); } });
    return out; }
  function def(id, o) {
    const pick = (s) => (o.states.indexOf(Number(s)) >= 0 ? Number(s) : o.states[0]);
    const d = { title: o.title, states: o.states,
      render: function (state, opts) { RM = !!(opts && opts.reduceMotion); const s = pick(state); return svg(o.draw(s), o.title + ' · ' + s); },
      caption: function (state) { return o.cap[pick(state)] || ''; } };
    if (o.sim) d.sim = { controls: o.sim.controls,
      render: function (values, opts) { RM = !!(opts && opts.reduceMotion); return svg(o.sim.draw(norm(o.sim.controls, values)), o.title + ' · 직접 해 보기'); },
      caption: function (values) { return o.sim.cap(norm(o.sim.controls, values)); } };
    D[id] = d;
  }

  /* ═════════ gen · 발전기 ═════════ */
  function gen1() {
    const cx = 860, cy = 470; let o = Hd('터빈이 전자석을 돌린다');
    o += Pg([[80, 380], [250, 330], [250, 610], [80, 560]], { fill: C.panel2, stroke: C.line, w: 4 });
    for (let i = 0; i < 5; i++) o += L(105 + i * 32, 378 - i * 9, 105 + i * 32, 562 + i * 9, { stroke: C.steel, w: 3 });
    o += A(60, 250, 150, 320, { stroke: C.sub, w: 4 }) + T(60, 232, '뜨거운 증기', { size: 30, fill: C.sub }) + T(165, 668, '터빈', { size: 40, anchor: 'middle' });
    o += R(250, 458, 320, 24, { rx: 4, fill: C.steel }) + L(570, 470, 682, 470, { stroke: C.steel, w: 5, dash: '10 10' }) + T(410, 438, '같은 축', { size: 30, anchor: 'middle', fill: C.sub });
    o += Ci(cx, cy, 290, { fill: C.panel2, stroke: C.line, w: 4 }) + Ci(cx, cy, 200, { fill: C.bg, stroke: C.line, w: 3 });
    [[-90, 1], [90, 1], [30, 2], [210, 2], [150, 3], [330, 3]].forEach((q) => { const a = q[0] * Math.PI / 180, x = cx + 245 * Math.cos(a), y = cy + 245 * Math.sin(a);
      o += Ci(x, y, 31, { fill: q[1] === 2 ? C.L2 : phCol(q[1]), stroke: q[1] === 2 ? C.L2o : '#0008', w: 3 }); });
    let rot = P(`M${cx - 178} ${cy}A178 178 0 0 1 ${cx + 178} ${cy}Z`, { fill: '#8a2a3a', stroke: C.line, w: 3 }) + P(`M${cx - 178} ${cy}A178 178 0 0 0 ${cx + 178} ${cy}Z`, { fill: '#234a8f', stroke: C.line, w: 3 });
    [160, 180, 200, 340, 0, 20].forEach((d) => { const a = d * Math.PI / 180; rot += Ci(cx + 150 * Math.cos(a), cy + 150 * Math.sin(a), 13, { fill: C.cu }); });
    [-112, -90, -68, 68, 90, 112].forEach((d) => { const a = d * Math.PI / 180; rot += L(cx + 150 * Math.cos(a), cy + 150 * Math.sin(a), cx + 196 * Math.cos(a), cy + 196 * Math.sin(a), { stroke: C.flux, w: 5, dash: '8 8' }); });
    o += G(spin(cx, cy, 8) + rot) + Ci(cx, cy, 18, { fill: C.steel });
    o += lead(1182, 292, 985, 405) + T(1195, 300, '회전자', { size: 46, weight: 700, fill: C.amber }) + T(1195, 346, '직류 전자석 · 돈다', { size: 34 });
    o += lead(1182, 498, 1102, 512) + T(1195, 506, '고정자', { size: 46, weight: 700, fill: C.flux }) + T(1195, 552, '3상 권선 · 서 있다', { size: 34 });
    o += lead(1182, 672, 1072, 592, C.el) + T(1195, 680, '전자들이 사는 곳', { size: 34, fill: C.el });
    o += T(60, 780, '빨강 = N극 · 파랑 = S극', { size: 30, fill: C.sub });
    return o + Ft('교육용 모델 · 2극 발전기를 단순하게 그린 단면');
  }
  function gen2() {
    let o = Hd('자속이 변할 때만 전압이 생긴다');
    o += R(130, 240, 400, 400, { rx: 40, stroke: C.cu, w: 14 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 205 + i * 84, y = 315 + j * 84; o += Ci(x, y, RM ? 12 : 6, { fill: C.flux, op: RM ? 0.9 : 0.35 }, anim('r', '4;20;4', 2) + anim('opacity', '0.25;1;0.25', 2)); }
    o += T(330, 700, '권선을 꿰뚫는 자속 Φ', { size: 34, anchor: 'middle', fill: C.flux }) + T(330, 744, '커졌다 작아졌다', { size: 30, anchor: 'middle', fill: C.sub });
    const x0 = 660, w = 840, y0 = 460, amp = 140;
    o += L(x0, y0, x0 + w + 20, y0, { stroke: C.dim, w: 2.5 }) + L(x0, y0 - 190, x0, y0 + 190, { stroke: C.dim, w: 2.5 });
    o += P(sine(x0, y0, w, amp, 2, 0), { stroke: C.flux, w: 7 }) + P(sine(x0, y0, w, amp, 2, -Math.PI / 2), { stroke: C.amber, w: 7 });
    o += L(765, 300, 765, 480, { stroke: C.sub, w: 2.5, dash: '8 8' }) + Ci(765, 460, 9, { fill: C.amber }) + T(650, 196, '자속 꼭대기 → 전압 0', { size: 30 }) + lead(760, 208, 765, 312);
    o += Ci(870, 320, 9, { fill: C.amber }) + T(930, 250, '자속이 가장 빨리 변할 때 → 전압 최대', { size: 30 }) + lead(924, 244, 876, 314);
    o += L(660, 690, 720, 690, { stroke: C.flux, w: 7 }) + T(734, 701, 'Φ 자속', { size: 32, fill: C.flux }) + L(900, 690, 960, 690, { stroke: C.amber, w: 7 }) + T(974, 701, 'e 유도전압', { size: 32, fill: C.amber });
    o += T(660, 800, 'e = −N · dΦ/dt', { size: 60, weight: 700, fill: C.amber }) + T(1150, 796, 'N = 권선을 감은 횟수', { size: 30, fill: C.sub });
    return o;
  }
  def('gen', { title: '발전기 — 도는 전자석, 서 있는 권선', states: [1, 2], draw: (s) => (s === 1 ? gen1() : gen2()),
    cap: { 1: '증기가 터빈을 돌리면 같은 축의 회전자(직류 전자석)가 돈다. 전기가 나오는 곳은 바깥에 서 있는 고정자 권선이다.',
      2: '자기장이 있기만 해서는 전압이 안 생긴다. 권선을 꿰뚫는 자속(자기장 다발)이 변할 때만 생긴다. e = −N·dΦ/dt' } });

  /* ═════════ ac · 교류와 60Hz ═════════ */
  const NE = 8.5e28, QE = 1.602e-19;
  function drift(I, Amm2) { const v = I / (NE * QE * Amm2 * 1e-6); return { v: v * 1000, amp: Math.SQRT2 * v / (2 * Math.PI * 60) * 1e6 }; } // v: mm/s(실효값 기준), amp: µm(한쪽)
  function ac1() {
    const x0 = 140, w = 1340, y0 = 410, amp = 170; let o = Hd('미는 힘의 방향이 계속 뒤집힌다');
    for (let k = 0; k < 4; k++) { const a = k / 4, b = (k + 1) / 4, up = k % 2 === 0;
      o += P(sine(x0, y0, w, amp, 2, 0, a, b) + `L${r(x0 + w * b)} ${y0}L${r(x0 + w * a)} ${y0}Z`, { fill: up ? C.flux : C.amber, op: 0.18 });
      const mx = x0 + w * (a + b) / 2; o += up ? A(mx - 90, 660, mx + 90, 660, { stroke: C.flux, w: 10 }) : A(mx + 90, 660, mx - 90, 660, { stroke: C.amber, w: 10 });
      o += T(mx, 740, up ? '앞으로' : '뒤로', { size: 38, anchor: 'middle', fill: up ? C.flux : C.amber }); }
    o += L(x0, y0, x0 + w + 20, y0, { stroke: C.dim, w: 2.5 }) + L(x0, y0 - 220, x0, y0 + 200, { stroke: C.dim, w: 2.5 }) + P(sine(x0, y0, w, amp, 2, 0), { stroke: C.text, w: 7 });
    o += T(160, 196, '전자를 미는 힘(전압)', { size: 30, fill: C.sub }) + T(1490, 388, '시간 →', { size: 30, anchor: 'end', fill: C.sub });
    return o;
  }
  function ac2() {
    const x0 = 140, w = 1320, y0 = 440, amp = 140; let o = Hd('60Hz = 1초에 60번 왕복');
    o += L(x0, y0, x0 + w + 20, y0, { stroke: C.dim, w: 2.5 }) + P(sine(x0, y0, w, amp, 3, 0), { stroke: C.text, w: 7 });
    for (let k = 1; k <= 6; k++) o += Ci(x0 + k * 220, y0, 13, { fill: C.amber });
    o += L(x0, 236, x0 + 440, 236, { stroke: C.flux, w: 4 }) + L(x0, 220, x0, 252, { stroke: C.flux, w: 4 }) + L(x0 + 440, 220, x0 + 440, 252, { stroke: C.flux, w: 4 });
    o += T(x0 + 470, 248, '한 주기 = 1/60초 ≈ 16.7ms', { size: 36, fill: C.flux });
    o += Ci(152, 668, 13, { fill: C.amber }) + T(180, 680, '방향이 뒤집히는 순간 — 한 주기에 2번', { size: 34 });
    o += T(140, 776, '1초에 60주기  →  방향 뒤집힘 120번', { size: 48, weight: 700, fill: C.amber });
    return o + Ft('60Hz는 한국 전력계통의 표준 주파수 · ms = 1000분의 1초');
  }
  function acBar(y, h, n, seed, dx) { // 구리 도체 + 전자
    let s = R(100, y, 1400, h, { rx: 30, fill: C.cuD, stroke: C.cu, w: 5 });
    for (let i = 0; i < 17; i++) for (let j = 0; j < Math.floor(h / 80); j++) s += Ci(150 + i * 81, y + 50 + j * 80, 15, { fill: '#6b4424' });
    return s + G(sway(dx, 0, 1.6) + edots(130, y + 22, 1340, h - 44, n, seed));
  }
  function ac3() {
    const d = drift(10, 2.5); let o = Hd('전자는 제자리 근처에서 흔들릴 뿐');
    o += T(100, 196, '제멋대로 튀는 열운동 — 아주 빠르고 방향이 없다', { size: 34 }) + acBar(230, 250, 40, 7, 12);
    o += T(100, 548, '교류가 더하는 평균 왕복 — 아주 작다', { size: 34, fill: C.amber });
    o += R(100, 590, 1400, 210, { rx: 20, fill: C.panel, stroke: C.dim, w: 2.5 });
    o += T(130, 646, '예시 계산 · 구리 2.5mm² · 10A(실효값)', { size: 32, fill: C.sub });
    o += T(130, 706, `평균 속도 약 ${d.v.toFixed(1)}mm/s  ·  왕복은 한쪽으로 약 ${Math.round(d.amp)}µm`, { size: 40, weight: 700, fill: C.amber });
    o += T(130, 764, '멀리 가는 것은 전자가 아니라 에너지', { size: 34 });
    return o + Ft('그림의 흔들림은 크게 과장 · µm = 1000분의 1mm · v = I ÷ (n·e·A)');
  }
  def('ac', { title: '교류 — 60Hz의 세계', states: [1, 2, 3], draw: (s) => (s === 1 ? ac1() : s === 2 ? ac2() : ac3()),
    cap: { 1: '교류에서는 전자를 미는 힘의 방향이 앞·뒤로 계속 바뀐다. 그 세기를 그리면 물결(정현파) 모양이다.',
      2: '60Hz는 1초에 60주기. 한 주기는 약 16.7ms이고, 한 주기에 방향이 2번 뒤집히니 1초에 120번 뒤집힌다.',
      3: '전자는 원래 제멋대로 빠르게 튄다. 교류는 거기에 아주 작은 왕복을 더할 뿐이다(예시: 한쪽으로 약 1µm). 멀리 가는 것은 에너지다.' },
    sim: { controls: [{ key: 'I', type: 'range', label: '전류(실효값, A)', min: 1, max: 30, step: 1, value: 10 }, { key: 'A', type: 'select', label: '구리선 굵기', options: ['1.5mm²', '2.5mm²', '4mm²', '6mm²'], value: '2.5mm²' }],
      draw: function (v) { const d = drift(v.I, parseFloat(v.A)); let o = Hd('전류를 키우면 전자는 얼마나 움직일까');
        o += acBar(150, 170, 26, 11, Math.min(40, 4 + d.amp * 6));
        o += T(100, 400, `평균 속도 약 ${d.v.toFixed(2)}mm/s`, { size: 44, weight: 700, fill: C.amber }) + T(820, 400, `왕복은 한쪽으로 약 ${d.amp.toFixed(1)}µm`, { size: 44, weight: 700, fill: C.amber });
        o += T(100, 500, '머리카락 굵기(약 70µm, 예시)', { size: 32, fill: C.sub }) + R(100, 520, 1400, 44, { rx: 8, fill: C.steel });
        o += T(100, 650, '전자가 한쪽으로 가는 폭', { size: 32, fill: C.sub }) + R(100, 670, Math.max(6, d.amp * 20), 44, { rx: 6, fill: C.amber });
        o += T(100, 790, '전류를 최대로 올려도 머리카락 굵기의 10분의 1이 안 된다', { size: 34 });
        return o + Ft(`예시 계산 · 구리 ${v.A} · ${v.I}A · 60Hz · 그림의 흔들림은 과장`); },
      cap: function (v) { const d = drift(v.I, parseFloat(v.A)); return `구리선 ${v.A}에 ${v.I}A(실효값): 평균 속도 약 ${d.v.toFixed(2)}mm/s, 왕복은 한쪽으로 약 ${d.amp.toFixed(1)}µm(예시 계산). 전자는 제자리 근처에 있고, 에너지만 멀리 간다.`; } } });

  /* ═════════ tr · 변압기 ═════════ */
  function tr1() {
    let o = Hd('철심 기둥 셋, 기둥마다 권선 두 겹');
    const limbs = [330, 700, 1070], lw = 110;
    o += P('M275 180H1125V760H275Z', { fill: C.core, stroke: C.steel, w: 3 });
    [[385, 645], [755, 1015]].forEach((q) => { o += R(q[0], 270, q[1] - q[0], 400, { rx: 0, fill: C.bg, stroke: C.steel, w: 3 }); });
    for (let y = 196; y < 270; y += 18) o += L(285, y, 1115, y, { stroke: '#2c3548', w: 2 }) + L(285, y + 490, 1115, y + 490, { stroke: '#2c3548', w: 2 });
    const wind = (x, w, col) => { let s = R(x, 300, w, 340, { rx: 6, fill: col, op: 0.9 }); for (let y = 312; y < 636; y += 14) s += L(x + 2, y, x + w - 2, y, { stroke: '#0006', w: 2, cap: 'butt' }); return s; };
    limbs.forEach((c, i) => { const l = c - lw / 2, rr = c + lw / 2;
      o += wind(l - 52, 40, C.cu) + wind(rr + 12, 40, C.cu) + wind(l - 121, 55, C.hv) + wind(rr + 66, 55, C.hv);
      o += T(c, 826, `L${i + 1}상`, { size: 36, anchor: 'middle', fill: phCol(i + 1) }); });
    o += lead(1290, 318, 1222, 340, C.hv) + T(1300, 330, '고압 권선', { size: 40, weight: 700, fill: C.hv }) + T(1300, 370, '(바깥쪽)', { size: 30, fill: C.sub });
    o += lead(1290, 468, 1160, 480, C.cu) + T(1300, 480, '저압 권선', { size: 40, weight: 700, fill: C.cu }) + T(1300, 520, '(안쪽)', { size: 30, fill: C.sub });
    o += lead(1290, 628, 1100, 716) + T(1300, 640, '성층 철심', { size: 40, weight: 700 }) + T(1300, 680, '(얇은 강판 겹침)', { size: 30, fill: C.sub });
    return o + Ft('교육용 모델 · 3상 내철형(기둥 셋) 변압기의 단면 · 실제는 절연유 탱크 안');
  }
  function trS(q) { // 원리 그림(한 상만): q = {n2, pri, sec, flux}
    q = q || {}; const n1 = 5, n2 = q.n2 || 14; let s = '';
    s += P('M520 230H1080V690H520Z M600 310V610H1000V310Z', { fill: C.core, stroke: C.steel, w: 3, rule: 'evenodd' });
    for (let x = 536; x < 600; x += 16) s += L(x, 240, x, 680, { stroke: '#2c3548', w: 2 }) + L(x + 480, 240, x + 480, 680, { stroke: '#2c3548', w: 2 });
    if (q.flux) s += R(560, 270, 480, 380, { rx: 30, stroke: C.flux, w: 12, dash: '26 22', op: 0.95 }, anim('stroke-dashoffset', '0;96;0', 1.6));
    const coil = (x, n, col, op) => { let c = ''; const gap = 250 / n, h = Math.min(20, gap * 0.62); for (let i = 0; i < n; i++) c += R(x, 335 + i * gap + (gap - h) / 2, 120, h, { rx: h / 2, fill: col, stroke: '#0008', w: 2, op: op }); return c; };
    s += coil(500, n1, C.cu, q.pri === false ? 0.35 : 1) + coil(980, n2, C.hv, q.sec === false ? 0.35 : 1);
    s += L(500, 350, 370, 350, { stroke: C.cu, w: 6 }) + L(500, 570, 370, 570, { stroke: C.cu, w: 6 }) + Ci(362, 350, 9, { fill: C.cu }) + Ci(362, 570, 9, { fill: C.cu });
    s += L(1100, 350, 1230, 350, { stroke: C.hv, w: 6 }) + L(1100, 570, 1230, 570, { stroke: C.hv, w: 6 }) + Ci(1238, 350, 9, { fill: C.hv }) + Ci(1238, 570, 9, { fill: C.hv });
    s += T(70, 440, '1차 권선', { size: 42, weight: 700, fill: C.cu }) + T(70, 484, '발전기 쪽', { size: 30, fill: C.sub });
    s += T(1270, 440, '2차 권선', { size: 42, weight: 700, fill: C.hv }) + T(1270, 484, '송전선 쪽', { size: 30, fill: C.sub });
    return s;
  }
  const trNote = '한 상만 떼어 그린 원리 그림 · 실제는 같은 기둥에 두 권선을 겹쳐 감는다';
  function tr2() {
    let o = Hd('같은 전력이면 전압↑ 전류↓');
    o += R(170, 520, 520, 130, { rx: 10, fill: C.cu, op: 0.85 }) + T(430, 600, '낮은 전압 × 큰 전류', { size: 36, anchor: 'middle', fill: '#1a0f06', weight: 700 });
    o += A(740, 500, 900, 500, { stroke: C.sub, w: 8 }) + T(820, 462, '승압', { size: 36, anchor: 'middle', fill: C.sub });
    o += R(1000, 200, 150, 450, { rx: 10, fill: C.hv, op: 0.9 }) + T(1180, 420, '높은 전압', { size: 36, fill: C.hv, weight: 700 }) + T(1180, 468, '× 작은 전류', { size: 36, fill: C.hv, weight: 700 });
    o += L(170, 690, 690, 690, { stroke: C.dim, w: 3 }) + T(430, 734, '가로 = 전류', { size: 30, anchor: 'middle', fill: C.sub }) + L(960, 200, 960, 650, { stroke: C.dim, w: 3 }) + T(946, 170, '세로 = 전압', { size: 30, anchor: 'end', fill: C.sub });
    o += T(170, 810, '두 네모의 넓이(= 전력)는 같다. 전력이 새로 생기지 않는다.', { size: 38, weight: 700 });
    return o + Ft('전류가 작아지면 전선에서 열로 잃는 양(I²R)이 크게 줄어든다');
  }
  function tr3() { return Hd('감은 횟수의 비 = 전압의 비') + trS({}) + T(70, 540, 'N₁ 적게 감음', { size: 30, fill: C.sub }) + T(1270, 540, 'N₂ 많이 감음', { size: 30, fill: C.sub }) +
    T(120, 790, 'V₂/V₁ ≈ N₂/N₁', { size: 50, weight: 700, fill: C.amber }) + T(600, 790, 'I₂/I₁ ≈ N₁/N₂', { size: 50, weight: 700, fill: C.flux }) + T(1070, 786, '전력은 그대로(손실만 조금)', { size: 34 }) +
    Ft('한 상의 권선끼리 견준 값 · 3상은 결선(Y·Δ)에 따라 선간전압 비가 달라진다'); }
  function tr4() { return Hd('1차 전류가 철심에 자속을 만든다') + trS({ sec: false, flux: 1 }) + T(800, 480, '자속', { size: 44, anchor: 'middle', weight: 700, fill: C.flux }) +
    T(800, 790, '교류라서 자속의 방향도 계속 뒤집힌다', { size: 40, anchor: 'middle' }) + Ft(trNote); }
  function tr5() { return Hd('변하는 자속이 2차에 새 전압을 만든다') + trS({ flux: 1 }) + T(800, 480, '자속', { size: 44, anchor: 'middle', weight: 700, fill: C.flux }) +
    T(1270, 600, '345kV', { size: 70, weight: 700, fill: C.amber }) + T(1270, 646, '선간전압 · 실효값', { size: 30 }) + T(1270, 688, '(선–땅은 약 199kV)', { size: 28, fill: C.sub }) +
    T(800, 790, '2차 권선에는 원래 살던 전자들이 흔들리기 시작한다', { size: 38, anchor: 'middle' }) + Ft(trNote + ' · 199 ≈ 345 ÷ √3'); }
  function tr6() {
    let o = Hd('전자는 못 건넌다. 에너지만 건넌다') + trS({ flux: 1 });
    o += L(800, 318, 800, 602, { stroke: C.green, w: 8, dash: '4 18' }) + T(800, 286, '절연', { size: 34, anchor: 'middle', fill: C.green, weight: 700 });
    o += edots(380, 334, 110, 32, 5, 3) + edots(380, 554, 110, 32, 5, 4) + edots(1110, 334, 110, 32, 5, 5) + edots(1110, 554, 110, 32, 5, 6);
    o += A(640, 460, 740, 460, { stroke: C.red, w: 7, dash: '12 10' }) + L(748, 432, 792, 488, { stroke: C.red, w: 9 }) + L(792, 432, 748, 488, { stroke: C.red, w: 9 });
    o += chev(900, 460, 0, C.flux, 20);
    o += T(120, 790, '✕ 전자: 1차 ↔ 2차 사이를 못 건넘', { size: 38, weight: 700, fill: C.red }) + T(880, 790, '▶ 에너지: 자속을 타고 건넘', { size: 38, weight: 700, fill: C.flux });
    return o + Ft(trNote);
  }
  def('tr', { title: '변압기 — 전압을 바꾸고 에너지를 건넨다', states: [1, 2, 3, 4, 5, 6], draw: (s) => [tr1, tr2, tr3, tr4, tr5, tr6][s - 1](),
    cap: { 1: '발전소 승압변압기는 3상이다. 얇은 강판을 겹친 철심 기둥 셋에, 기둥마다 저압 권선(안)과 고압 권선(바깥)을 겹쳐 감는다.',
      2: '같은 전력을 보낼 때 전압을 올리면 전류가 줄어든다. 전력이 새로 생기는 것이 아니라 전압과 전류를 맞바꾸는 것이다.',
      3: '전압의 비는 감은 횟수의 비와 거의 같다(V₂/V₁ ≈ N₂/N₁). 전류는 거꾸로다. 전력은 그대로이고 열로 조금 잃는다.',
      4: '1차 권선에 교류가 흐르면 철심 안에 방향이 계속 뒤집히는 자속이 생긴다.',
      5: '그 변하는 자속이 2차 권선에 새 전압을 만든다. 345kV는 세 선 가운데 두 선 사이 전압(선간전압)의 실효값이다.',
      6: '1차와 2차 권선은 절연으로 떨어져 있다. 전자는 건너지 못하고, 에너지만 자속을 타고 건너간다.' },
    sim: { controls: [{ key: 'ratio', type: 'range', label: '권수비 N₂/N₁', min: 1, max: 20, step: 0.1, value: 15.7 }],
      draw: function (v) { const k = v.ratio, n2 = Math.max(3, Math.min(20, Math.round(k))); let o = Hd('감은 횟수를 바꿔 보자') + trS({ n2: n2, flux: 1 });
        o += T(70, 560, '22kV · 1,000A', { size: 38, weight: 700 }) + T(70, 600, '(예시)', { size: 28, fill: C.sub });
        o += T(1270, 560, `${fmt(22 * k, 0)}kV`, { size: 52, weight: 700, fill: C.amber }) + T(1270, 610, `${fmt(1000 / k, 0)}A`, { size: 44, weight: 700, fill: C.flux });
        o += T(120, 780, '전압 × 전류 = 22,000kVA 그대로', { size: 40, weight: 700 }) + T(880, 780, `같은 전선이면 손실은 ${(100 / (k * k)).toFixed(k < 3 ? 0 : 1)}%로`, { size: 40, weight: 700, fill: C.green });
        return o + Ft('예시 숫자 · 손실 없는 이상적인 변압기 한 상 기준 · 손실 = I²R이라 전류가 1/k이면 1/k²'); },
      cap: function (v) { const k = v.ratio; return `권수비 ${k.toFixed(1)}: 22kV·1,000A(예시)가 약 ${fmt(22 * k, 0)}kV·${fmt(1000 / k, 0)}A가 된다. 전압×전류는 그대로이고, 같은 전선이라면 손실(I²R)은 ${(100 / (k * k)).toFixed(1)}%로 준다.`; } } });

  /* ═════════ ploss · 송전 손실 ═════════ */
  const PV = { '22.9kV': 22.9, '154kV': 154, '345kV': 345, '765kV': 765 };
  function plossCalc(kv) { const I = 10e6 / (Math.sqrt(3) * kv * 1000 * 0.95); return { I: I, loss: 3 * I * I * 1 / 1000 }; } // 예시: 10MW, 역률 0.95, 한 가닥 1Ω → loss kW
  def('ploss', { title: '송전 손실 — 왜 전압을 올릴까', states: [1],
    draw: function () { let o = Hd('전압을 올리면 길에서 잃는 열이 줄어든다');
      o += T(100, 196, '보내는 전력  P = √3 · V · I · cosφ', { size: 40 }) + T(100, 256, '선로 손실  = 3 · I² · R', { size: 40, fill: C.amber });
      o += B(100, 340, 380, 150, '전압 2배', { size: 52, weight: 700, stroke: C.hv, color: C.hv }) + A(500, 415, 590, 415, { stroke: C.sub, w: 8 });
      o += B(610, 340, 380, 150, '전류 1/2', { size: 52, weight: 700, stroke: C.flux, color: C.flux }) + A(1010, 415, 1100, 415, { stroke: C.sub, w: 8 });
      o += B(1120, 340, 380, 150, '손실 1/4', { size: 52, weight: 700, stroke: C.green, color: C.green });
      o += T(100, 590, '낮은 전압', { size: 32, fill: C.sub }) + L(320, 578, 1500, 578, { stroke: C.red, w: 30, op: 0.35 }) + L(320, 578, 1500, 578, { stroke: C.cu, w: 8 });
      o += T(100, 680, '높은 전압', { size: 32, fill: C.sub }) + L(320, 668, 1500, 668, { stroke: C.red, w: 14, op: 0.2 }) + L(320, 668, 1500, 668, { stroke: C.cu, w: 8 });
      o += T(100, 780, '같은 전력 · 같은 역률 · 같은 전선으로 견줄 때', { size: 34 });
      return o + Ft('V 선간전압 · I 선전류 · R 한 가닥의 저항 · cosφ 역률(전력을 알뜰하게 쓰는 정도)'); },
    cap: { 1: '같은 전력을 보낼 때 전압을 2배로 올리면 전류는 절반, 전선에서 열로 잃는 손실(3·I²·R)은 4분의 1이 된다.' },
    sim: { controls: [{ key: 'V', type: 'select', label: '송전 전압', options: ['22.9kV', '154kV', '345kV', '765kV'], value: '345kV' }],
      draw: function (v) { const base = plossCalc(22.9).loss; let o = Hd('같은 10MW를 보낼 때(예시)');
        o += T(100, 190, '전압', { size: 30, fill: C.sub }) + T(330, 190, '전류', { size: 30, fill: C.sub }) + T(560, 190, '선로 손실', { size: 30, fill: C.sub });
        Object.keys(PV).forEach((k, i) => { const c = plossCalc(PV[k]), y = 270 + i * 130, on = k === v.V, col = on ? C.amber : C.sub;
          if (on) o += R(80, y - 62, 1440, 104, { rx: 16, fill: C.panel2, stroke: C.amber, w: 3 });
          o += T(100, y, k, { size: 42, weight: 700, fill: col }) + T(330, y, `${fmt(c.I, c.I < 20 ? 1 : 0)}A`, { size: 40, fill: col }) + T(560, y, `${fmt(c.loss, c.loss < 10 ? 2 : 0)}kW`, { size: 40, fill: col });
          o += R(840, y - 36, Math.max(6, 640 * c.loss / base), 44, { rx: 6, fill: on ? C.red : C.dim }); });
        o += T(100, 800, '전압이 높을수록 빨간 막대(잃는 열)가 사라지다시피 한다', { size: 34 });
        return o + Ft('예시 숫자: 10MW · 역률 0.95 · 한 가닥 저항 1Ω · 실제 선로는 전압마다 굵기·거리가 다름'); },
      cap: function (v) { const c = plossCalc(PV[v.V]); return `${v.V}로 10MW를 보내면(예시: 역률 0.95, 한 가닥 1Ω) 전류 약 ${fmt(c.I, c.I < 20 ? 1 : 0)}A, 선로 손실 약 ${fmt(c.loss, c.loss < 10 ? 2 : 0)}kW. 전압이 2배면 손실은 4분의 1이다.`; } } });

  /* ═════════ arrester · 피뢰기 ═════════ */
  function arr(s) {
    const surge = s === 2; let o = Hd(surge ? '서지: 넘치는 전압만 눌러 준다' : '평소: 저항이 아주 커서 거의 안 흐른다');
    // 왼쪽: 전압 그래프
    o += L(110, 640, 730, 640, { stroke: C.dim, w: 2.5 }) + L(110, 160, 110, 640, { stroke: C.dim, w: 2.5 }) + T(124, 180, '전압', { size: 30, fill: C.sub }) + T(730, 684, '시간 →', { size: 30, anchor: 'end', fill: C.sub });
    o += L(110, 250, 730, 250, { stroke: C.red, w: 3, dash: '14 10' }) + T(726, 236, '설비 절연이 버티는 선', { size: 28, anchor: 'end', fill: C.red });
    o += L(110, 350, 730, 350, { stroke: C.amber, w: 3, dash: '14 10' }) + T(726, 392, '피뢰기 제한전압', { size: 28, anchor: 'end', fill: C.amber });
    if (!surge) o += P(sine(110, 540, 620, 60, 3, 0), { stroke: C.flux, w: 6 }) + T(130, 760, '평소 전압 — 피뢰기는 잠잠', { size: 34 });
    else { o += P(sine(110, 540, 620, 60, 3, 0, 0, 0.36), { stroke: C.flux, w: 6 }) + P(sine(110, 540, 620, 60, 3, 0, 0.62, 1), { stroke: C.flux, w: 6 });
      o += P('M333 512L372 190L420 330L474 512', { stroke: C.red, w: 4, dash: '10 10' }) + P('M333 512L352 350L452 350L474 420L494 512', { stroke: C.amber, w: 8 });
      o += T(300, 176, '피뢰기가 없다면', { size: 28, anchor: 'middle', fill: C.red }) + T(130, 760, '번개를 막는 것이 아니다', { size: 34, weight: 700 }) + T(130, 806, '전압이 절연의 한계를 넘지 않게 누른다', { size: 34 }); }
    // 오른쪽: 회로
    o += L(820, 230, 1540, 230, { stroke: C.text, w: 8 }) + T(830, 196, '송전선', { size: 32, fill: C.sub });
    o += L(1440, 230, 1440, 300, { stroke: C.text, w: 6 }) + B(1340, 300, 200, 250, ['변압기', '(지킬 설비)'], { size: 32 }) + L(1440, 550, 1440, 650, { stroke: C.line, w: 5 });
    o += L(1080, 230, 1080, 290, { stroke: C.text, w: 6 }) + R(1042, 290, 76, 270, { rx: 10, fill: surge ? C.amber : C.off, stroke: C.line, w: 3 }, surge ? pulse(0.6, 1, 0.5) : '');
    for (let y = 316; y < 550; y += 34) o += L(1018, y, 1142, y, { stroke: C.line, w: 6 });
    o += L(1080, 560, 1080, 650, { stroke: surge ? C.amber : C.line, w: surge ? 9 : 5 }) + L(900, 650, 1520, 650, { stroke: C.line, w: 6 });
    for (let x = 920; x < 1520; x += 40) o += L(x, 650, x - 18, 676, { stroke: C.dim, w: 3 });
    o += T(1210, 730, '접지망', { size: 34, anchor: 'middle' }) + T(1010, 430, '피뢰기', { size: 38, anchor: 'end', weight: 700 });
    if (surge) o += bolt(900, 150, 1.1) + A(1150, 560, 1150, 640, { stroke: C.amber, w: 8 }) + T(1170, 606, '서지 전류', { size: 32, fill: C.amber }) + T(1210, 790, '서지 전류 → 접지망 → 대지', { size: 32, anchor: 'middle', fill: C.amber });
    else o += T(1010, 474, '거의 안 흐름', { size: 30, anchor: 'end', fill: C.sub });
    return o + Ft('교육용 모델 · 전압 눈금은 예시(실제 값 아님)');
  }
  def('arrester', { title: '피뢰기 — 과전압을 누르는 장치', states: [1, 2], draw: arr,
    cap: { 1: '피뢰기는 송전선과 접지망 사이에 달려 있다. 평소에는 저항이 아주 커서 전류가 거의 흐르지 않는다(아주 작은 누설전류만).',
      2: '번개로 전압이 치솟으면 피뢰기가 순간 길을 열어 서지 전류를 접지망으로 보내고, 전압을 설비 절연이 버티는 선 아래로 눌러 둔다. 번개 자체를 막는 장치가 아니다.' } });

  /* ═════════ grid · 전력계통 한눈에 ═════════ */
  const GX = [50, 268, 486, 704, 922, 1140, 1358], GY = [150, 400, 650], GW = 180, GH = 104;
  function gnode(c, rw, lines, o) { o = o || {}; const x = GX[c], y = GY[rw], on = o.on !== false;
    return B(x, y, GW, GH, lines, { size: o.size || 30, fill: o.hot ? '#3a2a08' : C.panel, stroke: o.hot ? C.amber : o.tr ? C.flux : C.line, w: o.hot ? 5 : 3, dash: o.tr ? '12 8' : null, color: o.hot ? C.amber : C.text, op: on ? 1 : 0.28, weight: o.hot ? 700 : null }); }
  function glink(c, rw, on) { return A(GX[c] + GW + 4, GY[rw] + GH / 2, GX[c + 1] - 4, GY[rw] + GH / 2, { stroke: C.amber, w: 5, head: 16, op: on === false ? 0.25 : 1 }); }
  function pin(kind, x, y) { const col = { E1: '#2dd4bf', E2: '#a78bfa', E3: '#f59e0b', E4: '#22c55e', E5: '#2dd4bf', E6: '#ffffff', E7: '#facc15' }[kind]; const q = (n, rad, rot) => { const a = []; for (let i = 0; i < n; i++) { const t = rot + i * 2 * Math.PI / n; a.push([x + rad * Math.cos(t), y + rad * Math.sin(t)]); } return a; };
    let s = Ci(x, y, 24, { fill: '#050912', stroke: col, w: 3 });
    if (kind === 'E1') s += Pg(q(3, 15, -Math.PI / 2), { fill: col }); else if (kind === 'E2') s += Ci(x, y, 12, { fill: col }); else if (kind === 'E3') s += R(x - 11, y - 11, 22, 22, { rx: 2, fill: col });
    else if (kind === 'E4') s += Pg(q(4, 15, 0), { fill: col }); else if (kind === 'E5') s += Pg(q(5, 15, -Math.PI / 2), { fill: col }); else if (kind === 'E6') s += L(x - 12, y, x + 12, y, { stroke: col, w: 7, cap: 'butt' }) + L(x, y - 12, x, y + 12, { stroke: col, w: 7, cap: 'butt' });
    else { const a = []; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 7 : 16; a.push([x + rad * Math.cos(t), y + rad * Math.sin(t)]); } s += Pg(a, { fill: col }); }
    return s; }
  function grid(s) {
    const all = s === 9, a1 = true, a2 = s >= 2, a3 = s >= 3; let o = Hd(all ? '에너지가 지나온 길(교육용 예시)' : s === 1 ? '발전소에서 전압을 올려 보낸다' : s === 2 ? '변전소를 거칠 때마다 전압이 낮아진다' : '22.9kV로 공장에 닿는다');
    o += gnode(0, 0, '발전기', { on: a1 }) + glink(0, 0) + gnode(1, 0, ['승압', '변압기'], { tr: 1, on: a1 }) + glink(1, 0) + gnode(2, 0, ['345kV', '송전선'], { on: a1 }) + glink(2, 0, a2) + gnode(3, 0, ['변전소', '(변압기)'], { tr: 1, on: a2 }) + glink(3, 0, a2) + gnode(4, 0, ['154kV', '계통'], { on: a2 });
    o += P(`M${GX[4] + GW / 2} ${GY[0] + GH}V330H${GX[0] + GW / 2}V${GY[1] - 26}`, { stroke: C.amber, w: 5, op: a2 ? 1 : 0.25 }) + A(GX[0] + GW / 2, GY[1] - 30, GX[0] + GW / 2, GY[1] - 4, { stroke: C.amber, w: 5, head: 16, op: a2 ? 1 : 0.25 });
    o += gnode(0, 1, ['배전용', '변전소'], { tr: 1, on: a2 }) + glink(0, 1, a2) + gnode(1, 1, ['22.9kV', '배전선로'], { on: a2 }) + glink(1, 1, a3) + gnode(2, 1, ['공장 특고압', '수배전반'], { on: a3, hot: s === 3 });
    o += glink(2, 1, all) + gnode(3, 1, ['수전', '변압기'], { tr: 1, on: all }) + glink(3, 1, all) + gnode(4, 1, ['380/220V', '저압배전반'], { on: all }) + glink(4, 1, all) + gnode(5, 1, '분기회로', { on: all }) + glink(5, 1, all) + gnode(6, 1, ['전동기', '(부하)'], { on: all });
    o += T(1150, 192, '점선 상자 = 변압기', { size: 28, fill: C.flux }) + T(1150, 232, '전자는 못 건너는 곳', { size: 28, fill: C.sub });
    if (all) {
      o += A(GX[1] + GW / 2, GY[1] + GH + 4, GX[1] + GW / 2, GY[2] - 4, { stroke: C.amber, w: 5, head: 16 }) + P(`M${GX[1] + GW / 2} 580H${GX[0] + GW / 2}V${GY[2] - 26}`, { stroke: C.amber, w: 5 }) + A(GX[0] + GW / 2, GY[2] - 30, GX[0] + GW / 2, GY[2] - 4, { stroke: C.amber, w: 5, head: 16 });
      o += gnode(0, 2, ['병원', '(수전·UPS)'], { size: 28 }) + gnode(1, 2, ['배전', '변압기'], { tr: 1 }) + glink(1, 2) + gnode(2, 2, ['저압배전선', '220V']) + glink(2, 2) + gnode(3, 2, '계량기') + glink(3, 2) + gnode(4, 2, '분전반') + glink(4, 2) + gnode(5, 2, '콘센트') + glink(5, 2) + gnode(6, 2, ['LED', '스탠드']);
      o += pin('E1', GX[0] + GW - 6, GY[0] + 4) + pin('E2', GX[2] + GW - 6, GY[0] + 4) + pin('E5', GX[1] + GW - 6, GY[1] + 4) + pin('E3', GX[2] + GW - 6, GY[1] + 4) + pin('E4', GX[4] + GW - 6, GY[1] + 4) + pin('E6', GX[0] + GW - 6, GY[2] + 4) + pin('E7', GX[6] + GW - 6, GY[2] + 4);
      o += T(60, 812, '모양 표시 = 그곳에 사는 전자 · 회로마다 다른 전자가 제자리에서 흔들린다', { size: 30 });
      return o + Ft('대표적인 교육용 예시 · 모든 전력계통이 이와 같지는 않음 · 화살표 = 에너지가 가는 방향');
    }
    o += T(60, 700, s === 1 ? '발전기 → 승압변압기 → 345kV 송전선' : s === 2 ? '345kV → 154kV → 22.9kV' : '공장은 22.9kV(특고압)로 전기를 받는다', { size: 44, weight: 700, fill: C.amber });
    o += T(60, 760, s === 1 ? '멀리 보낼수록 전압을 높여 손실을 줄인다' : s === 2 ? '쓰는 곳에 가까워질수록 다루기 쉬운 전압으로 낮춘다' : '여기서 한 번 더 낮춰 380/220V로 쓴다', { size: 34 });
    return o + Ft('대표적인 교육용 예시 · 모든 전력계통이 이와 같지는 않음 · 화살표 = 에너지가 가는 방향');
  }
  def('grid', { title: '전력계통 — 발전소에서 쓰는 곳까지', states: [1, 2, 3, 9], draw: grid,
    cap: { 1: '발전기에서 나온 전기는 승압변압기에서 345kV로 올라 송전선에 실린다.', 2: '변전소를 거치며 345kV → 154kV → 22.9kV로 낮아진다(대표적인 교육용 예시).', 3: '22.9kV 배전선로가 공장의 특고압 수배전반에 닿는다.',
      9: '공장 가지와 가정 가지. 변압기(점선 상자)마다 회로가 끊겨 있어 전자는 건너지 못한다. 회로마다 그곳의 전자가 흔들리고, 에너지만 끝까지 간다.' } });

  /* ═════════ sld · 22.9kV 수전 단선결선도(교육용 예시) ═════════ */
  function sw(x, y, mark) { return R(x - 34, y - 12, 68, 24, { rx: 0, fill: C.bg }) + Ci(x - 30, y, 7, { fill: C.text }) + Ci(x + 30, y, 7, { fill: C.text }) + L(x - 30, y, x + 26, y - 6, { stroke: C.text, w: 6 }) + (mark ? Ci(x, y - 4, 9, { fill: C.bg, stroke: C.text, w: 3 }) : L(x + 30, y - 16, x + 30, y + 16, { stroke: C.text, w: 4 })); }
  function cbx(x, y, col) { return R(x - 26, y - 26, 52, 52, { rx: 6, fill: C.panel2, stroke: col || C.text, w: 3 }) + L(x - 14, y - 14, x + 14, y + 14, { stroke: col || C.text, w: 4 }) + L(x + 14, y - 14, x - 14, y + 14, { stroke: col || C.text, w: 4 }); }
  function lab2(x, a, b) { return T(x, 208, a, { size: 34, weight: 700, anchor: 'middle' }) + T(x, 244, b, { size: 28, anchor: 'middle', fill: C.sub }); }
  function sld() {
    const y = 290; let o = Hd('22.9kV 수전 단선결선도(교육용 예시)');
    o += L(60, y, 1480, y, { stroke: C.text, w: 6 }) + L(1480, y, 1480, 540, { stroke: C.text, w: 6 }) + T(60, 250, '22.9kV', { size: 34, weight: 700, fill: C.amber }) + T(60, 338, '인입', { size: 28, fill: C.sub });
    o += L(220, 150, 1090, 150, { stroke: C.violet, w: 3, dash: '10 8' }) + L(220, 150, 220, 170, { stroke: C.violet, w: 3 }) + L(1090, 150, 1090, 170, { stroke: C.violet, w: 3 }) + T(655, 138, '인터록 — 차단기가 열려 있어야 단로기를 움직일 수 있다', { size: 28, anchor: 'middle', fill: C.violet });
    o += sw(220, y) + lab2(220, 'DS', '단로기') + sw(370, y, 1) + lab2(370, 'LBS', '부하개폐기');
    o += L(520, y, 520, 330, { stroke: C.text, w: 5 }) + R(500, 330, 40, 60, { rx: 4, fill: C.panel2, stroke: C.text, w: 3 }) + A(520, 338, 520, 384, { stroke: C.amber, w: 4, head: 14 }) + L(520, 390, 520, 410, { stroke: C.text, w: 5 }) + gnd(520, 410) + lab2(520, 'LA', '피뢰기');
    o += R(640, y - 28, 60, 56, { rx: 6, fill: C.panel2, stroke: C.text, w: 3 }) + T(670, y + 10, 'Wh', { size: 26, anchor: 'middle', fill: C.sub }) + lab2(670, 'MOF', '계량용');
    o += L(820, y, 820, 316, { stroke: C.text, w: 5 }) + R(810, 316, 20, 26, { rx: 3, fill: C.bg, stroke: C.text, w: 3 }) + Ci(820, 360, 17, { stroke: C.violet, w: 4 }) + Ci(820, 384, 17, { stroke: C.violet, w: 4 }) + lab2(820, 'PT', '전압 측정');
    o += Ci(950, y, 22, { stroke: C.flux, w: 6 }) + lab2(950, 'CT', '전류 측정');
    o += cbx(1090, y) + lab2(1090, 'VCB', '진공차단기');
    o += B(900, 400, 250, 62, '보호계전기', { size: 30 }) + L(950, 314, 950, 400, { stroke: C.flux, w: 3, dash: '8 6' }) + P('M838 372H870V430H900', { stroke: C.violet, w: 3, dash: '8 6' }) + A(1090, 400, 1090, 322, { stroke: C.red, w: 4, dash: '8 6', head: 14 }) + T(1104, 372, '트립', { size: 28, fill: C.red });
    o += Ci(1262, y, 34, { fill: C.bg, stroke: C.text, w: 5 }) + Ci(1298, y, 34, { stroke: C.text, w: 5 }) + lab2(1280, 'TR', '수전 변압기') + T(1500, 262, '380/220V', { size: 28, anchor: 'end', fill: C.amber });
    o += cbx(1480, 420) + T(1440, 414, 'ACB', { size: 34, weight: 700, anchor: 'end' }) + T(1440, 448, '기중차단기', { size: 28, anchor: 'end', fill: C.sub });
    o += L(90, 540, 1500, 540, { stroke: C.cu, w: 14, cap: 'butt' }) + T(100, 514, '저압 모선(부스바)', { size: 30, fill: C.cu });
    o += R(96, 566, 544, 200, { rx: 14, stroke: C.dim, w: 3, dash: '12 8' }) + T(214, 750, 'MCC 전동기 제어반', { size: 26, fill: C.sub });
    const fd = (x, lbl) => L(x, 540, x, 580, { stroke: C.text, w: 5 }) + cbx(x, 606) + T(x + 38, 617, lbl, { size: 28 }) + L(x, 632, x, 668, { stroke: C.text, w: 5 });
    const mot = (x) => L(x, 724, x, 776, { stroke: C.text, w: 5 }) + Ci(x, 806, 30, { fill: C.panel2, stroke: C.text, w: 4 }) + T(x, 817, 'M', { size: 30, anchor: 'middle', weight: 700 }) + T(x + 44, 817, '전동기', { size: 28, fill: C.sub });
    o += fd(190, 'MCCB') + B(110, 668, 160, 56, 'MC·EOCR', { size: 28 }) + mot(190);
    o += fd(470, 'MCCB') + B(410, 668, 120, 56, 'VFD', { size: 28 }) + mot(470);
    o += fd(750, 'ELB') + B(665, 668, 170, 56, '콘센트·조명', { size: 28 });
    o += fd(1030, 'MCCB') + L(1030, 668, 1030, 694, { stroke: C.text, w: 5 }) + L(1000, 694, 1060, 694, { stroke: C.text, w: 6 }) + L(1000, 712, 1060, 712, { stroke: C.text, w: 6 }) + L(1030, 712, 1030, 740, { stroke: C.text, w: 5 }) + T(1076, 714, '전력용 콘덴서', { size: 28 });
    o += L(1310, 540, 1310, 596, { stroke: C.text, w: 5 }) + B(1262, 596, 96, 60, 'SPD', { size: 28 }) + L(1310, 656, 1310, 700, { stroke: C.text, w: 5 }) + gnd(1310, 700) + T(1372, 636, '서지보호장치', { size: 28 });
    return o + Ft('교육용 예시 · 기호는 알아보기 쉽게 단순화 · 실제 결선은 수전 방식·설비 규모마다 다름');
  }
  def('sld', { title: '수배전반 — 22.9kV 수전 단선결선도', states: [1], draw: sld,
    cap: { 1: '22.9kV로 받아 단로기·부하개폐기·피뢰기·계량용 변성기·CT·PT·진공차단기를 거쳐 변압기에서 380/220V로 낮추고, 모선에서 여러 분기로 나눈다(교육용 예시).' } });

  /* ═════════ prot · 측정·판단·차단 ═════════ */
  function prot(s) {
    const fault = s >= 3 && s <= 4, open = s === 5, y = 250;
    let o = Hd(['CT는 직렬, PT는 병렬 — 재서 알려 준다', '정상: 트립 신호 없음', '고장: CT가 잰 전류가 치솟는다', '계전기가 트립 코일에 신호를 보낸다', '접점이 열린다 — 측정·판단·차단'][s - 1]);
    o += L(90, y, 940, y, { stroke: fault ? C.red : C.text, w: fault ? 10 : 7 }) + L(1020, y, 1510, y, { stroke: C.text, w: 7 }) + (fault ? L(1020, y, 1280, y, { stroke: C.red, w: 10 }) : '');
    o += T(90, 212, '전원 쪽', { size: 30, fill: C.sub }) + T(1510, 212, '부하 쪽', { size: 30, anchor: 'end', fill: C.sub });
    // PT(병렬)
    o += L(300, y, 300, 300, { stroke: C.violet, w: 5 }) + R(290, 300, 20, 28, { rx: 3, fill: C.bg, stroke: C.violet, w: 3 }) + Ci(300, 350, 20, { stroke: C.violet, w: 5 }) + Ci(300, 380, 20, { stroke: C.violet, w: 5 }) + L(300, 400, 300, 424, { stroke: C.violet, w: 5 }) + gnd(300, 424, C.violet);
    o += P('M322 366H370V660H400', { stroke: C.violet, w: 3.5, dash: '10 7' }) + T(248, 378, 'PT', { size: 44, weight: 700, anchor: 'end', fill: C.violet }) + T(100, 520, '옆에 걸쳐서(병렬)', { size: 30 }) + T(100, 560, '전압을 잰다', { size: 30 });
    // CT(직렬)
    o += Ci(560, y, 30, { stroke: C.flux, w: 9 }) + L(560, 282, 560, 560, { stroke: fault ? C.red : C.flux, w: fault ? 7 : 3.5, dash: '10 7' }, fault ? pulse(0.4, 1, 0.5) : '');
    o += T(604, 338, 'CT', { size: 44, weight: 700, fill: C.flux }) + T(604, 384, '길에 끼워서(직렬)', { size: 30 }) + T(604, 424, '전류를 잰다', { size: 30 });
    // 보호계전기
    const disp = [['측정 신호', '받는 중', C.sub], ['전압·전류 정상', '트립 신호 없음', C.green], ['50 순시 과전류', '고장 판정', C.red], ['트립 신호', '보내는 중', C.amber], ['TRIP', '차단 완료', C.amber]][s - 1];
    o += R(400, 560, 340, 210, { rx: 16, fill: C.panel, stroke: C.line, w: 4 }) + T(570, 606, '보호계전기', { size: 34, weight: 700, anchor: 'middle' }) + R(420, 624, 300, 126, { rx: 8, fill: '#050912', stroke: disp[2], w: 3 });
    o += T(570, 676, disp[0], { size: 32, anchor: 'middle', fill: disp[2], weight: 700 }) + T(570, 722, disp[1], { size: 32, anchor: 'middle', fill: disp[2] });
    // 차단기 + 트립 코일
    o += R(900, 180, 160, 140, { rx: 14, fill: C.panel, stroke: C.line, w: 4 }) + T(980, 160, '차단기', { size: 40, weight: 700, anchor: 'middle' }) + Ci(940, y, 9, { fill: C.text }) + Ci(1020, y, 9, { fill: C.text });
    o += open ? L(1020, y, 956, 200, { stroke: C.amber, w: 9 }) : L(1020, y, 940, y, { stroke: C.text, w: 9 });
    o += P('M998 262v26h-22', { stroke: open ? C.dim : C.green, w: 5 }) + T(1076, 304, open ? '걸쇠 풀림' : '걸쇠', { size: 28, fill: open ? C.sub : C.green });
    o += B(900, 400, 160, 64, '트립 코일', { size: 30, stroke: s === 4 ? C.amber : C.line, color: s === 4 ? C.amber : C.text }) + L(980, 400, 980, 320, { stroke: C.dim, w: 3, dash: '6 6' });
    o += P('M740 664H980V464', { stroke: s === 4 ? C.amber : C.off, w: s === 4 ? 8 : 5, dash: s === 4 ? '18 12' : null }, s === 4 ? anim('stroke-dashoffset', '60;0', 0.6) : '');
    o += T(760, 700, s === 4 ? '트립 신호' : '트립 선(평소엔 신호 없음)', { size: 26, fill: s === 4 ? C.amber : C.dim });
    if (s >= 3) o += G(bolt(1280, y, 0.9, open ? C.dim : C.yellow), open ? 'opacity="0.5"' : '') + T(1280, 348, open ? '고장점(전류 끊김)' : '고장', { size: 32, anchor: 'middle', fill: open ? C.sub : C.red, weight: 700 });
    const say = [['큰 전류·전압을 작게 줄여', '계전기로 보낸다'], ['차단기는 걸쇠가 잡고 있다', '"닫아 둬" 명령은 없다'], ['CT 2차 전류가 급증', '계전기가 고장으로 판단'], ['신호가 걸쇠를 푼다', '끊는 힘은 스프링에서'], ['재는 일 = CT·PT', '판단 = 보호계전기', '끊는 일 = 차단기']][s - 1];
    say.forEach((t, i) => { o += T(1110, 560 + i * 52, t, { size: 34, weight: s === 5 ? 700 : null }); });
    return o + Ft('교육용 모델 · 한 선만 그린 그림(실제는 세 상) · 번호 50 = 순시 과전류(IEEE C37.2)');
  }
  def('prot', { title: '보호 — 재고, 판단하고, 끊는다', states: [1, 2, 3, 4, 5], draw: prot,
    cap: { 1: 'CT는 전류가 지나는 길에 끼워서(직렬) 전류를, PT는 옆에 걸쳐서(병렬) 전압을 잰다. 큰 값을 작은 측정 신호로 줄여 계전기에 보낸다.',
      2: '정상일 때 계전기는 아무 신호도 보내지 않는다. 차단기는 걸쇠 하나로 닫힌 채 버틴다. 「닫아 둬」라는 명령선은 없다.',
      3: '고장이 나면 CT가 잰 전류가 치솟는다. 계전기의 50번(순시 과전류) 요소가 곧바로 고장으로 판단한다.',
      4: '계전기가 차단기의 트립 코일에 트립 신호를 보낸다. 이 신호가 걸쇠를 푼다.',
      5: '접점이 열려 고장전류가 끊긴다. CT·PT가 재고, 보호계전기가 판단하고, 차단기가 끊는다.' } });

  /* ═════════ i2r · 줄열 ═════════ */
  function heatWire(x, y, w, h, lvl) { return R(x - 14, y - 14, w + 28, h + 28, { rx: (h + 28) / 2, fill: C.red, op: 0.12 + 0.3 * lvl }, RM ? '' : pulse(0.08 + 0.2 * lvl, 0.2 + 0.4 * lvl, 1.4)) + R(x, y, w, h, { rx: h / 2, fill: C.cuD, stroke: C.cu, w: 5 }); }
  function i2r1() { let o = Hd('전류가 흐르면 도체에서 열이 난다') + heatWire(160, 210, 1280, 80, 0.6) + edots(200, 226, 1200, 48, 26, 21);
    o += T(800, 480, 'P = I² × R', { size: 120, weight: 700, anchor: 'middle', fill: C.amber });
    o += T(140, 600, 'P  열이 나오는 빠르기(W)', { size: 32 }) + T(640, 600, 'I  전류(실효값, A)', { size: 32 }) + T(1080, 600, 'R  도체의 저항(Ω)', { size: 32 });
    o += T(140, 700, '가늘고 길수록 저항이 크다', { size: 38, weight: 700 }) + T(140, 756, 'R = ρ × 길이 ÷ 굵기(단면적)', { size: 34, fill: C.sub });
    return o + Ft('ρ(로) = 재료마다 정해진 고유 저항 · 교류에서는 전류의 실효값으로 계산'); }
  function i2r2() { let o = Hd('전류가 2배면 열은 4배');
    o += R(250, 400, 130, 130, { rx: 6, fill: C.amber, op: 0.85 }) + T(315, 600, '전류 1배', { size: 38, anchor: 'middle' }) + T(315, 652, '열 1', { size: 44, anchor: 'middle', weight: 700, fill: C.amber });
    o += A(520, 465, 700, 465, { stroke: C.sub, w: 8 }) + T(610, 428, '전류 ×2', { size: 34, anchor: 'middle', fill: C.sub });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) o += R(850 + i * 134, 266 + j * 134, 126, 126, { rx: 6, fill: C.red, op: 0.85 });
    o += T(980, 600, '전류 2배', { size: 38, anchor: 'middle' }) + T(980, 652, '열 4 (2 × 2)', { size: 44, anchor: 'middle', weight: 700, fill: C.red });
    o += T(140, 780, '저항이 같을 때, 발열 전력은 전류의 제곱에 비례한다', { size: 38, weight: 700 });
    return o + Ft('발열 전력(W) = 1초에 나오는 열의 양 · 온도(℃)와는 다른 것'); }
  function i2r3() { let o = Hd('같은 열(W)이어도 온도(℃)는 다르다');
    const cols = [[300, '공기 중 한 가닥', 0.3, C.green, '낮음'], [800, '여러 가닥 묶음', 0.85, C.red, '높음'], [1300, '관 속', 0.8, C.red, '높음']];
    cols.forEach((c, k) => { const x = c[0]; o += T(x, 190, c[1], { size: 36, anchor: 'middle', weight: 700 });
      if (k === 0) { o += Ci(x, 370, 46, { fill: C.cu }) + Ci(x, 370, 58, { stroke: C.sub, w: 5 }); for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; o += A(x + 74 * Math.cos(t), 370 + 74 * Math.sin(t), x + 124 * Math.cos(t), 370 + 124 * Math.sin(t), { stroke: C.red, w: 5, head: 16 }); } }
      if (k === 1) { [[0, 0], [72, 0], [-72, 0], [36, -62], [-36, -62], [36, 62], [-36, 62]].forEach((p, i) => { o += Ci(x + p[0], 370 + p[1], 26, { fill: i === 0 ? C.red : C.cu }) + Ci(x + p[0], 370 + p[1], 33, { stroke: C.sub, w: 4 }); }); o += T(x, 516, '가운데는 열이 갇힌다', { size: 28, anchor: 'middle', fill: C.sub }); }
      if (k === 2) { o += Ci(x, 370, 110, { stroke: C.steel, w: 16 }) + Ci(x, 370, 46, { fill: C.cu }) + Ci(x, 370, 58, { stroke: C.sub, w: 5 }) + T(x, 516, '관이 열을 가둔다', { size: 28, anchor: 'middle', fill: C.sub }); }
      o += R(x - 150, 560, 300, 40, { rx: 20, fill: C.panel2, stroke: C.line, w: 2.5 }) + R(x - 146, 564, 292 * c[2], 32, { rx: 16, fill: c[3] }) + T(x, 648, '온도 ' + c[4], { size: 32, anchor: 'middle', fill: c[3] }); });
    o += T(140, 740, '열이 빠져나갈 길이 좁으면 더 뜨거워진다', { size: 38, weight: 700 }) + T(140, 794, '그래서 허용전류는 깔아 놓은 방법과 주위 온도에 따라 달라진다', { size: 32 });
    return o + Ft('교육용 정성 그림 · 실제 허용전류는 규정의 표와 제조사 자료로 정한다'); }
  const I2R_COND = { '공기 중 한 가닥': 6.5, '관 속': 10, '여러 가닥 묶음': 15 };
  function i2rCalc(v) { const A0 = parseFloat(v.A), Rm = 17.2 / A0, Pm = v.I * v.I * Rm / 1000, th = I2R_COND[v.cond] * Math.pow(2.5 / A0, 0.35); return { Rm: Rm, P: Pm, T: 30 + Pm * th }; }
  def('i2r', { title: '줄열 — P = I²R', states: [1, 2, 3], draw: (s) => [i2r1, i2r2, i2r3][s - 1](),
    cap: { 1: '도체에는 저항이 있어서 전류가 흐르면 열이 난다. 열이 나오는 빠르기 P = I²R. 교류에서는 I에 실효값을 쓴다.',
      2: '저항이 같을 때 전류가 2배가 되면 발열 전력은 4배가 된다(2 × 2).',
      3: '4배가 되는 것은 열이 나오는 빠르기(W)이지 온도(℃)가 아니다. 온도는 열이 얼마나 잘 빠져나가느냐(포설 조건·주위 온도)에 달렸다.' },
    sim: { controls: [{ key: 'I', type: 'range', label: '전류(A)', min: 5, max: 60, step: 1, value: 20 }, { key: 'A', type: 'select', label: '구리선 굵기', options: ['1.5mm²', '2.5mm²', '4mm²', '6mm²', '10mm²'], value: '2.5mm²' }, { key: 'cond', type: 'select', label: '깔아 놓은 방법', options: ['공기 중 한 가닥', '관 속', '여러 가닥 묶음'], value: '관 속' }],
      draw: function (v) { const c = i2rCalc(v), t = Math.min(200, c.T), lvl = Math.min(1, (t - 30) / 120), col = c.T <= 70 ? C.green : c.T <= 100 ? C.amber : C.red, h = 24 + parseFloat(v.A) * 6;
        let o = Hd('전류 · 굵기 · 깔아 놓은 방법을 바꿔 보자') + heatWire(160, 230 - h / 2, 1280, h, lvl);
        o += T(140, 400, `발열 전력 약 ${c.P.toFixed(1)}W (1m마다)`, { size: 44, weight: 700, fill: C.amber }) + T(900, 400, `저항 ${c.Rm.toFixed(2)}mΩ/m`, { size: 34, fill: C.sub });
        o += T(140, 500, `도체 온도 약 ${c.T > 200 ? '200℃ 이상' : Math.round(c.T) + '℃'}`, { size: 52, weight: 700, fill: col }) + T(900, 496, c.T <= 70 ? '견딜 만하다' : c.T <= 100 ? '과열 — 절연이 빨리 늙는다' : '위험 — 절연이 상한다', { size: 36, weight: 700, fill: col });
        o += R(140, 560, 1320, 50, { rx: 25, fill: C.panel2, stroke: C.line, w: 2.5 }) + R(144, 564, Math.max(20, 1312 * (t - 20) / 180), 42, { rx: 21, fill: col });
        const x70 = 144 + 1312 * 50 / 180; o += L(x70, 546, x70, 624, { stroke: C.text, w: 4, dash: '6 6' }) + T(x70, 668, '70℃(예시 기준)', { size: 28, anchor: 'middle', fill: C.sub });
        o += T(140, 770, '같은 전류라도 굵기와 깔아 놓은 방법에 따라 온도가 달라진다', { size: 34 });
        return o + Ft('예시 모델(주위 30℃ 가정) · 실제 값 아님 · 70℃ = 흔한 비닐 절연 전선의 허용 온도로 둔 예시 기준'); },
      cap: function (v) { const c = i2rCalc(v); return `${v.I}A · ${v.A} · ${v.cond}: 발열 전력 약 ${c.P.toFixed(1)}W/m, 도체 온도 약 ${c.T > 200 ? '200℃ 이상' : Math.round(c.T) + '℃'}(예시 모델, 실제 값 아님). 발열 전력과 온도는 다른 것이다.`; } } });

  /* ═════════ tcc · 차단기와 전선의 협조 ═════════ */
  function tcc1() { let o = Hd('차단기는 전류가 클수록 빨리 끊는다');
    o += L(200, 700, 1480, 700, { stroke: C.dim, w: 3 }) + L(200, 170, 200, 700, { stroke: C.dim, w: 3 }) + T(218, 190, '끊는 데 걸리는 시간', { size: 30, fill: C.sub }) + T(1480, 750, '전류 →', { size: 30, anchor: 'end', fill: C.sub });
    o += L(400, 190, 400, 700, { stroke: C.sub, w: 3, dash: '10 8' }) + T(400, 750, '정격전류', { size: 30, anchor: 'middle' }) + T(300, 470, '안 끊음', { size: 32, anchor: 'middle', fill: C.sub });
    o += P('M440 200C470 430 650 530 1000 566', { stroke: C.amber, w: 9 }) + P('M1000 566V664H1460', { stroke: C.red, w: 9 });
    o += T(560, 330, '조금 넘으면', { size: 36, weight: 700, fill: C.amber }) + T(560, 378, '오래 걸려 끊는다', { size: 34 });
    o += T(1040, 580, '많이 넘으면', { size: 36, weight: 700, fill: C.red }) + T(1040, 628, '즉시 끊는다', { size: 34 });
    return o + Ft('정성 그림(시간-전류 특성) · 실제 곡선은 차단기 종류·제조사마다 다름'); }
  function tccAxis() { return A(140, 520, 1500, 520, { stroke: C.dim, w: 4 }) + T(1500, 480, '전류 →', { size: 30, anchor: 'end', fill: C.sub }); }
  function tcc2() { let o = Hd('전선보다 큰 차단기 = 구멍 난 보호') + R(560, 480, 540, 80, { rx: 0, fill: C.red, op: 0.32 }) + tccAxis();
    o += L(560, 450, 560, 590, { stroke: C.green, w: 7 }) + T(560, 430, 'IZ', { size: 46, weight: 700, anchor: 'middle', fill: C.green }) + T(560, 640, '전선 허용전류', { size: 30, anchor: 'middle' });
    o += L(1100, 450, 1100, 590, { stroke: C.amber, w: 7 }) + T(1100, 430, 'In', { size: 46, weight: 700, anchor: 'middle', fill: C.amber }) + T(1100, 640, '차단기 정격', { size: 30, anchor: 'middle' });
    o += T(830, 340, '보호 안 되는 구간', { size: 40, weight: 700, anchor: 'middle', fill: C.red }) + Ci(830, 520, 17, { fill: C.text }, pulse(0.4, 1, 0.9)) + T(830, 640, '지금 흐르는 전류', { size: 30, anchor: 'middle', fill: C.sub });
    o += T(140, 770, '차단기에게는 정상, 전선에게만 과부하', { size: 42, weight: 700 });
    return o + Ft('교육용 그림 · 차단기가 있어도 전선보다 크게 고르면 전선의 과부하를 못 막는다'); }
  function tcc3() { let o = Hd('바른 순서: 부하 ≤ 차단기 ≤ 전선') + T(800, 300, 'IB ≤ In ≤ IZ', { size: 100, weight: 700, anchor: 'middle', fill: C.green }) + tccAxis();
    [[420, 'IB', '평소 부하전류', C.flux], [800, 'In', '차단기 정격', C.amber], [1180, 'IZ', '전선 허용전류', C.green]].forEach((q) => { o += L(q[0], 470, q[0], 570, { stroke: q[3], w: 7 }) + T(q[0], 452, q[1], { size: 44, weight: 700, anchor: 'middle', fill: q[3] }) + T(q[0], 620, q[2], { size: 30, anchor: 'middle' }); });
    o += T(140, 740, '전선이 지치기 전에 차단기가 먼저 움직이도록 고른다', { size: 40, weight: 700 });
    return o + Ft('과부하 보호 협조 조건 · IEC 60364-4-43과 같은 식 · KEC 조항 번호(212.4.1)는 원문 대조 필요'); }
  def('tcc', { title: '보호 협조 — 차단기와 전선', states: [1, 2, 3], draw: (s) => [tcc1, tcc2, tcc3][s - 1](),
    cap: { 1: '차단기는 전류가 정격을 조금 넘으면 한참 뒤에, 많이 넘으면 곧바로 끊는다. 이것이 시간-전류 특성이다.',
      2: '전선의 허용전류(IZ)보다 차단기 정격(In)이 크면, 그 사이의 전류는 전선에게만 과부하다. 차단기는 정상으로 본다.',
      3: '바른 순서는 IB ≤ In ≤ IZ. 평소 부하전류 ≤ 차단기 정격 ≤ 전선 허용전류.' } });

  /* ═════════ 3ph · 3상 교류 ═════════ */
  function ph1() { let o = Hd('세 개의 길 = 세 개의 상');
    [[1, 250, 'L1 (R상)'], [2, 420, 'L2 (S상)'], [3, 590, 'L3 (T상)']].forEach((q) => { const y = q[1];
      o += R(330, y, 1100, 76, { rx: 8, fill: q[0] === 2 ? C.L2 : phCol(q[0]), stroke: q[0] === 2 ? C.L2o : '#000a', w: 4 }) + L(340, y + 12, 1420, y + 12, { stroke: '#fff3', w: 4 });
      o += R(420, y + 76, 44, 40, { rx: 4, fill: C.steel }) + R(1296, y + 76, 44, 40, { rx: 4, fill: C.steel }) + T(70, y + 52, q[2], { size: 40, weight: 700, fill: phCol(q[0]) }); });
    o += T(140, 790, '세 길 사이는 절연으로 떼어 놓는다(받침 = 지지 애자)', { size: 36 });
    return o + Ft('옛 이름 R·S·T = 지금 표기 L1·L2·L3 · 색: 갈색·검정·회색(검정은 밝은 테두리로 그림)'); }
  function ph2() { const x0 = 100, w = 900, y0 = 440, amp = 170, cx = 1290, cy = 440; let o = Hd('세 물결이 120°씩 어긋나 있다');
    o += L(x0, y0, x0 + w + 20, y0, { stroke: C.dim, w: 2.5 });
    [1, 2, 3].forEach((i) => { o += PH(i, sine(x0, y0, w, amp, 2, -(i - 1) * 2 * Math.PI / 3), 7); });
    o += T(120, 216, 'L1', { size: 34, weight: 700, fill: C.L1 }) + T(190, 216, 'L2', { size: 34, weight: 700, fill: C.L2o }) + T(260, 216, 'L3', { size: 34, weight: 700, fill: C.L3 });
    let ar = ''; [1, 2, 3].forEach((i) => { const a = -Math.PI / 2 + (i - 1) * 2 * Math.PI / 3; ar += A(cx, cy, cx + 160 * Math.cos(a), cy + 160 * Math.sin(a), { stroke: phCol(i), w: 9 }); });
    o += Ci(cx, cy, 178, { stroke: C.dim, w: 2.5, dash: '6 8' }) + G(spin(cx, cy, 5, -1) + ar) + Ci(cx, cy, 9, { fill: C.text }) + T(cx, 680, '120°씩 벌어진 화살표 셋', { size: 30, anchor: 'middle', fill: C.sub });
    o += T(100, 740, '세 값을 더하면 어느 순간에도 0이다(균형일 때)', { size: 42, weight: 700, fill: C.amber });
    return o + Ft('3상 = 크기는 같고 때만 3분의 1주기씩 어긋난 세 교류 · 이 「합 = 0」이 지락 검출의 바탕이 된다'); }
  def('3ph', { title: '3상 교류 — 120°씩 어긋난 세 물결', states: [1, 2], draw: (s) => (s === 1 ? ph1() : ph2()),
    cap: { 1: '수배전반 안에는 굵은 구리 띠(모선) 세 가닥이 나란히 있다. 세 개의 상, L1·L2·L3(옛 이름 R·S·T)이다.',
      2: '세 상의 전압은 크기가 같고 서로 120°씩 어긋나 있다. 균형이 맞으면 세 값을 더한 합은 어느 순간에도 0이다.' } });

  /* ═════════ sc · 단락전류 ═════════ */
  def('sc', { title: '단락전류 — 무한대가 아니다', states: [1],
    draw: function () { let o = Hd('단락전류의 크기는 길 위의 임피던스가 정한다');
      o += P('M200 380V230H1300V520H200V460', { stroke: C.red, w: 16, op: 0.3 }, pulse(0.15, 0.5, 0.7)) + P('M200 380V230H1300V520H200V460', { stroke: C.text, w: 6 });
      o += Ci(200, 420, 42, { fill: C.bg, stroke: C.text, w: 5 }) + P(sine(176, 420, 48, 14, 1, 0), { stroke: C.text, w: 5 }) + T(200, 590, '전원', { size: 32, anchor: 'middle' });
      [[320, '전원 임피던스'], [640, '변압기 임피던스'], [960, '선로 임피던스']].forEach((q) => { o += B(q[0], 186, 240, 88, q[1], { size: 28, fill: C.panel2 }); });
      o += bolt(1300, 380, 1.2) + T(1370, 392, '단락', { size: 40, weight: 700, fill: C.red });
      o += T(800, 400, '전류를 막는 것은 이 셋뿐', { size: 34, anchor: 'middle', fill: C.sub });
      o += T(800, 680, '단락전류 = 전압 ÷ (전원 + 변압기 + 선로 임피던스)', { size: 40, weight: 700, anchor: 'middle', fill: C.amber });
      o += T(800, 742, '평소의 수십 배가 될 수 있지만 무한대는 아니다', { size: 36, anchor: 'middle' });
      o += T(800, 800, '예시: 변압기 %임피던스 5% → 정격전류의 약 20배(100 ÷ 5)', { size: 30, anchor: 'middle', fill: C.sub });
      return o + Ft('예시는 변압기만 본 값 · 전원·선로 임피던스를 더하면 더 작다 · 임피던스 = 교류에서 전류를 막는 정도'); },
    cap: { 1: '단락이 나면 부하가 빠진 지름길이 생겨 전류가 치솟는다. 하지만 전원·변압기·선로의 임피던스가 남아 있어 무한대가 되지는 않는다.' } });

  /* ═════════ vcb · 진공차단기 ═════════ */
  function vcbDraw(t, gap, head, line) {
    const TS = 0.45, TZ = 2 / 3, arc = t >= TS && t < TZ, haze = t >= TZ && t < TZ + 0.06, cur = Math.abs(Math.sin(t * 3 * Math.PI));
    let o = Hd(head); const yc = 434, ym = yc + gap;
    o += R(210, 150, 320, 26, { rx: 6, fill: C.steel }) + R(210, 754, 320, 26, { rx: 6, fill: C.steel }) + R(230, 176, 280, 578, { rx: 26, fill: '#0e1830', stroke: C.line, w: 4 });
    o += L(272, 300, 272, 640, { stroke: C.steel, w: 5 }) + L(468, 300, 468, 640, { stroke: C.steel, w: 5 });
    o += R(350, 110, 40, 300, { rx: 4, fill: C.cu }) + R(300, 400, 140, 34, { rx: 8, fill: C.cu, stroke: '#0008', w: 2 });
    o += R(350, ym + 30, 40, 830 - ym - 30, { rx: 4, fill: C.cu }) + R(300, ym, 140, 34, { rx: 8, fill: C.cu, stroke: '#0008', w: 2 });
    o += P('M350 660l-22 12l22 12l-22 12l22 12l-22 12l22 12M390 660l22 12l-22 12l22 12l-22 12l22 12l-22 12', { stroke: C.steel, w: 4 });
    if (arc && gap > 0) { const n = Math.max(2, Math.round(3 + cur * 5)); for (let i = 0; i < n; i++) { const x = 318 + i * (104 / (n - 1 || 1)); o += L(x, yc + 2, x + (i % 2 ? 6 : -6), ym - 2, { stroke: i % 2 ? '#ffffff' : C.violet, w: 3 + cur * 5, op: 0.5 + cur * 0.5 }, pulse(0.3, 1, 0.12 + i * 0.03)); }
      o += R(300, yc, 140, Math.max(4, gap), { rx: 4, fill: C.violet, op: 0.25 * cur }); }
    if (haze) o += R(296, yc, 148, Math.max(4, gap), { rx: 6, fill: C.violet, op: 0.14 });
    o += lead(546, 414, 446, 416) + T(556, 424, '고정 접점', { size: 30 }) + lead(546, ym + 30, 446, ym + 18) + T(556, ym + 40, '가동 접점', { size: 30 }) + lead(546, 222, 500, 240) + T(556, 232, '진공 용기', { size: 30 });
    if (gap > 0) o += T(120, yc + gap / 2 + 28, t >= TZ ? '절연 틈' : '아크', { size: 34, weight: 700, fill: t >= TZ ? C.green : C.violet }) + lead(196, yc + gap / 2 + 16, 296, yc + gap / 2 + 17, t >= TZ ? C.green : C.violet);
    // 전류 파형
    const x0 = 780, w = 760, y0 = 450, amp = 200, X = (q) => x0 + w * q, Y = (q) => y0 - amp * Math.sin(q * 3 * Math.PI);
    o += L(x0, y0, x0 + w, y0, { stroke: C.dim, w: 2.5 }) + T(x0, 196, '고장전류(교류)', { size: 30, fill: C.sub });
    o += P(sine(x0, y0, w, amp, 1.5, 0, 0, TS), { stroke: C.text, w: 7 }) + P(sine(x0, y0, w, amp, 1.5, 0, TS, TZ), { stroke: C.violet, w: 9 }) + P(sine(x0, y0, w, amp, 1.5, 0, TZ, 1), { stroke: C.dim, w: 3, dash: '8 10' }) + L(X(TZ), y0, x0 + w, y0, { stroke: C.green, w: 8 });
    o += Ci(X(TS), Y(TS), 10, { fill: C.text }) + T(X(TS) - 16, Y(TS) + 54, '접점 분리', { size: 28, anchor: 'end', fill: C.sub }) + Ci(X(TZ), y0, 12, { fill: C.green }) + T(X(TZ) - 14, y0 - 44, '전류 영점', { size: 30, anchor: 'end', fill: C.green });
    o += T(X(0.84), y0 + 50, '전류 0 — 끊김', { size: 30, anchor: 'middle', fill: C.green }) + T(X(0.86), 250, '끊지 못했다면', { size: 26, anchor: 'middle', fill: C.dim });
    const yy = t < TZ ? Y(t) : y0; o += L(X(t), 220, X(t), 690, { stroke: C.amber, w: 3, dash: '8 8' }) + Ci(X(t), yy, 16, { fill: C.amber }, pulse(0.5, 1, 0.8));
    o += T(780, 770, line, { size: 34, weight: 700 });
    return o + Ft('교육용 모델 · 아주 느리게 본 화면 · 실제 접점 틈은 1cm 안팎(예시, 정격마다 다름)');
  }
  const VCB_S = { 1: [0.47, 12, '접점이 벌어지기 시작한다', '① 걸쇠가 풀리며 접점이 떨어진다'], 2: [0.55, 56, '금속 증기가 아크를 이룬다', '② 접점에서 나온 금속 증기로 전류가 이어진다'],
    3: [2 / 3, 86, '전류 영점에서 아크가 꺼진다', '③ 전류가 0이 되는 순간 아크가 꺼진다'], 4: [0.88, 104, '절연이 회복된다 — 차단 완료', '④ 진공의 절연이 되살아나 다시 붙지 않는다'] };
  def('vcb', { title: '진공차단기 — 아크와 전류 영점', states: [1, 2, 3, 4], draw: (s) => { const q = VCB_S[s]; return vcbDraw(q[0], q[1], q[2], q[3]); },
    cap: { 1: '트립 신호로 걸쇠가 풀리면 진공 용기 속 접점이 떨어지기 시작한다.',
      2: '접점이 떨어져도 전류는 바로 끊기지 않는다. 접점에서 녹아 나온 금속 증기가 아크(빛나는 전기 길)를 이룬다.',
      3: '교류는 반 주기마다 0을 지난다. 그 전류 영점에서 아크가 꺼진다.',
      4: '금속 증기가 순식간에 식어 흩어지며 진공의 절연이 되살아난다. 다시 걸리는 전압을 버티면 차단 완료.' },
    sim: { controls: [{ key: 't', type: 'range', label: '시간(아주 느린 화면)', min: 0, max: 100, step: 1, value: 30 }],
      draw: function (v) { const t = v.t / 100, gap = t < 0.45 ? 0 : Math.min(104, (t - 0.45) / 0.4 * 104);
        const st = t < 0.45 ? ['닫혀 있다 — 고장전류가 흐르는 중', '접점이 붙어 있어 전류가 그대로 흐른다'] : t < 2 / 3 ? ['아크 — 벌어져도 아직 흐른다', '금속 증기 아크가 전류를 이어 준다'] : ['전류 영점을 지나 끊겼다', '진공의 절연이 되살아나 전압을 버틴다'];
        return vcbDraw(t, gap, st[0], st[1]); },
      cap: function (v) { const t = v.t / 100; return t < 0.45 ? '아직 접점이 닫혀 있다. 고장전류가 그대로 흐른다.' : t < 2 / 3 ? '접점은 벌어졌지만 금속 증기 아크로 전류가 이어진다. 전류가 0이 되는 순간을 기다린다.' : '전류 영점에서 아크가 꺼졌고 진공의 절연이 회복됐다. 전류는 0이다.'; } } });

  /* ═════════ tns · TN-S 보호접지 ═════════ */
  const TY = { 1: 230, 2: 290, 3: 350, N: 410, PE: 470 };
  function tnsDraw(q) { // q = {fault, pe, tripped, touch, hiPE, person, head, lines:[..], note}
    const live = !q.tripped; let o = Hd(q.head);
    // 전원: 변압기 2차(Y결선) — 중성점 접지, N과 PE가 따로 나온다
    o += R(70, 190, 250, 330, { rx: 16, fill: C.panel, stroke: C.line, w: 3 });
    [1, 2, 3].forEach((i) => { o += P(`M250 ${TY[i]}a13 13 0 0 1 26 0a13 13 0 0 1 26 0a13 13 0 0 1 28 0`, { stroke: phCol(i), w: 6 }); });
    o += L(250, 230, 250, 600, { stroke: C.text, w: 6 }) + Ci(250, 410, 11, { fill: C.text }) + gnd(250, 600) + T(296, 624, '접지극', { size: 28, fill: C.sub }) + T(90, 236, '변압기', { size: 30 }) + T(90, 274, '2차', { size: 30 }) + T(90, 420, '중성점', { size: 28, fill: C.sub });
    // 선 5가닥
    [1, 2, 3].forEach((i) => { o += G(PH(i, `M330 ${TY[i]}H410`, 8) + PH(i, `M480 ${TY[i]}H1500`, 8), live ? '' : 'opacity="0.35"') + T(1512, TY[i] + 11, 'L' + i, { size: 30, weight: 700, fill: phCol(i) }); });
    o += G(PH(4, `M250 ${TY.N}H1500`, 8), live ? '' : 'opacity="0.5"') + T(1512, TY.N + 11, 'N', { size: 30, weight: 700, fill: C.N });
    o += PEp(`M250 ${TY.PE}H1500`, 8) + T(1512, TY.PE + 11, 'PE', { size: 30, weight: 700, fill: C.green });
    // 보호장치
    o += R(410, 205, 70, 170, { rx: 10, fill: C.panel2, stroke: q.tripped ? C.red : q.fault && q.pe ? C.amber : C.line, w: 4 }, q.fault && q.pe && !q.tripped ? pulse(0.4, 1, 0.4) : '') + T(445, 190, '보호장치', { size: 28, anchor: 'middle', fill: q.tripped ? C.red : C.text });
    [1, 2, 3].forEach((i) => { o += q.tripped ? L(424, TY[i] + 4, 462, TY[i] - 18, { stroke: C.red, w: 6 }) : L(418, TY[i], 472, TY[i], { stroke: C.text, w: 6 }); });
    // 단상 부하(조명): L1–N
    o += P(`M620 ${TY[1]}V640H670M730 640H780V${TY.N}`, { stroke: C.line, w: 5, op: live ? 1 : 0.4 }) + Ci(620, TY[1], 8, { fill: C.text }) + Ci(780, TY.N, 8, { fill: C.text }) + Ci(700, 640, 30, { fill: live ? '#5a4a10' : C.panel, stroke: live ? C.yellow : C.dim, w: 4 }) + T(700, 712, '단상 부하(조명)', { size: 28, anchor: 'middle', fill: C.sub });
    // 전동기와 금속 외함
    const hot = q.fault && !q.tripped && !q.pe;
    o += R(1090, 570, 380, 230, { rx: 22, fill: '#101a2c', stroke: hot ? C.red : C.steel, w: 9 }, hot ? pulse(0.5, 1, 0.6) : '') + T(1280, 838, '전동기 외함(금속)', { size: 30, anchor: 'middle' });
    [1, 2, 3].forEach((i) => { const x = 1090 + i * 60; o += L(x, TY[i], x, 620, { stroke: phCol(i), w: 5, op: live ? 1 : 0.35 }) + Ci(x, TY[i], 8, { fill: C.text }) + P(`M${x} 620a13 13 0 0 1 0 26a13 13 0 0 1 0 26a13 13 0 0 1 0 28`, { stroke: phCol(i), w: 6 }); });
    o += L(1150, 700, 1270, 700, { stroke: C.text, w: 5 });
    // PE ↔ 외함
    if (q.pe) o += PEp(`M1420 ${TY.PE}V570`, q.hiPE ? 12 : 8) + Ci(1420, 570, q.hiPE ? 18 : 12, { fill: C.green, stroke: C.yellow, w: 4 }, q.hiPE ? pulse(0.5, 1, 0.8) : '') + Ci(1420, TY.PE, 8, { fill: C.green });
    else o += PEp(`M1420 ${TY.PE}V500`, 8) + PEp('M1420 540V570', 8, 0.6) + L(1396, 506, 1444, 534, { stroke: C.red, w: 7 }) + L(1444, 506, 1396, 534, { stroke: C.red, w: 7 }) + T(1380, 530, 'PE 끊김', { size: 28, anchor: 'end', fill: C.red });
    // 평소 부하전류(제자리 왕복) — L1~L3와 N에만
    if (live && !q.fault) { [1, 2, 3].forEach((i) => { o += G(sway(9, 0, 1.2) + edots(520, TY[i] - 3, 560, 6, 9, 30 + i, { jit: 2, r: 5 })); }); o += G(sway(9, 0, 1.2) + edots(300, TY.N - 3, 460, 6, 7, 39, { jit: 2, r: 5 })); }
    // 절연 고장
    if (q.fault) o += bolt(1118, 660, 0.7) + T(1196, 778, '절연 고장', { size: 28, anchor: 'middle', fill: C.red });
    const loop = `M250 ${TY[1]}H1150V650L1092 650V572H1420V${TY.PE}H250V${TY[1]}`;
    if (q.fault && q.pe && !q.tripped) o += P(loop, { stroke: C.red, w: 18, op: 0.45, dash: '30 16' }, anim('stroke-dashoffset', '0;46;0', 0.5)) + T(830, 560, '큰 고장전류의 고리', { size: 32, weight: 700, fill: C.red });
    if (q.fault && q.pe && q.tripped) o += P(loop, { stroke: C.red, w: 6, op: 0.4, dash: '10 14' }) + T(830, 560, '고리가 끊겼다', { size: 32, weight: 700, fill: C.green });
    if (q.volt) o += T(1384, 684, q.volt[0], { size: 26, anchor: 'middle', fill: q.volt[2] }) + T(1384, 722, q.volt[1], { size: 26, anchor: 'middle', weight: 700, fill: q.volt[2] });
    // 사람(직접 해 보기에서만)
    if (q.person) { const tc = q.touch; o += L(900, 808, 1080, 808, { stroke: C.dim, w: 4 });
      o += Ci(990, 606, 22, { stroke: C.text, w: 5 }) + L(990, 628, 990, 724, { stroke: C.text, w: 6 }) + L(990, 724, 968, 806, { stroke: C.text, w: 6 }) + L(990, 724, 1012, 806, { stroke: C.text, w: 6 }) + (tc ? L(990, 654, 1088, 644, { stroke: C.text, w: 6 }) : L(990, 654, 1020, 716, { stroke: C.text, w: 6 })) + L(990, 654, 962, 716, { stroke: C.text, w: 6 });
      if (tc && hot) o += P('M1088 644L990 654V808Q990 832 940 832H250V632', { stroke: C.red, w: 9, dash: '18 12', op: 0.9 }, anim('stroke-dashoffset', '0;30;0', 0.5)); }
    (q.lines || []).forEach((t, i) => { o += T(60, (q.person ? 748 : 770) + i * 44, t[0], { size: 34, weight: 700, fill: t[1] || C.text }); });
    return o + (q.person ? '' : Ft(q.note || '교육용 모델 · TN-S: 중성선 N과 보호도체 PE를 처음부터 끝까지 따로 깐다'));
  }
  function tns(s) {
    if (s === 0) return tnsDraw({ fault: 0, pe: 1, head: '평소: PE에는 전류가 흐르지 않는다', lines: [['일하는 선은 L1·L2·L3와 N', C.text], ['PE는 조용히 기다린다(전류 0)', C.green]] });
    if (s === 1) return tnsDraw({ fault: 0, pe: 1, hiPE: 1, head: '금속 외함을 PE에 묶어 둔다', lines: [['외함 ↔ PE ↔ 변압기 중성점', C.green], ['만일을 위해 미리 내어 둔 길']] });
    if (s === 2) return tnsDraw({ fault: 1, pe: 1, head: '절연 고장: 전류가 변압기로 돌아가는 고리', lines: [['L1 → 외함 → PE → 변압기 중성점', C.red], ['큰 전류 → 보호장치가 알아채고 끊는다', C.amber]], note: '교육용 모델 · 끊기기 전 짧은 순간에는 외함에 전압이 걸린다 → 그래서 정해진 시간 안에 끊어야 한다' });
    return tnsDraw({ fault: 1, pe: 1, tripped: 1, head: '땅에서 사라진 것이 아니다', lines: [['고장전류는 변압기로 되돌아갔다', C.text], ['PE가 길을 내고, 보호장치가 끊었다', C.green]], note: '교육용 모델 · 접지선에 전류가 흐른다고 안전한 것이 아니다 — 보호장치가 제때 끊어야 안전하다' });
  }
  def('tns', { title: '보호접지 — TN-S 고장 고리', states: [0, 1, 2, 3], draw: tns,
    cap: { 0: '작품 속 공장은 TN-S 방식이다. 평소 전류는 상도체(L1~L3)와 중성선(N)으로만 흐르고, 보호도체(PE)에는 흐르지 않는다.',
      1: 'PE는 전동기의 금속 외함을 변압기 중성점까지 이어 둔 선이다. 아무 일 없는 날에는 전류가 0이다.',
      2: '절연이 무너지면 L → 외함 → PE → 변압기 중성점으로 닫힌 고리가 생긴다. 큰 전류가 흐르고, 보호장치가 그것을 보고 회로를 끊는다.',
      3: '고장전류는 땅에서 사라지지 않고 변압기로 돌아간다. PE(길)와 보호장치(끊기)가 함께 있어야 사람이 지켜진다.' },
    sim: { controls: [{ key: 'fault', type: 'toggle', label: '절연 고장', value: true }, { key: 'pe', type: 'toggle', label: '보호도체(PE) 연결', value: true }, { key: 'touch', type: 'toggle', label: '사람이 외함을 만짐', value: false }],
      draw: function (v) { const q = { fault: v.fault, pe: v.pe, touch: v.touch, person: 1 };
        if (!v.fault) { q.head = '고장 없음 — 외함은 안전하다'; q.volt = ['외함 전압', '0V', C.green]; q.lines = [[v.pe ? 'PE에는 전류가 흐르지 않는다' : 'PE가 끊겨도 지금은 티가 안 난다 — 그래서 무섭다', v.pe ? C.green : C.amber]]; }
        else if (v.pe) { q.tripped = 1; q.head = '고장 + PE 연결 → 자동으로 끊긴다'; q.volt = ['차단됨', '0V', C.green]; q.lines = [['큰 전류가 PE로 돌아 보호장치가 끊었다', C.green], [v.touch ? '끊기기 전 한순간은 외함에 전압 — 그래서 빨리 끊는다' : '사람이 만지기 전에 회로가 죽었다', C.text]]; }
        else { q.head = v.touch ? '고장 + PE 끊김 + 접촉 → 몸이 길이 된다' : '고장 + PE 끊김 → 외함에 전압이 남는다'; q.volt = ['외함 전압', '≈ 220V(예시)', C.red];
          q.lines = v.touch ? [['전류: 외함 → 몸 → 바닥·땅 → 접지극 → 변압기 (위험)', C.red], ['전류가 작아 배선용차단기는 모른다 — 누전차단기가 잡는다', C.amber]] : [['돌아갈 고리가 없어 큰 전류가 안 흐른다 → 보호장치는 가만히 있다', C.amber], ['외함은 전압이 걸린 채 누군가를 기다린다', C.red]]; }
        return tnsDraw(q); },
      cap: function (v) { return !v.fault ? '고장이 없으면 외함 전압은 0V이고 PE에는 전류가 흐르지 않는다.' : v.pe ? 'PE가 이어져 있으면 고장전류가 변압기로 돌아가는 고리가 생겨 큰 전류가 흐르고, 보호장치가 자동으로 끊는다.' : v.touch ? 'PE가 끊긴 채 고장이 나면 외함에 전압이 남는다. 사람이 만지면 몸 → 땅 → 접지극 → 변압기로 전류가 흐른다(위험). 교육용 모델.' : 'PE가 끊긴 채 고장이 나면 고리가 없어 큰 전류가 흐르지 않고, 보호장치도 움직이지 않는다. 외함에는 전압(예시 약 220V)이 남는다.'; } } });

  /* ═════════ im · 유도전동기 ═════════ */
  function imDraw(q) { // q = {stator, field(초), rotor(초), marks, torque, dimRotor}
    const cx = 480, cy = 480; let o = '';
    o += Ci(cx, cy, 290, { fill: C.panel2, stroke: C.line, w: 4 }) + Ci(cx, cy, 205, { fill: C.bg, stroke: C.line, w: 3 });
    [[-90, 1], [90, 1], [30, 2], [210, 2], [150, 3], [330, 3]].forEach((p) => { const a = p[0] * Math.PI / 180; o += Ci(cx + 247 * Math.cos(a), cy + 247 * Math.sin(a), 31, { fill: p[1] === 2 ? C.L2 : phCol(p[1]), stroke: p[1] === 2 ? C.L2o : '#0008', w: 3, op: q.stator ? 1 : 0.6 }); });
    let rot = Ci(cx, cy, 185, { fill: '#232f47', stroke: C.steel, w: 4 }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rot += Ci(cx + 158 * Math.cos(a), cy + 158 * Math.sin(a), 15, { fill: '#b9c2cf', stroke: '#0008', w: 2 }); }
    rot += Ci(cx, cy, 30, { fill: C.steel }) + L(cx, cy - 30, cx, cy - 120, { stroke: C.amber, w: 8 });
    o += G((q.rotor ? spin(cx, cy, q.rotor) : '') + rot, q.dimRotor ? 'opacity="0.45"' : '');
    if (q.field) { let f = P(`M${r(cx + 198 * Math.cos(-1))} ${r(cy + 198 * Math.sin(-1))}A198 198 0 0 1 ${r(cx + 198 * Math.cos(1))} ${r(cy + 198 * Math.sin(1))}`, { stroke: '#ff6b7d', w: 14 }) + P(`M${r(cx - 198 * Math.cos(-1))} ${r(cy - 198 * Math.sin(-1))}A198 198 0 0 1 ${r(cx - 198 * Math.cos(1))} ${r(cy - 198 * Math.sin(1))}`, { stroke: '#5b9bff', w: 14 });
      [-90, -45, 0, 45, 90].forEach((d) => { f += A(cx - Math.sqrt(180 * 180 - d * d), cy + d, cx + Math.sqrt(180 * 180 - d * d), cy + d, { stroke: C.flux, w: 4, dash: '14 12', head: 18, op: 0.75 }); });
      if (q.marks) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = cx + 158 * Math.cos(a), y = cy + 158 * Math.sin(a), s = Math.sin(a); if (Math.abs(s) < 0.3) continue; f += s < 0 ? Ci(x, y, 6, { fill: C.red }) : L(x - 8, y - 8, x + 8, y + 8, { stroke: C.red, w: 4 }) + L(x + 8, y - 8, x - 8, y + 8, { stroke: C.red, w: 4 }); }
      o += G(spin(cx, cy, q.field) + f); }
    if (q.torque) o += P(`M${cx - 92} ${cy - 70}A116 116 0 0 1 ${cx + 92} ${cy - 70}`, { stroke: C.amber, w: 10 }) + Pg([[cx + 112, cy - 46], [cx + 70, cy - 60], [cx + 100, cy - 94]], { fill: C.amber });
    return o;
  }
  const IMX = 860;
  function im(s) {
    if (s === 1) return Hd('고정자: 전원과 이어진 3상 권선') + imDraw({ stator: 1, dimRotor: 1 }) + T(IMX, 300, '고정자', { size: 48, weight: 700, fill: C.flux }) + T(IMX, 352, '세 상의 권선이 둘러 감겨 있다', { size: 34 }) +
      T(IMX, 480, '회전자', { size: 48, weight: 700, fill: C.sub }) + T(IMX, 532, '농형(다람쥐 쳇바퀴 모양)', { size: 34 }) + T(IMX, 578, '금속 막대 + 양 끝을 묶는 고리', { size: 30, fill: C.sub }) + T(IMX, 620, '전원선도 브러시도 없다', { size: 30, fill: C.sub }) + Ft('교육용 모델 · 2극 농형 유도전동기를 단순하게 그린 단면');
    if (s === 2) return Hd('회전자계: 빙글 도는 자기장') + imDraw({ stator: 1, field: 3, dimRotor: 1 }) + T(IMX, 320, '회전자계', { size: 48, weight: 700, fill: C.flux }) + T(IMX, 376, '세 상의 전류가 차례로 커진다', { size: 34 }) + T(IMX, 424, '→ 자기장의 방향이 돌아간다', { size: 34 }) +
      T(IMX, 540, '고정자는 가만히 있는데', { size: 32, fill: C.sub }) + T(IMX, 584, '자기장만 돈다', { size: 32, fill: C.sub }) + Ft('교육용 모델 · 빨강·파랑 띠 = 도는 자기장의 N·S 쪽');
    if (s === 3) return Hd('회전자 막대에 전류가 유도된다') + imDraw({ stator: 1, field: 3, marks: 1 }) + T(IMX, 320, '유도전류', { size: 48, weight: 700, fill: C.red }) + T(IMX, 376, '도는 자기장이 막대를 스친다', { size: 34 }) + T(IMX, 424, '→ 막대에 전류가 생긴다', { size: 34 }) +
      T(IMX, 540, '회전자는 전원과 전선으로', { size: 32, fill: C.amber }) + T(IMX, 584, '이어져 있지 않다', { size: 32, fill: C.amber }) + Ft('교육용 모델 · 빨간 점·× = 막대 전류의 방향(나오는 쪽·들어가는 쪽)');
    if (s === 4) return Hd('자기장 × 전류 = 돌리는 힘') + imDraw({ stator: 1, field: 3, marks: 1, torque: 1, rotor: 5 }) + T(IMX, 320, '토크(돌리는 힘)', { size: 48, weight: 700, fill: C.amber }) + T(IMX, 376, '전류가 흐르는 막대가', { size: 34 }) + T(IMX, 424, '자기장 속에서 힘을 받는다', { size: 34 }) +
      T(IMX, 540, '회전자가 자기장을 따라', { size: 32, fill: C.sub }) + T(IMX, 584, '같은 방향으로 돌기 시작한다', { size: 32, fill: C.sub }) + Ft('교육용 모델 · 주황 막대 = 회전자의 위치 표시');
    return Hd('회전자는 늘 조금 느리다 — 슬립') + imDraw({ stator: 1, field: 3, rotor: 3.9 }) + T(IMX, 290, '자기장의 속도(동기속도)', { size: 32, fill: C.flux }) + T(IMX, 344, 'Ns = 120 × f ÷ p', { size: 50, weight: 700, fill: C.flux }) +
      T(IMX, 450, '느린 정도(슬립)', { size: 32, fill: C.amber }) + T(IMX, 504, 's = (Ns − N) ÷ Ns', { size: 50, weight: 700, fill: C.amber }) + T(IMX, 600, '예: 4극 · 60Hz → Ns = 1,800rpm', { size: 34 }) + T(IMX, 650, '따라잡으면 유도전류도 힘도 0', { size: 32, fill: C.sub }) + Ft('f 주파수 · p 극수 · N 회전자 속도 · 그림은 차이를 크게 과장(실제 슬립은 정격에서 몇 %)');
  }
  function imCalc(v) { const p = parseInt(v.p, 10), Ns = 7200 / p, s = 0.004 + 0.036 * v.load / 100; return { p: p, Ns: Ns, s: s, N: Ns * (1 - s) }; }
  def('im', { title: '유도전동기 — 회전자계와 슬립', states: [1, 2, 3, 4, 5], draw: im,
    cap: { 1: '유도전동기의 고정자에는 세 상의 권선이 감겨 있다. 회전자는 금속 막대를 양 끝 고리로 묶은 농형(쳇바퀴 모양)이다.',
      2: '세 상의 전류가 120°씩 어긋나 차례로 커지면, 고정자 안쪽에 빙글 도는 자기장(회전자계)이 생긴다.',
      3: '도는 자기장이 회전자 막대를 스치면 막대에 전류가 유도된다. 회전자는 전원과 전선으로 이어져 있지 않다.',
      4: '전류가 흐르는 막대가 자기장 속에서 힘을 받는다. 이것이 토크(돌리는 힘)다.',
      5: '회전자는 자기장(동기속도 Ns = 120f/p)을 끝내 따라잡지 못하고 조금 느리게 돈다. 그 차이의 비율이 슬립이다.' },
    sim: { controls: [{ key: 'p', type: 'select', label: '극수', options: ['2극', '4극', '6극', '8극'], value: '4극' }, { key: 'load', type: 'range', label: '부하(%)', min: 0, max: 100, step: 5, value: 60 }],
      draw: function (v) { const c = imCalc(v), fd = 1.2 * c.p / 2 + 0.6, rd = fd / (1 - Math.min(0.6, c.s * 6));
        return Hd('극수와 부하를 바꿔 보자') + imDraw({ stator: 1, field: fd, rotor: rd }) + T(IMX, 290, `자기장(동기속도) Ns = ${fmt(c.Ns)}rpm`, { size: 38, weight: 700, fill: C.flux }) + T(IMX, 390, `회전자 N = 약 ${fmt(c.N)}rpm`, { size: 44, weight: 700, fill: C.amber }) +
          T(IMX, 490, `슬립 약 ${(c.s * 100).toFixed(1)}%`, { size: 44, weight: 700 }) + T(IMX, 590, '짐이 무거울수록 더 뒤처지고', { size: 32, fill: C.sub }) + T(IMX, 634, '극수가 많을수록 천천히 돈다', { size: 32, fill: C.sub }) +
          Ft('Ns = 120 × 60 ÷ 극수 · 슬립 값은 예시(정격에서 4%로 둠, 전동기마다 다름) · 그림의 속도 차이는 과장'); },
      cap: function (v) { const c = imCalc(v); return `${v.p} · 60Hz: 동기속도 ${fmt(c.Ns)}rpm. 부하 ${v.load}%일 때 회전자는 약 ${fmt(c.N)}rpm, 슬립 약 ${(c.s * 100).toFixed(1)}%(슬립 값은 예시).`; } } });

  /* ═════════ bal · 수급 균형 ═════════ */
  def('bal', { title: '수급 균형 — 만드는 만큼 쓴다', states: [1],
    draw: function () { let o = Hd('전기는 대부분 쓰는 순간에 만든다');
      o += T(800, 200, '발전 = 소비 + 손실 ± 저장', { size: 60, weight: 700, anchor: 'middle', fill: C.amber });
      o += L(320, 320, 1280, 320, { stroke: C.text, w: 10 }) + Pg([[800, 320], [740, 620], [860, 620]], { fill: C.panel2, stroke: C.line, w: 4 }) + L(640, 620, 960, 620, { stroke: C.line, w: 6 });
      o += L(380, 320, 380, 360, { stroke: C.line, w: 4 }) + L(1220, 320, 1220, 360, { stroke: C.line, w: 4 }) + L(230, 500, 530, 500, { stroke: C.text, w: 8 }) + L(1040, 500, 1400, 500, { stroke: C.text, w: 8 });
      o += L(380, 360, 250, 500, { stroke: C.line, w: 3 }) + L(380, 360, 510, 500, { stroke: C.line, w: 3 }) + L(1220, 360, 1060, 500, { stroke: C.line, w: 3 }) + L(1220, 360, 1380, 500, { stroke: C.line, w: 3 });
      o += B(290, 392, 180, 104, '발전', { size: 46, weight: 700, stroke: C.green, color: C.green }) + B(1070, 392, 170, 104, '소비', { size: 46, weight: 700, stroke: C.flux, color: C.flux }) + B(1250, 420, 120, 76, '손실', { size: 32, stroke: C.red, color: C.red });
      o += B(610, 680, 380, 90, '저장(양수·배터리)', { size: 34, stroke: C.violet, color: C.violet }) + T(590, 736, '모자라면 방전 →', { size: 28, anchor: 'end', fill: C.violet }) + T(1010, 736, '← 남으면 충전', { size: 28, fill: C.violet });
      return o + Ft('저장할 수 있는 양은 전체에 비하면 적다 · 양수 = 남는 전기로 물을 높이 퍼 올려 두는 발전소'); },
    cap: { 1: '전기는 크게 쌓아 두기 어려워서 대부분 쓰는 순간에 만든다. 발전 = 소비 + 송배전 손실 ± 저장(양수발전·배터리)이 매 순간 맞아야 한다.' } });

  /* ═════════ freq · 수급과 주파수 ═════════ */
  function fgauge(cx, cy, rad, ang, wob) { let o = P(`M${cx - rad} ${cy}A${rad} ${rad} 0 0 1 ${cx + rad} ${cy}`, { stroke: C.panel2, w: 46 });
    const pt = (d, rr) => [cx + rr * Math.sin(d * Math.PI / 180), cy - rr * Math.cos(d * Math.PI / 180)]; const a = pt(-14, rad), b = pt(14, rad);
    o += P(`M${r(a[0])} ${r(a[1])}A${rad} ${rad} 0 0 1 ${r(b[0])} ${r(b[1])}`, { stroke: C.green, w: 46, op: 0.7 });
    [-60, -30, 0, 30, 60].forEach((d) => { const p = pt(d, rad - 30), q = pt(d, rad + 30); o += L(p[0], p[1], q[0], q[1], { stroke: C.text, w: d === 0 ? 6 : 3 }); });
    const n = pt(ang, rad - 44); o += G((wob && !RM ? '<animateTransform attributeName="transform" type="rotate" values="-4 ' + cx + ' ' + cy + ';4 ' + cx + ' ' + cy + ';-4 ' + cx + ' ' + cy + '" dur="4s" repeatCount="indefinite"/>' : '') + L(cx, cy, n[0], n[1], { stroke: C.amber, w: 12 })) + Ci(cx, cy, 22, { fill: C.amber });
    return o; }
  function freq1() { let o = Hd('모자라면 내려가고, 남으면 올라간다');
    const half = (x, gh, lh, up) => { const col = up ? C.green : C.red; let s = R(x, 130, 640, 590, { rx: 22, fill: C.panel, stroke: C.dim, w: 2.5 }) + T(x + 320, 206, up ? '발전 > 소비' : '발전 < 소비', { size: 48, weight: 700, anchor: 'middle' });
      s += R(x + 90, 540 - gh, 120, gh, { rx: 6, fill: C.green, op: 0.85 }) + T(x + 150, 588, '발전', { size: 34, anchor: 'middle' }) + R(x + 260, 540 - lh, 120, lh, { rx: 6, fill: C.flux, op: 0.85 }) + T(x + 320, 588, '소비', { size: 34, anchor: 'middle' });
      s += up ? A(x + 500, 520, x + 500, 290, { stroke: col, w: 18, head: 50 }) : A(x + 500, 290, x + 500, 520, { stroke: col, w: 18, head: 50 });
      return s + T(x + 320, 670, up ? '주파수가 올라가는 방향' : '주파수가 내려가는 방향', { size: 38, weight: 700, anchor: 'middle', fill: col }); };
    o += half(80, 170, 250, false) + half(880, 250, 170, true) + T(800, 790, '둘이 같으면 60Hz에 머문다', { size: 42, weight: 700, anchor: 'middle', fill: C.amber });
    return o + Ft('동기발전기가 이어진 교류 계통의 일반적인 성질 · 다른 조정이 없을 때의 방향'); }
  function freq2() { const cx = 400, cy = 480; let o = Hd('돌고 있는 회전체가 잠깐 버텨 준다'); let w = Ci(cx, cy, 230, { fill: C.panel2, stroke: C.steel, w: 16 });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; w += L(cx, cy, cx + 214 * Math.cos(a), cy + 214 * Math.sin(a), { stroke: C.steel, w: 14 }); }
    o += G(spin(cx, cy, 3) + w) + Ci(cx, cy, 34, { fill: C.amber }) + T(cx, 780, '발전기의 무거운 회전체', { size: 32, anchor: 'middle', fill: C.sub });
    o += T(740, 250, '회전체 = 운동에너지 저금통', { size: 44, weight: 700, fill: C.amber });
    o += T(740, 350, '① 쓰는 전력이 갑자기 늘면', { size: 36 }) + T(740, 420, '② 회전체가 운동에너지를 내어 준다', { size: 36 }) + T(740, 490, '③ 그만큼 조금 느려진다', { size: 36 }) + T(740, 560, '④ 도는 속도 = 주파수 → 주파수 ↓', { size: 36, weight: 700, fill: C.red });
    o += T(740, 680, '계통의 동기발전기들은 모두 같은 박자로 돈다', { size: 32, fill: C.sub }) + T(740, 726, '그 사이에 발전소가 출력을 올려 따라잡는다', { size: 32, fill: C.sub });
    return o + Ft('도는 속도와 주파수는 함께 간다(2극 발전기는 1분에 3,600바퀴 = 60Hz) · 이 버팀을 관성이라 부른다'); }
  function freq3() { let o = Hd('60Hz 근처에 붙잡아 둔다') + T(800, 170, '관제센터와 발전소가 발전을 늘리고 줄인다', { size: 36, anchor: 'middle' });
    o += fgauge(800, 620, 320, 0, true);
    o += T(430, 660, '낮음', { size: 34, anchor: 'middle', fill: C.red }) + T(1170, 660, '높음', { size: 34, anchor: 'middle', fill: C.red }) + T(800, 760, '60Hz', { size: 96, weight: 700, anchor: 'middle', fill: C.amber });
    return o + Ft('한국 표준 주파수 60Hz · 허용 범위 ±0.2Hz(전기사업법 시행규칙 별표 3 — 수치는 2차 자료로만 확인)'); }
  def('freq', { title: '주파수 — 수급의 저울 눈금', states: [1, 2, 3], draw: (s) => [freq1, freq2, freq3][s - 1](),
    cap: { 1: '쓰는 전력이 만드는 전력보다 많으면 주파수가 내려가는 쪽으로, 반대면 올라가는 쪽으로 움직인다.',
      2: '전력망의 동기발전기들은 같은 박자로 돈다. 쓰는 쪽이 늘면 회전체가 품은 운동에너지가 빠져나가며 회전이 느려지고, 그만큼 주파수가 내려간다.',
      3: '발전소와 전력 관제센터는 발전을 늘리고 줄여 주파수를 60Hz 근처에 붙잡아 둔다.' },
    sim: { controls: [{ key: 'gen', type: 'range', label: '발전(상대값)', min: 0, max: 100, step: 1, value: 60 }, { key: 'load', type: 'range', label: '소비(상대값)', min: 0, max: 100, step: 1, value: 66 }],
      draw: function (v) { const d = v.gen - v.load, ang = Math.max(-62, Math.min(62, d * 2.4)), f = 60 + Math.max(-1, Math.min(1, d * 0.02)), col = Math.abs(d) <= 2 ? C.green : Math.abs(d) <= 10 ? C.amber : C.red;
        let o = Hd('발전과 소비의 손잡이를 돌려 보자') + fgauge(1050, 560, 300, ang);
        o += R(120, 560 - v.gen * 3.6, 130, Math.max(4, v.gen * 3.6), { rx: 6, fill: C.green, op: 0.85 }) + T(185, 610, '발전', { size: 34, anchor: 'middle' }) + R(320, 560 - v.load * 3.6, 130, Math.max(4, v.load * 3.6), { rx: 6, fill: C.flux, op: 0.85 }) + T(385, 610, '소비', { size: 34, anchor: 'middle' });
        o += T(1050, 690, `약 ${f.toFixed(2)}Hz(예시)`, { size: 56, weight: 700, anchor: 'middle', fill: col });
        o += T(120, 730, d === 0 ? '딱 맞는다 — 60Hz에 머문다' : d < 0 ? '발전이 모자란다 → 주파수가 내려가는 방향' : '발전이 남는다 → 주파수가 올라가는 방향', { size: 38, weight: 700, fill: col });
        o += T(120, 790, Math.abs(d) > 20 ? '차이가 너무 크면 비상 조치(예비 발전 투입·일부 부하 끊기)가 먼저 움직인다' : '실제 관제는 이 차이를 아주 작게 유지한다', { size: 30, fill: C.sub });
        return o + Ft('정성 모델 · 주파수 숫자는 방향을 보이기 위한 예시(실제 계통의 값이 아님)'); },
      cap: function (v) { const d = v.gen - v.load; return d === 0 ? '발전과 소비가 같으면 주파수는 60Hz에 머문다.' : d < 0 ? '발전이 소비보다 적으면 주파수는 내려가는 방향으로 움직인다(숫자는 예시).' : '발전이 소비보다 많으면 주파수는 올라가는 방향으로 움직인다(숫자는 예시).'; } } });

  /* ═════════ gf · 지락 ═════════ */
  function gf1() { let o = Hd('단락과 지락은 다른 고장이다');
    o += R(70, 140, 700, 560, { rx: 22, fill: C.panel, stroke: C.dim, w: 2.5 }) + R(830, 140, 700, 560, { rx: 22, fill: C.panel, stroke: C.dim, w: 2.5 });
    [1, 2, 3].forEach((i) => { const y = 250 + i * 80; o += PH(i, `M130 ${y}H710`, 9) + PH(i, `M890 ${y}H1470`, 9); });
    o += T(420, 216, '단락', { size: 50, weight: 700, anchor: 'middle', fill: C.red }) + bolt(420, 370, 0.95) + T(420, 630, '상 ↔ 상', { size: 40, anchor: 'middle' });
    o += T(1180, 216, '지락', { size: 50, weight: 700, anchor: 'middle', fill: C.amber }) + L(890, 590, 1470, 590, { stroke: C.steel, w: 6 }); for (let x = 910; x < 1470; x += 40) o += L(x, 590, x - 16, 612, { stroke: C.dim, w: 3 });
    o += bolt(1180, 536, 0.95) + T(1180, 664, '상 ↔ 땅(접지된 부분)', { size: 40, anchor: 'middle' });
    o += T(800, 780, '전류가 도는 길도, 크기도, 찾아내는 방법도 다르다', { size: 38, weight: 700, anchor: 'middle' });
    return o + Ft('단락 = 상끼리 맞닿은 고장 · 지락 = 충전부가 대지나 접지된 부분과 이어진 고장'); }
  function gf2() { let o = Hd('새어 나간 전류도 변전소로 돌아간다');
    o += R(70, 200, 240, 380, { rx: 16, fill: C.panel, stroke: C.line, w: 3 }) + T(190, 250, '변전소', { size: 32, anchor: 'middle' }) + T(190, 290, '변압기', { size: 32, anchor: 'middle' });
    [1, 2, 3].forEach((i) => { const y = 280 + i * 60; o += P(`M240 ${y}a12 12 0 0 1 24 0a12 12 0 0 1 24 0a12 12 0 0 1 22 0`, { stroke: phCol(i), w: 6 }) + PH(i, `M310 ${y}H1460`, 8); });
    o += L(240, 340, 240, 660, { stroke: C.text, w: 6 }) + Ci(240, 540, 11, { fill: C.text }) + gnd(240, 660) + T(100, 550, '중성점', { size: 28, fill: C.sub });
    o += PH(4, 'M240 540H1460', 8) + T(520, 520, '중성선·케이블 차폐층', { size: 28, fill: C.N });
    [620, 940, 1300].forEach((x) => { o += L(x, 540, x, 660, { stroke: C.N, w: 4 }) + gnd(x, 660, C.N); });
    o += L(70, 706, 1530, 706, { stroke: C.steel, w: 5 }) + T(1520, 750, '대지', { size: 30, anchor: 'end', fill: C.sub });
    o += bolt(1160, 500, 0.8) + T(1215, 500, '고장점', { size: 30, fill: C.red, weight: 700 });
    o += P('M310 460H1160V540H240', { stroke: C.red, w: 18, op: 0.4, dash: '30 16' }, anim('stroke-dashoffset', '0;46;0', 0.5));
    o += P('M1300 690Q770 800 250 696', { stroke: C.red, w: 7, dash: '14 12', op: 0.8 }) + T(770, 800, '일부는 땅속으로도 돌아간다', { size: 30, anchor: 'middle', fill: C.red });
    o += T(430, 180, '고장점 → 차폐층·중성선·대지 → 변압기 중성점', { size: 34, weight: 700, fill: C.amber });
    return o + Ft('교육용 모델(22.9kV-Y 다중접지를 단순화) · 접지방식에 따라 지락전류의 크기와 길이 달라진다'); }
  function gfSum(extra, trip, lab) { // 세 상 CT의 합(잔류 회로) + 화살표 더하기
    let o = '';
    [1, 2, 3].forEach((i) => { const y = 170 + i * 90; o += PH(i, `M90 ${y}H760`, 8) + Ci(340, y, 26, { stroke: C.flux, w: 7 }) + L(340, y + 26, 340 + (3 - i) * 0, y + 44, { stroke: C.flux, w: 3 }) + P(`M${366} ${y + 14}Q520 ${y + 30} 560 ${600 - (3 - i) * 14}`, { stroke: C.flux, w: 3, dash: '8 6' }); });
    o += T(340, 200, 'CT 3개', { size: 32, anchor: 'middle', fill: C.flux }) + Ci(580, 600, 30, { fill: C.panel2, stroke: C.flux, w: 4 }) + T(580, 614, '합', { size: 34, anchor: 'middle', weight: 700 }) + A(612, 600, 690, 600, { stroke: trip ? C.red : C.flux, w: 5 });
    o += B(700, 540, 300, 120, trip ? ['지락 검출', '→ 트립'] : ['지락 요소', '조용함'], { size: 32, stroke: trip ? C.red : C.green, color: trip ? C.red : C.green, w: 4 });
    const S = [1340, 330], Lm = 190, e = extra; const p1 = [S[0] - Lm / 2, S[1] + Lm * 0.866], p2 = [S[0] - Lm, S[1]], p3 = [S[0] + e, S[1]];
    o += T(1280, 200, '화살표 셋을 이어 붙이면', { size: 30, anchor: 'middle', fill: C.sub });
    o += A(S[0], S[1], p1[0], p1[1], { stroke: phCol(2), w: 8 }) + A(p1[0], p1[1], p2[0], p2[1], { stroke: phCol(3), w: 8 }) + A(p2[0], p2[1], p3[0], p3[1], { stroke: phCol(1), w: 8 }) + Ci(S[0], S[1], 9, { fill: C.text });
    if (e > 4) o += A(S[0], S[1] - 34, p3[0], p3[1] - 34, { stroke: C.red, w: 10 }) + T(S[0] - 10, S[1] - 64, '남는 화살표 = 잔류전류(3I₀)', { size: 30, anchor: 'middle', weight: 700, fill: C.red });
    else o += T(S[0], S[1] - 40, '제자리로 돌아온다 = 합 거의 0', { size: 30, anchor: 'middle', fill: C.green, weight: 700 });
    return o + (lab || ''); }
  function gf3() { return Hd('세 상의 전류를 더해 본다') + gfSum(0, false) + T(90, 760, '멀쩡할 때: 나간 만큼 돌아오니, 셋을 더하면 거의 0', { size: 38, weight: 700 }) + Ft('교육용 모델 · 실제 계통은 부하가 고르지 않아 평소에도 조금은 남는다'); }
  function gf4() { return Hd('합이 크게 남는다 = 어딘가로 새고 있다') + gfSum(120, true) + T(90, 760, '새는 만큼 화살표가 남는다 → 지락 보호가 움직인다', { size: 38, weight: 700, fill: C.red }) + Ft('교육용 모델 · 평소 남는 양보다 큰 값에서 동작하도록 맞춘다 · 접지방식에 따라 검출 방법이 다르다'); }
  def('gf', { title: '지락 — 새는 전류를 찾는 법', states: [1, 2, 3, 4], draw: (s) => [gf1, gf2, gf3, gf4][s - 1](),
    cap: { 1: '단락은 상과 상이 맞닿은 고장, 지락은 한 상이 땅(또는 접지된 부분)으로 이어진 고장이다.',
      2: '새어 나간 전류는 사라지지 않는다. 케이블 차폐층·중성선·대지를 거쳐 변전소 변압기의 중성점으로 되돌아간다.',
      3: '변전소에서는 세 상의 CT가 잰 전류를 더해 본다. 멀쩡하면 나간 만큼 돌아오므로 합이 거의 0이다.',
      4: '합이 평소보다 크게 남으면 그만큼이 다른 길(땅 쪽)로 새고 있다는 뜻이다. 이 남는 전류를 잔류전류(3I₀, 영상전류의 3배)라 하고, 지락 보호가 이것을 보고 움직인다.' },
    sim: { controls: [{ key: 'leak', type: 'range', label: '땅으로 새는 전류(예시 눈금)', min: 0, max: 100, step: 5, value: 40 }],
      draw: function (v) { const res = v.leak + 5, trip = res >= 30; return Hd('새는 전류를 키워 보자') + gfSum(4 + v.leak * 1.3, trip) + T(90, 740, `세 상의 합(잔류전류) = ${res} · 설정값 30(예시)`, { size: 40, weight: 700, fill: trip ? C.red : C.green }) +
        T(90, 794, trip ? '설정값을 넘었다 → 지락으로 판단하고 끊는다' : '평소에도 조금(예시 5)은 남는다 → 아직 움직이지 않는다', { size: 32 }) + Ft('예시 눈금 · 실제 설정값은 계통과 설비마다 다르며 전문가가 정한다'); },
      cap: function (v) { const res = v.leak + 5; return `새는 전류 ${v.leak}, 세 상의 합 ${res}(예시 눈금). ${res >= 30 ? '설정값(예시 30)을 넘어 지락 보호가 움직인다.' : '설정값(예시 30) 아래라 움직이지 않는다. 부하가 고르지 않아 평소에도 조금은 남는다.'}`; } } });

  /* ═════════ ups · 온라인(이중변환) UPS ═════════ */
  function upsDraw(q) { // q = {mains, general, head, line}
    const m = q.mains, on = C.amber, off = C.off; let o = Hd(q.head) + T(60, 148, q.line, { size: 32, fill: C.sub });
    o += P('M310 330V200H1110V330', { stroke: C.dim, w: 4, dash: '12 10' }) + T(710, 240, '바이패스(고장·점검 때 쓰는 옆길, 평소 대기)', { size: 26, anchor: 'middle', fill: C.dim });
    o += L(260, 330, 360, 330, { stroke: m ? on : off, w: 8 }) + L(600, 330, 800, 330, { stroke: on, w: 8 }) + L(1040, 330, 1180, 330, { stroke: on, w: 8 }) + L(700, 330, 700, 520, { stroke: on, w: 8 });
    o += B(60, 270, 200, 120, ['상용전원', m ? '(정상)' : '(정전)'], { size: 32, stroke: m ? C.green : C.red, color: m ? C.text : C.red, op: m ? 1 : 0.8 });
    o += B(360, 270, 240, 120, ['정류기', '교류 → 직류'], { size: 32, op: m ? 1 : 0.4 }) + B(800, 270, 240, 120, ['인버터', '직류 → 교류'], { size: 32, stroke: C.green, w: 5 }) + B(1180, 270, 360, 120, ['중요 부하', '(의료장비)'], { size: 34, stroke: C.green, color: C.green, w: 5 });
    o += Ci(700, 330, 12, { fill: C.text }) + T(684, 452, '직류 링크', { size: 28, anchor: 'end', fill: C.sub });
    o += B(580, 520, 240, 110, ['배터리', m ? '충전(대기)' : '방전 중'], { size: 32, stroke: m ? C.line : C.amber, color: m ? C.text : C.amber, w: m ? 3 : 5 });
    if (m) o += chev(306, 330, 0, on) + chev(650, 330, 0, on) + chev(700, 480, 90, C.sub, 12); else o += chev(700, 420, -90, on) + L(286, 304, 334, 356, { stroke: C.red, w: 8 }) + L(334, 304, 286, 356, { stroke: C.red, w: 8 });
    o += chev(756, 330, 0, on) + chev(1106, 330, 0, on);
    o += T(920, 440, m ? '평소에도 계속 운전' : '멈춘 적 없음', { size: 28, anchor: 'middle', fill: C.green });
    if (q.general) { o += P('M160 390V730H360', { stroke: m ? on : off, w: 8 }) + B(360, 676, 420, 110, ['일반 부하', '(복도 조명·일반 콘센트)'], { size: 30, stroke: m ? C.line : C.dim, color: m ? C.text : C.dim });
      o += T(810, 742, m ? '켜짐' : '꺼짐 — UPS에 물려 있지 않다', { size: 32, weight: 700, fill: m ? C.green : C.red }); }
    return o + Ft('교육용 모델 · 온라인 이중변환 UPS · ▶ = 에너지가 가는 방향');
  }
  def('ups', { title: 'UPS — 멈추지 않는 인버터', states: [1, 2, 3],
    draw: (s) => upsDraw(s === 1 ? { mains: 1, head: '평소: 전기는 늘 인버터를 거쳐 나간다', line: '상용전원 → 정류기 → 직류 링크 → 인버터 → 중요 부하' } : s === 2 ? { mains: 0, head: '정전: 배터리가 직류 쪽을 받친다', line: '배터리 → 직류 링크 → 인버터 → 중요 부하 · 인버터는 하던 일을 계속한다' } : { mains: 0, general: 1, head: 'UPS에 물린 부하만 살아 있다', line: '병원 전체가 아니라, 멈춰서는 안 되는 것들만 지킨다' }),
    cap: { 1: '온라인(이중변환) UPS는 평소에도 교류를 직류로 바꿨다가(정류기) 다시 교류로 만들어(인버터) 내보낸다. 배터리는 가운데 직류 링크에 매달려 있다.',
      2: '정전이 되면 배터리가 직류 링크를 받친다. 인버터는 새로 켜지는 것이 아니라 하던 일을 그대로 계속한다. 그래서 끊김이 없다.',
      3: '유지되는 것은 UPS에 연결된 중요 부하뿐이다. 복도 조명이나 일반 콘센트는 꺼진다.' },
    sim: { controls: [{ key: 'mains', type: 'toggle', label: '상용전원', value: true }],
      draw: (v) => upsDraw(v.mains ? { mains: 1, general: 1, head: '상용전원 켜짐', line: '인버터는 지금도 돌고 있다 · 배터리는 채워 둔다' } : { mains: 0, general: 1, head: '상용전원 꺼짐(정전)', line: '인버터는 그대로 · 전기를 대는 쪽만 배터리로 바뀌었다' }),
      cap: (v) => (v.mains ? '상용전원이 있을 때: 정류기 → 직류 링크 → 인버터 → 중요 부하. 일반 부하는 상용전원에서 바로 받는다.' : '정전: 배터리 → 직류 링크 → 인버터 → 중요 부하. 인버터 출력은 끊기지 않는다. 일반 부하는 꺼진다. 배터리는 영원하지 않다 — 시간을 버는 장치다.') } });

  /* ═════════ ats · 자동절체개폐기(개방형 절체) ═════════ */
  function atsDraw(st) {
    const heads = ['비상발전기 기동 — 안정될 때까지 기다린다', '전압·주파수 확인 — ATS가 움직일 차례', '먼저 끊는다 — 두 전원 모두 떨어진 순간', '그다음 잇는다 — 비상전원으로 공급'];
    const lines = ['ATS는 아직 상용 쪽에 붙어 있다(상용전원은 죽어 있다)', '비상전원이 쓸 만해진 것을 확인한 뒤에만 넘긴다', '두 전원이 동시에 이어지는 순간은 없다 · 이 틈은 UPS가 메운다', '필수 부하에 전력 공급 · UPS 부하는 한 번도 끊기지 않았다'];
    const ready = st >= 2, live = st === 4, on = C.amber; let o = Hd(heads[st - 1]) + T(60, 148, lines[st - 1], { size: 32, fill: C.sub });
    o += B(60, 210, 250, 110, ['상용전원', '(정전)'], { size: 32, stroke: C.red, color: C.red, op: 0.8 }) + L(310, 265, 690, 265, { stroke: C.off, w: 8 });
    o += B(1290, 210, 250, 110, ['비상발전기', ready ? '전압·주파수 정상' : '기동 중'], { size: 30, stroke: ready ? C.green : C.amber, color: ready ? C.green : C.amber, w: 5 }, '') + L(910, 265, 1290, 265, { stroke: ready ? on : C.off, w: 8 });
    if (!ready) o += G(spin(1250, 180, 1.5) + L(1232, 180, 1268, 180, { stroke: C.amber, w: 7 }) + L(1250, 162, 1250, 198, { stroke: C.amber, w: 7 }));
    o += R(620, 190, 360, 230, { rx: 18, fill: C.panel, stroke: st === 2 || st === 3 ? C.amber : C.line, w: 4 }) + T(800, 232, 'ATS', { size: 34, weight: 700, anchor: 'middle' });
    o += Ci(690, 265, 12, { fill: C.text }) + Ci(910, 265, 12, { fill: C.text }) + Ci(800, 380, 12, { fill: C.text });
    const tip = st <= 2 ? [696, 273] : st === 3 ? [800, 290] : [904, 273]; o += L(800, 380, tip[0], tip[1], { stroke: st === 3 ? C.red : C.amber, w: 10 });
    o += T(690, 318, '상용', { size: 26, anchor: 'middle', fill: C.sub }) + T(910, 318, '비상', { size: 26, anchor: 'middle', fill: C.sub });
    o += L(800, 380, 800, 480, { stroke: live ? on : C.off, w: 8 }) + L(300, 480, 1300, 480, { stroke: live ? on : C.off, w: 12, cap: 'butt' }) + T(1320, 490, '필수 부하 모선', { size: 28, fill: C.sub });
    if (live) o += chev(1100, 265, 180, on) + chev(800, 440, 90, on, 14);
    o += L(480, 480, 480, 560, { stroke: live ? on : C.off, w: 8 }) + B(360, 560, 240, 90, 'UPS', { size: 36, weight: 700, stroke: C.green, w: 5 }) + L(480, 650, 480, 700, { stroke: on, w: 8 }) + B(330, 700, 300, 90, '중요 부하', { size: 34, stroke: C.green, color: C.green, w: 5 });
    o += T(650, 600, live ? '배터리 다시 충전' : '배터리로 버티는 중', { size: 28, fill: live ? C.sub : C.amber }) + T(650, 756, '끊김 없음', { size: 30, weight: 700, fill: C.green });
    o += L(1100, 480, 1100, 560, { stroke: live ? on : C.off, w: 8 }) + B(960, 560, 280, 110, ['필수 부하', '(비상 조명 등)'], { size: 30, stroke: live ? C.green : C.dim, color: live ? C.green : C.dim, w: live ? 5 : 3 }) + T(1100, 720, live ? '다시 켜짐' : '잠시 꺼져 있다', { size: 30, weight: 700, anchor: 'middle', fill: live ? C.green : C.sub });
    return o + Ft('교육용 모델 · 개방형 절체(먼저 끊고 나중에 잇기) 기준 · 모든 ATS가 같은 방식은 아니다');
  }
  def('ats', { title: 'ATS — 먼저 끊고, 그다음 잇는다', states: [1, 2, 3, 4], draw: atsDraw,
    cap: { 1: '정전이 되면 비상발전기가 기동한다. 전압과 주파수가 안정될 때까지 ATS는 기다린다. 그동안 중요 부하는 UPS가 지킨다.',
      2: '비상발전기의 전압·주파수가 정해진 범위에 든 것이 확인되면 ATS가 움직일 차례다.',
      3: 'ATS는 먼저 상용전원 쪽을 끊는다. 한순간 두 전원 모두에서 떨어진다. 두 전원이 서로 이어지는 일은 없다.',
      4: '그다음 비상발전기 쪽에 잇는다. 필수 부하에 전력이 들어가고, UPS가 지키던 부하는 한 번도 끊기지 않았다.' },
    sim: { controls: [{ key: 'step', type: 'step', label: '단계', min: 1, max: 4, step: 1, value: 1 }], draw: (v) => atsDraw(Math.round(v.step)),
      cap: (v) => ['① 비상발전기 기동, 전압·주파수가 안정되기를 기다린다.', '② 비상전원 정상 확인. ATS는 아직 상용 쪽.', '③ 상용 쪽을 먼저 끊는다. 두 전원 모두 떨어진 짧은 틈 — UPS가 메운다.', '④ 비상 쪽에 잇는다. 필수 부하 공급 시작, UPS 부하는 끊김 없음.'][Math.round(v.step) - 1] } });

  /* ═════════ rest · 고장 구간 격리와 복구 ═════════ */
  function swq(x, y, closed, name, hot) { const col = closed ? C.green : C.red; return R(x - 24, y - 24, 48, 48, { rx: 4, fill: closed ? col : C.bg, stroke: col, w: 6 }, hot ? pulse(0.4, 1, 0.7) : '') + T(x, y - 46, name, { size: 28, anchor: 'middle' }) + T(x, y + 62, closed ? '닫힘' : '열림', { size: 26, anchor: 'middle', fill: col }); }
  function rest(s) {
    const y = 360, tie = s === 4, sw1 = s < 2, live = C.amber, dead = C.off;
    let o = Hd(['고장 구간을 찾는다', '고장 구간의 양 끝을 연다(격리)', '잇기 전에 확인한다', '연계 투입 — 건전 구간에 다시 전기를'][s - 1]);
    o += B(60, 300, 160, 120, ['변전소', 'A'], { size: 32 }) + B(1390, 300, 150, 120, ['변전소', 'B'], { size: 32 });
    o += L(220, y, 276, y, { stroke: live, w: 9 }) + L(324, y, 736, y, { stroke: dead, w: 9 }) + L(340, y, 700, y, { stroke: C.red, w: 9, dash: '18 14', op: 0.8 });
    o += L(784, y, 1126, y, { stroke: tie ? live : dead, w: 9 }) + L(1174, y, 1306, y, { stroke: live, w: 9 }) + L(1354, y, 1390, y, { stroke: live, w: 9 });
    o += swq(300, y, false, '차단기 A') + swq(760, y, sw1, '개폐기', s === 2) + swq(1150, y, tie, '연계 차단기', s === 4) + swq(1330, y, true, '차단기 B');
    o += bolt(520, y, 0.8) + T(520, 470, '구간 1 · 고장', { size: 32, anchor: 'middle', weight: 700, fill: C.red }) + T(832, 470, tie ? '구간 2 · 다시 살아남' : '구간 2 · 건전(정전 중)', { size: 32, weight: 700, fill: tie ? C.green : C.sub });
    if (tie) o += chev(1240, y - 60, 180, live, 14) + chev(960, y - 60, 180, live, 14) + T(1100, y - 86, '이웃 선로에서 받는다', { size: 28, anchor: 'middle', fill: live });
    if (s >= 2) o += R(250, 250, 560, 250, { rx: 20, stroke: C.red, w: 3, dash: '14 10' }) + T(530, 240, '격리된 고장 구간', { size: 28, anchor: 'middle', fill: C.red });
    if (s >= 3) { o += T(60, 590, s === 3 ? '연계 차단기를 넣기 전에:' : '확인을 모두 마쳤다:', { size: 34, weight: 700 });
      ['선로 허용전류', '전압', '보호 협조', '인터록'].forEach((t, i) => { const x = [60, 440, 700, 1040][i]; o += pill(x, 670, '✓ ' + t, { size: 34, stroke: s === 4 ? C.green : C.amber, color: s === 4 ? C.green : C.amber }); }); }
    const say = [['차단기 A가 열려 선로 전체가 꺼졌다', '고장이 난 곳은 구간 1'], ['고장 구간을 전력망에서 떼어 낸다', '멀쩡한 구간 2는 다른 길로 살릴 수 있을까?'], ['이웃 선로가 구간 2까지 감당할 수 있는가', '서두르지 않는다 — 잘못 이으면 정전이 더 커진다'], ['건전 구간 재송전 · 고장 구간은 계속 격리', '고장 구간은 원인을 고친 뒤에 따로 살린다']][s - 1];
    o += T(60, 760, say[0], { size: 36, weight: 700 }) + T(60, 810, say[1], { size: 32, fill: C.sub });
    return o + Ft('교육용 모델 · 실제 복구는 관제·현장 승인과 정해진 절차에 따라 자격을 갖춘 사람이 한다');
  }
  def('rest', { title: '복구 — 격리하고, 확인하고, 잇는다', states: [1, 2, 3, 4], draw: rest,
    cap: { 1: '변전소 차단기가 열려 선로 전체가 정전됐다. 먼저 어느 구간에서 고장이 났는지 찾는다.',
      2: '고장 구간의 양 끝을 열어 전력망에서 떼어 낸다(격리). 그래야 멀쩡한 구간을 따로 살릴 수 있다.',
      3: '이웃 선로에서 건전 구간으로 전기를 돌리기 전에 확인한다: 선로 허용전류, 전압, 보호 협조, 인터록.',
      4: '확인이 끝나면 연계 차단기를 넣어 건전 구간에 다시 전기를 보낸다. 고장 구간은 고칠 때까지 계속 격리해 둔다.' } });

  /* ═════════ restart · 차례로 재기동 ═════════ */
  def('restart', { title: '재기동 — 한꺼번에가 아니라 차례로', states: [1],
    draw: function () { let o = Hd('복구 뒤: 한꺼번에가 아니라 차례로');
      o += L(340, 160, 340, 700, { stroke: C.green, w: 4, dash: '10 8' }) + T(356, 152, '전력 복구', { size: 28, fill: C.green }) + L(340, 700, 1500, 700, { stroke: C.dim, w: 3 }) + T(1500, 740, '시간 →', { size: 28, anchor: 'end', fill: C.sub });
      o += T(60, 206, '스스로 돌아오는 것', { size: 32, weight: 700, fill: C.green });
      [['가로등·신호등', 262], ['집 냉장고', 336]].forEach((q) => { o += T(60, q[1] + 10, q[0], { size: 30 }) + R(340, q[1] - 22, 1160, 36, { rx: 6, fill: C.green, op: 0.7 }); });
      o += T(60, 432, '사람이 확인하고 차례로', { size: 32, weight: 700, fill: C.amber });
      [['공장 전동기 1', 520, 560], ['공장 전동기 2', 600, 860], ['공장 전동기 3', 680, 1160]].forEach((q, i) => { const yb = q[1], xs = q[2]; o += T(60, yb - 6, q[0], { size: 30 });
        o += P(`M${xs} ${yb}V${yb - 64}L${xs + 70} ${yb - 58}Q${xs + 112} ${yb - 52} ${xs + 132} ${yb - 18}H1500V${yb}Z`, { fill: C.amber, op: 0.8 }) + (i === 0 ? T(xs + 150, yb - 34, '기동전류(잠깐 크게)', { size: 28, fill: C.red }) : ''); });
      o += T(60, 790, '한꺼번에 켜면 기동전류가 겹쳐 차단기가 다시 떨어질 수 있다', { size: 36, weight: 700 });
      return o + Ft('교육용 그림 · 시간 간격과 전류 크기는 예시(설비마다 다름) · 기동전류 = 전동기가 돌기 시작할 때 잠깐 흐르는 큰 전류'); },
    cap: { 1: '전기가 돌아와도 모든 것이 한꺼번에 켜지지는 않는다. 스스로 켜져도 되는 것은 스스로, 공장 전동기처럼 사람이 확인해야 하는 것은 순서대로 켠다.' } });

  /* ═════════ home · 가정까지 오는 길 ═════════ */
  def('home', { title: '가정 — 스탠드까지 오는 길', states: [1],
    draw: function () { let o = Hd('이 방의 전기는 공장과 다른 길로 왔다'); const y = 300, nd = (c, lines, tr) => B(GX[c], y, GW, GH, lines, { size: 30, stroke: tr ? C.flux : C.line, dash: tr ? '12 8' : null });
      o += R(690, 240, 870, 290, { rx: 24, stroke: C.dim, w: 3, dash: '14 10' }) + T(710, 226, '집 안', { size: 30, fill: C.sub });
      o += nd(0, ['22.9kV', '배전선로']) + nd(1, ['배전', '변압기'], 1) + nd(2, ['저압배전선', '220V']) + nd(3, '계량기') + nd(4, '분전반') + nd(5, '콘센트') + nd(6, ['LED', '스탠드']);
      for (let c = 0; c < 6; c++) o += A(GX[c] + GW + 4, y + GH / 2, GX[c + 1] - 4, y + GH / 2, { stroke: C.amber, w: 5, head: 16 });
      o += T(GX[1] + GW / 2, 462, '전봇대 위나 길가의 변압기', { size: 28, anchor: 'middle', fill: C.sub }) + T(GX[4] + GW / 2, 462, '누전차단기 + 배선용차단기', { size: 28, anchor: 'middle', fill: C.sub });
      o += T(60, 620, '공장: 22.9kV를 직접 받아 자기 변압기로 낮춘다', { size: 36 }) + T(60, 680, '가정: 전력회사의 배전변압기가 220V로 낮춰서 보내 준다', { size: 36, weight: 700, fill: C.amber });
      o += T(60, 770, '계량기 = 쓴 전기를 재는 곳 · 분전반 = 집 안 회로를 나누고 지키는 곳', { size: 30, fill: C.sub });
      return o + Ft('대표적인 교육용 예시 · 점선 상자 = 변압기(전자는 못 건너는 곳) · 화살표 = 에너지가 가는 방향'); },
    cap: { 1: '가정은 공장과 다른 길로 전기를 받는다. 22.9kV 배전선로 → 배전변압기 → 저압 220V → 계량기 → 분전반(누전차단기·배선용차단기) → 콘센트 → 스탠드.' } });

  /* ═════════ led · LED가 빛나는 원리 ═════════ */
  function ledSym(x, y, lit) { let s = (lit > 0 ? Ci(x, y, 70 + lit * 60, { fill: '#fff7c2', op: 0.1 + lit * 0.3 }, pulse(0.08 + lit * 0.2, 0.14 + lit * 0.4, 1.6)) : '') + L(x - 80, y, x - 34, y, { stroke: C.text, w: 6 }) + L(x + 34, y, x + 80, y, { stroke: C.text, w: 6 });
    s += Pg([[x - 34, y - 40], [x - 34, y + 40], [x + 30, y]], { fill: lit > 0 ? '#fff7c2' : C.panel2, stroke: C.text, w: 5 }) + L(x + 32, y - 42, x + 32, y + 42, { stroke: C.text, w: 7 });
    if (lit > 0) s += A(x + 6, y - 60, x + 40, y - 104, { stroke: C.yellow, w: 5, head: 16 }) + A(x + 40, y - 52, x + 78, y - 92, { stroke: C.yellow, w: 5, head: 16 });
    return s; }
  function led1() { let o = Hd('220V 교류 → 구동회로 → LED');
    o += T(170, 300, '220V 교류', { size: 34, weight: 700, anchor: 'middle' }) + P(sine(70, 400, 200, 56, 2, 0), { stroke: C.flux, w: 6 }) + A(290, 400, 372, 400, { stroke: C.amber, w: 6 });
    o += R(390, 220, 730, 340, { rx: 22, fill: C.panel, stroke: C.line, w: 4 }) + T(755, 274, '구동회로(드라이버)', { size: 36, weight: 700, anchor: 'middle' });
    [['정류', '한 방향으로'], ['평활', '고르게 펴서'], ['전류 제어', '알맞은 전류로']].forEach((q, i) => { const x = 420 + i * 230; o += B(x, 300, 210, 80, q[0], { size: 34, fill: C.panel2 }) + T(x + 105, 526, q[1], { size: 28, anchor: 'middle', fill: C.sub });
      const wx = x + 15, wy = 456; if (i === 0) { let d = ''; for (let k = 0; k <= 60; k++) { const t = k / 60; d += (k ? 'L' : 'M') + r(wx + 180 * t) + ' ' + r(wy + 16 - 40 * Math.abs(Math.sin(2 * Math.PI * 2 * t))); } o += P(d, { stroke: C.amber, w: 5 }); }
      else if (i === 1) o += P(sine(wx, wy - 14, 180, 5, 4, 0), { stroke: C.amber, w: 5 }); else o += L(wx, wy - 14, wx + 180, wy - 14, { stroke: C.green, w: 6 }); });
    o += A(1130, 400, 1230, 400, { stroke: C.amber, w: 6 }) + ledSym(1380, 400, 0.6) + T(1380, 520, 'LED', { size: 40, weight: 700, anchor: 'middle' }) + T(1380, 564, '직류 · 일정한 전류', { size: 28, anchor: 'middle', fill: C.sub });
    o += T(60, 700, '220V 교류가 그대로 LED에 걸리는 것이 아니다', { size: 40, weight: 700 }) + T(60, 760, '구동회로가 LED가 받을 수 있는 직류로 바꾸고 전류를 다스린다', { size: 34 });
    return o + Ft('교육용 모델 · 구동회로의 구성은 제품마다 다르다 · 화살표 = 에너지가 가는 방향'); }
  function led2() { let o = Hd('반도체 속: 전자와 정공이 만난다');
    o += R(160, 260, 560, 280, { rx: 0, fill: '#12305a', stroke: C.line, w: 3 }) + R(720, 260, 160, 280, { rx: 0, fill: '#3a3a6a', stroke: C.line, w: 3 }, pulse(0.7, 1, 1.2)) + R(880, 260, 560, 280, { rx: 0, fill: '#5a1f2c', stroke: C.line, w: 3 });
    o += T(440, 226, 'n형 — 전자가 많다', { size: 34, anchor: 'middle', fill: C.el }) + T(800, 226, '활성층', { size: 34, anchor: 'middle', weight: 700, fill: C.yellow }) + T(1160, 226, 'p형 — 정공이 많다', { size: 34, anchor: 'middle', fill: '#ff9db0' });
    o += edots(190, 290, 500, 220, 18, 51, { r: 9 }); const q = rng(52); for (let i = 0; i < 18; i++) o += Ci(910 + q() * 500, 290 + q() * 220, 10, { stroke: '#ff9db0', w: 4 });
    o += A(500, 600, 700, 600, { stroke: C.el, w: 8 }) + T(480, 612, '전자', { size: 32, anchor: 'end', fill: C.el }) + A(1100, 600, 900, 600, { stroke: '#ff9db0', w: 8 }) + T(1120, 612, '정공', { size: 32, fill: '#ff9db0' });
    [[760, 330], [830, 420], [770, 490]].forEach((p, i) => { o += Ci(p[0], p[1], 16, { fill: C.yellow }, anim('r', '4;22;4', 1 + i * 0.3) + pulse(0.2, 1, 1 + i * 0.3)); });
    o += T(160, 720, '활성층에서 전자와 정공이 만나 재결합한다', { size: 40, weight: 700 }) + T(160, 778, '정공 = 전자가 빠져 있는 빈자리(＋처럼 움직인다)', { size: 32, fill: C.sub });
    return o + Ft('교육용 모델 · pn 접합에 알맞은 방향(순방향)으로 전압을 걸었을 때'); }
  function led3() { let o = Hd('에너지 차이만큼 빛이 나온다');
    o += L(140, 290, 640, 290, { stroke: C.el, w: 8 }) + T(140, 262, '높은 에너지 자리', { size: 30, fill: C.el }) + L(140, 580, 640, 580, { stroke: '#ff9db0', w: 8 }) + T(140, 628, '낮은 에너지 자리(빈자리)', { size: 30, fill: '#ff9db0' });
    o += Ci(390, RM ? 430 : 290, 18, { fill: C.el }, anim('cy', '290;290;580;580', 2.4)) + A(390, 320, 390, 548, { stroke: C.dim, w: 4, dash: '10 10' }) + T(366, 446, '내려앉는다', { size: 28, anchor: 'end', fill: C.sub });
    o += P('M470 436q22 -36 44 0t44 0t44 0t44 0t44 0t44 0', { stroke: '#5b9bff', w: 7 }) + Pg([[760, 436], [730, 420], [730, 452]], { fill: '#5b9bff' }) + T(600, 388, '청색 빛', { size: 32, anchor: 'middle', weight: 700, fill: '#5b9bff' });
    o += R(800, 300, 90, 270, { rx: 10, fill: '#b99a1c', stroke: C.yellow, w: 3 }) + T(845, 276, '형광체', { size: 30, anchor: 'middle', fill: C.yellow });
    [-70, 0, 70].forEach((d) => { o += A(910, 436 + d * 0.6, 1060, 436 + d * 1.5, { stroke: '#ffffff', w: 7 }); }); o += T(1090, 420, '흰빛', { size: 60, weight: 700, fill: '#ffffff' }) + T(1090, 474, '청색 + 노란빛이 섞여서', { size: 28, fill: C.sub });
    o += T(140, 720, '전자는 사라지지 않는다', { size: 42, weight: 700, fill: C.amber }) + T(140, 778, '낮은 자리로 내려앉으며 그 차이만큼을 빛으로 내놓을 뿐 — 회로를 따라 계속 돈다', { size: 32 });
    return o + Ft('빛 한 알의 에너지 = 두 자리의 에너지 차이 · 예시 계산: 청색 약 450nm ≈ 2.8eV(1240 ÷ 파장nm)'); }
  def('led', { title: 'LED — 전자가 빛을 내놓는 순간', states: [1, 2, 3], draw: (s) => [led1, led2, led3][s - 1](),
    cap: { 1: '가정의 220V 교류는 구동회로(드라이버)에서 정류·평활·전류 제어를 거쳐, LED가 받을 수 있는 직류가 된다.',
      2: 'LED 칩 속에는 전자가 많은 n형과 정공(빈자리)이 많은 p형이 맞닿아 있다. 둘은 가운데 활성층에서 만나 재결합한다.',
      3: '전자가 높은 에너지 자리에서 낮은 자리로 내려앉으며 그 차이만큼을 빛으로 내놓는다. 청색 빛의 일부를 형광체가 노란빛으로 바꿔 흰빛이 된다. 전자는 사라지지 않는다.' },
    sim: { controls: [{ key: 'I', type: 'range', label: 'LED 전류(정격의 %)', min: 0, max: 100, step: 5, value: 60 }],
      draw: function (v) { const k = v.I / 100, br = k * (1 - 0.12 * k) / 0.88; let o = Hd('전류를 바꾸면 밝기가 바뀐다') + ledSym(420, 420, br);
        o += T(820, 330, `전류 ${v.I}%`, { size: 50, weight: 700, fill: C.flux }) + T(820, 420, `밝기 약 ${Math.round(br * 100)}%(예시)`, { size: 50, weight: 700, fill: C.yellow });
        o += R(820, 470, 620, 44, { rx: 22, fill: C.panel2, stroke: C.line, w: 2.5 }) + R(824, 474, Math.max(4, 612 * br), 36, { rx: 18, fill: C.yellow });
        o += T(120, 700, v.I === 0 ? '전류 0 → 만나는 전자·정공이 없다 → 빛도 없다' : '1초에 재결합하는 전자·정공이 많을수록 밝다', { size: 38, weight: 700 }) + T(120, 760, 'LED는 전압이 아니라 전류로 밝기를 다스린다(구동회로의 일)', { size: 32, fill: C.sub });
        return o + Ft('예시 모델 · 밝기는 전류에 거의 비례하고, 전류가 클수록 효율이 조금 떨어지는 것으로 둠'); },
      cap: (v) => (v.I === 0 ? '전류가 0이면 재결합이 없어 빛도 없다.' : `전류 ${v.I}%: 밝기는 전류에 거의 비례한다(예시 모델). 그래서 구동회로가 전류를 일정하게 붙잡는다.`) } });

  /* ═════════ relay · 에너지 이어달리기 ═════════ */
  def('relay', { title: '에너지 이어달리기', states: [1],
    draw: function () { let o = Hd('건너가는 것은 바통(에너지)뿐'); const xs = [35, 360, 685, 1010, 1335], names = ['발전기 회로', '345kV', '154kV', '22.9kV', '저압 회로'], pins = [['E1'], ['E2'], [], ['E3', 'E5'], ['E4', 'E7']];
      xs.forEach((x, i) => { o += R(x, 300, 230, 220, { rx: 40, stroke: C.cu, w: 9 }) + T(x + 115, 262, names[i], { size: 30, anchor: 'middle' });
        o += G(sway(12, 0, 1.3) + edots(x + 40, 294, 150, 12, 5, 70 + i, { jit: 3, r: 6 }) + edots(x + 40, 514, 150, 12, 5, 80 + i, { jit: 3, r: 6 }));
        pins[i].forEach((p, k) => { o += pin(p, x + 90 + k * 56, 410); });
        if (i < 4) { const gx = x + 230 + 47; o += L(gx - 10, 330, gx - 10, 490, { stroke: C.flux, w: 8, cap: 'butt' }) + L(gx + 10, 330, gx + 10, 490, { stroke: C.flux, w: 8, cap: 'butt' }) + chev(gx - 4, 570, 0, C.amber, 14); } });
      o += T(800, 664, '회로마다 그곳에 사는 전자가 제자리에서 흔들린다', { size: 38, weight: 700, anchor: 'middle' }) + T(800, 722, '회로와 회로 사이는 변압기의 자속이 에너지를 건넨다', { size: 34, anchor: 'middle', fill: C.flux });
      o += T(800, 790, '같은 전자가 발전소에서 집까지 달려간 것이 아니다', { size: 38, weight: 700, anchor: 'middle', fill: C.amber });
      return o + Ft('교육용 모델 · 파란 두 줄 = 변압기 · ▶ = 에너지가 가는 방향 · 모양 표시 = 이야기 속 전자들'); },
    cap: { 1: '발전소에서 집까지 간 것은 전자가 아니라 에너지다. 회로마다 그곳의 전자가 제자리에서 흔들리고, 변압기에서는 자속이 에너지를 다음 회로로 건넨다.' } });

  /* ═════════ dc · 직류 ═════════ */
  const DCP = [[260, 470], [260, 650], [1240, 650], [1240, 250], [260, 250], [260, 420]];
  function dcPt(u) { let len = 0; const seg = []; for (let i = 0; i < DCP.length - 1; i++) { const d = Math.abs(DCP[i + 1][0] - DCP[i][0]) + Math.abs(DCP[i + 1][1] - DCP[i][1]); seg.push(d); len += d; }
    let t = u * len; for (let i = 0; i < seg.length; i++) { if (t <= seg[i]) { const k = t / seg[i]; return [DCP[i][0] + (DCP[i + 1][0] - DCP[i][0]) * k, DCP[i][1] + (DCP[i + 1][1] - DCP[i][1]) * k]; } t -= seg[i]; } return DCP[0]; }
  function dcDraw(q) { // q = {closed, volt, drift, arrows, head, lines}
    const cl = q.closed, lit = cl && (q.drift || q.arrows || q.lit); let o = Hd(q.head);
    o += P('M260 420V250H640M760 250H1240V390M1240 510V650H260V470', { stroke: cl ? C.cu : C.dim, w: 9 });
    o += L(210, 420, 310, 420, { stroke: C.text, w: 9, cap: 'butt' }) + L(232, 470, 288, 470, { stroke: C.text, w: 16, cap: 'butt' }) + T(60, 458, '배터리', { size: 36, weight: 700 });
    o += T(180, 412, '+', { size: 50, weight: 700, anchor: 'middle', fill: q.volt ? C.red : C.sub }) + T(180, 500, '−', { size: 50, weight: 700, anchor: 'middle', fill: q.volt ? C.el : C.sub });
    o += Ci(640, 250, 11, { fill: C.text }) + Ci(760, 250, 11, { fill: C.text }) + (cl ? L(640, 250, 760, 250, { stroke: C.text, w: 9 }) : L(640, 250, 744, 190, { stroke: C.amber, w: 9 })) + T(700, 162, cl ? '스위치(닫힘)' : '스위치(열림)', { size: 30, anchor: 'middle', fill: cl ? C.text : C.amber });
    o += (lit ? Ci(1240, 450, 110, { fill: '#fff7c2', op: 0.22 }, pulse(0.14, 0.3, 1.8)) : '') + Ci(1240, 450, 60, { fill: lit ? '#6b5a12' : C.panel2, stroke: lit ? C.yellow : C.line, w: 5 }) + L(1200, 410, 1280, 490, { stroke: lit ? C.yellow : C.line, w: 5 }) + L(1280, 410, 1200, 490, { stroke: lit ? C.yellow : C.line, w: 5 }) + T(1330, 462, '부하(전구)', { size: 32 });
    const N = 16, q0 = rng(91);
    for (let i = 0; i < N; i++) { const u = i / N, p = dcPt(u), jx = [0, (q0() - 0.5) * 12, (q0() - 0.5) * 12, 0].map(r).join(';'), jy = [0, (q0() - 0.5) * 12, (q0() - 0.5) * 12, 0].map(r).join(';'), dot = Ci(0, 0, 8, { fill: C.el }, anim('cx', jx, 0.4) + anim('cy', jy, 0.33));
      if (q.drift && cl && !RM) o += `<g>${dot}<animateMotion dur="40s" begin="${r(-u * 40)}s" repeatCount="indefinite" path="M260 470V650H1240V250H260V420Z"/></g>`;
      else o += `<g transform="translate(${r(p[0])} ${r(p[1])})">${dot}</g>`; }
    if (q.volt && !q.drift && !q.arrows) [[600, 650, 1], [900, 650, 1], [1240, 560, 2], [1000, 250, 3], [460, 250, 3]].forEach((f) => { const dx = f[2] === 1 ? 54 : f[2] === 3 ? -54 : 0, dy = f[2] === 2 ? -54 : 0; o += A(f[0], f[1] - (f[2] === 2 ? 0 : 30), f[0] + dx, f[1] + dy - (f[2] === 2 ? 0 : 30), { stroke: C.el, w: 5, head: 16 }); });
    if (q.arrows) { o += A(420, 200, 600, 200, { stroke: C.amber, w: 9 }) + A(1000, 700, 820, 700, { stroke: C.amber, w: 9 }) + A(1300, 300, 1300, 380, { stroke: C.amber, w: 9 });
      o += A(600, 300, 420, 300, { stroke: C.el, w: 9 }) + A(820, 600, 1000, 600, { stroke: C.el, w: 9 }) + A(1180, 380, 1180, 300, { stroke: C.el, w: 9 });
      o += T(380, 470, '인간이 그리는 전류: + → −', { size: 36, weight: 700, fill: C.amber }) + T(380, 530, '전자가 실제로 가는 쪽: − → +', { size: 36, weight: 700, fill: C.el }); }
    (q.lines || []).forEach((t, i) => { o += T(60, 760 + i * 48, t[0], { size: 36, weight: i ? null : 700, fill: t[1] || C.text }); });
    return o + Ft('교육용 모델 · 점 = 전자(떨림과 이동은 과장) · 실제 평균 이동은 1초에 1mm도 안 될 만큼 느리다(예시 계산 기준)');
  }
  function dc(s) {
    if (s === 1) return dcDraw({ closed: 1, lit: 1, head: '배터리 · 스위치 · 부하가 하나의 고리로', lines: [['닫힌 고리(폐회로)가 되어야 전류가 계속 흐른다'], ['어디 한 곳이라도 끊기면 멈춘다', C.sub]] });
    if (s === 2) return dcDraw({ closed: 1, volt: 1, lit: 1, head: '전압이 걸린다', lines: [['고리 전체의 전자가 거의 동시에 같은 쪽으로 힘을 받는다'], ['먼 곳의 전자가 달려오기를 기다리지 않는다', C.sub]] });
    if (s === 3) return dcDraw({ closed: 1, volt: 1, drift: 1, head: '이번에는 방향이 바뀌지 않는다', lines: [['평균적으로 한 방향으로, 아주 느리게 밀려간다'], ['제멋대로 튀는 운동은 여기서도 계속된다', C.sub]] });
    return dcDraw({ closed: 1, volt: 1, arrows: 1, head: '전류의 화살표와 전자의 방향은 반대', lines: [['옛날에 +에서 −로 흐른다고 약속해 버렸다(관습 전류)'], ['나중에 알고 보니 전자는 −에서 +로 간다', C.sub]] });
  }
  def('dc', { title: '직류 — 뒤집히지 않는 방향', states: [1, 2, 3, 4], draw: dc,
    cap: { 1: '배터리와 스위치, 부하가 하나의 닫힌 고리(폐회로)로 이어졌다. 고리가 닫혀 있어야 전류가 계속 흐른다.',
      2: '전압이 걸리면 고리 전체의 전자가 거의 동시에 힘을 받는다.',
      3: '직류에서는 전자의 평균 이동 방향이 바뀌지 않는다. 다만 아주 느리고, 제멋대로 튀는 운동은 그대로 계속된다.',
      4: '인간이 그리는 전류의 화살표(+ → −)와 전자가 실제로 밀려가는 방향(− → +)은 정반대다.' },
    sim: { controls: [{ key: 'sw', type: 'toggle', label: '스위치', value: true }],
      draw: (v) => (v.sw ? dcDraw({ closed: 1, volt: 1, drift: 1, head: '스위치 닫힘 — 고리가 이어졌다', lines: [['전자가 한 방향으로 천천히 밀려가고, 전구가 켜진다'], ['전구가 바로 켜지는 것은 전자가 빨라서가 아니라 힘이 한꺼번에 전해져서다', C.sub]] }) : dcDraw({ closed: 0, head: '스위치 열림 — 고리가 끊겼다', lines: [['평균 이동은 0 — 전구가 꺼진다'], ['전자는 사라지지 않았다. 제자리에서 계속 떨고 있다', C.sub]] })),
      cap: (v) => (v.sw ? '스위치를 닫으면 폐회로가 되어 전자가 한 방향으로 천천히 밀려간다. 전류의 화살표는 그 반대 방향이다.' : '스위치를 열면 고리가 끊겨 전류가 멈춘다. 전자는 그 자리에 그대로 있고, 제멋대로 떠는 열운동만 남는다.') } });

  /* @@여기에 이어 붙임@@ */

  root.ELECTRON_DIAGRAMS = D;
})(typeof window !== 'undefined' ? window : globalThis);
