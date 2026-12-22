// 공부 시간 기록 · 통계 · 동기부여 · 계획(탭 "공부"의 계산 부분, 화면은 ui.js).
// 인기 공부 기록 앱(열품타·StudyFlow·공부가계부·Forest·Focus To-Do 등)의 핵심만 추려서 담았다:
//   과목별 타이머(스톱워치·포모도로) / 오늘 목표 링 / 일·주·월 막대 그래프 / 색이 진해지는 달력(히트맵) / 과목별 비율 /
//   연속 공부일·최고 기록·지난주와 비교 / 레벨·배지 / 하루 한마디 / 시험일 기준 계획과 평가.
//   (순위·그룹처럼 서버가 따로 있어야 하는 기능은 넣지 않았다.)
//  - 기록: S.study['YYYY-MM-DD'] = {
//        a: { 기기id: 앱에서 조작한 초 },            // 화면을 만진 시간(자동)
//        as: { 기기id: { 과목id: 초 } },              // 그중 어느 과목 화면에서였는지(알 수 있을 때)
//        t: { 기기id: { 과목id: 초 } },               // 타이머로 잰 시간
//        m: { v: 직접 적은 분, t: 시각 } }            // 책·강의 등 직접 적은 시간
//    기기마다 따로 세서 합치기 때문에(progress.merge) 두 기기를 번갈아 써도 같은 시간이 두 번 세어지지 않는다.
//    타이머가 돌아가는 동안에는 자동 측정을 멈춰서 타이머 시간과 겹쳐 세지 않는다.
//  - 계획: 남은 "포인트"(아직 익숙해지지 않은 문제 유형) 수 × 포인트당 분(기본 8분) × 여유 1.3 = 앞으로 필요한 시간(추정).
// 숫자는 전부 "추정"이다. 가정(포인트당 분, 여유 배수)은 화면에 보이고 바꿀 수 있다.
(function (G) {
  'use strict';
  const P = G.progress;
  const MAX_DAYS = 400;
  const GAP_S = 120; // 조작 사이가 이 안이면 계속 공부 중으로 센다
  const BUFFER = 1.3; // 복습·모의고사 여유
  const DEFAULT_MIN_PER_POINT = 8;
  const MIN_STUDY_DAY = 10; // 이 분 이상이면 "공부한 날"
  const OTHER = 'other'; // 과목을 모르거나 책·강의 등

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const sumObj = (o) => Object.keys(o || {}).reduce((s, k) => s + num(o[k], 0), 0);
  const sumNested = (o) => Object.keys(o || {}).reduce((s, d) => s + sumObj(o[d]), 0);

  function entry(S, day, create) {
    if (!S.study || typeof S.study !== 'object') {
      if (!create) return null;
      S.study = {};
    }
    let e = S.study[day];
    if (!e && create) e = S.study[day] = { a: {}, m: null };
    return e || null;
  }

  // 그날 공부한 분: auto(앱에서 자동), timer(타이머), manual(직접 적음), total
  function minutesOn(S, day) {
    const e = entry(S, day, false);
    if (!e) return { auto: 0, timer: 0, manual: 0, total: 0 };
    const auto = sumObj(e.a) / 60;
    const timer = sumNested(e.t) / 60;
    const manual = e.m ? num(e.m.v, 0) : 0;
    return { auto, timer, manual, total: auto + timer + manual };
  }

  function touch(S) {
    S.updatedAt = Math.max(S.updatedAt || 0, Date.now());
  }
  function setManual(S, day, minutes) {
    const e = entry(S, day, true);
    e.m = { v: clamp(Math.round(num(minutes, 0)), 0, 24 * 60), t: Date.now() };
    trim(S);
    touch(S);
    return e.m.v;
  }
  function addManual(S, day, delta) {
    const e = entry(S, day, false);
    return setManual(S, day, (e && e.m ? num(e.m.v, 0) : 0) + num(delta, 0));
  }
  function addAuto(S, day, dev, seconds, subj) {
    const e = entry(S, day, true);
    const sec = Math.max(0, num(seconds, 0));
    if (!e.a) e.a = {};
    e.a[dev] = num(e.a[dev], 0) + sec;
    if (subj) {
      if (!e.as) e.as = {};
      if (!e.as[dev]) e.as[dev] = {};
      e.as[dev][subj] = num(e.as[dev][subj], 0) + sec;
    }
    touch(S);
  }
  function addTimer(S, day, dev, subj, seconds) {
    const e = entry(S, day, true);
    const sec = Math.max(0, num(seconds, 0));
    if (!e.t) e.t = {};
    if (!e.t[dev]) e.t[dev] = {};
    const k = subj || OTHER;
    e.t[dev][k] = num(e.t[dev][k], 0) + sec;
    touch(S);
  }
  function trim(S) {
    const keys = Object.keys(S.study || {}).sort();
    keys.slice(0, Math.max(0, keys.length - MAX_DAYS)).forEach((k) => delete S.study[k]);
  }

  // 자동 측정: 화면을 만질 때마다 직전 조작과의 간격(2분 안)을 그날·이 기기의 공부 시간에 더한다. 20초마다 한 번만 저장을 알린다.
  // 타이머가 돌아가는 동안(o.suspended())은 타이머 시간과 겹치지 않게 세지 않는다.
  function track(o) {
    let last = 0;
    let dirty = false;
    let timer = 0;
    const onTouch = () => {
      const now = Date.now();
      const gap = last ? (now - last) / 1000 : 0;
      last = now;
      if (o.suspended && o.suspended()) return;
      if (gap > 0 && gap <= GAP_S) {
        addAuto(o.getState(), P.today(new Date(now)), o.dev(), gap, o.subject ? o.subject() : null);
        dirty = true;
        if (!timer) timer = setTimeout(flush, 20000);
      }
    };
    function flush() {
      timer = 0;
      if (dirty) {
        dirty = false;
        if (o.onChange) o.onChange();
      }
    }
    if (typeof document !== 'undefined') ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((ev) => document.addEventListener(ev, onTouch, { passive: true, capture: true }));
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => document.hidden && flush());
    return { flush };
  }

  // ───────── 타이머(스톱워치 · 포모도로 25+5) ─────────
  // 상태는 이 기기의 localStorage 에 두어서 화면을 닫았다 열어도 이어진다. 멈출 때(또는 포모도로 집중 25분이 끝날 때) 그날 기록에 더한다.
  const TK = 'gisa-timer';
  const FOCUS_MS = 25 * 60 * 1000;
  const BREAK_MS = 5 * 60 * 1000;
  const MAX_RUN_MS = 12 * 3600 * 1000; // 깜빡 켜 두고 잊은 경우를 위해 한 번에 12시간까지만
  const tread = () => {
    try {
      const v = JSON.parse(localStorage.getItem(TK));
      return v && typeof v === 'object' ? v : null;
    } catch (e) {
      return null;
    }
  };
  const twrite = (v) => {
    try {
      if (v) localStorage.setItem(TK, JSON.stringify(v));
      else localStorage.removeItem(TK);
    } catch (e) {
      /* 저장소를 못 쓰면 이번 화면에서만 */
    }
  };
  // 시각 구간을 날짜별 초로 쪼개서 기록(자정을 넘겨도 맞게)
  function commit(S, dev, subj, fromMs, toMs) {
    let a = fromMs;
    let total = 0;
    while (a < toMs) {
      const d = new Date(a);
      const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
      const b = Math.min(toMs, next);
      addTimer(S, P.today(d), dev, subj, (b - a) / 1000);
      total += (b - a) / 1000;
      a = b;
    }
    return total;
  }
  const timer = {
    FOCUS_MS,
    BREAK_MS,
    get: tread,
    running() {
      const t = tread();
      return !!(t && t.running && t.phase !== 'break');
    },
    active() {
      const t = tread();
      return !!(t && (t.running || t.paused));
    },
    // 지금 상태: elapsed(ms, 현재 단계에서 지난 시간), left(ms, 포모도로에서 남은 시간)
    state(now) {
      const t = tread();
      if (!t) return null;
      const n = now || Date.now();
      const el = (t.acc || 0) + (t.running ? n - t.t0 : 0);
      const len = t.mode === 'pomodoro' ? (t.phase === 'break' ? BREAK_MS : FOCUS_MS) : 0;
      return { mode: t.mode, subj: t.subj, phase: t.phase || 'focus', running: !!t.running, paused: !!t.paused, elapsed: Math.min(el, MAX_RUN_MS), left: len ? Math.max(0, len - el) : null, len };
    },
    start(subj, mode, now) {
      const n = now || Date.now();
      twrite({ mode: mode === 'pomodoro' ? 'pomodoro' : 'stopwatch', subj: subj || OTHER, running: true, paused: false, phase: 'focus', t0: n, acc: 0 });
    },
    pause(now) {
      const t = tread();
      if (!t || !t.running) return;
      const n = now || Date.now();
      t.acc = (t.acc || 0) + (n - t.t0);
      t.running = false;
      t.paused = true;
      twrite(t);
    },
    resume(now) {
      const t = tread();
      if (!t || t.running) return;
      t.running = true;
      t.paused = false;
      t.t0 = now || Date.now();
      twrite(t);
    },
    // 멈춤: 집중 시간을 그날 기록에 더하고 초(집중한 시간)를 돌려준다
    stop(S, dev, now) {
      const t = tread();
      if (!t) return 0;
      const n = now || Date.now();
      let sec = 0;
      if (t.phase !== 'break') {
        const el = Math.min((t.acc || 0) + (t.running ? n - t.t0 : 0), MAX_RUN_MS);
        // 구간 끝은 지금, 길이는 el — 날짜를 쪼갤 때 끝에서 거꾸로 센다
        sec = commit(S, dev, t.subj, n - el, n);
      }
      twrite(null);
      return sec;
    },
    // 포모도로 단계가 끝났으면 기록·전환하고 사건을 돌려준다('focus_done' | 'break_done' | null)
    tick(S, dev, now) {
      const t = tread();
      if (!t || t.mode !== 'pomodoro' || !t.running) return null;
      const n = now || Date.now();
      const len = t.phase === 'break' ? BREAK_MS : FOCUS_MS;
      const el = (t.acc || 0) + (n - t.t0);
      if (el < len) return null;
      let ev;
      if (t.phase === 'break') {
        t.phase = 'focus';
        ev = 'break_done';
      } else {
        commit(S, dev, t.subj, n - len, n);
        t.phase = 'break';
        ev = 'focus_done';
      }
      t.acc = 0;
      t.t0 = n;
      twrite(t);
      return ev;
    },
    clear() {
      twrite(null);
    },
  };

  // 최근 n일(오늘 포함) 공부한 분, 오래된 날부터
  function series(S, n, endDay) {
    const end = endDay || P.today();
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const day = P.addDays(end, -i);
      out.push({ day, min: minutesOn(S, day).total });
    }
    return out;
  }
  const avg = (S, n, endDay) => series(S, n, endDay).reduce((s, x) => s + x.min, 0) / n;
  // 오늘(또는 어제)까지 이어진 "공부한 날" 연속 일수
  function streakDays(S, endDay) {
    let day = endDay || P.today();
    if (minutesOn(S, day).total < MIN_STUDY_DAY) day = P.addDays(day, -1); // 오늘 아직 안 했어도 어제까지 이어졌으면 유지
    let n = 0;
    while (minutesOn(S, day).total >= MIN_STUDY_DAY && n < MAX_DAYS) {
      n += 1;
      day = P.addDays(day, -1);
    }
    return n;
  }
  function totalMinutes(S) {
    return Object.keys(S.study || {}).reduce((s, d) => s + minutesOn(S, d).total, 0);
  }
  function daysBetween(a, b) {
    const t = (x) => {
      const [y, m, d] = x.split('-').map(Number);
      return Date.UTC(y, m - 1, d);
    };
    return Math.round((t(b) - t(a)) / 86400000);
  }

  // 과목별 공부한 분(기간): 타이머 + 자동(과목을 알 수 있는 만큼) + 나머지(직접 적은 것·과목 모르는 자동)는 "기타"
  function subjectMinutes(S, fromDay, toDay) {
    const out = {};
    const add = (k, v) => {
      if (v > 0) out[k] = (out[k] || 0) + v;
    };
    Object.keys(S.study || {})
      .filter((d) => d >= fromDay && d <= toDay)
      .forEach((d) => {
        const e = S.study[d];
        let attributed = 0;
        Object.keys(e.as || {}).forEach((dev) =>
          Object.keys(e.as[dev]).forEach((s) => {
            add(s, num(e.as[dev][s], 0) / 60);
            attributed += num(e.as[dev][s], 0);
          })
        );
        add(OTHER, Math.max(0, sumObj(e.a) - attributed) / 60);
        Object.keys(e.t || {}).forEach((dev) => Object.keys(e.t[dev]).forEach((s) => add(s, num(e.t[dev][s], 0) / 60)));
        add(OTHER, e.m ? num(e.m.v, 0) : 0);
      });
    return out;
  }

  // 달력(히트맵): 월요일부터 시작하는 주 weeks개, 각 주는 월~일 7칸. 미래 날짜는 min:null
  function calendar(S, weeks, endDay) {
    const end = endDay || P.today();
    const [y, m, d] = end.split('-').map(Number);
    const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // 월0 … 일6
    const lastMonday = P.addDays(end, -dow);
    const out = [];
    for (let w = weeks - 1; w >= 0; w--) {
      const monday = P.addDays(lastMonday, -7 * w);
      const col = [];
      for (let i = 0; i < 7; i++) {
        const day = P.addDays(monday, i);
        col.push({ day, min: day > end ? null : minutesOn(S, day).total });
      }
      out.push(col);
    }
    return out;
  }

  // 기록들: 하루 최고, 최장 연속, 공부한 날 수, 누적
  function records(S) {
    const days = Object.keys(S.study || {}).sort();
    let best = { day: '', min: 0 };
    let bestStreak = 0;
    let run = 0;
    let prev = '';
    let studied = 0;
    days.forEach((d) => {
      const min = minutesOn(S, d).total;
      if (min > best.min) best = { day: d, min };
      if (min >= MIN_STUDY_DAY) {
        studied += 1;
        run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
        prev = d;
        bestStreak = Math.max(bestStreak, run);
      }
    });
    return { bestDay: best, bestStreak, studied, total: totalMinutes(S) };
  }

  // 이번 7일과 지난 7일 비교
  function weekCompare(S, endDay) {
    const end = endDay || P.today();
    const cur = series(S, 7, end).reduce((s, x) => s + x.min, 0);
    const prev = series(S, 7, P.addDays(end, -7)).reduce((s, x) => s + x.min, 0);
    return { cur, prev, diff: cur - prev };
  }

  // 레벨: 누적 시간으로 단계가 올라간다
  const LEVELS = [
    { h: 0, name: '씨앗' },
    { h: 5, name: '새싹' },
    { h: 15, name: '풀잎' },
    { h: 30, name: '줄기' },
    { h: 60, name: '가지' },
    { h: 100, name: '묘목' },
    { h: 150, name: '나무' },
    { h: 250, name: '큰 나무' },
    { h: 400, name: '숲' },
    { h: 600, name: '거목' },
  ];
  function level(S) {
    const h = totalMinutes(S) / 60;
    let i = 0;
    while (i + 1 < LEVELS.length && h >= LEVELS[i + 1].h) i++;
    const cur = LEVELS[i];
    const next = LEVELS[i + 1] || null;
    return { lv: i + 1, name: cur.name, hours: h, next: next ? { name: next.name, h: next.h } : null, pct: next ? (h - cur.h) / (next.h - cur.h) : 1 };
  }

  // 배지: 조건을 채우면 켜진다
  function badges(S, endDay) {
    const r = records(S);
    const st = streakDays(S, endDay);
    const best = Math.max(r.bestStreak, st);
    const h = r.total / 60;
    const w = (() => {
      let m = 0;
      const days = Object.keys(S.study || {}).sort();
      days.forEach((d) => {
        m = Math.max(m, series(S, 7, d).reduce((s, x) => s + x.min, 0));
      });
      return m;
    })();
    return [
      { id: 'first', name: '첫 기록', desc: '공부 시간을 처음 기록했어', got: r.total > 0 },
      { id: 'streak3', name: '3일 연속', desc: '3일 연속으로 10분 이상 공부', got: best >= 3 },
      { id: 'streak7', name: '일주일 연속', desc: '7일 연속으로 10분 이상 공부', got: best >= 7 },
      { id: 'streak30', name: '한 달 연속', desc: '30일 연속으로 10분 이상 공부', got: best >= 30 },
      { id: 'h10', name: '10시간', desc: '누적 10시간 공부', got: h >= 10 },
      { id: 'h50', name: '50시간', desc: '누적 50시간 공부', got: h >= 50 },
      { id: 'h100', name: '100시간', desc: '누적 100시간 공부', got: h >= 100 },
      { id: 'day3', name: '하루 3시간', desc: '하루에 3시간 이상 공부', got: r.bestDay.min >= 180 },
      { id: 'day5', name: '하루 5시간', desc: '하루에 5시간 이상 공부', got: r.bestDay.min >= 300 },
      { id: 'week20', name: '주 20시간', desc: '7일 동안 20시간 이상 공부', got: w >= 1200 },
    ];
  }

  // 하루 한마디(날짜마다 바뀜). 직접 쓴 짧은 격려 문구.
  const QUOTES = [
    '오늘 푼 한 문제가 시험장에서 한 문제가 돼.',
    '전기는 눈에 안 보여도 흘러. 공부도 쌓이고 있어.',
    '어제보다 10분만 더. 그게 쌓이면 합격이야.',
    '틀린 문제는 점수를 깎는 게 아니라 알려 주는 거야.',
    '시작이 제일 어려워. 일단 한 문제만 풀어 보자.',
    '꾸준함은 재능을 이겨. 오늘도 한 칸 채우자.',
    '모르는 걸 알게 되는 순간이 공부의 맛이야.',
    '오늘 쉬었어도 괜찮아. 내일 다시 켜면 돼.',
    '합격하는 사람은 매일 조금씩 한 사람이야.',
    '긴 시험도 한 문제씩 푸는 거야.',
    '지금 이해 안 되는 건 곧 이해돼. 반복이 답이야.',
    '실수를 기록하면 실수가 점점 줄어.',
    '작은 목표를 채우면 큰 목표도 가까워져.',
    '오늘의 집중이 시험 날의 여유가 돼.',
    '완벽하지 않아도 돼. 계속하는 게 중요해.',
    '막힐 땐 Why?를 눌러 보자. 원리를 알면 오래 가.',
    '그래프가 올라가는 걸 보면 힘이 나. 오늘 한 칸 더.',
    '공부는 배신하지 않아. 시간이 쌓이면 실력이 돼.',
    '머리가 무거운 날엔 25분만 집중해 보자.',
    '어려운 단원을 넘으면 다음은 쉬워져.',
    '합격 후의 나를 떠올려 봐. 지금이 그 길이야.',
    '계산기 키를 외울 만큼 눌러 보면 시험장에서 손이 기억해.',
    '오늘도 연속 기록을 이어 가 볼까?',
    '한 번에 많이보다 매일 조금씩이 더 오래 남아.',
    '목표 시간을 채우면 스스로를 칭찬해 줘.',
    '쉬는 시간도 공부의 일부야. 잘 쉬고 다시 하자.',
    '모의고사는 실전 연습이야. 점수보다 틀린 이유를 보자.',
    '지금까지 한 것만 해도 대단해. 이어서 가자.',
    '시험은 결국 익숙함의 싸움이야. 반복하자.',
    '오늘 공부를 마치면 내일의 나가 고마워할 거야.',
  ];
  function quote(day) {
    const s = String(day || P.today());
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
    return QUOTES[h % QUOTES.length];
  }

  // 과목별 남은 양: 아직 익숙해지지 않은 포인트 수, 정답률
  function remaining(S) {
    const subs = (G.subjects || []).filter((s) => s.id !== 'base');
    return subs
      .map((s) => {
        let total = 0;
        let mastered = 0;
        let n = 0;
        let c = 0;
        const concepts = (G.concepts || []).filter((x) => x.subject === s.id);
        concepts.forEach((cp) => {
          const cpPts = P.conceptPoints(S, cp.id);
          total += cpPts.total;
          mastered += cpPts.mastered;
          const st = P.conceptStat(S, cp.id);
          n += st.n;
          c += st.c;
        });
        return { id: s.id, name: s.short || s.name || s.id, total, mastered, remaining: total - mastered, attempts: n, correct: c, acc: n ? c / n : null };
      })
      .filter((x) => x.total > 0);
  }

  // 계획: 오늘 권장 시간, 과목별 배분, 오늘 할 일
  function plan(S, o) {
    o = o || {};
    const day = o.today || P.today();
    const mp = clamp(num(o.minPerPoint, DEFAULT_MIN_PER_POINT), 2, 60);
    const subs = remaining(S);
    const remPts = subs.reduce((s, x) => s + x.remaining, 0);
    const needMin = remPts * mp * BUFFER;
    const examDate = o.examDate || '';
    const daysLeft = examDate ? daysBetween(day, examDate) : null;
    const past = examDate && daysLeft < 0;
    const requiredDaily = examDate && daysLeft >= 1 ? needMin / daysLeft : null;
    const goalSet = num(o.goalMin, 0) > 0;
    const goal = goalSet ? num(o.goalMin, 0) : requiredDaily ? Math.ceil(requiredDaily / 10) * 10 : 120;
    const weights = subs.map((x) => x.remaining * (1 + 0.5 * (1 - (x.acc == null ? 0.5 : x.acc))));
    const wsum = weights.reduce((a, b) => a + b, 0);
    const alloc = subs
      .map((x, i) => ({ id: x.id, name: x.name, remaining: x.remaining, total: x.total, acc: x.acc, min: wsum ? Math.round((goal * weights[i]) / wsum / 5) * 5 : 0 }))
      .sort((a, b) => b.min - a.min || b.remaining - a.remaining);
    return { day, mp, remPts, needMin, examDate, daysLeft, past, requiredDaily, goal, goalSet, subjects: subs, alloc };
  }

  // 평가: 최근 7일 평균 vs 기준, 이 속도로 끝낼 수 있나
  function evaluate(S, pl) {
    const a7 = avg(S, 7, pl.day);
    const ref = pl.requiredDaily || (pl.goalSet ? pl.goal : 0);
    const have = totalMinutes(S) > 0;
    let level = 'none';
    let ratio = null;
    if (have && ref) {
      ratio = a7 / ref;
      level = ratio >= 1 ? 'good' : ratio >= 0.7 ? 'ok' : 'low';
    } else if (have) level = a7 > 0 ? 'ok' : 'low';
    let pace = null;
    if (pl.examDate && pl.daysLeft >= 1 && a7 > 0 && pl.needMin > 0) {
      const needDays = pl.needMin / a7;
      pace = { needDays: Math.ceil(needDays), diff: Math.floor(pl.daysLeft - needDays) }; // diff>0 여유, <0 모자람(일)
    }
    return { a7, ref, ratio, level, pace, streak: streakDays(S, pl.day), total: totalMinutes(S), have };
  }

  const fmt = (min) => {
    const m = Math.round(min);
    const h = Math.floor(m / 60);
    return h ? h + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : m + '분';
  };
  const clock = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const p = (n) => String(n).padStart(2, '0');
    return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + p(Math.floor((s % 3600) / 60)) + ':' + p(s % 60);
  };

  G.study = { entry, minutesOn, setManual, addManual, addAuto, addTimer, track, timer, series, avg, streakDays, totalMinutes, daysBetween, subjectMinutes, calendar, records, weekCompare, level, LEVELS, badges, quote, QUOTES, remaining, plan, evaluate, fmt, clock, OTHER, MAX_DAYS, GAP_S, BUFFER, DEFAULT_MIN_PER_POINT, MIN_STUDY_DAY };
})(globalThis.GISA);
