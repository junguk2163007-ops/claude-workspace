// 독립 검산기: 확장 묶음 mc2 (템플릿 코드를 베끼지 않고 정의·다른 경로로 다시 계산)
'use strict';
const PI = Math.PI;
const RAD = PI / 180;

// 복소수
const C = (re, im) => ({ re, im: im || 0 });
const pol = (m, deg) => C(m * Math.cos(deg * RAD), m * Math.sin(deg * RAD));
const add = (a, b) => C(a.re + b.re, a.im + b.im);
const sub = (a, b) => C(a.re - b.re, a.im - b.im);
const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
const abs = (a) => Math.hypot(a.re, a.im);
const conj = (a) => C(a.re, -a.im);

// 단조 증가 함수의 해를 이분법으로
function solve(fn, target, lo, hi) {
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (fn(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// 다이오드 정류 출력 파형 (E: 반파·단상 전파 = 전원 실효값, 3상 반파 = 상전압, 3상 전파 = 선간전압)
function rectWave(type, E, th) {
  const vm = Math.SQRT2 * E;
  if (type === 'h1') return Math.max(0, vm * Math.sin(th));
  if (type === 'f1') return Math.abs(vm * Math.sin(th));
  const ph = [0, 1, 2].map((k) => Math.sin(th - (2 * PI * k) / 3));
  if (type === 'h3') return vm * Math.max(...ph);
  const lineM = vm; // 선간 최댓값
  return (lineM * (Math.max(...ph) - Math.min(...ph))) / Math.sqrt(3);
}
function rectAvg(type, E) {
  const N = 72000;
  let s = 0;
  for (let i = 0; i < N; i++) s += rectWave(type, E, ((i + 0.5) / N) * 2 * PI);
  return s / N;
}
const AVG1 = {};
const avgPerVolt = (type) => AVG1[type] || (AVG1[type] = rectAvg(type, 1));
// 다이오드 1개의 최대 역전압 (전원 실효값 1 V 당)
function pivPerVolt(type) {
  let mx = 0;
  const vm = Math.SQRT2;
  for (let i = 0; i <= 3600; i++) {
    const v = vm * Math.sin((i / 3600) * 2 * PI);
    let rev;
    if (type === 'h1') rev = -v;
    else if (type === 'ct') rev = Math.max(v, -v) - v; // 출력 전위 − 양극 전위
    else rev = Math.max(v, 0) - v; // 브리지: (+)단자 전위 − 교류 단자 전위 (다른 교류 단자를 0으로)
    mx = Math.max(mx, rev);
  }
  return mx;
}
function peaks(type) {
  const N = 3600;
  const w = [];
  for (let i = 0; i < N; i++) w.push(rectWave(type, 1, ((i + 0.31) / N) * 2 * PI));
  let c = 0;
  for (let i = 0; i < N; i++) if (w[i] > w[(i + N - 1) % N] && w[i] > w[(i + 1) % N]) c++;
  return c;
}

// 단상 전파 위상제어의 평균전압 (전원 실효값 1 V, 수치 적분). L: 전류 연속 → 다음 점호까지 음(−) 전압도 걸림
function phased(al, load) {
  const N = 36000;
  let s = 0;
  for (let i = 0; i < N; i++) {
    const th = al * RAD + ((i + 0.5) / N) * PI; // 점호부터 반주기
    let v = Math.SQRT2 * Math.sin(th);
    if (load === 'R' && th > PI) v = 0;
    s += v;
  }
  return s / N;
}
// 3상 위상제어(전류 연속) 평균전압: 자연 점호점 + α 부터 한 펄스 동안 평균 (전압 실효값 1 V)
function threeAvg(type, al) {
  const pulse = type === 'full' ? PI / 3 : (2 * PI) / 3;
  const N = 36000;
  let s = 0;
  for (let i = 0; i < N; i++) {
    const x = -pulse / 2 + al * RAD + ((i + 0.5) / N) * pulse; // 봉우리를 0 으로 둔 각
    s += Math.SQRT2 * Math.cos(x);
  }
  return s / N;
}
const threeAvg0 = (type) => (type === 'full' ? (3 * Math.SQRT2) / PI : (3 * Math.sqrt(2) * Math.sin(PI / 3)) / PI);

const THY_ANGLE = {};
module.exports = {
  // ── 슬립 ──
  'mc2-slip-poles': (p) => {
    let best = null;
    for (let P = 2; P <= 40; P += 2) if ((120 * p.f) / P > p.N) best = P;
    return best;
  },
  'mc2-slip-freq': (p) => solve((f) => ((2 * f) / p.P) * 60 * (1 - p.s / 100), p.N, 0, 500),
  'mc2-slip-rotor-freq': (p) => p.f - (p.N / 60) * (p.P / 2),
  'mc2-slip-rotor-emf': (p) => (p.E2 * (p.f - (p.N / 60) * (p.P / 2))) / p.f,
  'mc2-slip-rotor-current': (p) => p.E2 / abs(C(p.r2 / p.s, p.x2)),
  'mc2-slip-plugging': (p) => (p.f + (p.N / 60) * (p.P / 2)) / p.f,
  'mc2-slip-change': (p) => (p.mode === 'f' ? (p.N1 / p.a) * p.b : (p.N1 * p.a) / p.b),
  'mc2-slip-cascade': (p) => {
    if (p.mode === 'par') return (120 * p.f) / ((p.P1 + p.P2) / 2);
    // 1번기 2차 주파수가 2번기를 돌린다: n = ±2(f − n·P1/2)/P2 를 만족하는 n [rps]
    const sg = p.mode === 'add' ? 1 : -1;
    return 60 * ((sg * 2 * p.f) / (p.P2 + sg * p.P1));
  },
  'mc2-slip-state': (p) => {
    const s = (p.f - ((p.rev ? -p.N : p.N) * p.P) / 120) / p.f;
    const code = Math.abs(s) < 1e-9 ? 4 : s < 0 ? 2 : s > 1 ? 3 : 1;
    return () => code;
  },

  // ── 동기기 ──
  'mc2-sync-emf': (p) => {
    const k = Math.round(PI * Math.SQRT2 * 100) / 100; // 2πf·Φm/√2 의 계수
    return Math.sqrt(3) * k * p.kw * p.f * p.Nt * p.phi;
  },
  'mc2-sync-dist': (p) => {
    const q = p.slots / p.P / 3;
    let sum = C(0);
    for (let i = 0; i < q; i++) sum = add(sum, pol(1, (i * 60) / q)); // 슬롯 간 전기각 = 60°/q
    return abs(sum) / q;
  },
  'mc2-sync-pitch': (p) => abs(sub(C(1), pol(1, (p.y / p.tau) * 180))) / 2,
  'mc2-sync-harmonic': (p) => {
    for (let y = p.tau - 1; y > 0; y--) if (abs(sub(C(1), pol(1, ((p.h * y) / p.tau) * 180))) < 1e-9) return y;
    return NaN;
  },
  'mc2-sync-circ': (p) => {
    const V = (p.E1 + p.E2) / 2; // 두 Xs 가 같으니 모선 전압은 평균
    return (p.E1 - V) / p.Xs;
  },
  'mc2-sync-phase-diff': (p) => {
    const e1 = pol(p.E, p.d);
    const e2 = C(p.E);
    const i = div(sub(e1, e2), C(0, 2 * p.Xs));
    return p.mode === 'I' ? abs(i) : mul(e2, conj(i)).re / 1000;
  },
  'mc2-sync-reaction': (p) => {
    const ang = p.phase === 'same' ? 0 : p.phase === 'lag' ? -90 : 90;
    const direct = Math.round(Math.sin(ang * RAD)) * (p.machine === 'gen' ? 1 : -1); // +면 계자를 돕는 직축 성분
    const code = direct === 0 ? 1 : direct < 0 ? 2 : 3;
    return () => code;
  },
  'mc2-sync-torque': (p) => (p.PkW * 1000) / ((2 * PI * p.f) / (p.P / 2)),
  'mc2-sync-torque-v': (p) => {
    let a = 0;
    let b = 0;
    for (let d = 0; d <= 180; d++) {
      a = Math.max(a, Math.sin(d * RAD));
      b = Math.max(b, p.k * p.m * Math.sin(d * RAD));
    }
    return b / a;
  },
  'mc2-sync-peripheral': (p) => PI * p.D * (p.f / (p.P / 2)),
  'mc2-sync-mg': (p) => (2 * p.f2) / (p.f1 / (p.P1 / 2)),

  // ── 정류 ──
  'mc2-rect-current': (p) => (avgPerVolt(p.type) * p.E) / p.R,
  'mc2-rect-reverse': (p) => (p.Ed + p.e) / avgPerVolt(p.type),
  'mc2-rect-piv': (p) => pivPerVolt(p.type) * p.E,
  'mc2-rect-piv-dc': (p) => (pivPerVolt(p.type) / avgPerVolt(p.type === 'h1' ? 'h1' : 'f1')) * p.Ed,
  'mc2-rect-ripple-freq': (p) => peaks(p.type) * p.f,
  'mc2-rect-ripple': (p) => (p.mode === 'ac' ? (100 * p.b) / p.a : 100 * Math.sqrt((p.b / p.a) ** 2 - 1)),
  'mc2-rect-rotary': (p) => {
    const R = p.Ed / 2; // 직류 전압 = 기전력 원의 지름
    return abs(sub(pol(R, 0), pol(R, 360 / p.m))) / Math.SQRT2;
  },

  // ── 유도전동기 전력·토크 ──
  'mc2-imp-slip-from-loss': (p) => {
    const P2 = p.mode === 'in' ? p.x : p.x + p.Pc;
    return solve((s) => (s / 100) * P2, p.Pc, 0, 100);
  },
  'mc2-imp-mech-loss': (p) => {
    const Po = (p.Pout + p.Pm) * 1000;
    const P2 = solve((x) => x * (1 - p.s / 100), Po, 0, 1e7);
    return P2 - Po;
  },
  'mc2-imp-eff2': (p) => {
    const s = (p.f - (p.N * p.P) / 120) / p.f;
    return 100 * (1 - s);
  },
  'mc2-imp-sync-watt': (p) => {
    const w = (2 * PI * p.f) / (p.P / 2);
    return (p.P2 * 1000) / w;
  },
  'mc2-imp-primary': (p) => {
    const P2 = p.P1 - p.loss;
    return P2 - (p.s / 100) * P2;
  },
  // 2차 전류·토크는 r2/s 와 x2 로 정해진다 → 같은 r/s 를 만드는 값을 푼다
  'mc2-imp-shift': (p) => (p.mode === 's' ? solve((s2) => s2 / (p.r2 + p.x), p.s / p.r2, 0, 1000) : solve((R) => p.r2 + R, (p.r2 / p.s) * p.x, 0, 1000)),
  'mc2-imp-start-r': (p) => solve((R) => (p.r2 + R) / 1, p.r2 / (p.s / 100), 0, 1000),
  'mc2-imp-max-torque': (p) => {
    // 토크 ∝ (r/s) / ((r/s)² + x²) 를 최대로 하는 r/s 를 삼분 탐색으로 찾는다
    let lo = 0;
    let hi = 100;
    const T = (a) => a / (a * a + p.x2 * p.x2);
    for (let i = 0; i < 300; i++) {
      const m1 = lo + (hi - lo) / 3;
      const m2 = hi - (hi - lo) / 3;
      if (T(m1) < T(m2)) lo = m1;
      else hi = m2;
    }
    const a = Math.round(((lo + hi) / 2) * 1e4) / 1e4; // 꼭대기가 평평해서 소수 4자리로
    return p.mode === 'sm' ? (100 * p.r2) / a : a - p.r2;
  },
  'mc2-imp-ydelta': (p) => {
    // 권선 임피던스 1, 선간전압 √3 로 두고 Y/Δ 선전류 비를 구한다
    const Id = Math.sqrt(3) * Math.sqrt(3);
    const Iy = 1;
    const k = Iy / Id;
    return p.mode === 'back' ? p.x / k : p.x * k;
  },
  'mc2-imp-start-tap': (p) => {
    const v = p.tap / 100;
    const motor = v; // 전동기 전류 비
    if (p.mode === 'Imotor') return motor * p.full;
    if (p.mode === 'Iline') return ((v * motor) / 1) * p.full; // 피상전력 보존: 1·I선 = v·I전동기
    return v ** 2 * p.full;
  },
  'mc2-imp-start-need': (p) => solve((v) => p.Ts * (v / 100) ** 2, p.Treq, 0, 100),
  'mc2-imp-slip-volt': (p) => solve((s2) => s2 * (p.k / 100) ** 2, p.s1, 0, 100),

  // ── 동기발전기 출력 · 단락비 ──
  'mc2-so-angle': (p) => solve((d) => (p.V * p.E * Math.sin(d * RAD)) / p.Xs, p.P, 0, 90),
  'mc2-so-ratio': (p) => {
    const Pmax = p.P1 / Math.sin(p.d1 * RAD);
    return Pmax * Math.sin(p.d2 * RAD);
  },
  'mc2-so-scr-ohm': (p) => (p.V * 1000) / Math.sqrt(3) / p.Z / ((p.kVA * 1000) / (Math.sqrt(3) * p.V * 1000)),
  'mc2-so-zs': (p) => (p.V * 1000) / Math.sqrt(3) / (p.K * ((p.kVA * 1000) / (Math.sqrt(3) * p.V * 1000))),
  'mc2-so-isc': (p) => (p.K * ((p.kVA * 1000) / 3)) / ((p.V * 1000) / Math.sqrt(3)),
  'mc2-so-test': (p) => abs(div(pol(p.V / Math.sqrt(3), 0), pol(p.I, -90))),

  // ── 사이리스터 ──
  'mc2-thy-angle': (p) => {
    // 적분을 181번 반복해 느려서, 같은 조건은 한 번만 계산
    const key = p.load + '/' + p.pct;
    if (THY_ANGLE[key] !== undefined) return THY_ANGLE[key];
    let al = 0;
    let best = Infinity;
    for (let a = 0; a <= 180; a++) {
      const e = Math.abs((100 * phased(a, p.load)) / phased(0, p.load) - p.pct);
      if (e < best) {
        best = e;
        al = a;
      }
    }
    return (THY_ANGLE[key] = al);
  },
  'mc2-thy-ratio': (p) => {
    // 적분 평균의 비 (닫힌식과 반올림 오차 1e-8 수준이라 해석값으로 맞춘다)
    const exact = (a) => (p.load === 'R' ? 2 * Math.cos((a * RAD) / 2) ** 2 : Math.cos(a * RAD));
    const num = phased(p.a2, p.load) / phased(p.a1, p.load);
    const v = exact(p.a2) / exact(p.a1);
    return Math.abs(num - v) < 1e-4 * v ? v : NaN;
  },
  'mc2-thy-three': (p) => {
    const num = threeAvg(p.type, p.al) * p.V;
    const v = threeAvg0(p.type) * p.V * Math.cos(p.al * RAD);
    return Math.abs(num - v) < 1e-4 * v ? v : NaN;
  },
  'mc2-thy-power': (p) => {
    const v = ((2 * Math.SQRT2) / PI) * p.E * Math.cos(p.al * RAD);
    if (Math.abs(phased(p.al, 'L') * p.E - v) > 1e-4 * v) return NaN;
    return p.mode === 'I' ? v / p.R : (v * v) / p.R / 1000;
  },
  'mc2-thy-device': (p) => {
    const code = ['scr', 'gto', 'triac', 'diac', 'scs', 'lascr', 'igbt'].indexOf(p.desc) + 1;
    return () => code;
  },
};
