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

  // ── 선로정수 ──
  // 한 가닥에서 본 거리(자기 r, 나머지 s)의 곱을 n제곱근
  'pw2-line-bundle-r': (p) => {
    let ln = Math.log(p.r);
    for (let i = 1; i < p.m; i++) ln += Math.log(p.s);
    return Math.exp(ln / p.m);
  },
  // 쇄교자속: 소도체마다 전류 I/2, 다른 상은 거리 D 에서 −I → λ/I 가 한 상의 인덕턴스
  'pw2-line-bundle-l': (p) => {
    const D = p.Dm * 100;
    const k = 0.4605;
    // 소도체 1가닥이 전류 I/2: 자기분 + 짝 소도체분 − 다른 상분
    const self = 0.05 + k * Math.log10(D / p.r);
    const pair = k * Math.log10(D / p.s);
    return (self + pair) / 2;
  },
  'pw2-line-gmd-arr': (p) => {
    const pts = p.sq ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [2, 0]];
    let s = 0;
    let c = 0;
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        s += Math.log(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) * p.d);
        c++;
      }
    return Math.exp(s / c);
  },
  // 정상 전압(3상 평형 또는 ±)을 걸고 1번 선의 전하를 더한다
  'pw2-line-cw': (p) => {
    const three = p.k === 3;
    const v = three ? [[1, 0], [-0.5, -SQ3 / 2], [-0.5, SQ3 / 2]] : [[1, 0], [-1, 0]];
    let qx = p.Cs * v[0][0];
    for (let i = 1; i < v.length; i++) qx += p.Cm * (v[0][0] - v[i][0]);
    return qx * p.len;
  },
  'pw2-line-cm': (p) => solve((Cm) => p.Cs + Cm * (1 - -0.5) * 2 - p.Cw, 0, 1),
  // 무손실 선로: Zsc = Z0 tanθ, Zoc = Z0 / tanθ 를 연립
  'pw2-line-z0': (p) => {
    const th = Math.atan(Math.sqrt(p.Zs / p.Zo));
    return p.Zs / Math.tan(th);
  },
  'pw2-line-d': (p) => solve((D) => 0.05 + 0.4605 * Math.log10((D * 100) / p.r) - p.L, 0.01, 1000),
  'pw2-line-effect': (p) => {
    const L = (D, r, n) => 0.05 / n + 0.4605 * Math.log10(D / r);
    const C = (D, r) => 0.02413 / Math.log10(D / r);
    const cases = [
      [[500, 1, 1], [800, 1, 1]],
      [[500, 1, 1], [300, 1, 1]],
      [[500, 1, 1], [500, 2, 1]],
      [[500, 1, 1], [500, 0.5, 1]],
      [[500, 1, 1], [500, Math.sqrt(1 * 40), 2]],
    ][p.what];
    const [a, b] = cases;
    const up = L(...b) > L(...a);
    const cup = C(b[0], b[1]) > C(a[0], a[1]);
    const code = up && !cup ? 1 : !up && cup ? 2 : up ? 3 : 4;
    return () => code;
  },

  // ── 송전 전력 ──
  'pw2-stab-angle': (p) => solve((d) => (p.Vs * p.Vr * Math.sin((d * Math.PI) / 180)) / p.X - p.P, 0, 90),
  // δ = 90°에서 복소수로: I = (Vs∠90 − Vr)/(jX), P = Re(Vr I*)
  'pw2-stab-2line': (p) => {
    let Yl = 0;
    for (let i = 0; i < p.m; i++) Yl += 1 / p.XL;
    const X = p.Xa + 1 / Yl + p.Xb;
    const I = { re: p.V / X, im: p.V / X }; // (jV − V)/(jX) = V/X + jV/X
    return p.V * I.re;
  },
  'pw2-stab-coef': (p) => {
    const base = p.k * p.Vr * p.Vr; // 1 km 선로
    return base * (1 / p.len);
  },
  'pw2-stab-still': (p) => Math.sqrt(30.25 * (0.6 * p.len + 0.01 * p.P)),
  'pw2-stab-sil': (p) => {
    const E = (p.V * 1000) / SQ3;
    return (3 * E * (E / p.Z0)) / 1e6;
  },
  // 보기 글을 읽고 "리액턴스를 늘리거나, 고장 제거·전압 회복을 늦추는" 것만 골라낸다
  'pw2-stab-measure': (p) => {
    const worse = p.labels.filter((t) => /리액턴스를 크게|늦춘|느리게|단락비가 작은|개방해/.test(t));
    if (worse.length !== 1) throw new Error('악화 대책이 ' + worse.length + '개: ' + p.labels);
    let code = 7;
    for (const c of worse[0]) code = (code * 31 + c.charCodeAt(0)) % 99991;
    return () => code;
  },

  // ── 배전 ──
  'pw2-wires-neutral': (p) => Math.abs(p.P1 / 110 + -p.P2 / 110),
  'pw2-wires-broken': (p) => {
    const Ra = 1e4 / p.Pa;
    const Rb = 1e4 / p.Pb;
    return (200 / (Ra + Rb)) * Ra;
  },
  // 1선당 = 전체전력 / 가닥 수 (V = I = 1)
  'pw2-wires-perline': (p) => {
    const one = 1 / 2;
    const per = [(2 * 1) / 3, (SQ3 * 1) / 3, (3 * 1) / 4][p.m];
    return (p.base * per) / one;
  },
  // 저항을 정하고 I²R 을 선마다 더한다
  'pw2-wires-loss': (p) => {
    const P = 1000;
    const V = 100;
    const I1 = P / V;
    const I3 = P / (SQ3 * V);
    const R3 = p.same ? 1 : 1 / (2 / 3); // 중량 같으면 단면적 2/3
    return (p.Pl * (3 * I3 * I3 * R3)) / (2 * I1 * I1);
  },
  'pw2-wires-convert': (p) => {
    const w = [37.5, 75, 100 / 3]; // 단상 2선 = 100
    return (p.Wf * w[p.j]) / w[p.i];
  },

  // ── %임피던스 (옴 값으로 바꿔 계산, 기준 전압 V = 100 kV) ──
  'pw2-pctz-base': (p) => {
    const Z = ((p.z / 100) * 1e4) / p.Pn; // Ω
    return ((Z * p.Pb) / 1e4) * 100;
  },
  'pw2-pctz-series': (p) => {
    const ohm = (z, P) => ((z / 100) * 1e4) / P;
    const Z = ohm(p.zg, p.Pg) + ohm(p.zt, p.Pt) + ohm(p.zl, 100);
    return 1e4 / Z; // V²/Z [MVA]
  },
  'pw2-pctz-limit': (p) => solve((z) => p.Pn / (z / 100) - p.Ps, 0.01, 1000),
  'pw2-pctz-parallel': (p) => {
    const Z1 = ((p.z1 / 100) * 1e4) / p.P1;
    const Z2 = ((p.z2 / 100) * 1e4) / p.P2;
    return 1e4 / ((Z1 * Z2) / (Z1 + Z2));
  },

  // ── 차단기 ──
  'pw2-breaker-isc': (p) => {
    const Z = ((p.z / 100) * p.V * p.V) / p.Pn; // Ω (kV²/MVA)
    return p.V / SQ3 / Z; // kV/Ω = kA
  },
  'pw2-breaker-select': (p) => {
    const Ps = p.Pn / (p.z / 100);
    return Math.min(...p.four.filter((x) => x >= Ps));
  },
  'pw2-breaker-time': (p) => (p.to + p.ta) / (1000 / p.f),
};
