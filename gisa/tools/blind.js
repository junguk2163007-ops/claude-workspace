// 정답·해설을 가린 검산용 문제 뽑기와 채점.
//   node tools/blind.js dump <묶음이름> <출력.txt>        문제와 보기만(1~4) 출력
//   node tools/blind.js grade <묶음이름> <답.json>        답 = {"<문제키>": 보기번호1~4 또는 0(풀 수 없음·정답 여러 개)}
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const FILES = require(path.join(ROOT, 'files.js'));
const [mode, name, file] = process.argv.slice(2);
const isBank = (f) => /\/bank-[a-z0-9]+\.js$/.test(f);
const all = [...FILES.engine, ...FILES.content, ...FILES.logic];
all.filter((f) => !isBank(f)).forEach((f) => require(path.join(ROOT, f)));
const G = globalThis.GISA;
const oldT = new Set(G.templateList.map((t) => t.id));
const oldS = new Set(G.staticBank.map((s) => s.id));
all.filter((f) => f.endsWith('/bank-' + name + '.js')).forEach((f) => require(path.join(ROOT, f)));

// 템플릿마다 시드 3개: 문장 모양(숫자를 뺀 글)이 다른 것부터 골라 갈래를 고루 본다
function seedsFor(id) {
  const picked = [];
  const shapes = new Set();
  for (let s = 11; s <= 400 && picked.length < 3; s++) {
    const shape = G.generate(id, s).text.replace(/[\d.,]+/g, '#');
    if (!shapes.has(shape)) {
      shapes.add(shape);
      picked.push(s);
    }
  }
  for (let s = 1001; picked.length < 3; s += 37) picked.push(s);
  return picked;
}
const questions = [];
G.templateList.filter((t) => !oldT.has(t.id)).forEach((t) => seedsFor(t.id).forEach((s) => questions.push(G.generate(t.id, s))));
G.staticBank.filter((s) => !oldS.has(s.id)).forEach((s) => questions.push(G.buildStatic(s.id, 7)));

if (mode === 'dump') {
  const out = questions.map((q) => '[' + q.key + '] (' + G.conceptMap[q.conceptId].name + ')\n' + q.text + (q.svg ? '\n(그림 SVG) ' + q.svg.replace(/\s+/g, ' ') : '') + '\n' + q.choices.map((c, i) => '  ' + (i + 1) + ') ' + c.label).join('\n'));
  fs.writeFileSync(file, out.join('\n\n') + '\n');
  console.log(questions.length + '문제 → ' + file);
} else if (mode === 'grade') {
  const ans = JSON.parse(fs.readFileSync(file, 'utf8'));
  let right = 0;
  const bad = [];
  questions.forEach((q) => {
    const a = ans[q.key];
    if (a === q.answerIndex + 1) right++;
    else bad.push(q.key + ' 푼 사람=' + (a === undefined ? '없음' : a) + ' 앱 정답=' + (q.answerIndex + 1) + '\n    ' + q.text + '\n    ' + q.choices.map((c, i) => i + 1 + ') ' + c.label).join('  '));
  });
  console.log(name + ': ' + questions.length + '문제 중 일치 ' + right + ', 불일치·미응답 ' + bad.length);
  bad.forEach((b) => console.log('  ✗ ' + b));
} else throw new Error('dump | grade');
