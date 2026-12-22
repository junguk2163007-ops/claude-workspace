// 공부 시간 기록·계획·평가 검증: node test/study-tests.js
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FILES = require('../files');
globalThis.GISA = {};
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
[...FILES.engine, ...FILES.content, ...FILES.logic].forEach((f) => require(path.join(ROOT, f)));
require(path.join(ROOT, 'app/study.js'));
const G = globalThis.GISA;
const P = G.progress;
const ST = G.study;

let checks = 0;
const failures = [];
const ok = (c, m) => {
  checks++;
  if (!c) failures.push(m);
};
const near = (a, b, e, m) => ok(Math.abs(a - b) <= (e == null ? 1e-6 : e), m + ' (' + a + ' vs ' + b + ')');

const TODAY = '2026-12-22';
const fresh = () => P.emptyState();

// ── 기록 ──
{
  const S = fresh();
  near(ST.minutesOn(S, TODAY).total, 0, 0, '기록이 없으면 0분');
  ST.addAuto(S, TODAY, 'pc', 600);
  ST.addAuto(S, TODAY, 'phone', 300);
  near(ST.minutesOn(S, TODAY).auto, 15, 1e-9, '기기별 자동 시간이 합쳐짐(600초+300초=15분)');
  ST.setManual(S, TODAY, 45);
  const m = ST.minutesOn(S, TODAY);
  near(m.manual, 45, 0, '직접 적은 분');
  near(m.total, 60, 1e-9, '자동+직접 합계 60분');
  ST.addManual(S, TODAY, 30);
  near(ST.minutesOn(S, TODAY).manual, 75, 0, '직접 적은 시간에 더하기');
  ST.setManual(S, TODAY, 99999);
  near(ST.minutesOn(S, TODAY).manual, 1440, 0, '하루는 24시간을 못 넘김');
  ST.setManual(S, TODAY, -5);
  near(ST.minutesOn(S, TODAY).manual, 0, 0, '음수는 0');
  ok(S.updatedAt > 0, '기록하면 updatedAt 갱신(동기화 대상)');
  ST.addAuto(S, TODAY, 'pc', -50);
  near(ST.minutesOn(S, TODAY).auto, 15, 1e-9, '음수 초는 더하지 않음');
  // 오래된 날짜는 400일까지만
  const S2 = fresh();
  for (let i = 0; i < 450; i++) ST.setManual(S2, P.addDays('2025-01-01', i), 10);
  ok(Object.keys(S2.study).length === ST.MAX_DAYS, '400일까지만 보관: ' + Object.keys(S2.study).length);
}

// ── 최근 7일·연속 일수 ──
{
  const S = fresh();
  for (let i = 0; i < 5; i++) ST.setManual(S, P.addDays(TODAY, -i), 60); // 오늘 포함 5일 연속 60분
  const s7 = ST.series(S, 7, TODAY);
  ok(s7.length === 7 && s7[6].day === TODAY && s7[0].day === P.addDays(TODAY, -6), '최근 7일 목록(오래된 날부터)');
  near(ST.avg(S, 7, TODAY), (5 * 60) / 7, 1e-9, '7일 평균');
  ok(ST.streakDays(S, TODAY) === 5, '연속 공부일 5일: ' + ST.streakDays(S, TODAY));
  ST.setManual(S, TODAY, 0);
  ok(ST.streakDays(S, TODAY) === 4, '오늘 아직 안 했어도 어제까지 이어진 4일은 유지');
  ST.setManual(S, P.addDays(TODAY, -2), 5); // 10분 미만이면 공부한 날로 안 침
  ok(ST.streakDays(S, TODAY) === 1, '10분 미만인 날에서 연속이 끊김: ' + ST.streakDays(S, TODAY));
  ok(ST.fmt(75) === '1시간 15분' && ST.fmt(60) === '1시간' && ST.fmt(20) === '20분', '시간 표시');
}

// ── 합치기(두 기기) ──
{
  const a = fresh();
  const b = fresh();
  ST.addAuto(a, TODAY, 'pc', 1200);
  ST.addAuto(b, TODAY, 'phone', 600);
  ST.addAuto(b, TODAY, 'pc', 900); // pc 는 a 쪽이 더 큼
  a.study[TODAY].m = { v: 30, t: 1000 };
  b.study[TODAY].m = { v: 50, t: 2000 };
  a.updatedAt = 5;
  b.updatedAt = 6;
  const m = P.merge(a, b);
  const e = m.study[TODAY];
  ok(e.a.pc === 1200 && e.a.phone === 600, '기기마다 더 큰 쪽을 남기고 서로 다른 기기는 합침');
  ok(e.m.v === 50, '직접 적은 시간은 더 나중에 적은 쪽');
  near(ST.minutesOn(m, TODAY).total, 30 + 50, 1e-9, '합친 뒤 합계(자동 30분 + 직접 50분)');
  const m2 = P.merge(m, m);
  ok(JSON.stringify(m2.study) === JSON.stringify(m.study), '같은 기록끼리 합쳐도 그대로(두 번 세어지지 않음)');
  ok(P.syncView(m).study[TODAY], '서버에 올리는 모양에 공부 시간이 들어감');
  ok(P.normalize(JSON.parse(JSON.stringify(m))).study[TODAY].m.v === 50, '저장했다 읽어도 그대로');
}

// ── 계획 ──
{
  const S = fresh();
  const pl0 = ST.plan(S, { today: TODAY });
  ok(pl0.remPts > 100, '아직 하나도 안 했으면 남은 포인트가 많음: ' + pl0.remPts);
  ok(pl0.daysLeft === null && pl0.requiredDaily === null && pl0.goal === 120, '시험일이 없으면 기본 하루 120분');
  ok(Math.abs(pl0.needMin - pl0.remPts * 8 * 1.3) < 1e-6, '필요 시간 = 남은 포인트 × 8분 × 1.3');
  const exam = P.addDays(TODAY, 100);
  const pl = ST.plan(S, { today: TODAY, examDate: exam });
  ok(pl.daysLeft === 100, '남은 날짜 계산');
  near(pl.requiredDaily, pl.needMin / 100, 1e-9, '하루 권장 시간 = 필요 시간 ÷ 남은 날');
  ok(pl.goal % 10 === 0 && pl.goal >= pl.requiredDaily - 1e-9, '오늘 목표는 권장 시간을 10분 단위로 올림');
  const sumAlloc = pl.alloc.reduce((s, x) => s + x.min, 0);
  ok(Math.abs(sumAlloc - pl.goal) <= 5 * pl.alloc.length, '과목별 배분의 합이 목표와 거의 같음: ' + sumAlloc + ' vs ' + pl.goal);
  ok(pl.alloc.every((x, i, a) => !i || a[i - 1].min >= x.min), '배분은 많은 과목부터');
  const plG = ST.plan(S, { today: TODAY, examDate: exam, goalMin: 200 });
  ok(plG.goal === 200 && plG.goalSet, '내 목표를 정하면 그 값이 오늘 목표');
  const plMp = ST.plan(S, { today: TODAY, examDate: exam, minPerPoint: 16 });
  near(plMp.needMin, pl.needMin * 2, 1e-6, '포인트당 분을 2배로 하면 필요 시간도 2배');
  const plPast = ST.plan(S, { today: TODAY, examDate: P.addDays(TODAY, -3) });
  ok(plPast.past && plPast.requiredDaily === null, '시험일이 지났으면 안내');
  const plOne = ST.plan(S, { today: TODAY, examDate: TODAY });
  ok(plOne.daysLeft === 0 && plOne.requiredDaily === null, '시험 당일은 하루 권장 시간을 만들지 않음');
  // 익숙해진 포인트가 늘면 남은 양이 줄어듦
  const S2 = fresh();
  const c0 = G.concepts.find((c) => G.pointsFor(c.id).length);
  const pts = G.pointsFor(c0.id);
  const key = (p) => (p.kind === 'static' ? 's:' + p.ref : p.ref);
  pts.forEach((p) => (S2.points[key(p)] = { n: 3, c: 3, streak: 3 }));
  const pl2 = ST.plan(S2, { today: TODAY, examDate: exam });
  ok(pl2.remPts === pl0.remPts - pts.length, '익숙해진 포인트만큼 남은 양이 줄어듦: ' + pl0.remPts + ' → ' + pl2.remPts);
  ok(pl2.needMin < pl.needMin, '남은 양이 줄면 필요 시간도 줄어듦');
  // 정답률이 낮은 과목에 더 배분
  const S3 = fresh();
  const subs = ST.remaining(S3);
  const weak = G.concepts.find((c) => c.subject === subs[0].id);
  const strong = G.concepts.find((c) => c.subject === subs[1].id);
  S3.concepts[weak.id] = { n: 50, c: 5 };
  S3.concepts[strong.id] = { n: 50, c: 50 };
  const pl3 = ST.plan(S3, { today: TODAY, examDate: exam, goalMin: 1200 }); // 5분 단위 반올림에 가려지지 않게 큰 목표로 비교
  const aw = pl3.alloc.find((x) => x.id === subs[0].id);
  const as = pl3.alloc.find((x) => x.id === subs[1].id);
  const base = ST.plan(S, { today: TODAY, examDate: exam, goalMin: 1200 });
  const bw = base.alloc.find((x) => x.id === subs[0].id);
  const bs = base.alloc.find((x) => x.id === subs[1].id);
  ok(aw.min / as.min > bw.min / bs.min, '정답률이 낮은 과목의 배분 비율이 올라감');
}

// ── 평가 ──
{
  const exam = P.addDays(TODAY, 100);
  const mk = (perDay) => {
    const S = fresh();
    for (let i = 0; i < 7; i++) ST.setManual(S, P.addDays(TODAY, -i), perDay);
    return S;
  };
  const S0 = fresh();
  const pl = ST.plan(S0, { today: TODAY, examDate: exam });
  const need = Math.ceil(pl.requiredDaily);
  const evNone = ST.evaluate(S0, pl);
  ok(evNone.level === 'none' && !evNone.have, '기록이 없으면 "기록을 쌓아 봐"');
  const good = ST.evaluate(mk(need + 5), ST.plan(mk(need + 5), { today: TODAY, examDate: exam }));
  ok(good.level === 'good', '권장 시간 이상이면 잘하고 있음: ' + good.level + ' ratio ' + good.ratio);
  const okS = mk(Math.round(need * 0.8));
  ok(ST.evaluate(okS, ST.plan(okS, { today: TODAY, examDate: exam })).level === 'ok', '70~100% 는 조금만 더');
  const lowS = mk(Math.round(need * 0.3));
  const low = ST.evaluate(lowS, ST.plan(lowS, { today: TODAY, examDate: exam }));
  ok(low.level === 'low' && low.pace && low.pace.diff < 0, '30%면 부족하고 이 속도로는 시험일까지 모자람(일수 음수): ' + JSON.stringify(low.pace));
  ok(good.pace && good.pace.diff >= 0, '충분하면 여유(일수 0 이상): ' + JSON.stringify(good.pace));
  // 시험일이 없고 내 목표만 있을 때
  const g = mk(120);
  const evG = ST.evaluate(g, ST.plan(g, { today: TODAY, goalMin: 100 }));
  ok(evG.level === 'good' && evG.pace === null, '시험일 없이 내 목표와 비교');
}


// ── 타이머 ──
{
  const S = fresh();
  const T = ST.timer;
  T.clear();
  const t0 = new Date(2026, 11, 22, 10, 0, 0).getTime();
  ok(!T.active() && !T.running() && T.state(t0) === null, '타이머 시작 전엔 상태 없음');
  T.start('power', 'stopwatch', t0);
  ok(T.running() && T.state(t0 + 90000).elapsed === 90000, '스톱워치 90초 경과');
  T.pause(t0 + 120000);
  ok(!T.running() && T.active() && T.state(t0 + 999999).elapsed === 120000, '잠깐 멈추면 시간이 안 흘러감(120초 유지)');
  T.resume(t0 + 200000);
  ok(T.state(t0 + 260000).elapsed === 180000, '이어서 하면 멈춘 동안은 빼고 셈: ' + T.state(t0 + 260000).elapsed);
  const sec = T.stop(S, 'pc', t0 + 260000);
  near(sec, 180, 1e-6, '끝내면 집중한 180초가 기록으로 돌아옴');
  near(ST.minutesOn(S, '2026-12-22').timer, 3, 1e-6, '타이머 3분이 그날 기록에 더해짐');
  ok(S.study['2026-12-22'].t.pc.power === 180, '과목별(power)로 저장');
  ok(!T.active(), '끝내면 타이머 상태가 지워짐');
  // 자정을 넘기면 날짜별로 쪼갬
  T.start('other', 'stopwatch', new Date(2026, 11, 22, 23, 50, 0).getTime());
  T.stop(S, 'pc', new Date(2026, 11, 23, 0, 20, 0).getTime());
  near(ST.minutesOn(S, '2026-12-22').timer, 3 + 10, 1e-6, '자정 전 10분은 그날로');
  near(ST.minutesOn(S, '2026-12-23').timer, 20, 1e-6, '자정 뒤 20분은 다음 날로');
  // 포모도로: 25분 집중이 끝나면 기록하고 쉬는 시간으로, 쉬는 시간은 공부로 안 침
  const S2 = fresh();
  const p0 = new Date(2026, 11, 22, 9, 0, 0).getTime();
  T.start('circuit', 'pomodoro', p0);
  ok(T.state(p0 + 60000).left === 24 * 60000, '포모도로 남은 시간');
  ok(T.tick(S2, 'pc', p0 + 10 * 60000) === null, '25분 전엔 아무 일 없음');
  ok(T.tick(S2, 'pc', p0 + 25 * 60000) === 'focus_done', '25분이 지나면 집중 끝');
  near(ST.minutesOn(S2, '2026-12-22').timer, 25, 1e-6, '집중 25분이 기록됨');
  ok(T.state(p0 + 25 * 60000).phase === 'break' && !T.running(), '이제 쉬는 시간(공부 시간으로 안 침)');
  ok(T.tick(S2, 'pc', p0 + 30 * 60000) === 'break_done' && T.state(p0 + 30 * 60000).phase === 'focus', '5분 쉬면 다시 집중');
  const sec2 = T.stop(S2, 'pc', p0 + 33 * 60000);
  near(sec2, 180, 1e-6, '두 번째 집중 중간에 끝내면 그때까지만 기록');
  near(ST.minutesOn(S2, '2026-12-22').timer, 28, 1e-6, '합계 28분');
  T.start('power', 'pomodoro', p0);
  T.tick(S2, 'pc', p0 + 25 * 60000);
  const sec3 = T.stop(S2, 'pc', p0 + 27 * 60000);
  ok(sec3 === 0, '쉬는 시간에 끝내면 추가 기록 없음');
  T.clear();
  // 너무 오래 켜 둔 건 12시간까지만
  T.start('power', 'stopwatch', p0);
  near(T.state(p0 + 30 * 3600000).elapsed, 12 * 3600000, 0, '깜빡 켜 둬도 한 번에 12시간까지만');
  T.clear();
}

// ── 과목별 · 달력 · 기록 · 레벨 · 배지 · 한마디 ──
{
  const S = fresh();
  ST.addAuto(S, TODAY, 'pc', 600, 'power'); // 전력 10분(자동)
  ST.addAuto(S, TODAY, 'pc', 300); // 과목 모름 5분
  ST.addTimer(S, TODAY, 'pc', 'circuit', 1200); // 회로 20분
  ST.setManual(S, TODAY, 30); // 직접 30분
  const sm = ST.subjectMinutes(S, TODAY, TODAY);
  near(sm.power, 10, 1e-9, '자동 측정이 보던 과목(power)에 들어감');
  near(sm.circuit, 20, 1e-9, '타이머 시간은 고른 과목에');
  near(sm.other, 5 + 30, 1e-9, '과목을 모르는 자동 시간과 직접 적은 시간은 기타');
  near(ST.minutesOn(S, TODAY).total, 10 + 5 + 20 + 30, 1e-9, '하루 합계 = 자동 + 타이머 + 직접(겹쳐 세지 않음)');
  const sm0 = ST.subjectMinutes(S, P.addDays(TODAY, 1), P.addDays(TODAY, 5));
  ok(Object.keys(sm0).length === 0, '기간 밖은 제외');

  const cal = ST.calendar(S, 15, TODAY); // 2026-12-22 는 화요일
  ok(cal.length === 15 && cal.every((c) => c.length === 7), '15주 × 7칸');
  ok(cal[14][1].day === TODAY, '마지막 주의 화요일(둘째 칸)이 오늘');
  ok(cal[14][2].min === null && cal[14][6].min === null, '오늘 이후 칸은 비어 있음');
  ok(cal[14][0].day === '2026-12-21' && cal[0][0].day === P.addDays('2026-12-21', -14 * 7), '주는 월요일부터, 15주 전부터');
  near(cal[14][1].min, 65, 1e-9, '오늘 칸의 분');

  const R = fresh();
  [['2026-12-01', 60], ['2026-12-02', 120], ['2026-12-03', 15], ['2026-12-05', 400], ['2026-12-06', 30]].forEach(([d, m]) => ST.setManual(R, d, m));
  const rec = ST.records(R);
  ok(rec.bestDay.day === '2026-12-05' && rec.bestDay.min === 400, '하루 최고 기록');
  ok(rec.bestStreak === 3 && rec.studied === 5, '최장 연속 3일(1~3일), 공부한 날 5일: ' + JSON.stringify(rec));
  near(rec.total, 625, 1e-9, '누적');
  const wk = ST.weekCompare(R, '2026-12-07');
  near(wk.cur, 625, 1e-9, '이번 7일 합계');
  near(wk.prev, 0, 1e-9, '그 전 7일');

  const lv0 = ST.level(fresh());
  ok(lv0.lv === 1 && lv0.name === '씨앗' && lv0.next.name === '새싹' && lv0.pct === 0, '기록이 없으면 Lv.1 씨앗');
  const L = fresh();
  ST.setManual(L, TODAY, 600); // 10시간
  const lv = ST.level(L);
  ok(lv.lv === 2 && lv.name === '새싹' && Math.abs(lv.pct - (10 - 5) / (15 - 5)) < 1e-9, '10시간이면 Lv.2 새싹, 다음 단계까지 진행률 50%');
  const L2 = fresh();
  for (let i = 0; i < 40; i++) ST.setManual(L2, P.addDays('2026-10-01', i), 1000);
  ok(ST.level(L2).name === '거목' && ST.level(L2).next === null && ST.level(L2).pct === 1, '아주 많이 하면 마지막 단계');

  const b0 = ST.badges(fresh(), TODAY);
  ok(b0.length === 10 && b0.every((b) => !b.got), '기록이 없으면 배지가 하나도 안 켜짐');
  const B = fresh();
  for (let i = 0; i < 7; i++) ST.setManual(B, P.addDays(TODAY, -i), 200);
  const got = ST.badges(B, TODAY).filter((b) => b.got).map((b) => b.id);
  ok(['first', 'streak3', 'streak7', 'h10', 'day3'].every((id) => got.indexOf(id) >= 0) && got.indexOf('streak30') < 0 && got.indexOf('day5') < 0, '7일 연속·하루 200분이면 첫 기록·3일·일주일·10시간·하루 3시간 배지: ' + got.join(','));

  ok(ST.QUOTES.length >= 30 && ST.QUOTES.every((q) => q.length > 8), '한마디 30개 이상');
  ok(ST.quote('2026-12-22') === ST.quote('2026-12-22') && new Set(['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']).size && new Set([20, 21, 22, 23, 24, 25, 26].map((d) => ST.quote('2026-12-' + d))).size > 3, '한마디는 같은 날 같고 날마다 바뀜');
  ok(ST.clock(65000) === '01:05' && ST.clock(3725000) === '1:02:05' && ST.clock(-5) === '00:00', '시계 표시');

  // 합치기: 과목별 자동·타이머도 기기별 큰 쪽 / 다른 기기는 합침
  const a = fresh();
  const b = fresh();
  ST.addTimer(a, TODAY, 'pc', 'power', 600);
  ST.addTimer(b, TODAY, 'pc', 'power', 900);
  ST.addTimer(b, TODAY, 'phone', 'circuit', 300);
  ST.addAuto(a, TODAY, 'pc', 100, 'power');
  ST.addAuto(b, TODAY, 'pc', 200, 'power');
  a.updatedAt = 1;
  b.updatedAt = 2;
  const mg = P.merge(a, b);
  ok(mg.study[TODAY].t.pc.power === 900 && mg.study[TODAY].t.phone.circuit === 300, '타이머: 기기·과목마다 큰 쪽, 다른 기기는 합침');
  ok(mg.study[TODAY].as.pc.power === 200, '자동(과목별)도 큰 쪽');
  ok(JSON.stringify(P.merge(mg, mg).study) === JSON.stringify(mg.study), '다시 합쳐도 그대로');
}

console.log('공부 시간 검사 항목 ' + checks + '개');
if (failures.length) {
  console.log('\n실패 ' + failures.length + '건:');
  failures.forEach((f) => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('✓ 공부 시간 전부 통과');
