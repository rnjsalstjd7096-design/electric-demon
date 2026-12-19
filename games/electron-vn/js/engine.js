/* ELECTRON : 인간에게 닿기까지 — js/engine.js (비주얼 노벨 엔진)
   자료: window.ELECTRON_STORY(대사·연출) · ELECTRON_DIAGRAMS(도식, 없어도 됨) · ELECTRON_CODEX(도감·퀴즈, 없어도 됨) · ELECTRON_READY(준비된 그림·음원 목록)
   대사·연출은 여기서 고치지 않는다 — tools/direction.mjs 를 고치고 node tools/build_story.mjs. */
(function () {
'use strict';
var S = window.ELECTRON_STORY, ART = window.ELECTRON_ART, AUD = window.ELECTRON_AUDIO;
var DG = window.ELECTRON_DIAGRAMS || {}, CX = window.ELECTRON_CODEX || null, READY = window.ELECTRON_READY || {};
READY.bg = READY.bg || {}; READY.spr = READY.spr || {}; READY.cg = READY.cg || {};
var $ = function (id) { return document.getElementById(id); };
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
if (!S) { document.body.innerHTML = '<p style="color:#fff;padding:24px;font-family:sans-serif">대사 자료(story/story.js)를 읽지 못했습니다.</p>'; return; }

/* ── 자료 펴기 ── */
var SC = [], LINE = {}, BGSC = {};
function bgId(a) { return a[0] + '/' + (a[1] || ''); }
S.chapters.forEach(function (ch, ci) { ch.scenes.forEach(function (sc, si) { var gi = SC.length; SC.push({ ci: ci, si: si, ch: ch, sc: sc }); (BGSC[bgId(sc.bg)] = BGSC[bgId(sc.bg)] || []).push(sc.id); sc.lines.forEach(function (l, li) { LINE[l.id] = { gi: gi, li: li }; }); }); });
var CXMAP = {}; if (CX && CX.entries) CX.entries.forEach(function (e) { CXMAP[e.id] = e; });
var QUIZ = (CX && CX.quizzes) || {};
var app = $('app'), stage = $('stage'), REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ── 저장(이 기기 브라우저) ── */
var KEY = 'electron_vn_save_v1', storageOK = true, warned = false;
var store = { settings: { textSpeed: 1, autoSpeed: 1, fontSize: 1, bgm: 0.6, sfx: 0.8, voice: 0.9, reduceFlash: REDUCED, reduceShake: REDUCED, quiz: true, marks: true, skipUnread: false }, read: {}, unlocked: {}, slots: [null, null, null, null, null, null], auto: null, cleared: false, quiz: {} };
function loadStore() {
  try { var raw = window.localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); for (var k in o) { if (k === 'settings') for (var s in o.settings) store.settings[s] = o.settings[s]; else store[k] = o[k]; } } window.localStorage.setItem(KEY + '_t', '1'); window.localStorage.removeItem(KEY + '_t'); }
  catch (e) { storageOK = false; }
  if (!Array.isArray(store.slots)) store.slots = []; while (store.slots.length < 6) store.slots.push(null);
}
function saveStore() { if (!storageOK) return false; try { window.localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch (e) { storageOK = false; return false; } }
function storageWarn() { if (!storageOK && !warned) { warned = true; notice('이 브라우저(화면)에서는 저장이 되지 않습니다. 진행은 그대로 됩니다.'); } }
var set = store.settings;
var HAS_VOICE = !!(READY.audio && READY.audio.voice && (Object.keys(READY.audio.voice.ms || {}).length || Object.keys(READY.audio.voice.url || {}).length));

/* ── 화면 크기: 가로 = 무대 위에 대화창 겹침 / 세로 = 위 무대 + 아래 대화창 ── */
var portrait = false, pfx = null, titlePfx = null;
function layout() {
  var vw = window.innerWidth, vh = window.innerHeight; portrait = vw / vh < 0.8;
  app.classList.toggle('portrait', portrait); app.classList.toggle('landscape', !portrait);
  var sw, sh, fr = $('frame');
  if (portrait) { sw = vw; sh = Math.round(vw * 9 / 16); fr.style.width = vw + 'px'; fr.style.height = vh + 'px'; }
  else { sw = Math.min(vw, vh * 16 / 9); sh = sw * 9 / 16; fr.style.width = sw + 'px'; fr.style.height = sh + 'px'; }
  stage.style.width = sw + 'px'; stage.style.height = sh + 'px';
  app.style.setProperty('--u', (sw / 100) + 'px'); app.style.setProperty('--vw', vw + 'px'); app.style.setProperty('--vh', vh + 'px');
  app.style.setProperty('--fs', String([0.9, 1, 1.15, 1.32][set.fontSize] || 1));
  if (pfx) pfx.resize(); if (titlePfx) titlePfx.resize();
}

/* ── 무대 상태 ── */
var st = { gi: 0, li: -1, bg: ['black'], bgm: 0, pfx: 'none', chars: {}, cg: null, cgs: 1, sim: null };
var mode = 'title', typing = false, autoOn = false, skipOn = false, busy = false, ctrlSkip = false, timers = { auto: 0, skip: 0, type: 0 }, log = [], lineDone = null, curCgKey = '';
function sceneBase(gi) { var sc = SC[gi].sc; st.gi = gi; st.bg = sc.bg.slice(); st.bgm = sc.bgm; st.pfx = sc.pfx; st.chars = {}; for (var id in sc.on) st.chars[id] = { pos: sc.on[id], ex: 'neutral' }; st.cg = null; st.cgs = 1; st.sim = null; }
function applyD(d, live) {
  if (d.bg) st.bg = d.bg.slice();
  if (d.bgm !== undefined) st.bgm = d.bgm;
  if (d.pfx) st.pfx = d.pfx;
  if (d.hide) d.hide.forEach(function (id) { delete st.chars[id]; });
  if (d.show) for (var id in d.show) st.chars[id] = { pos: d.show[id], ex: (st.chars[id] && st.chars[id].ex) || 'neutral' };
  if (d.ex) for (id in d.ex) if (st.chars[id]) st.chars[id].ex = d.ex[id];
  if (d.cg !== undefined) { if (!d.cg) { st.cg = null; st.sim = null; } else { if (st.cg !== d.cg) st.sim = null; st.cg = d.cg; st.cgs = d.cgs != null ? d.cgs : 1; } }
  else if (d.cgs != null && st.cg) st.cgs = d.cgs;
  if (d.sim) st.sim = d.sim;
  if (live) { if (d.fx && !skipping()) doFx(d.fx); if (d.sfx && !skipping()) AUD.sfx(d.sfx); if (d.unlock) unlock(d.unlock); }
}
function skipping() { return skipOn || ctrlSkip; }
/* ── 목소리(2026-12-18) ── 줄이 뜨면 재생 · 넘기면 멈춤 · 건너뛰기 중엔 재생 안 함 · 자동 진행은 목소리가 끝난 뒤 · 설정 「목소리 크기」 0 이면 끔 */
var vo = { id: null, busy: false };
function stopVoice() { vo.id = null; vo.busy = false; if (AUD.voiceStop) AUD.voiceStop(); }
function playVoice(l) {
  stopVoice();
  if (testing || skipping() || !l || !AUD.hasVoice || !AUD.hasVoice(l.id) || !(set.voice > 0)) return;
  var id = l.id; vo.id = id;
  vo.busy = AUD.voice(id, function () { if (vo.id !== id) return; vo.busy = false; if (mode === 'game' && autoOn && !typing && !paused()) onTyped(); });
  if (!vo.busy) vo.id = null;
}

/* ── 배경: 준비된 그림이 있으면 그 그림, 없으면 절차 그림 ── */
var bgLayers = null, bgTop = 0, bgCur = '';
/* 딱 맞는 그림이 아직 없을 때: 같은 곳의 다른 그림에 색을 입혀 쓴다(후보를 차례로). [대신 쓸 배경, CSS filter, 덧칠 색] */
var FALLBACK = {
  'conductor/city': [['conductor/']], 'lab/wide': [['lab/']], 'control/normal': [['control/']], 'winding/dawn': [['winding/', 'brightness(1.08) saturate(1.1)', 'rgba(255,190,120,.14)']], 'winding/': [['winding/dawn']],
  'towers/corona': [['towers/rain', '', 'rgba(150,90,255,.16)'], ['towers/day', 'brightness(.5) saturate(.7)', 'rgba(120,80,255,.18)']], 'towers/rain': [['towers/day', 'brightness(.55) saturate(.6)', 'rgba(60,90,160,.2)']], 'towers/day': [['towers/rain', 'brightness(1.5) saturate(1.2)']],
  'cable/hot': [['cable/warm', 'saturate(1.25)', 'rgba(255,90,30,.2)']], 'cable/warm': [['cable/hot', 'saturate(.8)']], 'cable/burn': [['cable/hot', 'contrast(1.12) saturate(1.35)', 'rgba(255,60,20,.30)'], ['cable/warm', 'contrast(1.15) saturate(1.4)', 'rgba(255,50,10,.36)']], 'cable/cool': [['cable/warm', 'brightness(.72) saturate(.5)', 'rgba(60,110,200,.20)'], ['cable/hot', 'brightness(.65) saturate(.35)', 'rgba(60,110,200,.26)']],
  'busbar/arc': [['busbar/', 'brightness(1.7) contrast(1.15)', 'rgba(190,215,255,.34)'], ['busbar/dark', 'brightness(2.2) contrast(1.1)', 'rgba(190,215,255,.4)']], 'busbar/dark': [['busbar/', 'brightness(.4) saturate(.6)']], 'busbar/': [['busbar/dark', 'brightness(1.6)']],
  'control/alarm': [['control/', 'brightness(.75) saturate(1.1)', 'rgba(255,40,30,.22)']], 'control/': [['control/alarm', 'saturate(.5) brightness(1.05)']],
  'swgr/live': [['swgr/', 'brightness(1.3) saturate(1.2)', 'rgba(90,200,255,.12)']],
  'factory/fault': [['factory/idle', 'brightness(.8)', 'rgba(255,50,30,.18)'], ['factory/run', 'brightness(.7)', 'rgba(255,50,30,.2)']], 'factory/idle': [['factory/run', 'brightness(.8) saturate(.8)'], ['factory/fault', 'saturate(.6)']], 'factory/run': [['factory/idle', 'brightness(1.2) saturate(1.15)']],
  'hospital/ups': [['hospital/', 'brightness(.6) saturate(.8)', 'rgba(255,180,80,.12)']], 'hospital/': [['hospital/ups', 'brightness(1.5)']],
  'room/lit': [['room/dark', 'brightness(1.9) saturate(1.1)', 'rgba(255,220,160,.14)']], 'room/dark': [['room/lit', 'brightness(.32) saturate(.6)', 'rgba(20,30,70,.3)']],
  'city/night': [['city/storm'], ['city/blackout', 'brightness(1.25)'], ['city/morning', 'brightness(.38) saturate(.6)', 'rgba(20,30,90,.3)']], 'city/storm': [['city/night', 'brightness(.8) saturate(.7)'], ['city/blackout', 'brightness(1.15)'], ['city/morning', 'brightness(.32) saturate(.4)', 'rgba(30,40,80,.34)']],
  'city/blackout': [['city/storm', 'brightness(.42) saturate(.4)'], ['city/night', 'brightness(.35) saturate(.3)'], ['city/dawn', 'brightness(.2) saturate(.2)']],
  'city/dawn1': [['city/blackout', 'brightness(1.3)'], ['city/dawn', 'brightness(.36) saturate(.5)']], 'city/dawn2': [['city/dawn', 'brightness(.6) saturate(.7)'], ['city/blackout', 'brightness(1.8)']], 'city/dawn': [['city/morning', 'brightness(.85)', 'rgba(255,150,90,.16)']], 'city/glow': [['city/dawn', 'brightness(1.18) saturate(1.2)'], ['city/morning', 'brightness(1.05)', 'rgba(255,200,120,.14)']], 'city/morning': [['city/dawn', 'brightness(1.2)']]
};
function findBgFile(id) { var own = SC[st.gi].sc; if (bgId(own.bg) === id && READY.bg[own.id]) return READY.bg[own.id]; var list = BGSC[id] || []; for (var i = 0; i < list.length; i++) if (READY.bg[list[i]]) return READY.bg[list[i]]; return null; }
/* 장면별 맞춤(2차 그림판, 12-18): 실제 그림은 「장면마다 한 장」이라, 장면 안에서 배경 열쇠가 바뀔 때 어느 장면 그림을 쓸지 여기서 먼저 정한다.
   [쓸 장면 그림, CSS filter, 덧칠 색]. 이 표에 없으면 아래 옛 규칙(같은 열쇠의 장면 그림 → FALLBACK → 벡터 대체 그림). */
var SCENE_BG = {
  'C05-S03': { 'cable/cool': ['C05-S03', 'brightness(.82) saturate(.6)', 'rgba(60,110,200,.16)'] },
  'C06-S02': { 'busbar/': ['C06-S01', 'brightness(.7) saturate(.85)'], 'busbar/arc': ['C06-S02'] },
  'C07-S01': { 'factory/fault': ['C07-S01', 'brightness(.85)', 'rgba(255,50,30,.16)'] },
  'C07-S02': { 'factory/idle': ['C07-S02'] },
  'C09-S01': { 'city/night': ['C09-S01', 'brightness(.6) saturate(.85)', 'rgba(20,30,90,.26)'] },
  'C10-S01': { 'underground/': ['C10-S01'] },
  'C10-S02': { 'city/blackout': ['C10-S02', 'brightness(.55) saturate(.55)', 'rgba(10,15,40,.3)'] },
  'C11-S01': { 'or/': ['C11-S01'], 'hospital/ups': ['C11-S01'] },
  'C11-S02': { 'hospital/ups': ['C11-S01'], 'genroom/': ['C11-S02'] },
  'C11-S03': { 'or/': ['C11-S03'] },
  'C13-S01': { 'city/blackout': ['C13-S01', 'brightness(.42) saturate(.55)', 'rgba(10,15,40,.25)'], 'city/dawn1': ['C13-S01', 'brightness(.62) saturate(.75)'], 'city/dawn2': ['C13-S01', 'brightness(.82) saturate(.9)'], 'city/dawn': ['C13-S01'] },
  'FINAL-S01': { 'room/dark': ['FINAL-S01', 'brightness(.42) saturate(.65)', 'rgba(20,30,70,.26)'], 'room/lit': ['FINAL-S01'] },
  'FINAL-S03': { 'genroom/': ['C11-S02'] },
  'FINAL-S04': { 'city/glow': ['FINAL-S04', 'brightness(1.08) saturate(1.1)'] },
  'EPILOGUE-S02': { 'city/glow': ['EPILOGUE-S02', 'brightness(1.1) saturate(1.1)'] }
};
function realBg(key, v) { var id = key + '/' + (v || ''), o = (SCENE_BG[SC[st.gi].sc.id] || {})[id]; if (o && READY.bg[o[0]]) return { url: READY.bg[o[0]], filter: o[1], wash: o[2] }; var f = findBgFile(id); if (f) return { url: f }; var fb = FALLBACK[id] || []; for (var i = 0; i < fb.length; i++) { f = findBgFile(fb[i][0]); if (f) return { url: f, filter: fb[i][1], wash: fb[i][2] }; } return null; }
function paintInto(layer, key, v) { layer.innerHTML = ''; var cv = document.createElement('canvas'); ART.paintBg(cv, key, v); layer.appendChild(cv); }
function setBg(arr, instant) {
  var key = arr[0], v = arr[1] || '', id = key + '/' + v + '@' + (READY.bg[SC[st.gi].sc.id] ? SC[st.gi].sc.id : ''); if (id === bgCur) return; bgCur = id;
  var next = bgLayers[1 - bgTop], prev = bgLayers[bgTop], real = realBg(key, v);
  if (real) { next.innerHTML = ''; var im = new Image(); im.alt = ''; im.draggable = false; if (real.filter) im.style.filter = real.filter; im.onerror = function () { paintInto(next, key, v); }; im.src = real.url; next.appendChild(im); if (real.wash) { var w = el('div', 'bg-wash'); w.style.background = real.wash; next.appendChild(w); } }
  else paintInto(next, key, v);
  next.classList.toggle('instant', !!instant); prev.classList.toggle('instant', !!instant);
  next.classList.add('on'); prev.classList.remove('on'); bgTop = 1 - bgTop;
}

/* ── 인물 ── */
var POS = { fl: 13, l: 30, c: 50, r: 70, fr: 87 }, charEls = {};
/* 인물 그림 찾기: 그 표정 → 그 인물의 기본 표정 → (핀만 다른 같은 모습) E2~E7은 E1, OLD2·4·5는 OLD1 의 그림 → 없으면 벡터 대체 그림 */
function sprFamily(id) { return /^E[2-7]$/.test(id) ? 'E1' : /^OLD[2-9]$/.test(id) ? 'OLD1' : ''; }
function charHtml(id, ex) { var fam = sprFamily(id), f = READY.spr[id + '-' + ex] || READY.spr[id + '-neutral'] || (fam && (READY.spr[fam + '-' + ex] || READY.spr[fam + '-neutral'])); if (f) return '<img class="char-img" alt="" draggable="false" src="' + esc(f) + '">'; return ART.char(id, ex); }
function renderChars(line) {
  var box = $('chars'), speak = line && line.k === 'd' && st.chars[line.s] ? line.s : null, id;
  for (id in charEls) if (!st.chars[id]) { (function (e) { e.classList.remove('on'); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 380); })(charEls[id]); delete charEls[id]; }
  for (id in st.chars) {
    var c = st.chars[id], e = charEls[id], m = ART.charMeta(id);
    if (!e) { e = charEls[id] = el('div', 'char k-' + m.kind); e.dataset.id = id; e.style.height = m.h + '%'; e.style.aspectRatio = String(m.ratio); e.style.left = POS[c.pos] + '%'; box.appendChild(e); void e.offsetWidth; e.classList.add('on'); }
    if (e.dataset.ex !== c.ex) { e.innerHTML = charHtml(id, c.ex); e.dataset.ex = c.ex; sizeChar(e, m); var img = e.querySelector('img'); if (img) (function (e2, id2, ex2, m2, im) { im.onerror = function () { e2.innerHTML = ART.char(id2, ex2); sizeChar(e2, m2); }; im.onload = function () { if (im.naturalHeight) e2.style.aspectRatio = String(im.naturalWidth / im.naturalHeight); }; if (im.complete && im.naturalHeight) im.onload(); })(e, id, c.ex, m, img); }
    e.style.left = POS[c.pos] + '%';
    e.classList.toggle('speak', speak === id); e.classList.toggle('dim', !!speak && speak !== id); e.classList.toggle('talk', speak === id && typing);
  }
}
/* 실제 그림(전신)은 무대보다 크게 세워 무릎 위가 보이게 한다. 벡터 대체 그림은 제 크기. */
function sizeChar(e, m) {
  var real = !!e.querySelector('img'); e.classList.toggle('real', real);
  if (!real) { e.style.height = m.h + '%'; e.style.bottom = ''; e.style.aspectRatio = String(m.ratio); return; }
  var mech = m.kind === 'mech', top = mech ? Math.max(2, 99 - m.h) : 97 - m.h, h = mech ? Math.max(m.h * 1.15, 125) : m.h * 1.5;   // 머리 꼭대기 자리(top)와 키(h), 무대 높이 기준 %
  e.style.height = h + '%'; e.style.bottom = (100 - top - h) + '%';
}
function stopTalk() { for (var id in charEls) charEls[id].classList.remove('talk'); }

/* ── 도식 ── */
function diagramSvg(id, state) { var d = DG[id]; if (!d || typeof d.render !== 'function') return null; try { return d.render(state, { reduceMotion: REDUCED }); } catch (e) { if (window.console) console.warn('도식 그리기 실패', id, state, e); return null; } }
function diagramCap(id, state) { var d = DG[id]; if (!d || typeof d.caption !== 'function') return ''; try { return d.caption(state) || ''; } catch (e) { return ''; } }
function placeholderSvg(id) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#0a111c"/><rect x="40" y="40" width="1520" height="820" rx="24" fill="none" stroke="#29405e" stroke-width="4" stroke-dasharray="18 14"/><text x="800" y="440" fill="#8fb4e0" font-size="64" text-anchor="middle" font-family="sans-serif">도식 준비 중</text><text x="800" y="520" fill="#56708f" font-size="36" text-anchor="middle" font-family="sans-serif">' + esc(id) + '</text></svg>'; }
function hasSim(id) { return !!(id && DG[id] && DG[id].sim && typeof DG[id].sim.render === 'function'); }
function renderCg() {
  var on = !!st.cg, key = on ? st.cg + '#' + st.cgs : '';
  stage.classList.toggle('has-cg', on); $('cg').hidden = !on; $('cgInfo').hidden = !on;
  if (!on) { curCgKey = ''; $('cgSvg').innerHTML = ''; return; }
  var d = DG[st.cg], title = (d && d.title) || '도식', cap = diagramCap(st.cg, st.cgs), sim = hasSim(st.sim);
  if (key !== curCgKey) { curCgKey = key; $('cgSvg').innerHTML = diagramSvg(st.cg, st.cgs) || placeholderSvg(st.cg); $('cg').classList.remove('pop'); void $('cg').offsetWidth; $('cg').classList.add('pop'); }
  $('cgTitle').textContent = title; $('cgCap').textContent = cap; $('cgInfoTitle').textContent = '도식 · ' + title; $('cgInfoCap').textContent = cap;
  $('cgSim').hidden = !sim; $('cgInfoSim').hidden = !sim;
}

/* ── 화면 효과(번쩍임·흔들림 줄이기 설정을 따른다. 반복 섬광 없음) ── */
function doFx(name) {
  var fx = $('fx');
  if (name === 'shake' || name === 'bigshake') { if (set.reduceShake) return; stage.classList.remove('shake', 'bigshake'); void stage.offsetWidth; stage.classList.add(name); setTimeout(function () { stage.classList.remove(name); }, 1000); return; }
  fx.className = ''; void fx.offsetWidth;
  if (name === 'flash') fx.className = set.reduceFlash ? 'flash-soft' : 'flash';
  else if (name === 'black') fx.className = 'blackout';
}

/* ── 도감 해금 알림 ── */
function unlock(ids) {
  var fresh = []; ids.forEach(function (id) { if (!store.unlocked[id]) { store.unlocked[id] = 1; fresh.push(id); } });
  if (!fresh.length) return; saveStore(); if (skipping() || !CX) return;
  var names = fresh.map(function (id) { return CXMAP[id] ? (CXMAP[id].ko || id) : ''; }).filter(Boolean); if (!names.length) return;
  toast('<b>도감에 새 항목</b>' + esc(names.slice(0, 3).join(' · ')) + (names.length > 3 ? ' 외 ' + (names.length - 3) : ''));
}
function toast(html) { var box = $('toasts'); while (box.children.length > 1) box.removeChild(box.firstChild); var t = el('div', 'toast', html); box.appendChild(t); setTimeout(function () { t.classList.add('out'); }, 2600); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3100); }
function notice(msg) { var n = $('notice'); n.textContent = msg; n.hidden = false; n.classList.remove('show'); void n.offsetWidth; n.classList.add('show'); clearTimeout(notice.t); notice.t = setTimeout(function () { n.hidden = true; }, 3600); }

/* ── 무대 위 글자: 효과음 · 화면 문구 ── */
var UI_STYLE = { L041: 'meter', L085: 'sign', L121: 'formula', L139: 'label', L156: 'red', L160: 'red big', L218: 'meter', L229: 'alert', L232: 'red', L233: 'red', L293: 'green big', L298: 'time', L358: 'memo', L381: 'cinema', L382: 'cinema', L383: 'cinema big', L396: 'cinema wide', L397: 'cinema' };
var SFX_TONE = { zap: 'elec', spark: 'elec', crackle: 'elec', blast: 'heavy', thunder: 'heavy', trip: 'heavy', thud: 'heavy', rumble: 'heavy', hum: 'soft', spin: 'soft', engine: 'heavy', click: 'small', alarm: 'alarm', off: 'small' };
function renderOverlay(l) {
  var sx = $('sfxText'), ui = $('uiCard');
  if (l && l.k === 's') { var n = l.t.replace(/\s/g, '').length; sx.textContent = l.t; sx.className = 'on tone-' + (SFX_TONE[(l.d && l.d.sfx) || ''] || 'heavy') + (n <= 3 ? ' len-s' : n <= 6 ? ' len-m' : ' len-l'); }
  else { sx.className = ''; sx.textContent = ''; }
  if (l && l.k === 'u') { ui.hidden = false; ui.className = 'ui-' + (UI_STYLE[l.id] || 'relay').split(' ').join(' ui-') + (l.t.length > 22 ? ' ui-long' : ''); $('uiText').textContent = l.t; $('uiNote').textContent = l.note || ''; $('uiNote').hidden = !l.note; void ui.offsetWidth; ui.classList.add('on'); }
  else { ui.hidden = true; ui.className = ''; }
}

/* ── 대화창 ── */
var SPK_KIND = function (id) { return ART.charMeta(id).kind; };
function renderDialog(l, instant) {
  var np = $('nameplate'), sp = S.speakers[l.s] || { name: '' }, b = $('badges'), dlg = $('dialog');
  dlg.className = 'k-' + l.k + (l.k === 'u' && /cinema/.test(UI_STYLE[l.id] || '') ? ' cinema' : '');
  if (l.k === 'd' && sp.name) { np.hidden = false; np.className = 'sp-' + SPK_KIND(l.s); $('spName').textContent = sp.name; $('spSub').textContent = sp.sub || ''; }
  else if (l.k === 'u') { np.hidden = false; np.className = 'sp-ui'; $('spName').textContent = '화면'; $('spSub').textContent = ''; }
  else if (l.k === 's') { np.hidden = false; np.className = 'sp-sfx'; $('spName').textContent = '효과음'; $('spSub').textContent = ''; }
  else np.hidden = true;
  b.innerHTML = '';
  if (set.marks) {
    if (l.o) { var bt = el('button', 'badge badge-rev', '감수 수정 · 원문 보기'); bt.type = 'button'; bt.onclick = function (ev) { ev.stopPropagation(); showOriginal(l); }; b.appendChild(bt); }
    if (l.add) b.appendChild(el('span', 'badge badge-add', '감수 추가'));
  }
  $('note').textContent = l.note || ''; $('note').hidden = !l.note;
  typeText(l.t, instant);
}
function showOriginal(l) { openModal('감수 기록 · ' + l.id, '<div class="rev-card"><div class="rev-lab">수정 전(원문)</div><p class="rev-old">' + esc(l.o) + '</p><div class="rev-lab">수정 후</div><p class="rev-new">' + esc(l.t) + '</p><p class="hint">고친 이유와 출처는 프로젝트 폴더의 ENGINEERING_REVIEW.md 에 있습니다.</p></div>'); }
var typeState = null;
function typeText(txt, instant) {
  var box = $('text'); clearTimeout(timers.type); cancelAnimationFrame(timers.raf || 0);
  box.innerHTML = '<span class="t-on"></span><span class="t-off"></span>'; var on = box.firstChild, off = box.lastChild;
  var cps = [22, 38, 70, 0][set.textSpeed]; $('nextMark').classList.remove('on');
  if (instant || !cps || skipping()) { on.textContent = txt; typing = false; typeState = null; onTyped(); return; }
  typing = true; typeState = { txt: txt, on: on, off: off, i: 0, acc: 0, last: 0, wait: 0 };
  off.textContent = txt;
  var step = function (ts) {
    var s = typeState; if (!s) return; var dt = s.last ? Math.min(100, ts - s.last) : 16; s.last = ts;
    if (s.wait > 0) s.wait -= dt; else { s.acc += dt * cps / 1000; var n = Math.floor(s.acc); if (n > 0) { s.acc -= n; while (n-- > 0 && s.i < s.txt.length) { var ch = s.txt.charAt(s.i++); if ('.!?…'.indexOf(ch) >= 0 && s.i < s.txt.length) { s.wait = 190; break; } if (ch === ',' || ch === '·') { s.wait = 90; break; } } s.on.textContent = s.txt.slice(0, s.i); s.off.textContent = s.txt.slice(s.i); } }
    if (s.i >= s.txt.length) { typing = false; typeState = null; onTyped(); } else timers.raf = requestAnimationFrame(step);
  };
  timers.raf = requestAnimationFrame(step);
}
function finishTyping() { if (!typeState) return; var s = typeState; cancelAnimationFrame(timers.raf || 0); s.on.textContent = s.txt; s.off.textContent = ''; typing = false; typeState = null; onTyped(); }
function onTyped() {
  stopTalk(); $('nextMark').classList.add('on');
  clearTimeout(timers.auto); clearTimeout(timers.skip);
  var l = curLine(); if (!l || mode !== 'game' || paused()) return;
  if (skipping()) { timers.skip = setTimeout(skipStep, 55); return; }
  if (autoOn) {
    if (vo.busy && vo.id === l.id) return;   // 목소리가 아직 나오는 중 — 끝나면 playVoice 의 끝 신호가 여기를 다시 부른다
    var base = (vo.id === l.id ? 520 : l.k === 's' ? 1300 : 950 + l.t.length * 62) + (l.d && (l.d.cg || l.d.cgs != null) ? 2600 : 0); timers.auto = setTimeout(function () { if (autoOn && !paused()) advance(); }, base * [1.6, 1, 0.6][set.autoSpeed]);
  }
}
function curLine() { var sc = SC[st.gi] && SC[st.gi].sc; return sc && sc.lines[st.li]; }
function paused() { return !$('modal').hidden || !$('viewer').hidden || busy || mode !== 'game'; }

/* ── 진행 ── */
function renderStage(l, instantBg) {
  setBg(st.bg, instantBg); pfx.calm = set.reduceFlash; pfx.set(st.pfx, st.bg[0] === 'motor' ? 'rot' : '');
  AUD.bgm(st.bgm || 0); renderCg(); renderChars(l); renderOverlay(l);
  var e = SC[st.gi]; $('sceneLabel').textContent = e.ch.title + ' · ' + e.sc.title;
}
function showLine(li, o) {
  o = o || {}; var sc = SC[st.gi].sc, l = sc.lines[li]; st.li = li;
  if (l.d && !o.noApply) applyD(l.d, true);
  typing = !(o.instant || skipping() || !([22, 38, 70, 0][set.textSpeed]));
  playVoice(l);
  renderStage(l, o.instantBg); renderDialog(l, o.instant);
  if (!log.length || log[log.length - 1].id !== l.id) { log.push({ gi: st.gi, li: li, id: l.id }); if (log.length > 400) log.shift(); }
  store.read[l.id] = 1; store.auto = snap(); saveStore();
}
function snap() { var e = SC[st.gi], l = e.sc.lines[st.li]; return { id: l.id, gi: st.gi, li: st.li, t: Date.now(), ch: e.ch.title, sc: e.sc.title, text: l.t.slice(0, 44) }; }
function enterScene(gi, li, o) {
  o = o || {}; li = li || 0; clearTimeout(timers.auto); clearTimeout(timers.skip);
  sceneBase(gi); var sc = SC[gi].sc;
  for (var i = 0; i < li; i++) if (sc.lines[i].d) applyD(sc.lines[i].d, false);
  if (o.restore) { log = []; for (i = 0; i < li; i++) log.push({ gi: gi, li: i, id: sc.lines[i].id }); }
  mode = 'game'; app.classList.remove('scr-title'); app.classList.add('scr-game');
  var go = function () { busy = false; showLine(li, { instantBg: true }); };
  if (o.card && SC[gi].si === 0 && li === 0 && !skipping()) { st.li = -1; setBg(st.bg, true); pfx.set(st.pfx, ''); AUD.bgm(st.bgm || 0); renderCg(); renderChars(null); renderOverlay(null); $('text').textContent = ''; $('nameplate').hidden = true; $('badges').innerHTML = ''; $('note').hidden = true; chapterCard(SC[gi].ch, go); }
  else go();
}
function chapterCard(ch, done) {
  var c = $('chapterCard'), m = ch.title.match(/^(.+?)[.．]\s*(.+)$/), ended = false; busy = true;
  c.querySelector('.cc-kicker').textContent = m ? m[1] : ''; c.querySelector('.cc-title').textContent = m ? m[2] : ch.title; c.querySelector('.cc-sub').textContent = S.meta.title;
  c.hidden = false; c.className = ''; void c.offsetWidth; c.className = 'on'; app.classList.add('is-card');
  var end = function () { if (ended) return; ended = true; clearTimeout(t1); c.className = 'out'; setTimeout(function () { c.hidden = true; c.onclick = null; app.classList.remove('is-card'); done(); }, 420); };
  var t1 = setTimeout(end, 2600); c.onclick = function (ev) { ev.stopPropagation(); end(); };
}
function advance() {
  if (mode !== 'game' || busy) return;
  if (typing) { finishTyping(); return; }
  clearTimeout(timers.auto); clearTimeout(timers.skip); stopVoice();
  var sc = SC[st.gi].sc, l = sc.lines[st.li];
  if (l && l.d && l.d.end) { endOf(l.d.end); return; }
  if (st.li + 1 < sc.lines.length) showLine(st.li + 1); else sceneEnd();
}
function sceneEnd() {
  var sc = SC[st.gi].sc;
  if (sc.quiz && set.quiz && QUIZ[sc.quiz]) { stopFlow(); openQuiz(sc.quiz, nextScene); } else nextScene();
}
function nextScene() { if (st.gi + 1 >= SC.length) { toTitle(true); return; } fadeTo(function () { enterScene(st.gi + 1, 0, { card: true }); }); }
function fadeTo(fn) { if (skipping()) { fn(); return; } busy = true; var fx = $('fx'); fx.className = ''; void fx.offsetWidth; fx.className = 'fade-in'; setTimeout(function () { fn(); fx.className = 'fade-out'; }, 340); }
function endOf(kind) {
  stopFlow();
  if (kind === 'credits') { busy = true; runCredits(function () { busy = false; if (st.gi + 1 < SC.length) enterScene(st.gi + 1, 0, { card: true }); else toTitle(true); }); }
  else toTitle(true);
}
function stopFlow() { autoOn = false; skipOn = false; ctrlSkip = false; clearTimeout(timers.auto); clearTimeout(timers.skip); syncHud(); }
function skipStep() {
  if (!skipping() || paused()) return; var sc = SC[st.gi].sc, nx = sc.lines[st.li + 1], cur = sc.lines[st.li];
  if (cur && cur.d && cur.d.end) { stopFlow(); return; }
  if (!nx) { var ns = SC[st.gi + 1]; if (sc.quiz && set.quiz && QUIZ[sc.quiz]) { advance(); return; } if (!ns) { stopFlow(); return; } nx = ns.sc.lines[0]; }
  if (!set.skipUnread && !ctrlSkip && !store.read[nx.id]) { stopFlow(); notice('여기부터는 아직 읽지 않은 문장입니다.'); return; }
  advance();
}
function syncHud() { $('btnAuto').classList.toggle('on', autoOn); $('btnSkip').classList.toggle('on', skipOn); app.classList.toggle('is-skip', skipOn); }
function toggleAuto() { skipOn = false; autoOn = !autoOn; syncHud(); if (autoOn && !typing) onTyped(); else clearTimeout(timers.auto); }
function toggleSkip() { autoOn = false; skipOn = !skipOn; syncHud(); if (skipOn) { stopVoice(); if (typing) finishTyping(); else skipStep(); } else clearTimeout(timers.skip); }
function goTo(gi, li, o) { closeModal(true); closeViewer(); stopFlow(); stopVoice(); busy = false; $('credits').hidden = true; hideTitle(); fadeTo(function () { bgCur = ''; enterScene(gi, li, o || { restore: true }); }); }
function toTitle(cleared) {
  stopFlow(); stopVoice(); if (cleared) { store.cleared = true; store.auto = null; saveStore(); }
  busy = true; var fx = $('fx'); fx.className = ''; void fx.offsetWidth; fx.className = 'fade-in';
  setTimeout(function () { busy = false; showTitle(); fx.className = ''; }, 420);
}

/* ── 창(모달) ── */
var modalOnClose = null, modalLock = false;
function openModal(title, body, o) {
  o = o || {}; $('modalTitle').textContent = title; var mb = $('modalBody'); mb.innerHTML = ''; if (typeof body === 'string') mb.innerHTML = body; else if (body) mb.appendChild(body);
  $('modal').hidden = false; $('modalBox').className = o.cls || ''; modalLock = !!o.lock; $('modalClose').hidden = modalLock; modalOnClose = o.onClose || null;
  clearTimeout(timers.auto); clearTimeout(timers.skip); mb.scrollTop = o.scrollEnd ? mb.scrollHeight : 0;
}
function closeModal(silent) { if ($('modal').hidden) return; $('modal').hidden = true; modalLock = false; var f = modalOnClose; modalOnClose = null; if (silent) return; if (f) f(); else if (mode === 'game' && !typing) onTyped(); }
function btn(label, fn, cls) { var b = el('button', cls || 'btn'); b.type = 'button'; b.innerHTML = label; b.onclick = function (ev) { ev.stopPropagation(); AUD.sfx('tick'); fn(ev); }; return b; }
function confirmBox(msg, yes, fn) { var d = el('div', 'confirm'); d.appendChild(el('p', '', esc(msg))); var r = el('div', 'row'); r.appendChild(btn(yes, function () { closeModal(true); fn(); }, 'btn primary')); r.appendChild(btn('취소', function () { closeModal(); })); d.appendChild(r); openModal('확인', d); }

function openMenu() {
  if (mode !== 'game') return; var d = el('div', 'menu-list');
  [['계속하기', function () { closeModal(); }], ['저장', openSave], ['불러오기', openLoad], ['기록', openLog], ['전기 도감', openCodex], ['챕터 선택', openChapters], ['설정', openSettings], ['전체화면', toggleFull],
    ['타이틀로', function () { confirmBox('타이틀로 돌아갈까요? 지금 위치는 자동 저장에 남습니다.', '타이틀로', function () { toTitle(false); }); }]].forEach(function (m, i) { d.appendChild(btn(m[0], m[1], 'btn' + (i === 0 ? ' primary' : ''))); });
  openModal('잠시 멈춤', d, { cls: 'narrow' });
}
function fmtTime(t) { var d = new Date(t), z = function (n) { return (n < 10 ? '0' : '') + n; }; return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
function slotCard(s, label, fn, disabled) {
  var b = el('button', 'slot' + (s ? '' : ' empty')); b.type = 'button'; b.disabled = !!disabled;
  b.innerHTML = '<span class="slot-no">' + label + '</span>' + (s ? '<span class="slot-main"><b>' + esc(s.ch) + '</b><i>' + esc(s.sc) + '</i><em>' + esc(s.text) + '…</em></span><span class="slot-time">' + fmtTime(s.t) + '</span>' : '<span class="slot-main"><i>비어 있음</i></span>');
  b.onclick = function (ev) { ev.stopPropagation(); AUD.sfx('tick'); fn(); }; return b;
}
function storeHint() { return storageOK ? '' : '<p class="hint warn">이 브라우저(화면)에서는 창을 닫으면 저장이 사라집니다.</p>'; }
function openSave() {
  if (mode !== 'game' || st.li < 0) { notice('지금은 저장할 수 없습니다.'); return; }
  var d = el('div', 'slots', storeHint());
  store.slots.forEach(function (s, i) { d.appendChild(slotCard(s, (i + 1) + '번 칸', function () { store.slots[i] = snap(); saveStore(); notice((i + 1) + '번 칸에 저장했습니다.'); openSave(); })); });
  openModal('저장', d);
}
function openLoad() {
  var d = el('div', 'slots', storeHint()), any = false;
  if (store.auto) { any = true; d.appendChild(slotCard(store.auto, '자동 저장', function () { loadSnap(store.auto); })); }
  store.slots.forEach(function (s, i) { if (s) any = true; d.appendChild(slotCard(s, (i + 1) + '번 칸', function () { loadSnap(s); }, !s)); });
  if (!any) d.insertBefore(el('p', 'hint', '아직 저장한 여행이 없습니다.'), d.firstChild);
  openModal('불러오기', d);
}
function loadSnap(s) { var p = LINE[s.id] || { gi: s.gi, li: s.li }; if (!SC[p.gi] || !SC[p.gi].sc.lines[p.li]) { notice('이 저장은 불러올 수 없습니다.'); return; } goTo(p.gi, p.li, { restore: true }); }
function latestSave() { var best = store.auto; store.slots.forEach(function (s) { if (s && (!best || s.t > best.t)) best = s; }); return best; }

/* 기록(LOG) */
function whoOf(l) { return l.k === 'd' ? (S.speakers[l.s] || {}).name || '' : l.k === 's' ? '효과음' : l.k === 'u' ? '화면' : ''; }
function openLog() {
  var d = el('div', 'log-list'), lastScene = -1;
  if (!log.length) d.appendChild(el('p', 'hint', '아직 지나온 문장이 없습니다.'));
  log.forEach(function (g) {
    var e = SC[g.gi], l = e.sc.lines[g.li]; if (!l) return;
    if (g.gi !== lastScene) { lastScene = g.gi; d.appendChild(el('div', 'log-scene', esc(e.ch.title) + ' · ' + esc(e.sc.title))); }
    var r = el('div', 'log-row k-' + l.k), who = whoOf(l);
    r.innerHTML = (who ? '<span class="log-who">' + esc(who) + '</span>' : '') + '<span class="log-text">' + esc(l.t) + '</span>' + (l.note ? '<span class="log-note">' + esc(l.note) + '</span>' : '') + (l.add ? '<span class="badge badge-add">감수 추가</span>' : '');
    if (l.o) { var det = el('details', 'log-orig', '<summary>감수 수정 · 원문 펼쳐 보기</summary><p>' + esc(l.o) + '</p>'); r.appendChild(det); }
    r.appendChild(btn('이 문장으로', function () { goTo(g.gi, g.li, { restore: true }); }, 'mini'));
    d.appendChild(r);
  });
  openModal('기록', d, { scrollEnd: true, cls: 'wide' });
}

/* 설정 */
function seg(label, key, opts, after) { var r = el('div', 'set-row'), g = el('div', 'seg'); r.appendChild(el('span', 'set-lab', label)); opts.forEach(function (o, i) { var b = btn(o, function () { set[key] = i; saveStore(); if (after) after(); Array.prototype.forEach.call(g.children, function (c, j) { c.classList.toggle('on', j === i); }); }, 'seg-b' + (set[key] === i ? ' on' : '')); g.appendChild(b); }); r.appendChild(g); return r; }
function tog(label, key, hint, after) { var r = el('div', 'set-row'), b = btn(set[key] ? '켬' : '끔', function () { set[key] = !set[key]; b.textContent = set[key] ? '켬' : '끔'; b.classList.toggle('on', set[key]); saveStore(); if (after) after(); }, 'tog' + (set[key] ? ' on' : '')); r.appendChild(el('span', 'set-lab', label + (hint ? '<small>' + hint + '</small>' : ''))); r.appendChild(b); return r; }
function rng(label, key) { var r = el('div', 'set-row'), i = el('input'); i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round(set[key] * 100); var v = el('span', 'set-val', i.value); i.oninput = function () { set[key] = i.value / 100; v.textContent = i.value; AUD.setVol({ bgm: set.bgm, sfx: set.sfx, voice: set.voice }); if (key === 'voice' && !(set.voice > 0)) stopVoice(); }; i.onchange = function () { saveStore(); if (key === 'sfx') AUD.sfx('click'); if (key === 'voice' && mode === 'game') playVoice(curLine()); }; r.appendChild(el('span', 'set-lab', label)); var w = el('span', 'set-rng'); w.appendChild(i); w.appendChild(v); r.appendChild(w); return r; }
function openSettings() {
  var d = el('div', 'settings');
  d.appendChild(seg('글자 속도', 'textSpeed', ['느림', '보통', '빠름', '바로']));
  d.appendChild(seg('자동 넘김 속도', 'autoSpeed', ['느림', '보통', '빠름']));
  d.appendChild(seg('글자 크기', 'fontSize', ['작게', '보통', '크게', '아주 크게'], layout));
  d.appendChild(rng('배경음 크기', 'bgm')); d.appendChild(rng('효과음 크기', 'sfx'));
  if (HAS_VOICE) d.appendChild(rng('목소리 크기<small>0이면 목소리 끔</small>', 'voice'));
  d.appendChild(tog('번쩍임 줄이기', 'reduceFlash', '번개·섬광을 부드럽게'));
  d.appendChild(tog('흔들림 줄이기', 'reduceShake', '화면 흔들림 끄기'));
  d.appendChild(tog('확인 문제(퀴즈)', 'quiz', '장면 끝에 한 문제'));
  d.appendChild(tog('감수 표시', 'marks', '「감수 수정」「감수 추가」 표시', function () { var l = curLine(); if (l && mode === 'game') renderDialog(l, true); }));
  d.appendChild(tog('안 읽은 문장도 건너뛰기', 'skipUnread'));
  var r = el('div', 'set-row'); r.appendChild(el('span', 'set-lab', '화면')); r.appendChild(btn('전체화면 켜기/끄기', toggleFull)); d.appendChild(r);
  r = el('div', 'set-row'); r.appendChild(el('span', 'set-lab', '기록 지우기<small>읽은 문장·도감·저장을 모두 처음으로</small>')); r.appendChild(btn('모두 지우기', function () { confirmBox('읽은 기록·도감·저장을 모두 지울까요? 되돌릴 수 없습니다.', '지우기', function () { store.read = {}; store.unlocked = {}; store.slots = [null, null, null, null, null, null]; store.auto = null; store.cleared = false; store.quiz = {}; saveStore(); notice('모두 지웠습니다.'); if (mode === 'title') showTitle(); }); }, 'btn danger')); d.appendChild(r);
  d.appendChild(el('p', 'hint', (HAS_VOICE ? '목소리는 AI 음성(일레븐랩스), 배경음·효과음은 합성음(임시)입니다.' : '소리는 합성음(임시)입니다.') + ' 그림 파일을 못 읽으면 대체 그림이 나옵니다. 조작: 화면을 누르거나 Enter·Space = 다음 / A 자동 / S 건너뛰기 / L 기록 / Esc 메뉴 / F 전체화면'));
  openModal('설정', d);
}
function toggleFull() { try { if (document.fullscreenElement) document.exitFullscreen(); else { var p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () { notice('이 화면에서는 전체화면을 쓸 수 없습니다.'); }); } } catch (e) { notice('이 화면에서는 전체화면을 쓸 수 없습니다.'); } }

/* 챕터 선택 */
function openChapters() {
  var d = el('div', 'chapters');
  S.chapters.forEach(function (ch, ci) {
    var tot = 0, rd = 0, first = -1; SC.forEach(function (e, gi) { if (e.ci !== ci) return; if (first < 0) first = gi; e.sc.lines.forEach(function (l) { tot++; if (store.read[l.id]) rd++; }); });
    var box = el('div', 'chap'), head = btn('<b>' + esc(ch.title) + '</b><span>' + (rd === tot ? '다 읽음' : rd ? Math.round(rd / tot * 100) + '% 읽음' : '처음') + '</span>', function () { goTo(first, 0, { card: true, restore: true }); }, 'chap-head' + (rd === tot ? ' done' : ''));
    box.appendChild(head); var row = el('div', 'chap-scenes');
    SC.forEach(function (e, gi) { if (e.ci === ci) row.appendChild(btn(esc(e.sc.title), function () { goTo(gi, 0, { card: e.si === 0, restore: true }); }, 'chip-btn')); });
    box.appendChild(row); d.appendChild(box);
  });
  openModal('챕터 선택', d, { cls: 'wide' });
}

/* 전기 도감: [도감] [직접 해 보기] [감수 기록] */
var codexTab = 'list';
function openCodex(tab) {
  if (typeof tab === 'string') codexTab = tab;
  var d = el('div', 'codex'), tabs = el('div', 'tabs'), body = el('div', 'codex-body');
  var T = [['list', '도감'], ['sim', '직접 해 보기'], ['review', '감수 기록']]; if (Object.keys(READY.cg).length) T.push(['art', '그림']);
  T.forEach(function (t) { tabs.appendChild(btn(t[1], function () { openCodex(t[0]); }, 'tab' + (codexTab === t[0] ? ' on' : ''))); });
  d.appendChild(tabs); d.appendChild(body);
  if (codexTab === 'list') codexList(body); else if (codexTab === 'sim') codexSims(body); else if (codexTab === 'art') codexArt(body); else codexReview(body);
  openModal('전기 도감', d, { cls: 'wide' });
}
function codexList(body) {
  if (!CX || !CX.entries) { body.appendChild(el('p', 'hint', '도감 자료(story/codex.js)가 아직 없습니다. 이야기는 그대로 진행됩니다.')); return; }
  var n = 0; CX.entries.forEach(function (e) { if (store.unlocked[e.id]) n++; });
  var top = el('div', 'codex-top', '<span>열린 항목 ' + n + ' / ' + CX.entries.length + '</span>');
  if (n < CX.entries.length) top.appendChild(btn('모든 항목 열기', function () { CX.entries.forEach(function (e) { store.unlocked[e.id] = 1; }); saveStore(); openCodex('list'); }, 'chip-btn'));
  body.appendChild(top);
  var cats = [], by = {}; CX.entries.forEach(function (e) { var c = e.cat || '기타'; if (!by[c]) { by[c] = []; cats.push(c); } by[c].push(e); });
  cats.forEach(function (c) {
    body.appendChild(el('h3', 'codex-cat', esc(c))); var g = el('div', 'codex-grid');
    by[c].forEach(function (e) { var open = !!store.unlocked[e.id]; var b = btn(open ? '<b>' + esc(e.ko) + '</b><span>' + esc(e.en || '') + '</span>' : '<b>？？？</b><span>이야기에서 만나면 열립니다</span>', function () { if (open) codexEntry(e); else notice('아직 열리지 않은 항목입니다.'); }, 'codex-item' + (open ? '' : ' locked')); g.appendChild(b); });
    body.appendChild(g);
  });
}
function codexEntry(e) {
  var d = el('div', 'entry'), rows = [['하는 일', e.role], ['원리', e.principle], ['현장에서', e.use], ['식', e.formula], ['고장·오해', e.fault], ['나오는 곳', e.scene]];
  d.appendChild(el('div', 'entry-head', '<h3>' + esc(e.ko) + '</h3><span>' + esc(e.en || '') + '</span>' + (e.cat ? '<em>' + esc(e.cat) + '</em>' : '')));
  rows.forEach(function (r) { if (r[1]) d.appendChild(el('div', 'entry-row' + (r[0] === '식' ? ' formula' : ''), '<span>' + r[0] + '</span><p>' + esc(r[1]) + '</p>')); });
  if (e.diagram && DG[e.diagram.id]) { var sv = diagramSvg(e.diagram.id, e.diagram.state || 1); if (sv) { var fig = el('button', 'entry-fig', sv + '<span>' + esc(diagramCap(e.diagram.id, e.diagram.state || 1)) + ' · 눌러서 크게 보기</span>'); fig.type = 'button'; fig.onclick = function () { openViewer(DG[e.diagram.id].title || e.ko, sv, diagramCap(e.diagram.id, e.diagram.state || 1)); }; d.appendChild(fig); } }
  var r2 = el('div', 'row'); if (hasSim(e.sim)) r2.appendChild(btn('직접 해 보기', function () { openSim(e.sim); }, 'btn primary')); r2.appendChild(btn('목록으로', function () { openCodex('list'); })); d.appendChild(r2);
  openModal('전기 도감', d, { cls: 'wide' });
}
function codexSims(body) {
  var ids = Object.keys(DG).filter(hasSim);
  if (!ids.length) { body.appendChild(el('p', 'hint', '직접 해 보기 자료(js/diagrams.js)가 아직 없습니다.')); return; }
  body.appendChild(el('p', 'hint', '손잡이를 움직이며 그림이 어떻게 바뀌는지 봅니다. 수치는 예시이고, 실제 설비의 조작·설정 지침이 아닙니다.'));
  var g = el('div', 'codex-grid'); ids.forEach(function (id) { g.appendChild(btn('<b>' + esc(DG[id].title || id) + '</b><span>직접 해 보기</span>', function () { openSim(id); }, 'codex-item')); }); body.appendChild(g);
}
function codexReview(body) {
  var c = S.meta.counts || {}; body.appendChild(el('p', 'hint', '전기공학 감수로 원문을 고친 줄 ' + (c.revised || 0) + '개 · 새로 넣은 줄 ' + (c.added || 0) + '개입니다. 원문은 지우지 않고 그대로 보관했습니다. 이유와 출처는 프로젝트 폴더의 ENGINEERING_REVIEW.md 에 있습니다.'));
  S.chapters.forEach(function (ch) {
    var rows = []; ch.scenes.forEach(function (sc) { sc.lines.forEach(function (l) { if (l.o || l.add || l.note) rows.push(l); }); }); if (!rows.length) return;
    body.appendChild(el('h3', 'codex-cat', esc(ch.title)));
    rows.forEach(function (l) {
      var r = el('div', 'rev-card');
      if (l.o) r.innerHTML = '<div class="rev-id">' + l.id + ' · 감수 수정</div><div class="rev-lab">수정 전</div><p class="rev-old">' + esc(l.o) + '</p><div class="rev-lab">수정 후</div><p class="rev-new">' + esc(l.t) + '</p>';
      else if (l.add) r.innerHTML = '<div class="rev-id">' + l.id + ' · 감수 추가</div><p class="rev-new">' + esc(l.t) + '</p>';
      else r.innerHTML = '<div class="rev-id">' + l.id + ' · 감수 주석</div><p>' + esc(l.t) + '</p>';
      if (l.note) r.appendChild(el('p', 'rev-note', esc(l.note)));
      body.appendChild(r);
    });
  });
}
function codexArt(body) { var g = el('div', 'art-grid'); Object.keys(READY.cg).forEach(function (sid) { var b = el('button', 'art-item', '<img alt="" src="' + esc(READY.cg[sid]) + '"><span>' + esc(sid) + '</span>'); b.type = 'button'; b.onclick = function () { openViewer(sid, '<img alt="" src="' + esc(READY.cg[sid]) + '">', ''); }; g.appendChild(b); }); body.appendChild(g); }

/* 퀴즈: 장면 끝. 틀리면 해설을 보고 다시 고르거나 넘어간다. 이야기는 갈라지지 않는다. */
var QBASE = 0; (function () { var z = false, over = false; for (var k in QUIZ) { var q = QUIZ[k]; if (q.answer === 0) z = true; if (q.choices && q.answer >= q.choices.length) over = true; } QBASE = (!z && over) ? 1 : (CX && CX.quizBase === 1 && !z ? 1 : 0); })();
function openQuiz(id, done) {
  var q = QUIZ[id]; if (!q || testing) { done(); return; }
  var d = el('div', 'quiz'), ans = q.answer - QBASE, res = el('div', 'quiz-res'), list = el('div', 'quiz-choices');
  d.appendChild(el('p', 'quiz-q', esc(q.q))); d.appendChild(list); d.appendChild(res);
  var finish = function () { closeModal(true); done(); };
  q.choices.forEach(function (c, i) {
    var b = btn('<i>' + (i + 1) + '</i>' + esc(c), function () {
      Array.prototype.forEach.call(list.children, function (x) { x.disabled = true; });
      var ok = i === ans; b.classList.add(ok ? 'right' : 'wrong'); AUD.sfx(ok ? 'ok' : 'no'); store.quiz[id] = ok ? 1 : (store.quiz[id] || 0); saveStore();
      res.innerHTML = '<p class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '맞았습니다.' : '아쉽습니다.') + '</p><p class="quiz-ex">' + esc(q.explain || '') + '</p>';
      var r = el('div', 'row'); if (!ok) r.appendChild(btn('다시 고르기', function () { res.innerHTML = ''; Array.prototype.forEach.call(list.children, function (x) { x.disabled = false; x.classList.remove('wrong'); }); }));
      r.appendChild(btn(ok ? '계속' : '넘어가기', finish, 'btn primary')); res.appendChild(r); $('modalBody').scrollTop = $('modalBody').scrollHeight;
    }, 'quiz-c'); list.appendChild(b);
  });
  var skip = el('div', 'row end'); skip.appendChild(btn('문제 건너뛰기', finish, 'mini')); d.appendChild(skip);
  openModal('확인 문제', d, { lock: true });
}

/* 도식 크게 보기 · 직접 해 보기 */
function fitViewer() { var v = $('viewer'), sim = v.classList.contains('sim'); v.classList.toggle('rot', portrait && !sim); }
function openViewer(title, svg, cap) { var v = $('viewer'); v.className = ''; $('viewerTitle').textContent = title; $('viewerSvg').innerHTML = svg; $('viewerSvg').classList.remove('wide'); $('viewerCap').textContent = cap || ''; $('viewerCtl').innerHTML = ''; $('viewerWide').hidden = true; v.hidden = false; fitViewer(); clearTimeout(timers.auto); clearTimeout(timers.skip); }
function closeViewer() { if ($('viewer').hidden) return; $('viewer').hidden = true; $('viewerSvg').innerHTML = ''; if (mode === 'game' && !typing && $('modal').hidden) onTyped(); }
function optList(c) { return (c.options || []).map(function (o) { return (o && typeof o === 'object') ? { v: o.value, l: o.label != null ? o.label : String(o.value) } : { v: o, l: String(o) }; }); }
function openSim(id) {
  if (!hasSim(id)) { notice('이 항목은 직접 해 보기 자료가 없습니다.'); return; }
  var d = DG[id], sim = d.sim, vals = {}, v = $('viewer'), ctl = $('viewerCtl');
  (sim.controls || []).forEach(function (c) { vals[c.key] = c.value != null ? c.value : (c.type === 'toggle' ? false : c.min != null ? c.min : (optList(c)[0] || {}).v); });
  v.className = 'sim'; $('viewerTitle').textContent = '직접 해 보기 · ' + (d.title || id); ctl.innerHTML = ''; $('viewerWide').hidden = !portrait; $('viewerSvg').classList.remove('wide');
  var draw = function () { var s = null, cap = ''; try { s = sim.render(vals, { reduceMotion: REDUCED }); cap = sim.caption ? sim.caption(vals) : ''; } catch (e) { if (window.console) console.warn('직접 해 보기 그리기 실패', id, e); } $('viewerSvg').innerHTML = s || placeholderSvg(id); $('viewerCap').textContent = cap || ''; };
  (sim.controls || []).forEach(function (c) {
    var row = el('div', 'ctl'); row.appendChild(el('span', 'ctl-lab', esc(c.label || c.key)));
    if (c.type === 'range') { var i = el('input'); i.type = 'range'; i.min = c.min; i.max = c.max; i.step = c.step || 1; i.value = vals[c.key]; var out = el('span', 'ctl-val', String(vals[c.key]) + (c.unit ? ' ' + esc(c.unit) : '')); i.oninput = function () { vals[c.key] = parseFloat(i.value); out.textContent = i.value + (c.unit ? ' ' + c.unit : ''); draw(); }; row.appendChild(i); row.appendChild(out); }
    else if (c.type === 'toggle') { var b = btn(vals[c.key] ? '켬' : '끔', function () { vals[c.key] = !vals[c.key]; b.textContent = vals[c.key] ? (c.on || '켬') : (c.off || '끔'); b.classList.toggle('on', !!vals[c.key]); draw(); }, 'tog' + (vals[c.key] ? ' on' : '')); if (vals[c.key] ? c.on : c.off) b.textContent = vals[c.key] ? c.on : c.off; row.appendChild(b); }
    else if (c.type === 'step') { var mn = c.min != null ? c.min : 1, mx = c.max != null ? c.max : mn, stp = c.step || 1, lab = el('span', 'ctl-val', vals[c.key] + ' / ' + mx), mv = function (dv) { vals[c.key] = Math.max(mn, Math.min(mx, vals[c.key] + dv)); lab.textContent = vals[c.key] + ' / ' + mx; draw(); }; row.appendChild(btn('◀ 앞', function () { mv(-stp); }, 'seg-b')); row.appendChild(lab); row.appendChild(btn('다음 ▶', function () { mv(stp); }, 'seg-b on')); }
    else { var g = el('div', 'seg'); optList(c).forEach(function (o) { var sb = btn(esc(o.l), function () { vals[c.key] = o.v; Array.prototype.forEach.call(g.children, function (x) { x.classList.remove('on'); }); sb.classList.add('on'); draw(); }, 'seg-b' + (vals[c.key] === o.v ? ' on' : '')); g.appendChild(sb); }); row.appendChild(g); }
    ctl.appendChild(row);
  });
  draw(); v.hidden = false; fitViewer(); clearTimeout(timers.auto); clearTimeout(timers.skip);
}

/* 크레딧 → 쿠키 */
function runCredits(done) {
  var c = $('credits'), ended = false, t0 = Date.now(); if (testing) { done(); return; }
  c.innerHTML = '<div class="cr-roll"><div class="cr-logo">ELECTRON</div><div class="cr-sub">인간에게 닿기까지</div><div class="cr-gap"></div><div class="cr-k">원작</div><div class="cr-v">《ELECTRON : 인간에게 닿기까지》</div><div class="cr-gap"></div><div class="cr-k">게임 구현 · 전기공학 감수 반영 · 도식 · 합성음</div><div class="cr-v">Claude</div>' + (HAS_VOICE ? '<div class="cr-gap"></div><div class="cr-k">목소리</div><div class="cr-v">AI 음성 (ElevenLabs)</div>' : '') + '<div class="cr-gap"></div><div class="cr-note">교육용 모델이며 실제 설비의 조작·시공·보호 설정 지침이 아닙니다.</div><div class="cr-gap"></div><div class="cr-end">읽어 주셔서 고맙습니다.</div></div><div class="cr-skip">화면을 누르면 넘어갑니다</div>';
  c.hidden = false; c.className = ''; void c.offsetWidth; c.className = 'on'; pfx.set('none'); AUD.bgm('main');
  var end = function () { if (ended || Date.now() - t0 < 900) return; ended = true; clearTimeout(tm); c.className = 'out'; setTimeout(function () { c.hidden = true; c.onclick = null; done(); }, 600); };
  var tm = setTimeout(function () { t0 = 0; end(); }, 15000); c.onclick = end;
}

/* 타이틀 */
var titlePainted = false, titleLock = 0;   // 마지막 줄을 빠르게 누르다 타이틀 단추가 잘못 눌리지 않게 잠깐 막는다
/* 타이틀 배경(2차 그림판, 12-18): 에필로그 그림(발전기실 + 푸른 에너지 줄기 + 밤 도시)이 있으면 어둡게 깔고, 없거나 못 읽으면 벡터 그림 그대로 */
function paintTitle() {
  var cv = $('titleBg'), url = READY.bg['EPILOGUE-S02']; ART.paintBg(cv, 'title'); if (!url) return;
  var im = new Image(); im.onload = function () { cv.width = cv.width; cv.style.background = 'url("' + url + '") 60% center / cover no-repeat'; cv.style.filter = 'brightness(.58) saturate(.95)'; }; im.src = url;
}
function showTitle() {
  titleLock = mode === 'game' ? Date.now() + 650 : 0;
  mode = 'title'; busy = false; closeModal(true); closeViewer(); stopFlow(); stopVoice(); app.classList.add('scr-title'); app.classList.remove('scr-game');
  if (!titlePainted) { paintTitle(); titlePainted = true; }
  pfx.set('none'); titlePfx.set('electrons'); AUD.bgm('main'); $('btnContinue').disabled = !latestSave(); $('titleVer').textContent = 'v' + (S.meta.version || '1.0.0');
  st.chars = {}; renderChars(null); renderOverlay(null); st.cg = null; renderCg(); $('chapterCard').hidden = true; $('credits').hidden = true; $('fx').className = '';
}
function hideTitle() { app.classList.remove('scr-title'); app.classList.add('scr-game'); titlePfx.set('none'); }
function newGame() { log = []; goTo(0, 0, { card: true, restore: true }); }

/* ── 입력 ── */
function userAdvance() { if (skipOn) { toggleSkip(); return; } advance(); }
function act(a) {
  AUD.init(); AUD.sfx('tick');
  if (a === 'log') openLog(); else if (a === 'auto') toggleAuto(); else if (a === 'skip') toggleSkip(); else if (a === 'save') openSave(); else if (a === 'load') openLoad(); else if (a === 'menu') openMenu();
  else if (a === 'new') newGame(); else if (a === 'continue') { var s = latestSave(); if (!s) notice('아직 저장한 여행이 없습니다.'); else if (store.slots.some(function (x) { return x; })) openLoad(); else loadSnap(s); }
  else if (a === 'chapters') openChapters(); else if (a === 'codex') openCodex('list'); else if (a === 'settings') openSettings();
}
function bind() {
  document.addEventListener('pointerdown', function () { AUD.init(); }, true);
  $('frame').addEventListener('click', function (ev) { if (ev.target.closest('button,input,a,summary')) return; if (mode !== 'game') return; userAdvance(); });
  $('hud').addEventListener('click', function (ev) { var b = ev.target.closest('button[data-act]'); if (b) { ev.stopPropagation(); act(b.dataset.act); } });
  $('titleMenu').addEventListener('click', function (ev) { var b = ev.target.closest('button[data-act]'); if (Date.now() < titleLock) return; if (b && !b.disabled) act(b.dataset.act); });
  $('modalClose').onclick = function () { closeModal(); };
  $('modal').addEventListener('click', function (ev) { if (ev.target === $('modal') && !modalLock) closeModal(); });
  $('viewerClose').onclick = closeViewer; $('viewerWide').onclick = function () { $('viewerSvg').classList.toggle('wide'); };
  var zoom = function (ev) { ev.stopPropagation(); if (!st.cg) return; openViewer((DG[st.cg] && DG[st.cg].title) || '도식', $('cgSvg').innerHTML, diagramCap(st.cg, st.cgs)); };
  var simGo = function (ev) { ev.stopPropagation(); openSim(st.sim); };
  $('cgZoom').onclick = zoom; $('cgInfoZoom').onclick = zoom; $('cgSim').onclick = simGo; $('cgInfoSim').onclick = simGo;
  document.addEventListener('keydown', function (ev) {
    AUD.init(); var k = ev.key, tag = (ev.target && ev.target.tagName) || '';
    if (k === 'Escape') { if (!$('viewer').hidden) closeViewer(); else if (!$('modal').hidden) { if (!modalLock) closeModal(); } else if (mode === 'game') openMenu(); ev.preventDefault(); return; }
    if (!$('modal').hidden || !$('viewer').hidden || mode !== 'game') return;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (k === 'Control') { if (!ctrlSkip) { ctrlSkip = true; stopVoice(); if (typing) finishTyping(); else skipStep(); } return; }
    if (k === 'Enter' || k === ' ' || k === 'ArrowRight' || k === 'ArrowDown') { ev.preventDefault(); if (ev.repeat) return; userAdvance(); }
    else if (k === 'a' || k === 'A') toggleAuto(); else if (k === 's' || k === 'S') toggleSkip(); else if (k === 'l' || k === 'L' || k === 'ArrowUp' || k === 'PageUp') openLog(); else if (k === 'f' || k === 'F') toggleFull();
  });
  document.addEventListener('keyup', function (ev) { if (ev.key === 'Control') { ctrlSkip = false; clearTimeout(timers.skip); } });
  stage.addEventListener('wheel', function (ev) { if (mode === 'game' && ev.deltaY < -20 && $('modal').hidden && $('viewer').hidden) openLog(); }, { passive: true });
  window.addEventListener('resize', function () { layout(); fitViewer(); }); window.addEventListener('orientationchange', function () { setTimeout(function () { layout(); fitViewer(); }, 200); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(timers.auto); clearTimeout(timers.skip); } else if (mode === 'game' && !typing) onTyped(); });
}

/* ── 검사 도구(자동 통과 검사에서 씀) ── */
var testing = false;
function selfTest() {
  var rep = { scenes: SC.length, lines: 0, errors: [], warns: [], cg: {}, ids: {} }, keep = JSON.stringify(store), songs = AUD.songs, sounds = AUD.sounds, exs = ART.expressions, PF = ['dust', 'electrons', 'flux', 'heat', 'none', 'rain', 'sparks', 'wind'], FXS = ['shake', 'bigshake', 'flash', 'black'];
  testing = true; var bgmReal = AUD.bgm; AUD.bgm = function () {};
  try {
    for (var gi = 0; gi < SC.length; gi++) {
      sceneBase(gi); var sc = SC[gi].sc; if (sc.quiz && CX && !QUIZ[sc.quiz]) rep.errors.push(sc.id + ' 퀴즈 없음 ' + sc.quiz);
      if (sc.bgm && songs.indexOf(sc.bgm) < 0) rep.errors.push(sc.id + ' 배경음 모름 ' + sc.bgm);
      for (var li = 0; li < sc.lines.length; li++) {
        var l = sc.lines[li], d = l.d || {}; st.li = li; rep.lines++; if (rep.ids[l.id]) rep.errors.push('줄 번호 겹침 ' + l.id); rep.ids[l.id] = 1;
        try { if (l.d) applyD(l.d, false); renderStage(l, true); renderDialog(l, true); } catch (e) { rep.errors.push(l.id + ' 예외: ' + e.message); }
        if (!ART.hasBg(st.bg[0])) rep.errors.push(l.id + ' 배경 모름 ' + st.bg.join('/'));
        if (PF.indexOf(st.pfx) < 0) rep.errors.push(l.id + ' 입자 모름 ' + st.pfx);
        if (d.bgm && songs.indexOf(d.bgm) < 0) rep.errors.push(l.id + ' 배경음 모름 ' + d.bgm);
        if (d.sfx && sounds.indexOf(d.sfx) < 0) rep.errors.push(l.id + ' 효과음 모름 ' + d.sfx);
        if (d.fx && FXS.indexOf(d.fx) < 0) rep.errors.push(l.id + ' 화면효과 모름 ' + d.fx);
        if (l.k === 's' && !d.sfx) rep.warns.push(l.id + ' 효과음 줄인데 소리 없음');
        for (var id in st.chars) { if (!POS[st.chars[id].pos]) rep.errors.push(l.id + ' 자리 모름 ' + id); if (exs.indexOf(st.chars[id].ex) < 0) rep.errors.push(l.id + ' 표정 모름 ' + id + ' ' + st.chars[id].ex); if (!S.speakers[id]) rep.errors.push(l.id + ' 인물 모름 ' + id); }
        var seen = {}; for (id in st.chars) { var p = st.chars[id].pos; if (seen[p]) rep.warns.push(l.id + ' 같은 자리에 두 인물: ' + seen[p] + '·' + id + ' @' + p); seen[p] = id; }
        if (l.k === 'd') { if (!S.speakers[l.s]) rep.errors.push(l.id + ' 화자 모름 ' + l.s); else if (!st.chars[l.s]) rep.warns.push(l.id + ' 말하는 인물이 무대에 없음: ' + l.s); else if (!st.cg) { var e2 = charEls[l.s]; if (!e2 || !e2.classList.contains('speak')) rep.errors.push(l.id + ' 화자 강조 안 됨 ' + l.s); for (var o2 in charEls) if (o2 !== l.s && !charEls[o2].classList.contains('dim')) rep.errors.push(l.id + ' 다른 인물이 밝음 ' + o2); } }
        else for (var o3 in charEls) if (st.chars[o3] && (charEls[o3].classList.contains('speak') || charEls[o3].classList.contains('talk'))) rep.errors.push(l.id + ' 서술인데 입이 움직임 ' + o3);
        if (st.cg) { var k = st.cg + '#' + st.cgs; if (!rep.cg[k]) { var dg = DG[st.cg]; rep.cg[k] = !dg ? '없음' : (dg.states && dg.states.indexOf(st.cgs) < 0 ? '상태 없음' : (/<svg/.test(diagramSvg(st.cg, st.cgs) || '') ? 'ok' : '그리기 실패')); if (rep.cg[k] !== 'ok') rep.warns.push(l.id + ' 도식 ' + k + ' ' + rep.cg[k]); } }
        if (d.sim && !hasSim(d.sim)) rep.warns.push(l.id + ' 직접 해 보기 없음 ' + d.sim);
        if (d.unlock && CX) d.unlock.forEach(function (u) { if (!CXMAP[u]) rep.errors.push(l.id + ' 도감 항목 없음 ' + u); });
        if (d.end && ['credits', 'title'].indexOf(d.end) < 0) rep.errors.push(l.id + ' end 모름');
      }
    }
  } finally { AUD.bgm = bgmReal; testing = false; var o = JSON.parse(keep); for (var kk in o) store[kk] = o[kk]; set = store.settings; }
  var vms = (READY.audio && READY.audio.voice && READY.audio.voice.ms) || {}; rep.voice = 0; for (var vid in vms) { rep.voice++; if (!LINE[vid]) rep.errors.push('목소리 파일의 줄 번호가 대사에 없음 ' + vid); else if (!(vms[vid] > 150)) rep.errors.push('목소리 길이 이상 ' + vid + ' ' + vms[vid]); }
  rep.total = (S.meta.counts || {}).total; if (rep.total !== rep.lines) rep.errors.push('줄 수 다름 ' + rep.lines + ' / ' + rep.total);
  delete rep.ids; showTitle(); return rep;
}
/* 실제 진행 길(advance)로 첫 줄부터 타이틀 복귀까지 넘겨 본다 */
function playThrough(cb) {
  var keep = JSON.stringify(store), seen = {}, order = [], n = 0, errs = [], guard = 0, sfxReal = AUD.sfx; testing = true; AUD.sfx = function () {};
  var realShow = showLine; showLine = function (li, o) { realShow(li, o); var l = curLine(); if (l) { if (!seen[l.id]) order.push(l.id); seen[l.id] = 1; n++; } };
  var done = function () { showLine = realShow; AUD.sfx = sfxReal; testing = false; var o = JSON.parse(keep); for (var k in o) store[k] = o[k]; set = store.settings; saveStore(); var miss = Object.keys(LINE).filter(function (id) { return !seen[id]; }); cb({ shown: n, distinct: order.length, total: Object.keys(LINE).length, missing: miss, first: order[0], last: order[order.length - 1], errors: errs, backToTitle: mode === 'title' }); };
  set.textSpeed = 3; log = []; hideTitle(); bgCur = ''; enterScene(0, 0, { restore: true });
  var tick = function () { if (mode === 'title' || guard++ > 3000) { done(); return; } try { if (!busy) advance(); } catch (e) { errs.push((curLine() || {}).id + ' ' + e.message); } setTimeout(tick, busy ? 30 : 0); };
  setTimeout(tick, 30);
}

/* ── 시작 ── */
function init() {
  loadStore(); set = store.settings; bgLayers = $('bg').children; pfx = new ART.Particles($('pfx')); titlePfx = new ART.Particles($('titlePfx'));
  layout(); bind(); AUD.setVol({ bgm: set.bgm, sfx: set.sfx, voice: set.voice }); showTitle(); syncHud();
  if (!storageOK) setTimeout(storageWarn, 800);
  /* claude.ai 게시 화면: 새 판이 올라와 화면이 다시 열릴 때 진행(자동 저장·읽은 줄)을 넘겨받는다 — 저장소가 막힌 화면 대비 */
  try { var hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(function () { return { store: store }; });
    if (hot && hot.ready) hot.ready(function (d) { try { var o = d && d.store, mine = latestSave(); if (!o || !o.settings || !o.auto || (mine && mine.t >= o.auto.t)) return; for (var k in o) if (k !== 'settings') store[k] = o[k]; for (var k2 in o.settings) set[k2] = o.settings[k2]; saveStore(); if (mode === 'title') $('btnContinue').disabled = !latestSave(); } catch (e) {} }); } catch (e) {}
  window.__electron = { finish: function () { finishTyping(); }, st: st, store: store, SC: SC, LINE: LINE, advance: advance, goTo: goTo, goLine: function (id, o) { var p = LINE[id]; if (p) goTo(p.gi, p.li, o || { restore: true }); return !!p; }, selfTest: selfTest, playThrough: playThrough, voice: function () { var v = AUD.voiceState ? AUD.voiceState() : {}; v.line = vo.id; v.busy = vo.busy; return v; }, toggleAuto: toggleAuto, toggleSkip: toggleSkip, openSim: openSim, openCodex: openCodex, mode: function () { return mode; }, info: function () { var l = curLine(); return { mode: mode, line: l && l.id, k: l && l.k, speaker: l && l.s, bg: st.bg.join('/'), bgm: st.bgm, pfx: st.pfx, chars: JSON.parse(JSON.stringify(st.chars)), cg: st.cg ? st.cg + '#' + st.cgs : null, sim: st.sim, typing: typing, auto: autoOn, skip: skipOn, busy: busy, portrait: portrait, storageOK: storageOK }; } };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
