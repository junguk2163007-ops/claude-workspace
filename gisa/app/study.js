// 공부 시간 기록 · 계획 · 평가(탭 "공부 계획"의 계산 부분, 화면은 ui.js).
//  - 기록: S.study['YYYY-MM-DD'] = { a: { 기기id: 앱에서 조작한 초 }, m: { v: 직접 적은 분, t: 시각 } }
//    · 앱 안에서는 화면을 만지는 시간을 자동으로 센다(조작 사이가 2분 안이면 계속 공부 중). 다른 곳(책·강의)에서 한 공부는 직접 적는다.
//    · 기기마다 따로 세서 합치기 때문에(progress.merge) 두 기기를 번갈아 써도 안 섞이고, 같은 시간이 두 번 세어지지 않는다.
//  - 계획: 남은 "포인트"(아직 익숙해지지 않은 문제 유형) 수 × 포인트당 분(기본 8분) × 여유 1.3 = 앞으로 필요한 시간(추정).
//    시험일이 있으면 남은 날짜로 나눠 하루 권장 시간을, 과목별로는 남은 양과 정답률이 낮을수록 더 많이 배분한다.
//  - 평가: 최근 7일 평균 공부 시간을 하루 권장(또는 내 목표) 시간과 비교하고, 이 속도로 끝낼 수 있는지 계산한다.
// 숫자는 전부 "추정"이다. 가정(포인트당 분, 여유 배수)은 화면에 보이고 바꿀 수 있다.
(function (G) {
  'use strict';
  const P = G.progress;
  const MAX_DAYS = 400;
  const GAP_S = 120; // 조작 사이가 이 안이면 계속 공부 중으로 센다
  const BUFFER = 1.3; // 복습·모의고사 여유
  const DEFAULT_MIN_PER_POINT = 8;
  const MIN_STUDY_DAY = 10; // 이 분 이상이면 "공부한 날"

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

  function entry(S, day, create) {
    if (!S.study || typeof S.study !== 'object') {
      if (!create) return null;
      S.study = {};
    }
    let e = S.study[day];
    if (!e && create) e = S.study[day] = { a: {}, m: null };
    return e || null;
  }

  // 그날 공부한 분: auto(앱에서 자동), manual(직접 적음), total
  function minutesOn(S, day) {
    const e = entry(S, day, false);
    if (!e) return { auto: 0, manual: 0, total: 0 };
    const auto = Object.keys(e.a || {}).reduce((s, k) => s + num(e.a[k], 0), 0) / 60;
    const manual = e.m ? num(e.m.v, 0) : 0;
    return { auto, manual, total: auto + manual };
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
  function addAuto(S, day, dev, seconds) {
    const e = entry(S, day, true);
    if (!e.a) e.a = {};
    e.a[dev] = num(e.a[dev], 0) + Math.max(0, seconds);
    touch(S);
  }
  function trim(S) {
    const keys = Object.keys(S.study || {}).sort();
    keys.slice(0, Math.max(0, keys.length - MAX_DAYS)).forEach((k) => delete S.study[k]);
  }

  // 자동 측정: 화면을 만질 때마다 직전 조작과의 간격(2분 안)을 그날·이 기기의 공부 시간에 더한다. 20초마다 한 번만 저장을 알린다.
  function track(o) {
    let last = 0;
    let dirty = false;
    let timer = 0;
    const onTouch = () => {
      const now = Date.now();
      const gap = last ? (now - last) / 1000 : 0;
      last = now;
      if (gap > 0 && gap <= GAP_S) {
        addAuto(o.getState(), P.today(new Date(now)), o.dev(), gap);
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

  G.study = { entry, minutesOn, setManual, addManual, addAuto, track, series, avg, streakDays, totalMinutes, daysBetween, remaining, plan, evaluate, fmt, MAX_DAYS, GAP_S, BUFFER, DEFAULT_MIN_PER_POINT, MIN_STUDY_DAY };
})(globalThis.GISA);
