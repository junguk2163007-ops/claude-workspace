// "오늘의 전기" 자료 검증: node test/today-tests.js [다른 JSON 경로]
//  - data/today-electric.json 이 형식에 맞는지, 정답 번호가 보기 범위인지, 요일별 과목 순환, 붙여넣기 저장이 도는지 확인한다.
'use strict';
const fs = require('fs');
const path = require('path');
globalThis.GISA = {};
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
require(path.join(__dirname, '..', 'app', 'today.js'));
const T = globalThis.GISA.today;

let checks = 0;
const failures = [];
const ok = (c, m) => {
  checks++;
  if (!c) failures.push(m);
};

const file = process.argv[2] || path.join(__dirname, '..', 'data', 'today-electric.json');
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const r = T.normalize(raw);
ok(r.ok, '오늘 자료 형식 오류: ' + (r.errors || []).join(' / '));
if (r.ok) {
  const d = r.data;
  ok(d.news.length === 3, '뉴스는 3건이어야 함(지금 ' + d.news.length + '건)');
  ok(d.extraProblems.length === 3, '추가 연습문제는 3개여야 함(지금 ' + d.extraProblems.length + '개)');
  ok(d.mainProblem.keyPoints.length === 2, '핵심 개념은 2줄이어야 함(지금 ' + d.mainProblem.keyPoints.length + '줄)');
  d.extraProblems.forEach((e, i) => ok(e.choices.length === 4, '연습 ' + (i + 1) + ' 번에 보기 4개가 있어야 함'));
  const want = T.subjectFor(d.date);
  ok(String(d.subject).slice(0, 4) === want.slice(0, 4), '요일(' + T.label(d.date) + ')의 과목은 "' + want + '" 인데 subject 는 "' + d.subject + '"');
  d.news.forEach((n, i) => ok(!n.url || /^https?:\/\//.test(n.url), '뉴스 ' + (i + 1) + ' 링크는 http(s) 만 가능'));
}

// 요일별 과목
const days = { '2026-11-23': '전기자기학', '2026-11-24': '전력공학', '2026-11-25': '전기기기', '2026-11-26': '회로이론 및 제어공학', '2026-11-27': '전기설비기술기준', '2026-11-28': '수변전설비 실무', '2026-11-29': '수변전설비 실무' };
Object.keys(days).forEach((k) => ok(T.subjectFor(k).startsWith(days[k]), k + ' 과목: ' + T.subjectFor(k)));
ok(T.label('2026-11-28') === '2026년 11월 28일 (토)', '날짜 표시: ' + T.label('2026-11-28'));
// 한국 시간 기준 오늘(UTC 15:00 = 한국 다음 날 00:00)
ok(T.kstToday(Date.parse('2026-11-27T14:59:59Z')) === '2026-11-27' && T.kstToday(Date.parse('2026-11-27T15:00:00Z')) === '2026-11-28', '한국 시간 날짜 경계');
ok(T.isDateStr('2026-02-29') === false && T.isDateStr('2028-02-29') === true, '없는 날짜 거르기');

// 잘못된 자료 거르기
const clone = () => JSON.parse(JSON.stringify(raw));
const bad = (mut, why) => {
  const x = clone();
  mut(x);
  ok(!T.normalize(x).ok, '거르지 못함: ' + why);
};
bad((x) => (x.date = '2026/11/28'), '날짜 모양');
bad((x) => (x.news = []), '뉴스 없음');
bad((x) => delete x.news[0].point, '현업 포인트 없음');
bad((x) => (x.mainProblem.choices = ['a', 'b', 'c']), '보기 3개');
bad((x) => (x.mainProblem.answerIndex = 4), '정답 번호 범위');
bad((x) => (x.mainProblem.keyPoints = []), '핵심 개념 없음');
bad((x) => (x.extraProblems[0].answerIndex = -1), '연습 정답 번호');
bad((x) => delete x.mainProblem.principle, '원리 설명 없음');
ok(T.normalize({ ...clone(), news: [{ ...raw.news[0], url: 'javascript:alert(1)' }] }).data.news[0].url === '', 'javascript: 링크는 지워야 함');
ok(T.normalize([]).ok === false && T.normalize(null).ok === false, '객체가 아닌 JSON 거르기');

// 붙여넣기 저장: 내장 자료보다 같거나 최신일 때만 쓰임
globalThis.window = { GISA_TODAY: raw };
ok(T.current().source === 'builtin', '처음엔 내장 자료');
const newer = clone();
newer.date = '2026-11-29';
newer.summary = '다음 날 자료';
ok(T.importText(JSON.stringify(newer)).ok && T.current().source === 'imported' && T.current().data.summary === '다음 날 자료', '더 최신 붙여넣기 자료가 쓰임');
const older = clone();
older.date = '2026-11-20';
ok(T.importText(JSON.stringify(older)).ok && T.current().source === 'builtin', '더 오래된 붙여넣기 자료는 내장 자료에 밀림');
ok(T.importText('{깨진 json').ok === false, '깨진 JSON 거르기');
T.clearImported();
ok(T.current().source === 'builtin', '되돌리기');

console.log('검사 항목 ' + checks + '개');
if (failures.length) {
  console.log('\n실패 ' + failures.length + '건:\n  ✗ ' + failures.join('\n  ✗ '));
  process.exit(1);
}
console.log('\n✓ 전부 통과');
