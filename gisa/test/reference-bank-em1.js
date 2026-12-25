// 독립 검산기: 확장 묶음 em1 (템플릿 코드를 베끼지 않고 정의·다른 경로로 다시 계산)
'use strict';
const PI = Math.PI;
const MU0 = 4e-7 * PI;

// 심프슨 적분
function integ(f, a, b, n = 400) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
// 곧은 선분에 흐르는 전류가 점 P 에 만드는 H (비오-사바르 벡터 적분)
function segH(I, A, B, P, n = 400) {
  const d = [0, 1, 2].map((k) => B[k] - A[k]);
  const comp = (k) =>
    integ(
      (t) => {
        const r = [0, 1, 2].map((j) => P[j] - (A[j] + d[j] * t));
        const c = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]];
        return (I * c[k]) / (4 * PI * Math.hypot(...r) ** 3);
      },
      0,
      1,
      n
    );
  return [comp(0), comp(1), comp(2)];
}
const polygonH = (I, side, k) => {
  const R = side / (2 * Math.sin(PI / k));
  let sum = 0;
  for (let i = 0; i < k; i++) {
    const p = (j) => [R * Math.cos((2 * PI * j) / k), R * Math.sin((2 * PI * j) / k), 0];
    sum += segH(I, p(i), p(i + 1), [0, 0, 0])[2];
  }
  return Math.abs(sum);
};
// 긴 직선 전류가 거리 rr 에 만드는 H: 도선을 따라 적분 (z = rr·tanθ 치환)
const lineH = (I, rr) => integ((t) => (I * Math.cos(t)) / (4 * PI * rr), -PI / 2, PI / 2);
// 원형 루프 축 위 H (선분 적분 대신 각도 적분)
const loopAxisH = (I, a, x) => integ((ph) => (I * a * a) / (4 * PI * Math.pow(a * a + x * x, 1.5)) + 0 * ph, 0, 2 * PI);

module.exports = {
  'em1-mag-finite': ({ l, r, I }) => Math.abs(segH(I, [0, 0, -l / 2], [0, 0, l / 2], [r, 0, 0])[1]),
  'em1-mag-square': ({ a, I, N }) => N * polygonH(I, a, 4),
  'em1-mag-polygon': ({ shape, a, I }) => polygonH(I, a, shape),
  'em1-mag-arc': ({ th, a, I }) => integ(() => (I * a) / (4 * PI * a * a), 0, (th * PI) / 180),
  'em1-mag-axis': ({ a, x, I, N }) => N * loopAxisH(I, a, x),
  'em1-mag-cylinder': ({ a, rr, I }) => {
    const J = I / (PI * (a / 100) ** 2);
    const inside = integ((s) => J * 2 * PI * s, 0, rr / 100);
    return inside / (2 * PI * (rr / 100));
  },
  'em1-mag-two-wires': ({ I1, I2, d, same }) => Math.abs(lineH(I1, d / 2) * 1 + lineH(I2, d / 2) * (same ? -1 : 1)),
  'em1-mag-inverse': ({ mode, H, I, a, N }) => {
    // 비례 관계를 이용: 값 1일 때의 자계로 나눈다
    if (mode === 'n') return H / lineSolenoid(I);
    if (mode === 'I') return H / (N * loopAxisH(1, a, 0));
    return H / loopAxisH(I, a, 0);
  },
  'em1-mag-rewind': ({ n1, n2 }) => {
    const len = 1;
    const H = (N) => N * loopAxisH(1, len / (2 * PI * N), 0);
    return H(n2) / H(n1);
  },
  'em1-mag-pole': ({ mode, m1, m2, d }) => {
    const psi = m1 * 1e-4;
    const H = psi * 6.33e4 * (1 / d) * (1 / d);
    return mode === 'F' ? H * m2 * 1e-4 : H;
  },
  'em1-mag-biot': ({ I, dl, rr, th }) => {
    const t = (th * PI) / 180;
    const Idl = [(I * dl) / 100, 0, 0];
    const R = [rr * Math.cos(t), rr * Math.sin(t), 0];
    const cz = Idl[0] * R[1] - Idl[1] * R[0];
    return Math.abs(cz) / (4 * PI * Math.hypot(...R) ** 3);
  },
  'em1-mag-rect-flux': ({ I, a, w, l }) => integ((x) => ((MU0 * I) / (2 * PI * x)) * l, a, a + w, 2000) * 1e6,
};
// 1 m 당 1 회 감은 긴 솔레노이드의 내부 자계: 원형 루프를 축을 따라 쌓아 적분 (x = a·tanθ)
function lineSolenoid(I) {
  const a = 0.1;
  return integ((t) => loopAxisH(I, a, a * Math.tan(t)) * (a / Math.cos(t) ** 2), -1.5707, 1.5707, 200);
}

// ── 전계와 전위 ──
const K = 9e9;
const EPS = 8.855e-12;
// x 축 위 점전하들의 전계(부호 있는 x 성분)
const Ex = (charges, x) => charges.reduce((s, [Q, x0]) => s + (K * Q * Math.sign(x - x0)) / (x - x0) ** 2, 0);
function bisect(f, lo, hi) {
  const s = Math.sign(f(lo));
  for (let i = 0; i < 100; i++) {
    const m = (lo + hi) / 2;
    if (Math.sign(f(m)) === s) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
Object.assign(module.exports, {
  'em1-ef-midpoint': ({ Q1, Q2, d, same }) => Math.abs(Ex([[Q1 * 1e-9, 0], [(same ? Q2 : -Q2) * 1e-9, d]], d / 2)),
  'em1-ef-zero': ({ Q1, Q2, d }) => bisect((x) => Ex([[Q1, 0], [Q2, d]], x), d * 1e-6, d * (1 - 1e-6)),
  'em1-ef-ball': ({ Q, a, x }) => {
    const rho = (Q * 1e-9) / ((4 / 3) * PI * a ** 3);
    const inside = integ((s) => rho * 4 * PI * s * s, 0, x);
    return (K * inside) / (x * x);
  },
  // 면을 지나는 비율을 입체각 적분으로 구한다
  'em1-ef-flux-cube': ({ mode, Q }) => {
    if (mode === 'corner') {
      // 전하에서 본 입체각: 팔분공간 하나
      const omega = integ((t) => Math.sin(t), 0, PI / 2) * (PI / 2);
      return (Q * omega) / (4 * PI);
    }
    const face = integ((x) => integ((y) => 1 / Math.pow(x * x + y * y + 1, 1.5), -1, 1, 200), -1, 1, 200);
    const frac = face / (4 * PI);
    return mode === 'face-psi' ? Q * frac : (Q * 1e-9 * frac) / EPS;
  },
  'em1-ef-gradient': ({ a, b, x, y }) => {
    const V = (u, v) => a * u * u + b * v * v;
    const h = 0.5;
    return Math.hypot((V(x + h, y) - V(x - h, y)) / (2 * h), (V(x, y + h) - V(x, y - h)) / (2 * h));
  },
  'em1-ef-move-work': ({ Q, qq, r1, r2 }) => integ((s) => (K * Q * 1e-6 * qq * 1e-6) / (s * s), r2, r1, 4000) * 1000,
  'em1-ef-electron': ({ V }) => {
    const E = 1.602e-19 * V;
    let v = 1e6;
    for (let i = 0; i < 60; i++) v = v - (0.5 * 9.11e-31 * v * v - E) / (9.11e-31 * v);
    return v / 1e6;
  },
  'em1-ef-distance-law': ({ i, k }) => {
    const at = (s) => {
      const Vp = (x) => 1 / x;
      const h = s * 1e-5;
      if (i === 0) return (Vp(s - h) - Vp(s + h)) / (2 * h);
      if (i === 1) return Vp(s);
      if (i === 2) return integ((t) => Math.cos(t) / s, -PI / 2, PI / 2);
      if (i === 3) return integ((t) => Math.sin(t), 0, PI / 2); // 면전하: 치환하면 거리가 사라진다
      // 쌍극자: 간격이 아주 작은 ±전하
      const e = 1e-4;
      if (i === 4) return 1 / (s - e) ** 2 - 1 / (s + e) ** 2;
      return 1 / (s - e) - 1 / (s + e);
    };
    const raw = at(k) / at(1);
    const p = Math.round(-Math.log(raw) / Math.log(k));
    return 1 / k ** p;
  },
  'em1-ef-breakdown': ({ a, Eb, mode }) => {
    const am = a / 100;
    const Q = (Eb * 1e6 * am * am) / K;
    if (mode === 'Q') return Q * 1e6;
    return integ((t) => (K * Q) / (am * am), 0, 1) * am / 1000; // ∫_a^∞ E dr = E(a)·a
  },
  'em1-ef-ring': ({ a, x, Q, mode }) => {
    const Qc = Q * 1e-9;
    const V = (s) => integ((ph) => (K * Qc) / (2 * PI) / Math.hypot(a * Math.cos(ph), a * Math.sin(ph), s), 0, 2 * PI, 100);
    if (mode === 'V') return V(x);
    return integ((ph) => ((K * Qc) / (2 * PI)) * (x / Math.hypot(a * Math.cos(ph), a * Math.sin(ph), x) ** 3), 0, 2 * PI, 100);
  },
  'em1-ef-shell': ({ a, b, c, Q, grounded }) => {
    const E = (s) => (K * Q * 1e-9) / (s * s);
    const gap = integ(E, a, b, 4000);
    // 외구 바깥: ∫_c^∞ E dr, r = 1/u 치환
    const outside = grounded ? 0 : integ(() => K * Q * 1e-9, 0, 1 / c);
    return gap + outside;
  },
  'em1-ef-levitate': ({ m, qq, d }) => bisect((V) => (qq * 1e-9 * V) / (d * 0.01) - m * 1e-6 * 9.8, 0, 1e9),
});

// ── 인덕턴스 ──
const EPSv = 8.855e-12;
// 2×2 인덕턴스 행렬로 결합 코일을 푼다
const parallelL = (L1, L2, M) => {
  const det = L1 * L2 - M * M;
  // [di1, di2] = L^-1 · [1, 1]  (같은 전압 1 V)
  const d1 = (L2 - M) / det;
  const d2 = (L1 - M) / det;
  return 1 / (d1 + d2);
};
Object.assign(module.exports, {
  'em1-ind-solenoid': ({ N, S, l, mu }) => {
    const Rm = l / 100 / (mu * MU0 * (S / 10000));
    const flux = (N * 1) / Rm;
    return N * flux * 1000;
  },
  'em1-ind-scale': ({ a, b, c }) => {
    const L = (N, S, l) => (N * N) / (l / S);
    return L(100 * a, 4 * b, 2 * c) / L(100, 4, 2);
  },
  'em1-ind-turns-reverse': ({ N1, L1, L2 }) => bisect((N) => (L1 / (N1 * N1)) * N * N - L2, 1, 1e5),
  'em1-ind-coupling': ({ L1, L2, M }) => bisect((k) => k * k * L1 * L2 - M * M, 0, 2),
  'em1-ind-m-measure': ({ La, Lb }) => {
    const sum = (La + Lb) / 2;
    return (La - sum) / 2;
  },
  'em1-ind-parallel': ({ L1, L2, M, aid }) => parallelL(L1, L2, aid ? M : -M),
  'em1-ind-mutual-emf': ({ M, I1, I2, t }) => (M / 1000) * ((I2 - I1) / (t / 1000)),
  'em1-ind-coax': ({ a, b, len }) => integ((s) => MU0 / (2 * PI * s), a / 1000, b / 1000, 2000) * len * 1000 * 1000,
  'em1-ind-internal': ({ len, mu }) => {
    // 단위 길이 도선(반지름 1) 내부 자기 에너지를 적분: W = ½LI²
    const I = 1;
    const W = integ((s) => 0.5 * mu * MU0 * (s * I / (2 * PI)) ** 2 * 2 * PI * s, 0, 1);
    return ((2 * W) / (I * I)) * len * 1e6;
  },
  'em1-ind-sin-emf': ({ L, Im, f }) => {
    const i = (t) => Im * Math.sin(2 * PI * f * t);
    const h = 1e-6 / f;
    return (L / 1000) * ((i(h) - i(-h)) / (2 * h)); // t = 0 에서 변화율이 최대
  },
  'em1-ind-coupled-energy': ({ L1, L2, M, I1, I2, aid }) => {
    const m = aid ? M : -M;
    // 전류를 0 에서 최종값까지 함께 올리며 공급 전력을 적분
    return integ((s) => I1 * s * (L1 * I1 + m * I2) + I2 * s * (L2 * I2 + m * I1), 0, 1, 10);
  },
  // ── 전자파 ──
  'em1-wave-field-from-power': ({ P, d }) => bisect((E) => (E * E * 4 * PI * (d * 1000) ** 2) / 377 - P * 1000, 0, 1e5),
  'em1-wave-er-from-eh': ({ E, H }) => bisect((er) => 377 / Math.sqrt(er) - E / H, 0.5, 1000),
  'em1-wave-displacement': ({ er, Em, f }) => {
    // 페이저: D = εE, i = jωD
    const w = 2 * PI * f * 1e6;
    const D = er * EPSv * Em;
    return Math.hypot(0, w * D);
  },
  'em1-wave-critical': ({ sig, er }) => bisect((f) => sig - 2 * PI * f * er * EPSv, 0, 1e13),
  'em1-wave-skin': ({ f, sig }) => {
    // 전파상수 γ = √(jωμσ) 의 감쇠정수 α 의 역수
    const x = 2 * PI * f * MU0 * sig;
    const alpha = Math.sqrt(x) * Math.cos(PI / 4);
    return 1000 / alpha;
  },
  'em1-wave-skin-scale': ({ a, b, c }) => {
    const d = (f, s, m) => 1 / Math.sqrt(PI * f * m * s);
    return d(50 * a, 1e7 * b, MU0 * c) / d(50, 1e7, MU0);
  },
  'em1-wave-expression': ({ w, b, ask }) => {
    const v = (w * 1e8) / b;
    if (ask === 'er') return bisect((er) => 3e8 / Math.sqrt(er) - v, 0.5, 1000);
    const f = (w * 1e8) / (2 * PI);
    return ask === 'lam' ? v / f : f / 1e6;
  },
});
