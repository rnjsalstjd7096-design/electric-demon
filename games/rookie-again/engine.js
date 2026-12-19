/* 비주얼 노벨 엔진 — 「감전사한 전기쟁이는 신입부터 다시 한다」 */
(function () {
  'use strict';
  var C = window.CONFIG, CH = window.CHARS, BG = window.BGS, NT = window.NOTES;
  var AU = window.GameAudio || { init: function () {}, play: function () {}, sfx: function () {}, amb: function () {}, setMuted: function () {}, isMuted: function () { return true; }, current: function () { return 'off'; }, currentAmb: function () { return 'off'; } };
  var EPS = (window.EPISODES || []).slice().sort(function (a, b) { return a.n - b.n; });
  var SAVE_KEY = 'jgj_vn_save_v2';
  var $ = function (id) { return document.getElementById(id); };
  var OUTFIT_PARENT = { arc: 'elec', elec: 'site', rain: 'site', site: 'base', base: null };
  var EXPR_KO = { angry: '화남', sad: '실망', happy: '기쁨' };
  var QUIZ_TOTAL = 0;
  EPS.forEach(function (e) { e.lines.forEach(function (l) { if (l && l.quiz) QUIZ_TOTAL++; }); });

  var state = freshState();
  var cur = null, labels = {};
  var typing = null, fullText = '', auto = false, autoTimer = null, busy = false;
  var log = [], sprToken = 0;

  function freshState() {
    return { ep: 0, idx: 0, stats: {}, notes: [], unlocked: 1, bg: null, spr: null, sprE: null,
             outfit: null, bgm: 'off', amb: 'off', quiz: { ok: 0, done: {} }, started: false };
  }

  /* ---------- 저장 ---------- */
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) {}
    return null;
  }
  function restore(s) {
    state = Object.assign(freshState(), s);
    if (!state.quiz || !state.quiz.done) state.quiz = { ok: 0, done: {} };
  }

  /* ---------- 문자열 ---------- */
  function fill(t) { return String(t).replace(/\{H\}/g, C.heroFull).replace(/\{ha\}/g, C.heroCall || C.hero).replace(/\{h\}/g, C.hero); }
  function parse(l) {
    if (typeof l !== 'string') return l;
    var i = l.indexOf(':');
    if (i < 0) { var w = l.trim(), o = {}; o[w] = 1; return o; }
    var k = l.slice(0, i).trim(), v = l.slice(i + 1).trim();
    switch (k) {
      case 'bg': return { bg: v };
      case 'n': return { n: v };
      case 'm': return { m: v };
      case 'p': return { p: v };
      case 'card': return { card: v };
      case 'label': return { label: v };
      case 'go': return { go: v };
      case 'note': return { note: v };
      case 'bgm': return { bgm: v };
      case 'sfx': return { sfx: v };
      case 'amb': return { amb: v };
      case 'outfit': return { outfit: v };
      case 'v': var j = v.indexOf(':'); return { v: v.slice(0, j).trim(), t: v.slice(j + 1).trim() };
    }
    var parts = k.split('/');
    if (CH[parts[0]]) return { s: parts[0], e: parts[1] || null, t: v };
    return { n: l };
  }

  /* ---------- 이미지 ---------- */
  var probeCache = {};
  function probe(url) { if (window.VN_HAVE && !window.VN_HAVE[url]) return Promise.resolve(false);
    if (!probeCache[url]) probeCache[url] = new Promise(function (res) {
      var im = new Image(); im.onload = function () { res(true); }; im.onerror = function () { res(false); }; im.src = url;
    });
    return probeCache[url];
  }
  function firstOf(list, i) {
    i = i || 0;
    if (i >= list.length) return Promise.resolve(null);
    return probe(list[i]).then(function (ok) { return ok ? list[i] : firstOf(list, i + 1); });
  }

  function setBg(key) {
    state.bg = key; state.outfit = null;
    var b = BG[key] || BG.black, el = $('bg');
    el.style.background = b.g;
    var img = $('bgImg'); img.hidden = true;
    var url = C.imgDir + 'bg_' + (b.img || key) + (C.bgExt || C.ext);
    img.style.filter = b.filter || '';
    probe(url).then(function (ok) { if (ok && state.bg === key) { img.src = url; img.hidden = false; } });
    var loc = $('loc');
    if (b.label) { loc.textContent = b.label; loc.hidden = false; loc.classList.remove('in'); void loc.offsetWidth; loc.classList.add('in'); }
    else loc.hidden = true;
  }

  function outfitFor(key) {
    var o = state.outfit || ((BG[state.bg] || {}).outfit) || 'base';
    if ((o === 'elec' || o === 'arc') && !CH[key].worker) o = 'site';
    return o;
  }
  function candidates(key, expr, o) {
    var list = [], c = o;
    while (c) {
      if (c === 'base') { if (expr) list.push(key + '_' + expr); list.push(key); }
      else { if (expr) list.push(key + '_' + c + '_' + expr); list.push(key + '_' + c); }
      c = OUTFIT_PARENT[c];
    }
    if (o === 'base') { if (expr) list.push(key + '_site_' + expr); list.push(key + '_site'); }
    return list.map(function (n) { return C.imgDir + 'char_' + n + C.ext; });
  }

  function showChar(key, expr) {
    var wrap = $('spr');
    if (!key) { wrap.classList.remove('on'); state.spr = null; state.sprE = null; return; }
    var o = outfitFor(key);
    var sig = key + '|' + (expr || '') + '|' + o;
    wrap.classList.remove('dim');
    state.spr = key; state.sprE = expr;
    if (wrap.dataset.sig === sig && wrap.classList.contains('on')) return;
    var changePerson = wrap.dataset.key !== key;
    wrap.dataset.sig = sig; wrap.dataset.key = key;
    var c = CH[key], img = $('sprImg'), sil = $('sil');
    sil.style.setProperty('--tone', c.color);
    sil.className = 'out-' + o + ' ex-' + (expr || 'n');
    $('silName').textContent = c.name;
    $('silRole').textContent = c.role + (expr ? ' · ' + EXPR_KO[expr] : '');
    if (changePerson) wrap.classList.remove('on');
    var tok = ++sprToken;
    firstOf(candidates(key, expr, o)).then(function (url) {
      if (tok !== sprToken) return;
      if (url) { img.onload = function () { wrap.classList.toggle('bust', img.naturalWidth / img.naturalHeight > 0.45); }; img.src = url; img.hidden = false; sil.hidden = true; }
      else { img.hidden = true; sil.hidden = false; }
      requestAnimationFrame(function () { wrap.classList.add('on'); });
      if (!changePerson) { wrap.classList.remove('pop'); void wrap.offsetWidth; wrap.classList.add('pop'); }
    });
  }
  function dimChar() { $('spr').classList.add('dim'); }

  /* ---------- 대사 ---------- */
  function say(kind, name, text) {
    var box = $('box'), np = $('name'), tx = $('text');
    box.className = 'box ' + kind;
    if (name) { np.textContent = name; np.hidden = false; } else np.hidden = true;
    fullText = fill(text);
    log.push({ name: name || '', text: fullText, kind: kind });
    if (log.length > 300) log.shift();
    tx.textContent = ''; $('next').hidden = true;
    var i = 0; clearInterval(typing);
    typing = setInterval(function () { i++; tx.textContent = fullText.slice(0, i); if (i >= fullText.length) finishTyping(); }, C.textSpeed);
  }
  function finishTyping() {
    clearInterval(typing); typing = null;
    $('text').textContent = fullText; $('next').hidden = false;
    if (auto) { clearTimeout(autoTimer); autoTimer = setTimeout(advance, 900 + fullText.length * 35); }
  }

  /* ---------- 진행 ---------- */
  function buildLabels(ep) {
    labels = {};
    ep.lines.forEach(function (l, i) { var c = parse(l); if (c.label) labels[c.label] = i; });
  }
  function startEpisode(n, keepStats) {
    var ep = EPS.filter(function (e) { return e.n === n; })[0];
    if (!ep) return;
    cur = ep; buildLabels(ep);
    state.ep = n; state.idx = 0; state.started = true;
    if (!keepStats && n === 1) { state.stats = {}; state.quiz = { ok: 0, done: {} }; }
    showChar(null);
    $('epTag').textContent = '제' + n + '화';
    hideAll(); $('stage').hidden = false;
    epCard(ep, function () { step(); });
  }

  function resumeEpisode() {
    var ep = EPS.filter(function (e) { return e.n === state.ep; })[0];
    if (!ep) { startEpisode(1); return; }
    cur = ep; buildLabels(ep);
    hideAll(); $('stage').hidden = false;
    $('epTag').textContent = '제' + ep.n + '화';
    var keepOutfit = state.outfit;
    setBg(state.bg || 'black'); state.outfit = keepOutfit;
    AU.play(state.bgm || 'off'); AU.amb(state.amb || 'off');
    var back = state.idx - 1;
    while (back > 0) {
      var c = parse(cur.lines[back]);
      if (c.n || c.m || c.p || c.s || c.v || c.choice || c.card || c.quiz || c.tip) break;
      back--;
    }
    state.idx = Math.max(0, back);
    step();
  }

  function jump(label) {
    if (labels[label] === undefined) { console.warn('label 없음:', label); return; }
    state.idx = labels[label] + 1;
  }
  function check(cond) { return (state.stats[cond[0]] || 0) >= cond[1]; }
  function applyFx(fx) { Object.keys(fx).forEach(function (k) { state.stats[k] = (state.stats[k] || 0) + fx[k]; }); }

  function step() {
    busy = false;
    while (true) {
      var raw = cur.lines[state.idx];
      if (raw === undefined) { endEpisode(); return; }
      var c = parse(raw);
      var at = state.idx;
      state.idx++;
      if (c.label) continue;
      if (c['if']) { if (check(c['if'])) jump(c.go); else if (c['else']) jump(c['else']); continue; }
      if (c.go) { jump(c.go); continue; }
      if (c.fx) { applyFx(c.fx); continue; }
      if (c.note) { unlockNote(c.note); continue; }
      if (c.bg) { setBg(c.bg); showChar(null); continue; }
      if (c.outfit) { state.outfit = c.outfit === 'auto' ? null : c.outfit; continue; }
      if (c.bgm) { state.bgm = c.bgm; AU.play(c.bgm); continue; }
      if (c.amb) { state.amb = c.amb; AU.amb(c.amb); continue; }
      if (c.sfx) { AU.sfx(c.sfx); continue; }
      if (c.clear) { showChar(null); continue; }
      if (c.flash) { fx('flash'); continue; }
      if (c.shake) { fx('shake'); continue; }
      if (c.end) { endEpisode(); return; }
      save();
      if (c.card) { showCard(fill(c.card)); return; }
      if (c.tip) { showTip(c.tip); return; }
      if (c.quiz) { showQuiz(c.quiz, cur.n + '-' + at); return; }
      if (c.rewind) { doRewind(c); return; }
      if (c.choice) { showChoice(c); return; }
      if (c.s) { showChar(c.s, c.e); say('talk', CH[c.s].name, c.t); return; }
      if (c.v) { showChar(null); say('voice', c.v, c.t); return; }
      if (c.p) { dimChar(); say('hero', C.heroFull, c.p); return; }
      if (c.m) { dimChar(); say('mono', '', c.m); return; }
      if (c.n) { dimChar(); say('narr', '', c.n); return; }
    }
  }

  function overlayOpen() {
    return !$('choices').hidden || !$('card').hidden || !$('quiz').hidden || !$('tip').hidden || !$('panel').hidden;
  }
  function advance() {
    clearTimeout(autoTimer);
    if (busy || overlayOpen()) return;
    if (typing) { finishTyping(); return; }
    step();
  }

  /* ---------- 연출 ---------- */
  function fx(kind) {
    if (kind === 'flash') { var f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
    else { var g = $('game'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); }
  }
  function showCard(text) {
    var c = $('card');
    $('cardText').textContent = text;
    c.hidden = false; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
    log.push({ name: '', text: text, kind: 'card' });
    c.onclick = function () { c.hidden = true; step(); };
  }
  function showTip(tp) {
    var c = $('tip');
    $('tipT').textContent = fill(tp.t); $('tipB').textContent = fill(tp.b);
    c.hidden = false; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
    log.push({ name: '현장 상식', text: fill(tp.t) + '\n' + fill(tp.b), kind: 'card' });
    c.onclick = function () { c.hidden = true; step(); };
  }
  function showQuiz(q, id) {
    var box = $('quiz'), opts = $('qOpts'), res = $('qRes');
    $('qText').textContent = fill(q.q);
    $('qCount').textContent = '맞힌 문제 ' + state.quiz.ok + ' / ' + QUIZ_TOTAL;
    opts.innerHTML = ''; res.hidden = true;
    var answered = false;
    q.o.forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = fill(t);
      b.onclick = function (ev) {
        ev.stopPropagation(); if (answered) return; answered = true;
        var ok = i === q.a;
        Array.prototype.forEach.call(opts.children, function (x, k) {
          x.disabled = true;
          if (k === q.a) x.classList.add('right'); else if (k === i) x.classList.add('wrong');
        });
        if (!state.quiz.done[id]) { state.quiz.done[id] = ok ? 1 : -1; if (ok) state.quiz.ok++; }
        $('qMark').textContent = ok ? '정답' : '오답 · 정답은 ' + (q.a + 1) + '번';
        $('qMark').className = ok ? 'ok' : 'no';
        $('qExp').textContent = fill(q.e);
        res.hidden = false; AU.sfx(ok ? 'beep' : 'clack');
        log.push({ name: '현장 퀴즈', text: fill(q.q) + '\n→ ' + fill(q.o[q.a]), kind: 'pick' });
        save();
      };
      opts.appendChild(b);
    });
    box.hidden = false; box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    $('qNext').onclick = function (ev) { ev.stopPropagation(); box.hidden = true; step(); };
  }
  function epCard(ep, done) {
    var c = $('epCard');
    $('epNum').textContent = '제' + ep.n + '화';
    $('epTitle').textContent = ep.title; $('epSub').textContent = ep.sub || '';
    c.hidden = false; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
    busy = true;
    c.onclick = function () { c.hidden = true; busy = false; done(); };
  }
  function showChoice(c) {
    var box = $('choices'); box.innerHTML = '';
    if (c.q) { var q = document.createElement('p'); q.className = 'q'; q.textContent = fill(c.q); box.appendChild(q); }
    c.choice.forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = fill(o.t);
      b.onclick = function (ev) {
        ev.stopPropagation(); box.hidden = true;
        log.push({ name: '선택', text: fill(o.t), kind: 'pick' });
        if (o.fx) applyFx(o.fx);
        if (o.go) jump(o.go);
        save(); step();
      };
      box.appendChild(b);
    });
    box.hidden = false; $('next').hidden = true;
  }
  function doRewind(c) {
    var r = $('rewind');
    $('rewindText').textContent = fill(c.t || '아니. 이건 아니다.');
    r.hidden = false; r.classList.remove('go'); void r.offsetWidth; r.classList.add('go');
    busy = true;
    log.push({ name: '', text: '— 되감기 —', kind: 'card' });
    var prev = state.bgm; AU.play('hum');
    setTimeout(function () { r.hidden = true; busy = false; AU.play(prev); jump(c.rewind); step(); }, 2800);
  }
  function unlockNote(id) {
    if (!NT[id]) return;
    if (state.notes.indexOf(id) < 0) {
      state.notes.push(id);
      var t = $('toast');
      t.textContent = '현장 노트 추가 · ' + NT[id].t;
      t.hidden = false; t.classList.remove('go'); void t.offsetWidth; t.classList.add('go');
      clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 2800);
    }
  }
  function endEpisode() {
    var n = cur.n, last = EPS[EPS.length - 1].n;
    if (n < last) state.unlocked = Math.max(state.unlocked, n + 1);
    state.idx = 0; state.ep = n < last ? n + 1 : n; state.bg = null; state.spr = null; state.outfit = null;
    if (n >= last) state.done = true;
    save();
    AU.amb('off');
    var e = $('epEnd');
    $('endTitle').textContent = '제' + n + '화 「' + cur.title + '」 끝';
    $('endQuiz').textContent = '현장 퀴즈 ' + state.quiz.ok + ' / ' + QUIZ_TOTAL + ' · 현장 노트 ' + state.notes.length + ' / ' + Object.keys(NT).length;
    $('endNext').hidden = n >= last; $('endFin').hidden = n < last;
    e.hidden = false;
    $('endNext').onclick = function () { e.hidden = true; startEpisode(n + 1); };
    $('endTitleBtn').onclick = function () { e.hidden = true; toTitle(); };
  }

  /* ---------- 패널 ---------- */
  function hideAll() {
    ['title', 'epEnd', 'panel', 'choices', 'card', 'epCard', 'rewind', 'quiz', 'tip'].forEach(function (id) { $(id).hidden = true; });
  }
  function openPanel(kind) {
    var p = $('panel'), body = $('panelBody'), h = $('panelHead');
    body.innerHTML = '';
    if (kind === 'log') {
      h.textContent = '대사 기록';
      log.slice(-150).forEach(function (l) {
        var d = document.createElement('div'); d.className = 'lg ' + l.kind;
        if (l.name) { var s = document.createElement('b'); s.textContent = l.name; d.appendChild(s); }
        var t = document.createElement('span'); t.textContent = l.text; d.appendChild(t);
        body.appendChild(d);
      });
      setTimeout(function () { body.scrollTop = body.scrollHeight; }, 0);
    } else if (kind === 'notes') {
      h.textContent = '현장 노트 ' + state.notes.length + ' / ' + Object.keys(NT).length;
      Object.keys(NT).forEach(function (id) {
        var has = state.notes.indexOf(id) >= 0;
        var d = document.createElement('details'); d.className = 'nt' + (has ? '' : ' locked');
        var s = document.createElement('summary'); s.textContent = has ? NT[id].t : '아직 기록하지 않은 노트';
        d.appendChild(s);
        if (has) { var pp = document.createElement('p'); pp.textContent = NT[id].b; d.appendChild(pp); }
        body.appendChild(d);
      });
    } else if (kind === 'eps') {
      h.textContent = '에피소드';
      EPS.forEach(function (ep) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'epbtn';
        var open = ep.n <= state.unlocked; b.disabled = !open;
        b.innerHTML = '<span class="no"></span><span class="tt"></span><span class="ss"></span>';
        b.querySelector('.no').textContent = String(ep.n).padStart(2, '0');
        b.querySelector('.tt').textContent = open ? ep.title : '잠김';
        b.querySelector('.ss').textContent = open ? (ep.sub || '') : '이전 화를 끝내면 열립니다';
        b.onclick = function () { p.hidden = true; AU.init(); startEpisode(ep.n, true); };
        body.appendChild(b);
      });
    } else if (kind === 'menu') {
      h.textContent = '메뉴';
      var rel = document.createElement('div'); rel.className = 'rel';
      [['park', '신뢰'], ['seoa', '호감'], ['chang', '우정']].forEach(function (r) {
        var v = Math.max(0, state.stats[r[0]] || 0);
        var row = document.createElement('div'); row.className = 'relrow';
        row.innerHTML = '<span class="rn"></span><span class="bar"><i></i></span><span class="rv"></span>';
        row.querySelector('.rn').textContent = CH[r[0]].name + ' ' + r[1];
        row.querySelector('i').style.width = Math.min(100, v * 11) + '%';
        row.querySelector('.rv').textContent = v;
        rel.appendChild(row);
      });
      var qz = document.createElement('div'); qz.className = 'relrow';
      qz.innerHTML = '<span class="rn">현장 퀴즈</span><span class="bar"><i></i></span><span class="rv"></span>';
      qz.querySelector('i').style.width = (QUIZ_TOTAL ? state.quiz.ok / QUIZ_TOTAL * 100 : 0) + '%';
      qz.querySelector('.rv').textContent = state.quiz.ok;
      rel.appendChild(qz);
      body.appendChild(rel);
      [['현장 노트', function () { openPanel('notes'); }],
       ['에피소드 선택', function () { openPanel('eps'); }],
       ['타이틀로', function () { p.hidden = true; toTitle(); }]].forEach(function (a) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mbtn'; b.textContent = a[0];
        b.onclick = a[1]; body.appendChild(b);
      });
    }
    p.hidden = false;
  }

  /* ---------- 소리 ---------- */
  function syncSound() {
    var m = AU.isMuted();
    ['tbSound', 'tSound'].forEach(function (id) {
      var b = $(id); if (!b) return;
      b.textContent = m ? '소리 끔' : '소리 켬';
      b.setAttribute('aria-pressed', m ? 'false' : 'true');
    });
  }
  function toggleSound(e) { if (e) e.stopPropagation(); AU.init(); AU.setMuted(!AU.isMuted()); syncSound(); }

  /* ---------- 타이틀 ---------- */
  function toTitle() {
    hideAll(); $('stage').hidden = true; $('title').hidden = false;
    state.bgm = 'dawn'; AU.play('dawn'); AU.amb('off');
    var s = load(); $('btnCont').hidden = !(s && s.started);
    var img = $('keyImg'), url = C.imgDir + 'title' + C.ext;
    img.hidden = true;
    probe(url).then(function (ok) { if (ok) { img.src = url; img.hidden = false; $('keyArt').classList.add('has-img'); } });
  }
  function newGame() {
    AU.init();
    var keep = load();
    state = freshState();
    if (keep) { state.notes = keep.notes || []; state.unlocked = keep.unlocked || 1; }
    startEpisode(1);
  }

  function arc() {
    var cv = $('arc'); if (!cv) return;
    var ctx = cv.getContext('2d');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function size() { cv.width = cv.clientWidth * 2; cv.height = cv.clientHeight * 2; }
    size(); window.addEventListener('resize', size);
    function bolt() {
      var w = cv.width, h = cv.height; ctx.clearRect(0, 0, w, h);
      if ($('title').hidden) return;
      var x = w * (0.25 + Math.random() * 0.5), y = 0;
      ctx.strokeStyle = 'rgba(160,210,255,0.85)'; ctx.lineWidth = 3; ctx.shadowColor = '#8fd0ff'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.moveTo(x, y);
      while (y < h * 0.55) { x += (Math.random() - 0.5) * 60; y += 20 + Math.random() * 40; ctx.lineTo(x, y); }
      ctx.stroke();
      setTimeout(function () { ctx.clearRect(0, 0, w, h); }, 90);
    }
    if (!reduce) (function loop() { bolt(); setTimeout(loop, 2400 + Math.random() * 3600); })();
  }

  function bind() {
    $('stageTap').addEventListener('click', advance);
    $('box').addEventListener('click', advance);
    document.addEventListener('keydown', function (e) {
      if ($('stage').hidden || !$('panel').hidden) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); }
    });
    $('title').addEventListener('pointerdown', function () { AU.init(); AU.play(state.bgm === 'off' ? 'dawn' : 'dawn'); }, { once: false });
    $('btnNew').onclick = newGame;
    $('btnCont').onclick = function () { AU.init(); var s = load(); if (!s) return newGame(); restore(s); resumeEpisode(); };
    $('btnEps').onclick = function () { var s = load(); if (s) restore(s); openPanel('eps'); };
    $('btnNotes').onclick = function () { var s = load(); if (s) restore(s); openPanel('notes'); };
    $('tbLog').onclick = function (e) { e.stopPropagation(); openPanel('log'); };
    $('tbNote').onclick = function (e) { e.stopPropagation(); openPanel('notes'); };
    $('tbMenu').onclick = function (e) { e.stopPropagation(); openPanel('menu'); };
    $('tbSound').onclick = toggleSound;
    $('tSound').onclick = toggleSound;
    $('tbAuto').onclick = function (e) {
      e.stopPropagation(); auto = !auto;
      $('tbAuto').setAttribute('aria-pressed', auto ? 'true' : 'false');
      if (auto && !typing && !overlayOpen()) autoTimer = setTimeout(advance, 600);
    };
    $('panelClose').onclick = function () { $('panel').hidden = true; };
    document.addEventListener('visibilitychange', function () { if (!document.hidden) AU.init(); });
    syncSound();
  }

  function start(data) {
    bind(); arc();
    if (data && data.state && data.state.started && data.inGame) { restore(data.state); resumeEpisode(); }
    else toTitle();
  }
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return { state: state, inGame: !$('stage').hidden }; });
  if (hot && hot.ready) hot.ready(start);
  else start((hot && hot.data) || {});
})();
