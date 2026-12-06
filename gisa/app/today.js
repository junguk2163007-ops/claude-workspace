// "오늘의 전기" 탭의 자료 처리: 하루치 JSON(data/today-electric.json)을 읽고 검사하고, 요일별 과목을 알려 준다.
//  - 기본 자료는 빌드할 때 window.GISA_TODAY 로 화면에 들어간다(뉴스는 앱이 가져오지 않고, 이 파일을 손으로 갈아끼운다).
//  - 파일을 빌드해서 다시 올리지 않고도, 탭 맨 아래 "자료 바꾸기"에서 JSON 을 붙여넣어 이 브라우저의 자료를 바꿀 수 있다.
//  - 형식: { date, summary, news:[{title,date,source,url,summary,point}], subject,
//            mainProblem:{principle,question,choices[4],answerIndex,explanation,keyPoints[]},
//            extraProblems:[{question,choices[4],answerIndex,explanation}] }
(function (G) {
  'use strict';

  const OVERRIDE_KEY = 'gisa-today';
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  // 요일별 과목(일요일=0). 토·일은 수변전설비 실무.
  const ROTATION = {
    0: '수변전설비 실무(보호계전기·차단기·변압기·접지 등)',
    1: '전기자기학',
    2: '전력공학',
    3: '전기기기',
    4: '회로이론 및 제어공학',
    5: '전기설비기술기준(KEC)',
    6: '수변전설비 실무(보호계전기·차단기·변압기·접지 등)',
  };

  const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
  const weekdayOf = (dateStr) => new Date(dateStr + 'T00:00:00Z').getUTCDay(); // 날짜 글자(한국 달력) 그대로의 요일
  const subjectFor = (dateStr) => ROTATION[weekdayOf(dateStr)];
  const kstToday = (now) => new Date((now == null ? Date.now() : now) + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const label = (dateStr) => {
    const d = new Date(dateStr + 'T00:00:00Z');
    return d.getUTCFullYear() + '년 ' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 (' + WEEK[d.getUTCDay()] + ')';
  };

  const str = (v, max) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max || 2000) : '');
  const httpUrl = (u) => {
    const s = str(u, 500);
    return /^https?:\/\/[^\s]+$/i.test(s) ? s : '';
  };

  // 뉴스 목록 검사(최대 5건). 오늘의 뉴스는 자료 파일, 계정 문서(news/날짜), 내장 표 어디서 오든 같은 모양
  function normalizeNews(list) {
    const items = [];
    const errors = [];
    (Array.isArray(list) ? list : []).slice(0, 5).forEach((n, i) => {
      const x = { title: str(n && n.title, 200), date: str(n && n.date, 20), source: str(n && n.source, 60), url: httpUrl(n && n.url), summary: str(n && n.summary, 700), point: str(n && n.point, 300) };
      if (!x.title || !x.summary) errors.push('news[' + i + '] 에 title, summary 가 필요해.');
      if (!x.source) errors.push('news[' + i + '] 에 source(매체명)가 필요해.');
      if (!x.point) errors.push('news[' + i + '] 에 point(현업 포인트)가 필요해.');
      items.push(x);
    });
    return { items, errors };
  }

  // 검사 + 정리. 문제가 있으면 errors 에 사람이 읽을 말로 담고 ok=false.
  function normalize(raw) {
    const errors = [];
    const bad = (m) => errors.push(m);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: ['JSON 맨 바깥이 { } 객체여야 해.'] };
    const data = { date: str(raw.date, 10), summary: str(raw.summary, 300), subject: str(raw.subject, 80), news: [], mainProblem: null, extraProblems: [] };
    if (!isDateStr(data.date)) bad('date 는 "2026-11-28" 같은 날짜여야 해.');
    if (!data.subject && isDateStr(data.date)) data.subject = subjectFor(data.date);

    if (raw.news != null && !Array.isArray(raw.news)) bad('news 는 목록이어야 해.');
    else {
      const r = normalizeNews(raw.news || []);
      data.news = r.items;
      r.errors.forEach(bad);
    }

    const mp = raw.mainProblem;
    if (!mp || typeof mp !== 'object') bad('mainProblem 이 필요해.');
    else {
      const p = { principle: str(mp.principle, 4000), question: str(mp.question, 1200), choices: [], answerIndex: mp.answerIndex, explanation: str(mp.explanation, 3000), keyPoints: [] };
      if (!p.principle) bad('mainProblem.principle(원리 설명)이 필요해.');
      if (!p.question) bad('mainProblem.question 이 필요해.');
      if (!Array.isArray(mp.choices) || mp.choices.length !== 4 || !mp.choices.every((c) => str(c, 300))) bad('mainProblem.choices 는 글자 4개여야 해.');
      else p.choices = mp.choices.map((c) => str(c, 300));
      if (!Number.isInteger(p.answerIndex) || p.answerIndex < 0 || p.answerIndex > 3) bad('mainProblem.answerIndex 는 0~3 이어야 해.');
      if (!p.explanation) bad('mainProblem.explanation(풀이)이 필요해.');
      p.keyPoints = (Array.isArray(mp.keyPoints) ? mp.keyPoints : []).map((k) => str(k, 300)).filter(Boolean).slice(0, 4);
      if (!p.keyPoints.length) bad('mainProblem.keyPoints(핵심 개념)가 1개 이상 필요해.');
      data.mainProblem = p;
    }

    (Array.isArray(raw.extraProblems) ? raw.extraProblems : []).slice(0, 5).forEach((e, i) => {
      const x = { question: str(e && e.question, 1200), choices: [], answerIndex: e && e.answerIndex, explanation: str(e && e.explanation, 1500) };
      if (!x.question) bad('extraProblems[' + i + '] 에 question 이 필요해.');
      if (!x.explanation) bad('extraProblems[' + i + '] 에 explanation(짧은 풀이)이 필요해.');
      if (e && Array.isArray(e.choices) && e.choices.length) {
        if (e.choices.length !== 4 || !e.choices.every((c) => str(c, 300))) bad('extraProblems[' + i + '].choices 는 글자 4개여야 해.');
        else {
          x.choices = e.choices.map((c) => str(c, 300));
          if (!Number.isInteger(x.answerIndex) || x.answerIndex < 0 || x.answerIndex > 3) bad('extraProblems[' + i + '].answerIndex 는 0~3 이어야 해.');
        }
      }
      data.extraProblems.push(x);
    });
    return { ok: errors.length === 0, errors, data };
  }

  // ───────── 불러오기 ─────────
  const builtin = () => {
    try {
      return typeof window !== 'undefined' && window.GISA_TODAY ? normalize(window.GISA_TODAY) : { ok: false, errors: ['내장 자료가 없어.'] };
    } catch (e) {
      return { ok: false, errors: ['내장 자료를 읽지 못했어.'] };
    }
  };
  function readOverride() {
    try {
      const raw = localStorage.getItem(OVERRIDE_KEY);
      if (!raw) return null;
      const r = normalize(JSON.parse(raw));
      return r.ok ? r : null;
    } catch (e) {
      return null;
    }
  }
  // 새로고침 버튼으로 바꿔 본 횟수(이 브라우저, 그날만 유효). 0 이면 오늘의 기본 카드.
  const SHIFT_KEY = 'gisa-today-shift';
  function shiftGet(today) {
    try {
      const v = JSON.parse(localStorage.getItem(SHIFT_KEY) || 'null');
      return v && v.date === today && v.k > 0 ? Math.floor(v.k) : 0;
    } catch (e) {
      return 0;
    }
  }
  function shiftSet(today, k) {
    try {
      if (k > 0) localStorage.setItem(SHIFT_KEY, JSON.stringify({ date: today, k }));
      else localStorage.removeItem(SHIFT_KEY);
    } catch (e) {
      /* 저장이 막혀도 화면은 바뀐다 */
    }
    return k > 0 ? k : 0;
  }
  const shiftNext = (todayStr) => { const t = todayStr || kstToday(); return shiftSet(t, shiftGet(t) + 1); };
  const shiftReset = (todayStr) => shiftSet(todayStr || kstToday(), 0);
  // 유형 목록에서 고른 개념으로 바로 가기(오늘의 기본 유형이면 처음 카드). 목록에 없는 개념이면 false.
  function shiftTo(cid, todayStr) {
    const t = todayStr || kstToday();
    const k = G.todayAuto && G.todayAuto.shiftIndexOf ? G.todayAuto.shiftIndexOf(t, cid) : -1;
    if (k < 0) return false;
    shiftSet(t, k);
    return true;
  }

  // 지금 보여 줄 자료(오늘 한국 날짜 기준):
  //  ① 이 브라우저에서 붙여넣은 자료가 오늘 날짜면 그것, ② 내장 JSON(data/today-electric.json)이 오늘 날짜면 그것,
  //  ③ 아니면 자동 카드(app/today-auto.js: 요일 과목 안에서 기출 빈출 개념을 번갈아 고름)
  function current(todayStr) {
    const today = todayStr || kstToday();
    const b = builtin();
    const o = readOverride();
    const k = G.todayAuto ? shiftGet(today) : 0;
    if (k) {
      try {
        return { ok: true, data: G.todayAuto.build(today, k), source: 'auto', shift: k, builtinDate: b.ok ? b.data.date : '' };
      } catch (e) {
        /* 못 만들면 기본 카드로 */
      }
    }
    if (o && o.data.date === today) return { ok: true, data: o.data, source: 'imported', builtinDate: b.ok ? b.data.date : '' };
    if (b.ok && b.data.date === today) return { ok: true, data: b.data, source: 'builtin', builtinDate: b.data.date };
    if (G.todayAuto) {
      try {
        return { ok: true, data: G.todayAuto.build(today), source: 'auto', builtinDate: b.ok ? b.data.date : '' };
      } catch (e) {
        /* 자동 카드를 못 만들면 아래로 */
      }
    }
    if (o) return { ok: true, data: o.data, source: 'imported', builtinDate: b.ok ? b.data.date : '' };
    if (b.ok) return { ok: true, data: b.data, source: 'builtin', builtinDate: b.data.date };
    return { ok: false, errors: b.errors, source: 'builtin', builtinDate: '' };
  }
  // 그날의 소식(순서대로 찾는다):
  //  ① 카드에 직접 적은 것  ② 그날 날짜의 소식(계정 문서 news/<날짜>, 내장 표 GISA_NEWS[날짜]) — 바꿔 본 유형에는 건너뜀
  //  ③ 그 개념의 소식(계정 문서 news/c-<개념>, 내장 표 GISA_NEWS['c-<개념>'])  → 유형을 바꿔도 그 유형에 맞는 소식이 붙는다
  async function newsFor(data) {
    if (data.news && data.news.length) return { items: data.news, from: 'card' };
    const clean = (list) => normalizeNews(list).items.filter((x) => x.title && x.summary && x.source && x.point);
    const fromDb = async (path) => {
      if (!(G.sync && G.sync.readDoc)) return [];
      const d = await G.sync.readDoc(path, 3500);
      return d && Array.isArray(d.items) ? clean(d.items) : [];
    };
    const fromBuilt = (key) => {
      const v = typeof window !== 'undefined' && window.GISA_NEWS && window.GISA_NEWS[key];
      return v ? clean(v.items || v) : [];
    };
    const cid = data.concept && data.concept.id;
    const steps = [];
    if (!data.shifted) steps.push(['db', () => fromDb('news/' + data.date)], ['builtin', () => fromBuilt(data.date)]);
    if (cid) steps.push(['concept', () => fromDb('news/c-' + cid)], ['concept', () => fromBuilt('c-' + cid)]);
    for (const [from, run] of steps) {
      const items = await run();
      if (items.length) return { items, from };
    }
    return { items: [], from: 'none' };
  }
  // 소식 아래에 붙는 "현장에서는" 설명(app/today-field.js): 개념마다 실제 설비에서 어디에 쓰이는지
  const fieldFor = (data) => (data && data.concept && G.todayField && G.todayField[data.concept.id]) || '';

  // 붙여넣은 JSON 글을 검사해서 저장. 실패하면 { ok:false, errors }
  function importText(text) {
    let raw;
    try {
      raw = JSON.parse(String(text || ''));
    } catch (e) {
      return { ok: false, errors: ['JSON 모양이 아니야. 따옴표·쉼표·중괄호를 확인해 줘.'] };
    }
    const r = normalize(raw);
    if (!r.ok) return r;
    try {
      localStorage.setItem(OVERRIDE_KEY, JSON.stringify(raw));
    } catch (e) {
      return { ok: false, errors: ['이 브라우저에 저장하지 못했어(저장소가 막혀 있을 수 있어).'] };
    }
    return r;
  }
  function clearImported() {
    try {
      localStorage.removeItem(OVERRIDE_KEY);
    } catch (e) {
      /* 못 지워도 다음에 내장 자료가 최신이면 그게 쓰임 */
    }
  }

  G.today = { ROTATION, WEEK, normalize, normalizeNews, newsFor, fieldFor, current, shiftGet, shiftNext, shiftReset, shiftTo, importText, clearImported, subjectFor, weekdayOf, kstToday, label, isDateStr, OVERRIDE_KEY };
})(globalThis.GISA);
