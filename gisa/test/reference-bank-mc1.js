// 독립 검산기: 확장 묶음 mc1 (템플릿 코드를 베끼지 않고 정의·다른 경로로 다시 계산)
'use strict';
const PI = Math.PI;

// 단조증가 함수의 근을 이분법으로
function solve(f, lo, hi) {
  for (let i = 0; i < 200; i++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
// 도체 Z개가 a갈래: 한 갈래(직렬 Z/a개)의 평균 기전력. 도체 1개는 1회전에 pΦ의 자속을 끊는다
const emf = (p, Z, phi, N, a) => (Z / a) * (p * phi) * (N / 60);

module.exports = {
  'mc1-emf-change': (p) => {
    const k = p.E1; // Φ=1, N=1 인 기계의 상수
    return k * (1 * p.kPhi) * (1 * p.kN);
  },
  'mc1-emf-rpm-reverse': (p) => solve((N) => emf(p.p, p.Z, p.phi, N, p.a) - p.E, 0, 1e6),
  'mc1-emf-winding-swap': (p) => {
    const a1 = p.toWave ? p.p : 2;
    const a2 = p.toWave ? 2 : p.p;
    const perConductor = p.E1 / (1000 / a1); // 도체 1000개 가정
    return perConductor * (1000 / a2);
  },
  'mc1-shunt-gen-emf': (p) => {
    // 유기기전력 E 를 가정하고 단자 마디의 전류 평형이 맞을 때까지
    const load = (p.V * p.V) / (p.PkW * 1000);
    const terminal = (E) => E / p.Ra / (1 / p.Ra + 1 / p.Rf + 1 / load);
    return solve((E) => terminal(E) - p.V, 0, 1000);
  },
  'mc1-series-gen-emf': (p) => {
    const load = p.V / p.I;
    return solve((E) => (E - p.eb) / (p.Ra + p.Rs + load) - p.I, 0, 2000);
  },
  'mc1-gen-regulation': (p) => {
    const E = p.Vn + p.In * p.Ra;
    const V0 = E - 0 * p.Ra;
    const Vfull = E - p.In * p.Ra;
    return (100 * V0) / Vfull - 100;
  },
  'mc1-gen-noload-reverse': (p) => {
    if (p.askNoload) return solve((v0) => ((v0 - p.x) / p.x) * 100 - p.eps, 0, 5000);
    return solve((vn) => -(((p.x - vn) / vn) * 100 - p.eps), 1, 5000);
  },
  'mc1-emf-per-conductor': (p) => {
    // 1회전 동안 원통 면적을 쓸어 끊는 자속 / 1회전 시간
    const flux = p.B * (PI * p.D * p.l);
    return flux / (60 / p.N);
  },
  'mc1-commutator-voltage': (p) => p.E / (p.K / p.p),
  'mc1-armature-at': (p) => {
    // 극 간격(전기각 180°)에 고르게 퍼진 도체를 0.01° 씩 세어 감자/교차 범위로 나눈다
    const perPole = ((p.Z / p.p) * (p.Ia / p.a)) / 2;
    let demag = 0;
    let cross = 0;
    const M = 18000;
    for (let i = 0; i < M; i++) {
      const th = ((i + 0.5) * 180) / M;
      if (th < p.alpha || th > 180 - p.alpha) demag += perPole / M;
      else cross += perPole / M;
    }
    const v = p.demag ? demag : cross;
    return Math.round(v * 1e6) / 1e6;
  },
  'mc1-motor-torque-z': (p) => {
    const N = 1234;
    return (emf(p.p, p.Z, p.phi, N, p.a) * p.Ia) / ((N / 60) * 2 * PI);
  },
  'mc1-motor-torque-emf': (p) => {
    const Pm = p.V * p.Ia - p.Ia * p.Ia * p.Ra;
    return Pm / ((p.N / 60) * 2 * PI);
  },
  'mc1-motor-torque-change': (p) => {
    const flux = (I) => (p.series ? I : 1);
    const T = (I) => flux(I) * I;
    if (p.askT) return T(p.k) / T(1);
    return solve((I) => T(I) - p.k, 0, 100);
  },
  'mc1-motor-series-speed': (p) => {
    const K = (p.V - p.I1 * p.R) / (p.I1 * p.N1); // E = K·I·N
    return (p.V - p.I2 * p.R) / (K * p.I2);
  },
  'mc1-motor-speed-reg': (p) => {
    const K = (p.V - p.Ia * p.Ra) / p.Nn;
    const N0 = p.V / K;
    return ((N0 - p.Nn) * 100) / p.Nn;
  },
  'mc1-motor-start-res': (p) => solve((R) => p.k * p.In - p.V / (p.Ra + R), 0, 1000),
  'mc1-motor-speed-ratio': (p) => {
    const N = (V, F) => V / F;
    return N(220 * p.a, 0.05 * p.b) / N(220, 0.05);
  },
  'mc1-motor-power-torque': (p) => {
    const F = p.Tq * (p.kg ? 9.8 : 1); // 반지름 1 m 에서의 힘
    const speed = 2 * PI * 1 * (p.N / 60);
    return (F * speed) / 1000;
  },
  'mc1-dc-efficiency': (p) => {
    const inp = p.motor ? p.P : p.P + p.L;
    const out = inp - p.L;
    return (100 * out) / inp;
  },
};
