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

Object.assign(module.exports, {
  'mc1-reg-leadlag': (p) => {
    // 1차 근사: 정격전류(1 pu)가 만드는 임피던스 강하 페이저의 단자전압 방향 성분
    const th = Math.acos(p.pf) * (p.lead ? 1 : -1);
    const I = [Math.cos(th), Math.sin(th)];
    return I[0] * p.p - I[1] * p.q;
  },
  'mc1-reg-max': (p) => {
    // ε(θ) 의 도함수가 0 이 되는 각
    const th = solve((t) => -(-p.p * Math.sin(t) + p.q * Math.cos(t)), 0, Math.PI / 2);
    return p.askPf ? Math.cos(th) : p.p * Math.cos(th) + p.q * Math.sin(th);
  },
  'mc1-reg-q-from-z': (p) => {
    const V = 100;
    const I = (p.Pn * 1000) / V;
    const R = p.Ws / (I * I);
    const Z = ((p.z / 100) * V) / I;
    return (100 * I * Math.sqrt(Z * Z - R * R)) / V;
  },
  'mc1-reg-short-test': (p) => {
    const V = 200;
    const I = (p.Pn * 1000) / V;
    const R = p.Ws / (I * I);
    const X = ((p.q / 100) * V) / I;
    const s = Math.sin(Math.acos(p.pf));
    return (100 * (I * R * p.pf + I * X * s)) / V;
  },
  'mc1-reg-primary-voltage': (p) => solve((v1) => ((v1 / p.a - p.V2) / p.V2) * 100 - p.eps, 0, 1e5),
  'mc1-reg-impedance-volt': (p) => {
    const In = 10;
    const Z = p.askZ ? p.x / In : ((p.x / 100) * p.V1) / In;
    return p.askZ ? (100 * In * Z) / p.V1 : In * Z;
  },
  'mc1-reg-short-current': (p) => {
    const In = (p.P * 1000) / p.V1;
    const Z = ((p.z / 100) * p.V1) / In;
    return p.V1 / Z;
  },
  'mc1-ratio-matching': (p) => solve((a) => a * a * p.Z2 - p.Z1, 0, 1000),
  'mc1-ratio-equiv-r': (p) => {
    // 동손 보존: 2차에 1 A가 흐를 때 1차 1/a A
    const I2 = 1;
    const I1 = I2 / p.a;
    const loss = I1 * I1 * p.r1 + I2 * I2 * p.r2;
    return loss / Math.pow(p.to1 ? I1 : I2, 2);
  },
  'mc1-tr-emf': (p) => {
    // e = N dφ/dt 의 실효값을 수치 적분
    const M = 2000;
    let s = 0;
    const phi = p.Bm * (p.A / 10000);
    const w = 2 * PI * p.f;
    for (let i = 0; i < M; i++) {
      const t = ((i + 0.5) / M) / p.f;
      s += Math.pow(p.N * phi * w * Math.cos(w * t), 2);
    }
    const rms = Math.sqrt(s / M);
    return rms * (4.44 / (2 * PI / Math.SQRT2)); // 교재 상수 4.44 로 맞춤
  },
  'mc1-tr-flux-reverse': (p) => solve((mWb) => 4.44 * p.f * p.N * (mWb / 1000) - p.E, 0, 1000),
  'mc1-tr-tap': (p) => {
    if (p.askTap) {
      const V = (p.V2a * p.T1) / 100; // 2차 권수 100 가정한 공급전압
      return solve((t) => -((V * 100) / t - p.V2b), 100, 1e5);
    }
    const supply = (p.V2a * p.T1) / 100;
    return (supply * 100) / p.T2;
  },
  'mc1-eff-max-value': (p) => {
    const eta = (m) => (m * p.Sn * p.pf) / (m * p.Sn * p.pf + p.Pi + m * m * p.Pc);
    let lo = 0.01;
    let hi = 3;
    for (let i = 0; i < 200; i++) {
      const a = lo + (hi - lo) / 3;
      const b = hi - (hi - lo) / 3;
      if (eta(a) < eta(b)) lo = a;
      else hi = b;
    }
    return 100 * eta(lo);
  },
  'mc1-eff-allday': (p) => {
    let out = 0;
    let loss = 0;
    for (let h = 0; h < 24; h++) {
      const m = h < p.h ? p.m : 0;
      out += m * p.Sn;
      loss += p.Pi + m * m * p.Pc;
    }
    return (100 * out) / (out + loss);
  },
  'mc1-eff-two-loads': (p) => {
    // [1 1; 1 1/4] [Pi Pc] = [L1 L2]  크래머
    const det = 1 * 0.25 - 1 * 1;
    const Pi = (p.L1 * 0.25 - 1 * p.L2) / det;
    const Pc = (1 * p.L2 - p.L1 * 1) / det;
    return p.askIron ? Pi : Pc;
  },
  'mc1-eff-loss-ratio': (p) => {
    // 손실/출력 (Pi + x²Pc)/x 의 기울기가 그 부하율에서 0 이 되는 철손을 수치 미분으로
    const Pc = 1000;
    const m = p.num / p.den;
    const h = 1e-5;
    const Pi = solve((c) => {
      const loss = (x) => (c + x * x * Pc) / x;
      return (loss(m - h) - loss(m + h)) / h;
    }, 0, 5000);
    return p.askInv ? Pi / Pc : Pc / Pi;
  },
  'mc1-par-max-load': (p) => {
    const share = (P) => {
      const ya = p.Sa / p.za;
      const yb = p.Sb / p.zb;
      return [(P * ya) / (ya + yb), (P * yb) / (ya + yb)];
    };
    return solve((P) => {
      const [a, b] = share(P);
      return Math.max(a / p.Sa, b / p.Sb) - 1;
    }, 0, 2000);
  },
  'mc1-par-circulating': (p) => {
    const V = (p.EA / p.ZA + p.EB / p.ZB) / (1 / p.ZA + 1 / p.ZB); // 무부하 공통 모선 전압(밀만)
    return (p.EA - V) / p.ZA;
  },
  'mc1-par-share-ratio': (p) => {
    const ya = p.Sa / (p.za / 100);
    const yb = p.Sb / (p.zb / 100);
    const drop = 1000 / (ya + yb);
    return (ya * drop) / (yb * drop);
  },
  'mc1-par-z-reverse': (p) => solve((z) => (z * p.Pb) / p.Sb - (p.za * p.Pa) / p.Sa, 0, 100),
  'mc1-core-split': (p) => {
    const det = p.f1 * p.f2 * p.f2 - p.f2 * p.f1 * p.f1;
    const A = (p.L1 * p.f2 * p.f2 - p.L2 * p.f1 * p.f1) / det;
    const B = (p.f1 * p.L2 - p.f2 * p.L1) / det;
    const v = p.askH ? A * p.f1 : B * p.f1 * p.f1;
    return Math.round(v * 1e6) / 1e6;
  },
  'mc1-core-freq-bconst': (p) => {
    const f = 60;
    const A = p.Ph / f;
    const B = p.Pe / (f * f);
    const g = f * p.k;
    return A * g + B * g * g;
  },
  'mc1-core-flux-change': (p) => {
    const flux = (V, f) => V / (4.44 * f * 100);
    return flux(220 * p.kv, p.f2) / flux(220, p.f1);
  },
  'mc1-core-thickness': (p) => {
    const Pe = (t, B) => Math.pow(t * 60 * B, 2);
    return Pe(0.35 * p.kt, 1.2 * p.kb) / Pe(0.35, 1.2);
  },
  'mc1-auto-load-reverse': (p) => {
    const I = (p.Sw * 1000) / (p.Vh - p.Vl); // 직렬 권선 전류
    return (p.Vh * I) / 1000;
  },
  'mc1-auto-booster': (p) => {
    const Is = (p.Sw * 1000) / p.E2;
    const Ic = (p.E2 * Is) / p.E1; // 공통권선 전류(암페어턴 균형)
    return (p.E1 * (Is + Ic)) / 1000; // 전원측에서 들어오는 용량
  },
  'mc1-auto-connection': (p) => {
    // 3상 페이저로 권선 전압·전류를 직접 구해 자기용량/부하용량 계산 (부하 선전류 1 A, 역률 1)
    const S = Math.sqrt(3) * p.Vh * 1;
    const x = p.Vh - p.Vl;
    if (p.conn === 'Y') return (3 * (x / Math.sqrt(3)) * 1) / S;
    if (p.conn === 'V') return (2 * x * 1) / S;
    // 탭 Δ: 고압 정삼각형(변 Vh)의 각 변에서 꼭짓점으로부터 t 떨어진 탭 3개가 한 변 Vl 인 정삼각형
    const tap = (t) => {
      const A = [0, 0];
      const B = [p.Vh, 0];
      const C = [p.Vh / 2, (p.Vh * Math.sqrt(3)) / 2];
      const at = (P, Q) => [P[0] + ((Q[0] - P[0]) * t) / p.Vh, P[1] + ((Q[1] - P[1]) * t) / p.Vh];
      const a = at(A, B);
      const b = at(B, C);
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    const t = solve((x) => p.Vl - tap(x), 0, p.Vh / 2);
    // 저압 선전류 1 A: 직렬부 i, 공통부 i − 1, 암페어턴 i·t + (i − 1)(Vh − t) = 0
    const i = (p.Vh - t) / p.Vh;
    const series = t * i;
    const common = (p.Vh - t) * Math.abs(i - 1);
    return (3 * ((series + common) / 2)) / (Math.sqrt(3) * p.Vl * 1);
  },
  'mc1-auto-common-current': (p) => {
    const I1 = (p.S * 1000) / p.Vh;
    const n1 = p.Vh - p.Vl; // 직렬 권선 권수 ∝ 전압
    return (I1 * n1) / p.Vl; // 암페어턴 균형
  },
});
