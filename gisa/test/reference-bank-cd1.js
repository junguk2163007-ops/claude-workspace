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
};
