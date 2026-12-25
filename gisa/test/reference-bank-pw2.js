// 독립 검산기: 확장 묶음 pw2 (템플릿 코드를 베끼지 않고 정의·다른 경로로 다시 계산)
'use strict';
const SQ3 = Math.sqrt(3);

// 이분법: f(x) = 0 (구간 양 끝의 부호가 달라야 함)
function solve(f, lo, hi) {
  let flo = f(lo);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if (fm > 0 === flo > 0) {
      lo = mid;
      flo = fm;
    } else hi = mid;
  }
  return (lo + hi) / 2;
}
// 접속점 경계조건: e + er = vt,  (e − er)/Z1 = vt·Y (Y = 뒤쪽 어드미턴스)
const junction = (e, Z1, Y) => (2 * e) / (1 + Z1 * Y);
// 수치 적분(중점법)
const integral = (f, a, b) => {
  const N = 4000;
  let s = 0;
  for (let i = 0; i < N; i++) s += f(a + ((i + 0.5) * (b - a)) / N);
  return (s * (b - a)) / N;
};
// 3상 선로 손실: 선전류를 피상전력에서 구해 세 선을 더한다 (단위 W, V, Ω)
const loss3 = (P, V, pf, R) => {
  const I = P / pf / SQ3 / V;
  return [I, I, I].reduce((s, i) => s + i * i * R, 0);
};
// 포물선 전선 모양에서 이도: 지지점 반력(연직)과 모멘트 평형 → T·D = (WS/2)(S/2) − (WS/2)(S/4)
const sagOf = (W, S, T) => (((W * S) / 2) * (S / 2) - W * (S / 2) * (S / 4)) / T;

module.exports = {
  // ── 서지 ──
  // 단위길이당 L, C: 진행속도 v = 1/√(LC), 특성임피던스 = L·v
  'pw2-surge-z': (p) => p.L * 1e-3 * (1 / Math.sqrt(p.L * 1e-3 * p.C * 1e-6)),
  'pw2-surge-z2': (p) => solve((z) => junction(p.e, p.Z1, 1 / z) - p.et, 1, 1e6),
  'pw2-surge-current': (p) => (junction(p.e, p.Z1, 1 / p.Z2) / p.Z2) * 1000,
  'pw2-surge-branch': (p) => {
    let Y = 0;
    for (let i = 0; i < p.k; i++) Y += 1 / p.Z;
    return junction(p.e, p.Z1, Y);
  },
  'pw2-surge-which': (p) => {
    // 실제 값(개방·단락은 극한 임피던스)을 넣어 접속점 전압비를 계산하고 구간으로 분류
    const z = p.kind === 0 ? 1e-9 : p.kind === 4 ? 1e15 : p.Z2;
    const x = junction(1, p.Z1, 1 / z);
    const code = x < 1e-6 ? 1 : x > 2 - 1e-6 ? 5 : Math.abs(x - 1) < 1e-9 ? 3 : x < 1 ? 2 : 4;
    return () => code;
  },
  // 피뢰기 전압 Va 에서: 입사 + 반사 = Va, 선로 전류 (e − er)/Z = i
  'pw2-surge-arrester': (p) => {
    const er = p.Va - p.e;
    return (p.e - er) / p.Z;
  },
  'pw2-surge-margin': (p) => (p.B / p.Va - 1) * 100,

  // ── 손실 ──
  'pw2-loss-rate': (p) => (loss3(p.P * 1000, p.V * 1000, p.pf, p.R) / (p.P * 1000)) * 100,
  'pw2-loss-maxp': (p) => solve((P) => loss3(P * 1000, p.V * 1000, p.pf, p.R) / (P * 1000) - p.k / 100, 1e-3, 1e8),
  'pw2-loss-cap': (p) => {
    const rate = (P, V) => loss3(P * 1000, V * 1000, 1, 1) / (P * 1000);
    return solve((P) => rate(P, p.V2) - rate(p.P1, p.V1), 1e-3, 1e8);
  },
  'pw2-loss-area': (p) => {
    const base = loss3(1e6, 1000, p.a, 1); // 단면적 1일 때 저항 1
    return solve((A) => loss3(1e6, p.k * 1000, p.b, 1 / A) - base, 1e-6, 1e6);
  },
  'pw2-loss-pfc': (p) => {
    // 손실이 Pl 이 되는 저항을 잡고 역률만 바꿔 다시 계산
    const unit = loss3(1e6, 22900, p.a, 1);
    const R = (p.Pl * 1000) / unit;
    return (loss3(1e6, 22900, p.a, R) - loss3(1e6, 22900, p.b, R)) / 1000;
  },
  'pw2-loss-wire': (p) => {
    const R = ((1 / 55) * (p.len * 1000)) / p.A;
    const drop = p.I * R; // 한 선 전압강하
    return (3 * drop * p.I) / 1000;
  },
  'pw2-loss-factor': (p) => {
    // H = F·(α + (1−α)F) 로 묶어 시간별 합산
    let sum = 0;
    for (let h = 0; h < 24; h++) sum += p.Pm * p.Fl * (p.al + (1 - p.al) * p.Fl);
    return sum;
  },
  'pw2-loss-uniform': (p) => {
    const uni = integral((x) => (1 - x) * (1 - x), 0, 1); // 전류 I(1−x)
    const end = integral(() => 1, 0, 1);
    return p.toU ? (p.X * uni) / end : (p.X * end) / uni;
  },

  // ── 이도 ──
  'pw2-sag-safety': (p) => sagOf(p.W, p.S, p.Tb / p.sf),
  'pw2-sag-wind': (p) => sagOf(Math.hypot(p.Wc + p.Wi, p.Ww), p.S, p.T),
  'pw2-sag-height': (p) => {
    const D = sagOf(p.W, p.S, p.T);
    return integral((x) => p.H - 4 * D * (x / p.S) * (1 - x / p.S), 0, p.S) / p.S;
  },
  'pw2-sag-ratio': (p) => {
    const d0 = sagOf(1, 100, 1000);
    if (p.askT) return solve((T) => sagOf(p.c, 100 * p.a, T) - d0, 1, 1e7) / 1000;
    return sagOf(p.c, 100 * p.a, 1000 * p.b) / d0;
  },
  'pw2-sag-drop': (p) => {
    const len = (S, D) => S + (8 * D * D) / (3 * S);
    return solve((D2) => len(p.k * p.S, D2) - p.k * len(p.S, p.D), 1e-6, 1000);
  },
  'pw2-sag-from-len': (p) => solve((D) => (8 * D * D) / (3 * p.S) - p.dL, 1e-6, 1000),
};
