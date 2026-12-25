// 확장 묶음 하나만 빠르게 검사: node tools/check-batch.js <묶음이름> [템플릿당 시드 수]
// 다른 묶음 파일은 읽지 않아서, 동시에 작업 중인 파일이 깨져 있어도 영향이 없다.
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FILES = require(path.join(ROOT, 'files.js'));
const name = process.argv[2];
const PER = Number(process.argv[3] || 3000);
if (!name) throw new Error('사용법: node tools/check-batch.js <묶음이름>');
const isBank = (f) => /\/bank-[a-z0-9]+\.js$/.test(f);
const mine = (f) => f.endsWith('/bank-' + name + '.js');
const load = (f) => require(path.join(ROOT, f));
const all = [...FILES.engine, ...FILES.content, ...FILES.logic];
all.filter((f) => !isBank(f)).forEach(load);
const G = globalThis.GISA;
const oldT = new Set(G.templateList.map((t) => t.id));
const oldS = new Set(G.staticBank.map((s) => s.id));
all.filter(mine).forEach(load);
const REF = require(path.join(ROOT, 'test/reference-bank-' + name + '.js'));
const newT = G.templateList.filter((t) => !oldT.has(t.id));
const newS = G.staticBank.filter((s) => !oldS.has(s.id));

const failures = [];
const fail = (w, m) => {
  if (failures.length < 40) failures.push(w + ' → ' + m);
};
const ok = (c, w, m) => c || fail(w, m);
const full = (s) => typeof s === 'string' && s.trim().length > 0;
const BAD = /undefined|NaN|Infinity|\[object/;

function checkQuestion(q, w) {
  ok(q.choices.length === 4, w, '보기가 4개가 아님');
  const labels = q.choices.map((c) => c.label);
  ok(new Set(labels).size === 4, w, '보기 중복: ' + labels.join(' / '));
  ok(q.choices.filter((c) => c.correct).length === 1, w, '정답 개수가 1이 아님');
  q.choices.forEach((c) => {
    ok(full(c.label) && full(c.why), w, '보기 글자나 why 없음');
    ok(!/^0(\s|$)/.test(c.label), w, '0으로 보이는 보기 ' + c.label);
  });
  ok(full(q.text) && full(q.hints.card) && full(q.hints.formula), w, '문제 글/힌트 없음');
  const e = q.explain;
  ok(full(e.conclusion), w, '결론 없음');
  ok(e.steps.length >= 2 && e.steps.every(full), w, '풀이 단계 부족');
  ok(e.steps.some((s) => s.startsWith('검산: ')), w, '검산 단계 없음');
  ok(e.traps.length >= 1 && e.traps.every(full), w, '함정 없음');
  const text = [q.text, q.hints.formula, e.conclusion, ...e.steps, ...e.traps, ...q.choices.map((c) => c.label + ' ' + c.why)].join('\n');
  ok(!BAD.test(text), w, '글에 undefined/NaN: ' + (text.match(BAD) || [''])[0]);
}
const checkPoint = (id) => {
  const p = G.points[id];
  ok(!!p, id, '포인트 설명 없음(lessons/bank-' + name + '.js)');
  if (!p) return;
  ok(full(p.t) && full(p.ask) && full(p.key) && full(p.trap), id, '포인트 필드 비어 있음');
  ok(p.t.length <= 20, id, '포인트 이름이 20자를 넘음: ' + p.t);
};

const calc = new G.Calc();
for (const t of newT) {
  ok(/^[a-z0-9-]+$/.test(t.id), t.id, 'id 형식');
  ok(!!G.conceptMap[t.concept], t.id, '없는 개념 ' + t.concept);
  checkPoint(t.id);
  const ref = REF[t.id];
  ok(typeof ref === 'function', t.id, '검산기 없음(test/reference-bank-' + name + '.js)');
  const texts = new Set();
  for (let seed = 1; seed <= PER; seed++) {
    const w = t.id + '#' + seed;
    let q;
    try {
      q = G.generate(t.id, seed);
    } catch (err) {
      fail(w, '생성 예외: ' + err.message);
      break;
    }
    if (seed <= 300) texts.add(q.text);
    checkQuestion(q, w);
    if (seed % 50 === 0) ok(JSON.stringify(G.generate(t.id, seed)) === JSON.stringify(q), w, '재현성');
    const correct = q.choices[q.answerIndex];
    ok(q.explain.conclusion.includes(correct.label), w, '결론에 정답 표기 없음: ' + correct.label);
    if (q.kind === 'expr') {
      ok(new Set(q.choices.map((c) => c.key)).size === 4, w, '수식 보기 동치 중복');
      if (ref) ok(G.choices.exprKey(ref(q.params)) === correct.key, w, '검산기 수식 불일치');
    } else {
      const vals = q.choices.map((c) => c.value);
      ok(vals.every((v) => typeof v === 'number' && isFinite(v) && v > 0), w, '양수 아닌 값 ' + vals);
      for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 4; j++) ok(Math.abs(vals[i] - vals[j]) / Math.max(vals[i], vals[j]) >= q.minGap, w, '너무 가까운 보기 ' + vals[i] + ',' + vals[j]);
      if (ref) {
        const x = ref(q.params);
        ok(Math.abs(x - correct.value) <= 1e-6 * Math.max(1, Math.abs(x)), w, '검산기 ' + x + ' ≠ 정답 ' + correct.value);
        q.choices.forEach((c) => c.correct || ok(Math.abs(c.value - x) / x >= q.minGap, w, '오답이 정답과 같은 값 ' + c.label));
      }
    }
    if (failures.length >= 40) break;
  }
  if (texts.size < 6) console.log('  (주의) ' + t.id + ': 300시드에서 문제 글이 ' + texts.size + '가지뿐');
  // 계산기 가이드
  const probe = G.generate(t.id, 1);
  if (probe.answerValue === null || t.noCalc) continue;
  if (!G.calcGuides[t.id]) {
    fail(t.id, '계산기 가이드 없음(계산할 게 없으면 noCalc: true)');
    continue;
  }
  for (let seed = 1; seed <= 600; seed++) {
    const q = G.generate(t.id, seed);
    let steps;
    try {
      steps = G.calcPlan(q);
    } catch (e) {
      fail(t.id + '#' + seed, '가이드 오류 ' + e.message);
      break;
    }
    if (!steps || !steps.length) {
      fail(t.id + '#' + seed, '가이드 비어 있음');
      break;
    }
    calc.resetAll();
    let bad = null;
    steps.forEach((st, i) => {
      if (bad) return;
      if (!st.say || !st.expr) bad = '설명/식 없음';
      st.keys.forEach((k) => calc.press(k));
      if (calc.screen === 'error') bad = '단계 ' + (i + 1) + ' (' + st.expr + ') 계산기 오류';
    });
    if (!bad) {
      const got = calc.res && calc.res.v ? calc.res.v.f : NaN;
      if (!(Math.abs(got - q.answerValue) <= Math.max(1e-9 * Math.abs(q.answerValue), 1e-15))) bad = '가이드 결과 ' + got + ' ≠ ' + q.answerValue;
    }
    if (bad) {
      fail(t.id + '#' + seed, bad);
      break;
    }
  }
}
for (const s of newS) {
  checkPoint('s:' + s.id);
  ok(s.choices.length === 4 && s.answer >= 0 && s.answer < 4, s.id, '보기/정답 형식');
  s.concepts.forEach((c) => ok(!!G.conceptMap[c], s.id, '없는 개념 ' + c));
  for (let seed = 1; seed <= 50; seed++) checkQuestion(G.buildStatic(s.id, seed), 's:' + s.id + '#' + seed);
}
Object.keys(REF).forEach((id) => ok(newT.some((t) => t.id === id), id, '검산기만 있고 템플릿이 없음'));

const per = {};
newT.forEach((t) => (per[t.concept] = (per[t.concept] || 0) + 1));
console.log('묶음 ' + name + ': 새 템플릿 ' + newT.length + '개, 새 이론형 ' + newS.length + '개 ' + JSON.stringify(per));
if (failures.length) {
  console.log('실패 ' + failures.length + '건:');
  failures.forEach((f) => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('✓ 묶음 검사 통과');
