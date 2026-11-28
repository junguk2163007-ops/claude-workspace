// 그날의 "오늘의 전기" 개념과 뉴스 검색어를 알려 준다.  사용: node tools/today-pick.js [YYYY-MM-DD]
// (날짜를 안 쓰면 한국 시간 오늘). 매일 소식을 찾아 올리는 루틴이 이 출력으로 무엇을 검색할지 정한다.
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FILES = require('../files');
globalThis.GISA = {};
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
[...FILES.engine, ...FILES.content].forEach((f) => require(path.join(ROOT, f)));
['app/kigeum-freq.js', 'app/today.js', 'app/today-auto.js'].forEach((f) => require(path.join(ROOT, f)));
const G = globalThis.GISA;

// 개념 → 뉴스 검색어(한국어). 없는 개념은 개념 이름 + 전기설비 로 찾는다.
const KEYWORDS = {
  'pw-relay': ['보호계전기 오동작', '변전소 보호계전기 신기술'],
  'pw-pctz': ['%임피던스 단락전류', '수변전설비 단락용량'],
  'pw-breaker': ['차단기 사고 수변전', '진공차단기 신제품'],
  'pw-neutral': ['중성점 접지 방식 배전', '지락사고 배전선로'],
  'pw-pfc': ['역률 개선 콘덴서 전기요금', '무효전력 조상설비'],
  'pw-surge': ['피뢰기 낙뢰 변전소', '서지 보호 SPD'],
  'mc-tr-ratio': ['변압기 사고 변전소', '변압기 효율 기준 고효율'],
  'cd-earth': ['접지 감전 사고 전기안전', '접지저항 기준'],
  'cd-lightning': ['낙뢰 피해 전기설비', '피뢰설비 기준'],
  'mc-tr-eff': ['변압기 효율 손실 에너지', '고효율 변압기 기준'],
  'mc-tr-parallel': ['변압기 병렬운전', '변전소 변압기 증설'],
  'mc-tr-reg': ['전압변동률 변압기', '배전 전압 강하'],
  'cd-overcurrent': ['과전류 차단기 화재 전기', '배선차단기 누전차단기 안전'],
  'cd-pe': ['보호접지 등전위 본딩', '전기안전 접지 기준 개정'],
};

const date = process.argv[2] || G.today.kstToday();
if (!G.today.isDateStr(date)) {
  console.error('날짜는 YYYY-MM-DD 로 써 줘.');
  process.exit(1);
}
const p = G.todayAuto.pick(date);
const c = G.conceptMap[p.cid] || {};
const name = (c.name || p.cid);
console.log(JSON.stringify({ date, label: G.today.label(date), subject: p.subject, conceptId: p.cid, concept: name, keywords: KEYWORDS[p.cid] || [name + ' 전기설비', name + ' 전기 소식'] }, null, 2));
