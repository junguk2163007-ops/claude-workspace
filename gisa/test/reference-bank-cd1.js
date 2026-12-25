// 독립 검산기: 확장 묶음 cd1
// 템플릿의 표를 쓰지 않고 공식 전문 조항을 보고 조건 판정(if 순서)으로 다시 옮겨 적었다.
'use strict';
const near = (x) => Math.round(x * 1000) / 1000;
const near2 = (x) => Math.round(x * 100) / 100;

// 표 132-1: 전로 종류 → 만분율 배수(정수로 계산), 하한(V)
const lineRule = (key) => {
  if (key === 'le7') return { pct: 150, min: 0 };
  if (key === 'multi') return { pct: 92, min: 0 };
  if (key === 'mid') return { pct: 125, min: 10500 };
  if (key === 'unearthed') return { pct: 125, min: 0 };
  if (key === 'earthed') return { pct: 110, min: 75000 };
  if (key === 'direct') return { pct: 72, min: 0 };
  if (key === 'station') return { pct: 64, min: 0 };
  throw new Error('모르는 전로 ' + key);
};
// 볼트 정수 단위로 시험전압 구하기
const lineTest = (V, key) => {
  const c = lineRule(key);
  return Math.max((Math.round(V * 1000) * c.pct) / 100, c.min);
};

// 표 135-1: 접지 방식과 전압 범위를 다시 판정
const trTest = (V, key) => {
  const solid = key === 'direct-solid';
  const direct = key.startsWith('direct');
  const multi = key.endsWith('multi');
  let pct;
  let min = 0;
  if (direct) pct = solid && V > 170 ? 64 : 72;
  else if (key === 'earthed') [pct, min] = [110, 75000];
  else if (multi && V <= 25) [pct, min] = [92, V <= 7 ? 500 : 0];
  else if (V > 60) pct = 125;
  else if (V > 7) [pct, min] = [125, 10500];
  else [pct, min] = [150, 500];
  return Math.max((Math.round(V * 1000) * pct) / 100, min) / 1000;
};

const neutralNum = (t) => {
  if (t === 0) return 150; // 차단 장치 없음
  if (t <= 1) return 600;
  if (t <= 2) return 300;
  return 150;
};

module.exports = {
  'cd1-volt-count': (p) =>
    p.items.filter((s) => {
      const [cur, txt] = s.split(':');
      const volt = Math.round(Number(txt) * 1000);
      const lowTop = cur === 'DC' ? 1500 : 1000;
      let k = 0;
      if (volt > lowTop) k = 1;
      if (volt > 7000) k = 2;
      return k === p.target;
    }).length,

  // 정방향 규칙을 이분법으로 거꾸로 푼다
  'cd1-insul-rev': (p) => {
    let lo = 0;
    let hi = 2000;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      const c = lineRule(p.key);
      if (Math.max((mid * c.pct) / 100, c.min / 1000) < p.test) lo = mid;
      else hi = mid;
    }
    return near(hi);
  },

  'cd1-insul-dc': (p) => near((lineTest(p.V, p.key) * 2) / 1000),
  'cd1-tr-test': (p) => near(trTest(p.V, p.key)),
  'cd1-rot-dc': (p) => {
    const volt = Math.round(p.V * 1000);
    const ac = volt <= 7000 ? Math.max((volt * 3) / 2, 500) : Math.max((volt * 5) / 4, 10500);
    return near((ac * 8) / 5 / 1000);
  },

  // 허용 전압(150/300/600 V)을 지락전류로 나눈다(옴의 법칙)
  'cd1-neutral-r': (p) => near2(neutralNum(p.t) / p.Ig),
  'cd1-neutral-ig': (p) => near2(neutralNum(p.t) / p.R),
  // 지락전류를 임의로 정해 두 저항을 실제로 구해 비를 낸다
  'cd1-neutral-ratio': (p) => {
    const I = 7;
    const before = neutralNum(p.from === 'none' ? 0 : p.t1) / I;
    const after = neutralNum(p.to === 'none' ? 0 : p.t2) / (I * p.k);
    return after / before;
  },
  'cd1-tov': (p) => (p.t > 5 ? p.U0 + 250 : p.U0 + 1200),

  // S² k² = I² t 를 이분법으로 푼다(열적 균형)
  'cd1-pe-calc': (p) => {
    let lo = 0;
    let hi = 1e5;
    for (let i = 0; i < 200; i++) {
      const s = (lo + hi) / 2;
      if (p.k * s * (p.k * s) < p.I * p.I * p.t) lo = s;
      else hi = s;
    }
    return hi;
  },
  'cd1-pe-diff': (p) => {
    let same = p.S;
    if (p.S > 35) same = p.S * 0.5;
    else if (p.S > 16) same = 16;
    return (same * p.k1) / p.k2;
  },
  'cd1-wire-tension': (p) => {
    const tenfold = p.key.startsWith('cu') ? 22 : 25;
    return (p.B * 10) / tenfold;
  },
  // 연직 무게와 수평 풍압력의 벡터 합
  'cd1-wire-load': (p) => Math.hypot(p.w, (p.temp === 'min' ? 372 : 745) * (p.d * 1e-3)),
  // 지름 방향으로 잘게 나눈 띠(폭 0.001 mm)마다 풍압을 더한다
  'cd1-wind-span': (p) => {
    let pa;
    let dia = p.d;
    if (p.key.endsWith('hot')) pa = 745;
    else if (p.key === 'snow-cold') {
      pa = 372;
      dia = p.d + 2 * 6;
    } else pa = 745 * 0.5;
    const um = Math.round(dia * 1000);
    return pa * (um / 1e6) * p.S;
  },
  // 지지물을 하나씩 세워 가며 끝까지 덮는 개수를 센다
  'cd1-span-count': (p) => {
    const table = p.sec ? { a: 100, b: 150, t: 400 } : { a: 150, b: 250, t: 600 };
    let poles = 1;
    let covered = 0;
    while (covered < p.L) {
      covered += table[p.kind];
      poles++;
    }
    return poles;
  },
  'cd1-span-cut': (p) => {
    let cut = 0;
    const limit = p.kind === 'a' ? 100 : p.kind === 'b' ? 150 : 400;
    while (p.L - cut > limit) cut++;
    return cut;
  },
  // 가닥을 하나씩 늘려 가며 수평 성분 기준으로 안전율 2.5가 되는지 확인
  'cd1-guy-strands': (p) => {
    const theta = Math.atan2(p.h, p.a); // 지면과 지지선의 각
    let k = 3;
    while ((k * p.B * Math.cos(theta)) / p.P < 2.5 - 1e-9) k++;
    return k;
  },
};
