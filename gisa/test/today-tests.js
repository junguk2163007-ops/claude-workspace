// "오늘의 전기" 검증: node test/today-tests.js [손으로 쓴 카드 JSON 경로]
//  - 손으로 쓴 카드(data/today-electric.json)가 형식에 맞는지,
//  - 날짜만으로 만드는 자동 카드가 1년 내내 문제없이 만들어지고 요일 과목·개념 순환이 맞는지,
//  - 오늘 자료 고르는 순서(붙여넣은 것 > 손으로 쓴 것 > 자동)와 소식 가져오기가 맞는지 확인한다.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FILES = require('../files');
globalThis.GISA = {};
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
[...FILES.engine, ...FILES.content].forEach((f) => require(path.join(ROOT, f)));
['app/kigeum-freq.js', 'app/today.js', 'app/today-auto.js', 'app/today-field.js'].forEach((f) => require(path.join(ROOT, f)));
const G = globalThis.GISA;
const T = G.today;
const A = G.todayAuto;

let checks = 0;
const failures = [];
const ok = (c, m) => {
  checks++;
  if (!c) failures.push(m);
};

// ───── 손으로 쓴 카드 ─────
const file = process.argv[2] || path.join(ROOT, 'data', 'today-electric.json');
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const r = T.normalize(raw);
ok(r.ok, '손으로 쓴 카드 형식 오류: ' + (r.errors || []).join(' / '));
if (r.ok) {
  const d = r.data;
  ok(d.extraProblems.length === 3, '추가 연습문제는 3개여야 함(지금 ' + d.extraProblems.length + '개)');
  ok(d.mainProblem.keyPoints.length === 2, '핵심 개념은 2줄이어야 함(지금 ' + d.mainProblem.keyPoints.length + '줄)');
  d.extraProblems.forEach((e, i) => ok(e.choices.length === 4, '연습 ' + (i + 1) + ' 번에 보기 4개가 있어야 함'));
  const want = T.subjectFor(d.date);
  ok(String(d.subject).slice(0, 4) === want.slice(0, 4), '요일(' + T.label(d.date) + ')의 과목은 "' + want + '" 인데 subject 는 "' + d.subject + '"');
  d.news.forEach((n, i) => ok(!n.url || /^https?:\/\//.test(n.url), '뉴스 ' + (i + 1) + ' 링크는 http(s) 만 가능'));
}
ok(T.label('2026-11-28') === '2026년 11월 28일 (토)', '날짜 표시: ' + T.label('2026-11-28'));
ok(T.kstToday(Date.parse('2026-11-27T14:59:59Z')) === '2026-11-27' && T.kstToday(Date.parse('2026-11-27T15:00:00Z')) === '2026-11-28', '한국 시간 날짜 경계');
ok(T.isDateStr('2026-02-29') === false && T.isDateStr('2028-02-29') === true, '없는 날짜 거르기');
const clone = () => JSON.parse(JSON.stringify(raw));
const bad = (mut, why) => {
  const x = clone();
  mut(x);
  ok(!T.normalize(x).ok, '거르지 못함: ' + why);
};
bad((x) => (x.date = '2026/11/28'), '날짜 모양');
bad((x) => (x.news = [{ title: 'a' }]), '뉴스에 필수 칸 없음');
bad((x) => (x.mainProblem.choices = ['a', 'b', 'c']), '보기 3개');
bad((x) => (x.mainProblem.answerIndex = 4), '정답 번호 범위');
bad((x) => (x.mainProblem.keyPoints = []), '핵심 개념 없음');
bad((x) => (x.extraProblems[0].answerIndex = -1), '연습 정답 번호');
bad((x) => delete x.mainProblem.principle, '원리 설명 없음');
ok(T.normalize({ ...clone(), news: [{ ...{ title: 't', summary: 's', source: 'x', point: 'p' }, url: 'javascript:alert(1)' }] }).data.news[0].url === '', 'javascript: 링크는 지워야 함');
ok(T.normalize([]).ok === false && T.normalize(null).ok === false, '객체가 아닌 JSON 거르기');
ok(T.normalize({ ...clone(), news: [] }).ok, '뉴스가 0건인 카드도 괜찮음(소식은 따로 붙음)');

// ───── 자동 카드 ─────
const dayStr = (n) => new Date(Date.UTC(2026, 10, 29) + n * 86400000).toISOString().slice(0, 10);
const SUBJ_BY_WD = { 1: '전기자기학', 2: '전력공학', 3: '전기기기', 4: '회로이론 및 제어공학', 5: '전기설비기술기준', 6: '수변전설비 실무', 0: '수변전설비 실무' };
['em', 'power', 'machine', 'circuit', 'code', 'ops'].forEach((s) => ok(A.pool(s).length >= 8, s + ' 후보 개념이 8개 이상이어야 함(지금 ' + A.pool(s).length + '개)'));
['em', 'power', 'machine', 'circuit'].forEach((s) => A.pool(s).forEach((id) => ok((G.kgFreq.c[id] || 0) >= A.MIN_FREQ, '자주 나오는 개념만 후보여야 함: ' + id)));
const picks = {};
for (let n = 0; n < 420; n++) {
  const d = dayStr(n);
  const wd = new Date(d + 'T00:00:00Z').getUTCDay();
  let x;
  try {
    x = A.build(d);
  } catch (e) {
    ok(false, d + ' 자동 카드 만들기 실패: ' + e.message);
    continue;
  }
  ok(x.subject.startsWith(SUBJ_BY_WD[wd].slice(0, 4)), d + ' 요일 과목: ' + x.subject);
  ok(x.mainProblem.choices.length === 4 && x.mainProblem.answerIndex >= 0 && x.mainProblem.answerIndex < 4 && x.mainProblem.principle.length > 40 && x.mainProblem.explanation.length > 10 && x.mainProblem.keyPoints.length >= 1, d + ' 메인 문제 모양');
  ok(x.extraProblems.length === 3 && x.extraProblems.every((e) => e.choices.length === 4 && e.explanation), d + ' 연습문제 3개 모양');
  ok(new Set([x.mainProblem.question, ...x.extraProblems.map((e) => e.question)]).size === 4, d + ' 문제 4개가 서로 달라야 함');
  ok(JSON.stringify(A.build(d)) === JSON.stringify(x), d + ' 같은 날짜는 같은 카드');
  ok(T.normalize({ ...x, svg: undefined }).ok || x.auto, d + ' 카드 검사');
  (picks[x.subject.split(' · ')[0]] = picks[x.subject.split(' · ')[0]] || []).push({ d, id: x.concept.id });
}
// 한 과목의 개념은 한 바퀴(후보 수만큼의 주)를 다 돌기 전에는 되풀이되지 않음
['전기자기학', '전력공학', '전기기기', '회로이론 및 제어공학', '전기설비기술기준(KEC)'].forEach((s, k) => {
  const sid = ['em', 'power', 'machine', 'circuit', 'code'][k];
  const n = A.pool(sid).length;
  const first = (picks[s] || []).slice(0, n).map((x) => x.id);
  ok(new Set(first).size === first.length && first.length === n, s + ' 한 바퀴(' + n + '주) 안에 같은 개념이 나옴: ' + first.join());
});
const ops = (picks['수변전설비 실무'] || []).map((x) => x.id);
const nOps = A.pool('ops').length;
ok(new Set(ops.slice(0, nOps)).size === nOps, '수변전설비 실무도 한 바퀴 안에 되풀이 없음');
ok(A.build('2026-12-02').concept.id !== A.build('2026-12-09').concept.id, '같은 요일이라도 다음 주에는 다른 개념');

// ───── 오늘 자료 고르기 ─────
globalThis.window = { GISA_TODAY: raw };
ok(T.current('2026-11-28').source === 'builtin' && T.current('2026-11-28').data.date === '2026-11-28', '손으로 쓴 카드가 오늘 날짜면 그것을 씀');
ok(T.current('2026-11-29').source === 'auto' && T.current('2026-11-29').data.auto === true, '그 외 날짜는 자동 카드');
const mine = clone();
mine.date = '2026-11-29';
mine.summary = '붙여넣은 카드';
ok(T.importText(JSON.stringify(mine)).ok && T.current('2026-11-29').source === 'imported' && T.current('2026-11-29').data.summary === '붙여넣은 카드', '오늘 날짜로 붙여넣은 카드가 자동 카드보다 우선');
ok(T.current('2026-11-30').source === 'auto', '다른 날짜의 붙여넣은 카드는 그날이 아니면 안 보임');
ok(T.importText('{깨진 json').ok === false, '깨진 JSON 거르기');
T.clearImported();
ok(T.current('2026-11-29').source === 'auto', '되돌리기');

// ───── 새로고침(다른 유형) ─────
{
  const D = '2026-12-02';
  const base = A.build(D);
  const seen = new Set([base.concept.id]);
  const ord = A.shiftOrder(D);
  ok(!ord.includes(base.concept.id) && new Set(ord).size === ord.length && ord.length >= 20, '바꿔 보는 줄: 기본 개념 제외, 중복 없음(' + ord.length + '개)');
  for (let k = 1; k <= ord.length; k++) {
    const x = A.build(D, k);
    ok(x.shifted === k && x.mainProblem.choices.length === 4 && x.extraProblems.length === 3, 'shift ' + k + ' 카드 모양');
    ok((G.kgFreq.c[x.concept.id] || 0) >= A.MIN_FREQ || G.conceptMap[x.concept.id].subject === 'code' || A.OPS.includes(x.concept.id), 'shift ' + k + ' 개념은 빈출/실무 후보여야 함');
    if (k < ord.length) ok(!seen.has(x.concept.id), 'shift ' + k + ' 한 바퀴 안에 같은 개념 없음');
    seen.add(x.concept.id);
    ok(JSON.stringify(A.build(D, k)) === JSON.stringify(x), 'shift ' + k + ' 같은 번호는 같은 카드');
  }
  ok(A.build(D, ord.length + 1).concept.id === A.build(D, 1).concept.id, '끝까지 가면 처음부터 다시');
  ok(JSON.stringify(A.build(D, 0)) === JSON.stringify(base), 'shift 0 은 기본 카드');
  ok(T.shiftGet(D) === 0 && T.shiftNext(D) === 1 && T.shiftNext(D) === 2 && T.shiftGet(D) === 2, '바꾼 횟수 저장');
  const cur = T.current(D);
  ok(cur.source === 'auto' && cur.shift === 2 && cur.data.shifted === 2 && cur.data.concept.id === A.build(D, 2).concept.id, '저장된 횟수대로 카드가 나옴');
  ok(T.current('2026-12-03').shift === undefined && T.current('2026-12-03').data.shifted === 0, '다음 날에는 다시 기본 카드');
  T.shiftReset(D);
  ok(T.shiftGet(D) === 0 && T.current(D).data.concept.id === base.concept.id, '처음 카드로 되돌리기');
}

// ───── 내장 소식 모음(data/today-news.json): 개념별로 확인한 기사 ─────
{
  const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'today-news.json'), 'utf8'));
  Object.keys(bank).forEach((key) => {
    const isConcept = /^c-/.test(key);
    ok(isConcept ? G.conceptMap[key.slice(2)] : T.isDateStr(key), '소식 모음 키가 개념(c-<id>)이나 날짜가 아님: ' + key);
    const r = G.today.normalizeNews(bank[key]);
    ok(r.errors.length === 0 && r.items.length >= 1, key + ' 소식 형식 오류: ' + r.errors.join(' / '));
    r.items.forEach((n, i) => {
      ok(/^https:\/\//.test(n.url), key + '[' + i + '] 원문 링크는 https 여야 함');
      ok(/^\d{4}-\d{2}-\d{2}$/.test(n.date) && T.isDateStr(n.date), key + '[' + i + '] 날짜 형식: ' + n.date);
      ok(n.summary.length >= 60 && n.point.length >= 20, key + '[' + i + '] 요약과 현업 포인트가 너무 짧음');
    });
    ok(new Set(r.items.map((n) => n.url)).size === r.items.length, key + ' 같은 기사가 두 번 들어감');
  });
}

// ───── 소식 ─────
const item = (t) => ({ title: t, date: '2026-11-29', source: '매체', url: 'https://example.com/a', summary: '요약', point: '포인트' });
(async () => {
  const d = A.build('2026-11-29');
  ok((await T.newsFor(d)).from === 'none', '소식이 없으면 없다고 함');
  globalThis.window.GISA_NEWS = { '2026-11-29': [item('내장 소식')] };
  ok((await T.newsFor(d)).items[0].title === '내장 소식', '내장 표의 소식');
  G.sync = { readDoc: async (p) => (p === 'news/2026-11-29' ? { items: [item('계정 소식'), { title: '불완전' }] } : null) };
  const r2 = await T.newsFor(d);
  ok(r2.from === 'db' && r2.items.length === 1 && r2.items[0].title === '계정 소식', '계정 문서(news/날짜)의 소식이 내장 표보다 우선, 불완전한 항목은 걸러짐');
  ok((await T.newsFor({ ...d, news: [item('카드 소식')] })).from === 'card', '카드에 직접 적은 소식이 최우선');
  // 유형을 바꿔도 그 개념의 소식이 붙는다
  const sh = A.build('2026-11-29', 1);
  globalThis.window.GISA_NEWS = { '2026-11-29': [item('그날 소식')], ['c-' + sh.concept.id]: [item('개념 소식')] };
  G.sync = { readDoc: async () => null };
  ok((await T.newsFor(sh)).items[0].title === '개념 소식' && (await T.newsFor(sh)).from === 'concept', '바꿔 본 유형에는 그날 소식이 아니라 그 개념의 소식이 붙음');
  ok((await T.newsFor(A.build('2026-11-29'))).items[0].title === '그날 소식', '기본 카드는 그날 소식이 먼저');
  globalThis.window.GISA_NEWS = { ['c-' + A.build('2026-11-29').concept.id]: [item('개념 소식 2')] };
  ok((await T.newsFor(A.build('2026-11-29'))).items[0].title === '개념 소식 2', '그날 소식이 없으면 기본 카드도 그 개념의 소식을 씀');
  G.sync = { readDoc: async (p) => (p === 'news/c-' + sh.concept.id ? { items: [item('계정 개념 소식')] } : null) };
  ok((await T.newsFor(sh)).items[0].title === '계정 개념 소식', '계정 문서 news/c-<개념> 에서도 읽음');
  globalThis.window.GISA_NEWS = {};
  G.sync = { readDoc: async () => null };
  ok((await T.newsFor(sh)).from === 'none', '개념 소식도 없으면 없음');
  // 모든 후보 개념에 "현장에서는" 설명이 있음
  const allIds = new Set();
  ['em', 'power', 'machine', 'circuit', 'code', 'ops'].forEach((sid) => A.pool(sid).forEach((id) => allIds.add(id)));
  allIds.forEach((id) => ok(typeof G.todayField[id] === 'string' && G.todayField[id].length > 25, '"현장에서는" 설명이 없는 개념: ' + id));
  Object.keys(G.todayField).forEach((id) => ok(G.conceptMap[id], '"현장에서는" 설명이 없는 개념 id 를 가리킴: ' + id));
  ok(T.fieldFor(A.build('2026-11-29')).length > 25, 'fieldFor 가 카드 개념의 설명을 줌');
  console.log('검사 항목 ' + checks + '개');
  if (failures.length) {
    console.log('\n실패 ' + failures.length + '건:\n  ✗ ' + failures.slice(0, 30).join('\n  ✗ '));
    process.exit(1);
  }
  console.log('\n✓ 전부 통과');
})();
