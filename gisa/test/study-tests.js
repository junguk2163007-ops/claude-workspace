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

console.log('공부 시간 검사 항목 ' + checks + '개');
if (failures.length) {
  console.log('\n실패 ' + failures.length + '건:');
  failures.forEach((f) => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('✓ 공부 시간 전부 통과');
