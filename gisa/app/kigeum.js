// 내 기출 보관함: 사용자가 가진 기출·CBT 문제 파일(JSON)을 이 브라우저에 가져와서 반복해 푼다.
//  - 문제는 사이트 코드나 서버에 올라가지 않고, 가져온 사람의 브라우저(IndexedDB)에만 저장된다. (공유 링크로 새지 않음)
//  - 문제 형식: { id, exam:'2019-08-04', s:1~4(과목), n:번호, q:'문제', c:['보기1',…4], a:정답(1~4), p:정답률(선택), f:출제 횟수(선택) }
//  - 가져올 때 글 속의 용어(용어 사전)로 우리 개념에 자동으로 이어 붙인다(개념별 "기출 반복"에 쓰임).
(function (G) {
  'use strict';

  const DB = 'gisa-kigeum';
  const STORE = 'q';
  const STAT_KEY = 'gisa-kigeum-stats';
  const SUBJECTS = { 1: '전기자기학', 2: '전력공학', 3: '전기기기', 4: '회로이론 및 제어공학' };
  const SUBJECT_KEY = { 1: 'em', 2: 'power', 3: 'machine', 4: 'circuit' };

  let items = []; // 불러온 문제
  let byId = {};
  let stats = {};
  let loaded = false;

  try {
    stats = JSON.parse(localStorage.getItem(STAT_KEY) || '{}') || {};
  } catch (e) {
    stats = {};
  }
  const saveStats = () => {
    try {
      localStorage.setItem(STAT_KEY, JSON.stringify(stats));
    } catch (e) {
      /* 못 저장해도 풀 수는 있음 */
    }
  };

  // ───────── 저장소(IndexedDB) ─────────
  function open() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('이 브라우저는 저장소를 쓸 수 없어'));
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'id' });
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error || new Error('저장소를 열지 못했어'));
    });
  }
  const tx = (db, mode) => db.transaction(STORE, mode).objectStore(STORE);
  const wrap = (rq) =>
    new Promise((resolve, reject) => {
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });

  function index() {
    byId = {};
    items.forEach((x) => (byId[x.id] = x));
  }

  // ───────── 개념 이어 붙이기 ─────────
  // 개념마다 정해 둔 말(app/kigeum-rules.js)이 문제 글에 얼마나 나오는지로 점수를 낸다.
  // (예전에는 용어 사전의 "전압", "변압기" 같은 흔한 말까지 표로 세서 엉뚱한 개념에 이어 붙었다.)
  //  - 강한 말: 본문 3점 / 보기에만 있으면 1.5점,  약한 말: 본문 1점 / 보기 0.5점
  //  - 3.5점 이상이고 가장 높은 점수의 60% 이상인 개념만, 최대 2개. 과목이 다른 개념은 안 이어 붙인다.
  const CLS_VER = G.kgRulesVersion || '3'; // 규칙 내용에서 자동으로 만든 값(규칙이 바뀌면 다시 이어 붙임)
  function classify(x) {
    return G.kgClassify ? G.kgClassify(x) : [];
  }

  function valid(x) {
    return (
      x &&
      typeof x.id === 'string' &&
      SUBJECTS[x.s] &&
      typeof x.q === 'string' &&
      x.q.length >= 4 &&
      x.q.length < 2000 &&
      Array.isArray(x.c) &&
      x.c.length === 4 &&
      x.c.every((c) => typeof c === 'string' && c.length > 0 && c.length < 600) &&
      Number.isInteger(x.a) &&
      x.a >= 1 &&
      x.a <= 4 &&
      !/⟦그림⟧/.test(x.q + x.c.join(''))
    );
  }

  // ───────── 가져오기 / 지우기 ─────────
  async function load() {
    freqMemo = null;
    try {
      const db = await open();
      items = await wrap(tx(db, 'readonly').getAll());
      db.close();
    } catch (e) {
      items = [];
    }
    // 연결 규칙이 바뀌었으면 가진 문제를 한 번 다시 이어 붙인다
    try {
      if (items.length && localStorage.getItem('gisa-kg-cls') !== CLS_VER) {
        items.forEach((x) => (x.cids = classify(x)));
        localStorage.setItem('gisa-kg-cls', CLS_VER);
        reclassify().catch(() => {});
      }
    } catch (e) {
      /* 저장소를 못 쓰면 이번 화면에서만 다시 계산한 값을 쓴다 */
    }
    index();
    freqMemo = null;
    loaded = true;
    return items.length;
  }

  async function importText(text) {
    let arr;
    try {
      arr = JSON.parse(text);
    } catch (e) {
      throw new Error('JSON 파일이 아니야. 내가 만들어 준 기출 파일을 골라 줘.');
    }
    if (!Array.isArray(arr)) throw new Error('문제 목록이 아니야.');
    const good = [];
    let skipped = 0;
    arr.forEach((x) => {
      if (valid(x)) good.push({ id: x.id, exam: String(x.exam || ''), s: x.s, n: x.n | 0, q: x.q, c: x.c.slice(), a: x.a, p: Number.isFinite(x.p) ? x.p : null, f: Number.isInteger(x.f) && x.f > 1 ? x.f : 1, cids: classify(x) });
      else skipped++;
    });
    if (!good.length) throw new Error('쓸 수 있는 문제가 하나도 없어(' + arr.length + '개 중). 파일을 확인해 줘.');
    const already = good.filter((g) => byId[g.id]).length; // 이전에 이미 넣어 둔 문제(같은 번호는 덮어써서 중복 없이 합쳐짐)
    const db = await open();
    await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, 'readwrite');
      const st = t.objectStore(STORE);
      good.forEach((g) => st.put(g));
      t.oncomplete = resolve;
      t.onerror = () => reject(t.error);
    });
    db.close();
    await load();
    return { added: good.length, fresh: good.length - already, existing: already, skipped, total: items.length };
  }

  async function clear() {
    freqMemo = null;
    const db = await open();
    await wrap(tx(db, 'readwrite').clear());
    db.close();
    items = [];
    index();
    stats = {};
    saveStats();
  }

  // 용어 사전이 늘었을 때 개념 연결을 다시 계산
  async function reclassify() {
    freqMemo = null;
    items.forEach((x) => (x.cids = classify(x)));
    const db = await open();
    await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, 'readwrite');
      const st = t.objectStore(STORE);
      items.forEach((x) => st.put(x));
      t.oncomplete = resolve;
      t.onerror = () => reject(t.error);
    });
    db.close();
  }

  // ───────── 문제 고르기 ─────────
  const year = (x) => Number(String(x.exam).slice(0, 4)) || 0;
  // "최신 기출만": 켜면 올해(한국 시간)를 포함해 최근 N개 연도의 기출만 쓴다(문제 풀이·개념별 기출 수·빈출 별 모두).
  const recent = { on: false, years: 7 };
  const thisYear = () => new Date(Date.now() + 9 * 3600e3).getUTCFullYear();
  const recentFrom = () => (recent.on ? thisYear() - recent.years + 1 : 0);
  function setRecent(on, years) {
    recent.on = !!on;
    recent.years = [3, 5, 7].indexOf(Number(years)) >= 0 ? Number(years) : 7;
  }
  // 지금 범위(최신 기출만이 꺼져 있으면 전체)의 과목별·개념별 기출 수. 문제가 너무 적으면(30개 미만) null → 호출하는 쪽이 기본 빈도표를 쓴다.
  let freqMemo = null;
  function freq() {
    if (!recent.on) return null;
    const from = recentFrom();
    const mk = from + '|' + items.length;
    if (freqMemo && freqMemo.mk === mk) return freqMemo.v;
    const v = freqCalc(from);
    freqMemo = { mk, v };
    return v;
  }
  function freqCalc(from) {
    const total = {};
    const count = {};
    let n = 0;
    let y0 = 9999;
    let y1 = 0;
    items.forEach((x) => {
      const y = year(x);
      const s = SUBJECT_KEY[x.s];
      if (!s || !y || y < from) return;
      n++;
      total[s] = (total[s] || 0) + 1;
      (x.cids || []).forEach((c) => (count[c] = (count[c] || 0) + 1));
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    });
    if (n < 30) return null;
    const c = {};
    G.concepts.forEach((k) => {
      if (total[k.subject]) c[k.id] = count[k.id] || 0;
    });
    return { meta: { total: n, from: y0, to: y1 }, subjectTotal: total, c };
  }
  // filter: { s: 과목(1~4, 0/없음=전체), cid: 개념, from: 이 연도 이후, rest: 개념 단락에 안 이어진 문제만, topic: rest 안의 주제 id }
  const topicOf = (x) => (G.kgRestTopic ? G.kgRestTopic(x) : { id: 'etc', name: '기타' });
  function pool(f) {
    const o = f || {};
    return items.filter((x) => (!o.s || x.s === o.s) && (!o.cid || x.cids.indexOf(o.cid) >= 0) && (!Math.max(o.from || 0, recentFrom()) || year(x) >= Math.max(o.from || 0, recentFrom())) && (!o.rest || !x.cids.length) && (!o.topic || topicOf(x).id === o.topic));
  }
  // 개념 단락에 안 이어진 기출을 과목(1~4)별로 주제로 묶어 개수를 센다
  function restTopics(s) {
    const map = {};
    items.forEach((x) => {
      if (x.cids.length || x.s !== s) return;
      const t = topicOf(x);
      (map[t.id] = map[t.id] || { id: t.id, name: t.name, n: 0 }).n++;
    });
    const order = ((G.kgRestTopics || {})[SUBJECT_KEY[s]] || []).map((t) => t.id);
    return Object.values(map).sort((a, b) => (order.indexOf(a.id) < 0 ? 99 : order.indexOf(a.id)) - (order.indexOf(b.id) < 0 ? 99 : order.indexOf(b.id)));
  }
  // 안 푼 문제 → 틀린 문제 → 맞힌 문제 순으로 우선, 같은 묶음 안에서는 무작위
  function pick(f, rnd, avoidId) {
    const list = pool(f).filter((x) => x.id !== avoidId);
    if (!list.length) return null;
    const r = rnd || Math.random;
    const rank = (x) => {
      const st = stats[x.id];
      if (!st || !st.n) return 0;
      return st.last ? 2 : 1;
    };
    const best = Math.min.apply(null, list.map(rank));
    const top = list.filter((x) => rank(x) === best);
    return top[Math.floor(r() * top.length)];
  }

  function record(id, ok) {
    const st = stats[id] || { n: 0, c: 0, last: false };
    st.n++;
    if (ok) st.c++;
    st.last = !!ok;
    stats[id] = st;
    saveStats();
  }
  function summary(f) {
    const list = pool(f);
    let tried = 0;
    let right = 0;
    list.forEach((x) => {
      const st = stats[x.id];
      if (st && st.n) {
        tried++;
        if (st.last) right++;
      }
    });
    return { total: list.length, tried, right };
  }

  G.kigeum = {
    SUBJECTS,
    load,
    importText,
    clear,
    reclassify,
    pool,
    restTopics,
    topicName: (id) => {
      const all = [].concat.apply([], Object.values(G.kgRestTopics || {}));
      const t = all.find((y) => y.id === id);
      return t ? t.name : '기타';
    },
    pick,
    record,
    summary,
    get: (id) => byId[id] || null,
    count: () => items.length,
    // 보관함 전체를 가져오기 파일과 같은 모양(JSON)으로 내보낸다. 개념 연결·내 풀이 기록은 빼고 문제 자체만.
    exportText: () => JSON.stringify(items.map((x) => { const o = { id: x.id, exam: x.exam, s: x.s, n: x.n, q: x.q, c: x.c, a: x.a }; if (x.p != null) o.p = x.p; if (x.f != null) o.f = x.f; return o; })),
    // 보관함 전체 현황: 과목별·연도별 문제 수, 개념에 이어진 문제 수
    overview() {
      const bySubject = { 1: 0, 2: 0, 3: 0, 4: 0 };
      const byYear = {};
      let linked = 0;
      items.forEach((x) => {
        bySubject[x.s] = (bySubject[x.s] || 0) + 1;
        const y = year(x);
        if (y) byYear[y] = (byYear[y] || 0) + 1;
        if (x.cids && x.cids.length) linked++;
      });
      return { total: items.length, bySubject, byYear: Object.keys(byYear).sort().map((y) => [Number(y), byYear[y]]), linked, rest: items.length - linked };
    },
    isLoaded: () => loaded,
    setRecent,
    getRecent: () => ({ on: recent.on, years: recent.years, from: recentFrom() }),
    freq,
    // 지금 범위에 들어가는 문제 수와 전체 문제 수
    recentCount: () => ({ inRange: recent.on ? items.filter((x) => year(x) >= recentFrom()).length : items.length, total: items.length }),
    conceptCount: (cid) => pool({ cid }).length,
    // 이 개념(유형)이 보관함의 기출에 나온 연도: 최신 연도부터 [[연도, 문제 수], …]. "최신 기출만" 설정과 상관없이 전체에서 센다.
    conceptYears(cid) {
      const by = {};
      let n = 0;
      items.forEach((x) => {
        if (x.cids.indexOf(cid) < 0) return;
        n++;
        const y = year(x);
        if (y) by[y] = (by[y] || 0) + 1;
      });
      return { n, years: Object.keys(by).map(Number).sort((a, b) => b - a).map((y) => [y, by[y]]) };
    },
    stat: (id) => stats[id] || null,
    years: () => {
      const ys = items.map(year).filter(Boolean);
      return ys.length ? { min: Math.min.apply(null, ys), max: Math.max.apply(null, ys) } : null;
    },
    _classify: classify,
    _setItems: (arr) => {
      items = arr;
      index();
      loaded = true;
    },
  };
})(globalThis.GISA);
