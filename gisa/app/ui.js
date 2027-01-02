// 화면. 상태가 바뀌면 현재 탭을 통째로 다시 그린다(작은 앱이라 이게 제일 단순하고 안전함).
(function (G) {
  'use strict';
  const P = G.progress;
  // 과목 → 그룹 순서(개념 데이터에 나온 순서 그대로)
  function groupsOf(subjectId) {
    const out = [];
    G.concepts.forEach((c) => {
      if ((subjectId === 'all' || c.subject === subjectId) && !out.some((g) => g.subject === c.subject && g.name === c.group))
        out.push({ subject: c.subject, name: c.group });
    });
    return out;
  }
  const subjectName = (id) => (G.subjects.find((s) => s.id === id) || {}).short || id;
  const NUMS = ['1', '2', '3', '4'];

  let S = G.store.load();
  const view = {
    tab: 'practice',
    q: null,
    answered: false,
    chosen: -1,
    hint: 0,
    analogy: false,
    event: null,
    unlocked: [],
    mode: 'normal', // normal | review | basics
    reviewQueue: [],
    basics: null, // { focus, from }
    backupOut: '',
    msg: {},
    resetArmed: false,
    lessonId: null,
    exampleKey: null,
    quiz: null,
    drill: null, // { cid, pid|null } 포인트 반복 중
    kg: null, // 기출 반복 중: { filter, q, answered, chosen }
    unitSubject: 'circuit',
    unitCid: null,
    restTopic: null,
    ulogOpen: false,
    ulogItems: {},
    exSeeds: {},
    exOpen: {},
    ptOpen: {}, // 익숙해져서 접어 둔 포인트 중 사용자가 펼친 것
    scrollMemo: {}, // 읽던 단락·레슨의 스크롤 위치(문제를 풀고 돌아오면 거기로)
  };
  const ptKey = (p) => (p.kind === 'static' ? 's:' + p.ref : p.ref);

  // ───────── 도우미 ─────────
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (let i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) return c.forEach((x) => append(el, x));
    el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  const pct = (c, n) => (n ? Math.round((100 * c) / n) + '%' : '–');
  const concept = (id) => G.conceptMap[id];
  // 상단 바의 작은 동기화 표시(☁✓ 동기화됨, ☁… 진행 중, ☁! 문제)
  function paintSyncDot() {
    const dot = document.getElementById('sync-dot');
    if (!dot || !G.sync) return;
    const st = G.sync.status();
    const m = { ok: ['ok', ' ☁✓', '동기화됨'], syncing: ['', ' ☁…', '동기화 중'], error: ['bad', ' ☁!', st.message], readonly: ['bad', ' ☁!', st.message] }[st.state];
    dot.className = 'syncdot ' + (m ? m[0] : '');
    dot.textContent = m ? m[1] : '';
    dot.title = m ? m[2] : '';
  }

  // 기록이 바뀔 때마다: 변경 시각을 남기고(기기 간 합치기 기준), 로컬에 저장하고, 서버 동기화를 예약
  const save = () => {
    S.updatedAt = Math.max(Date.now(), S.updatedAt || 0);
    G.store.save(S);
    if (G.sync) G.sync.schedule();
  };

  let toastTimer = null;
  function toast(text) {
    let t = document.getElementById('toast');
    if (!t) {
      t = h('div', { id: 'toast', class: 'toast', role: 'status' });
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2600);
  }

  function applyTheme() {
    // 밝게/어둡게를 직접 정해 뒀으면 항상 그대로. "기기 설정 따라가기"일 때만, 따라가는 동안 상대 기기의 밝기를 보여 줌
    const own = S.settings.theme;
    const t = own === 'light' || own === 'dark' ? own : (typeof live !== 'undefined' && live.on && live.theme) || 'system';
    if (t === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
    const fs = Number(S.settings.fontScale);
    const scale = String(fs >= 0.7 && fs <= 1.5 ? fs : 1); // 글자 크기 배율(기기별 저장)
    document.documentElement.style.setProperty('--fs', scale);
    document.documentElement.style.setProperty('--fs-user', scale); // 질문 창만 켰을 때 여기에 곱해서 더 크게
    if (G.kigeum && G.kigeum.setRecent) G.kigeum.setRecent(!!S.settings.recentOnly, S.settings.recentYears); // "최신 기출만"(계정별 저장)
  }

  // "최신 기출만" 켜고 끄기(머리글 아이콘). 기출 문제 풀이·개념별 기출 수·빈출 별이 최근 N년 범위로 바뀐다.
  const RECENT_YEARS = [3, 5, 7];
  function recentLabel() {
    const r = G.kigeum && G.kigeum.getRecent ? G.kigeum.getRecent() : { years: 7, from: 0 };
    return '최근 ' + r.years + '년(' + r.from + '년~)';
  }
  function toggleRecent() {
    S.settings.recentOnly = !S.settings.recentOnly;
    if (RECENT_YEARS.indexOf(Number(S.settings.recentYears)) < 0) S.settings.recentYears = 7;
    save();
    applyTheme();
    const f = G.kigeum && G.kigeum.freq ? G.kigeum.freq() : null;
    toast(S.settings.recentOnly ? '최신 기출만 보기 켰어 · ' + recentLabel() + (f ? '' : ' (보관함에 이 범위 기출이 30문제 미만이라 개념은 가리지 않아)') : '최신 기출만 보기 껐어 · 전체 기출을 써');
    if (view.kg) kigeumNext();
    else if (S.settings.recentOnly && view.mode === 'normal' && view.q && !view.answered && view.q.conceptId && !recentConceptOk(view.q.conceptId)) nextQuestion(); // 지금 문제가 최근 기출에 안 나오는 유형이면 바로 바꿈
    render();
  }

  // ───────── 문제 고르기 ─────────
  // 연습에서 고르는 과목. 예전에 "기초 수학"을 골라 둔 기록은 "전체"로 본다.
  const practiceSubject = () => (S.settings.subject === 'base' ? 'all' : S.settings.subject);
  function inSubject(c) {
    const s = practiceSubject();
    return s === 'all' || c.subject === s;
  }
  function subjectReady() {
    const s = practiceSubject();
    return s === 'all' || (G.subjects.find((x) => x.id === s) || {}).ready;
  }
  // 자동으로 뽑는 연습 문제에는 기초 수학 개념을 넣지 않는다(레슨의 "문제 풀기"나 기초로 내려가기로는 여전히 풀 수 있음)
  function openConcepts() {
    const all = G.concepts.filter((c) => c.subject !== 'base' && inSubject(c) && P.isUnlocked(S, c.id)).map((c) => c.id);
    const recent = all.filter(recentConceptOk); // "최신 기출만" 켜짐: 그 범위 기출에 나온 개념만(없으면 전부)
    return recent.length ? recent : all;
  }
  // "최신 기출만"이 켜져 있으면 이 개념이 그 범위의 기출에 한 번이라도 나왔는지. 범위 기출이 부족하거나 기출 자료가 없는 과목(기술기준 등)이면 가리지 않는다.
  function recentConceptOk(cid) {
    const f = G.kigeum && G.kigeum.freq ? G.kigeum.freq() : null;
    const c = concept(cid);
    if (!f || !c || ['em', 'power', 'machine', 'circuit'].indexOf(c.subject) < 0) return true;
    return (f.c[cid] || 0) > 0;
  }
  function unlockedSet() {
    return G.concepts.filter((c) => P.isUnlocked(S, c.id)).map((c) => c.id);
  }

  function makeQuestion(cid) {
    const seed = G.rng.newSeed();
    const tpls = G.templatesFor(cid);
    const st = G.staticFor(cid);
    if (S.settings.mixStatic && st.length && Math.random() < 0.2) {
      return G.buildStatic(st[Math.floor(Math.random() * st.length)].id, seed);
    }
    return G.generate(tpls[Math.floor(Math.random() * tpls.length)].id, seed);
  }

  function resetCard() {
    view.answered = false;
    view.chosen = -1;
    view.hint = 0;
    view.calcAsk = false;
    view.analogy = false;
    view.event = null;
    view.unlocked = [];
    view.kgNext = null;
  }

  // 다음 문제로 넘어갈 때 계산기 화면과 메모판을 비워서 바로 쓰기 쉽게 한다(계산기 설정·메모리 값은 그대로).
  // 새로고침으로 앱이 다시 열릴 때는 비우지 않는다.
  let booting = true;
  function resetTools() {
    if (booting) return;
    if (G.calcDemo && G.calcDemo.active()) return; // 계산기 시연 중에는 시연이 알아서 관리
    try {
      if (G.calcUi && G.calcUi.calc) {
        G.calcUi.calc.press('AC');
        if (G.calcUi.paint) G.calcUi.paint();
        if (G.calcUi.save) G.calcUi.save();
      }
    } catch (e) {
      /* 계산기를 못 쓰는 상태면 건너뜀 */
    }
    if (G.pad && G.pad.clear) G.pad.clear();
  }

  function nextQuestion() {
    resetTools();
    resetCard();
    if (view.mode === 'review') {
      while (view.reviewQueue.length) {
        const key = view.reviewQueue.shift();
        try {
          view.q = G.fromKey(key);
          return;
        } catch (e) {
          delete S.reviews[key]; // 예전 버전에서 사라진 문제
          save();
        }
      }
      view.mode = 'normal';
      toast('오늘 복습 끝! 잘했어.');
    }
    if (view.mode === 'drill' && view.drill) {
      const pts = G.pointsFor(view.drill.cid);
      let pt = view.drill.pid ? pts.find((p) => ptKey(p) === view.drill.pid) : null;
      if (!pt && pts.length) {
        const todo = pts.filter((p) => !P.pointMastered(S, ptKey(p)));
        const pool = todo.length ? todo : pts;
        pt = pool[Math.floor(Math.random() * pool.length)];
      }
      if (pt) {
        view.q = G.questionForPoint(pt, G.rng.newSeed());
        return;
      }
      view.mode = 'normal';
    }
    let cid = null;
    if (view.mode === 'basics' && view.basics) cid = view.basics.focus;
    else if (view.mode === 'weak' && view.weak) cid = view.weak.cid;
    else if (S.settings.focus !== 'auto' && concept(S.settings.focus) && P.isUnlocked(S, S.settings.focus) && inSubject(concept(S.settings.focus)))
      cid = S.settings.focus;
    else {
      const ids = openConcepts();
      if (ids.length) cid = P.pickConcept(S, ids);
    }
    view.q = cid ? makeQuestion(cid) : null;
  }

  function loadKey(key) {
    resetCard();
    view.q = G.fromKey(key);
    view.mode = 'normal';
  }

  function answer(i) {
    if (view.answered || !view.q) return;
    const before = unlockedSet();
    view.answered = true;
    view.chosen = i;
    const ok = view.q.choices[i].correct;
    const pid = G.pointId ? G.pointId(view.q) : null;
    const wasMastered = pid ? P.pointMastered(S, pid) : false;
    view.event = P.record(S, view.q, ok);
    let masteredName = null;
    if (pid && !wasMastered && P.pointMastered(S, pid)) {
      const pt = G.pointsFor(view.q.conceptId || '').find((p) => ptKey(p) === pid);
      masteredName = pt ? pt.t : '';
    }
    const after = unlockedSet();
    view.unlocked = after.filter((id) => before.indexOf(id) === -1);
    view.kgNext = null;
    if (masteredName !== null && G.kigeum && KG().count() && KG().pool({ cid: view.q.conceptId }).length) view.kgNext = { cid: view.q.conceptId };
    save();
    render();
    const v = document.querySelector('.verdict');
    if (v && v.scrollIntoView) v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    // 익숙해졌으면 정답 표시 자리에서 작은 폭죽 (움직임 줄이기 설정이면 짧은 알림만)
    if (masteredName !== null && !(G.celebrate && G.celebrate.play('익숙해졌어!', masteredName, v))) toast('이 포인트는 이제 익숙해졌어!');
  }

  // 지금 읽고 있는 단락/레슨의 기억 키(목록 화면이면 null)
  function scrollKey() {
    if (view.tab === 'units' && view.unitCid) return 'unit:' + view.unitCid;
    if (view.tab === 'units' && view.restTopic) return 'rest:' + view.restTopic.s + ':' + (view.restTopic.id || 'all');
    if (view.tab === 'units') return 'ulist:' + view.unitSubject;
    if (view.tab === 'learn' && view.lessonId) return 'lesson:' + view.lessonId;
    if (view.tab === 'learn') return 'llist';
    return null;
  }
  // 목록에서 단락·레슨으로 들어갈 때 지금 자리를 기억하고, 돌아오면 그 자리로 간다
  function rememberScroll() {
    const k = scrollKey();
    if (k) view.scrollMemo[k] = window.scrollY;
  }
  function backScroll() {
    const k = scrollKey();
    window.scrollTo(0, (k && view.scrollMemo[k]) || 0);
  }

  function goTab(tab) {
    const leaving = scrollKey();
    if (leaving) view.scrollMemo[leaving] = window.scrollY;
    if (tab === 'learn' && view.tab === 'learn') view.lessonId = null;
    if (tab === 'units' && view.tab === 'units') { view.unitCid = null; view.restTopic = null; }
    if (tab !== 'settings') {
      view.tutorOpen = false;
      view.ulogOpen = false;
      view.ulogItems = {};
    }
    view.tab = tab;
    view.resetArmed = false;
    render();
    const back = scrollKey();
    window.scrollTo(0, (back && view.scrollMemo[back]) || 0);
  }

  // 처음(메인) 화면 = 배우기 첫 화면(검색창이 맨 위에 있음)
  function goHome() {
    if (G.wikiUi && G.wikiUi.isOpen()) G.wikiUi.close();
    view.search = '';
    view.lessonId = null;
    view.unitCid = null;
    view.restTopic = null;
    view.mode = view.mode === 'review' ? 'normal' : view.mode;
    view.tab = 'learn';
    view.resetArmed = false;
    render();
    window.scrollTo(0, 0);
  }

  // ───────── 기출 빈출 별(★) ─────────
  // 가져온 기출(2003~2022) 중 그 개념으로 이어진 문제가 과목 전체 문제의 몇 %인지로 등급을 매긴다.
  //  ★★★ 8% 이상(아주 자주) / ★★ 3.5% 이상(자주) / ★ 1.5% 이상(가끔) / 별 없음 = 기출에서 드문 편
  function kgStar(cid) {
    const f = (G.kigeum && G.kigeum.freq && G.kigeum.freq()) || G.kgFreq;
    const c = G.conceptMap[cid];
    if (!f || !c || f.c[cid] === undefined || !f.subjectTotal[c.subject]) return null;
    const n = f.c[cid];
    const pc = (100 * n) / f.subjectTotal[c.subject];
    const stars = pc >= 8 ? 3 : pc >= 3.5 ? 2 : pc >= 1.5 ? 1 : 0;
    return { stars, n, pct: Math.round(pc * 10) / 10 };
  }
  // 별 표시는 기본으로 숨기고, 과목별 단원의 체크 표시로 켜고 끈다(켠 상태는 이 브라우저에 기억)
  const starsOn = () => lsGet('gisa-show-stars') === true;
  function starBadge(cid) {
    if (!starsOn()) return null;
    const k = kgStar(cid);
    if (!k || !k.stars) return null;
    return h(
      'span',
      { class: 'kgstar s' + k.stars, 'data-stars': String(k.stars), title: '기출 빈출 ' + '★'.repeat(k.stars) + ' · 기출 ' + k.n + '문제(과목의 ' + k.pct + '%)', 'aria-label': '기출 빈출 등급 ' + k.stars + '/3' },
      '★'.repeat(k.stars)
    );
  }
  function starLegend() {
    const rf = G.kigeum && G.kigeum.freq ? G.kigeum.freq() : null;
    const f = rf || G.kgFreq;
    if (!f) return null;
    const on = starsOn();
    const toggle = h(
      'label',
      { class: 'star-toggle', id: 'kgstar-toggle' },
      h('input', { type: 'checkbox', id: 'kgstar-check', checked: on, onchange: (e) => { lsSet('gisa-show-stars', !!e.target.checked); render(); } }),
      ' ★ 기출 빈출 별 보기'
    );
    if (!on) return toggle;
    return h(
      'div',
      { class: 'star-wrap' },
      toggle,
      h(
      'p',
      { class: 'kgstar-legend muted small', id: 'kgstar-legend' },
      h('span', { class: 'kgstar s3' }, '★★★'), ' 아주 자주  ', h('span', { class: 'kgstar s2' }, '★★'), ' 자주  ', h('span', { class: 'kgstar s1' }, '★'), ' 가끔 — ' + (rf ? '최신 기출만 보기(' + recentLabel() + ')라서 ' : '') + '기출 ' + f.meta.total.toLocaleString() + '문제(' + f.meta.from + '~' + f.meta.to + '년, 글로 된 문제)에서 이 개념이 나온 비율 기준이야. 별이 없으면 기출에서 드문 편이고, 기술기준은 아직 기출 자료가 없어.'
      )
    );
  }

  // ───────── 개념 그림(도식·실물 일러스트) ─────────
  function conceptFigures(cid) {
    const figs = G.figuresFor ? G.figuresFor(cid) : [];
    if (!figs.length) return null;
    return h(
      'div',
      { class: 'cfigs', 'data-figs': cid },
      figs.map((f) => h('figure', { class: 'cfig', 'data-fig': f.id }, h('div', { class: 'cfig-art', html: G.figures.render(f) }), h('figcaption', null, h('strong', null, f.title), f.caption ? h('span', null, f.caption) : null)))
    );
  }

  // ───────── 보던 화면 기억 · 업데이트 알림 ─────────
  // 새 버전이 올라와서 페이지가 다시 열려도 보던 탭·레슨·단락·문제·스크롤 위치로 돌아오게 한다(이 브라우저 localStorage).
  const VIEW_KEY = 'gisa-view';
  const BUILD_KEY = 'gisa-build';
  const lsGet = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch (e) {
      return null;
    }
  };
  const lsSet = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* 저장소를 못 쓰는 환경이면 기억하지 않음 */
    }
  };
  let restoring = false;
  // 보던 화면을 계정(개인 문서)에도 저장: 브라우저 저장소가 비워져도 업데이트 뒤에 그 자리로 돌아오게
  let cloudTimer = null;
  let cloudLast = '';
  function cloudSaveView(rec) {
    if (!G.sync || !G.sync.userDoc || S.settings.syncOn === false) return;
    const doc = G.sync.userDoc('view');
    if (!doc) return;
    const body = JSON.stringify(Object.assign({}, rec, { t: 0, y: Math.round(rec.y / 50) * 50 }));
    if (body === cloudLast) return; // 바뀐 게 없으면 올리지 않음
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => {
      cloudLast = body;
      Promise.resolve()
        .then(() => doc.set(Object.assign({}, rec, { t: Date.now() })))
        .catch(() => (cloudLast = ''));
    }, 1500);
  }
  // ───────── 마지막으로 연 곳(기기가 바뀌어도 이어서) ─────────
  // 머리글의 "이어보기" 아이콘이 쓴다. 내가 직접 다른 화면으로 옮겼을 때만 계정 문서 'last' 에 적어서,
  // 새 기기가 열리며 자기 화면을 복원하는 것이 다른 기기의 기록을 덮어쓰지 않게 한다.
  const DEV_KEY = 'gisa-dev';
  function devInfo() {
    let d = lsGet(DEV_KEY);
    if (!d || !d.id) {
      const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
      const mobile = !!(navigator.userAgentData && navigator.userAgentData.mobile) || /Mobi|Android|iPhone/i.test(ua);
      d = { id: Math.random().toString(36).slice(2, 8), n: /iPad|Tablet/i.test(ua) ? '태블릿' : mobile ? '폰' : 'PC' };
      lsSet(DEV_KEY, d);
    }
    return d;
  }
  const TAB_NAME = { learn: '배우기', units: '과목별', today: '오늘의 전기', practice: '문제풀이', exam: '모의고사', review: '복습', stats: '기록', plan: '공부 시간', settings: '설정' };
  function pageLabel() {
    const t = TAB_NAME[view.tab] || '';
    if (view.tab === 'learn' && view.lessonId && G.lessonMap[view.lessonId]) return t + ' · ' + G.lessonMap[view.lessonId].title;
    if (view.tab === 'units' && view.unitCid && G.conceptMap[view.unitCid]) return t + ' · ' + G.conceptMap[view.unitCid].name;
    if (view.tab === 'units' && view.restTopic) return t + ' · 단락 없는 기출';
    if (view.tab === 'practice') {
      if (view.mode === 'kigeum') return '기출 CBT 반복';
      if (view.mode === 'drill' && view.drill && G.conceptMap[view.drill.cid]) return t + ' · ' + G.conceptMap[view.drill.cid].name + ' 반복';
      if (view.mode === 'review') return '복습 문제';
      if (view.q && G.conceptMap[view.q.conceptId]) return t + ' · ' + G.conceptMap[view.q.conceptId].name;
    }
    return t;
  }
  // 같은 "자리"인지 비교하는 열쇠(스크롤 위치·시각은 빼고)
  const pageKeyOf = (r) => JSON.stringify([r.tab, r.lessonId || null, r.unitCid || null, r.unitSubject || null, r.q || null, r.mode || null, r.kg && r.kg.id ? r.kg.id : null, r.rt ? r.rt.id || r.rt.s : null, r.drill ? r.drill.cid + ':' + (r.drill.pid || '') : null]);
  let bootKey = null; // 앱이 열릴 때 복원된 자리(이 자리에 그대로 있는 동안은 계정에 안 적음)
  let bootKeyPending = false;
  let moved = false;
  let lastTimer = null;
  let lastWritten = '';
  function cloudSaveLast(rec) {
    if (!G.sync || !G.sync.userDoc || S.settings.syncOn === false) return;
    const doc = G.sync.userDoc('last');
    if (!doc) return;
    const key = pageKeyOf(rec) + '|' + Math.round((rec.y || 0) / 200);
    if (key === lastWritten) return;
    clearTimeout(lastTimer);
    lastTimer = setTimeout(() => {
      lastWritten = key;
      const d = devInfo();
      Promise.resolve()
        .then(() => doc.set(Object.assign({}, rec, { t: Date.now(), dev: d.id, dn: d.n, lbl: pageLabel() })))
        .then(() => {
          resume.rec = null; // 내가 방금 적은 것이니, 다음에 다시 읽을 때 새로 가져온다
          paintResume();
        })
        .catch(() => (lastWritten = ''));
    }, 1500);
  }
  // 계정에 적힌 "마지막으로 연 곳"(다른 기기가 적었을 수도 있음)을 읽어 두고, 머리글 아이콘에 표시한다
  const resume = { rec: null, busy: false };
  const nowRec = () => ({ tab: view.tab, lessonId: view.lessonId, unitCid: view.unitCid, unitSubject: view.unitSubject, q: view.tab === 'practice' && view.q ? view.q.key : null, mode: view.tab === 'practice' ? view.mode : null, kg: view.tab === 'practice' && view.mode === 'kigeum' && view.kg && view.kg.q ? { id: view.kg.q.id } : null, rt: view.tab === 'units' && !view.unitCid ? view.restTopic : null, drill: view.mode === 'drill' ? view.drill : null });
  const resumeNew = () => !!(resume.rec && resume.rec.dev !== devInfo().id && pageKeyOf(resume.rec) !== pageKeyOf(nowRec()));
  function paintResume() {
    const b = document.getElementById('resume-btn');
    if (!b) return;
    const r = resume.rec;
    b.classList.toggle('has-new', resumeNew());
    b.title = r && r.lbl ? '이어보기: ' + r.lbl + (r.dn ? ' (' + r.dn + '에서 마지막으로 연 곳)' : '') : '마지막으로 열어 본 곳으로 이어보기';
    b.setAttribute('aria-label', b.title);
  }
  async function refreshResume() {
    if (resume.busy || !G.sync || !G.sync.peek || S.settings.syncOn === false) return null;
    resume.busy = true;
    try {
      const r = await G.sync.peek('last', 2500);
      if (r && typeof r === 'object' && r.tab) resume.rec = r;
    } finally {
      resume.busy = false;
    }
    paintResume();
    return resume.rec;
  }
  // 그 자리로 옮기기(앱이 열릴 때 보던 화면을 되살리는 것과 같은 방식)
  function jumpTo(rec, opts) {
    const asLive = !!(opts && opts.live);
    const go = () => {
      if (asLive) liveApplying = true;
      restoring = true;
      Object.assign(view, { lessonId: null, unitCid: null, restTopic: null, mode: 'normal', drill: null, kg: null, basics: null, resetArmed: false, ulogOpen: false, ulogItems: {} });
      const back = restoreView(rec);
      if (back && back.kg && back.kg.id && KG() && KG().get(back.kg.id)) {
        const q = KG().get(back.kg.id);
        view.mode = 'kigeum';
        view.kg = { filter: Object.assign({ s: 0, cid: null, from: 0 }, back.kg.f || {}), q, answered: !!back.kg.a, chosen: typeof back.kg.c === 'number' ? back.kg.c : -1, expl: null };
        if (view.kg.answered) kgxPeek(q);
      } else if (view.tab === 'practice' && !view.q) nextQuestion();
      if (asLive) liveExam(rec); // 모의고사 화면도 상대와 같게
      if (asLive && view.tab === 'practice' && view.mode !== 'kigeum' && view.q && rec.ans != null) {
        view.answered = true; // 다른 기기가 이미 고른 답을 그대로 보여 줌(여기서 정답으로 세지는 않음)
        view.chosen = rec.ans;
      }
      render();
      restoring = false;
      window.scrollTo(0, (back && back.y) || 0);
      if (back && back.y) setTimeout(() => window.scrollTo(0, back.y), 60);
      rememberView();
      if (asLive) liveApplying = false;
    };
    if (((rec.kg && rec.kg.id) || rec.rt) && G.kigeum) G.kigeum.load().then(go, go);
    else go();
  }
  async function resumeLast() {
    if (S.settings.syncOn === false) return toast('계정 동기화가 꺼져 있어서 이어보기를 쓸 수 없어. 설정에서 켜 줘.');
    const r = await refreshResume();
    if (!r) return toast('아직 마지막으로 연 곳 기록이 없어. 몇 군데 열어 보면 기록되고, 다른 기기에서도 이어져.');
    if (pageKeyOf(r) === pageKeyOf(nowRec())) return toast('지금 있는 곳이 마지막으로 연 곳이야' + (r.lbl ? ' · ' + r.lbl : ''));
    jumpTo(r);
    toast('이어서 볼게 · ' + (r.lbl || '마지막으로 연 곳') + (r.dn && r.dev !== devInfo().id ? ' (' + r.dn + '에서 연 곳)' : ''));
  }

  // ───────── 다른 기기 따라가기(라이브) ─────────
  // 학습 화면이 바뀔 때마다(탭·개념·문제·정답 고르기) 그 자리를 계정 문서 'live' 에 적고,
  // "따라가기"를 켠 다른 기기는 그 문서가 바뀔 때마다 같은 화면으로 옮겨 간다(PC에서 풀면 폰이 같이 움직임).
  //  - 적는 쪽은 이 기기를 직접 만진 뒤부터만 적는다(앱을 막 열어 복원된 화면이 다른 기기를 끌고 가지 않게).
  //  - "마지막에 만진 기기"를 따른다: 이 기기를 만지는 중(ACTIVE_MS)이면 잠깐 기다리고, 상대가 더 나중에 바꾼 것만 따라간다. 따라가며 옮긴 화면은 다시 올리지 않는다(핑퐁 방지).
  //  - 푼 기록(정답 수·익숙해짐)은 따라가는 기기의 "정답 고르기"로 세지 않고, 계정 동기화로 받아 온다.
  const FOLLOW_KEY = 'gisa-follow';
  let ACTIVE_MS = 2000; // 이 기기를 만지는 중이라고 보는 시간. 지나면 바로 따라감
  const LIVE_FRESH_MS = 10 * 60 * 1000; // 켜는 순간 이보다 오래된 라이브 화면은 옮겨 가지 않음
  const live = { lagMs: -1, err: '', on: false, auto: false, seenAt: 0, unsub: null, poll: null, retry: null, tries: 0, seen: '', from: null, note: '', pull: null, theme: null };
  live.on = lsGet(FOLLOW_KEY) === true;
  // 따라갈 곳: 'self' = 내 계정의 다른 기기 / 'shared' = 주인이 공개한 화면(다른 계정으로 구경)
  const FOLLOW_SRC_KEY = 'gisa-follow-src';
  live.src = lsGet(FOLLOW_SRC_KEY) === 'shared' ? 'shared' : 'self';
  // 주인 계정이 켜는 "내 학습 화면 공개": 링크로 들어와 로그인한 다른 계정이 구경할 수 있게 공유 문서 watch/live 에 적는다.
  // 기출 보관함 내용·기록·기기 이름은 올리지 않고, 화면 자리(탭·개념·문제·고른 답)만 올린다.
  const SHARE_KEY = 'gisa-share';
  const SHARE_PATH = 'watch/live';
  const share = { on: lsGet(SHARE_KEY) !== false }; // 주인 계정은 기본으로 공개(끄지 않는 한). 주인이 아니면 아무 일도 안 함
  let lastTouch = 0; // 이 기기를 마지막으로 만진 시각(0 = 아직 안 만짐)
  let liveApplying = false;
  // "공부 중" 판단: 조작이 GAP 이상 끊기지 않고 STUDY 이상 이어지면(기본 5분) 단순 테스트가 아니라 실제 공부로 본다.
  // 그러면 이 기기가 live 문서에 st:true 를 적고, 자동 따라가기를 켜 둔 다른 기기가 알아서 이 화면을 따라온다.
  const STUDY = { ms: 5 * 60 * 1000, gap: 2 * 60 * 1000 };
  let studyFrom = 0;
  const studying = () => !!studyFrom && Date.now() - studyFrom >= STUDY.ms && Date.now() - lastTouch < STUDY.gap;
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((ev) =>
    document.addEventListener(
      ev,
      () => {
        const now = Date.now();
        if (!studyFrom || now - lastTouch > STUDY.gap) studyFrom = now;
        lastTouch = now;
      },
      { passive: true, capture: true }
    )
  );
  const AUTO_KEY = 'gisa-autofollow'; // 다른 기기에서 오래 공부하면 자동으로 따라가기(기기별, 기본 켜짐)
  const autoOn = () => lsGet(AUTO_KEY) !== false;
  let autoDeclined = false; // 자동으로 따라가던 걸 내가 직접 끄면 이번 접속 동안은 다시 자동으로 켜지 않음
  const AUTO_FRESH_MS = 60 * 1000; // 상대가 이 시간 안에 화면을 바꿨을 때만 자동으로 따라감
  const AUTO_STALE_MS = 10 * 60 * 1000; // 자동으로 따라가는 중에 이만큼 상대 소식이 없으면 자동으로 끔
  // 지금 이 기기에 실제로 보이는 밝기('dark' | 'light')
  const effTheme = () => {
    const t = document.documentElement.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  const liveKey = (r) => pageKeyOf(r) + '|' + (r.ans == null ? '' : r.ans) + '|' + (r.kg ? (r.kg.a ? 1 : 0) + ':' + r.kg.c : '') + '|' + (r.why ? r.why.p + (r.whyText ? '+' : '') : '') + '|' + (r.th || '') + '|' + (r.st ? 1 : 0) + '|' + (r.ex ? r.ex.startedAt + ':' + r.ex.idx + ':' + r.ex.answers.join(',') + (r.ex.done ? ':d' : '') + (r.ex.confirm ? ':c' : '') : '');
  const LIVE_TABS = ['learn', 'units', 'today', 'practice', 'exam', 'review', 'stats'];

  let liveTimer = null;
  let liveWritten = '';
  let lastLiveWrite = 0;
  const LIVE_MIN_GAP = 250;
  function liveSave(rec) {
    if (!lastTouch || liveApplying || booting || restoring) return;
    if (!G.sync || !G.sync.userDoc || S.settings.syncOn === false) return;
    if (LIVE_TABS.indexOf(rec.tab) === -1) return;
    const doc = G.sync.userDoc('live');
    if (!doc) return;
    const d = devInfo();
    const o = Object.assign({}, rec, {
      rq: null,
      y: 0,
      exam: 0,
      ex: examLive(),
      ans: rec.tab === 'practice' && rec.q && view.answered ? view.chosen : null,
      why: view.why || null,
      whyText: view.why && view.whyText ? view.whyText : null,
      th: effTheme(),
      st: studying(),
      dev: d.id,
      dn: d.n,
      lbl: pageLabel(),
    });
    const key = liveKey(o);
    if (key === liveWritten) return;
    clearTimeout(liveTimer);
    const wait = Math.max(0, LIVE_MIN_GAP - (Date.now() - lastLiveWrite)); // 오래 쉬었으면 바로, 연달아 바꾸면 조금 묶어서
    liveTimer = setTimeout(() => {
      liveWritten = key;
      lastLiveWrite = Date.now();
      Promise.resolve()
        .then(() => doc.set(Object.assign(o, { t: Date.now() })))
        .catch(() => (liveWritten = ''));
      shareWrite(o);
    }, wait);
  }
  function shareBody(o) {
    const kg = !!o.kg; // 기출 보관함 문제는 내용이 내 브라우저에만 있어서 공유하지 않고 "기출 CBT 반복" 자리만 알린다
    return {
      tab: o.tab,
      lessonId: o.lessonId || null,
      unitCid: o.unitCid || null,
      unitSubject: o.unitSubject || null,
      q: kg ? null : o.q || null,
      mode: kg ? null : o.mode || null,
      drill: kg ? null : o.drill || null,
      ans: kg ? null : o.ans == null ? null : o.ans,
      why: o.why || null,
      whyText: o.whyText || null,
      th: o.th || null,
      ex: o.ex ? Object.assign({}, o.ex, { done: false, confirm: false }) : null, // 공개 구경에는 채점 결과(점수) 화면은 안 보냄
      lbl: kg ? '기출 CBT 반복' : o.lbl || '',
      dev: o.dev,
      t: Date.now(),
    };
  }
  function shareWrite(o) {
    if (!share.on || !G.sync || !G.sync.isOwner || !G.sync.isOwner()) return;
    const sd = G.sync.docAt && G.sync.docAt(SHARE_PATH);
    if (!sd) return;
    Promise.resolve()
      .then(() => sd.set(shareBody(o)))
      .catch(() => {});
  }
  // "공개 중" 안내는 화면 위에 띄우지 않고 설정 화면의 스위치에서만 보여 준다(예전 띠가 남아 있으면 지운다)
  function paintShare() {
    const el = document.getElementById('share-banner');
    if (el) el.remove();
  }
  function setShare(on) {
    on = !!on && !!(G.sync && G.sync.isOwner && G.sync.isOwner());
    share.on = on;
    lsSet(SHARE_KEY, on);
    if (!on) {
      const sd = G.sync && G.sync.docAt && G.sync.docAt(SHARE_PATH);
      if (sd && typeof sd.delete === 'function') Promise.resolve().then(() => sd.delete()).catch(() => {}); // 끄면 공유 화면을 지운다
    } else {
      liveWritten = ''; // 지금 자리를 다시 올리게
      setTimeout(() => rememberView(), 0);
    }
    paintShare();
    if (view.tab === 'settings') render();
  }

  function paintLive() {
    let el = document.getElementById('live-banner');
    if (!live.on) {
      if (el) el.hidden = true;
      return;
    }
    if (!el) {
      el = h('div', { class: 'live-banner', id: 'live-banner', role: 'status' });
      const bar = document.getElementById('bar');
      if (bar && bar.parentNode) bar.parentNode.insertBefore(el, bar.nextSibling);
      else document.body.appendChild(el);
    }
    el.hidden = false;
    el.textContent = '';
    const f = live.from;
    el.append(
      h('span', { class: 'live-dot', 'aria-hidden': 'true' }),
      h(
        'span',
        { class: 'live-text', id: 'live-text' },
        f
          ? (live.src === 'shared' ? '공유된 화면 구경 중 · ' : (live.auto ? '자동으로 따라가는 중 · ' : '따라가는 중 · ') + f.dn + ' · ') + (f.lbl || '화면')
          : live.err && live.src === 'shared' ? '공유 화면을 읽지 못했어(' + live.err + ') · 로그인 상태와 링크를 확인해 줘' : live.note || (live.src === 'shared' ? '공유된 화면 구경 중 · 주인이 풀기 시작하면 여기도 같이 움직여' : (live.auto ? '자동으로 따라가는 중' : '따라가는 중') + ' · 다른 기기에서 화면이 바뀌면 여기도 같이 움직여')
      ),
      h('button', { class: 'btn small', id: 'live-off', type: 'button', onclick: () => setFollow(false) }, '끄기')
    );
  }

  // 상대가 Why? 팝업을 열어 두었으면 같이 열고(받아 온 설명 글이 있으면 그대로), 닫았으면 같이 닫는다
  function liveWhy(d) {
    const o = document.getElementById('why-overlay');
    if (!d.why || !d.why.p) {
      if (o) closeWhy();
      return;
    }
    if (view.why && view.why.p === d.why.p && o) {
      if (d.whyText && whyFill) whyFill(d.whyText); // 같은 팝업이 이미 열려 있고, 설명 글이 이제 도착함
      return;
    }
    const pts = d.why.c && G.conceptMap[d.why.c] ? G.pointsFor(d.why.c) : [];
    const pt = pts.find((x) => ptKey(x) === d.why.p);
    if (pt) openWhy(pt, d.why.c, { text: d.whyText || '' });
  }
  // 지금 이 기기의 모의고사 진행 상황(내가 직접 푸는 것만). 문제 구성 번호와 고른 답만 올리고, 채점은 받는 쪽에서 한다.
  function examLive() {
    const ex = view.tab === 'exam' && view.ex && !view.ex.follow ? view.ex : null;
    if (!ex) return null;
    const c = ex.c;
    return { seed: c.paper.seed, keys: c.paper.keys, sections: c.paper.sections, answers: c.answers.slice(), idx: c.idx, startedAt: c.startedAt, done: !!ex.result, confirm: !!ex.confirm };
  }
  // 따라가며 보여 주던 시험은 내 저장(이어서 풀기)·기록과 섞이지 않게 버린다
  function dropFollowExam() {
    if (view.ex && view.ex.follow) {
      stopExamTimer();
      view.ex = null;
      return true;
    }
    return false;
  }
  // 상대의 모의고사 화면에 맞춘다. 바뀌었으면 true
  function liveExam(d) {
    const e = d.tab === 'exam' ? d.ex : null;
    if (!e || !Array.isArray(e.keys) || !Array.isArray(e.answers)) return dropFollowExam();
    if (!view.ex || !view.ex.follow || view.ex.c.startedAt !== e.startedAt) {
      stopExamTimer();
      view.ex = { c: { paper: { seed: e.seed, keys: e.keys, sections: e.sections }, answers: e.answers.slice(), idx: 0, startedAt: e.startedAt, done: false }, q: null, qIdx: -1, grid: false, confirm: false, result: null, follow: true };
    }
    const ex = view.ex;
    ex.c.answers = e.answers.slice();
    ex.c.idx = Math.max(0, Math.min(e.answers.length - 1, e.idx | 0));
    ex.confirm = !!e.confirm;
    ex.result = e.done ? X().grade(ex.c) : null; // 채점만 하고 내 기록·복습에는 넣지 않음
    if (ex.result) stopExamTimer();
    else startExamTimer();
    return true;
  }
  function liveApply(d, initial) {
    if (!live.on || !d || typeof d !== 'object' || !d.tab || LIVE_TABS.indexOf(d.tab) === -1) return;
    if (d.dev === devInfo().id) return;
    const key = liveKey(d) + '|' + d.t;
    if (key === live.seen) return;
    if (!initial) {
      if ((d.t || 0) < lastTouch) {
        live.seen = key; // 상대가 바꾼 뒤에 내가 이 기기를 만졌음: 이쪽이 최신이라 안 따라감
        return;
      }
      if (Date.now() - lastTouch < ACTIVE_MS) return; // 만지는 중: 다음 확인 때 다시(손을 떼면 바로 따라감)
    }
    live.seen = key;
    live.seenAt = Date.now();
    if (d.t) live.lagMs = Math.max(0, Date.now() - d.t); // 상대가 올린 시각 → 이 기기가 받은 시각(두 기기 시계가 맞으면 거의 정확)
    if (initial && Date.now() - (d.t || 0) > LIVE_FRESH_MS) return; // 켜는 순간: 오래된 화면으로는 안 옮겨 감
    live.from = { dn: d.dn || '다른 기기', lbl: d.lbl || '', at: Date.now() };
    live.note = '';
    if ((d.th === 'dark' || d.th === 'light') && live.theme !== d.th) {
      live.theme = d.th; // 맥이 다크 모드면 폰도 같이 다크로
      applyTheme();
    }
    liveApplying = true;
    try {
      const cur = nowRec();
      const same = view.tab === d.tab && pageKeyOf(cur) === pageKeyOf(d);
      let dirty = false;
      if (same) {
        if (liveExam(d)) dirty = true;
        // 같은 자리에서 정답을 골랐거나 다시 푸는 중: 스크롤은 그대로 두고 상태만 맞춘다
        if (view.tab === 'practice' && view.mode === 'kigeum' && view.kg && view.kg.q && d.kg) {
          const a = !!d.kg.a;
          if (a && !view.kg.answered) {
            dirty = true;
            view.kg.answered = true;
            view.kg.chosen = typeof d.kg.c === 'number' ? d.kg.c : -1;
            kgxPeek(view.kg.q);
          } else if (!a && view.kg.answered) {
            dirty = true;
            view.kg.answered = false;
            view.kg.chosen = -1;
            view.kg.expl = null;
          }
        } else if (view.tab === 'practice' && view.q) {
          if (d.ans != null && !view.answered) {
            dirty = true;
            view.answered = true;
            view.chosen = d.ans;
          } else if (d.ans == null && view.answered) {
            dirty = true;
            resetCard();
          }
        }
        if (dirty) render();
        if (dirty && (d.ans != null || (d.kg && d.kg.a))) {
          const v = document.querySelector('.verdict');
          if (v && v.scrollIntoView) v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      } else {
        dropFollowExam();
        jumpTo(Object.assign({}, d, { y: 0 }), { live: true });
      }
      liveWhy(d); // Why? 팝업도 같이 열고 닫는다
    } finally {
      liveApplying = false;
    }
    clearTimeout(liveTimer);
    liveWritten = liveKey(d); // 같은 자리를 다시 올리지 않음(따라가는 기기가 상대 기록을 자기 것으로 덮어쓰지 않게)
    paintLive();
    // 푼 기록은 계정 동기화로 받아 온다(상대가 올릴 시간을 조금 준 뒤)
    clearTimeout(live.pull);
    live.pull = setTimeout(() => G.sync && G.sync.syncNow && G.sync.syncNow(), 4500);
  }

  function liveStop() {
    try {
      if (live.unsub) live.unsub();
    } catch (e) {
      /* 이미 닫힘 */
    }
    live.unsub = null;
    clearInterval(live.poll);
    clearTimeout(live.retry);
    live.poll = null;
  }
  let liveObs = null; // 따라가는 중이 아닐 때 마지막으로 본 상대 기기의 화면 문서
  // 따라가는 중이 아닐 때 상대 기기의 "공부 중" 표시를 보고 자동으로 따라가기를 켠다
  function liveObserve(d) {
    if (live.on || autoDeclined || !autoOn() || !d || typeof d !== 'object' || !d.tab || LIVE_TABS.indexOf(d.tab) === -1) return;
    if (d.dev === devInfo().id || Date.now() - (d.t || 0) > AUTO_FRESH_MS) return;
    if ((d.t || 0) < lastTouch || Date.now() - lastTouch < ACTIVE_MS) return; // 이 기기를 더 나중에 만졌거나 지금 만지는 중이면 끌고 가지 않음
    live.on = true; // 저장하지 않는 임시 켜짐(새로고침하면 사라짐)
    live.auto = true;
    live.src = 'self';
    live.seen = '';
    live.theme = null;
    live.seenAt = Date.now();
    toast((d.dn || '다른 기기') + '에서 화면을 바꿔서 자동으로 따라가요. 그만하려면 위 띠의 "끄기"를 눌러.');
    liveStart();
    liveApply(d, false);
    paintLive();
    if (view.tab === 'settings') render();
  }
  // 이 링크의 주인이 아닌 계정(링크로 들어와 로그인한 사람)은 아무 설정 없이 바로 주인의 화면을 구경한다(끄면 이 기기에서는 다시 안 켬)
  let watchAutoTried = false;
  function maybeAutoWatch() {
    if (watchAutoTried || live.on || lsGet('gisa-watch-off') === true) return;
    if (!(G.sync && G.sync.notOwner && G.sync.notOwner()) || !(G.sync.docAt && G.sync.docAt(SHARE_PATH))) return;
    watchAutoTried = true;
    live.on = true; // 저장하지 않는 임시 켜짐
    live.auto = true;
    live.src = 'shared';
    live.seen = '';
    live.theme = null;
    live.seenAt = Date.now();
    liveStart();
    paintLive();
    if (view.tab === 'settings') render();
  }
  function autoEnd(msg) {
    live.on = false;
    live.auto = false;
    live.from = null;
    live.theme = null;
    applyTheme();
    if (dropFollowExam()) render();
    if (msg) toast(msg);
    liveStart();
    paintLive();
    if (view.tab === 'settings') render();
  }
  function liveErr(e) {
    live.err = String((e && (e.code || e.message)) || '오류').slice(0, 60);
    if (live.on && live.src === 'shared') paintLive();
    if (view.tab === 'settings') render();
  }
  function liveStart() {
    liveStop();
    if (!live.on && !autoOn()) return;
    const src = live.on ? live.src : 'self';
    const doc = G.sync ? (src === 'shared' ? G.sync.docAt && G.sync.docAt(SHARE_PATH) : G.sync.userDoc && G.sync.userDoc('live')) : null;
    if (!doc) {
      // 계정 연결이 조금 늦게 붙을 수 있어서 잠깐 기다려 다시 해 본다
      if (live.tries++ < 20) live.retry = setTimeout(liveStart, 1500);
      else {
        live.note = '따라가기·구경은 claude.ai에 로그인해서 열었을 때만 돼.';
        paintLive();
      }
      return;
    }
    live.tries = 0;
    let first = true;
    const onData = (snap) => {
      try {
        const d = snap && snap.exists ? snap.data() : null;
        live.err = '';
        const init = first;
        first = false;
        if (!d && live.on && live.src === 'shared') {
          live.from = null;
          live.note = '아직 공유된 화면이 없어 · 주인이 공개를 켜고 화면을 열면 여기서 구경할 수 있어';
          paintLive();
          return;
        }
        if (live.on) liveApply(d, init);
        else {
          liveObs = d;
          liveObserve(d);
        }
      } catch (e) {
        /* 한 번 못 읽어도 다음에 다시 */
      }
    };
    if (typeof doc.onSnapshot === 'function') {
      try {
        live.unsub = doc.onSnapshot(onData, (e) => liveErr(e));
      } catch (e) {
        live.unsub = null;
      }
    }
    const poll = () => (document.hidden ? Promise.resolve() : Promise.resolve().then(() => doc.get()).then(onData).catch((e) => liveErr(e)));
    poll();
    live.pollNow = poll;
    live.poll = setInterval(poll, 1500); // 1.5초마다 확인(실시간 구독과 함께 씀)
  }
  // 20초마다: 내 "공부 중" 표시가 바뀌었으면 올리고, 자동으로 따라가는 중에 상대 소식이 오래 끊겼으면 자동으로 끈다
  function liveBeat() {
    if (document.hidden) return;
    if (lastTouch && studying() !== lastStudying) {
      lastStudying = studying();
      liveWritten = '';
      rememberView();
    }
    if (live.on && live.auto && Date.now() - live.seenAt > AUTO_STALE_MS) autoEnd('다른 기기에서 공부가 멈춘 것 같아서 자동 따라가기를 껐어.');
    else if (!live.on && liveObs) liveObserve(liveObs); // 방금 만지던 기기가 잠잠해졌으면 지금이라도 따라감
  }
  setInterval(liveBeat, 20000);
  // 다른 창에 갔다가 돌아오면 기다리지 않고 바로 확인
  const liveCatchUp = () => !document.hidden && live.pollNow && (live.on || autoOn()) && live.pollNow();
  document.addEventListener('visibilitychange', liveCatchUp);
  window.addEventListener('focus', liveCatchUp);
  let lastStudying = false;
  function setFollow(on, src) {
    if (!on && live.auto && live.src === 'shared') lsSet('gisa-watch-off', true); // 구경을 직접 끄면 이 기기에서는 다시 자동으로 켜지 않음
    if (on && src === 'shared') lsSet('gisa-watch-off', false);
    if (!on) autoDeclined = true; // 따라가기를 내가 직접 끔(자동으로 켜진 것이든 내가 켠 것이든) → 이번 접속 동안은 다시 자동으로 켜지 않음
    live.auto = false;
    live.on = !!on;
    if (src === 'self' || src === 'shared') {
      live.src = src;
      lsSet(FOLLOW_SRC_KEY, src);
    }
    lsSet(FOLLOW_KEY, live.on);
    live.from = null;
    live.note = '';
    live.seen = '';
    live.theme = null;
    applyTheme(); // 따라가던 밝기를 내 설정으로 되돌림
    if (!live.on && dropFollowExam()) render();
    liveStart(); // 따라가는 중이 아니어도 자동 따라가기를 켜 두었으면 지켜보기는 계속
    paintLive();
    if (view.tab === 'settings') render();
  }
  // 설정: AI 선생님의 요일별 이름과 사진(사진은 내가 고른 것만, 이 계정에만 저장)
  function renderTutorSettings(root) {
    const T = G.aiTutor;
    if (!T || !T.names || !T.supported || !T.supported()) return;
    const today = T.today();
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, 'AI 선생님 요일별 이름·사진'));
    // 평소에는 오늘 선생님 한 줄만. "자세히 보기"를 눌러야 요일별 목록이 펼쳐짐
    const open = !!view.tutorOpen;
    const fold = h(
      'div',
      { class: 'tutor-fold' },
      h('img', { class: 'tutor-thumb', src: T.photoFor(today), alt: T.nameFor(today) + ' 사진', width: 48, height: 48 }),
      h('div', { class: 'tutor-info' }, h('strong', null, '오늘은 ' + T.nameFor(today))),
      h('button', { class: 'btn small', type: 'button', id: 'tutor-toggle', 'aria-expanded': String(open), onclick: () => { view.tutorOpen = !open; render(); } }, open ? '접기' : '자세히 보기')
    );
    if (!open) {
      root.appendChild(h('div', { class: 'rows' }, fold));
      return;
    }
    const many = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, id: 'tutor-photos-many' });
    many.onchange = () => {
      const n = T.setPhotos(many.files);
      many.value = '';
      Promise.resolve(n).then((c) => toast(c + '장을 월요일부터 차례로 넣었어'));
    };
    const rows = T.showOrder.map((i) => {
      const file = h('input', { type: 'file', accept: 'image/*', hidden: true, id: 'tutor-photo-' + i });
      file.onchange = () => {
        const f = file.files && file.files[0];
        file.value = '';
        if (f) T.setPhoto(i, f).catch(() => toast('사진을 읽지 못했어'));
      };
      const thumb = h('img', { class: 'tutor-thumb', src: T.photoFor(i), alt: T.nameFor(i) + ' 사진', width: 64, height: 64 });
      // 원 안에 얼굴 맞추기(내가 고른 사진에만)
      let adjust = null;
      if (T.canZoom(i)) {
        const z = T.zoomFor(i);
        const slider = (key, label, min, max, step) =>
          h(
            'label',
            { class: 'tutor-zoom' },
            h('span', { class: 'small muted' }, label),
            h('input', {
              type: 'range',
              id: 'tutor-' + key + '-' + i,
              min,
              max,
              step,
              value: String(z[key]),
              'aria-label': T.dayLabels[i] + '요일 사진 ' + label,
              oninput: (e) => {
                z[key] = Number(e.target.value);
                thumb.src = T.photoFor(i, z); // 움직이는 동안 바로 보임
              },
              onchange: () => T.setZoom(i, z),
            })
          );
        adjust = h('div', { class: 'tutor-adjust' }, slider('s', '확대', 1, 2.5, 0.1), slider('x', '좌우', 0, 100, 2), slider('y', '위아래', 0, 100, 2));
      }
      return h(
        'div',
        { class: 'row tutor-row', 'data-day': String(i) },
        thumb,
        h(
          'div',
          { class: 'tutor-info' },
          h('strong', null, T.dayLabels[i] + '요일'),
          i === today ? h('span', { class: 'state open' }, '오늘') : null,
          h('input', { type: 'text', class: 'tutor-name', id: 'tutor-name-' + i, maxlength: 12, placeholder: T.defaultNameFor(i), value: T.customName(i), 'aria-label': T.dayLabels[i] + '요일 이름', onchange: (e) => T.setName(i, e.target.value) })
        ),
        h('div', { class: 'inline' }, h('button', { class: 'btn small', type: 'button', onclick: () => file.click() }, '사진 바꾸기'), T.hasPhoto(i) ? h('button', { class: 'btn small soft', type: 'button', onclick: () => T.clearPhoto(i) }, '기본 사진') : null, file),
        adjust
      );
    });
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        fold,
        h('div', { class: 'field' }, h('p', { class: 'small muted' }, 'AI 선생님은 요일마다 이름과 사진이 바뀌어. 이름은 칸에 직접 적으면 그 이름으로 보이고(비우면 기본 이름), 사진은 내가 고른 것만 써(안 넣은 요일은 기본 사진). 이름과 사진은 이 계정에만 저장돼서 앱 파일이나 공개 링크에는 들어가지 않아. AI는 이 이름을 쓰지 않고 항상 기본 이름의 선생님으로 말해.'), h('div', { class: 'inline' }, h('button', { class: 'btn', type: 'button', id: 'tutor-many-btn', onclick: () => many.click() }, '7장 한꺼번에 넣기 (월→일 순서)'), many)),
        rows
      )
    );
  }
  if (G.aiTutor && G.aiTutor.onPhotos) G.aiTutor.onPhotos(() => { if (view.tab === 'settings') render(); });
  function renderFollowSettings(root) {
    const canUse = !!(G.sync && G.sync.available && G.sync.available());
    const isOwner = !!(G.sync && G.sync.isOwner && G.sync.isOwner());
    const notOwner = !!(G.sync && G.sync.notOwner && G.sync.notOwner()); // 링크로 들어온 다른 계정
    const canWatch = !!(G.sync && G.sync.docAt && G.sync.docAt(SHARE_PATH)); // 공유 화면 읽기는 내 저장소가 없어도 됨
    const dg = G.sync && G.sync.diag ? G.sync.diag() : { db: false, user: false, id: false, err: '' };
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, notOwner ? '공유된 학습 화면 구경' : '다른 기기 따라가기'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        notOwner ? null : h(
          'label',
          { class: 'switch field', for: 'follow-switch' },
          h('input', { type: 'checkbox', id: 'follow-switch', checked: live.on && live.src === 'self', disabled: !canUse, onchange: (e) => setFollow(e.target.checked, 'self') }),
          h(
            'span',
            null,
            h('strong', null, '다른 기기에서 하는 화면을 그대로 따라가기'),
            h('br'),
            h('span', { class: 'muted small' }, canUse ? '같은 계정으로 열어 둔 PC·폰에서 개념을 보거나 문제를 풀어 화면이 바뀔 때마다 이 기기도 같은 화면(밝게·어둡게 테마 포함)으로 옮겨 가. 이 기기를 만지고 있는 동안(약 2초)만 멈춰. 켜고 끄는 건 기기마다 따로야.' : 'claude.ai에 로그인해서 열었을 때만 쓸 수 있어(지금은 계정 연결이 안 돼 있어).')
          )
        ),
        notOwner ? null : h('p', { class: 'small muted' }, '푼 기록(정답 수·익숙해짐)은 몇 초 뒤 계정 동기화로 같이 맞춰져. 따라가는 기기에서 정답이 두 번 세어지지는 않아.'),
        notOwner ? null : h(
          'label',
          { class: 'switch field', for: 'autofollow-switch' },
          h('input', { type: 'checkbox', id: 'autofollow-switch', checked: autoOn(), disabled: !canUse, onchange: (e) => { lsSet(AUTO_KEY, e.target.checked); autoDeclined = false; if (!e.target.checked && live.auto) autoEnd(''); else liveStart(); if (view.tab === 'settings') render(); } }),
          h('span', null, h('strong', null, '다른 기기를 만지면 바로 자동으로 따라가기'), h('br'), h('span', { class: 'muted small' }, '같은 계정의 다른 기기에서 화면을 바꾸면 이 기기가 스위치를 켜지 않아도 바로 그 화면을 따라가. 이 기기를 만지는 중(약 2초)에는 끌려가지 않아. 따라가는 동안 위 띠의 "끄기"를 누르면 이번 접속 동안은 다시 켜지지 않아. 기기마다 따로 켜고 꺼.'))
        ),
        h(
          'label',
          { class: 'switch field', for: 'watch-switch' },
          h('input', { type: 'checkbox', id: 'watch-switch', checked: live.on && live.src === 'shared', disabled: !canWatch, onchange: (e) => setFollow(e.target.checked, 'shared') }),
          h(
            'span',
            null,
            h('strong', null, '공유된 학습 화면 구경하기 (다른 계정으로)'),
            h('br'),
            h('span', { class: 'muted small' }, '이 링크의 주인이 공개 중이면(기본), 링크로 들어와 claude.ai에 로그인한 계정은 아무 설정 없이 바로 그 사람이 보는 개념·문제 화면을 따라가며 구경해. 여기서 끄면 이 기기에서는 다시 자동으로 켜지지 않아. 로그인하지 않으면 볼 수 없어.')
          )
        ),
        h('p', { class: 'small muted', id: 'follow-diag' }, '연결 상태: 데이터 ' + (dg.db || dg.wdb ? '✓' : '✗') + ' · 계정 확인 ' + (dg.user ? '✓' : '✗') + ' · 내 저장소 ' + (dg.id ? '✓' : '✗') + ' · ' + (isOwner ? '이 링크의 주인 계정' : notOwner ? '링크로 들어온 계정(구경만 가능)' : '주인 여부 확인 중') + (live.lagMs >= 0 ? ' · 마지막 반응 지연 약 ' + (live.lagMs / 1000).toFixed(1) + '초' : '') + (live.unsub ? ' · 실시간 구독 사용 중' : '') + (live.err ? ' · 읽기 오류: ' + live.err : '') + (dg.err ? ' · 연결 오류: ' + dg.err : '') + (canWatch ? '' : ' · 로그인한 claude.ai 에서 열어야 구경할 수 있어')),
        notOwner ? null : h(
          'label',
          { class: 'switch field', for: 'share-switch' },
          h('input', { type: 'checkbox', id: 'share-switch', checked: share.on && isOwner, disabled: !canUse || !isOwner, onchange: (e) => setShare(e.target.checked) }),
          h(
            'span',
            null,
            h('strong', null, '내 학습 화면 공개 (링크로 다른 계정에서 구경)'),
            h('br'),
            h('span', { class: 'muted small' }, isOwner ? '기본으로 켜져 있어. 이 링크를 알고 claude.ai에 로그인한 누구나 내가 보는 개념·문제 화면(탭·개념·문제·고른 답)을 바로 볼 수 있어. 정답 수 같은 기록과 기출 보관함 내용은 올라가지 않아. 끄면 공유한 화면이 지워져. 켜고 끄는 건 이 기기에서만 적용돼.' : '이 링크를 만든 계정으로 열었을 때만 켤 수 있어(지금은 구경만 가능).')
          )
        )
      )
    );
  }

  function rememberView() {
    if (restoring || booting) return;
    const rec = {
      tab: view.tab,
      lessonId: view.lessonId,
      unitCid: view.unitCid,
      unitSubject: view.unitSubject,
      q: view.tab === 'practice' && ['normal', 'drill', 'review', 'basics'].indexOf(view.mode) >= 0 && view.q ? view.q.key : null,
      mode: view.tab === 'practice' ? view.mode : null,
      drill: view.mode === 'drill' ? view.drill : null,
      rq: view.mode === 'review' ? view.reviewQueue.slice(0, 200) : null,
      basics: view.mode === 'basics' ? view.basics : null,
      kg: view.tab === 'practice' && view.mode === 'kigeum' && view.kg && view.kg.q ? { f: view.kg.filter, id: view.kg.q.id, a: view.kg.answered, c: view.kg.chosen } : null,
      rt: view.tab === 'units' && !view.unitCid ? view.restTopic : null,
      ulog: view.tab === 'settings' ? !!view.ulogOpen : false,
      exam: view.ex && !view.ex.result && !view.ex.follow ? 1 : 0,
      y: Math.round(window.scrollY || 0),
      t: Date.now(),
    };
    lsSet(VIEW_KEY, rec);
    cloudSaveView(rec);
    liveSave(rec);
    const pk = pageKeyOf(rec);
    if (bootKeyPending) {
      bootKey = pk;
      bootKeyPending = false;
    } else if (pk !== bootKey) moved = true;
    if (moved) cloudSaveLast(rec);
  }
  // 불러온 값이 지금 데이터와 맞을 때만 복원(없어진 레슨·문제는 무시)
  function restoreView(rec) {
    const r = rec || lsGet(VIEW_KEY);
    if (!r || typeof r !== 'object') return null;
    const tabs = ['learn', 'units', 'today', 'practice', 'exam', 'review', 'stats', 'plan', 'settings'];
    if (tabs.indexOf(r.tab) === -1) return null;
    view.tab = r.tab;
    if (r.unitSubject && G.subjects.some((x) => x.id === r.unitSubject)) view.unitSubject = r.unitSubject;
    if (r.tab === 'learn' && r.lessonId && G.lessonMap[r.lessonId]) {
      const l = G.lessonMap[r.lessonId];
      view.lessonId = r.lessonId;
      view.exampleKey = l && l.example ? 't:' + l.example : null;
    }
    if (r.tab === 'units' && r.unitCid && G.conceptMap[r.unitCid]) view.unitCid = r.unitCid;
    if (r.tab === 'practice') {
      if (r.mode === 'drill' && r.drill && G.conceptMap[r.drill.cid]) {
        view.mode = 'drill';
        view.drill = r.drill;
      } else if (r.mode === 'review' && Array.isArray(r.rq)) {
        view.mode = 'review';
        view.reviewQueue = r.rq.filter((k) => typeof k === 'string');
      } else if (r.mode === 'basics' && r.basics && G.conceptMap[r.basics.focus] && G.conceptMap[r.basics.from]) {
        view.mode = 'basics';
        view.basics = r.basics;
      }
    }
    if (r.tab === 'practice' && r.q) {
      try {
        view.q = G.fromKey(r.q);
        resetCard();
      } catch (e) {
        view.q = null;
      }
    }
    if (r.tab === 'units' && !r.unitCid && r.rt && r.rt.s) view.restTopic = r.rt;
    if (r.tab === 'settings' && r.ulog) view.ulogOpen = true;
    return r;
  }
  function buildStamp() {
    const b = window.GISA_BUILD;
    if (!b || !b.label) return null;
    return h(
      'button',
      {
        class: 'build-stamp',
        id: 'build-stamp',
        type: 'button',
        title: '이 버전이 만들어진 시각(한국 시간). 누르면 업데이트 내역',
        'aria-label': '업데이트 ' + b.label + ', 업데이트 내역 보기',
        onclick: openUpdateLog,
      },
      h('span', null, '업데이트'),
      h('span', null, b.label)
    );
  }
  function announceUpdate() {
    const b = window.GISA_BUILD;
    if (!b) return;
    const seen = lsGet(BUILD_KEY);
    if (seen && seen.t && seen.t !== b.t) toast('업데이트 되었습니다 · ' + b.label);
    lsSet(BUILD_KEY, { t: b.t, label: b.label });
    // 이 기기에서 열린 버전 시각 기록(설정 → 업데이트 내역에 보여 줌)
    const log = lsGet('gisa-build-log') || [];
    if (!log.some((x) => x.t === b.t)) {
      log.push({ t: b.t, label: b.label });
      lsSet('gisa-build-log', log.slice(-12));
    }
  }
  function openUpdateLog() {
    view.ulogOpen = true; // 업데이트 시각을 눌러서 온 거라 목록은 바로 펼친다(상세는 항목 버튼을 눌러야)
    goTab('settings');
    setTimeout(() => {
      const el = document.getElementById('update-log');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 30);
  }
  // 설정 탭의 "업데이트 내역": 최근 업데이트 시각과 바뀐 내용
  function renderUpdateLog(root) {
    const b = window.GISA_BUILD;
    const log = (lsGet('gisa-build-log') || []).slice().reverse();
    const cl = G.changelog || [];
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'update-log' },
        h('h2', null, '업데이트 내역'),
        h('p', { class: 'muted small', id: 'update-latest' }, b && b.label ? '최근 업데이트: ' + b.label + ' (한국 시간)' : '이 화면은 파일로 열어서 업데이트 시각이 없어.'),
        log.length > 1 ? h('p', { class: 'muted small' }, '이 기기에서 열린 버전: ' + log.map((x) => x.label).join(' · ')) : null,
        h(
          'button',
          { class: 'btn small', id: 'ulog-toggle', 'aria-expanded': String(!!view.ulogOpen), onclick: () => { view.ulogOpen = !view.ulogOpen; render(); } },
          view.ulogOpen ? '업데이트 내역 접기' : '업데이트 내역 보기 (' + cl.length + ')'
        ),
        view.ulogOpen
          ? cl.map((e, i) => {
              const open = !!(view.ulogItems && view.ulogItems[i]);
              return h(
                'div',
                { class: 'ulog', 'data-open': String(open) },
                h(
                  'div',
                  { class: 'ulog-head' },
                  h('span', { class: 'tag plain' }, e.date),
                  h('strong', null, e.title),
                  h('button', { class: 'btn small soft ulog-more', 'aria-expanded': String(open), onclick: () => { view.ulogItems = view.ulogItems || {}; view.ulogItems[i] = !open; render(); } }, open ? '접기' : '상세 보기')
                ),
                open ? h('ul', null, e.items.map((t) => h('li', null, t))) : null
              );
            })
          : null
      )
    );
  }

  // ───────── 상단 바 ─────────
  // 머리글 토글: 계산기·AI 모드를 켜고 끈다(이 기기에만 저장). AI는 지원되는 환경(claude.ai)에서만 버튼이 나타난다.
  const TOOL_INFO = {
    calc: {
      label: '계산기',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="3.5" rx="0.8"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/></svg>',
    },
    ai: {
      label: 'AI 모드',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 3.5V16.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z"/><path d="m12 7.6.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z" fill="currentColor" stroke="none"/></svg>',
    },
  };
  // 머리글의 글자 크기 버튼(돋보기 왼쪽): 누르면 작은 창에서 바로 조절. 설정 탭의 "글자 크기"와 같은 값(이 기기에만 저장).
  const FONT_STEPS = [0.75, 0.85, 0.92, 1, 1.12, 1.25, 1.4];
  const FONT_NAMES = { 0.75: '아주 작게', 0.85: '더 작게', 0.92: '작게', 1: '기본', 1.12: '크게', 1.25: '더 크게', 1.4: '아주 크게' };
  const fontScaleNow = () => {
    const v = Number(S.settings.fontScale);
    return v >= 0.7 && v <= 1.5 ? v : 1;
  };
  function setFontScale(v) {
    S.settings.fontScale = v;
    save();
    applyTheme();
    paintFontPop();
    if (view.tab === 'settings') render();
  }
  // 지금 값에서 한 단계 작게(-1) / 크게(+1)
  function stepFontScale(dir) {
    const cur = fontScaleNow();
    const next = dir > 0 ? FONT_STEPS.find((x) => x > cur + 0.001) : FONT_STEPS.slice().reverse().find((x) => x < cur - 0.001);
    if (next) setFontScale(next);
  }
  function closeFontPop(focusBack) {
    const p = document.getElementById('font-pop');
    if (!p) return;
    p.remove();
    document.removeEventListener('pointerdown', onFontOutside, true);
    document.removeEventListener('keydown', onFontKey, true);
    const b = document.getElementById('font-btn');
    if (b) {
      b.setAttribute('aria-expanded', 'false');
      if (focusBack) b.focus();
    }
  }
  function onFontOutside(e) {
    const p = document.getElementById('font-pop');
    if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('#font-btn'))) closeFontPop();
  }
  function onFontKey(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeFontPop(true);
    }
  }
  function paintFontPop() {
    const p = document.getElementById('font-pop');
    if (!p) return;
    const cur = fontScaleNow();
    p.querySelector('#font-now').textContent = (FONT_NAMES[cur] ? FONT_NAMES[cur] + ' · ' : '') + Math.round(cur * 100) + '%';
    p.querySelector('#font-minus').disabled = cur <= FONT_STEPS[0] + 0.001;
    p.querySelector('#font-plus').disabled = cur >= FONT_STEPS[FONT_STEPS.length - 1] - 0.001;
    p.querySelectorAll('[data-fs]').forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.fs) - cur) < 0.001)));
  }
  function toggleFontPop() {
    if (document.getElementById('font-pop')) return closeFontPop();
    const pop = h(
      'div',
      { class: 'font-pop', id: 'font-pop', role: 'dialog', 'aria-label': '글자 크기' },
      h('div', { class: 'font-pop-head' }, h('strong', null, '글자 크기'), h('span', { class: 'muted small', id: 'font-now' }, '')),
      h('div', { class: 'font-pop-step' }, h('button', { class: 'btn', type: 'button', id: 'font-minus', onclick: () => stepFontScale(-1) }, '가 −'), h('button', { class: 'btn', type: 'button', id: 'font-plus', onclick: () => stepFontScale(1) }, '가 +')),
      h('div', { class: 'font-pop-list' }, FONT_STEPS.map((v) => h('button', { class: 'chip', type: 'button', 'data-fs': String(v), onclick: () => setFontScale(v) }, FONT_NAMES[v]))),
      h('p', { class: 'muted small' }, '문제와 해설 글자가 같이 바뀌어. 이 기기에만 저장돼서 폰과 PC를 따로 정할 수 있어.')
    );
    document.body.appendChild(pop);
    const btn = document.getElementById('font-btn');
    if (btn) {
      btn.setAttribute('aria-expanded', 'true');
      const r = btn.getBoundingClientRect();
      const w = pop.offsetWidth;
      pop.style.top = Math.round(r.bottom + 6) + 'px';
      pop.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w))) + 'px';
    }
    document.addEventListener('pointerdown', onFontOutside, true);
    document.addEventListener('keydown', onFontKey, true);
    paintFontPop();
  }
  function toolBtn(name) {
    if (!G.tools) return null;
    if (name === 'ai' && !(G.aiTutor && G.aiTutor.supported && G.aiTutor.supported())) return null;
    const info = TOOL_INFO[name];
    const on = G.tools.on(name);
    return h('button', {
      class: 'tool-btn tool-' + name + (on ? ' on' : ' off'),
      id: 'tool-' + name,
      type: 'button',
      title: info.label + (on ? ' 켜짐 · 누르면 끄기' : ' 꺼짐 · 누르면 켜기'),
      'aria-label': info.label + ' ' + (on ? '끄기' : '켜기'),
      'aria-pressed': String(on),
      onclick: () => {
        // 패널을 옆에 붙일 수 없는 폭(폰·아이패드)에서는 끄고 켜는 대신 화면에 열고 닫는다
        const ui = name === 'calc' ? G.calcUi : G.aiTutor;
        if (ui && ui.overlay && ui.overlay()) ui.headerPress();
        else G.tools.toggle(name);
      },
      html: info.svg,
    });
  }
  if (G.tools) {
    G.tools.onChange((n, v) => {
      if (n === 'calc' && !v && G.calcDemo && G.calcDemo.active && G.calcDemo.active()) G.calcDemo.stop();
      if (typeof render === 'function') render();
    });
  }

  // ───────── 위 메뉴: 보이기·숨기기와 순서(설정 화면에서 바꿈, 계정에 저장돼 모든 기기에 같음) ─────────
  const TABS = [
    ['learn', '배우기'],
    ['units', '과목별'],
    ['today', '오늘의 전기'],
    ['practice', '∞ 문제풀이'],
    ['exam', '모의고사'],
    ['review', '복습'],
    ['stats', '기록'],
    ['plan', '공부 시간'],
    ['settings', '설정'],
  ];
  // 예전에는 이 기기에만 저장했음(그때 고른 것은 아래 adoptLocalMenu 로 계정 설정에 옮김)
  const legacyMenu = () => {
    const off = lsGet('gisa-tabs-off');
    const order = lsGet('gisa-tabs-order');
    const has = (Array.isArray(off) && off.length) || Array.isArray(order);
    // t 는 아주 작게: 계정에서 직접 바꾼 것이 우선. 옛 설정끼리는 메뉴를 숨겨 둔 쪽(2)이 순서만 바꾼 쪽(1)보다 우선
    return has ? { off: Array.isArray(off) ? off : [], order: Array.isArray(order) ? order : null, t: Array.isArray(off) && off.length ? 2 : 1 } : null;
  };
  // 이름 대신 아이콘으로 보여 주는 메뉴(직접 그린 그림: 햇살 속 번개 = 오늘의 전기)
  const TAB_ICONS = {
    today: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 12.5h2.3M18.5 12.5h2.3M5 5.8l1.7 1.6M19 5.8l-1.7 1.6M5.2 19l1.6-1.5M18.8 19l-1.6-1.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path class="bolt" d="M13.9 1.8 6.9 13.4h4.3l-1.3 8.8 7.3-12.1h-4.4z" fill="#f5b820" stroke="#a86f0c" stroke-width="1" stroke-linejoin="round"/></svg>',
  };
  const menuNow = () => S.settings.menu || legacyMenu() || {};
  // 화면 밝기: 예전에는 이 기기에만 저장해서 브라우저 저장소가 비면 풀렸음 → 고른 값을 계정 설정에도 둔다
  function setTheme(v) {
    const cur = S.settings.look || {};
    S.settings.theme = v;
    S.settings.look = { theme: v, t: Math.max(Date.now(), (cur.t || 0) + 1) };
    save();
    applyTheme();
  }
  // 켜짐 알림 간격(분). 고른 적이 없으면 기본값, 0 은 끔
  const pulseMin = () => {
    const p = S.settings.pulse;
    return p && typeof p.min === 'number' ? p.min : G.pulse ? G.pulse.DEFAULT_MIN : 0;
  };
  // 이만큼(분) 아무 동작이 없으면 길게 깜빡임. 0 은 길게 안 함
  const pulseIdle = () => {
    const p = S.settings.pulse;
    return p && typeof p.idle === 'number' ? p.idle : G.pulse ? G.pulse.DEFAULT_IDLE : 0;
  };
  // 이만큼(분) 가만히 있을 때마다 채팅에 한마디. 0 은 끔
  const nudgeMin = () => {
    const p = S.settings.pulse;
    return p && typeof p.nudge === 'number' ? p.nudge : G.nudge ? G.nudge.DEFAULT_MIN : 0;
  };
  function setPulse(change) {
    const cur = S.settings.pulse || {};
    S.settings.pulse = Object.assign({ min: pulseMin(), idle: pulseIdle(), nudge: nudgeMin() }, change, { t: Math.max(Date.now(), (cur.t || 0) + 1) });
    save();
    if (G.pulse) G.pulse.reset();
    if (G.nudge) G.nudge.reset();
  }
  // 한마디의 주제가 될 단원: 지금 보는 문제·레슨·단원, 없으면 마지막으로 푼 문제의 단원
  function nudgeTarget() {
    if (view.tab === 'exam' && view.ex && !view.ex.result) return null; // 시험 중에는 조용히
    if (live.on && Date.now() - live.seenAt < 10 * 60000) return null; // 다른 기기에서 공부 중
    const cx = aiContext();
    let cid = null;
    let unanswered = false;
    if (cx.kind === 'question') {
      cid = cx.q.conceptId;
      unanswered = !cx.answered;
    } else if (cx.kind === 'lesson') cid = cx.lesson.concept;
    else if (cx.kind === 'unit') cid = cx.concept.id;
    if (!cid) {
      const last = S.history[S.history.length - 1];
      cid = last ? last.cid : null;
    }
    return { cid, unanswered };
  }
  function pulseField() {
    if (!G.pulse) return null;
    const sel = h(
      'select',
      { id: 'pulse-select', onchange: (e) => setPulse({ min: Number(e.target.value) }) },
      G.pulse.OPTIONS.map((m) => h('option', { value: String(m) }, m ? m + '분마다' : '끔'))
    );
    sel.value = String(G.pulse.OPTIONS.indexOf(pulseMin()) >= 0 ? pulseMin() : G.pulse.DEFAULT_MIN);
    const span = (m) => (m < 60 ? m + '분' : Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : ''));
    const idleSel = h(
      'select',
      { id: 'pulse-idle-select', onchange: (e) => setPulse({ idle: Number(e.target.value) }) },
      G.pulse.IDLE_OPTIONS.map((m) => h('option', { value: String(m) }, m ? span(m) + ' 뒤부터' : '길게 안 함'))
    );
    idleSel.value = String(G.pulse.IDLE_OPTIONS.indexOf(pulseIdle()) >= 0 ? pulseIdle() : G.pulse.DEFAULT_IDLE);
    let nudgeField = null;
    if (G.nudge && G.aiTutor && G.aiTutor.supported && G.aiTutor.supported()) {
      const nudgeSel = h(
        'select',
        { id: 'nudge-select', onchange: (e) => setPulse({ nudge: Number(e.target.value) }) },
        G.nudge.OPTIONS.map((m) => h('option', { value: String(m) }, m ? span(m) + '마다' : '끔'))
      );
      nudgeSel.value = String(G.nudge.OPTIONS.indexOf(nudgeMin()) >= 0 ? nudgeMin() : G.nudge.DEFAULT_MIN);
      nudgeField = h('div', { class: 'field' }, h('label', { for: 'nudge-select' }, h('strong', null, '쉬는 동안 한마디'), h('br'), h('span', { class: 'muted small' }, '아무 동작이 없으면 질문 창에 지금 단원의 비유나 이어 갈 말을 하나 남겨. AI 사용량은 안 들어.')), nudgeSel);
    }
    return [
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'pulse-select' }, h('strong', null, '켜짐 알림'), h('br'), h('span', { class: 'muted small' }, '제목의 번개가 반짝이고 화면 테두리가 빛나. 소리는 없어.')),
        sel,
        h('button', { class: 'btn small', id: 'pulse-try', onclick: () => G.pulse.fire() }, '지금 보기')
      ),
      h('div', { class: 'field' }, h('label', { for: 'pulse-idle-select' }, h('strong', null, '길게 깜빡이기'), h('br'), h('span', { class: 'muted small' }, '이 시간 동안 아무 동작이 없으면 더 길게 깜빡여. 만지면 바로 멈춰.')), idleSel),
      nudgeField,
    ];
  }
  function adoptLocalTheme() {
    const v = S.settings.theme;
    if (S.settings.look || (v !== 'dark' && v !== 'light')) return;
    S.settings.look = { theme: v, t: v === 'dark' ? 2 : 1 }; // 계정에서 직접 바꾼 것이 우선, 옛 설정끼리는 어둡게가 우선
    G.store.save(S);
  }
  // 주인 계정에서 딱 한 번: R-L-C 직렬 임피던스까지(기초 수학 포함) 완료로 표시하고, 기록에 남은 연속 정답도 되살림
  // (예전에는 한 번 틀리거나 모의고사에서 비운 문제가 있으면 익숙해짐이 풀렸음)
  const BACKFILL_UNTIL = Date.UTC(2026, 11, 25, 12); // 이 뒤에 기록을 초기화했으면 다시 채우지 않음
  function maybeBackfill() {
    if (S.settings.backfill || !G.sync || !G.sync.status || G.sync.status().state !== 'ok') return;
    if (!G.sync.isOwner || !G.sync.isOwner() || (S.resetAt || 0) > BACKFILL_UNTIL) return;
    const circuit = G.concepts.filter((c) => c.subject === 'circuit').map((c) => c.id);
    const upTo = G.concepts.filter((c) => c.subject === 'base').map((c) => c.id).concat(circuit.slice(0, circuit.indexOf('rlc') + 1));
    S.settings.backfill = 1;
    const n = P.markMastered(S, upTo) + P.restoreMastered(S);
    save();
    if (n) {
      toast('R-L-C 직렬 임피던스까지 완료로 표시했어');
      render();
    }
  }
  function adoptLocalMenu() {
    const old = legacyMenu();
    if (!old) return;
    if (!S.settings.menu) {
      S.settings.menu = old;
      G.store.save(S); // updatedAt 은 올리지 않음(다른 설정의 우선순위를 흔들지 않게)
    }
    try {
      localStorage.removeItem('gisa-tabs-off');
      localStorage.removeItem('gisa-tabs-order');
    } catch (e) {
      /* 무시 */
    }
  }
  function setMenu(patch) {
    const cur = menuNow();
    S.settings.menu = Object.assign({ off: tabsOff(), order: cur.order || null }, patch, { t: Math.max(Date.now(), (cur.t || 0) + 1) });
    save();
    render();
  }
  const tabsOff = () => {
    const a = menuNow().off;
    return Array.isArray(a) ? a.filter((id) => id !== 'settings') : []; // 설정은 되돌릴 수 있게 항상 보임
  };
  // 저장한 순서대로. 저장에 없는 메뉴(나중에 새로 생긴 것)는 뒤에 붙인다
  const orderedTabs = () => {
    const a = menuNow().order;
    if (!Array.isArray(a)) return TABS;
    const seen = a.filter((id, i) => a.indexOf(id) === i && TABS.some(([t]) => t === id));
    return seen.map((id) => TABS.find(([t]) => t === id)).concat(TABS.filter(([t]) => seen.indexOf(t) === -1));
  };
  function setTabShown(id, shown) {
    const off = tabsOff().filter((x) => x !== id);
    if (!shown) off.push(id);
    setMenu({ off });
  }
  // 한 칸 앞(-1)이나 뒤(+1)로
  function moveTab(id, dir) {
    const ids = orderedTabs().map(([t]) => t);
    const i = ids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    ids[i] = ids[j];
    ids[j] = id;
    setMenu({ order: ids });
    const b = document.getElementById((dir < 0 ? 'tabup-' : 'tabdown-') + id);
    const other = document.getElementById((dir < 0 ? 'tabdown-' : 'tabup-') + id);
    const f = b && !b.disabled ? b : other;
    if (f) f.focus({ preventScroll: true });
  }
  function resetTabs() {
    setMenu({ off: [], order: null });
  }
  function tabMenuSettings() {
    const list = orderedTabs();
    const off = tabsOff();
    return h(
      'div',
      { class: 'rows', id: 'tabs-settings' },
      h('p', { class: 'muted small' }, '체크를 끄면 위에서 숨기고, ▲▼로 순서를 바꿔. 설정은 항상 보여. 계정에 저장돼서 다른 기기에도 똑같이 적용돼.'),
      h(
        'ol',
        { class: 'tab-list' },
        list.map(([id, label], i) =>
          h(
            'li',
            { class: 'tab-item', 'data-tab': id },
            h(
              'label',
              { class: 'tab-check' },
              h('input', { type: 'checkbox', id: 'tabshow-' + id, checked: off.indexOf(id) === -1, disabled: id === 'settings', onchange: (e) => setTabShown(id, e.target.checked) }),
              TAB_ICONS[id] ? h('span', { class: 'tab-ico', html: TAB_ICONS[id] }) : null,
              h('span', null, label),
              id === 'settings' ? h('span', { class: 'muted small' }, '항상 보임') : null
            ),
            h('button', { class: 'btn small tab-move', type: 'button', id: 'tabup-' + id, 'aria-label': label + ' 앞으로', disabled: i === 0, onclick: () => moveTab(id, -1) }, '▲'),
            h('button', { class: 'btn small tab-move', type: 'button', id: 'tabdown-' + id, 'aria-label': label + ' 뒤로', disabled: i === list.length - 1, onclick: () => moveTab(id, 1) }, '▼')
          )
        )
      ),
      h('button', { class: 'btn small', type: 'button', id: 'tabs-reset', onclick: resetTabs }, '처음 상태로')
    );
  }

  // 제목 누르기: 보던 화면과 스크롤 위치를 적어 두고 새로고침(돌아오면 같은 자리)
  function reloadApp() {
    rememberView();
    window.location.reload();
  }

  function renderBar() {
    const due = P.dueReviews(S).length;
    const off = tabsOff();
    const tabs = orderedTabs().filter(([id]) => id === view.tab || off.indexOf(id) === -1); // 숨긴 메뉴도 지금 그 화면에 있으면 보여 줌
    const bar = document.getElementById('bar');
    bar.textContent = '';
    bar.appendChild(
      h(
        'div',
        { class: 'wrap' },
        h(
          'div',
          { class: 'brand' },
          h('span', { html: '<svg viewBox="0 0 30 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M2 9c3.5-9 6.5-9 10 0s6.5 9 10 0 4-6 6-6"/></svg>', 'aria-hidden': 'true' }),
          h(
            'span',
            {
              class: 'brand-title',
              id: 'brand-title',
              role: 'button',
              tabindex: '0',
              title: '새로고침',
              'aria-label': '통전기사 · 새로고침',
              onclick: reloadApp,
              onkeydown: (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  reloadApp();
                }
              },
            },
            '통전',
            h('span', { class: 'bolt', 'aria-hidden': 'true', html: '<svg viewBox="0 0 10 16" fill="currentColor"><path d="M6.4 0 0.6 9.2h3.6L3 16l6.4-9.4H5.6z"/></svg>' }),
            '기사 ',
            h('small', null, '전기기사 필기')
          ),
          h('button', {
            class: 'home-btn',
            id: 'home-btn',
            type: 'button',
            title: '처음 화면으로',
            'aria-label': '처음 화면으로',
            onclick: goHome,
            html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11 12 3.5 20.5 11"/><path d="M5.5 9.8V20h4.5v-5.5h4V20h4.5V9.8"/></svg>',
          }),
          h('button', {
            class: 'recent-btn' + (S.settings.recentOnly ? ' on' : ''),
            id: 'recent-btn',
            type: 'button',
            title: S.settings.recentOnly ? '최신 기출만 보는 중 (' + recentLabel() + ') · 누르면 전체 기출' : '최신 기출만 보기 (최근 ' + (S.settings.recentYears || 7) + '년)',
            'aria-label': '최신 기출만 보기',
            'aria-pressed': String(!!S.settings.recentOnly),
            onclick: toggleRecent,
            html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3.2v3.6M16 3.2v3.6"/><path d="m12 12.2.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z" fill="currentColor" stroke="none"/></svg>',
          }),
          h('button', {
            class: 'resume-btn' + (resumeNew() ? ' has-new' : ''),
            id: 'resume-btn',
            type: 'button',
            title: resume.rec && resume.rec.lbl ? '이어보기: ' + resume.rec.lbl : '마지막으로 열어 본 곳으로 이어보기',
            'aria-label': '마지막으로 열어 본 곳으로 이어보기',
            onclick: resumeLast,
            html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.2L5 21V4.5a1 1 0 0 1 1-1z"/><path d="m10.2 8.2 4 2.3-4 2.3z" fill="currentColor"/></svg>',
          }),
          buildStamp(),
          h('span', { class: 'streak', title: '현재 연속 정답' }, h('span', { class: 'streak-label' }, '연속 '), S.streak.cur, h('span', { class: 'syncdot', id: 'sync-dot' })),
          h('button', {
            class: 'font-btn',
            id: 'font-btn',
            type: 'button',
            title: '글자 크기',
            'aria-label': '글자 크기 조절',
            'aria-haspopup': 'dialog',
            'aria-expanded': String(!!document.getElementById('font-pop')),
            onclick: toggleFontPop,
            html: '<span aria-hidden="true">가<small>가</small></span>',
          }),
          h('button', {
            class: 'wiki-open',
            id: 'wiki-open',
            type: 'button',
            title: '용어 사전',
            'aria-label': '용어 사전 열기',
            onclick: () => G.wikiUi && G.wikiUi.openIndex(),
            html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 5 5"/><path d="M8 10.5a2.5 2.5 0 0 1 2.5-2.5"/></svg>',
          }),
          toolBtn('calc'),
          toolBtn('ai')
        ),
        h(
          'nav',
          { class: 'tabs', role: 'tablist' },
          tabs.map(([id, label]) =>
            h(
              'button',
              { class: 'tab', role: 'tab', 'aria-selected': String(view.tab === id), onclick: () => goTab(id), id: 'tab-' + id },
              TAB_ICONS[id] ? [h('span', { class: 'tab-ico', html: TAB_ICONS[id] }), h('span', { class: 'sr-only' }, label)] : label,
              id === 'review' && due ? h('span', { class: 'badge' }, due) : null
            )
          )
        )
      )
    );
    // 탭이 좁은 화면을 넘치면 지금 보는 탭을 가운데로
    const tb = bar.querySelector('.tabs');
    const at = bar.querySelector('.tab[aria-selected="true"]');
    if (tb && at && tb.scrollWidth > tb.clientWidth) tb.scrollLeft = at.getBoundingClientRect().left - tb.getBoundingClientRect().left + tb.scrollLeft - (tb.clientWidth - at.offsetWidth) / 2;
    paintSyncDot();
    fitBar();
    watchBar(bar);
  }

  // 머리글 첫 줄이 넘치면 한 단계씩 접음. 글자 크기, 연속 정답 자릿수, 기기 글꼴, 패널 폭에 따라 필요한 폭이 달라서 재어 보고 정함
  function fitBar() {
    const br = document.querySelector('#bar .brand');
    if (!br) return;
    br.classList.remove('fit-1', 'fit-2', 'fit-3', 'fit-4');
    // 숨긴 버튼(폰의 도구 버튼)은 빼고, 보이는 마지막 것이 줄 밖으로 나갔는지
    const over = () => {
      const last = Array.prototype.filter.call(br.children, (k) => k.offsetWidth).pop();
      return !!last && last.getBoundingClientRect().right > br.getBoundingClientRect().right + 0.5;
    };
    for (const c of ['fit-1', 'fit-2', 'fit-3', 'fit-4']) {
      if (!over()) break;
      br.classList.add(c);
    }
  }
  let barWatched = false;
  function watchBar(bar) {
    if (barWatched) return;
    barWatched = true;
    // 회전·패널 여닫기로 폭이 바뀌거나, 저장 표시가 늦게 붙거나, 글꼴이 늦게 읽혀도 다시 맞춤
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => requestAnimationFrame(fitBar)).observe(bar);
    else window.addEventListener('resize', fitBar);
    new MutationObserver(fitBar).observe(bar, { childList: true, characterData: true, subtree: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBar);
  }

  // ───────── 연습 탭 ─────────
  function subjectChips(withKg) {
    const all = [{ id: 'all', short: '전체', ready: true }].concat(G.subjects.filter((x) => x.id !== 'base')); // 기초 수학은 연습 과목에서 뺌(배우기·과목별에는 그대로)
    return h(
      'div',
      { class: 'chips' + (withKg ? ' chips-wrap' : ''), role: 'group', 'aria-label': '과목' },
      all.map((s) =>
        h(
          'button',
          {
            class: 'chip',
            'aria-pressed': String(practiceSubject() === s.id),
            onclick: () => {
              S.settings.subject = s.id;
              S.settings.focus = 'auto';
              view.mode = 'normal';
              view.reviewQueue = [];
              save();
              nextQuestion();
              render();
            },
          },
          s.short,
          s.ready ? null : h('span', { class: 'soon' }, s.id === 'code' ? '나중에' : '준비 중')
        )
      ).concat(withKg ? [kgOnlySwitch()] : [])
    );
  }

  function conceptPicker() {
    const sel = h('select', {
      id: 'concept-select',
      onchange: (e) => {
        S.settings.focus = e.target.value;
        if (view.mode === 'basics') view.mode = 'normal';
        save();
        nextQuestion();
        render();
      },
    });
    sel.appendChild(h('option', { value: 'auto' }, '자동 (열린 개념 골고루)'));
    groupsOf(practiceSubject()).forEach((g) => {
      if (g.subject === 'base') return;
      const list = G.concepts.filter((c) => c.subject === g.subject && c.group === g.name);
      if (!list.length) return;
      const og = h('optgroup', { label: practiceSubject() === 'all' ? subjectName(g.subject) + ' · ' + g.name : g.name });
      list.forEach((c) => {
        const open = P.isUnlocked(S, c.id);
        og.appendChild(h('option', { value: c.id, disabled: !open }, c.name + (open ? '' : ' (잠김)')));
      });
      sel.appendChild(og);
    });
    sel.value = S.settings.focus;
    if (sel.value !== S.settings.focus) sel.value = 'auto';
    return h('div', { class: 'picker' }, h('label', { for: 'concept-select' }, '개념'), sel);
  }

  // 단락 반복 중에 언제든 이 개념의 기출로 바로 넘어가는 버튼
  function kgDrillButton(cid) {
    if (!G.kigeum) return null;
    const n = G.kigeum.conceptCount(cid);
    if (!G.kigeum.count()) return h('button', { class: 'btn small soft', id: 'drill-kg', onclick: () => goTab('settings') }, '기출 가져오기');
    if (!n) return h('button', { class: 'btn small soft', id: 'drill-kg', disabled: true, title: '이 개념에 이어진 기출이 아직 없어' }, '이 개념 기출 없음');
    return h('button', { class: 'btn small primary', id: 'drill-kg', onclick: () => startKigeum({ cid }) }, '이 개념 기출 풀기 (' + n + ')');
  }

  function modeBanner() {
    if (view.mode === 'drill' && view.drill) {
      const d = view.drill;
      const pt = d.pid ? G.pointsFor(d.cid).find((p) => ptKey(p) === d.pid) : null;
      const cp = P.conceptPoints(S, d.cid);
      const label = pt
        ? '포인트 반복: ' + pt.t + ' · 연속 정답 ' + P.pointStat(S, d.pid).streak + '/' + P.MASTER_STREAK + (P.pointMastered(S, d.pid) ? ' ✓ 익숙해졌어' : '')
        : '단락 반복: ' + concept(d.cid).name + ' · 익숙한 포인트 ' + cp.mastered + '/' + cp.total;
      return h(
        'div',
        { class: 'banner', id: 'drill-banner' },
        label,
        kgDrillButton(d.cid),
        h('button', { class: 'btn small', id: 'drill-exit', onclick: () => { view.mode = 'normal'; view.drill = null; openUnit(d.cid, true); } }, '단락으로 돌아가기')
      );
    }
    if (view.mode === 'review') {
      return h(
        'div',
        { class: 'banner' },
        '복습 중 · 남은 문제 ' + view.reviewQueue.length + '개',
        h('button', { class: 'btn small', onclick: () => { view.mode = 'normal'; view.reviewQueue = []; nextQuestion(); render(); } }, '복습 그만하기')
      );
    }
    if (view.mode === 'weak' && view.weak) {
      return h(
        'div',
        { class: 'banner', id: 'weak-banner' },
        '약점 집중: ' + concept(view.weak.cid).name,
        h('button', { class: 'btn small', id: 'weak-exit', onclick: () => { view.mode = 'normal'; view.weak = null; nextQuestion(); render(); } }, '그만하기')
      );
    }
    if (view.mode === 'basics' && view.basics) {
      return h(
        'div',
        { class: 'banner' },
        '기초 다지는 중: ' + concept(view.basics.focus).name + ' (' + concept(view.basics.from).name + '에서 내려옴)',
        h('button', { class: 'btn small', onclick: () => { view.mode = 'normal'; S.settings.focus = view.basics.from; view.basics = null; save(); nextQuestion(); render(); } }, '원래 개념으로')
      );
    }
    return null;
  }

  // 문제 옆 작은 계산기 버튼: 왼쪽 계산기에서 풀이 키를 한 키씩 눌러 보여 줘(PC)
  function calcButton(q) {
    if (!G.calcPlan || !G.calcDemo || !G.calcPlan(q)) return null;
    if (G.calcUi && G.calcUi.enabled && !G.calcUi.enabled()) return null; // 계산기를 꺼 두면 "계산기로 풀기"도 숨김
    const on = G.calcDemo.active() && G.calcDemo.key() === q.key;
    return h(
      'button',
      {
        class: 'calc-btn' + (on ? ' on' : ''),
        id: 'calc-solve',
        type: 'button',
        title: '계산기로 풀기: 왼쪽 계산기에서 키를 누르는 순서를 보여 줘',
        'aria-label': '계산기로 풀기',
        onclick: () => {
          if (on && G.calcUi.shown && !G.calcUi.shown()) {
            G.calcUi.setOpen(true); // 닫아 둔 계산기만 다시 열기(풀던 자리 그대로)
            return;
          }
          if (on) {
            G.calcDemo.stop();
            render();
            return;
          }
          // 한 번 더 묻지 않고 바로 자동 재생(느리게)으로 보여 준다
          view.calcAsk = false;
          G.calcDemo.start(q, { auto: true });
          render();
        },
        html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="3.5" rx="0.8"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/></svg>',
      }
    );
  }

  // 풀기 전에 풀이를 보려 하면 정답이 드러난다고 한 번 알려 준다
  function calcAsk(q) {
    if (!view.calcAsk || view.answered) return null;
    return h(
      'div',
      { class: 'calc-ask', id: 'calc-ask' },
      h('span', null, '계산기 풀이를 보면 정답이 드러나. 그래도 볼래?'),
      h('button', { class: 'btn small primary', id: 'calc-ask-yes', onclick: () => { view.calcAsk = false; G.calcDemo.start(q); render(); } }, '볼래'),
      h('button', { class: 'btn small', id: 'calc-ask-no', onclick: () => { view.calcAsk = false; render(); } }, '아니, 내가 풀래')
    );
  }

  function hintsBlock(q) {
    if (view.answered) return null;
    const body = [];
    if (view.hint >= 1) body.push(h('div', { class: 'hint-body' }, h('span', { class: 'eyebrow' }, '힌트 1 · 개념 카드'), h('p', null, q.hints.card)));
    if (view.hint >= 2) body.push(h('div', { class: 'hint-body' }, h('span', { class: 'eyebrow' }, '힌트 2 · 쓸 공식'), h('p', { class: 'formula' }, q.hints.formula)));
    return h(
      'div',
      { class: 'hints' },
      h(
        'div',
        { class: 'hint-row' },
        h('button', { class: 'btn small soft', id: 'hint1', disabled: view.hint >= 1, onclick: () => { view.hint = 1; render(); } }, '힌트 1 · 개념 카드'),
        h('button', { class: 'btn small soft', id: 'hint2', disabled: view.hint !== 1, onclick: () => { view.hint = 2; render(); } }, '힌트 2 · 쓸 공식'),
        h('button', { class: 'btn small', id: 'idk', title: '고르지 않고 정답과 풀이를 봐. 오답으로 기록되고 복습에 들어가', onclick: giveUp }, '모르겠어요')
      ),
      body
    );
  }

  function choiceList(q) {
    return h(
      'ol',
      { class: 'choices' },
      q.choices.map((c, i) => {
        let cls = 'choice';
        if (view.answered) {
          if (c.correct) cls += ' is-correct';
          else if (i === view.chosen) cls += ' is-wrong';
          else cls += ' is-dim';
        }
        return h(
          'li',
          null,
          h(
            'button',
            { class: cls, disabled: view.answered, onclick: () => answer(i), 'data-i': i },
            h('span', { class: 'no' }, NUMS[i]),
            h('span', { class: 'lab' }, c.label)
          )
        );
      })
    );
  }

  function reviewNote() {
    const e = view.event;
    if (e === 'added') return '틀린 문제라 같은 숫자 그대로 내일 복습 목록에 넣었어. (1일 → 3일 → 7일)';
    if (e === 'reset') return '복습 문제를 다시 틀려서 내일부터 다시 시작해.';
    if (e === 'advanced') return '복습 통과! 다음 복습 날짜: ' + (S.reviews[view.q.key] || {}).due;
    if (e === 'graduated') return '복습 3단계를 모두 통과해서 이 문제는 졸업했어.';
    return null;
  }

  function explainBlock(q) {
    const chosen = q.choices[view.chosen];
    const ok = !!chosen && chosen.correct;
    const ex = q.explain;
    const c = concept(q.conceptId);
    const cards = [];
    cards.push(
      h(
        'div',
        { class: 'verdict ' + (ok ? 'ok' : 'bad'), role: 'status' },
        ok ? '정답!' : view.chosen < 0 ? '모르겠어요로 넘겼어' : '아쉽다, 오답이야',
        h('small', null, ok ? '연속 정답 ' + S.streak.cur + '개째' : '정답은 ' + NUMS[q.answerIndex] + '번 · ' + q.choices[q.answerIndex].label)
      )
    );
    const steps = ex.steps.map((s) => (s.indexOf('검산: ') === 0 ? h('li', { class: 'check' }, s) : h('li', null, s)));
    cards.push(
      h(
        'div',
        { class: 'explain' },
        h('section', { class: 'ex' }, h('h3', null, h('span', { class: 'n' }, '1'), '한 줄 결론'), h('p', { class: 'lead' }, ex.conclusion)),
        h(
          'section',
          { class: 'ex' },
          h('h3', null, h('span', { class: 'n' }, '2'), '개념 카드 · ' + c.name),
          h('p', null, ex.card),
          view.analogy
            ? h('p', { class: 'analogy' }, ex.analogy)
            : h('div', null, h('button', { class: 'btn small soft', id: 'easier', onclick: () => { view.analogy = true; render(); } }, '더 쉽게 설명'))
        ),
        h('section', { class: 'ex' }, h('h3', null, h('span', { class: 'n' }, '3'), '풀이'), h('ol', null, steps)),
        h('section', { class: 'ex' }, h('h3', null, h('span', { class: 'n' }, '4'), '함정 · 기억할 점'), h('ul', null, ex.traps.map((t) => h('li', null, t)))),
        h(
          'section',
          { class: 'ex' },
          h('h3', null, '보기별 해설'),
          h(
            'ul',
            { class: 'per-choice' },
            q.choices.map((ch, i) =>
              h(
                'li',
                null,
                h('span', { class: 'pc-mark ' + (ch.correct ? 'ok' : 'bad') }, NUMS[i] + ' ' + (ch.correct ? '정답' : '오답')),
                h('span', { class: 'pc-label' }, ch.label, i === view.chosen ? h('span', { class: 'mine' }, '내 선택') : null),
                h('span', { class: 'pc-why' }, ch.why)
              )
            )
          )
        )
      )
    );
    const notes = [];
    const rn = reviewNote();
    if (rn) notes.push(h('p', { class: 'note' }, rn));
    if (view.kgNext) notes.push(h('p', { class: 'note', id: 'kg-bonus-note' }, '연속 3정답으로 이 포인트가 익숙해졌어. 원하면 같은 개념의 기출·CBT 문제 ' + Math.min(3, KG().conceptCount(view.kgNext.cid)) + '개로 실전 감각을 확인해 봐. 안 눌러도 되고, "다음 문제"는 지금 하던 그대로 이어져.'));
    if (view.unlocked.length) notes.push(h('p', { class: 'note' }, '새 개념이 열렸어: ' + view.unlocked.map((id) => concept(id).name).join(', ')));
    cards.push(notes);
    const actions = [
      h('button', { class: 'btn primary', id: 'next', onclick: () => { nextQuestion(); render(); window.scrollTo(0, 0); } }, '다음 문제'),
      view.kgNext ? h('button', { class: 'btn soft', id: 'kg-bonus-go', onclick: () => startKigeumSet(view.kgNext.cid) }, '이 개념 기출·CBT ' + Math.min(3, KG().conceptCount(view.kgNext.cid)) + '문제 풀어보기') : null,
      h('button', { class: 'btn', id: 'retry', onclick: () => { resetCard(); view.q = G.fromKey(q.key); render(); window.scrollTo(0, 0); } }, '같은 문제 다시'),
    ];
    if (!ok) {
      c.prereqs.forEach((pid) =>
        actions.push(
          h(
            'button',
            {
              class: 'btn soft',
              onclick: () => {
                view.mode = 'basics';
                view.basics = { focus: pid, from: c.id };
                nextQuestion();
                render();
                window.scrollTo(0, 0);
              },
            },
            '기초로 내려가기: ' + concept(pid).name
          )
        )
      );
    }
    if (view.mode === 'drill' && view.drill && view.drill.pid && P.pointMastered(S, view.drill.pid)) {
      const d = view.drill;
      actions.push(
        h('button', { class: 'btn soft', id: 'drill-back-bottom', onclick: () => { view.mode = 'normal'; view.drill = null; openUnit(d.cid, true); } }, '익숙해졌어! 단락으로 돌아가기')
      );
    }
    cards.push(h('div', { class: 'actions' }, actions));
    return cards;
  }

  // 직접 만든 문제 아래에 "이 유형이 어느 해 기출에 나왔는지" 한 줄 (내 기출 보관함에 이어진 기출이 있을 때만)
  function originLine(q) {
    const kg = KG();
    if (!kg || !kg.count() || !kg.conceptYears) return null;
    const cy = kg.conceptYears(q.conceptId);
    if (!cy.n) return null;
    const ys = cy.years.slice(0, 6).map((x) => x[0] + '년' + (x[1] > 1 ? '(' + x[1] + ')' : '')).join(' · ') + (cy.years.length > 6 ? ' 외' : '');
    return h('p', { class: 'muted small origin-line', id: 'q-origin-line' }, '이 유형의 기출: ' + ys + ' (총 ' + cy.n + '문제) · ', h('button', { class: 'link-btn', type: 'button', id: 'q-origin-go', onclick: () => startKigeum({ cid: q.conceptId }) }, '기출로 풀기'));
  }

  function questionCard() {
    if (!subjectReady()) {
      const s = G.subjects.find((x) => x.id === practiceSubject());
      return h(
        'div',
        { class: 'empty' },
        h('strong', null, s.name),
        h('p', null, s.id === 'code' ? '전기설비기술기준은 최신 기준을 확인한 뒤에 따로 추가할 거야.' : '이 과목은 다음 단계에서 채울 예정이야. 지금은 회로이론 및 제어공학을 풀 수 있어.'),
        h('button', { class: 'btn', onclick: () => { S.settings.subject = 'circuit'; save(); nextQuestion(); render(); } }, '회로·제어로 가기')
      );
    }
    const q = view.q;
    if (!q) return h('div', { class: 'empty' }, '풀 수 있는 개념이 없어. 설정에서 "순서 건너뛰기"를 켜 봐.');
    const c = concept(q.conceptId);
    const isReview = !!S.reviews[q.key] && view.mode === 'review';
    return h(
      'article',
      { class: 'qcard', 'aria-live': 'polite' },
      h(
        'div',
        { class: 'qmeta' },
        h('span', { class: 'tag' }, c.name),
        h('span', { class: 'tag plain' }, c.group + (q.source === 'static' ? ' · 이론형' : '')),
        h('span', { class: 'tag origin', id: 'q-origin', title: q.source === 'static' ? '이 앱에서 직접 쓴 이론형 문제야 (기출 문제가 아니야)' : '이 앱이 직접 만든 문제야. 숫자는 풀 때마다 새로 만들어지고, 기출 문제를 그대로 옮긴 게 아니야.' }, '제작'),
        isReview ? h('span', { class: 'tag review' }, '복습') : null,
        h('span', { class: 'qid', title: '문제 번호 (설정에서 다시 불러올 수 있어)' }, q.key),
        bookmarkButton(q)
      ),
      originLine(q),
      h('div', { class: 'qrow' }, h('p', { class: 'qtext' }, q.text), calcButton(q)),
      calcAsk(q),
      q.svg ? h('div', { class: 'figure', html: q.svg }) : null,
      hintsBlock(q),
      choiceList(q),
      G.aiTutor ? G.aiTutor.panel(q, () => ({ answered: view.answered, chosen: view.chosen })) : null,
      view.answered ? explainBlock(q) : null
    );
  }

  // 잠긴 개념이 있으면 몇 개가 열렸는지와 "전부 열기"를 연습 화면에서 바로 보여 준다
  function lockBar() {
    if (S.settings.skipOrder || !subjectReady() || view.mode === 'drill') return null;
    const list = G.concepts.filter((c) => c.subject !== 'base' && inSubject(c));
    const open = list.filter((c) => P.isUnlocked(S, c.id)).length;
    if (open === list.length) return null;
    return h(
      'div',
      { class: 'lockbar' },
      h('span', null, h('strong', null, '열린 개념 ' + open + '/' + list.length), ' · 선행 개념을 ' + P.UNLOCK_MIN_ATTEMPTS + '문제 이상, 정답률 ' + P.UNLOCK_MIN_RATE * 100 + '% 이상 맞히면 다음 개념이 열려.'),
      h('span', { class: 'lockbar-btns' },
        h('button', { class: 'btn small', onclick: () => goTab('learn') }, '배우기'),
        h('button', { class: 'btn small soft', id: 'open-all', onclick: () => { S.settings.skipOrder = true; save(); toast('모든 개념을 열었어. 설정에서 다시 끌 수 있어.'); render(); } }, '전부 열기')
      )
    );
  }

  // ───────── 모의고사(시험모드) ─────────
  const X = () => G.exam;
  const fmtClock = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(Math.floor(m / 60)) + ':' + String(m % 60).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  };
  let examTimer = null;
  function stopExamTimer() {
    if (examTimer) clearInterval(examTimer);
    examTimer = null;
  }
  function startExamTimer() {
    stopExamTimer();
    examTimer = setInterval(() => {
      const ex = view.ex;
      if (!ex || ex.result) return stopExamTimer();
      const left = X().remaining(ex.c);
      const el = document.getElementById('ex-timer');
      if (el) {
        el.textContent = fmtClock(left);
        el.classList.toggle('low', left <= 600);
      }
      if (left <= 0) examSubmit();
    }, 1000);
  }
  function examQuestion() {
    const ex = view.ex;
    if (!ex.q || ex.qIdx !== ex.c.idx) {
      ex.q = G.fromKey(ex.c.paper.keys[ex.c.idx]);
      ex.qIdx = ex.c.idx;
    }
    return ex.q;
  }
  function startExam(resume) {
    let c = resume ? X().cur.load() : null;
    if (!c) c = X().cur.start();
    view.ex = { c, q: null, qIdx: -1, grid: false, confirm: false, result: null };
    startExamTimer();
    goTab('exam');
    window.scrollTo(0, 0);
  }
  function exitExam() {
    stopExamTimer();
    view.ex = null;
    render();
    window.scrollTo(0, 0);
  }
  function examSave() {
    X().cur.save(view.ex.c);
  }
  function examReadOnly() {
    if (view.ex && view.ex.follow) {
      toast('다른 기기의 시험을 보여 주는 중이라 여기서는 보기만 돼. 직접 풀려면 띠의 "끄기"를 눌러.');
      return true;
    }
    return false;
  }
  function examGo(n) {
    if (examReadOnly()) return;
    resetTools();
    const ex = view.ex;
    ex.c.idx = Math.max(0, Math.min(ex.c.answers.length - 1, n));
    ex.grid = false;
    examSave();
    render();
    window.scrollTo(0, 0);
  }
  function examPick(i) {
    if (examReadOnly()) return;
    const ex = view.ex;
    ex.c.answers[ex.c.idx] = ex.c.answers[ex.c.idx] === i ? -1 : i; // 한 번 더 누르면 선택 취소
    examSave();
    render();
  }
  function examIdk() {
    if (examReadOnly()) return;
    const ex = view.ex;
    ex.c.answers[ex.c.idx] = -2;
    examSave();
    if (ex.c.idx < ex.c.answers.length - 1) examGo(ex.c.idx + 1);
    else render();
  }
  function examSubmit() {
    const ex = view.ex;
    if (!ex || ex.result || ex.follow) return; // 따라가며 보는 시험은 제출·기록하지 않음
    stopExamTimer();
    const g = X().grade(ex.c);
    // 푼 기록과 복습에도 반영: 틀리거나 못 푼 문제는 복습 목록으로
    ex.c.paper.keys.forEach((key, i) => {
      try {
        const q = G.fromKey(key);
        P.record(S, q, ex.c.answers[i] >= 0 && ex.c.answers[i] === q.answerIndex);
      } catch (e) {
        /* 없어진 문제는 건너뜀 */
      }
    });
    save();
    X().hist.add(ex.c, g);
    X().cur.clear();
    ex.result = g;
    ex.confirm = false;
    render();
    window.scrollTo(0, 0);
  }

  function examGrid(ex) {
    const c = ex.c;
    const wrap = h('div', { class: 'ex-grid-panel', id: 'ex-grid' });
    c.paper.sections.forEach((s) => {
      const done = c.answers.slice(s.from, s.to).filter((a) => a !== -1).length;
      wrap.appendChild(h('h3', { class: 'ex-sec' }, s.name, h('span', { class: 'muted small' }, ' (' + done + '/' + (s.to - s.from) + ')')));
      const grid = h('div', { class: 'ex-grid' });
      for (let i = s.from; i < s.to; i++) {
        const a = c.answers[i];
        let cls = 'ex-no';
        if (i === c.idx) cls += ' cur';
        else if (a === -2) cls += ' idk';
        else if (a >= 0) cls += ' done';
        grid.appendChild(h('button', { class: cls, 'data-n': i, 'aria-label': i + 1 + '번' + (a >= 0 ? ' 푼 문제' : a === -2 ? ' 모르겠어요' : ' 안 푼 문제'), onclick: () => examGo(i) }, String(i + 1)));
      }
      wrap.appendChild(grid);
    });
    wrap.appendChild(
      h(
        'div',
        { class: 'ex-legend muted small' },
        h('span', null, h('i', { class: 'ex-sw cur' }), '현재'),
        h('span', null, h('i', { class: 'ex-sw done' }), '푼 문제'),
        h('span', null, h('i', { class: 'ex-sw idk' }), '모르겠어요'),
        h('span', null, h('i', { class: 'ex-sw' }), '안 푼 문제')
      )
    );
    return wrap;
  }

  function renderExam(root) {
    const ex = view.ex;
    if (ex.result) return renderExamResult(root);
    const c = ex.c;
    const left = X().remaining(c);
    if (left <= 0 && !ex.follow) {
      examSubmit();
      return;
    }
    const q = examQuestion();
    const sec = c.paper.sections.find((s) => c.idx >= s.from && c.idx < s.to);
    const unanswered = c.answers.filter((a) => a === -1).length;
    const idk = c.answers.filter((a) => a === -2).length;
    root.appendChild(
      h(
        'div',
        { class: 'panel ex-head' },
        h(
          'div',
          { class: 'ex-top' },
          h('strong', null, '모의고사'),
          h('span', { class: 'tag plain' }, '시험모드'),
          h('span', { class: 'ex-timer' + (left <= 600 ? ' low' : ''), id: 'ex-timer', title: '남은 시간' }, fmtClock(left))
        ),
        h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(((c.answers.length - unanswered) / c.answers.length) * 100) + '%' })),
        h(
          'div',
          { class: 'stat-line' },
          h('span', null, sec.name + ' · ' + (c.idx + 1) + '/' + c.answers.length),
          h('span', null, '푼 문제 ' + (c.answers.length - unanswered - idk) + ' · 모르겠어요 ' + idk + ' · 안 푼 문제 ' + unanswered)
        ),
        h(
          'div',
          { class: 'actions' },
          h('button', { class: 'btn small', id: 'ex-grid-btn', 'aria-expanded': String(ex.grid), onclick: () => { ex.grid = !ex.grid; render(); } }, ex.grid ? '번호표 닫기' : '번호표'),
          ex.follow ? null : h('button', { class: 'btn small primary', id: 'ex-submit', onclick: () => { ex.confirm = true; render(); } }, '제출하기'),
          ex.follow ? null : h('button', { class: 'btn small soft', id: 'ex-quit', onclick: () => { ex.quit = true; render(); } }, '나가기')
        ),
        ex.follow ? h('p', { class: 'muted small', id: 'ex-follow-note' }, '다른 기기의 시험을 보여 주는 중이야(보기만 돼). 내 시험 저장과 기록은 그대로야.') : null,
        ex.grid ? examGrid(ex) : null
      )
    );
    if (ex.confirm) {
      root.appendChild(
        h(
          'div',
          { class: 'panel ex-confirm', id: 'ex-confirm', role: 'alertdialog' },
          h('strong', null, '지금 제출할까?'),
          h('p', { class: 'muted small' }, '안 푼 문제 ' + unanswered + '개, 모르겠어요 ' + idk + '개는 오답으로 채점돼. 제출하면 시험이 끝나.'),
          h(
            'div',
            { class: 'actions' },
            h('button', { class: 'btn primary', id: 'ex-submit-yes', onclick: examSubmit }, '제출'),
            h('button', { class: 'btn', id: 'ex-submit-no', onclick: () => { ex.confirm = false; render(); } }, '계속 풀기')
          )
        )
      );
    }
    if (ex.quit) {
      root.appendChild(
        h(
          'div',
          { class: 'panel ex-confirm', id: 'ex-quit-box', role: 'alertdialog' },
          h('strong', null, '시험을 나갈까?'),
          h('p', { class: 'muted small' }, '지금까지 푼 답과 남은 시간은 저장돼서 문제풀이 탭의 "이어서 풀기"로 다시 올 수 있어. 시간은 나가 있는 동안에도 흘러.'),
          h(
            'div',
            { class: 'actions' },
            h('button', { class: 'btn primary', id: 'ex-quit-yes', onclick: exitExam }, '나가기'),
            h('button', { class: 'btn', id: 'ex-quit-no', onclick: () => { ex.quit = false; render(); } }, '계속 풀기')
          )
        )
      );
    }
    const a = c.answers[c.idx];
    root.appendChild(
      h(
        'article',
        { class: 'qcard ex-card', 'data-ex': c.idx },
        h('div', { class: 'qmeta' }, h('span', { class: 'tag' }, '문제 ' + (c.idx + 1)), h('span', { class: 'tag plain' }, sec.short), bookmarkButton(q)),
        h('div', { class: 'qrow' }, h('p', { class: 'qtext' }, q.text), calcButton(q)),
        q.svg ? h('div', { class: 'figure', html: q.svg }) : null,
        h(
          'ol',
          { class: 'choices' },
          q.choices.map((ch, i) =>
            h('li', null, h('button', { class: 'choice' + (a === i ? ' is-picked' : ''), 'aria-pressed': String(a === i), 'data-i': i, onclick: () => examPick(i) }, h('span', { class: 'no' }, NUMS[i]), h('span', { class: 'lab' }, ch.label)))
          )
        ),
        a === -2 ? h('p', { class: 'note' }, '"모르겠어요"로 표시했어. 보기를 고르면 바뀌어.') : null,
        h(
          'div',
          { class: 'actions ex-nav' },
          h('button', { class: 'btn', id: 'ex-prev', disabled: c.idx === 0, onclick: () => examGo(c.idx - 1) }, '이전 문제'),
          h('button', { class: 'btn soft', id: 'ex-idk', onclick: examIdk }, '모르겠어요'),
          c.idx < c.answers.length - 1
            ? h('button', { class: 'btn primary', id: 'ex-next', onclick: () => examGo(c.idx + 1) }, '다음 문제')
            : h('button', { class: 'btn primary', id: 'ex-next', onclick: () => { ex.confirm = true; render(); } }, '제출하기')
        )
      )
    );
  }

  function renderExamResult(root) {
    const ex = view.ex;
    const g = ex.result;
    const c = ex.c;
    const secs = Math.min(X().LIMIT_SEC, Math.floor((Date.now() - c.startedAt) / 1000));
    root.appendChild(
      h(
        'div',
        { class: 'panel ex-result', id: 'ex-result' },
        h('h2', null, g.pass ? '합격권이야! 🎉' : '아쉽다, 불합격 점수야'),
        h('p', { class: 'muted small' }, '평균 ' + g.avg + '점 (합격은 평균 ' + X().PASS_AVG + '점 이상, 과목마다 ' + X().CUT + '점 이상) · 맞힌 문제 ' + g.correct + '/100 · 걸린 시간 ' + fmtClock(secs)),
        g.cutSubjects.length ? h('p', { class: 'note', id: 'ex-cut' }, '과락 과목: ' + g.cutSubjects.join(', ') + ' (' + X().CUT + '점 미만이면 평균이 높아도 불합격이야)') : null,
        h(
          'div',
          { class: 'rows' },
          g.per.map((p) =>
            h(
              'div',
              { class: 'row' },
              h('div', { class: 'row-head' }, h('span', { class: 'name' }, p.name), h('span', { class: 'right' + (p.score < X().CUT ? ' bad-text' : '') }, p.score + '점 (' + p.ok + '/' + p.n + ')')),
              h('div', { class: 'bar cut' + (p.score < X().CUT ? ' low' : '') }, h('i', { style: 'width:' + p.score + '%' }), h('b', { class: 'cutline', style: 'left:' + X().CUT + '%', title: '과락선 ' + X().CUT + '점' }))
            )
          )
        ),
        h(
          'div',
          { class: 'actions' },
          g.wrong.length
            ? h('button', { class: 'btn primary', id: 'ex-review-wrong', onclick: () => { stopExamTimer(); view.mode = 'review'; view.ex = null; view.reviewQueue = g.wrong.slice(); nextQuestion(); goTab('practice'); window.scrollTo(0, 0); } }, '틀린 문제 다시 풀기 (' + g.wrong.length + ')')
            : null,
          h('button', { class: 'btn', id: 'ex-new', onclick: () => startExam(false) }, '새 모의고사'),
          h('button', { class: 'btn soft', id: 'ex-close', onclick: exitExam }, '닫기')
        ),
        h('p', { class: 'note' }, '틀리거나 못 푼 문제는 복습 목록(1일 → 3일 → 7일)에 들어갔어.')
      )
    );
    // 문제별 결과 격자
    const grid = h('div', { class: 'ex-grid-panel' });
    c.paper.sections.forEach((s) => {
      grid.appendChild(h('h3', { class: 'ex-sec' }, s.name));
      const gr = h('div', { class: 'ex-grid' });
      for (let i = s.from; i < s.to; i++) {
        const a = c.answers[i];
        let okk = false;
        try {
          okk = a >= 0 && a === X().answerIndexOf(c.paper.keys[i]);
        } catch (e) {
          okk = false;
        }
        gr.appendChild(
          h('button', { class: 'ex-no ' + (okk ? 'right' : 'wrong'), 'aria-label': i + 1 + '번 ' + (okk ? '정답' : '오답'), title: '눌러서 이 문제를 다시 풀기', onclick: () => { stopExamTimer(); view.mode = 'normal'; view.ex = null; loadKey(c.paper.keys[i]); goTab('practice'); window.scrollTo(0, 0); } }, String(i + 1))
        );
      }
      grid.appendChild(gr);
    });
    root.appendChild(h('div', { class: 'panel' }, h('h3', { class: 'eyebrow' }, '문제별 결과 (눌러서 다시 풀기)'), grid));
  }

  // 문제풀이 화면 맨 위의 모의고사 입구
  function examEntry() {
    const cur = X().cur.load();
    const hist = X().hist.list();
    const last = hist.length ? hist[hist.length - 1] : null;
    return h(
      'div',
      { class: 'exam-entry', id: 'exam-entry' },
      h('div', null, h('strong', null, '모의고사 (시험모드)'), h('p', { class: 'muted small' }, '5과목 × 20문제 = 100문제 · 150분. 합격은 평균 60점 이상, 과목마다 40점 이상이야.' + (last ? ' 최근 결과: 평균 ' + last.avg + '점 ' + (last.pass ? '합격권' : '불합격') : ''))),
      h(
        'div',
        { class: 'actions' },
        cur && X().remaining(cur) > 0 ? h('button', { class: 'btn primary', id: 'exam-resume', onclick: () => startExam(true) }, '이어서 풀기 (' + cur.answers.filter((a) => a !== -1).length + '/100)') : null,
        h('button', { class: cur && X().remaining(cur) > 0 ? 'btn' : 'btn primary', id: 'exam-start', onclick: () => startExam(false) }, '새 모의고사 시작')
      )
    );
  }

  // 문제 카드의 북마크(별) 버튼
  function bookmarkButton(q) {
    if (!q || !q.key) return null;
    const on = X().book.has(q.key);
    return h(
      'button',
      {
        class: 'bm-btn' + (on ? ' on' : ''),
        id: 'bookmark-btn',
        type: 'button',
        'aria-pressed': String(on),
        'aria-label': on ? '북마크 해제' : '북마크',
        title: on ? '북마크 해제' : '북마크: 나중에 복습 탭에서 다시 풀 수 있어',
        onclick: () => {
          const now = X().book.toggle(q.key);
          toast(now ? '북마크했어. 복습 탭에서 다시 풀 수 있어.' : '북마크를 뺐어.');
          render();
        },
      },
      on ? '★ 북마크됨' : '☆ 북마크'
    );
  }

  // "모르겠어요": 고르지 않고 정답과 풀이를 본다(오답으로 기록되고 복습에 들어가)
  function giveUp() {
    if (view.answered || !view.q) return;
    const before = unlockedSet();
    view.answered = true;
    view.chosen = -1;
    view.event = P.record(S, view.q, false);
    view.unlocked = unlockedSet().filter((id) => before.indexOf(id) === -1);
    save();
    render();
    const v = document.querySelector('.verdict');
    if (v && v.scrollIntoView) v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // 약점 개념 집중 풀이
  function startWeak(cid) {
    view.mode = 'weak';
    view.weak = { cid };
    nextQuestion();
    goTab('practice');
    window.scrollTo(0, 0);
  }

  // 복습 탭의 북마크 목록
  function bookmarkPanel() {
    const list = X().book.list();
    const rows = list.slice(0, 50).map((key) => {
      let label = key;
      let cname = '';
      try {
        const m = /^([ts]):([a-z0-9-]+)#/.exec(key);
        const cid = m[1] === 't' ? (G.templates[m[2]] || {}).concept : ((G.staticMap[m[2]] || {}).concepts || [])[0];
        cname = cid && concept(cid) ? concept(cid).name : '';
      } catch (e) {
        cname = '';
      }
      return h(
        'div',
        { class: 'row', 'data-bm': key },
        h('div', { class: 'row-head' }, h('span', { class: 'name' }, cname || key), h('span', { class: 'right' }, h('button', { class: 'btn small', onclick: () => { view.mode = 'normal'; loadKey(key); goTab('practice'); window.scrollTo(0, 0); } }, '풀기'), ' ', h('button', { class: 'btn small soft', 'aria-label': '북마크 해제', onclick: () => { X().book.toggle(key); render(); } }, '빼기'))),
        h('div', { class: 'stat-line' }, h('span', null, label))
      );
    });
    return h(
      'div',
      { class: 'panel', id: 'bookmark-panel' },
      h('h2', null, '북마크 (' + list.length + ')'),
      list.length
        ? h('div', null, h('div', { class: 'rows' }, rows), h('div', { class: 'actions' }, h('button', { class: 'btn primary', id: 'bm-all', onclick: () => { view.mode = 'review'; view.reviewQueue = list.slice(); nextQuestion(); goTab('practice'); window.scrollTo(0, 0); } }, '북마크 전부 풀기')))
        : h('p', { class: 'muted small' }, '문제 위의 ☆ 북마크를 누르면 여기에 모여. 다시 보고 싶은 문제를 골라 둬.')
    );
  }

  // 기록 탭: 약점 개념 + 모의고사 기록
  function weakPanel() {
    const rows = G.concepts
      .map((c) => ({ c, st: P.conceptStat(S, c.id) }))
      .filter((x) => x.st.n >= 3 && x.st.c / x.st.n < 1)
      .sort((a, b) => a.st.c / a.st.n - b.st.c / b.st.n || b.st.n - a.st.n)
      .slice(0, 5);
    return h(
      'div',
      { class: 'panel', id: 'weak-panel' },
      h('h2', null, '약점 개념 TOP 5'),
      rows.length
        ? h(
            'div',
            { class: 'rows' },
            rows.map((x, i) =>
              h(
                'div',
                { class: 'row', 'data-weak': x.c.id },
                h('div', { class: 'row-head' }, h('span', { class: 'name' }, i + 1 + '. ' + x.c.name), h('span', { class: 'right bad-text' }, Math.round((x.st.c / x.st.n) * 100) + '% (' + x.st.c + '/' + x.st.n + ')')),
                h('div', { class: 'stat-line' }, h('span', { class: 'muted small' }, subjectName(x.c.subject)), h('button', { class: 'btn small', onclick: () => startWeak(x.c.id) }, '바로 풀기'))
              )
            )
          )
        : h('p', { class: 'muted small' }, '아직 3문제 이상 푼 개념 중에 틀린 게 없어. 더 풀면 가장 약한 개념 5개를 여기서 바로 풀 수 있게 보여 줄게.')
    );
  }
  function examHistoryPanel() {
    const hs = X().hist.list().slice(-5).reverse();
    if (!hs.length) return null;
    const lastH = hs[0];
    return h(
      'div',
      { class: 'panel', id: 'exam-history' },
      h('h2', null, '모의고사 기록'),
      h('p', { class: 'muted small' }, '가장 최근: ' + new Date(lastH.t).toLocaleDateString('ko-KR') + ' · 평균 ' + lastH.avg + '점 · ' + (lastH.pass ? '합격권' : '불합격')),
      h(
        'div',
        { class: 'rows' },
        lastH.per.map((p) =>
          h(
            'div',
            { class: 'row' },
            h('div', { class: 'row-head' }, h('span', { class: 'name' }, p.name), h('span', { class: 'right' + (p.score < X().CUT ? ' bad-text' : '') }, p.score + '점')),
            h('div', { class: 'bar cut' + (p.score < X().CUT ? ' low' : '') }, h('i', { style: 'width:' + p.score + '%' }), h('b', { class: 'cutline', style: 'left:' + X().CUT + '%' }))
          )
        )
      ),
      hs.length > 1 ? h('p', { class: 'muted small' }, '이전 시험: ' + hs.slice(1).map((e) => e.avg + '점').join(' · ')) : null
    );
  }

  // ───────── 기출 CBT 반복 (내 기출 보관함) ─────────
  const KG = () => G.kigeum;
  // "기출문제만 풀기" 스위치: 켜면 문제풀이가 앱이 만든 문제 대신 내 기출 보관함의 기출만 낸다(고른 과목·개념 안에서).
  function kgOnlyOn() {
    return !!S.settings.kgOnly && !!KG() && KG().count() > 0 && practiceSubject() !== 'code'; // 기술기준은 기출 자료가 없어 제작 문제로
  }
  function enterKgOnly() {
    const sid = practiceSubject();
    const f = S.settings.focus;
    view.mode = 'kigeum';
    view.kg = { filter: { s: { em: 1, power: 2, machine: 3, circuit: 4 }[sid] || 0, cid: f && f !== 'auto' && G.conceptMap[f] ? f : null, from: 0 }, q: null, answered: false, chosen: -1, pin: true };
    kigeumNext();
  }
  function setKgOnly(on) {
    S.settings.kgOnly = !!on;
    save();
    if (on) {
      if (view.mode === 'normal' && kgOnlyOn()) enterKgOnly();
    } else if (view.kg && view.kg.pin) {
      view.mode = 'normal';
      view.kg = null;
      nextQuestion();
    }
    render();
  }
  function kgOnlySwitch() {
    if (!KG() || !KG().count()) return null;
    const noData = practiceSubject() === 'code';
    // 과목 칩 줄의 맨 끝(기술기준 바로 옆)에 붙는 작은 스위치
    return h(
      'label',
      {
        'aria-label': '기출문제만 풀기',
        class: 'switch kg-only kg-chip' + (S.settings.kgOnly ? ' on' : ''),
        for: 'kg-only',
        title: noData ? '기출문제만 풀기: 이 과목은 기출 자료가 없어서 지금은 제작 문제로 나와.' : '기출문제만 풀기: 켜면 앱이 만든 문제 대신 내 기출 보관함의 기출만 나와. 과목·개념은 그대로 고를 수 있어.',
      },
      h('input', { type: 'checkbox', id: 'kg-only', checked: !!S.settings.kgOnly, onchange: (e) => setKgOnly(e.target.checked) }),
      h('span', null, '기출만')
    );
  }
  // 기술기준처럼 기출 자료가 없는 과목에서 스위치가 켜져 있을 때 이유를 알려 준다
  function kgNoDataNote() {
    if (!(KG() && KG().count()) || !S.settings.kgOnly || practiceSubject() !== 'code') return null;
    return h('p', { class: 'muted small', id: 'kg-nodata-note' }, '기술기준은 기출 자료가 없어서 지금은 제작 문제로 나와.');
  }

  function startKigeum(filter) {
    view.mode = 'kigeum';
    view.kg = { filter: Object.assign({ s: 0, cid: null, from: 0 }, filter || {}), q: null, answered: false, chosen: -1 };
    kigeumNext();
    goTab('practice');
  }
  // 연속 3정답 보너스: 같은 개념의 기출·CBT를 최대 3문제 풀고 원래 하던 곳으로 돌아간다
  function startKigeumSet(cid) {
    const back = { mode: view.mode };
    view.mode = 'kigeum';
    view.kg = { filter: { s: 0, cid, from: 0 }, q: null, answered: false, chosen: -1, back, set: { n: Math.min(3, KG().conceptCount(cid)), done: 0, right: 0 } };
    view.kgNext = null;
    kigeumNext();
    goTab('practice');
    window.scrollTo(0, 0);
  }
  function finishKigeumSet() {
    const k = view.kg;
    const back = k && k.back ? k.back.mode : 'normal';
    const msg = k && k.set ? '기출·CBT ' + k.set.n + '문제 중 ' + k.set.right + '문제 맞혔어!' : '';
    view.mode = back === 'kigeum' || back === 'exam' ? 'normal' : back;
    view.kg = null;
    nextQuestion();
    render();
    window.scrollTo(0, 0);
    if (msg) toast(msg);
  }
  function exitKigeum() {
    view.mode = 'normal';
    view.kg = null;
    nextQuestion();
    render();
    window.scrollTo(0, 0);
  }
  function kigeumNext() {
    resetTools();
    const k = view.kg;
    k.q = KG().pick(k.filter, null, k.q && k.q.id);
    k.answered = false;
    k.chosen = -1;
  }
  function kigeumAnswer(i) {
    const k = view.kg;
    if (!k || !k.q || k.answered) return;
    k.answered = true;
    k.chosen = i;
    if (k.set) {
      k.set.done += 1;
      if (i + 1 === k.q.a) k.set.right += 1;
    }
    KG().record(k.q.id, i + 1 === k.q.a);
    kgxPeek(k.q);
    render();
    const v = document.querySelector('.verdict');
    if (v && v.scrollIntoView) v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  // 아예 모를 때: 보기를 고르지 않고 정답과 해설부터 본다(틀린 것으로 기록해서 나중에 다시 나옴)
  function kigeumPeek() {
    const k = view.kg;
    if (!k || !k.q || k.answered) return;
    k.answered = true;
    k.chosen = -1;
    if (k.set) k.set.done += 1;
    KG().record(k.q.id, false);
    kgxPeek(k.q);
    render();
    const v = document.querySelector('.verdict');
    if (v && v.scrollIntoView) v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function kgFilterLabel(f) {
    const parts = [];
    if (f.cid) parts.push(concept(f.cid).name);
    if (f.rest) parts.push('단락 없는 기출' + (f.topic ? ' · ' + KG().topicName(f.topic) : ''));
    if (f.s) parts.push(KG().SUBJECTS[f.s]);
    if (f.from) parts.push(f.from + '년 이후');
    if (G.kigeum.getRecent().on) parts.push('최신 기출만 · ' + recentLabel());
    return parts.length ? parts.join(' · ') : '전체 기출';
  }

  // ───────── 기출 해설: 맞히든 틀리든 AI가 달아 준다 ─────────
  const KGX_KEY = 'gisa-kg-expl';
  const kgxRead = () => lsGet(KGX_KEY) || {};
  function kgxSave(id, text) {
    const m = kgxRead();
    delete m[id];
    m[id] = text;
    const keys = Object.keys(m);
    keys.slice(0, Math.max(0, keys.length - 300)).forEach((k) => delete m[k]);
    lsSet(KGX_KEY, m);
  }
  function kgxPrompt(q, chosen) {
    const lines = [
      '너는 한국 전기기사 필기시험을 준비하는 학생의 튜터야. 학생은 이론을 거의 몰라. 아래 기출문제의 해설을 써 줘.',
      '규칙:',
      '- 반말(~야, ~해)로, 쉬운 말과 일상 비유로. 전문용어는 처음 나올 때 한 번 풀어 줘.',
      '- 마크다운 표·제목·굵게(**)는 쓰지 말고, 아래 번호 순서의 짧은 글로 써.',
      '- "정답"으로 주어진 번호를 기준으로 설명해. 다만 계산해 보니 그 보기가 도저히 안 나오거나 개념과 어긋나면 지어내서 맞추지 말고 "이 정답은 확인이 필요해"라고 솔직히 말해.',
      '- 확실하지 않은 공식·수치는 지어내지 말고 "확실하지 않아"라고 말해.',
      '형식:',
      '1) 정답과 한 줄 이유',
      '2) 핵심 개념을 쉬운 말로 (필요하면 비유 하나)',
      '3) 풀이 과정 (계산 문제면 식과 숫자를 단계별로, 개념 문제면 판단 순서)',
      '4) 나머지 보기가 왜 아닌지 한 줄씩',
      '5) 기억할 점 한 줄',
      '',
      '[기출문제] ' + KG().SUBJECTS[q.s] + ' · ' + q.exam + ' ' + q.n + '번',
      q.q,
    ];
    q.c.forEach((c, i) => lines.push(NUMS[i] + ' ' + c));
    lines.push('정답(출처 자료 기준): ' + q.a + '번');
    lines.push(chosen < 0 ? '학생은 문제를 전혀 몰라서 답을 고르지 않고 해설부터 보려고 해. 처음 배우는 사람 눈높이로 천천히 설명해 줘.' : '학생이 고른 답: ' + (chosen + 1) + '번 (' + (chosen + 1 === q.a ? '맞혔어' : '틀렸어') + ')');
    return lines.join('\n');
  }
  let kgxCtl = null;
  // AI가 사용량 한도 등으로 안 되면 한 번 알려 주고, AI 없이 기본 설명으로 이어 간다(10분 뒤 자동으로 다시 시도)
  if (G.aiTutor && G.aiTutor.onTrouble) {
    G.aiTutor.onTrouble((on) => {
      if (on) toast('AI가 지금 안 돼서(사용량이 다 됐을 수 있어) 잠시 AI 없이 기본 설명으로 보여 줄게. 10분 뒤 다시 써 볼게.');
      else toast('AI가 다시 돼.');
    });
  }
  const putText = (el, t, o) => (G.mathUi && G.mathUi.setText ? G.mathUi.setText(el, t, Object.assign({ follow: !(o && o.now) }, o)) : el && (el.textContent = t)); // 쓰는 중에는 화면도 따라 내려감
  // 기출 해설을 AI에게 자동으로 묻지 않는다. 예전에 받아 둔 해설만 꺼내 오고, 새로 받는 건 "AI 해설 받기" 를 눌렀을 때만.
  function kgxPeek(q) {
    const k = view.kg;
    if (!k) return;
    const cached = kgxRead()[q.id];
    k.expl = cached ? { id: q.id, state: 'done', text: cached } : null;
  }
  function kgxLoad(q, chosen) {
    const k = view.kg;
    if (kgxCtl) kgxCtl.abort();
    kgxCtl = null;
    const cached = kgxRead()[q.id];
    if (cached) {
      k.expl = { id: q.id, state: 'done', text: cached };
      return;
    }
    if (!G.aiTutor || !G.aiTutor.available()) {
      k.expl = { id: q.id, state: 'none', text: '' };
      return;
    }
    k.expl = { id: q.id, state: 'loading', text: '' };
    kgxCtl = new AbortController();
    const mine = k.expl;
    G.aiTutor
      .ask(kgxPrompt(q, chosen), {
        signal: kgxCtl.signal,
        onText: (t) => {
          mine.text = t;
          const el = document.getElementById('kg-expl-body');
          if (el && view.kg && view.kg.expl === mine) putText(el, t); // 쓰는 중에도 수식은 세로 분수로
        },
      })
      .then((res) => {
        mine.state = 'done';
        mine.text = res.text;
        kgxSave(q.id, res.text);
        if (view.kg && view.kg.expl === mine) render();
      })
      .catch((e) => {
        if (e && e.code === 'cancelled') return;
        mine.state = 'error';
        if (view.kg && view.kg.expl === mine) render();
      });
  }
  // 이 기출과 이어진 개념의 설명(앱 안에 들어 있어서 AI 없이도 나옴)
  function kgStaticBlock(q) {
    const c = (q.cids || []).map((id) => concept(id)).filter(Boolean)[0];
    if (!c) return null;
    const e = G.conceptEasy && G.conceptEasy[c.id];
    return h(
      'section',
      { class: 'ex kg-static', id: 'kg-static' },
      h('h3', null, '이 문제의 개념 · ' + c.name),
      c.card ? h('p', null, c.card) : null,
      e && e.talk ? e.talk.slice(0, 2).map((t) => h('p', null, t)) : null,
      c.formula ? h('p', { class: 'formula' }, '공식: ' + c.formula) : null,
      c.remember ? h('p', { class: 'note' }, '기억할 점: ' + c.remember) : null,
      h('button', { class: 'btn small soft', type: 'button', id: 'kg-open-unit', onclick: () => openUnit(c.id) }, '이 개념 단락 열기')
    );
  }
  function kgExplainBlock(k, q) {
    const x = k.expl && k.expl.id === q.id ? k.expl : null;
    const stat = kgStaticBlock(q);
    let ai;
    if (!x) {
      const sup = !!(G.aiTutor && G.aiTutor.supported && G.aiTutor.supported());
      if (G.aiTutor && G.aiTutor.available && G.aiTutor.available()) ai = h('div', { class: 'actions' }, h('button', { class: 'btn soft', type: 'button', id: 'kg-expl-ask', onclick: () => { kgxLoad(q, k.chosen); render(); } }, 'AI 해설 받기'));
      else if (sup) ai = h('p', { class: 'note', id: 'kg-expl-none' }, '지금은 AI 해설을 쓸 수 없어(사용량이 다 됐거나 AI를 꺼 둔 상태일 수 있어). 위 개념 설명과 정답으로 확인해 줘.');
      else ai = null;
      return h('div', null, stat, ai);
    }
    return h(
      'div',
      null,
      stat,
      h(
        'section',
        { class: 'ex kg-expl', id: 'kg-expl' },
        h('h3', null, 'AI 해설'),
        x.state === 'error'
          ? h('p', { class: 'note' }, '해설을 불러오지 못했어. 위 개념 설명으로 확인해 줘. ', h('button', { class: 'btn small', id: 'kg-expl-retry', onclick: () => { kgxLoad(q, k.chosen); render(); } }, '다시 시도'))
          : h('p', { class: 'kg-expl-body', id: 'kg-expl-body' }, x.text || '해설을 쓰는 중…'),
        x.state === 'done' ? h('p', { class: 'muted small' }, 'AI가 쓴 해설이라 틀릴 수 있어. 기출 원문에는 공식 해설이 없고, 정답은 가져온 자료를 따랐어.') : null,
        x.state === 'done' ? kgMoreSlot(x, q) : null
      )
    );
  }
  // 해설을 읽고도 모르겠을 때 "추가 설명"(받은 설명은 x.more 에 남아서 화면이 다시 그려져도 유지)
  function kgMoreSlot(x, q) {
    const slot = h('div', { class: 'more-slot' });
    if (!G.explainMore) return slot;
    x.more = x.more || { rounds: [] };
    G.explainMore.mount(slot, { topic: KG().SUBJECTS[q.s] + ' 기출 ' + q.exam + ' ' + q.n + '번 해설', context: q.q + ' / 보기: ' + q.c.join(' | ') + ' / 정답 ' + q.a + '번', base: x.text, state: x.more });
    return slot;
  }

  function renderKigeum(root) {
    const k = view.kg;
    const f = k.filter;
    const sum = KG().summary(f);
    const subjSel = h(
      'select',
      { id: 'kg-subject', 'aria-label': '기출 과목', onchange: (e) => { f.s = Number(e.target.value); f.cid = null; f.topic = null; kigeumNext(); render(); } },
      h('option', { value: '0' }, '전체 과목'),
      Object.keys(KG().SUBJECTS).map((n) => h('option', { value: n }, KG().SUBJECTS[n]))
    );
    subjSel.value = String(f.s);
    const yr = KG().years();
    const yearSel = h(
      'select',
      { id: 'kg-year', 'aria-label': '기출 연도', onchange: (e) => { f.from = Number(e.target.value); kigeumNext(); render(); } },
      h('option', { value: '0' }, '모든 연도'),
      [2010, 2015, 2018, 2020].filter((y) => yr && yr.max >= y).map((y) => h('option', { value: String(y) }, y + '년 이후'))
    );
    yearSel.value = String(f.from);
    root.appendChild(
      h(
        'div',
        { class: 'panel' },
        h('h2', null, k.pin ? '문제풀이 · 기출만' : '기출 CBT 반복'),
        k.pin ? subjectChips(true) : null,
        k.pin ? kgNoDataNote() : null,
        h('p', { class: 'muted small' }, kgFilterLabel(f) + ' · 풀 수 있는 문제 ' + sum.total + '개 · 푼 문제 ' + sum.tried + '개 중 마지막에 맞힌 것 ' + sum.right + '개. 안 푼 문제 → 틀린 문제 순으로 먼저 나와.'),
        h('div', { class: 'field kg-filters' }, k.pin ? null : subjSel, yearSel),
        f.cid ? h('div', { class: 'chips' }, h('button', { class: 'chip', id: 'kg-clear-cid', onclick: () => { f.cid = null; kigeumNext(); render(); } }, concept(f.cid).name + ' ✕')) : null,
        f.rest ? h('div', { class: 'chips' }, h('button', { class: 'chip', id: 'kg-clear-rest', onclick: () => { f.rest = false; f.topic = null; kigeumNext(); render(); } }, '단락 없는 기출' + (f.topic ? ' · ' + KG().topicName(f.topic) : '') + ' ✕')) : null,
        k.set ? h('p', { class: 'note', id: 'kg-set-note' }, '연속 3정답 보너스 · 기출·CBT ' + k.set.n + '문제 중 ' + k.set.done + '문제 풀었어 (맞힌 ' + k.set.right + '개)') : null,
        h(
          'div',
          { class: 'actions' },
          k.pin ? null : h('button', { class: 'btn', id: 'kg-exit', onclick: k.set ? finishKigeumSet : exitKigeum }, k.set ? '← 원래 문제로 돌아가기' : '← 문제풀이로 돌아가기'),
          k.q ? k.q.cids.map((cid) => h('button', { class: 'btn small soft', 'data-unit-top': cid, onclick: () => { view.mode = 'normal'; view.kg = null; openUnit(cid); } }, '단락 보기: ' + concept(cid).name)) : null
        )
      )
    );
    const q = k.q;
    if (!q) {
      root.appendChild(h('div', { class: 'empty', id: 'kg-empty' }, '이 조건에 맞는 기출 문제가 없어. 과목이나 연도를 바꿔 봐.'));
      return;
    }
    const ok = k.answered && k.chosen + 1 === q.a;
    const st = KG().stat(q.id);
    root.appendChild(
      h(
        'article',
        { class: 'qcard kg-card', 'aria-live': 'polite', 'data-kg': q.id },
        h(
          'div',
          { class: 'qmeta' },
          h('span', { class: 'tag' }, KG().SUBJECTS[q.s]),
          h('span', { class: 'tag origin kg' }, '기출 ' + q.exam + ' · ' + q.n + '번'),
          q.p !== null ? h('span', { class: 'tag plain' }, '정답률 ' + q.p + '%') : null,
          !k.answered ? h('button', { class: 'btn small soft kg-peek', id: 'kg-peek', onclick: kigeumPeek }, '해설 보기') : null,
          q.f > 1 ? h('span', { class: 'tag plain' }, q.f + '회 출제') : null,
          st && !k.answered ? h('span', { class: 'tag review' }, st.last ? '전에 맞힘' : '전에 틀림') : null
        ),
        h('p', { class: 'qtext' }, q.q),
        h(
          'ol',
          { class: 'choices' },
          q.c.map((label, i) => {
            let cls = 'choice';
            if (k.answered) cls += i + 1 === q.a ? ' is-correct' : i === k.chosen ? ' is-wrong' : ' is-dim';
            return h('li', null, h('button', { class: cls, disabled: k.answered, onclick: () => kigeumAnswer(i), 'data-i': i }, h('span', { class: 'no' }, NUMS[i]), h('span', { class: 'lab' }, label)));
          })
        ),
        k.answered
          ? h(
              'div',
              null,
              h('div', { class: 'verdict ' + (ok ? 'ok' : 'bad'), role: 'status' }, ok ? '정답!' : k.chosen < 0 ? '모르면 해설로 배우면 돼' : '아쉽다, 오답이야', h('small', null, '정답은 ' + NUMS[q.a - 1] + '번 · ' + q.c[q.a - 1])),
              kgExplainBlock(k, q),
              q.cids.length
                ? h(
                    'div',
                    { class: 'actions' },
                    q.cids.map((cid) => h('button', { class: 'btn small soft', 'data-unit': cid, onclick: () => { view.mode = 'normal'; view.kg = null; openUnit(cid); } }, '이 개념 공부: ' + concept(cid).name))
                  )
                : null,
              h(
                'div',
                { class: 'actions' },
                k.set && k.set.done >= k.set.n
                  ? h('button', { class: 'btn primary', id: 'kg-finish', onclick: finishKigeumSet }, '기출 ' + k.set.n + '문제 끝 (' + k.set.right + '개 정답) · 돌아가기')
                  : h('button', { class: 'btn primary', id: 'kg-next', onclick: () => { kigeumNext(); render(); window.scrollTo(0, 0); } }, k.set ? '다음 기출 (' + k.set.done + '/' + k.set.n + ')' : '다음 기출')
              )
            )
          : null
      )
    );
  }

  // 연습 화면 맨 위의 기출 입구
  function kigeumEntry() {
    if (!KG()) return null;
    const n = KG().count();
    if (!n) {
      return h('p', { class: 'muted small kg-hint', id: 'kg-hint' }, '내가 가진 기출·CBT 문제 파일이 있으면 ', h('button', { class: 'btn small', onclick: () => goTab('settings') }, '설정 → 내 기출 보관함'), '에서 가져와서 여기서 반복해 풀 수 있어.');
    }
    return h('div', { class: 'actions kg-entry' }, h('button', { class: 'btn', id: 'kg-open', onclick: () => startKigeum({}) }, '기출 CBT 풀기 (' + n + '문제)'));
  }

  // 설정: 내 기출 보관함
  // 보관함 현황: 과목별·연도별 문제 수, 개념에 이어진 수(이전에 넣은 것과 합쳐서 같은 번호는 한 번만 센다)
  function kigeumOverview() {
    const o = KG().overview();
    const SJ = { 1: '전기자기학', 2: '전력공학', 3: '전기기기', 4: '회로이론·제어공학' };
    return h(
      'div',
      { class: 'kg-overview', id: 'kg-overview' },
      h('div', { class: 'kg-subj' }, [1, 2, 3, 4].map((k) => h('span', { class: 'tag plain', 'data-subj': k }, SJ[k] + ' ' + (o.bySubject[k] || 0)))),
      S.settings.recentOnly ? h('p', { class: 'note', id: 'kg-recent-note' }, '최신 기출만 보기가 켜져 있어. ' + recentLabel() + ' 범위의 ' + G.kigeum.recentCount().inRange + '문제만 풀이와 빈출 별에 써.') : null,
      h('p', { class: 'muted small' }, '단락(개념)에 이어진 기출 ' + o.linked + '문제 · 단락이 없는 기출 ' + o.rest + '문제. 같은 문제를 여러 번 가져와도 한 번만 세어서 합쳐져.'),
      h(
        'details',
        { class: 'kg-years' },
        h('summary', null, '연도별로 보기'),
        h('div', { class: 'kg-year-grid' }, o.byYear.map(([y, c]) => h('span', { class: 'kg-year' }, h('b', null, y + '년'), ' ' + c + '문제')))
      )
    );
  }

  function kigeumSettings() {
    const n = KG().count();
    const yr = KG().years();
    const m = view.kgMsg;
    const file = h('input', {
      type: 'file',
      id: 'kg-file',
      accept: 'application/json,.json',
      onchange: async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const text = await f.text();
          const r = await KG().importText(text);
          view.kgMsg = {
            ok: true,
            text:
              '파일에서 ' + r.added + '문제를 읽었어: 새로 ' + r.fresh + '문제 추가' + (r.existing ? ', 이미 있던 ' + r.existing + '문제는 그대로 합쳐짐' : '') + (r.skipped ? ' (쓸 수 없는 ' + r.skipped + '개는 건너뜀)' : '') + '. 보관함은 이제 총 ' + r.total + '문제야.',
          };
        } catch (err) {
          view.kgMsg = { ok: false, text: err.message || String(err) };
        }
        render();
      },
    });
    return h(
      'div',
      { class: 'panel kg-bank' },
      h('p', { class: 'muted small' }, '기출·CBT 문제 파일(JSON)을 가져오면 이 브라우저에만 저장돼. 사이트나 서버에는 올라가지 않고, 공유 링크로도 새지 않아. 다른 기기에서 쓰려면 거기서도 가져와야 해.'),
      h('p', { id: 'kg-total' }, n ? h('strong', null, '보관함 총 ' + n + '문제' + (yr ? ' · ' + yr.min + '~' + yr.max + '년' : '')) : '보관함이 비어 있어.'),
      n ? kigeumOverview() : null,
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'recent-years' }, h('strong', null, '최신 기출 범위'), h('br'), h('span', { class: 'muted small' }, '머리글의 달력 아이콘으로 켜고 끄고, 켰을 때 쓸 범위를 여기서 골라. 계정에 저장돼.')),
        (() => {
          const sel = h('select', { id: 'recent-years', onchange: (e) => { S.settings.recentYears = Number(e.target.value); save(); applyTheme(); if (view.kg) kigeumNext(); render(); } }, RECENT_YEARS.map((y) => h('option', { value: String(y) }, '최근 ' + y + '년')));
          sel.value = String(RECENT_YEARS.indexOf(Number(S.settings.recentYears)) >= 0 ? Number(S.settings.recentYears) : 7);
          return sel;
        })()
      ),
      h('div', { class: 'field' }, h('label', { for: 'kg-file' }, '기출 문제 파일 가져오기'), file),
      m && m.text ? h('p', { class: 'msg ' + (m.ok ? 'ok' : 'err'), id: 'kg-msg', role: 'status' }, m.text) : null,
      n
        ? h(
            'div',
            { class: 'actions' },
            h('button', { class: 'btn', id: 'kg-export', onclick: () => exportBank() }, '보관함 파일로 저장'),
            h('button', { class: 'btn', id: 'kg-reclass', onclick: async () => { await KG().reclassify(); view.kgMsg = { ok: true, text: '개념 연결을 다시 계산했어.' }; render(); } }, '개념 연결 다시 계산'),
            h('button', { class: 'btn', id: 'kg-clear', onclick: async () => { await KG().clear(); view.kgMsg = { ok: true, text: '보관함을 비웠어.' }; render(); } }, '보관함 비우기')
          )
        : null
    );
  }

  // 보관함을 JSON 파일로 저장(드라이브에 올려서 다른 곳에서 쓰거나 백업). 앱의 downloads 기능이 있으면 그걸로, 없으면 브라우저 저장.
  async function exportBank() {
    const name = 'gisa-kigeum-' + G.today.kstToday() + '.json';
    const text = KG().exportText();
    let ok = false;
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl && dl.save) {
        await dl.save({ filename: name, data: new Blob([text], { type: 'application/json' }) });
        ok = true;
      }
    } catch (e) {
      /* 아래 방법으로 */
    }
    if (!ok) {
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        ok = true;
      } catch (e) {
        /* 막혔을 때 */
      }
    }
    view.kgMsg = { ok, text: ok ? '보관함 ' + KG().count() + '문제를 ' + name + ' 로 저장했어. 파일을 구글드라이브에 올려 주면 돼.' : '이 환경에서는 파일 저장이 막혀 있어. 원래 가져왔던 JSON 파일을 올려 줘.' };
    render();
  }

  function renderPractice(root) {
    if (view.mode === 'kigeum' && view.kg && view.kg.pin && !kgOnlyOn()) { view.mode = 'normal'; view.kg = null; nextQuestion(); }
    if (view.mode === 'kigeum' && view.kg) return renderKigeum(root);
    if (view.mode === 'normal' && kgOnlyOn()) {
      enterKgOnly();
      return renderKigeum(root);
    }
    root.appendChild(h('div', { class: 'panel' }, subjectChips(view.mode === 'normal'), view.mode === 'normal' ? kgNoDataNote() : null, lockBar(), subjectReady() && view.mode !== 'review' && view.mode !== 'drill' ? conceptPicker() : null, view.mode === 'normal' ? kigeumEntry() : null));
    const b = modeBanner();
    if (b) root.appendChild(b);
    root.appendChild(questionCard());
  }

  // ───────── 모의고사 탭 ─────────
  function renderExamTab(root) {
    if (view.ex) return renderExam(root);
    root.appendChild(h('div', { class: 'panel' }, h('h2', null, '모의고사'), examEntry()));
    const hp = examHistoryPanel();
    if (hp) root.appendChild(hp);
    else root.appendChild(h('p', { class: 'muted small' }, '아직 본 모의고사가 없어. 한 번 보면 과목별 점수가 여기 쌓여.'));
  }

  // ───────── 배우기 탭 ─────────
  function lessonIndex(id) {
    return G.lessons.findIndex((l) => l.id === id);
  }
  function firstUnread() {
    return G.lessons.find((l) => !S.lessons[l.id]) || null;
  }
  function openLesson(id) {
    rememberScroll();
    const l = G.lessonMap[id];
    view.lessonId = id;
    view.exampleKey = l && l.example ? 't:' + l.example.replace('#', '#') : null;
    view.quiz = null;
    view.tab = 'learn';
    render();
    window.scrollTo(0, 0);
  }
  function finishLesson(l) {
    P.markLessonRead(S, l.id);
    save();
  }
  function newQuiz(cid) {
    const tpls = G.templatesFor(cid);
    const t = tpls[Math.floor(Math.random() * tpls.length)];
    view.quiz = { q: G.generate(t.id, G.rng.newSeed()), chosen: -1 };
  }

  // 검색: 용어 해설 · 개념(레슨·단락) · 그 개념의 문제 유형을 한 번에
  function searchPanel(listEl) {
    const box = h('div', { class: 'search-results', id: 'search-results', 'aria-live': 'polite' });
    const input = h('input', {
      class: 'search-input',
      id: 'search-input',
      type: 'search',
      placeholder: '궁금한 개념·용어 검색 (예: 역률, 임피던스, 슬립)',
      'aria-label': '개념·용어 검색',
      autocomplete: 'off',
    });
    input.value = view.search || '';
    input.addEventListener('input', () => {
      view.search = input.value;
      if (listEl) listEl.hidden = !!view.search.trim();
      fillSearch(box);
    });
    fillSearch(box);
    return h('div', { class: 'panel search-panel' }, h('label', { class: 'search-label', for: 'search-input' }, '무엇이 궁금해?'), input, box);
  }

  const snippet = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t);

  function fillSearch(box) {
    box.textContent = '';
    const q = (view.search || '').trim();
    if (!q) return;
    const r = G.search(q);
    if (!r.terms.length && !r.concepts.length) {
      box.appendChild(h('p', { class: 'muted small', id: 'search-empty' }, '"' + q + '"에 맞는 게 없어. 다른 말로 검색해 봐. (예: 옴, 전력, 변압기)'));
      return;
    }
    if (r.terms.length) {
      box.appendChild(h('h3', { class: 'group-title eyebrow' }, '용어 해설 ' + r.terms.length));
      r.terms.slice(0, 8).forEach((t) =>
        box.appendChild(h('button', { class: 'wiki-item', type: 'button', 'data-term': t.id }, h('strong', null, t.name), h('span', null, t.brief)))
      );
    }
    if (r.concepts.length) {
      box.appendChild(h('h3', { class: 'group-title eyebrow' }, '개념과 문제 ' + r.concepts.length));
      r.concepts.slice(0, 10).forEach(({ c, points, via }) => {
        const lesson = G.lessonFor(c.id);
        const st = P.conceptStat(S, c.id);
        box.appendChild(
          h(
            'div',
            { class: 'tile search-concept', 'data-concept': c.id },
            h('div', { class: 'row-head' }, h('strong', { class: 'name' }, c.name), h('span', { class: 'tag plain' }, c.group)),
            h('p', { class: 'muted small' }, snippet(c.card, 110)),
            via ? h('p', { class: 'muted small' }, '“' + via + '” 용어와 이어진 개념') : null,
            st && st.n ? h('p', { class: 'muted small' }, '푼 문제 ' + st.n + '개 · 정답률 ' + Math.round((100 * st.c) / st.n) + '%') : null,
            points.length
              ? h(
                  'div',
                  { class: 'search-points' },
                  points.map((p) => h('button', { class: 'btn small soft', type: 'button', 'data-point': ptKey(p), onclick: () => { view.search = ''; startDrill(c.id, ptKey(p)); } }, '문제 유형: ' + p.t))
                )
              : null,
            h(
              'div',
              { class: 'actions' },
              lesson ? h('button', { class: 'btn small', type: 'button', 'data-lesson': lesson.id, onclick: () => openLesson(lesson.id) }, '레슨 읽기') : null,
              h('button', { class: 'btn small', type: 'button', 'data-unit': c.id, onclick: () => openUnit(c.id) }, '단락 보기'),
              h('button', { class: 'btn small primary', type: 'button', 'data-drill': c.id, onclick: () => { view.search = ''; startDrill(c.id, null); } }, '문제 풀기')
            )
          )
        );
      });
    }
    if (G.mathUi) G.mathUi.typeset(box);
    if (G.wikiUi) G.wikiUi.link(box);
  }

  function renderLearnList(outer) {
    // 검색어가 있는 동안에는 레슨 목록을 숨기고 결과만 보여 준다(입력 중에 화면을 다시 그리지 않으려고 hidden으로 처리)
    const root = h('div', { id: 'learn-lists' });
    root.hidden = !!(view.search || '').trim();
    outer.appendChild(searchPanel(root));
    outer.appendChild(root);
    const done = G.lessons.filter((l) => S.lessons[l.id]).length;
    const next = firstUnread();
    root.appendChild(
      h(
        'div',
        { class: 'panel' },
        h('h2', null, '배우기'),
        h('p', { class: 'muted small' }, '아무것도 모르는 상태에서 시작해서 한 단계씩 나아가는 순서야. 읽고 → 예제를 따라가고 → 확인 문제를 풀어. 레슨을 읽으면 그 개념의 문제도 열려.'),
        starLegend(),
        animGallery(),
        h(
          'div',
          { class: 'tile progress-tile' },
          h('div', { class: 'stat-line' }, h('span', null, '읽은 레슨'), h('span', null, done + ' / ' + G.lessons.length)),
          h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round((100 * done) / G.lessons.length) + '%' })),
          h('button', { class: 'btn primary', id: 'continue-lesson', onclick: () => openLesson((next || G.lessons[0]).id) }, next ? (done ? '이어서 읽기: ' : '처음부터 시작: ') + next.title : '처음부터 다시 보기')
        )
      )
    );
    G.lessonParts.forEach((part) => {
      root.appendChild(h('h3', { class: 'group-title eyebrow' }, part));
      root.appendChild(
        h(
          'div',
          { class: 'rows' },
          G.lessons
            .filter((l) => l.part === part)
            .map((l) => {
              const read = !!S.lessons[l.id];
              const c = l.concept ? concept(l.concept) : null;
              const st = c ? P.conceptStat(S, c.id) : null;
              const open = c ? P.isUnlocked(S, c.id) : true;
              return h(
                'button',
                { class: 'row lesson-row', 'data-lesson': l.id, onclick: () => openLesson(l.id) },
                h(
                  'span',
                  { class: 'row-head' },
                  h('span', { class: 'lesson-no' }, lessonIndex(l.id) + 1),
                  h('span', { class: 'name' }, c ? starBadge(c.id) : null, l.title, c ? animBadge(c.id) : null),
                  h('span', { class: 'right' }, read ? h('span', { class: 'state open' }, '읽음') : null)
                ),
                h('span', { class: 'stat-line' }, h('span', null, l.goal)),
                c
                  ? h('span', { class: 'stat-line' }, h('span', null, open ? '문제 ' + st.n + '개 풀이 · 정답률 ' + pct(st.c, st.n) : '문제 잠김 · 이 레슨을 읽으면 열려'), h('span', null, subjectName(c.subject)))
                  : null
              );
            })
        )
      );
    });
  }

  function exampleBlock(l) {
    if (!view.exampleKey) return null;
    let q;
    try {
      q = G.fromKey(view.exampleKey);
    } catch (e) {
      return null;
    }
    const steps = q.explain.steps.map((s) => (s.indexOf('검산: ') === 0 ? h('li', { class: 'check' }, s) : h('li', null, s)));
    return h(
      'section',
      { class: 'example' },
      h('div', { class: 'example-head' }, h('span', { class: 'eyebrow' }, '예제 풀이'), h('span', { class: 'qid' }, q.key)),
      h('p', { class: 'qtext' }, q.text),
      q.svg ? h('div', { class: 'figure', html: q.svg }) : null,
      h(
        'ol',
        { class: 'choices' },
        q.choices.map((c, i) => h('li', null, h('div', { class: 'choice' + (c.correct ? ' is-correct' : ' is-dim') }, h('span', { class: 'no' }, NUMS[i]), h('span', { class: 'lab' }, c.label))))
      ),
      h('h3', null, '풀이'),
      h('ol', { class: 'steps' }, steps),
      h('p', { class: 'lead' }, '답: ' + q.explain.conclusion),
      h(
        'button',
        {
          class: 'btn soft',
          id: 'another-example',
          onclick: () => {
            view.exampleKey = 't:' + l.example.split('#')[0] + '#' + G.rng.newSeed();
            render();
            const ex = document.querySelector('.example');
            if (ex && ex.scrollIntoView) ex.scrollIntoView({ block: 'start' });
          },
        },
        '다른 숫자로 예제 보기'
      )
    );
  }

  function quizBlock(l) {
    if (!l.concept) return null;
    if (!view.quiz) newQuiz(l.concept);
    const qz = view.quiz;
    const q = qz.q;
    const answered = qz.chosen >= 0;
    const kids = [
      h('div', { class: 'example-head' }, h('span', { class: 'eyebrow' }, '바로 확인'), h('span', { class: 'qid' }, q.key)),
      h('p', { class: 'qtext' }, q.text),
      q.svg ? h('div', { class: 'figure', html: q.svg }) : null,
      h(
        'ol',
        { class: 'choices' },
        q.choices.map((c, i) => {
          let cls = 'choice';
          if (answered) cls += c.correct ? ' is-correct' : i === qz.chosen ? ' is-wrong' : ' is-dim';
          return h(
            'li',
            null,
            h(
              'button',
              {
                class: cls,
                disabled: answered,
                'data-qi': i,
                onclick: () => {
                  qz.chosen = i;
                  P.record(S, q, c.correct);
                  finishLesson(l);
                  render();
                },
              },
              h('span', { class: 'no' }, NUMS[i]),
              h('span', { class: 'lab' }, c.label)
            )
          );
        })
      ),
    ];
    if (answered) {
      const ok = q.choices[qz.chosen].correct;
      kids.push(h('div', { class: 'verdict ' + (ok ? 'ok' : 'bad') }, ok ? '정답!' : '아쉽다, 오답이야', h('small', null, q.choices[qz.chosen].why)));
      if (!ok) kids.push(h('p', { class: 'note' }, '정답 ' + NUMS[q.answerIndex] + '번: ' + q.choices[q.answerIndex].why));
      kids.push(h('p', { class: 'lead' }, q.explain.conclusion));
      kids.push(h('button', { class: 'btn soft', id: 'quiz-next', onclick: () => { newQuiz(l.concept); render(); } }, '확인 문제 하나 더'));
    }
    return h('section', { class: 'example quiz' }, kids);
  }

  function renderLesson(root, l) {
    const idx = lessonIndex(l.id);
    const next = G.lessons[idx + 1] || null;
    const c = l.concept ? concept(l.concept) : null;
    root.appendChild(h('button', { class: 'btn small back', id: 'lesson-back', onclick: () => { rememberScroll(); view.lessonId = null; render(); backScroll(); } }, '← 레슨 목록'));
    const art = h(
      'article',
      { class: 'lesson' },
      h('span', { class: 'eyebrow' }, l.part + ' · ' + (idx + 1) + '/' + G.lessons.length),
      h('h2', null, l.title),
      h('p', { class: 'goal' }, '이번 목표: ' + l.goal),
      animButton(l.concept),
      c ? conceptFigures(c.id) : null,
      l.sections.map((sec) =>
        h('section', { class: 'lesson-sec' }, h('h3', null, sec.h), (sec.p || []).map((t) => h('p', null, t)), sec.list ? h('ul', null, sec.list.map((t) => h('li', null, t))) : null)
      ),
      c ? easyBlock(c.id) : null,
      c ? h('div', { class: 'box analogy' }, h('span', { class: 'eyebrow' }, '비유로 보면'), h('p', null, c.analogy)) : null,
      c ? h('div', { class: 'box formula-box' }, h('span', { class: 'eyebrow' }, '핵심 공식'), h('p', { class: 'formula' }, c.formula)) : null,
      h('section', { class: 'lesson-sec' }, h('h3', null, '문제 푸는 순서'), h('ol', { class: 'how' }, l.how.map((t) => h('li', null, t)))),
      exampleBlock(l),
      quizBlock(l),
      h('section', { class: 'lesson-sec' }, h('h3', null, '시험 포인트'), h('ul', null, l.points.concat(c && c.remember ? [c.remember] : []).map((t) => h('li', null, t)))),
      h(
        'div',
        { class: 'actions' },
        next
          ? h('button', { class: 'btn primary', id: 'lesson-next', onclick: () => { finishLesson(l); openLesson(next.id); } }, '다 읽었어 · 다음: ' + next.title)
          : h('button', { class: 'btn primary', id: 'lesson-next', onclick: () => { finishLesson(l); view.lessonId = null; toast('마지막 레슨까지 다 읽었어!'); render(); } }, '다 읽었어 · 목록으로'),
        c
          ? h(
              'button',
              {
                class: 'btn',
                id: 'lesson-practice',
                onclick: () => {
                  finishLesson(l);
                  S.settings.subject = 'all';
                  S.settings.focus = c.id;
                  view.mode = 'normal';
                  save();
                  nextQuestion();
                  goTab('practice');
                },
              },
              '이 개념 문제 풀기'
            )
          : null,
        c ? h('button', { class: 'btn', id: 'lesson-units', onclick: () => { finishLesson(l); openUnit(c.id); } }, '포인트별로 반복하기') : null
      )
    );
    root.appendChild(art);
  }

  function renderLearn(root) {
    const l = view.lessonId ? G.lessonMap[view.lessonId] : null;
    if (l) renderLesson(root, l);
    else renderLearnList(root);
  }

  // ───────── 과목별(단원) 탭 ─────────
  // restore가 true면(문제 풀다가 돌아올 때) 읽던 자리로, 아니면 맨 위로
  function openUnit(cid, restore) {
    rememberScroll();
    view.unitSubject = concept(cid).subject;
    view.unitCid = cid;
    view.tab = 'units';
    render();
    window.scrollTo(0, (restore && view.scrollMemo['unit:' + cid]) || 0);
  }

  // 포인트 문제만 반복. 반복을 시작하면 개념을 읽은 것으로 쳐서 잠금도 풀어 준다.
  function startDrill(cid, pid) {
    const l = G.lessonFor(cid);
    if (l) P.markLessonRead(S, l.id);
    view.mode = 'drill';
    view.drill = { cid, pid: pid || null };
    save();
    nextQuestion();
    goTab('practice');
  }

  // "이 포인트 문제만 반복" 옆: 이 개념에 이어진 기출 문제 반복(기출은 개념 단위로 이어 붙임)
  function kigeumPointButton(cid) {
    if (!KG()) return null;
    const total = KG().count();
    if (!total) return h('button', { class: 'btn', id: 'kg-point-' + cid, 'data-kg-point': cid, onclick: () => goTab('settings') }, '기출 CBT 반복 (가져오기 필요)');
    const n = KG().conceptCount(cid);
    if (!n) return h('button', { class: 'btn', disabled: true, 'data-kg-point': cid }, '기출 CBT 반복 (이어진 기출 없음)');
    return h('button', { class: 'btn', 'data-kg-point': cid, onclick: () => startKigeum({ cid }) }, '기출 CBT 반복 (' + n + '문제)');
  }

  function pointStatus(pid) {
    const st = P.pointStat(S, pid);
    if (P.pointMastered(S, pid)) return { cls: 'open', text: '익숙해짐 ✓' };
    if (st.n) return { cls: 'locked', text: '연속 ' + st.streak + '/' + P.MASTER_STREAK };
    return { cls: 'locked', text: '아직 안 풀었어' };
  }

  function progressTile(label, mastered, total) {
    return h(
      'div',
      { class: 'tile progress-tile' },
      h('div', { class: 'stat-line' }, h('span', null, label), h('span', { class: 'nowrap' }, mastered + ' / ' + total)),
      h('div', { class: 'bar' }, h('i', { style: 'width:' + (total ? Math.round((100 * mastered) / total) : 0) + '%' }))
    );
  }

  function renderUnitList(root) {
    const subs = G.subjects.filter((s) => s.ready || s.id === 'code');
    if (!subs.some((s) => s.id === view.unitSubject)) view.unitSubject = 'circuit';
    root.appendChild(
      h(
        'div',
        { class: 'panel' },
        h('h2', null, '과목별 단원'),
        h('p', { class: 'muted small' }, '과목 → 단원 → 세부 단락 순서로 들어가. 단락마다 "문제 포인트 → 개념 설명 → 그 포인트 문제만 반복"으로 공부해. 한 포인트에서 연속 ' + P.MASTER_STREAK + '문제를 맞히면 익숙해진 걸로 쳐.'),
        starLegend(),
        h(
          'div',
          { class: 'chips', role: 'group', 'aria-label': '과목' },
          subs.map((s) =>
            h('button', { class: 'chip', 'data-subject': s.id, 'aria-pressed': String(view.unitSubject === s.id), onclick: () => { view.unitSubject = s.id; render(); } }, s.short, s.ready ? null : h('span', { class: 'soon' }, '나중에'))
          )
        )
      )
    );
    const sj = G.subjects.find((s) => s.id === view.unitSubject);
    if (!sj.ready) {
      root.appendChild(h('div', { class: 'empty' }, h('strong', null, sj.name), h('p', null, '최신 기준을 확인한 뒤에 따로 추가할 거야.')));
      return;
    }
    let m = 0;
    let t = 0;
    G.concepts.filter((c) => c.subject === sj.id).forEach((c) => {
      const cp = P.conceptPoints(S, c.id);
      m += cp.mastered;
      t += cp.total;
    });
    root.appendChild(progressTile('익숙해진 포인트', m, t));
    groupsOf(sj.id).forEach((g) => {
      root.appendChild(h('h3', { class: 'group-title eyebrow' }, g.name));
      root.appendChild(
        h(
          'div',
          { class: 'rows' },
          G.concepts
            .filter((c) => c.subject === g.subject && c.group === g.name)
            .map((c) => {
              const cp = P.conceptPoints(S, c.id);
              const st = P.conceptStat(S, c.id);
              return h(
                'button',
                { class: 'row lesson-row', 'data-unit': c.id, onclick: () => openUnit(c.id) },
                h('span', { class: 'row-head' }, h('span', { class: 'name' }, starBadge(c.id), c.name, animBadge(c.id)), h('span', { class: 'right' }, h('span', { class: 'state ' + (cp.total && cp.mastered === cp.total ? 'open' : 'locked') }, '포인트 ' + cp.mastered + '/' + cp.total))),
                h('span', { class: 'bar' + (cp.mastered === 0 ? '' : '') }, h('i', { style: 'width:' + (cp.total ? Math.round((100 * cp.mastered) / cp.total) : 0) + '%' })),
                h('span', { class: 'stat-line' }, h('span', null, st.n + '문제 풀이'), h('span', null, '정답률 ' + pct(st.c, st.n)))
              );
            })
        )
      );
    });
    restKigeumSection(root, sj.id);
  }

  // 개념 단락이 없는 기출: 과목마다 주제별로 묶어서 이어 풀기(문제마다 AI 해설이 나옴)
  function restKigeumSection(root, sid) {
    if (!KG() || !KG().count()) return;
    const sn = { em: 1, power: 2, machine: 3, circuit: 4 }[sid];
    if (!sn) return;
    const topics = KG().restTopics(sn);
    if (!topics.length) return;
    const total = topics.reduce((a, t) => a + t.n, 0);
    root.appendChild(h('h3', { class: 'group-title eyebrow', id: 'rest-title' }, '개념 단락이 없는 기출 (' + total + '문제)'));
    root.appendChild(h('p', { class: 'muted small' }, '위 단락들 어디에도 이어지지 않은 기출이야. 주제별로 이어 풀고, 풀 때마다 AI 해설로 공부해.'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        h('button', { class: 'row lesson-row', 'data-rest': 'all', onclick: () => { rememberScroll(); view.restTopic = { s: sn, id: null }; render(); window.scrollTo(0, 0); } }, h('span', { class: 'row-head' }, h('span', { class: 'name' }, '전부 모아서 풀기'), h('span', { class: 'right muted small' }, total + '문제'))),
        topics.map((t) => {
          const sm = KG().summary({ s: sn, rest: true, topic: t.id });
          return h(
            'button',
            { class: 'row lesson-row', 'data-rest': t.id, onclick: () => { rememberScroll(); view.restTopic = { s: sn, id: t.id }; render(); window.scrollTo(0, 0); } },
            h('span', { class: 'row-head' }, h('span', { class: 'name' }, t.name), h('span', { class: 'right muted small' }, t.n + '문제')),
            h('span', { class: 'bar' }, h('i', { style: 'width:' + (t.n ? Math.round((100 * sm.right) / t.n) : 0) + '%' })),
            h('span', { class: 'stat-line' }, h('span', null, '푼 문제 ' + sm.tried), h('span', null, '마지막에 맞힌 ' + sm.right))
          );
        })
      )
    );
  }

  // 포인트 제목 옆 ▶: 그 포인트와 가장 가까운 3D 장면(구간)을 바로 재생
  function animPointButton(p, cid) {
    if (!G.anim3d || !G.anim3d.pointInfo) return null;
    const info = G.anim3d.pointInfo(p.id, cid);
    if (!info) return null;
    return h('button', { class: 'btn small soft anim-point', type: 'button', 'data-anim': p.id, title: '3D로 보기' + (info.label ? ' · ' + info.label : ''), 'aria-label': p.t + ' 3D로 보기', onclick: () => G.anim3d.openPoint(p.id, cid) }, '▶ 3D');
  }

  // 목록 줄 앞의 "▶3D" 표시: 이 단락에는 3D 장면이 있다는 뜻
  function animBadge(cid) {
    return G.anim3d && G.anim3d.has(cid) ? h('span', { class: 'anim-badge', title: '3D 설명 장면이 있어' }, '3D') : null;
  }
  // 3D 장면 모아보기: 어떤 장면이 있는지 한눈에 보고 바로 재생
  function animGallery() {
    if (!G.anim3d || !G.anim3d.list().length) return null;
    const ids = G.anim3d.list();
    const list = h('div', { class: 'anim-list', id: 'anim-list', hidden: true });
    ids.forEach((id) => {
      const sc = G.anim3d.scene(id);
      const names = (sc.concepts || []).map((cid) => (G.concepts.find((c) => c.id === cid) || {}).name).filter(Boolean);
      const music = G.animSound && G.animSound.trackOf ? G.animSound.trackOf(id) : '';
      list.appendChild(
        h(
          'button',
          { class: 'anim-item', type: 'button', 'data-scene': id, onclick: () => G.anim3d.openScene(id) },
          h('span', { class: 'anim-item-play' }, '▶'),
          h(
            'span',
            { class: 'anim-item-text' },
            h('strong', null, sc.title),
            h('span', { class: 'muted small' }, names.slice(0, 4).join(' · ') + ' · ' + sc.duration + '초' + (music ? ' · 배경음악 ' + music : ''))
          )
        )
      );
    });
    const head = h('button', { class: 'anim-gallery-title', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'anim-list' }, '▶ 3D로 볼 수 있는 장면 ' + ids.length + '개  ▾');
    head.onclick = () => {
      const open = list.hidden;
      list.hidden = !open;
      head.setAttribute('aria-expanded', String(open));
      head.textContent = '▶ 3D로 볼 수 있는 장면 ' + ids.length + '개  ' + (open ? '▴' : '▾');
    };
    return h('div', { class: 'anim-gallery', id: 'anim-gallery' }, head, list);
  }

  // 이 개념에 3D 설명 애니메이션이 있으면 레슨 위에 재생 버튼을 보여 준다
  function animButton(cid) {
    if (!cid || !G.anim3d || !G.anim3d.has(cid)) return null;
    return h('div', { class: 'actions' }, h('button', { class: 'btn', id: 'anim-btn-lesson', type: 'button', onclick: () => G.anim3d.open(cid) }, '▶ 3D로 보기'));
  }

  // ───────── Why?: 풀이 핵심이 왜 그렇게 되는지 원리를 팝업으로 자세히 ─────────
  const WHY_KEY = 'gisa-why';
  const whyRead = () => lsGet(WHY_KEY) || {};
  function whySave(id, text) {
    const m = whyRead();
    delete m[id];
    m[id] = text;
    const keys = Object.keys(m);
    keys.slice(0, Math.max(0, keys.length - 150)).forEach((k) => delete m[k]);
    lsSet(WHY_KEY, m);
  }
  function whyPrompt(p, c) {
    return [
      '너는 한국 전기기사 필기시험을 준비하는 학생의 튜터야. 학생은 이론을 거의 몰라. 아래 "풀이 핵심"이 왜 그렇게 되는지 원리를 처음부터 자세히 설명해 줘.',
      '규칙:',
      '- 반말(~야, ~해)로, 쉬운 말과 일상 비유로. 전문용어는 처음 나올 때 한 번 풀어 줘.',
      '- 마크다운 표·제목·굵게(**)는 쓰지 말고, 아래 번호 순서의 짧은 글로 써.',
      '- 식은 "어디서 나왔는지"를 한 단계씩 유도해 줘. 식에 나오는 문자마다 뜻과 단위를 말해 줘.',
      '- 확실하지 않은 공식·수치는 지어내지 말고 "확실하지 않아"라고 말해.',
      '형식:',
      '1) 한 줄 결론',
      '2) 왜 그렇게 되는지 (원리와 유도 과정을 단계별로)',
      '3) 쉬운 비유 하나',
      '4) 숫자 예시 하나 (계산 과정 포함)',
      '5) 자주 하는 착각 한 줄',
      '',
      '[개념] ' + c.name,
      '[개념 한 줄 설명] ' + (c.card || ''),
      '[포인트] ' + p.t + ' — ' + p.ask,
      '[풀이 핵심] ' + p.key,
      '[자주 틀리는 곳] ' + p.trap,
    ].join('\n');
  }
  let whyCtl = null;
  let whyMore = null;
  let whyFill = null; // 따라가는 기기에서 상대의 설명 글이 도착하면 채우는 함수
  let whyWait = null;
  function closeWhy() {
    const was = !!view.why;
    view.why = null;
    view.whyText = null;
    whyFill = null;
    clearTimeout(whyWait);
    if (whyCtl) whyCtl.abort();
    whyCtl = null;
    if (whyMore) whyMore.destroy();
    whyMore = null;
    const o = document.getElementById('why-overlay');
    if (o) o.remove();
    document.body.classList.remove('why-open');
    if (whyOpener && whyOpener.focus && !liveApplying) whyOpener.focus();
    whyOpener = null;
    if (was) rememberView(); // 닫은 것도 다른 기기가 따라가게
  }
  let whyOpener = null;
  // Why? 의 기본 설명은 앱 안에 들어 있어서 AI 없이도 항상 나온다: 개념의 "처음부터 쉽게" 글 + 비유 + 이 포인트의 계산 예시 + 착각.
  // 포인트마다 따로 쓴 설명이 있으면 G.pointWhy[포인트 id] = { why: ['문단', ...] } 가 "왜 그렇게 되는지"를 대신한다.
  function whyStaticBody(p, c, box) {
    const pid = p.id;
    const e = G.conceptEasy && G.conceptEasy[c.id];
    const own = G.pointWhy && G.pointWhy[pid];
    const sec = (n, title, kids) => h('section', { class: 'ex why-sec' }, h('h3', null, h('span', { class: 'n' }, String(n)), title), kids);
    const parts = [];
    const why = own && own.why && own.why.length ? own.why : e && e.talk && e.talk.length ? e.talk : [c.card].filter(Boolean);
    parts.push(
      sec(1, '왜 그렇게 되는지', [
        why.map((t) => h('p', null, t)),
        !own && e && e.words && e.words.length ? h('dl', { class: 'easy-words' }, e.words.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])) : null,
      ])
    );
    if (c.analogy) parts.push(sec(2, '쉬운 비유', h('p', { class: 'analogy' }, c.analogy)));
    let q = null;
    try {
      q = G.questionForPoint(p, view.exSeeds[pid] || 1);
    } catch (err) {
      q = null;
    }
    if (q) {
      parts.push(
        sec(3, '숫자 예시', [
          h('p', { class: 'qtext' }, q.text),
          q.svg ? h('div', { class: 'figure', html: q.svg }) : null,
          h('ol', { class: 'steps' }, q.explain.steps.map((t) => (t.indexOf('검산: ') === 0 ? h('li', { class: 'check' }, t) : h('li', null, t)))),
          h('p', { class: 'lead' }, '답: ' + q.explain.conclusion),
          h('button', { class: 'btn small soft', type: 'button', id: 'why-another', onclick: () => { view.exSeeds[pid] = G.rng.newSeed(); box.textContent = ''; whyStaticBody(p, c, box); } }, '다른 숫자로 보기'),
        ])
      );
    }
    if (p.trap) parts.push(sec(q ? 4 : 3, '자주 하는 착각', h('p', null, p.trap)));
    parts.forEach((x) => box.appendChild(x));
    if (G.mathUi) G.mathUi.typeset(box);
  }
  function openWhy(p, cid, lv) {
    closeWhy();
    whyOpener = document.activeElement;
    view.why = { c: cid, p: p.id };
    view.whyText = null;
    const c = concept(cid) || {};
    const pid = p.id;
    const stat = h('div', { class: 'why-static', id: 'why-static' });
    const text = h('div', { class: 'why-text', id: 'why-text', hidden: true });
    const foot = h('p', { class: 'muted small why-foot' });
    const aiBtn = h('button', { class: 'btn soft', type: 'button', id: 'why-ai', hidden: true }, 'AI에게 더 자세히 설명 듣기');
    const overlay = h(
      'div',
      { class: 'why-overlay', id: 'why-overlay', onclick: (e) => { if (e.target === overlay) closeWhy(); } },
      h(
        'div',
        { class: 'why-pop', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Why? ' + p.t },
        h('div', { class: 'why-head' }, h('strong', null, 'Why? ' + p.t), h('button', { class: 'btn small', id: 'why-close', type: 'button', onclick: closeWhy }, '닫기')),
        h('div', { class: 'box formula-box' }, h('span', { class: 'eyebrow' }, '풀이 핵심'), h('p', null, p.key)),
        stat,
        h('div', { class: 'why-ai-box' }, aiBtn),
        text,
        foot
      )
    );
    overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWhy(); });
    document.body.appendChild(overlay);
    document.body.classList.add('why-open');
    if (G.mathUi) G.mathUi.typeset(overlay.querySelector('.formula-box')); // 풀이 핵심의 공식도 세로 분수로(팝업은 화면 바깥에 따로 붙어서 따로 바꿔 줘야 함)
    whyStaticBody(p, c, stat);
    // 읽고도 모르겠으면 "추가 설명"(더 쉽게 / 숫자 예시 / 모르는 말 풀이)을 이해될 때까지 계속 받을 수 있게(AI가 될 때만)
    const addMore = (base) => {
      if (whyMore) whyMore.destroy();
      whyMore = G.explainMore ? G.explainMore.mount(overlay.querySelector('.why-pop'), { topic: p.t + ' — ' + p.ask, context: c.name + ': ' + (c.card || '') + ' / 풀이 핵심: ' + p.key, base }) : null;
    };
    const showAi = (t, msg) => {
      aiBtn.hidden = true;
      text.hidden = false;
      putText(text, t, { now: true });
      view.whyText = String(t).slice(0, 3000); // 따라가는 기기가 같은 AI 설명을 보게 함께 올린다
      if (!lv) rememberView();
      addMore(t);
      foot.textContent = msg;
    };
    const AI_NOTE = 'AI가 쓴 설명이라 틀릴 수 있어. 이상하면 위의 풀이 핵심과 앱 안의 설명을 믿어 줘.';
    const askAi = () => {
      aiBtn.disabled = true;
      text.hidden = false;
      text.textContent = 'AI 설명을 쓰는 중…';
      whyCtl = new AbortController();
      const mine = whyCtl;
      G.aiTutor
        .ask(whyPrompt(p, c), { signal: mine.signal, onText: (t) => { if (document.getElementById('why-text') === text) putText(text, t); } })
        .then((res) => {
          whySave(pid, res.text);
          if (document.getElementById('why-text') === text) showAi(res.text, AI_NOTE);
        })
        .catch((e) => {
          if (e && e.code === 'cancelled') return;
          if (document.getElementById('why-text') !== text) return;
          text.hidden = true;
          aiBtn.disabled = false;
          foot.textContent = 'AI 설명을 불러오지 못했어. 위의 설명으로도 충분히 풀 수 있어. 잠시 뒤에 다시 눌러 봐.';
        });
    };
    aiBtn.onclick = askAi;
    const cached = whyRead()[pid];
    const sup = !!(G.aiTutor && G.aiTutor.supported && G.aiTutor.supported());
    if (lv && lv.text) showAi(lv.text, '다른 기기에서 받은 AI 설명이야. ' + AI_NOTE);
    else if (cached) showAi(cached, '한 번 받은 AI 설명은 저장해 두었어. ' + AI_NOTE);
    else {
      if (lv) whyFill = (t) => { whyFill = null; showAi(t, '다른 기기에서 받은 AI 설명이야. ' + AI_NOTE); }; // 상대가 나중에 AI 설명을 받으면 같이 보여 줌
      if (G.aiTutor && G.aiTutor.available()) aiBtn.hidden = false;
      foot.textContent = sup && !G.aiTutor.available() ? '지금은 AI를 쓸 수 없어서(사용량이 다 됐거나 꺼 둔 상태일 수 있어) 앱 안에 들어 있는 설명만 보여 줘.' : '이 설명은 앱 안에 들어 있어서 AI 없이도 볼 수 있어.';
    }
    const x = document.getElementById('why-close');
    if (x && !lv) x.focus();
    if (!lv) rememberView(); // 팝업을 연 것도 다른 기기가 따라가게
  }

  // 포인트 카드 안의 예제(같은 숫자로 항상 같은 예제, "다른 숫자로"로 바꿀 수 있음)
  function pointExample(p) {
    const pid = ptKey(p);
    let q;
    try {
      q = G.questionForPoint(p, view.exSeeds[pid] || 1);
    } catch (e) {
      return null;
    }
    const steps = q.explain.steps.map((s) => (s.indexOf('검산: ') === 0 ? h('li', { class: 'check' }, s) : h('li', null, s)));
    return h(
      'details',
      { class: 'mini-example', open: !!view.exOpen[pid], ontoggle: (e) => { view.exOpen[pid] = e.target.open; } },
      h('summary', null, '예제 풀이 보기'),
      h(
        'div',
        { class: 'example' },
        h('div', { class: 'example-head' }, h('span', { class: 'eyebrow' }, '예제'), h('span', { class: 'qid' }, q.key)),
        h('p', { class: 'qtext' }, q.text),
        q.svg ? h('div', { class: 'figure', html: q.svg }) : null,
        h('ol', { class: 'choices' }, q.choices.map((c, i) => h('li', null, h('div', { class: 'choice' + (c.correct ? ' is-correct' : ' is-dim') }, h('span', { class: 'no' }, NUMS[i]), h('span', { class: 'lab' }, c.label))))),
        h('h3', null, '풀이'),
        h('ol', { class: 'steps' }, steps),
        h('p', { class: 'lead' }, '답: ' + q.explain.conclusion),
        h('button', { class: 'btn soft', 'data-another': pid, onclick: () => { view.exSeeds[pid] = G.rng.newSeed(); view.exOpen[pid] = true; render(); } }, '다른 숫자로 보기')
      )
    );
  }

  // 처음부터 쉽게: 배경지식이 없어도 읽기만 해서 이해되도록 풀어 쓴 설명(concepts/easy*.js)과 기호·용어 풀이
  function easyBlock(cid) {
    const e = G.conceptEasy && G.conceptEasy[cid];
    if (!e) return null;
    return h(
      'div',
      { class: 'box easy-box', id: 'easy-' + cid },
      h('span', { class: 'eyebrow' }, '처음부터 쉽게'),
      (e.talk || []).map((t) => h('p', null, t)),
      e.words && e.words.length
        ? h('dl', { class: 'easy-words' }, e.words.map(([k, v]) => [h('dt', null, k), h('dd', null, v)]))
        : null
    );
  }

  function renderUnitDetail(root, c) {
    const l = G.lessonFor(c.id);
    const points = G.pointsFor(c.id);
    const cp = P.conceptPoints(S, c.id);
    const sj = G.subjects.find((s) => s.id === c.subject);
    const sameSubject = G.concepts.filter((x) => x.subject === c.subject);
    const nextC = sameSubject[sameSubject.findIndex((x) => x.id === c.id) + 1] || null;

    root.appendChild(h('button', { class: 'btn small back', id: 'unit-back', onclick: () => { rememberScroll(); view.unitCid = null; render(); backScroll(); } }, '← ' + sj.short + ' 단원 목록'));
    const kids = [
      h('span', { class: 'eyebrow' }, sj.name + ' · ' + c.group),
      h('h2', null, starBadge(c.id), c.name),
      (() => {
        const k = kgStar(c.id);
        return starsOn() && k && k.stars ? h('p', { class: 'muted small', id: 'kgstar-line' }, '기출 빈출 ' + '★'.repeat(k.stars) + ' · 가져온 기출 중 ' + k.n + '문제(과목의 ' + k.pct + '%)가 이 개념이야.') : null;
      })(),
      l ? h('p', { class: 'goal' }, '이번 목표: ' + l.goal) : null,
      progressTile('익숙해진 포인트', cp.mastered, cp.total),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', id: 'drill-all', onclick: () => startDrill(c.id, null) }, '이 단락 전부 섞어서 반복'), G.anim3d && G.anim3d.has(c.id) ? h('button', { class: 'btn', id: 'anim-btn', type: 'button', onclick: () => G.anim3d.open(c.id) }, '▶ 3D로 보기') : null),

      // 1) 문제 포인트 한눈에
      h(
        'section',
        { class: 'lesson-sec' },
        h('h3', null, '1. 이 단락에서 나오는 문제 포인트'),
        h('p', { class: 'muted small' }, '시험에서 이 개념은 아래 ' + points.length + '가지 모양으로 나와. 먼저 훑어보고, 아래 개념 설명을 읽은 뒤 포인트별로 풀어 봐.'),
        h('ol', { class: 'pt-list' }, points.map((p) => h('li', null, h('strong', null, p.t), h('span', { class: 'muted' }, ' — ' + p.ask))))
      ),

      // 2) 개념을 쉽고 자세하게
      h(
        'section',
        { class: 'lesson-sec' },
        h('h3', null, '2. 개념을 쉽게 이해하기'),
        h('p', null, c.card),
        easyBlock(c.id),
        conceptFigures(c.id)
      ),
      l
        ? l.sections.map((sec) => h('section', { class: 'lesson-sec' }, h('h3', null, sec.h), (sec.p || []).map((t) => h('p', null, t)), sec.list ? h('ul', null, sec.list.map((t) => h('li', null, t))) : null))
        : null,
      h('div', { class: 'box analogy' }, h('span', { class: 'eyebrow' }, '비유로 보면'), h('p', null, c.analogy)),
      h('div', { class: 'box formula-box' }, h('span', { class: 'eyebrow' }, '핵심 공식'), h('p', { class: 'formula' }, c.formula)),
      l ? h('section', { class: 'lesson-sec' }, h('h3', null, '문제 푸는 순서'), h('ol', { class: 'how' }, l.how.map((t) => h('li', null, t)))) : null,

      // 3) 포인트별로 풀어 보기
      h('section', { class: 'lesson-sec' }, h('h3', null, '3. 포인트별로 풀어 보기'), h('p', { class: 'muted small' }, '포인트마다 풀이 핵심과 함정을 읽고, 예제를 본 다음, 그 모양의 문제만 계속 풀어서 익숙하게 만들어.')),
      points.map((p, i) => {
        const pid = ptKey(p);
        const stt = pointStatus(pid);
        const ps = P.pointStat(S, pid);
        const done = P.pointMastered(S, pid);
        const headEl = h('div', { class: 'point-head' }, h('span', { class: 'lesson-no' }, i + 1), h('h3', null, p.t, done ? null : animPointButton(p, c.id)), h('span', { class: 'state ' + stt.cls }, stt.text));
        const body = [
          done ? h('div', { class: 'point-3d' }, animPointButton(p, c.id)) : null,
          h('p', { class: 'point-ask' }, p.ask),
          h('div', { class: 'box formula-box' }, h('div', { class: 'box-head' }, h('span', { class: 'eyebrow' }, '풀이 핵심'), h('button', { class: 'btn small soft why-btn', type: 'button', 'data-why': pid, 'aria-label': '풀이 핵심의 원리 자세히 보기', onclick: () => openWhy(p, c.id) }, 'Why?')), h('p', null, p.key)),
          h('div', { class: 'box trap-box' }, h('span', { class: 'eyebrow' }, '자주 틀리는 곳'), h('p', null, p.trap)),
          pointExample(p),
          h(
            'div',
            { class: 'point-foot' },
            h('button', { class: 'btn primary', 'data-drill': pid, onclick: () => startDrill(c.id, pid) }, '이 포인트 문제만 반복'),
            kigeumPointButton(c.id),
            h('span', { class: 'muted small' }, ps.n ? ps.n + '문제 풀이 · 정답 ' + ps.c + '개' : '아직 안 풀었어')
          )
        ];
        // 익숙해진 포인트는 기본으로 접어 둔다(제목·상태만 보임). 눌러서 펼치면 내용이 나오고, 펼친 상태는 이 화면을 다시 그려도 유지돼.
        if (!done) return h('section', { class: 'point-card', 'data-point': pid }, headEl, body);
        let det; // 요약을 누르는 순간(브라우저가 열기 전) 상태를 바로 기억해, 그 사이에 화면이 다시 그려져도 접히지 않게
        det = h('details', { class: 'point-card point-done', 'data-point': pid, 'data-collapsed': '1' }, h('summary', { class: 'point-sum', onclick: () => { view.ptOpen[pid] = !det.open; } }, headEl, h('span', { class: 'point-toggle muted small' }, '눌러서 펼치기')), h('div', { class: 'point-body' }, body));
        det.open = !!view.ptOpen[pid];
        return det;
      }),
      h(
        'div',
        { class: 'actions' },
        nextC ? h('button', { class: 'btn', id: 'unit-next', onclick: () => openUnit(nextC.id) }, '다음 단락: ' + nextC.name) : null,
        h('button', { class: 'btn', onclick: () => { rememberScroll(); view.unitCid = null; render(); backScroll(); } }, '단원 목록으로')
      ),
    ];
    root.appendChild(h('article', { class: 'lesson unit' }, kids));
  }

  function renderUnits(root) {
    const c = view.unitCid ? G.conceptMap[view.unitCid] : null;
    if (c) renderUnitDetail(root, c);
    else if (view.restTopic && KG() && KG().count()) renderRestTopic(root, view.restTopic);
    else renderUnitList(root);
  }

  // 단락 없는 기출의 주제 화면: 개념 설명을 먼저 읽고 → 기출 연습
  function renderRestTopic(root, rt) {
    const sjName = { 1: '전기자기학', 2: '전력공학', 3: '전기기기', 4: '회로이론·제어' }[rt.s];
    const subjId = { 1: 'em', 2: 'power', 3: 'machine', 4: 'circuit' }[rt.s];
    const name = rt.id ? KG().topicName(rt.id) : '단락 없는 기출 전부';
    const note = rt.id && G.restNotes ? G.restNotes[rt.id] : null;
    const f = { s: rt.s, rest: true, topic: rt.id || null };
    const sm = KG().summary(f);
    root.appendChild(h('button', { class: 'btn small back', id: 'rest-back', onclick: () => { rememberScroll(); view.restTopic = null; view.unitSubject = subjId; render(); backScroll(); } }, '← ' + sjName + ' 단원 목록'));
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'rest-detail' },
        h('span', { class: 'eyebrow' }, sjName + ' · 개념 단락이 없는 기출'),
        h('h2', null, name),
        h('p', { class: 'muted small' }, '기출 ' + sm.total + '문제 · 푼 문제 ' + sm.tried + '개 중 마지막에 맞힌 것 ' + sm.right + '개'),
        h('div', { class: 'actions' }, h('button', { class: 'btn primary', id: 'rest-drill', onclick: () => startKigeum(f) }, '이 주제 기출 풀기 (' + sm.total + '문제)')),
        note
          ? h(
              'section',
              { class: 'lesson-sec' },
              h('h3', null, '1. 개념 설명'),
              h('p', { class: 'goal' }, note.lead),
              h('ul', { class: 'rest-points' }, note.points.map((t) => h('li', null, t))),
              note.tips && note.tips.length ? h('div', { class: 'note' }, h('strong', null, '시험에서 자주 나와: '), note.tips.join(' ')) : null
            )
          : h('p', { class: 'muted' }, '여러 주제가 섞인 기출이라 따로 정리한 개념 설명은 없어. 풀면서 나오는 AI 해설로 공부해.'),
        h('section', { class: 'lesson-sec' }, h('h3', null, note ? '2. 기출 연습' : '기출 연습'), h('p', { class: 'muted small' }, '풀 때마다 맞히든 틀리든 AI 해설이 나와. 안 푼 문제 → 틀린 문제 순으로 먼저 나와.'), h('button', { class: 'btn primary', onclick: () => startKigeum(f) }, '기출 풀기 시작'))
      )
    );
  }

  // ───────── 복습 탭 ─────────
  function renderReview(root) {
    const due = P.dueReviews(S);
    const later = P.upcomingReviews(S);
    const stageName = (s) => ['1차(1일)', '2차(3일)', '3차(7일)'][s] || '';
    root.appendChild(
      h(
        'div',
        { class: 'panel' },
        h('h2', null, '복습'),
        h('p', { class: 'muted small' }, '틀린 문제는 숫자까지 똑같이 1일 → 3일 → 7일 뒤에 다시 나와. 세 번 연속 맞히면 졸업이고, 중간에 틀리면 1일부터 다시 시작해.'),
        h(
          'div',
          { class: 'tiles' },
          h('div', { class: 'tile' }, h('div', { class: 'v' }, due.length), h('div', { class: 'k' }, '오늘 복습할 문제')),
          h('div', { class: 'tile' }, h('div', { class: 'v' }, later.length), h('div', { class: 'k' }, '예정된 복습'))
        ),
        h(
          'button',
          {
            class: 'btn primary',
            id: 'start-review',
            disabled: !due.length,
            onclick: () => {
              view.mode = 'review';
              view.reviewQueue = due.map((r) => r.k);
              nextQuestion();
              goTab('practice');
            },
          },
          due.length ? '복습 시작 (' + due.length + '문제)' : '오늘은 복습할 문제가 없어'
        )
      )
    );
    root.appendChild(bookmarkPanel());
    const list = (title, items) =>
      items.length
        ? [
            h('h3', { class: 'group-title eyebrow' }, title),
            h(
              'div',
              { class: 'rows' },
              items.slice(0, 50).map((r) =>
                h(
                  'div',
                  { class: 'row' },
                  h('div', { class: 'row-head' }, h('span', { class: 'name' }, (concept(r.cid) || { name: r.cid }).name), h('span', { class: 'right muted small' }, r.due)),
                  h('div', { class: 'stat-line' }, h('span', null, r.k), h('span', null, stageName(r.stage)))
                )
              )
            ),
          ]
        : null;
    append(root, list('오늘', due));
    append(root, list('다가오는 복습', later));
  }

  // ───────── 기록 탭 ─────────
  // ───────── 오늘의 전기 탭 ─────────
  function renderToday(root) {
    if (G.todayUi) G.todayUi.render(root, h, render);
  }

  function renderStats(root) {
    const recent = S.history.slice(-30);
    root.appendChild(
      h(
        'div',
        { class: 'panel' },
        h('h2', null, '기록'),
        h(
          'div',
          { class: 'tiles' },
          h('div', { class: 'tile' }, h('div', { class: 'v' }, S.streak.cur), h('div', { class: 'k' }, '현재 연속 정답')),
          h('div', { class: 'tile' }, h('div', { class: 'v' }, S.streak.best), h('div', { class: 'k' }, '최고 연속 정답')),
          h('div', { class: 'tile' }, h('div', { class: 'v' }, S.total.n), h('div', { class: 'k' }, '푼 문제')),
          h('div', { class: 'tile' }, h('div', { class: 'v' }, pct(S.total.c, S.total.n)), h('div', { class: 'k' }, '전체 정답률'))
        ),
        recent.length
          ? h('div', { class: 'panel' }, h('h3', { class: 'eyebrow' }, '최근 ' + recent.length + '문제 (왼쪽이 오래된 것)'), h('div', { class: 'dots', 'aria-label': '최근 결과' }, recent.map((x) => h('i', { class: x.ok ? 'ok' : '', title: x.k }))))
          : h('div', { class: 'empty' }, '아직 푼 문제가 없어. 문제풀이 탭에서 첫 문제를 풀면 여기에 쌓여.')
      )
    );
    root.appendChild(weakPanel());
    append(root, examHistoryPanel());
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '개념별 정답률'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        G.concepts.map((c) => {
          const st = P.conceptStat(S, c.id);
          const rate = st.n ? st.c / st.n : 0;
          return h(
            'div',
            { class: 'row' },
            h('div', { class: 'row-head' }, h('span', { class: 'name' }, c.name), h('span', { class: 'right muted small' }, subjectName(c.subject) + (P.isUnlocked(S, c.id) ? '' : ' · 잠김'))),
            h('div', { class: 'bar' + (st.n && rate < P.UNLOCK_MIN_RATE ? ' low' : '') }, h('i', { style: 'width:' + Math.round(rate * 100) + '%' })),
            h('div', { class: 'stat-line' }, h('span', null, st.c + ' / ' + st.n + '문제'), h('span', null, pct(st.c, st.n)))
          );
        })
      )
    );
  }

  // ───────── 공부 시간 탭: 타이머 · 오늘 목표 · 통계(그래프·달력) · 동기부여(연속·레벨·배지) · 시험 계획과 평가 (계산은 app/study.js) ─────────
  // 인기 공부 기록 앱(열품타·StudyFlow·공부가계부·Forest 등)의 핵심만 탭 하나에: [타이머] [통계] [계획] 세 칸으로 나눠서 보여 준다.
  const planUi = { day: null, sec: 'timer', range: 7, timerKey: '' };
  const planSet = (k, v) => {
    S.settings[k] = v;
    save();
    render();
  };
  const SUBJ_COLORS = ['#b3862c', '#4a7fb5', '#c0526b', '#5b9a6f', '#8a6bb5', '#d08a3c', '#6a7b8c'];
  const studySubjName = (id) => (id === 'other' ? '기타(책·강의)' : subjectName(id));
  const planBar = (ratio, bad) => h('div', { class: 'bar' + (bad ? ' low' : '') }, h('i', { style: 'width:' + Math.round(Math.max(0, Math.min(1, ratio)) * 100) + '%' }));

  // 지금 화면이 어느 과목인지(자동 측정을 과목별로 나눠 담으려고). 모르면 null → "기타"
  function studySubject() {
    try {
      let cid = null;
      if (view.tab === 'practice' && view.q && view.q.conceptId) cid = view.q.conceptId;
      else if (view.tab === 'units' && view.unitCid) cid = view.unitCid;
      else if (view.tab === 'learn' && view.lessonId && G.lessonMap[view.lessonId]) cid = G.lessonMap[view.lessonId].concept;
      const c = cid && G.conceptMap[cid];
      return c && c.subject && c.subject !== 'base' ? c.subject : null;
    } catch (e) {
      return null;
    }
  }
  const studyPlan = () => G.study.plan(S, { today: P.today(), examDate: S.settings.examDate, goalMin: S.settings.dailyGoalMin, minPerPoint: S.settings.minPerPoint });

  // 오늘 목표를 처음 채운 순간 한 번만 축하
  function checkGoalCelebrate() {
    const today = P.today();
    if (lsGet('gisa-goal-day') === today) return;
    const pl = studyPlan();
    const m = G.study.minutesOn(S, today).total;
    if (pl.goal > 0 && m >= pl.goal) {
      lsSet('gisa-goal-day', today);
      const ring = document.getElementById('plan-ring');
      if (!(ring && G.celebrate && G.celebrate.play('오늘 목표 달성!', G.study.fmt(m), ring))) toast('오늘 목표 달성! ' + G.study.fmt(m) + ' 공부했어');
    }
  }
  function studyBeep() {
    try {
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      o.start();
      o.stop(ctx.currentTime + 0.55);
    } catch (e) {
      /* 소리를 못 내도 알림 글은 나감 */
    }
  }
  // 타이머 갱신: 1초마다 시계 글자를 바꾸고, 포모도로 단계가 끝나면 기록·알림. 돌고 있는 동안만 켜 둔다.
  const timerLoop = { id: 0 };
  const baseTitle = document.title;
  function paintTimer() {
    const ST = G.study;
    const st = ST.timer.state();
    document.title = st && st.running ? ST.clock(st.mode === 'pomodoro' ? st.left : st.elapsed) + ' · ' + baseTitle : baseTitle;
    const key = st ? [st.mode, st.phase, st.running, st.paused, st.subj].join('|') : '';
    if (view.tab === 'plan' && planUi.sec === 'timer') {
      if (key !== planUi.timerKey) return render();
      const el = document.getElementById('timer-clock');
      if (el && st) el.textContent = ST.clock(st.mode === 'pomodoro' ? st.left : st.elapsed);
      const tt = document.getElementById('plan-today-total');
      if (tt) tt.textContent = ST.fmt(ST.minutesOn(S, P.today()).total + (st && st.phase !== 'break' ? st.elapsed / 60000 : 0));
    }
  }
  function timerTick() {
    const ST = G.study;
    const ev = ST.timer.tick(S, devInfo().id);
    if (ev) {
      save();
      studyBeep();
      toast(ev === 'focus_done' ? '25분 집중 끝! 5분 쉬어 가자.' : '쉬는 시간 끝! 다시 집중하자.');
      if (ev === 'focus_done') checkGoalCelebrate();
    }
    paintTimer();
    if (!ST.timer.active()) {
      clearInterval(timerLoop.id);
      timerLoop.id = 0;
    }
  }
  function timerEnsureLoop() {
    if (G.study.timer.active() && !timerLoop.id) timerLoop.id = setInterval(timerTick, 1000);
  }

  function planTimerSection(root, pl) {
    const ST = G.study;
    const today = P.today();
    const tm = ST.minutesOn(S, today);
    const st = ST.timer.state();
    const live = st && st.phase !== 'break' ? st.elapsed / 60000 : 0; // 타이머가 돌고 있으면 아직 저장 안 된 시간도 보여 줌
    const total = tm.total + live;
    const ratio = pl.goal ? Math.min(1, total / pl.goal) : 0;
    planUi.timerKey = st ? [st.mode, st.phase, st.running, st.paused, st.subj].join('|') : '';
    if (!planUi.subj) planUi.subj = lsGet('gisa-timer-subj') || studySubject() || 'other';
    const subs = G.subjects.filter((x) => x.id !== 'base').map((x) => x.id).concat(['other']);
    const R = 52;
    const C = 2 * Math.PI * R;
    const ring = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="var(--surface-2)" stroke-width="11"/><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="' + (ratio >= 1 ? 'var(--ok)' : 'var(--gold)') + '" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - ratio)).toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>';
    const streak = ST.streakDays(S, today);

    root.appendChild(h('p', { class: 'plan-quote', id: 'plan-quote' }, '“' + ST.quote(today) + '”'));
    root.appendChild(
      h(
        'section',
        { class: 'panel plan-goalcard', id: 'plan-today' },
        h('div', { class: 'plan-ring', id: 'plan-ring', html: ring }, null),
        h(
          'div',
          { class: 'plan-goaltxt' },
          h('div', { class: 'eyebrow' }, '오늘 공부한 시간'),
          h('div', { class: 'plan-big' }, h('strong', { id: 'plan-today-total' }, ST.fmt(total))),
          h('div', { class: 'muted small' }, '목표 ' + ST.fmt(pl.goal) + (total >= pl.goal ? ' · 달성!' : ' · 남은 ' + ST.fmt(pl.goal - total))),
          h('div', { class: 'plan-chips' }, h('span', { class: 'plan-chip' + (streak ? ' on' : ''), id: 'plan-streak' }, '연속 ' + streak + '일'), h('span', { class: 'plan-chip' }, '자동 ' + ST.fmt(tm.auto) + ' · 타이머 ' + ST.fmt(tm.timer) + ' · 직접 ' + ST.fmt(tm.manual)))
        )
      )
    );

    // 타이머
    const running = !!(st && st.running);
    const paused = !!(st && st.paused);
    const pomo = (st ? st.mode : planUi.mode || 'stopwatch') === 'pomodoro';
    const chips = subs.map((id) => h('button', { class: 'chip', type: 'button', 'data-subj': id, 'aria-pressed': String((st ? st.subj : planUi.subj) === id), disabled: !!st, onclick: () => { planUi.subj = id; lsSet('gisa-timer-subj', id); render(); } }, studySubjName(id)));
    const clockMs = st ? (st.mode === 'pomodoro' ? st.left : st.elapsed) : pomo ? ST.timer.FOCUS_MS : 0;
    root.appendChild(
      h(
        'section',
        { class: 'panel plan-timer', id: 'plan-timer' },
        h('h3', { class: 'eyebrow' }, '타이머'),
        h('div', { class: 'chips chips-wrap', role: 'group', 'aria-label': '공부할 과목' }, chips),
        h(
          'div',
          { class: 'inline' },
          h('button', { class: 'btn small', type: 'button', id: 'timer-mode-sw', 'aria-pressed': String(!pomo), disabled: !!st, onclick: () => { planUi.mode = 'stopwatch'; render(); } }, '스톱워치'),
          h('button', { class: 'btn small', type: 'button', id: 'timer-mode-pomo', 'aria-pressed': String(pomo), disabled: !!st, onclick: () => { planUi.mode = 'pomodoro'; render(); } }, '포모도로 25+5')
        ),
        h('div', { class: 'plan-clock' + (st && st.phase === 'break' ? ' rest' : ''), id: 'timer-clock', role: 'timer' }, ST.clock(clockMs)),
        h('p', { class: 'muted small', id: 'timer-sub' }, st ? (st.phase === 'break' ? '쉬는 중 — 쉬는 시간은 공부 시간에 안 들어가' : studySubjName(st.subj) + (st.mode === 'pomodoro' ? ' · 집중 25분' : ' · 공부 중') + (paused ? ' (잠깐 멈춤)' : '')) : '과목을 고르고 시작을 눌러. 타이머가 도는 동안에는 자동 측정이 쉬어서 겹쳐 세지 않아.'),
        h(
          'div',
          { class: 'inline' },
          !st ? h('button', { class: 'btn primary', type: 'button', id: 'timer-start', onclick: () => { ST.timer.start(planUi.subj, planUi.mode); timerEnsureLoop(); render(); } }, '공부 시작') : null,
          st && running ? h('button', { class: 'btn', type: 'button', id: 'timer-pause', onclick: () => { ST.timer.pause(); paintTimer(); render(); } }, '잠깐 멈춤') : null,
          st && paused ? h('button', { class: 'btn primary', type: 'button', id: 'timer-resume', onclick: () => { ST.timer.resume(); timerEnsureLoop(); render(); } }, '이어서') : null,
          st ? h('button', { class: 'btn soft', type: 'button', id: 'timer-stop', onclick: () => { const sec = ST.timer.stop(S, devInfo().id); save(); toast(sec >= 30 ? ST.fmt(sec / 60) + ' 기록했어' : '30초 안 돼서 기록은 안 했어'); checkGoalCelebrate(); paintTimer(); render(); } }, '끝내고 기록') : null
        )
      )
    );

    // 오늘 과목별
    const todaySub = ST.subjectMinutes(S, today, today);
    const subKeys = Object.keys(todaySub).sort((a, b) => todaySub[b] - todaySub[a]);
    if (subKeys.length) {
      const sum = subKeys.reduce((s, k) => s + todaySub[k], 0);
      root.appendChild(
        h(
          'section',
          { class: 'panel', id: 'plan-today-subj' },
          h('h3', { class: 'eyebrow' }, '오늘 과목별'),
          h('div', { class: 'plan-stack' }, subKeys.map((k, i) => h('i', { style: 'width:' + (todaySub[k] / sum) * 100 + '%;background:' + SUBJ_COLORS[i % SUBJ_COLORS.length], title: studySubjName(k) + ' ' + ST.fmt(todaySub[k]) }))),
          h('div', { class: 'plan-legend' }, subKeys.map((k, i) => h('span', null, h('b', { style: 'background:' + SUBJ_COLORS[i % SUBJ_COLORS.length] }), studySubjName(k) + ' ' + ST.fmt(todaySub[k]))))
        )
      );
    }

    // 직접 채우기
    const dm = ST.minutesOn(S, planUi.day);
    const addMin = (m) => {
      ST.addManual(S, planUi.day, m);
      save();
      render();
      checkGoalCelebrate();
    };
    const quick = [30, 60, 120].map((m) => h('button', { class: 'btn small', type: 'button', id: 'plan-add-' + m, onclick: () => addMin(m) }, '+' + ST.fmt(m)));
    const minBox = h('input', { type: 'number', id: 'plan-min', inputmode: 'numeric', min: 0, step: 5, placeholder: '분' });
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-fill' },
        h('h3', { class: 'eyebrow' }, '다른 곳에서 공부한 시간 채우기 (책·강의 등)'),
        h('div', { class: 'inline' }, h('input', { type: 'date', id: 'plan-date', value: planUi.day, max: today, onchange: (e) => { planUi.day = e.target.value && e.target.value <= today ? e.target.value : today; render(); } }), h('span', { class: 'muted small' }, ST.fmt(dm.total) + ' (자동 ' + ST.fmt(dm.auto) + ' + 타이머 ' + ST.fmt(dm.timer) + ' + 직접 ' + ST.fmt(dm.manual) + ')')),
        h('div', { class: 'inline' }, quick),
        h(
          'div',
          { class: 'inline' },
          minBox,
          h('button', { class: 'btn', type: 'button', id: 'plan-add', onclick: () => { const v = Number(minBox.value); if (v > 0) addMin(v); else toast('더할 분을 적어 줘'); } }, '더하기'),
          h('button', { class: 'btn soft', type: 'button', id: 'plan-set', onclick: () => { const v = Number(minBox.value); if (minBox.value !== '' && v >= 0) { ST.setManual(S, planUi.day, v); save(); render(); } else toast('이 날 직접 공부한 분을 적어 줘'); } }, '이 날 직접 적은 시간으로 정하기')
        )
      )
    );
  }

  function planStatsSection(root, pl) {
    const ST = G.study;
    const today = P.today();
    const lv = ST.level(S);
    const rec = ST.records(S);
    const wk = ST.weekCompare(S, today);
    const streak = ST.streakDays(S, today);
    const badges = ST.badges(S, today);

    // 레벨 · 배지
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-level' },
        h('h3', { class: 'eyebrow' }, '내 단계'),
        h('div', { class: 'plan-lv' }, h('strong', null, 'Lv.' + lv.lv + ' ' + lv.name), h('span', { class: 'muted small' }, '누적 ' + ST.fmt(lv.hours * 60))),
        planBar(lv.pct),
        h('p', { class: 'muted small' }, lv.next ? '다음 단계 "' + lv.next.name + '"까지 ' + ST.fmt(Math.max(0, lv.next.h * 60 - lv.hours * 60)) + ' 남았어' : '가장 높은 단계야!'),
        h('div', { class: 'plan-badges', id: 'plan-badges' }, badges.map((b) => h('div', { class: 'plan-badge' + (b.got ? ' got' : ''), title: b.desc }, h('b', null, b.got ? '★' : '☆'), h('span', null, b.name)))),
        h('p', { class: 'muted small' }, badges.filter((b) => b.got).length + ' / ' + badges.length + '개 모았어. 칸에 마우스를 올리면(폰에서는 길게 누르면) 모으는 조건이 보여.')
      )
    );

    // 핵심 숫자
    const dlt = wk.diff;
    root.appendChild(
      h(
        'div',
        { class: 'tiles', id: 'plan-tiles' },
        h('div', { class: 'tile' }, h('div', { class: 'v' }, streak + '일'), h('div', { class: 'k' }, '연속 공부일(10분↑)')),
        h('div', { class: 'tile' }, h('div', { class: 'v' }, rec.bestStreak + '일'), h('div', { class: 'k' }, '최장 연속')),
        h('div', { class: 'tile' }, h('div', { class: 'v' }, ST.fmt(rec.bestDay.min)), h('div', { class: 'k' }, '하루 최고 기록')),
        h('div', { class: 'tile' }, h('div', { class: 'v' }, rec.studied + '일'), h('div', { class: 'k' }, '공부한 날 수')),
        h('div', { class: 'tile' }, h('div', { class: 'v' }, ST.fmt(wk.cur)), h('div', { class: 'k' }, '최근 7일 합계')),
        h('div', { class: 'tile' }, h('div', { class: 'v ' + (dlt >= 0 ? 'ok-text' : 'bad-text') }, (dlt >= 0 ? '+' : '−') + ST.fmt(Math.abs(dlt))), h('div', { class: 'k' }, '그 전 7일보다'))
      )
    );

    // 막대 그래프 (7일 / 30일)
    const n = planUi.range === 30 ? 30 : 7;
    const series = ST.series(S, n, today);
    const top = Math.max(pl.goal * 1.15, ...series.map((x) => x.min), 60);
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-chart' },
        h('div', { class: 'row-head' }, h('h3', { class: 'eyebrow' }, '하루 공부 시간'), h('div', { class: 'right inline' }, h('button', { class: 'btn small', type: 'button', id: 'plan-range-7', 'aria-pressed': String(n === 7), onclick: () => { planUi.range = 7; render(); } }, '7일'), h('button', { class: 'btn small', type: 'button', id: 'plan-range-30', 'aria-pressed': String(n === 30), onclick: () => { planUi.range = 30; render(); } }, '30일'))),
        h(
          'div',
          { class: 'plan-bars n' + n, 'aria-label': '최근 ' + n + '일 공부 시간' },
          h('div', { class: 'plan-goalline', style: 'bottom:' + Math.round((pl.goal / top) * 100) + '%', title: '하루 목표 ' + ST.fmt(pl.goal) }, h('em', null, '목표')),
          series.map((x, i) => h('div', { class: 'plan-bar' + (x.day === today ? ' now' : '') + (x.min >= pl.goal ? ' hit' : ''), title: x.day + ' ' + ST.fmt(x.min) }, h('i', { style: 'height:' + Math.round((x.min / top) * 100) + '%' }), h('span', null, n === 7 || i % 5 === 4 || x.day === today ? x.day.slice(8) : '')))
        ),
        h('p', { class: 'muted small' }, '점선은 하루 목표(' + ST.fmt(pl.goal) + ')야. 목표를 채운 날은 막대가 진해져.')
      )
    );

    // 달력(히트맵)
    const cal = ST.calendar(S, 15, today);
    const lvl = (min) => (min == null ? 'f' : min <= 0 ? '0' : min < pl.goal * 0.25 ? '1' : min < pl.goal * 0.5 ? '2' : min < pl.goal ? '3' : '4');
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-heat' },
        h('h3', { class: 'eyebrow' }, '공부 달력 (최근 15주)'),
        h('div', { class: 'plan-heatmap', 'aria-label': '공부 달력' }, cal.map((col) => h('div', { class: 'hm-col' }, col.map((c) => h('i', { class: 'hm-cell hm' + lvl(c.min), title: c.day + (c.min == null ? '' : ' ' + ST.fmt(c.min)) }))))),
        h('div', { class: 'plan-legend hm-legend' }, h('span', null, '적게'), ['0', '1', '2', '3', '4'].map((l) => h('i', { class: 'hm-cell hm' + l })), h('span', null, '많이 (목표 ' + ST.fmt(pl.goal) + ' 기준)'))
      )
    );

    // 과목별 비율(최근 30일)
    const sm = ST.subjectMinutes(S, P.addDays(today, -29), today);
    const keys = Object.keys(sm).sort((a, b) => sm[b] - sm[a]);
    const sum = keys.reduce((s, k) => s + sm[k], 0);
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-subjdist' },
        h('h3', { class: 'eyebrow' }, '과목별 공부 비율 (최근 30일)'),
        keys.length
          ? [h('div', { class: 'plan-stack' }, keys.map((k, i) => h('i', { style: 'width:' + (sm[k] / sum) * 100 + '%;background:' + SUBJ_COLORS[i % SUBJ_COLORS.length], title: studySubjName(k) + ' ' + ST.fmt(sm[k]) }))), h('div', { class: 'plan-legend' }, keys.map((k, i) => h('span', null, h('b', { style: 'background:' + SUBJ_COLORS[i % SUBJ_COLORS.length] }), studySubjName(k) + ' ' + ST.fmt(sm[k]) + ' (' + Math.round((sm[k] / sum) * 100) + '%)')))]
          : h('p', { class: 'muted small' }, '아직 기록이 없어. 타이머로 과목을 골라 공부하면 여기에 비율이 나와. (화면을 만진 시간은 보고 있던 과목에 자동으로 들어가.)')
      )
    );

    // 지난 14일 기록 고치기
    const series14 = ST.series(S, 14, today);
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '지난 14일 기록 (직접 적은 시간을 고칠 수 있어)'));
    root.appendChild(
      h(
        'div',
        { class: 'rows', id: 'plan-days' },
        series14
          .slice()
          .reverse()
          .map((x) => {
            const m = ST.minutesOn(S, x.day);
            return h(
              'div',
              { class: 'row plan-day', 'data-day': x.day },
              h('div', { class: 'row-head' }, h('span', { class: 'name' }, x.day.slice(5).replace('-', '/') + (x.day === today ? ' (오늘)' : '')), h('span', { class: 'right' }, ST.fmt(m.total))),
              h('div', { class: 'inline' }, h('span', { class: 'muted small' }, '자동 ' + ST.fmt(m.auto) + ' · 타이머 ' + ST.fmt(m.timer) + ' · 직접'), h('input', { type: 'number', id: 'plan-day-' + x.day, inputmode: 'numeric', min: 0, step: 5, placeholder: '분', value: m.manual ? String(m.manual) : '', onchange: (e) => { ST.setManual(S, x.day, Number(e.target.value) || 0); save(); render(); } }))
            );
          })
      )
    );
  }

  function planPlanSection(root, pl) {
    const ST = G.study;
    const today = P.today();
    const ev = ST.evaluate(S, pl);
    const numInput = (id, val, ph, onchange) => h('input', { type: 'number', id, inputmode: 'numeric', min: 0, step: 5, placeholder: ph, value: val === '' || val == null ? '' : String(val), onchange });

    // 시험 계획
    const exam = S.settings.examDate || '';
    const needTxt = ST.fmt(pl.needMin);
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-exam-panel' },
        h('h3', { class: 'eyebrow' }, '시험 계획'),
        h(
          'div',
          { class: 'field plan-fill' },
          h('label', { for: 'plan-exam' }, h('strong', null, '시험 날짜')),
          h('div', { class: 'inline' }, h('input', { type: 'date', id: 'plan-exam', value: exam, onchange: (e) => planSet('examDate', e.target.value || '') }), exam ? h('button', { class: 'btn small', type: 'button', onclick: () => planSet('examDate', '') }, '지우기') : null),
          h('label', { for: 'plan-goal' }, h('strong', null, '하루 목표 시간(분)'), h('span', { class: 'muted small' }, ' · 비우면 시험일에 맞춰 자동')),
          numInput('plan-goal', S.settings.dailyGoalMin > 0 ? S.settings.dailyGoalMin : '', '자동', (e) => planSet('dailyGoalMin', Math.max(0, Math.round(Number(e.target.value) || 0))))
        ),
        pl.past
          ? h('p', { class: 'note' }, '시험 날짜가 지났어. 다음 시험 날짜를 넣어 줘.')
          : exam
          ? h('p', null, '시험까지 ', h('strong', null, pl.daysLeft === 0 ? '오늘이 시험이야' : pl.daysLeft + '일'), ' 남았어. 남은 포인트 ' + pl.remPts + '개를 익숙하게 하려면 앞으로 약 ' + needTxt + '이 필요하고, 하루 ' + (pl.requiredDaily ? ST.fmt(pl.requiredDaily) : '–') + ' 정도가 권장돼.')
          : h('p', { class: 'muted' }, '시험 날짜를 넣으면 하루에 얼마나 해야 하는지 계산해 줄게. 날짜가 없으면 하루 ' + ST.fmt(pl.goal) + '(기본)로 계획해.'),
        h(
          'details',
          { class: 'plan-assume' },
          h('summary', null, '계산 가정 보기·바꾸기'),
          h('p', { class: 'muted small' }, '필요 시간 = 남은 포인트(아직 익숙해지지 않은 문제 유형) × 포인트당 분 × 여유 1.3(복습·모의고사). 과목별 배분은 남은 양이 많고 정답률이 낮을수록 더 많이 줘. 전부 추정치라서 해 보면서 바꿔.'),
          h('label', { for: 'plan-mpp' }, '포인트 하나를 익숙하게 하는 데 걸리는 분'),
          numInput('plan-mpp', pl.mp, '8', (e) => planSet('minPerPoint', Math.max(2, Math.min(60, Math.round(Number(e.target.value) || 8)))))
        )
      )
    );

    // 오늘 할 일
    const tasks = [];
    const due = P.dueReviews(S).length;
    if (due) tasks.push({ id: 'review', title: '복습 ' + due + '개', min: Math.min(20, Math.max(5, due)), sub: '틀렸던 문제를 다시 풀어 기억을 굳혀', go: () => goTab('review'), label: '복습하러 가기' });
    pl.alloc
      .filter((a) => a.min > 0)
      .slice(0, 3)
      .forEach((a) => {
        const cp = G.concepts.find((c) => {
          if (c.subject !== a.id) return false;
          const x = P.conceptPoints(S, c.id);
          return x.total > x.mastered;
        });
        if (cp) tasks.push({ id: 'sub-' + a.id, title: a.name + ' · ' + cp.name, min: a.min, sub: '이 과목 남은 포인트 ' + a.remaining + '개', cid: cp.id });
      });
    const weak = G.concepts
      .map((c) => ({ c, st: P.conceptStat(S, c.id) }))
      .filter((x) => x.st.n >= 3 && x.st.c / x.st.n < 0.6)
      .sort((a, b) => a.st.c / a.st.n - b.st.c / b.st.n)[0];
    if (weak) tasks.push({ id: 'weak', title: '약한 개념 · ' + weak.c.name, min: 15, sub: '정답률 ' + pct(weak.st.c, weak.st.n) + ' — 반복해서 풀어 보자', go: () => startWeak(weak.c.id), label: '바로 풀기' });
    const hs = X().hist.list();
    const lastExam = hs.length ? hs[hs.length - 1].t : 0;
    const weekNote = !lastExam || Date.now() - lastExam > 7 * 86400000 ? '이번 주에 모의고사를 한 번도 안 봤어. 주 1회(약 2시간 30분)는 보는 걸 권해.' : '';
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-tasks' },
        h('h3', { class: 'eyebrow' }, '오늘 할 일 (목표 ' + ST.fmt(pl.goal) + ')'),
        tasks.length
          ? h(
              'div',
              { class: 'rows' },
              tasks.map((t) =>
                h(
                  'div',
                  { class: 'row plan-task', 'data-task': t.id },
                  h('div', { class: 'row-head' }, h('span', { class: 'name' }, t.title), h('span', { class: 'right muted small' }, ST.fmt(t.min))),
                  h('p', { class: 'muted small' }, t.sub),
                  h('div', { class: 'inline' }, t.cid ? [h('button', { class: 'btn small', type: 'button', onclick: () => openUnit(t.cid) }, '개념 보기'), h('button', { class: 'btn small soft', type: 'button', onclick: () => startDrill(t.cid, null) }, '문제 반복')] : h('button', { class: 'btn small', type: 'button', onclick: t.go }, t.label))
                )
              )
            )
          : h('p', { class: 'muted' }, '남은 포인트가 없어. 모의고사로 실력을 확인해 봐.'),
        weekNote ? h('p', { class: 'note' }, weekNote) : null
      )
    );

    // 잘하고 있나?
    const LV = { good: ['잘하고 있어', '계획한 만큼 하고 있어. 이대로 이어 가자.'], ok: ['조금만 더', '계획에 거의 가까워. 하루에 조금씩만 더 늘려 보자.'], low: ['계획보다 부족해', '지금 속도면 계획을 못 채워. 하루 시간을 늘리거나 시험 날짜·목표를 다시 봐 줘.'], none: ['기록을 쌓아 봐', '공부한 시간이 아직 없어. 오늘 공부하면 여기서 평가해 줄게.'] };
    const overall = pl.subjects.reduce((a, x) => ({ t: a.t + x.total, m: a.m + x.mastered }), { t: 0, m: 0 });
    const paceTxt = ev.pace ? (ev.pace.diff >= 0 ? '지금 속도(최근 7일 평균)면 시험일보다 약 ' + ev.pace.diff + '일 일찍 끝낼 수 있어.' : '지금 속도로는 시험일까지 약 ' + -ev.pace.diff + '일이 모자라. 하루 ' + ST.fmt(pl.requiredDaily) + ' 이상이 필요해.') : '';
    const examAvg = hs.length ? Math.round(hs.slice(-3).reduce((s, x) => s + (x.avg || 0), 0) / Math.min(3, hs.length)) : null;
    root.appendChild(
      h(
        'section',
        { class: 'panel', id: 'plan-eval' },
        h('h3', { class: 'eyebrow' }, '잘하고 있나?'),
        h('div', { class: 'plan-verdict ' + ev.level, id: 'plan-verdict' }, h('strong', null, LV[ev.level][0]), h('span', null, LV[ev.level][1])),
        h(
          'div',
          { class: 'tiles' },
          h('div', { class: 'tile' }, h('div', { class: 'v' }, ST.fmt(ev.a7)), h('div', { class: 'k' }, '최근 7일 하루 평균')),
          h('div', { class: 'tile' }, h('div', { class: 'v' }, ST.fmt(ev.total)), h('div', { class: 'k' }, '지금까지 누적')),
          h('div', { class: 'tile' }, h('div', { class: 'v' }, pct(S.total.c, S.total.n)), h('div', { class: 'k' }, '전체 정답률')),
          h('div', { class: 'tile' }, h('div', { class: 'v' }, overall.m + '/' + overall.t), h('div', { class: 'k' }, '익숙해진 포인트'))
        ),
        ev.ratio != null ? h('p', { class: 'small' }, '기준 하루 ' + ST.fmt(ev.ref) + ' 대비 ' + Math.round(ev.ratio * 100) + '%') : null,
        paceTxt ? h('p', null, paceTxt) : null,
        examAvg != null ? h('p', { class: 'small muted' }, '최근 모의고사 평균 ' + examAvg + '점(합격선 평균 60점, 과목당 40점)') : null,
        h('p', { class: 'muted small' }, '기준은 "시험일에 맞춘 하루 권장 시간"(시험일이 없으면 내 목표)이고, 70% 이상이면 조금만 더, 100% 이상이면 잘하고 있다고 봐. 전부 추정이라 참고만 해.')
      )
    );

    // 과목별 진도와 오늘 배분
    const am = {};
    pl.alloc.forEach((a) => (am[a.id] = a.min));
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '과목별 진도 · 오늘 권장 시간'));
    root.appendChild(
      h(
        'div',
        { class: 'rows', id: 'plan-subjects' },
        pl.subjects.map((x) =>
          h(
            'div',
            { class: 'row' },
            h('div', { class: 'row-head' }, h('span', { class: 'name' }, x.name), h('span', { class: 'right muted small' }, '오늘 ' + ST.fmt(am[x.id] || 0))),
            planBar(x.total ? x.mastered / x.total : 0),
            h('div', { class: 'stat-line' }, h('span', null, '익숙해진 포인트 ' + x.mastered + ' / ' + x.total), h('span', null, '정답률 ' + (x.acc == null ? '–' : Math.round(x.acc * 100) + '%')))
          )
        )
      )
    );
  }

  function renderPlan(root) {
    const today = P.today();
    if (!planUi.day || planUi.day > today) planUi.day = today;
    const pl = studyPlan();
    const secs = [
      ['timer', '타이머'],
      ['stats', '통계'],
      ['plan', '계획'],
    ];
    root.appendChild(h('h2', null, '공부 시간'));
    root.appendChild(
      h(
        'div',
        { class: 'chips', role: 'tablist', 'aria-label': '공부 시간 화면' },
        secs.map(([id, label]) => h('button', { class: 'chip', type: 'button', role: 'tab', id: 'plan-sec-' + id, 'aria-pressed': String(planUi.sec === id), onclick: () => { planUi.sec = id; render(); } }, label))
      )
    );
    if (planUi.sec === 'stats') planStatsSection(root, pl);
    else if (planUi.sec === 'plan') planPlanSection(root, pl);
    else planTimerSection(root, pl);
    timerEnsureLoop();
  }

  // ───────── 기록 동기화(설정 화면) ─────────
  function syncLabel(sy) {
    const when = sy.at ? new Date(sy.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : '';
    return (
      {
        starting: '연결을 확인하는 중이야…',
        unavailable: '이 화면에서는 쓸 수 없어. claude.ai에 로그인한 상태로 웹 주소(is.gd/gisa2026)를 열면 아이폰·맥 기록이 하나로 이어져. 지금은 이 브라우저에만 저장돼.',
        syncing: '동기화하는 중…',
        ok: 'claude.ai 계정에 연결돼 있어' + (when ? ' · 마지막 동기화 ' + when : ''),
        readonly: sy.message,
        error: sy.message,
        off: '꺼져 있어. 기록은 이 브라우저에만 저장돼.',
      }[sy.state] || ''
    );
  }

  // AI에게 물어본 내용 저장 현황(매일 복습 알림이 이걸 읽어 가)
  function renderAiqaSettings(root) {
    if (!G.aiqa) return;
    const st = G.aiqa.status();
    const n = G.aiqa.count();
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, 'AI 질문 복습'));
    root.appendChild(
      h(
        'div',
        { class: 'panel', id: 'aiqa-panel' },
        h('p', { class: 'muted small' }, 'AI에게 물어본 질문과 답은 자동으로 저장돼. 저장된 질문 ' + n + '개' + (G.aiqa.pending() ? ' (클라우드에 올리는 중 ' + G.aiqa.pending() + '개)' : '') + '.'),
        h('p', { class: 'muted small' }, st === 'cloud' ? '클라우드(내 계정에서만 보이는 저장소)에 같이 저장돼. 매일 한 번, 랜덤한 시간에 이 중에서 골라 복습 알림으로 보내 줄 수 있어.' : st === 'local' ? '지금은 이 브라우저에만 저장돼. claude.ai에서 열어야 클라우드에 저장되고 복습 알림이 이걸 읽을 수 있어.' : '저장소 연결을 확인하는 중이야…')
      )
    );
  }

  function renderSyncSettings(root, sw) {
    const sy = G.sync ? G.sync.status() : { state: 'unavailable' };
    const canUse = G.sync && G.sync.available();
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '기록 동기화'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        h(
          'div',
          { class: 'field' },
          h('p', { class: 'small', id: 'sync-status' }, syncLabel(sy)),
          h('p', { class: 'small muted' }, 'claude.ai 계정 기준으로 저장돼서 다른 사람과는 섞이지 않아. 두 기기에서 따로 풀었으면 문제를 더 많이 푼 쪽의 통계를 남기고, 읽은 레슨·풀이 기록·복습 일정은 합쳐.')
        ),
        canUse ? sw('sync-on', 'syncOn', '자동 동기화', '기록이 바뀌면 몇 초 뒤에 올리고, 앱을 열 때와 다시 돌아왔을 때 최신 기록을 받아 와.') : null,
        canUse ? h('div', { class: 'field' }, h('div', { class: 'inline' }, h('button', { class: 'btn', id: 'sync-now', disabled: sy.state === 'syncing', onclick: () => { G.sync.syncNow(); } }, '지금 동기화'))) : null
      )
    );
  }

  // ───────── 설정 탭 ─────────
  // AI 답변이 나오는 속도(천천히 읽을 수 있게 글자를 나눠서 보여 줌)
  function aiSpeedField() {
    if (!G.aiTutor || !G.aiTutor.getSpeed) return null;
    const sel = h(
      'select',
      { id: 'ai-speed-select', onchange: (e) => G.aiTutor.setSpeed(e.target.value) },
      h('option', { value: 'slow' }, '천천히 (읽기 편하게)'),
      h('option', { value: 'normal' }, '보통'),
      h('option', { value: 'fast' }, '바로 (오는 대로)')
    );
    sel.value = G.aiTutor.getSpeed();
    return h('div', { class: 'field' }, h('label', { for: 'ai-speed-select' }, h('strong', null, 'AI 답변이 나오는 속도')), sel);
  }
  // 기록 초기화: 한 번 누르면 재밌게 되묻고, 확인 버튼은 몇 초 뒤에야 눌려서 실수로 연달아 눌러도 안 지워진다
  const RESET_LINES = [
    '정말요? 쌓아 온 정답들이 짐 싸고 있어요.',
    '잠깐, 방금 그 손가락 실수 아니죠? 한 번만 더 확인할게요.',
    '지우면 연속 정답 기록도 같이 꺼져요. 전기도 한 번 끊으면 다시 켜야 하잖아요.',
    '이 버튼은 되돌리기가 없어요. 두 번 눌러야 열리는 금고예요.',
    '푼 문제들이 눈물을 닦고 있어요. 그래도 새로 시작할 거예요?',
  ];
  const RESET_DONE = ['깨끗이 비웠어요. 오늘부터 다시 1일!', '전원 OFF → ON. 새 마음으로 시작해요!', '기록을 지웠어요. 이제부터 만점 가는 길만 남았어요.'];
  function resetConfirmBox() {
    const line = RESET_LINES[view.resetLine == null ? 0 : view.resetLine % RESET_LINES.length];
    const ok = h(
      'button',
      {
        class: 'btn danger',
        id: 'reset-confirm',
        disabled: true,
        onclick: () => {
          const theme = S.settings.theme;
          const look = S.settings.look;
          const fs = S.settings.fontScale;
          G.store.clear();
          S = P.emptyState();
          S.settings.theme = theme;
          if (look) S.settings.look = look;
          if (fs) S.settings.fontScale = fs;
          P.replaceAll(S);
          save();
          view.resetArmed = false;
          view.mode = 'normal';
          nextQuestion();
          toast(RESET_DONE[Math.floor(Math.random() * RESET_DONE.length)]);
          render();
        },
      },
      '잠깐만요… 3'
    );
    let n = 3;
    const timer = setInterval(() => {
      if (!ok.isConnected) return clearInterval(timer);
      n -= 1;
      if (n <= 0) {
        clearInterval(timer);
        ok.disabled = false;
        ok.textContent = '네, 새로 시작할래요';
      } else ok.textContent = '잠깐만요… ' + n;
    }, 700);
    return h(
      'div',
      { class: 'reset-box' },
      h('p', { class: 'reset-line', id: 'reset-line' }, line),
      h('div', { class: 'inline' }, h('button', { class: 'btn', id: 'reset-cancel', onclick: () => { view.resetArmed = false; render(); } }, '아차, 취소!'), ok)
    );
  }

  function renderSettings(root) {
    const m = view.msg;
    renderUpdateLog(root);
    const sw = (id, key, title, desc) =>
      h(
        'label',
        { class: 'switch field', for: id },
        h('input', {
          type: 'checkbox',
          id,
          checked: !!S.settings[key],
          onchange: (e) => {
            S.settings[key] = e.target.checked;
            save();
            if (key === 'skipOrder') nextQuestion();
            if (key === 'syncOn' && G.sync) G.sync.setEnabled(e.target.checked);
            render();
          },
        }),
        h('span', null, h('strong', null, title), h('br'), h('span', { class: 'muted small' }, desc))
      );
    const themeSel = h(
      'select',
      {
        id: 'theme-select',
        onchange: (e) => {
          setTheme(e.target.value);
        },
      },
      h('option', { value: 'system' }, '기기 설정 따라가기'),
      h('option', { value: 'light' }, '밝게'),
      h('option', { value: 'dark' }, '어둡게')
    );
    themeSel.value = S.settings.theme || 'system';
    const fontSel = h(
      'select',
      {
        id: 'font-select',
        onchange: (e) => {
          S.settings.fontScale = Number(e.target.value);
          save();
          applyTheme();
        },
      },
      FONT_STEPS.map((v) => h('option', { value: String(v) }, FONT_NAMES[v]))
    );
    fontSel.value = String(FONT_STEPS.indexOf(fontScaleNow()) >= 0 ? fontScaleNow() : 1);

    root.appendChild(h('h2', null, '설정'));
    if (!G.store.isAvailable())
      root.appendChild(h('div', { class: 'banner' }, '이 브라우저에서는 기록을 저장할 수 없어(개인정보 보호 모드일 수 있어). 새로고침하면 기록이 사라져.'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        sw('skip-order', 'skipOrder', '순서 건너뛰기 (전부 열기)', '선행 개념 조건 없이 모든 개념을 열어.'),
        sw('mix-static', 'mixStatic', '이론형 문제 섞기', '숫자 계산이 아닌 개념 문제도 가끔(약 20%) 섞어서 내.'),
        h('div', { class: 'field' }, h('label', { for: 'theme-select' }, h('strong', null, '화면 테마')), themeSel),
        h('div', { class: 'field' }, h('label', { for: 'font-select' }, h('strong', null, '글자 크기'), h('br'), h('span', { class: 'muted small' }, '이 기기에만 저장돼서 폰과 PC를 따로 정할 수 있어.')), fontSel),
        aiSpeedField(),
        pulseField()
      )
    );
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '위 메뉴'));
    root.appendChild(tabMenuSettings());
    renderAiqaSettings(root);
    renderTutorSettings(root);
    renderSyncSettings(root, sw);
    renderFollowSettings(root);

    const keyInput = h('input', { type: 'text', id: 'key-input', placeholder: '예: t:ohm-current#12345', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    if (KG()) {
      root.appendChild(h('h3', { class: 'group-title eyebrow' }, '내 기출 보관함'));
      root.appendChild(kigeumSettings());
    }
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '문제 번호로 다시 풀기'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        h(
          'div',
          { class: 'field' },
          h('p', { class: 'small muted' }, '문제 카드 오른쪽 위의 번호를 넣으면 숫자까지 똑같은 문제가 다시 나와.'),
          h(
            'div',
            { class: 'inline' },
            keyInput,
            h(
              'button',
              {
                class: 'btn',
                id: 'load-key',
                onclick: () => {
                  try {
                    loadKey(keyInput.value);
                    view.msg = {};
                    goTab('practice');
                  } catch (e) {
                    view.msg = { key: e.message };
                    render();
                  }
                },
              },
              '불러오기'
            )
          ),
          m.key ? h('p', { class: 'msg err' }, m.key) : null
        )
      )
    );

    const pasteBox = h('textarea', { id: 'import-box', placeholder: '백업 코드를 여기에 붙여 넣어' });
    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '기록 백업'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        h(
          'div',
          { class: 'field' },
          h('p', { class: 'small muted' }, '동기화를 쓸 수 없거나 꺼 두면 기록은 이 브라우저(localStorage)에만 저장돼. 지켜 두고 싶으면 백업 코드를 만들어 메모에 붙여 둬. 백업을 가져오면 동기화 중인 다른 기기의 기록도 그 백업으로 바뀌어.'),
          h(
            'div',
            { class: 'inline' },
            h('button', { class: 'btn', id: 'make-backup', onclick: () => { view.backupOut = JSON.stringify(S); render(); } }, '백업 코드 만들기'),
            view.backupOut
              ? h(
                  'button',
                  {
                    class: 'btn',
                    onclick: () => {
                      const box = document.getElementById('export-box');
                      const done = () => toast('복사했어');
                      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(view.backupOut).then(done, () => { box.select(); toast('복사가 막혀 있어. 선택된 글을 직접 복사해 줘.'); });
                      else { box.select(); toast('선택된 글을 직접 복사해 줘.'); }
                    },
                  },
                  '복사'
                )
              : null
          ),
          view.backupOut ? h('textarea', { id: 'export-box', readonly: true }, view.backupOut) : null
        ),
        h(
          'div',
          { class: 'field' },
          pasteBox,
          h(
            'button',
            {
              class: 'btn',
              id: 'import-backup',
              onclick: () => {
                try {
                  const data = JSON.parse(pasteBox.value);
                  if (!data || data.v !== 1) throw new Error('형식이 달라');
                  S = P.normalize(data);
                  P.replaceAll(S);
                  save();
                  applyTheme();
                  view.msg = { imp: '가져왔어. 푼 문제 ' + S.total.n + '개.' };
                  nextQuestion();
                } catch (e) {
                  view.msg = { impErr: '백업 코드를 읽지 못했어. 처음부터 끝까지 빠짐없이 붙여 넣었는지 확인해 줘.' };
                }
                render();
              },
            },
            '백업 가져오기'
          ),
          m.imp ? h('p', { class: 'msg ok' }, m.imp) : null,
          m.impErr ? h('p', { class: 'msg err' }, m.impErr) : null
        )
      )
    );

    root.appendChild(h('h3', { class: 'group-title eyebrow' }, '초기화'));
    root.appendChild(
      h(
        'div',
        { class: 'rows' },
        h(
          'div',
          { class: 'field' },
          h('p', { class: 'small muted' }, '푼 기록, 정답률, 복습 일정을 모두 지워. 되돌릴 수 없어서 두 번 물어볼게. 동기화 중이면 다른 기기의 기록도 같이 지워져.'),
          view.resetArmed ? resetConfirmBox() : h('button', { class: 'btn', id: 'reset', onclick: () => { view.resetLine = Math.floor(Math.random() * RESET_LINES.length); view.resetArmed = true; render(); } }, '기록 초기화')
        )
      )
    );
    root.appendChild(h('p', { class: 'muted small' }, '버전 ' + G.version + ' · 문제 템플릿 ' + G.templateList.length + '개 · 이론형 ' + G.staticBank.length + '개 · 모든 문제는 자체 제작'));
  }

  // ───────── 그리기 ─────────
  // PC 오른쪽 AI 패널이 "지금 무엇을 보고 있는지" 알 수 있게 화면 상태를 정리해서 건넨다
  function statsSummary() {
    const rows = G.concepts
      .map((c) => ({ name: c.name, st: P.conceptStat(S, c.id) }))
      .filter((r) => r.st.n >= 3)
      .sort((a, b) => a.st.c / a.st.n - b.st.c / b.st.n)
      .slice(0, 6);
    const read = Object.keys(S.lessons || {}).length;
    return (
      '푼 문제 ' + S.total.n + '개, 전체 정답률 ' + pct(S.total.c, S.total.n) + ', 읽은 레슨 ' + read + '/' + G.lessons.length + '. ' +
      (rows.length ? '정답률이 낮은 개념: ' + rows.map((r) => r.name + ' ' + pct(r.st.c, r.st.n) + '(' + r.st.n + '문제)').join(', ') : '아직 3문제 이상 푼 개념이 없어.')
    );
  }

  function aiContext() {
    if (view.tab === 'practice' && view.mode === 'kigeum') return { kind: 'general', label: '기출 CBT 반복', stats: statsSummary() };
    if (view.tab === 'practice' && view.q) {
      return { kind: 'question', q: view.q, answered: view.answered, chosen: view.chosen, label: '문제 · ' + concept(view.q.conceptId).name };
    }
    if (view.tab === 'learn' && view.lessonId) {
      const l = G.lessonMap[view.lessonId];
      return {
        kind: 'lesson',
        lesson: l,
        concept: l.concept ? concept(l.concept) : null,
        quiz: view.quiz ? { q: view.quiz.q, answered: view.quiz.chosen >= 0 } : null,
        label: '레슨 · ' + l.title,
      };
    }
    if (view.tab === 'units' && view.unitCid) {
      const c = concept(view.unitCid);
      return { kind: 'unit', concept: c, points: G.pointsFor(c.id), label: '단락 · ' + c.name };
    }
    const names = { learn: '배우기 목록', units: '과목별 단원 목록', today: '오늘의 전기', practice: '문제풀이', exam: '모의고사', review: '복습', stats: '기록', plan: '공부 시간', settings: '설정' };
    return { kind: 'general', label: names[view.tab] || '', stats: statsSummary() };
  }

  let pendingBoot = false; // 보던 화면 기록을 가져오는 동안(최대 약 2초) 첫 화면을 그리지 않는다
  function render() {
    if (pendingBoot) return;
    // 다른 문제로 넘어가면 계산기 시연을 끝낸다
    if (G.calcDemo && G.calcDemo.active() && G.calcDemo.scope() === 'question' && G.calcDemo.key() !== (view.q && view.q.key)) G.calcDemo.stop();
    renderBar();
    const root = document.getElementById('view');
    root.textContent = '';
    const fn = { learn: renderLearn, units: renderUnits, today: renderToday, practice: renderPractice, exam: renderExamTab, review: renderReview, stats: renderStats, plan: renderPlan, settings: renderSettings }[view.tab];
    fn(root);
    if (G.mathUi) G.mathUi.typeset(root);
    if (G.wikiUi) G.wikiUi.link(root);
    if (G.aiTutor) G.aiTutor.updateSide();
    rememberView();
  }
  let scrollTimer = null;
  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(rememberView, 250);
  }, { passive: true });

  // 맥 키보드: 1~4 고르기, Enter/N 다음 문제
  document.addEventListener('keydown', (e) => {
    if (view.tab === 'exam' && view.ex && !view.ex.result && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (e.target && e.target.closest && e.target.closest('#calc'))) return;
      if (/^[1-4]$/.test(e.key)) {
        examPick(Number(e.key) - 1);
        e.preventDefault();
      } else if (e.key === 'ArrowRight' || e.key === 'n' || e.key === 'N') {
        examGo(view.ex.c.idx + 1);
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        examGo(view.ex.c.idx - 1);
        e.preventDefault();
      }
      return;
    }
    if (view.tab === 'practice' && view.mode === 'kigeum' && view.kg && view.kg.q && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tg = (e.target && e.target.tagName) || '';
      if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (e.target && e.target.closest && e.target.closest('#calc'))) return;
      if (!view.kg.answered && /^[1-4]$/.test(e.key)) {
        kigeumAnswer(Number(e.key) - 1);
        e.preventDefault();
      } else if (view.kg.answered && (e.key === 'Enter' || e.key === 'n' || e.key === 'N')) {
        kigeumNext();
        render();
        window.scrollTo(0, 0);
        e.preventDefault();
      }
      return;
    }
    if (view.tab !== 'practice' || !view.q || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.target && e.target.closest && e.target.closest('#calc')) return; // 계산기에 입력 중일 땐 문제 단축키 끔
    if (!view.answered && /^[1-4]$/.test(e.key)) {
      answer(Number(e.key) - 1);
      e.preventDefault();
    } else if (view.answered && (e.key === 'Enter' || e.key === 'n' || e.key === 'N')) {
      nextQuestion();
      render();
      window.scrollTo(0, 0);
      e.preventDefault();
    }
  });

  // 첫 화면 정하기: 기억해 둔 자리가 있으면 거기로, 없으면 기본 화면
  function finishBoot(rec) {
    pendingBoot = false;
    restoring = true;
    const back = restoreView(rec);
    if (back && back.kg && back.kg.id && KG() && KG().get(back.kg.id)) {
      const q = KG().get(back.kg.id);
      view.mode = 'kigeum';
      view.kg = { filter: Object.assign({ s: 0, cid: null, from: 0 }, back.kg.f || {}), q, answered: !!back.kg.a, chosen: typeof back.kg.c === 'number' ? back.kg.c : -1, expl: null };
      if (view.kg.answered) kgxPeek(q);
    } else if (!(back && back.tab === 'practice' && view.q)) nextQuestion();
    render();
    restoring = false;
    booting = false;
    if (back && back.exam && G.exam && G.exam.cur.load() && G.exam.remaining(G.exam.cur.load()) > 0) startExam(true);
    if (back && back.y) setTimeout(() => window.scrollTo(0, back.y), 60);
    announceUpdate();
    bootKeyPending = true;
    rememberView();
    setTimeout(refreshResume, 2500);
  }

  // 배경: 천천히 흘러가는 3상 교류 파형(120°씩 어긋난 사인파 세 개)과 은은한 빛무리. 글을 가리지 않게 아주 옅게 깐다.
  function mountBackdrop() {
    if (document.getElementById('bg-art')) return;
    const P = 800; // 파형 한 주기의 가로 길이(이만큼 흘러가면 처음과 똑같아서 끊김 없이 반복)
    const wave = (amp, ph, y) => {
      let d = '';
      for (let i = 0; i <= 240; i++) {
        const x = (i * P * 3) / 240;
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + amp * Math.sin((x / P) * 2 * Math.PI + ph)).toFixed(1);
      }
      return d;
    };
    const svg =
      '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g class="bg-wave"><path class="w1" d="' + wave(70, 0, 600) + '"/><path class="w2" d="' + wave(70, 2.094, 600) + '"/><path class="w3" d="' + wave(70, 4.189, 600) + '"/></g>' +
      '<g class="bg-wave slow"><path class="w1 thin" d="' + wave(34, 1, 180) + '"/><path class="w2 thin" d="' + wave(34, 3.1, 180) + '"/></g>' +
      '</svg>';
    const el = document.createElement('div');
    el.id = 'bg-art';
    el.className = 'bg-art';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i class="orb o1"></i><i class="orb o2"></i>' + svg;
    document.body.prepend(el);
  }

  function start() {
    if (G.kigeum) G.kigeum.load().then(() => render());
    if (!S.settings.theme) S.settings.theme = 'system';
    if (S.total.n === 0 && !Object.keys(S.lessons || {}).length) view.tab = 'learn';
    applyTheme();
    mountBackdrop();
    if (G.pulse) G.pulse.start(pulseMin, pulseIdle);
    if (G.nudge) G.nudge.start(nudgeMin, nudgeTarget);
    const local = lsGet(VIEW_KEY);
    const hasClaude = () => typeof window.claude !== 'undefined' && window.claude && typeof window.claude.use === 'function';
    // 기출 CBT·단락 없는 기출 화면은 기출 보관함을 읽은 다음에 복원
    const boot = (rec) => {
      if (rec && ((rec.kg && rec.kg.id) || rec.rt) && G.kigeum) {
        pendingBoot = true;
        const done = () => finishBoot(rec);
        G.kigeum.load().then(done, done);
      } else finishBoot(rec);
    };
    const wantCloud = !local && G.sync && G.sync.peek && S.settings.syncOn !== false && (hasClaude() || location.protocol !== 'file:');
    if (wantCloud) {
      pendingBoot = true;
      // 업데이트 직후에는 계정 연결(window.claude)이 조금 늦게 붙을 수 있어서 최대 1.2초 기다린다
      const waitClaude = (left) => (hasClaude() || left <= 0 ? Promise.resolve() : new Promise((r) => setTimeout(r, 100)).then(() => waitClaude(left - 100)));
      waitClaude(1200)
        .then(() => (hasClaude() ? G.sync.peek('view', 1800) : null))
        .then((r) => {
          pendingBoot = false;
          boot(r && Date.now() - (r.t || 0) < 7 * 24 * 3600 * 1000 ? r : null);
        });
    } else boot(local);
    adoptLocalMenu();
    adoptLocalTheme();
    if (G.sync) {
      G.sync.init({
        getState: () => S,
        // 서버 기록과 합친 결과를 이 기기에 적용(로컬 저장만 하고, 다시 올리는 건 동기화가 알아서 함)
        apply(merged, info) {
          const before = info && info.background ? P.canon(P.syncView(S).settings) : null;
          S = merged;
          G.store.save(S);
          applyTheme();
          if (info && info.background) {
            // 켜 둔 화면에 조용히 반영: 위 메뉴·설정이 바뀌었거나 기록을 보는 화면이면 다시 그리고, 아니면 위쪽만(읽던 화면은 그대로)
            const a = document.activeElement;
            const typing = !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button)$/.test(a.type)));
            const redraw = before !== P.canon(P.syncView(S).settings) || ['stats', 'plan', 'review'].indexOf(view.tab) >= 0;
            if (redraw && !typing) render();
            else renderBar();
            return;
          }
          if (!live.on && info && info.hadLocal && info.hadRemote) toast('다른 기기의 기록과 합쳤어');
          render();
        },
        onStatus() {
          maybeBackfill();
          paintSyncDot();
          paintShare(); // 주인 여부가 정해지면 "공개 중" 띠를 맞춰 보여 줌
          maybeAutoWatch();
          if (view.tab === 'settings') render();
        },
      });
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !booting) refreshResume();
    });
    // 공부 시간 자동 측정(앱 안에서 화면을 만지며 공부한 시간): 이 기기 몫만 세서 저장하고, 계정 동기화로 합쳐진다
    if (G.study && G.study.track) {
      G.study.track({
        getState: () => S,
        dev: () => devInfo().id,
        subject: studySubject, // 보고 있는 화면의 과목(자동 측정을 과목별로 나눠 담음)
        suspended: () => G.study.timer.running(), // 타이머가 돌고 있으면 자동 측정은 쉼(겹쳐 세지 않음)
        onChange: () => {
          save();
          checkGoalCelebrate();
          if (view.tab === 'plan' && !(document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))) render();
        },
      });
    }
    if (G.study && G.study.timer && G.study.timer.active()) timerEnsureLoop(); // 화면을 닫았다 열어도 돌고 있던 타이머는 이어서
    if (live.on) paintLive();
    liveStart(); // 따라가기를 켜 두었거나 자동 따라가기가 켜져 있으면 구독을 시작
    paintShare();
    // 구경 전용 연결(기록 동기화와 따로): 주인이 아닌 계정이면 바로 구경을 시작한다
    if (G.sync && G.sync.watchBoot) G.sync.watchBoot().then(() => { paintShare(); maybeAutoWatch(); if (view.tab === 'settings') render(); });
    setInterval(() => {
      if (!document.hidden && !booting) refreshResume();
    }, 120000);
    if (G.aiTutor) {
      G.aiTutor.mountSide(aiContext);
      G.aiTutor.onReady(() => render());
      G.aiTutor.onLayoutChange(() => render());
    }
  }

  // 테스트(브라우저 점검)용 진입점
  function _load(key) {
    loadKey(key);
    view.tab = 'practice';
    render();
  }
  G.ui = { _liveDbg: () => ({ on: live.on, auto: live.auto, obs: liveObs && { st: liveObs.st, t: liveObs.t, dev: liveObs.dev, tab: liveObs.tab }, now: Date.now(), touch: lastTouch, studying: studying(), declined: autoDeclined, autoOn: autoOn(), me: devInfo().id }), _liveBeat: liveBeat, _liveTune: (o) => { if (o && o.study != null) STUDY.ms = o.study; if (o && o.gap != null) STUDY.gap = o.gap; if (o && o.active != null) ACTIVE_MS = o.active; }, _remember: rememberView, _liveIdle: () => { lastTouch = 1; }, startKigeum, openLesson, openUnit, start, _view: view, _state: () => S, _next: nextQuestion, _setKgOnly: setKgOnly, _recentOk: recentConceptOk, _load, _answer: answer, _openLesson: openLesson, _openUnit: openUnit, _startDrill: startDrill, startExam, examPick, examGo, examSubmit, giveUp, startWeak };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(globalThis.GISA);
