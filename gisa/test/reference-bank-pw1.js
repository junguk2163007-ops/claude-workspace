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

  // ── 발전 ──
  // 총 수두 = 단위 무게당 에너지(위치 + 압력일 + 운동)
  'pw1-gen-total-head': (p) => {
    const m = 1; // 1 kg
    const g = 9.8;
    const E = m * g * p.z + (p.p * 1000) * (m / 1000) + 0.5 * m * p.v * p.v;
    return E / (m * g);
  },
  'pw1-gen-jet': (p) => (p.mode === 'v' ? p.Cv * solve((v) => 0.5 * v * v - 9.8 * p.H, 0, 1000) : solve((H) => p.Cv * p.Cv * 2 * 9.8 * H - p.v * p.v, 0, 1e5)),
  'pw1-gen-inflow': (p) => {
    const water = p.A * 1000 * 1000 * (p.R * 0.001) * p.k;
    let sec = 0;
    for (let d = 0; d < 365; d++) sec += 86400;
    return water / sec;
  },
  'pw1-gen-pump-energy': (p) => {
    const J = 1000 * p.V * 9.8 * p.H;
    return J / p.eta / 3.6e6;
  },
  'pw1-gen-pumped-cycle': (p) => {
    const m = 1000;
    const inE = (m * 9.8 * (p.H + p.h)) / (p.ep / 100);
    const outE = m * 9.8 * (p.H - p.h) * (p.eg / 100);
    return (outE / inE) * 100;
  },
  'pw1-gen-flow-reverse': (p) => solve((Q) => 1000 * Q * 9.8 * p.H * p.et * p.eg - p.P * 1000, 0, 1e5),
  'pw1-gen-annual-energy': (p) => {
    const Pw = 1000 * p.Qv * 9.8 * p.H * p.eta; // W
    let Wh = 0;
    for (let d = 0; d < 365; d++) Wh += Pw * 24 * (p.cf / 100);
    return Math.round((Wh / 1e6) * 1e6) / 1e6;
  },
  'pw1-gen-fuel': (p) => {
    const outKcal = p.P * 1000 * p.t * 860;
    return solve((tons) => tons * 1000 * p.Hf * (p.eta / 100) - outKcal, 0, 1e7);
  },
  'pw1-gen-unit-fuel': (p) => solve((kg) => ((((kg * p.Hf * p.eb) / 100) * p.et) / 100) * (p.eg / 100) - 860, 0, 10),
  'pw1-gen-nuclear': (p) => {
    const c = 3e8; // 문제에서 준 값
    const J = (p.m / 1000) * c * c;
    return Math.round((((J * p.eta) / 100 / 1000 / 3600) * 1e3)) / 1e3;
  },
  'pw1-gen-specific-speed': (p) => {
    // 낙차 1 m · 출력 1 kW 로 상사 축소했을 때의 회전수
    const n1 = p.N / Math.sqrt(p.H);
    const P1 = p.P / Math.pow(p.H, 1.5);
    return n1 * Math.sqrt(P1);
  },
  'pw1-gen-head-change': (p) => {
    const v = Math.sqrt(p.H2) / Math.sqrt(p.H1); // 분출속도 비
    if (p.what === 'P') return p.a * v * (p.H2 / p.H1);
    return p.a * v;
  },

  // ── 중성점 접지 ──
  'pw1-neutral-residual': (p) => {
    const E = (p.Vk * 1000) / Math.sqrt(3);
    const ph = (deg) => C(E * Math.cos((deg * Math.PI) / 180), E * Math.sin((deg * Math.PI) / 180));
    const Es = [ph(0), ph(-120), ph(120)];
    const Cs = [p.Ca, p.Cb, p.Cc];
    let s = C(0, 0);
    Es.forEach((e, i) => (s = add(s, mul(e, C(Cs[i])))));
    return mag(div(s, C(p.Ca + p.Cb + p.Cc)));
  },
  'pw1-neutral-petersen-tr': (p) => {
    const w = 2 * Math.PI * p.f;
    // 영상 등가: 리액터(3X) + 변압기 1상(x_t) 과 1선 대지 C 의 병렬 서셉턴스 합 = 0
    return solve((X) => w * p.C * 1e-6 - 1 / (3 * X + p.Xt), 1e-6, 1e6);
  },
  'pw1-neutral-compensation': (p) => {
    const Ic = p.i * p.L;
    return Math.round(solve((P) => Ic * (1 + P / 100) - p.IL, -50, 100) * 1e8) / 1e8;
  },
  'pw1-neutral-overcomp-l': (p) => {
    const w = 2 * Math.PI * p.f;
    const E = 1000;
    const Ic = 3 * w * p.C * 1e-6 * E;
    return solve((L) => E / (w * L) - Ic * (1 + p.Pc / 100), 1e-6, 1e5);
  },
  'pw1-neutral-resistance': (p) => {
    const a = (-120 * Math.PI) / 180;
    const Vll = mag(add(C(1), C(-Math.cos(a), -Math.sin(a)))); // 상전압 1일 때 선간전압
    const E = (p.Vk * 1000) / Vll;
    return p.mode === 'R' ? E / p.I : E / p.Rn;
  },
  'pw1-neutral-c-reverse': (p) => {
    const w = 2 * Math.PI * p.f;
    const E = (p.Vk * 1000) / Math.sqrt(3);
    // a상 지락: 건전상 대지전압(선간전압 페이저)이 각 C 에 걸려 흐르는 전류의 합
    const a = C(-0.5, -Math.sqrt(3) / 2);
    const a2 = C(-0.5, Math.sqrt(3) / 2);
    const Ig = (uF) => mag(mul(C(0, w * uF * 1e-6 * E), add(add(a, C(-1)), add(a2, C(-1)))));
    return solve((x) => Ig(x) - p.Ig, 0, 1000);
  },
  'pw1-neutral-ig-times': (p) => {
    const Ig = (len, V, f) => 3 * 2 * Math.PI * f * (0.01 * len * 1e-6) * (V / Math.sqrt(3));
    return Math.round((Ig(100 * p.a, 6600 * p.b, p.f2) / Ig(100, 6600, p.f1)) * 1e10) / 1e10;
  },

  // ── 보호계전기 ──
  'pw1-relay-distance-z': (p) => {
    const I1 = 1000;
    const V = p.Z1 * I1;
    return (V * 110) / p.V1 / ((I1 * 5) / p.I1);
  },
  'pw1-relay-ct-select': (p) => {
    const need = ((p.kVA * 1000) / (p.Vk * 1000) / Math.sqrt(3)) * p.k;
    return p.STD.filter((s) => s >= need)[0];
  },
  'pw1-relay-ocr-reverse': (p) => solve((kW) => (((kW * 1000) / (Math.sqrt(3) * p.Vk * 1000 * p.pf)) * 5) / p.I1 - p.tap, 0, 1e7),
  'pw1-relay-diff': (p) => Math.round(Math.abs((p.I1 * 5) / p.a - (p.I2 * 5) / p.b) * 1e9) / 1e9,
  'pw1-relay-ct-delta': (p) => {
    const Im = ((p.MVA * 1e6) / 3 / ((p.Vk * 1000) / Math.sqrt(3)) / p.a) * 5;
    const ph = (deg) => C(Im * Math.cos((deg * Math.PI) / 180), Im * Math.sin((deg * Math.PI) / 180));
    return mag(add(ph(0), mul(ph(-120), C(-1)))); // Δ 접속의 선전류 = 두 상전류의 차
  },
  'pw1-relay-ct-cross': (p) => {
    const a = C(1, 0);
    const c = C(-0.5, Math.sqrt(3) / 2);
    const k = mag(add(a, p.conn === 'cross' ? mul(c, C(-1)) : c));
    return solve((I) => (k * I * 5) / p.a - p.Am, 0, 1e5);
  },
  'pw1-relay-metering': (p) => {
    // 2차 값(110 V, 5 A 기준)에서 1차 전압·전류를 복원
    const I2 = p.W / (Math.sqrt(3) * 110);
    return (Math.sqrt(3) * ((110 * p.V1) / 110) * ((I2 * p.I1) / 5)) / 1000;
  },

  // 세 선 전류 페이저(영상분은 같은 위상)가 각각 통신선에 유도하는 전압의 합
  'pw1-neutral-induced': (p) => {
    const w = 2 * Math.PI * p.f;
    let E = C(0, 0);
    for (let k = 0; k < 3; k++) for (let km = 0; km < p.l; km++) E = add(E, mul(C(0, w * p.M * 1e-3), C(p.I0)));
    return mag(E);
  },
};
