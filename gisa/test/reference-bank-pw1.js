// 독립 검산기: 확장 묶음 pw1 (템플릿 코드를 베끼지 않고 정의·다른 경로로 다시 계산)
'use strict';

// 1시간(또는 n등분) 단위로 펼쳐서 평균·최대를 직접 센다
const hourly = (hs, vals) => [].concat(...hs.map((h, i) => Array(h).fill(vals[i])));
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const peakSum = (loads) => loads.reduce((s, l) => s + l[0] / (100 / l[1]), 0);
// 복소수
const C = (re, im) => ({ re, im: im || 0 });
const add = (a, b) => C(a.re + b.re, a.im + b.im);
const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
const mag = (a) => Math.hypot(a.re, a.im);
// 지상 부하 하나의 복소전력 (유효 P, 역률 pf)
const load = (P, pf) => C(P, (P / pf) * Math.sqrt(1 - pf * pf));
// 단조 함수의 해를 이분법으로
function solve(f, lo, hi) {
  const up = f(hi) > f(lo);
  for (let i = 0; i < 200; i++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0 === up) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
// 3상 정확 전압강하의 선형 근사(종방향 성분): 상 전류 페이저 × 임피던스의 실수부
function dropLine3(Pkw, VkV, R, X, pf) {
  const V = VkV * 1000;
  const S = load(Pkw * 1000, pf);
  const E = C(V / Math.sqrt(3), 0);
  const I = div(C(S.re / 3, -S.im / 3), E); // I = conj(S/3) / E
  return Math.sqrt(3) * mul(I, C(R, X)).re;
}

module.exports = {
  // 수용률·부등률·부하율
  'pw1-demand-diversity': (p) => solve((k) => k * p.M - peakSum(p.loads), 0.01, 100),
  'pw1-demand-cap-reverse': (p) => solve((x) => (x * p.d) / 100 / p.k / p.pf - p.Sn, 0, 1e7),
  'pw1-demand-curve-lf': (p) => {
    const h = hourly(p.hs, p.P);
    return (100 * avg(h)) / Math.max(...h);
  },
  'pw1-demand-energy': (p) => {
    const peak = peakSum([[p.Pi, p.d]]) / p.k;
    let W = 0;
    for (let h = 0; h < 30 * 24; h++) W += peak / (100 / p.f);
    return Math.round(W * 1e6) / 1e6;
  },
  'pw1-demand-loss-factor': (p) => {
    const F = p.Fl / 100;
    return F * F + p.a * F * (1 - F);
  },
  'pw1-demand-loss-profile': (p) => {
    const h = hourly([p.t, 24 - p.t], [p.I1, p.I2]);
    return avg(h.map((i) => i * i)) / Math.max(...h) ** 2;
  },
  'pw1-demand-peak-cut': (p) => {
    const W = ((p.P1 * p.a) / 100) * 24;
    return p.P1 - W / 24 / (p.b / 100);
  },
  'pw1-demand-tr-select': (p) => {
    const need = peakSum(p.loads) / p.k / p.pf;
    return Math.min(...p.STD.filter((s) => s >= need));
  },

  // 전압강하
  'pw1-vdrop-multi': (p) => {
    // 부하 전류를 하나씩 따로 흘려 보고 중첩
    const viaA = p.Ia * (p.r1 + p.r1);
    const viaB = p.Ib * (p.r1 + p.r2 + p.r2 + p.r1);
    return p.ask === 'V' ? p.Vs - viaA - viaB : viaA + viaB;
  },
  'pw1-vdrop-two-end': (p) => {
    // A에서 나오는 전류 x로 두고, 구간별 강하의 합(A→B 전위차)이 0 이 되는 x
    const drop = (x) => x * p.d1 + (x - p.I1) * (p.d2 - p.d1) + (x - p.I1 - p.I2) * (p.L - p.d2);
    return solve(drop, 0, p.I1 + p.I2);
  },
  'pw1-vdrop-uniform': (p) => {
    const N = 100000;
    let e = 0;
    for (let i = 0; i < N; i++) e += 2 * (p.R / N) * (p.I * (1 - (i + 0.5) / N));
    e = Math.round(e * 1e6) / 1e6;
    return p.ask === 'V' ? p.Vs - e : e;
  },
  'pw1-vdrop-power': (p) => dropLine3(p.P, p.Vk, p.R, p.X, p.pf),
  'pw1-vdrop-max-power': (p) => solve((P) => dropLine3(P, p.Vk, p.R, p.X, p.pf) - (p.Vk * 1000 * p.eps) / 100, 0, 1e7),
  'pw1-vdrop-times': (p) => {
    const e1 = dropLine3(100, 1, 1, 1, 0.8);
    const e2 = dropLine3(100, p.k, 1, 1, 0.8);
    const v = p.mode === 'V' ? e2 / e1 : e2 / (p.k * 1000) / (e1 / 1000);
    return Math.round(v * 1e10) / 1e10;
  },
  'pw1-vdrop-regulation': (p) => {
    const Vr = solve((v) => (100 * (p.Vs - v)) / v - p.eps, p.Vs / 2, p.Vs);
    return Math.round((p.V0 / Vr - 1) * 100 * 1e8) / 1e8;
  },

  // 역률 개선
  'pw1-pfc-after': (p) => {
    const S = add(load(p.P, p.a), C(0, -p.Qc));
    return 100 * Math.cos(Math.atan2(S.im, S.re));
  },
  'pw1-pfc-spare': (p) => solve((dP) => (p.Sn * p.a + dP) / p.b - p.Sn, 0, p.Sn),
  'pw1-pfc-cap-uf': (p) => {
    const w = 2 * Math.PI * p.f;
    const total = (uF) => {
      const vc = p.conn === 'D' ? p.V : p.V / Math.sqrt(3);
      const Ic = vc * w * uF * 1e-6;
      return (3 * vc * Ic) / 1000;
    };
    return solve((uF) => total(uF) - p.Qk, 0, 1e7);
  },
  'pw1-pfc-reactor': (p) => {
    const XC = 1000 ** 2 / (p.Qc * 1000); // 1000 V 기준 콘덴서 리액턴스
    const XL = solve((x) => p.h * x - XC / p.h, 0, XC);
    const I = 1000 / XC;
    return (I * I * XL) / 1000;
  },
  'pw1-pfc-volt-freq': (p) => {
    const C0 = (p.Q1 * 1000) / (2 * Math.PI * p.f1 * p.V1 ** 2);
    return (2 * Math.PI * p.f2 * C0 * p.V2 ** 2) / 1000;
  },
  'pw1-pfc-combined': (p) => {
    const S = add(load(p.P1, p.a), load(p.P2, p.b));
    return (100 * S.re) / mag(S);
  },
};
