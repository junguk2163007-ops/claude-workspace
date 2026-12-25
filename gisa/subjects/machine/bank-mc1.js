// 문제은행 확장 묶음 mc1: 직류기
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const S = G.defineStatic;
  const PI = Math.PI;
  const times = (v) => n(v, 4) + '배';

  // ───────── 직류기: 유기기전력·단자전압 ─────────
  T({
    id: 'mc1-emf-change',
    concept: 'mc-dc-gen',
    gen(r) {
      const E1 = r.pick([100, 120, 200, 220, 240, 300, 400]);
      const kPhi = r.pick([0.5, 0.8, 0.9, 1.1, 1.2, 1.5, 2]);
      const kN = r.pick([0.5, 0.8, 1.2, 1.25, 1.5, 2]);
      const E2 = E1 * kPhi * kN;
      if (Math.abs(kPhi - kN) < 1e-9 || Math.abs(kPhi * kN - 1) < 1e-9 || !F.isNice(E2, 1)) return null;
      return {
        params: { E1, kPhi, kN },
        text: '유기기전력이 ' + q(E1, 'V') + '인 직류 발전기에서 극당 자속을 ' + n(kPhi) + '배, 회전수를 ' + n(kN) + '배로 바꾸면 유기기전력은? (극수·도체 수·권선 방식은 그대로)',
        formula: 'E = pZΦN / (60a) → E ∝ Φ·N',
        unit: 'V',
        answer: E2,
        distractors: [
          { v: E1 * kPhi, why: '자속 변화만 반영하고 회전수 변화를 빠뜨렸어.' },
          { v: E1 * kN, why: '회전수 변화만 반영하고 자속 변화를 빠뜨렸어.' },
          { v: (E1 * kN) / kPhi, why: '자속을 나눴어. 유기기전력은 자속에 비례해(속도 식 N ∝ E/Φ와 헷갈린 거야).' },
          { v: (E1 * kPhi) / kN, why: '회전수를 나눴어. 빨리 돌수록 전압은 커져.' },
          { v: E1, why: '아무것도 안 바뀐다고 봤어. 자속과 회전수는 둘 다 E를 바꿔.' },
        ],
        conclusion: 'E₂ = ' + n(E1) + ' × ' + n(kPhi) + ' × ' + n(kN) + ' = ' + q(E2, 'V'),
        steps: [
          'E = pZΦN/(60a)에서 극수 p, 도체 수 Z, 병렬회로 수 a는 기계를 바꾸지 않으면 그대로야. 남는 건 Φ(자속)와 N(회전수)뿐이야.',
          '곱셈식이니까 Φ가 ' + n(kPhi) + '배면 E도 ' + n(kPhi) + '배, N이 ' + n(kN) + '배면 E도 ' + n(kN) + '배야.',
          'E₂ = ' + n(E1) + ' × ' + n(kPhi) + ' × ' + n(kN) + ' = ' + q(E2, 'V') + '.',
        ],
        check: '전체 배율은 ' + n(kPhi) + ' × ' + n(kN) + ' = ' + n(kPhi * kN, 4) + '배. ' + n(E2) + ' ÷ ' + n(E1) + ' = ' + n(E2 / E1, 4) + '로 같아.',
        traps: ['"E는 ΦN에 비례" 하나만 기억하면 숫자를 다 몰라도 풀 수 있어.'],
      };
    },
  });

  T({
    id: 'mc1-emf-rpm-reverse',
    concept: 'mc-dc-gen',
    gen(r) {
      const p = r.pick([4, 6, 8]);
      const Z = r.pick([200, 240, 300, 360, 400, 500, 600]);
      const phi = r.pick([0.01, 0.02, 0.025, 0.05]);
      const Nans = r.pick([600, 900, 1000, 1200, 1500, 1800]);
      const wave = r.chance(0.5);
      const a = wave ? 2 : p;
      const E = (p * Z * phi * Nans) / (60 * a);
      if (!F.isNice(E, 1) || E < 50 || E > 1000) return null;
      return {
        params: { p, Z, phi, a, E },
        text: p + '극, 전기자 도체 수 ' + Z + ', 극당 자속 ' + q(phi, 'Wb') + '인 ' + (wave ? '파권' : '중권') + ' 직류 발전기에서 ' + q(E, 'V') + '의 유기기전력을 얻으려면 회전수는 몇 rpm이어야 해?',
        formula: 'E = pZΦN / (60a) → N = 60aE / (pZΦ)',
        unit: 'rpm',
        answer: Nans,
        distractors: [
          { v: (60 * (wave ? p : 2) * E) / (p * Z * phi), why: '병렬회로 수를 거꾸로 골랐어. ' + (wave ? '파권은 a = 2' : '중권은 a = p') + '야.' },
          { v: (a * E) / (p * Z * phi), why: '60을 빠뜨려서 초당 회전수를 답했어. rpm은 분당 회전수야.' },
          { v: (60 * E) / (p * Z * phi), why: '병렬회로 수 a를 곱하지 않았어.' },
          { v: (60 * a * E) / (Z * phi), why: '극수 p로 나누지 않았어.' },
        ],
        conclusion: 'N = 60 × ' + a + ' × ' + n(E) + ' / (' + p + ' × ' + Z + ' × ' + n(phi) + ') = ' + q(Nans, 'rpm'),
        steps: [
          '유기기전력 식 E = pZΦN/(60a)에서 모르는 건 N뿐이야. N에 대해 정리하면 N = 60aE/(pZΦ).',
          (wave ? '파권은 병렬회로 수 a = 2.' : '중권은 병렬회로 수 a = 극수 = ' + p + '.'),
          'N = 60 × ' + a + ' × ' + n(E) + ' ÷ (' + p + ' × ' + Z + ' × ' + n(phi) + ') = ' + q(Nans, 'rpm') + '.',
        ],
        check: '원래 식에 넣으면 ' + p + '×' + Z + '×' + n(phi) + '×' + Nans + '/(60×' + a + ') = ' + n(E) + ' V. 맞아.',
        traps: ['역산 문제는 식을 먼저 정리한 뒤에 숫자를 넣으면 실수가 줄어.'],
      };
    },
  });

  T({
    id: 'mc1-emf-winding-swap',
    concept: 'mc-dc-gen',
    gen(r) {
      const p = r.pick([4, 6, 8, 10]);
      const toWave = r.chance(0.5);
      const E1 = r.pick([100, 120, 200, 240, 300, 400, 600]);
      const E2 = toWave ? (E1 * p) / 2 : (E1 * 2) / p;
      if (!F.isNice(E2, 1)) return null;
      const from = toWave ? '중권' : '파권';
      const to = toWave ? '파권' : '중권';
      return {
        params: { p, E1, toWave },
        text: p + '극 직류 발전기가 ' + from + '일 때 유기기전력이 ' + q(E1, 'V') + '야. 도체 수·자속·회전수는 그대로 두고 ' + to + '으로 바꿔 감으면 유기기전력은?',
        formula: 'E = pZΦN/(60a) → E ∝ 1/a  (중권 a = p, 파권 a = 2)',
        unit: 'V',
        answer: E2,
        distractors: [
          { v: toWave ? (E1 * 2) / p : (E1 * p) / 2, why: '배율을 뒤집었어. 병렬회로 수가 적어지면 전압은 커져.' },
          { v: toWave ? E1 * p : E1 / p, why: '파권의 a를 1로 봤어. 파권은 a = 2야.' },
          { v: E1, why: '권선 방식이 전압과 상관없다고 봤어. 병렬회로 수 a가 달라져.' },
          { v: toWave ? E1 * 2 : E1 / 2, why: '극수와 상관없이 2배로 본 거야. 배율은 p/2야.' },
        ],
        conclusion: 'E₂ = ' + n(E1) + ' × ' + (toWave ? p + '/2' : '2/' + p) + ' = ' + q(E2, 'V'),
        steps: [
          '바뀌는 건 병렬회로 수 a뿐이야. 중권은 a = p = ' + p + ', 파권은 a = 2.',
          'E는 a에 반비례하니까 E₂ = E₁ × (처음 a)/(나중 a).',
          'E₂ = ' + n(E1) + ' × ' + (toWave ? p + ' ÷ 2' : '2 ÷ ' + p) + ' = ' + q(E2, 'V') + '.',
        ],
        check: toWave ? '파권은 도체를 2갈래로만 나눠 길게 직렬로 이으니까 전압이 커져야 해. 맞아.' : '중권은 갈래가 ' + p + '개로 늘어 한 갈래의 직렬 도체가 줄어드니 전압이 작아져야 해. 맞아.',
        traps: ['파권 = 고전압 소전류, 중권 = 저전압 대전류.'],
      };
    },
  });

  T({
    id: 'mc1-shunt-gen-emf',
    concept: 'mc-dc-gen',
    gen(r) {
      const V = r.pick([100, 200]);
      const Rf = r.pick([20, 25, 40, 50]);
      const Ra = r.pick([0.2, 0.4, 0.5]);
      const PkW = r.pick([2, 4, 5, 6, 8, 10]);
      const IL = (PkW * 1000) / V;
      const If = V / Rf;
      const Ia = IL + If;
      const E = V + Ia * Ra;
      if (!F.isNice(E, 1) || Ia * Ra > V * 0.2) return null;
      return {
        params: { V, Rf, Ra, PkW },
        text: '분권 발전기가 단자전압 ' + q(V, 'V') + '로 ' + q(PkW, 'kW') + '의 부하에 전력을 공급해. 전기자 저항 ' + q(Ra, 'Ω') + ', 계자 저항 ' + q(Rf, 'Ω') + '일 때 유기기전력은? (브러시 전압강하와 전기자 반작용은 무시)',
        formula: 'Ia = I + If,  I = P/V,  If = V/Rf,  E = V + IaRa',
        unit: 'V',
        answer: E,
        minGap: 0.004,
        distractors: [
          { v: V + IL * Ra, why: '계자전류를 빠뜨렸어. 분권 발전기의 전기자는 부하전류와 계자전류를 둘 다 만들어.' },
          { v: V - Ia * Ra, why: '전압강하를 뺐어. 발전기는 E가 단자전압보다 커.' },
          { v: V + (IL - If) * Ra, why: '계자전류를 뺐어. Ia = I + If야.' },
          { v: V, why: '전기자 저항 강하를 더하지 않았어.' },
        ],
        conclusion: 'E = ' + n(V) + ' + ' + n(Ia) + ' × ' + n(Ra) + ' = ' + q(E, 'V'),
        steps: [
          '부하전류: I = P/V = ' + n(PkW * 1000) + ' ÷ ' + n(V) + ' = ' + q(IL, 'A') + ' (kW는 ×1000 해서 W로).',
          '분권 계자는 단자에 병렬이라 계자전류 If = V/Rf = ' + n(V) + ' ÷ ' + n(Rf) + ' = ' + q(If, 'A') + '.',
          '전기자가 둘 다 공급하니까 Ia = ' + n(IL) + ' + ' + n(If) + ' = ' + q(Ia, 'A') + '.',
          'E = V + IaRa = ' + n(V) + ' + ' + n(Ia) + ' × ' + n(Ra) + ' = ' + q(E, 'V') + '.',
        ],
        check: '에너지로 보면 E×Ia = ' + n(E * Ia) + ' W = 부하 ' + n(PkW * 1000) + ' + 계자 ' + n(V * If) + ' + 전기자 동손 ' + n(Ia * Ia * Ra) + ' W. 맞아.',
        traps: ['분권 발전기: Ia = I + If.  분권 전동기: Ia = I − If. 방향이 반대야.'],
      };
    },
  });

  T({
    id: 'mc1-series-gen-emf',
    concept: 'mc-dc-gen',
    gen(r) {
      const V = r.pick([100, 200, 220]);
      const I = r.pick([20, 25, 40, 50, 100]);
      const Ra = r.pick([0.1, 0.2, 0.25]);
      const Rs = r.pick([0.05, 0.1, 0.2]);
      const eb = r.pick([1, 2, 3]);
      const E = V + I * (Ra + Rs) + eb;
      if (!F.isNice(E, 2)) return null;
      return {
        params: { V, I, Ra, Rs, eb },
        text: '직권 발전기가 단자전압 ' + q(V, 'V') + '에서 부하전류 ' + q(I, 'A') + '를 공급해. 전기자 저항 ' + q(Ra, 'Ω') + ', 직권 계자 저항 ' + q(Rs, 'Ω') + ', 브러시 전압강하(양쪽 합) ' + q(eb, 'V') + '일 때 유기기전력은? (전기자 반작용은 무시)',
        formula: 'E = V + Ia(Ra + Rs) + eb,  직권은 Ia = I',
        unit: 'V',
        answer: E,
        minGap: 0.004,
        distractors: [
          { v: V + I * Ra + eb, why: '직권 계자 저항의 강하를 빠뜨렸어. 직권 계자는 전기자와 직렬이라 같은 전류가 흘러.' },
          { v: V + I * (Ra + Rs), why: '브러시 전압강하를 빠뜨렸어.' },
          { v: V - I * (Ra + Rs) - eb, why: '강하를 뺐어. 발전기의 유기기전력은 단자전압보다 커.' },
          { v: V + I * Rs + eb, why: '전기자 저항의 강하를 빠뜨렸어.' },
          { v: V, why: '내부 전압강하를 하나도 더하지 않았어.' },
        ],
        conclusion: 'E = ' + n(V) + ' + ' + n(I) + ' × (' + n(Ra) + ' + ' + n(Rs) + ') + ' + n(eb) + ' = ' + q(E, 'V'),
        steps: [
          '직권 발전기는 계자코일이 전기자와 직렬이라 전류가 하나야: Ia = If = I = ' + q(I, 'A') + '.',
          '저항 강하: I(Ra + Rs) = ' + n(I) + ' × ' + n(Ra + Rs) + ' = ' + q(I * (Ra + Rs), 'V') + '.',
          '브러시 강하 ' + q(eb, 'V') + '까지 더해: E = ' + n(V) + ' + ' + n(I * (Ra + Rs)) + ' + ' + n(eb) + ' = ' + q(E, 'V') + '.',
        ],
        check: 'E − 저항강하 − 브러시강하 = ' + n(E) + ' − ' + n(I * (Ra + Rs)) + ' − ' + n(eb) + ' = ' + n(V) + ' V. 단자전압과 같아.',
        traps: ['직권은 저항 두 개를 더해서 한 번에, 분권은 계자전류를 따로 구해서 더해.'],
      };
    },
  });

  T({
    id: 'mc1-gen-regulation',
    concept: 'mc-dc-gen',
    gen(r) {
      const Vn = r.pick([100, 200, 220, 250, 500]);
      const In = r.pick([20, 40, 50, 100, 200]);
      const Ra = r.pick([0.05, 0.1, 0.2, 0.25, 0.5]);
      const eps = ((In * Ra) / Vn) * 100;
      if (!F.isNice(eps, 2) || eps < 2 || eps > 15) return null;
      return {
        params: { Vn, In, Ra },
        text: '타여자 발전기의 정격전압은 ' + q(Vn, 'V') + ', 정격전류는 ' + q(In, 'A') + ', 전기자 저항은 ' + q(Ra, 'Ω') + '야. 전압변동률은? (전기자 반작용·브러시 강하 무시, 여자와 회전수는 일정)',
        formula: 'ε = (V₀ − Vn)/Vn × 100,  V₀ = Vn + InRa',
        unit: '%',
        answer: eps,
        minGap: 0.01,
        distractors: [
          { v: ((In * Ra) / (Vn + In * Ra)) * 100, why: '무부하전압으로 나눴어. 전압변동률의 분모는 정격전압이야.' },
          { v: ((In * Ra * 2) / Vn) * 100, why: '전압강하를 두 번 더했어.' },
          { v: In * Ra, why: '전압강하(V)를 그대로 %라고 답했어. 정격전압으로 나눠야 해.' },
          { v: (Ra / Vn) * 100, why: '전류를 곱하지 않았어.' },
          { v: (In * Ra) / Vn, why: '×100을 빠뜨렸어.' },
        ],
        conclusion: 'ε = ' + n(In * Ra) + ' / ' + n(Vn) + ' × 100 = ' + q(eps, '%'),
        steps: [
          '전압변동률은 "부하를 뗐을 때 전압이 정격보다 몇 % 올라가는가"야. ε = (V₀ − Vn)/Vn × 100.',
          '무부하에서는 전류가 0이라 V₀ = E. 정격부하에서는 Vn = E − InRa이므로 V₀ = Vn + InRa = ' + q(Vn + In * Ra, 'V') + '.',
          'ε = (' + n(Vn + In * Ra) + ' − ' + n(Vn) + ') ÷ ' + n(Vn) + ' × 100 = ' + q(eps, '%') + '.',
        ],
        check: '거꾸로 Vn × (1 + ε/100) = ' + n(Vn) + ' × ' + n(1 + eps / 100, 5) + ' = ' + n(Vn * (1 + eps / 100)) + ' V = V₀. 맞아.',
        traps: ['전압변동률은 정격전압 기준, 전압강하율도 수전단(부하 쪽) 기준. 분모는 "부하가 걸린 정격값"이야.'],
      };
    },
  });

  T({
    id: 'mc1-gen-noload-reverse',
    concept: 'mc-dc-gen',
    gen(r) {
      const eps = r.pick([4, 5, 6, 8, 10, 12, 15, 20]);
      const Vn = r.pick([100, 200, 220, 250, 400, 500]);
      const V0 = Vn * (1 + eps / 100);
      if (!F.isNice(V0, 1)) return null;
      const askNoload = r.chance(0.5);
      return {
        params: { eps, x: askNoload ? Vn : V0, askNoload },
        text: askNoload
          ? '정격전압 ' + q(Vn, 'V') + ', 전압변동률 ' + q(eps, '%') + '인 직류 발전기의 무부하 전압은?'
          : '무부하 전압이 ' + q(V0, 'V') + '이고 전압변동률이 ' + q(eps, '%') + '인 직류 발전기의 정격전압은?',
        formula: 'ε = (V₀ − Vn)/Vn × 100 → V₀ = Vn(1 + ε/100)',
        unit: 'V',
        answer: askNoload ? V0 : Vn,
        distractors: askNoload
          ? [
              { v: Vn * (1 - eps / 100), why: '빼 버렸어. 무부하 전압은 정격전압보다 높아.' },
              { v: Vn / (1 - eps / 100), why: '분모를 무부하 전압으로 놓고 풀었어. ε의 분모는 정격전압이야.' },
              { v: Vn + eps, why: '%를 볼트처럼 더했어.' },
              { v: Vn * (1 + (2 * eps) / 100), why: '변동률을 두 번 반영했어.' },
            ]
          : [
              { v: V0 * (1 - eps / 100), why: '무부하 전압에 ε만큼 빼면 안 돼. ε의 기준은 정격전압이라 나눠야 해.' },
              { v: V0 * (1 + eps / 100), why: '더했어. 정격전압은 무부하 전압보다 낮아.' },
              { v: V0 - eps, why: '%를 볼트처럼 뺐어.' },
              { v: V0 / (1 - eps / 100), why: '정격전압이 무부하 전압보다 커졌어. 방향이 거꾸로야.' },
            ],
        conclusion: askNoload ? 'V₀ = ' + n(Vn) + ' × ' + n(1 + eps / 100) + ' = ' + q(V0, 'V') : 'Vn = ' + n(V0) + ' / ' + n(1 + eps / 100) + ' = ' + q(Vn, 'V'),
        steps: [
          '전압변동률 ε = (V₀ − Vn)/Vn × 100. 여기서 V₀는 무부하 전압, Vn은 정격전압이야.',
          '식을 정리하면 V₀ = Vn × (1 + ε/100) = Vn × ' + n(1 + eps / 100) + '.',
          askNoload ? 'V₀ = ' + n(Vn) + ' × ' + n(1 + eps / 100) + ' = ' + q(V0, 'V') + '.' : '정격전압을 묻고 있으니 나눠: Vn = ' + n(V0) + ' ÷ ' + n(1 + eps / 100) + ' = ' + q(Vn, 'V') + '.',
        ],
        check: '(' + n(V0) + ' − ' + n(Vn) + ')/' + n(Vn) + ' × 100 = ' + n(eps) + '%. 문제의 값과 같아.',
        traps: ['정격전압을 구할 때 V₀ × (1 − ε/100)으로 계산하면 조금 다른 값이 나와. 반드시 나눠.'],
      };
    },
  });

  T({
    id: 'mc1-emf-per-conductor',
    concept: 'mc-dc-gen',
    gen(r) {
      const D = r.pick([0.2, 0.3, 0.4, 0.5, 0.6]);
      const N = r.pick([600, 900, 1200, 1500, 1800]);
      const B = r.pick([0.5, 0.6, 0.8, 1, 1.2]);
      const l = r.pick([0.2, 0.25, 0.3, 0.4, 0.5]);
      const v = (PI * D * N) / 60;
      const e = B * l * v;
      return {
        params: { D, N, B, l },
        text: '전기자 지름 ' + q(D, 'm') + ', 회전수 ' + q(N, 'rpm') + '인 직류기에서 공극 자속밀도가 ' + q(B, 'Wb/m²') + '일 때, 길이 ' + q(l, 'm') + '인 전기자 도체 1개에 유도되는 기전력은 약 몇 V야? (도체는 자속과 수직으로 움직인다고 봐)',
        formula: 'e = Blv,  v = πDN/60',
        unit: 'V',
        decimals: 2,
        answer: e,
        distractors: [
          { v: (B * l * D * N) / 60, why: 'π를 빠뜨렸어. 원 둘레는 πD야.' },
          { v: B * l * PI * D * N, why: '60으로 나누지 않았어. rpm은 분당이라 초당 속도로 바꿔야 해.' },
          { v: e / 2, why: '지름 대신 반지름을 넣었어. 둘레는 π × 지름이야.' },
          { v: e * 2, why: '지름 대신 2D(2πD)를 썼어.' },
        ],
        conclusion: 'e = Blv = ' + n(B) + ' × ' + n(l) + ' × ' + n(v, 2) + ' ≈ ' + q(e, 'V', 2),
        steps: [
          '도체 1개가 자속을 가로지를 때 e = Blv야 (B 자속밀도, l 도체 길이, v 도체 속도).',
          '속도 v는 전기자 표면의 속도: 한 바퀴 길이 πD × 초당 회전수 N/60 = π × ' + n(D) + ' × ' + n(N) + ' ÷ 60 ≈ ' + q(v, 'm/s', 2) + '.',
          'e = ' + n(B) + ' × ' + n(l) + ' × ' + n(v, 2) + ' ≈ ' + q(e, 'V', 2) + '.',
        ],
        check: 'Wb/m² × m × m/s = Wb/s = V. 단위가 볼트로 맞아.',
        traps: ['rpm → m/s는 πDN/60. D가 cm로 주어지면 m로 먼저 바꿔.'],
      };
    },
  });

  T({
    id: 'mc1-commutator-voltage',
    concept: 'mc-dc-gen',
    gen(r) {
      const p = r.pick([4, 6, 8, 10]);
      const K = r.pick([90, 100, 120, 144, 150, 160, 180, 200, 240]);
      const E = r.pick([220, 330, 440, 500, 600, 750]);
      const e = (p * E) / K;
      if (!F.isNice(e, 2)) return null;
      return {
        params: { p, K, E },
        text: p + '극 직류 발전기의 유기기전력이 ' + q(E, 'V') + ', 정류자 편수가 ' + K + '개야. 정류자 편 사이의 평균전압은?',
        formula: '정류자 편간 평균전압 e = pE/K',
        unit: 'V',
        answer: e,
        distractors: [
          { v: E / K, why: '극수를 빠뜨렸어. 브러시 사이(한 극 간격)에 걸리는 E를 K/p개 편이 나눠 가져.' },
          { v: (p * E) / (2 * K), why: '2로 한 번 더 나눴어. 한 극 간격의 편 수는 K/p야.' },
          { v: (2 * p * E) / K, why: '2배를 했어. e = pE/K야.' },
          { v: E / p, why: '정류자 편수를 쓰지 않았어.' },
          { v: (2 * E) / K, why: '극수 대신 2를 곱했어.' },
        ],
        conclusion: 'e = ' + p + ' × ' + n(E) + ' / ' + K + ' = ' + q(e, 'V'),
        steps: [
          '정류자 편은 K개, 브러시는 극 간격마다 있어. 이웃한 +, − 브러시 사이에는 K/p개의 편이 직렬로 있어.',
          '그 사이 전체 전압이 E니까 편 하나 사이의 평균전압은 E ÷ (K/p) = pE/K.',
          'e = ' + p + ' × ' + n(E) + ' ÷ ' + K + ' = ' + q(e, 'V') + '.',
        ],
        check: n(e) + ' V × 극 간격의 편 수 (' + K + '/' + p + ') = ' + n(E) + ' V. 맞아.',
        traps: ['편간 전압이 너무 높으면 불꽃(섬락)이 생겨서 편수를 늘려 낮춰.'],
      };
    },
  });

  T({
    id: 'mc1-armature-at',
    concept: 'mc-dc-gen',
    gen(r) {
      const p = r.pick([4, 6, 8]);
      const Z = r.pick([240, 360, 480, 600, 720]);
      const wave = r.chance(0.5);
      const a = wave ? 2 : p;
      const Ia = r.pick([48, 96, 120, 240, 360]);
      const alpha = r.pick([10, 15, 20, 30]);
      const demag = r.chance(0.5);
      const total = (Z / (2 * p)) * (Ia / a);
      const beta = 180 - 2 * alpha;
      const ans = total * ((demag ? 2 * alpha : beta) / 180);
      if (!F.isNice(ans, 1)) return null;
      const nm = demag ? '감자 기자력' : '교차 기자력';
      return {
        params: { p, Z, a, Ia, alpha, demag },
        text: p + '극 ' + (wave ? '파권' : '중권') + ' 직류기의 전기자 총 도체 수가 ' + Z + ', 전기자 전류가 ' + q(Ia, 'A') + '야. 브러시를 중성축에서 전기각 ' + alpha + '°만큼 옮겼을 때 매 극당 ' + nm + '은 몇 AT야?',
        formula: '극당 전기자 기자력 = (Z/2p)(Ia/a),  감자분 = × 2α/180,  교차분 = × (180 − 2α)/180',
        unit: 'AT',
        answer: ans,
        distractors: [
          { v: total * ((demag ? beta : 2 * alpha) / 180), why: '감자 기자력과 교차 기자력을 바꿨어. 2α 범위의 도체가 감자, 나머지가 교차야.' },
          { v: total * ((demag ? alpha : 180 - alpha) / 180), why: '2α 대신 α만 썼어. 감자 작용을 하는 범위는 중성축 양쪽을 합쳐 2α야.' },
          { v: ans * a, why: '전기자 전류를 병렬회로 수 a로 나누지 않았어. 도체 1개에는 Ia/a만 흘러.' },
          { v: total, why: '극당 전체 전기자 기자력을 답했어. 각도에 따라 감자·교차로 나눠야 해.' },
          { v: ans * 2, why: '도체 2개가 1턴인 것을 빠뜨렸어(Z/2p).' },
        ],
        conclusion: nm + ' = ' + n(total) + ' × ' + (demag ? 2 * alpha : beta) + '/180 = ' + q(ans, 'AT'),
        steps: [
          '도체 1개에 흐르는 전류는 Ia/a = ' + n(Ia) + ' ÷ ' + a + ' = ' + q(Ia / a, 'A') + '. (' + (wave ? '파권 a = 2' : '중권 a = p = ' + p) + ')',
          '도체 2개가 코일 1턴이라 극당 기자력 = (Z/2p) × Ia/a = ' + n(Z / (2 * p)) + ' × ' + n(Ia / a) + ' = ' + q(total, 'AT') + '.',
          (demag ? '감자분은 중성축 양쪽 α씩, 모두 2α = ' + 2 * alpha + '° 범위야.' : '교차분은 나머지 180 − 2α = ' + beta + '° 범위야.'),
          nm + ' = ' + n(total) + ' × ' + (demag ? 2 * alpha : beta) + ' ÷ 180 = ' + q(ans, 'AT') + '.',
        ],
        check: '감자분 + 교차분 = 극당 전체 ' + n(total) + ' AT가 되어야 해. ' + n((total * 2 * alpha) / 180, 2) + ' + ' + n((total * beta) / 180, 2) + ' = ' + n(total) + '.',
        traps: ['전기각과 기하각은 달라: 전기각 = 기하각 × p/2. 이 문제는 전기각으로 줬어.'],
      };
    },
  });

  // ───────── 직류전동기: 토크·속도 ─────────
  T({
    id: 'mc1-motor-torque-z',
    concept: 'mc-dc-motor',
    gen(r) {
      const p = r.pick([4, 6, 8]);
      const Z = r.pick([240, 300, 360, 400, 500, 600]);
      const phi = r.pick([0.01, 0.02, 0.025, 0.05]);
      const Ia = r.pick([20, 40, 50, 60, 100]);
      const wave = r.chance(0.5);
      const a = wave ? 2 : p;
      const Tq = (p * Z * phi * Ia) / (2 * PI * a);
      return {
        params: { p, Z, phi, Ia, a },
        text: p + '극 ' + (wave ? '파권' : '중권') + ' 직류 전동기의 총 도체 수가 ' + Z + ', 극당 자속이 ' + q(phi, 'Wb') + ', 전기자 전류가 ' + q(Ia, 'A') + '야. 발생 토크는 약 몇 N·m야?',
        formula: 'T = pZΦIa / (2πa)',
        unit: 'N·m',
        decimals: 2,
        answer: Tq,
        distractors: [
          { v: (p * Z * phi * Ia) / a, why: '2π를 빠뜨렸어.' },
          { v: (p * Z * phi * Ia) / (60 * a), why: '유기기전력 식처럼 60으로 나눴어. 토크 식에는 2π가 들어가.' },
          { v: (p * Z * phi * Ia) / (2 * PI * (wave ? p : 2)), why: '병렬회로 수를 거꾸로 골랐어. ' + (wave ? '파권은 a = 2' : '중권은 a = p') + '야.' },
          { v: (Z * phi * Ia) / (2 * PI * a), why: '극수 p를 빠뜨렸어.' },
          { v: (p * Z * phi * Ia) / (2 * PI * a) / 9.8, why: 'kg·m로 바꾼 값이야. 문제는 N·m를 물었어.' },
        ],
        conclusion: 'T = ' + p + ' × ' + Z + ' × ' + n(phi) + ' × ' + n(Ia) + ' / (2π × ' + a + ') ≈ ' + q(Tq, 'N·m', 2),
        steps: [
          '토크는 "출력 ÷ 각속도": T = EIa/ω. E = pZΦN/(60a), ω = 2πN/60을 넣으면 N과 60이 약분돼 T = pZΦIa/(2πa).',
          (wave ? '파권은 a = 2.' : '중권은 a = p = ' + p + '.'),
          'T = ' + p + ' × ' + Z + ' × ' + n(phi) + ' × ' + n(Ia) + ' ÷ (2π × ' + a + ') ≈ ' + q(Tq, 'N·m', 2) + '.',
        ],
        check: '1000 rpm이라 치면 E×Ia = T×ω가 되어야 해: E = ' + n((p * Z * phi * 1000) / (60 * a), 2) + ' V, E·Ia = ' + n(((p * Z * phi * 1000) / (60 * a)) * Ia, 1) + ' W ≈ ' + n(Tq, 2) + ' × ' + n((2 * PI * 1000) / 60, 2) + '. 맞아.',
        traps: ['회전수가 없어도 토크는 구해져. T ∝ Φ·Ia.'],
      };
    },
  });

  T({
    id: 'mc1-motor-torque-emf',
    concept: 'mc-dc-motor',
    gen(r) {
      const V = r.pick([100, 200, 220, 440]);
      const Ia = r.pick([20, 40, 50, 100]);
      const Ra = r.pick([0.1, 0.2, 0.25, 0.5]);
      const N = r.pick([600, 900, 1000, 1200, 1500, 1800]);
      const E = V - Ia * Ra;
      if (Ia * Ra < V * 0.03 || Ia * Ra > V * 0.15) return null;
      const Tq = (E * Ia * 60) / (2 * PI * N);
      return {
        params: { V, Ia, Ra, N },
        text: '단자전압 ' + q(V, 'V') + ', 전기자 저항 ' + q(Ra, 'Ω') + '인 타여자 직류 전동기가 전기자 전류 ' + q(Ia, 'A') + ', 회전수 ' + q(N, 'rpm') + '으로 운전 중이야. 전기자에서 발생하는 토크는 약 몇 N·m야? (브러시 강하 무시)',
        formula: 'E = V − IaRa,  P = EIa,  T = 60P/(2πN)',
        unit: 'N·m',
        decimals: 2,
        answer: Tq,
        distractors: [
          { v: (V * Ia * 60) / (2 * PI * N), why: '역기전력 대신 단자전압을 곱했어. 토크로 바뀌는 전력은 EIa야.' },
          { v: ((V + Ia * Ra) * Ia * 60) / (2 * PI * N), why: '전압강하를 더했어. 전동기의 E는 V보다 작아.' },
          { v: (E * Ia) / (2 * PI * N), why: '60을 빠뜨렸어. ω = 2πN/60이야.' },
          { v: (E * Ia * 60) / N, why: '2π를 빠뜨렸어.' },
          { v: (E * Ia * 60) / (2 * PI * N) / 9.8, why: 'kg·m로 바꾼 값이야. 문제는 N·m를 물었어.' },
        ],
        conclusion: 'E = ' + n(E) + ' V → T = 60 × ' + n(E * Ia) + ' / (2π × ' + n(N) + ') ≈ ' + q(Tq, 'N·m', 2),
        steps: [
          '역기전력: E = V − IaRa = ' + n(V) + ' − ' + n(Ia) + ' × ' + n(Ra) + ' = ' + q(E, 'V') + '.',
          '기계적인 일로 바뀌는 전력(발생 전력): P = EIa = ' + n(E) + ' × ' + n(Ia) + ' = ' + q(E * Ia, 'W') + '.',
          '토크 T = P/ω, ω = 2πN/60 → T = 60 × ' + n(E * Ia) + ' ÷ (2π × ' + n(N) + ') ≈ ' + q(Tq, 'N·m', 2) + '.',
        ],
        check: '입력 VIa = ' + n(V * Ia) + ' W에서 전기자 동손 Ia²Ra = ' + n(Ia * Ia * Ra) + ' W를 빼면 ' + n(E * Ia) + ' W = EIa. 맞아.',
        traps: ['입력 전력 VIa를 그대로 쓰면 동손만큼 크게 나와.'],
      };
    },
  });

  T({
    id: 'mc1-motor-torque-change',
    concept: 'mc-dc-motor',
    gen(r) {
      const series = r.chance(0.5);
      const askT = r.chance(0.5);
      const k = r.pick([0.5, 1.5, 2, 3]);
      const nm = series ? '직권' : '분권';
      const cond = series ? '자기포화는 무시' : '단자전압과 계자전류는 일정';
      let ans;
      let dis;
      if (askT) {
        ans = series ? k * k : k;
        dis = series
          ? [
              { v: k, why: '분권 전동기처럼 봤어. 직권은 자속도 전류에 비례해서 토크가 I²에 비례해.' },
              { v: Math.sqrt(k), why: '제곱근을 씌웠어. 토크에서 전류를 구할 때 쓰는 꼴이야.' },
              { v: 1 / (k * k), why: '반비례로 뒤집었어.' },
              { v: k * k * k, why: '세제곱으로 계산했어.' },
            ]
          : [
              { v: k * k, why: '직권 전동기처럼 봤어. 분권은 자속이 일정해서 토크가 전류에 그냥 비례해.' },
              { v: Math.sqrt(k), why: '제곱근을 씌웠어.' },
              { v: 1 / k, why: '반비례로 뒤집었어.' },
              { v: k * k * k, why: '세제곱으로 계산했어.' },
            ];
      } else {
        ans = series ? Math.sqrt(k) : k;
        dis = series
          ? [
              { v: k, why: '분권 전동기처럼 봤어. 직권은 T ∝ I²라서 전류는 토크의 제곱근에 비례해.' },
              { v: k * k, why: '제곱을 했어. 전류를 구할 땐 제곱근이야.' },
              { v: 1 / Math.sqrt(k), why: '반비례로 뒤집었어.' },
              { v: 1 / k, why: '반비례로 착각했어.' },
            ]
          : [
              { v: Math.sqrt(k), why: '직권 전동기처럼 제곱근을 씌웠어. 분권은 자속이 일정해.' },
              { v: k * k, why: '제곱을 했어. 분권은 T ∝ I야.' },
              { v: 1 / k, why: '반비례로 뒤집었어.' },
              { v: 1 / (k * k), why: '제곱에 반비례로 봤어.' },
            ];
      }
      return {
        params: { series, askT, k },
        text: askT
          ? '직류 ' + nm + ' 전동기의 전기자 전류가 처음의 ' + n(k) + '배가 되면 토크는 몇 배야? (' + cond + ')'
          : '직류 ' + nm + ' 전동기의 토크를 처음의 ' + n(k) + '배로 만들려면 전기자 전류는 몇 배가 되어야 해? (' + cond + ')',
        formula: 'T = kΦIa  →  분권 T ∝ Ia,  직권 T ∝ Ia²',
        label: times,
        answer: ans,
        distractors: dis,
        conclusion: nm + ' 전동기: ' + (series ? (askT ? 'T ∝ I² → ' + n(k) + '² = ' : 'I ∝ √T → √' + n(k) + ' = ') : (askT ? 'T ∝ I → ' : 'I ∝ T → ')) + times(ans),
        steps: [
          '직류 전동기의 토크는 T = kΦIa (자속 × 전기자 전류)야.',
          series ? '직권은 계자코일에 전기자 전류가 그대로 흘러서 Φ ∝ Ia. 그래서 T ∝ Ia².' : '분권은 계자가 전원에 병렬이라 Φ가 일정. 그래서 T ∝ Ia.',
          (askT ? '전류 ' + n(k) + '배 → 토크 ' : '토크 ' + n(k) + '배 → 전류 ') + times(ans) + '.',
        ],
        check: askT ? 'Φ 배율(' + (series ? n(k) : '1') + ') × Ia 배율(' + n(k) + ') = ' + n(series ? k * k : k) + '배. 맞아.' : '구한 전류 배율을 토크식에 다시 넣으면 ' + n(series ? ans * ans : ans, 3) + '배 = 원하는 토크 배율. 맞아.',
        traps: ['직권: T ∝ I², T ∝ 1/N².  분권: T ∝ I, T ∝ 1/N.'],
      };
    },
  });

  T({
    id: 'mc1-motor-series-speed',
    concept: 'mc-dc-motor',
    gen(r) {
      const V = r.pick([200, 220, 250]);
      const R = r.pick([0.2, 0.25, 0.4, 0.5]);
      const I1 = r.pick([40, 50, 60, 80]);
      const k = r.pick([0.5, 0.8, 1.25, 1.5]);
      const I2 = I1 * k;
      const N1 = r.pick([600, 900, 1000, 1200]);
      const E1 = V - I1 * R;
      const E2 = V - I2 * R;
      if (E2 < V * 0.7) return null;
      const N2 = ((N1 * E2) / E1) * (I1 / I2);
      return {
        params: { V, R, I1, I2, N1 },
        text: '단자전압 ' + q(V, 'V') + ', 전기자 저항과 직권 계자 저항의 합이 ' + q(R, 'Ω') + '인 직권 전동기가 전류 ' + q(I1, 'A') + '일 때 ' + q(N1, 'rpm') + '으로 돌아. 부하가 바뀌어 전류가 ' + q(I2, 'A') + '가 되면 회전수는 약 몇 rpm이야? (자속은 전류에 비례, 브러시 강하 무시)',
        formula: 'N ∝ E/Φ,  E = V − I(Ra + Rs),  직권은 Φ ∝ I',
        unit: 'rpm',
        decimals: 1,
        answer: N2,
        distractors: [
          { v: (N1 * E2) / E1, why: '자속이 일정하다고 봤어(분권처럼). 직권은 전류가 바뀌면 자속도 바뀌어.' },
          { v: (N1 * I1) / I2, why: '역기전력 변화를 빠뜨렸어. E₂/E₁도 곱해야 해.' },
          { v: ((N1 * E2) / E1) * (I2 / I1), why: '자속 비를 곱했어. 속도는 자속에 반비례야.' },
          { v: ((N1 * E1) / E2) * (I1 / I2), why: '역기전력 비를 뒤집었어.' },
        ],
        conclusion: 'N₂ = ' + n(N1) + ' × (' + n(E2) + '/' + n(E1) + ') × (' + n(I1) + '/' + n(I2) + ') ≈ ' + q(N2, 'rpm', 1),
        steps: [
          '직류 전동기 속도는 N ∝ E/Φ (E 역기전력, Φ 자속)야.',
          'E₁ = ' + n(V) + ' − ' + n(I1) + '×' + n(R) + ' = ' + q(E1, 'V') + ',  E₂ = ' + n(V) + ' − ' + n(I2) + '×' + n(R) + ' = ' + q(E2, 'V') + '.',
          '직권은 자속이 전류에 비례하니까 Φ₂/Φ₁ = ' + n(I2) + '/' + n(I1) + '. 속도에는 반대로 곱해.',
          'N₂ = ' + n(N1) + ' × ' + n(E2) + '/' + n(E1) + ' × ' + n(I1) + '/' + n(I2) + ' ≈ ' + q(N2, 'rpm', 1) + '.',
        ],
        check: '전류가 ' + (I2 > I1 ? '늘면 자속이 세져서 느려져야' : '줄면 자속이 약해져서 빨라져야') + ' 해. ' + n(N2, 1) + (I2 > I1 ? ' < ' : ' > ') + n(N1) + ', 맞아.',
        traps: ['직권 전동기는 무부하에서 전류가 거의 0이 되어 속도가 위험하게 올라가. 그래서 벨트 운전을 하지 않아.'],
      };
    },
  });

  T({
    id: 'mc1-motor-speed-reg',
    concept: 'mc-dc-motor',
    gen(r) {
      const V = r.pick([100, 110, 200, 220]);
      const Ra = r.pick([0.1, 0.2, 0.25, 0.4, 0.5]);
      const Ia = r.pick([20, 25, 40, 50]);
      const drop = Ia * Ra;
      if (drop < V * 0.03 || drop > V * 0.2) return null;
      const Nn = r.pick([1000, 1200, 1500, 1800]);
      const delta = (drop / (V - drop)) * 100;
      return {
        params: { V, Ra, Ia, Nn },
        text: '단자전압 ' + q(V, 'V') + ', 전기자 저항 ' + q(Ra, 'Ω') + '인 분권 전동기가 정격 전기자 전류 ' + q(Ia, 'A') + '에서 ' + q(Nn, 'rpm') + '으로 돌아. 속도변동률은 약 몇 %야? (자속 일정, 무부하 전기자 전류는 0으로 봐)',
        formula: 'δ = (N₀ − Nn)/Nn × 100,  N ∝ V − IaRa',
        unit: '%',
        decimals: 2,
        answer: delta,
        minGap: 0.01,
        distractors: [
          { v: (drop / V) * 100, why: '단자전압으로 나눴어. 속도변동률의 분모는 정격 속도(∝ 정격 때의 역기전력 V − IaRa)야.' },
          { v: ((V - drop) / V) * 100, why: '정격 속도가 무부하 속도의 몇 %인지 구했어.' },
          { v: drop, why: '전압강하(V)를 그대로 %라고 답했어.' },
          { v: (drop / (V + drop)) * 100, why: '역기전력을 V + IaRa로 잡았어. 전동기는 V − IaRa야.' },
          { v: ((2 * drop) / (V - drop)) * 100, why: '전압강하를 두 번 반영했어.' },
        ],
        conclusion: 'δ = ' + n(drop) + ' / ' + n(V - drop) + ' × 100 ≈ ' + q(delta, '%', 2),
        steps: [
          '속도변동률은 δ = (무부하 속도 N₀ − 정격 속도 Nn)/Nn × 100이야.',
          '자속이 일정하면 속도는 역기전력에 비례해. 무부하: E₀ = V = ' + q(V, 'V') + ', 정격: En = V − IaRa = ' + q(V - drop, 'V') + '.',
          'N₀/Nn = E₀/En이므로 δ = (E₀ − En)/En × 100 = ' + n(drop) + ' ÷ ' + n(V - drop) + ' × 100 ≈ ' + q(delta, '%', 2) + '.',
        ],
        check: 'N₀ = ' + n(Nn) + ' × ' + n(V) + '/' + n(V - drop) + ' ≈ ' + n((Nn * V) / (V - drop), 1) + ' rpm. (N₀ − Nn)/Nn × 100 ≈ ' + n(delta, 2) + '%. 맞아.',
        traps: ['정격 회전수는 답에 안 쓰여(비율이라 약분돼). 있다고 꼭 써야 하는 건 아니야.'],
      };
    },
  });

  T({
    id: 'mc1-motor-start-res',
    concept: 'mc-dc-motor',
    gen(r) {
      const V = r.pick([100, 110, 200, 220, 440]);
      const In = r.pick([20, 25, 40, 50, 100]);
      const Ra = r.pick([0.1, 0.2, 0.25, 0.5]);
      const k = r.pick([1.25, 1.5, 2]);
      const Is = k * In;
      const R = V / Is - Ra;
      if (R < 0.5 || !F.isNice(R, 2)) return null;
      return {
        params: { V, In, Ra, k },
        text: '단자전압 ' + q(V, 'V') + ', 정격 전기자 전류 ' + q(In, 'A') + ', 전기자 저항 ' + q(Ra, 'Ω') + '인 직류 전동기를 기동할 때 기동 전류를 정격의 ' + n(k) + '배로 제한하려면 전기자에 직렬로 넣어야 할 기동저항은?',
        formula: '기동 순간 E = 0 → Is = V/(Ra + R) → R = V/Is − Ra',
        unit: 'Ω',
        answer: R,
        distractors: [
          { v: V / Is, why: '전기자 저항 Ra를 빼지 않았어. 회로의 전체 저항이 V/Is야.' },
          { v: V / Is + Ra, why: 'Ra를 더했어. 전체 저항에서 Ra를 빼야 기동저항이야.' },
          { v: V / In - Ra, why: '정격전류로 제한했어. 문제는 정격의 ' + n(k) + '배까지 허용해.' },
          { v: Is * Ra, why: '기동전류에 Ra를 곱한 전압을 답했어. 구하는 건 저항이야.' },
          { v: V / (In / k) - Ra, why: '배율을 나눴어. 허용 전류는 In × ' + n(k) + '야.' },
        ],
        conclusion: 'R = ' + n(V) + '/' + n(Is) + ' − ' + n(Ra) + ' = ' + q(R, 'Ω'),
        steps: [
          '기동 순간에는 아직 안 돌아서 역기전력 E = 0이야. 그래서 전류를 막는 건 저항뿐이야.',
          '허용 기동전류 Is = ' + n(k) + ' × ' + n(In) + ' = ' + q(Is, 'A') + '.',
          '전체 저항 = V/Is = ' + n(V / Is, 4) + ' Ω, 기동저항 R = ' + n(V / Is, 4) + ' − ' + n(Ra) + ' = ' + q(R, 'Ω') + '.',
        ],
        check: 'V/(Ra + R) = ' + n(V) + '/' + n(Ra + R, 4) + ' = ' + n(V / (Ra + R), 2) + ' A = 허용 기동전류. 맞아.',
        traps: ['기동 때 저항을 최대로, 계자저항은 최소(자속 최대 → 토크 큼)로 둬.'],
      };
    },
  });

  T({
    id: 'mc1-motor-speed-ratio',
    concept: 'mc-dc-motor',
    gen(r) {
      const a = r.pick([0.5, 0.8, 0.9, 1.1, 1.2]);
      const b = r.pick([0.5, 0.6, 0.8, 1.25, 1.5, 2]);
      const ans = a / b;
      if (Math.abs(a - b) < 1e-9 || Math.abs(ans - 1) < 0.05) return null;
      return {
        params: { a, b },
        text: '직류 타여자 전동기의 전기자 전압을 ' + n(a) + '배, 계자 자속을 ' + n(b) + '배로 바꾸면 회전수는 약 몇 배가 될까? (전기자 저항 강하는 무시)',
        formula: 'N ∝ (V − IaRa)/Φ ≈ V/Φ',
        label: times,
        answer: ans,
        distractors: [
          { v: a * b, why: '자속을 곱했어. 속도는 자속에 반비례해.' },
          { v: b / a, why: '분자와 분모를 뒤집었어.' },
          { v: a, why: '자속 변화를 빠뜨렸어.' },
          { v: 1 / b, why: '전압 변화를 빠뜨렸어.' },
          { v: (a * a) / b, why: '전압을 제곱했어.' },
        ],
        conclusion: 'N ∝ V/Φ → ' + n(a) + ' / ' + n(b) + ' ≈ ' + times(ans),
        steps: [
          '전동기 속도는 N ∝ (V − IaRa)/Φ. 저항 강하를 무시하면 N ∝ V/Φ야.',
          '전압이 ' + n(a) + '배면 속도도 ' + n(a) + '배, 자속이 ' + n(b) + '배면 속도는 1/' + n(b) + '배.',
          '합치면 ' + n(a) + ' ÷ ' + n(b) + ' ≈ ' + times(ans) + '.',
        ],
        check: '역기전력 E = kΦN이니까 ΦN 배율 = ' + n(b) + ' × ' + n(ans, 4) + ' ≈ ' + n(a) + ' = 전압 배율. 맞아.',
        traps: ['자속을 줄이면(계자저항 증가) 속도는 오히려 올라가.'],
      };
    },
  });

  T({
    id: 'mc1-motor-power-torque',
    concept: 'mc-dc-motor',
    gen(r) {
      const kg = r.chance(0.5);
      const Tq = kg ? r.pick([2, 5, 8, 10, 15, 20]) : r.pick([20, 50, 80, 100, 150, 200]);
      const N = r.pick([600, 900, 1000, 1200, 1500, 1800]);
      const g = kg ? 9.8 : 1;
      const P = (2 * PI * N * Tq * g) / 60 / 1000;
      const unit = kg ? 'kg·m' : 'N·m';
      return {
        params: { Tq, N, kg },
        text: '직류 전동기가 ' + q(N, 'rpm') + '에서 ' + q(Tq, unit) + '의 토크를 내고 있어. 이때 기계적 출력은 약 몇 kW야?' + (kg ? ' (1 kg·m = 9.8 N·m)' : ''),
        formula: 'P = ωT = 2πNT/60 [W]  (T는 N·m)',
        unit: 'kW',
        decimals: 2,
        answer: P,
        distractors: [
          { v: (2 * PI * N * Tq * (kg ? 1 : 9.8)) / 60000, why: kg ? 'kg·m를 N·m로 바꾸지 않았어(×9.8).' : 'N·m인데 9.8을 곱했어. 그건 kg·m일 때야.' },
          { v: (N * Tq * g) / 60000, why: '2π를 빠뜨렸어.' },
          { v: (2 * PI * N * Tq * g) / 1000, why: '60으로 나누지 않았어. N이 분당 회전수야.' },
          { v: (2 * PI * N * Tq * g) / 60 / 746, why: 'kW가 아니라 마력(HP = 746 W)으로 나눴어.' },
        ],
        conclusion: 'P = 2π × ' + n(N) + ' × ' + n(Tq * g) + ' / 60 ≈ ' + q(P, 'kW', 2),
        steps: [
          '출력 = 토크 × 각속도(P = ωT). ω = 2πN/60 [rad/s].',
          kg ? '토크를 N·m로 바꿔: ' + n(Tq) + ' × 9.8 = ' + q(Tq * g, 'N·m') + '.' : '토크가 이미 N·m라 그대로 써.',
          'P = 2π × ' + n(N) + ' ÷ 60 × ' + n(Tq * g) + ' ≈ ' + n(P * 1000, 1) + ' W = ' + q(P, 'kW', 2) + '.',
        ],
        check: kg ? '암산식 P ≈ 1.026 × N × T = 1.026 × ' + n(N) + ' × ' + n(Tq) + ' ≈ ' + n(1.026 * N * Tq, 0) + ' W. 거의 같아.' : 'T = P/ω = ' + n(P * 1000, 1) + ' ÷ ' + n((2 * PI * N) / 60, 2) + ' ≈ ' + n(Tq) + ' N·m. 처음 값이 나와.',
        traps: ['T[kg·m] = 0.975 × P[W]/N[rpm]. 거꾸로 P = 1.026NT.'],
      };
    },
  });

  T({
    id: 'mc1-dc-efficiency',
    concept: 'mc-dc-motor',
    gen(r) {
      const motor = r.chance(0.5);
      const P = r.pick([10, 20, 30, 40, 50, 100]);
      const L = r.pick([1, 2, 2.5, 4, 5]) * (P >= 40 ? 2 : 1);
      if (L > P * 0.25) return null;
      const eta = motor ? ((P - L) / P) * 100 : (P / (P + L)) * 100;
      return {
        params: { motor, P, L },
        text: motor
          ? '입력 ' + q(P, 'kW') + '인 직류 전동기의 전체 손실이 ' + q(L, 'kW') + '야. 규약 효율은 약 몇 %야?'
          : '출력 ' + q(P, 'kW') + '인 직류 발전기의 전체 손실이 ' + q(L, 'kW') + '야. 규약 효율은 약 몇 %야?',
        formula: '전동기 η = (입력 − 손실)/입력,  발전기 η = 출력/(출력 + 손실)',
        unit: '%',
        decimals: 2,
        answer: eta,
        minGap: 0.004,
        distractors: [
          { v: motor ? (P / (P + L)) * 100 : ((P - L) / P) * 100, why: motor ? '발전기 식을 썼어. 전동기는 입력(전기)이 주어지니 입력에서 손실을 빼.' : '전동기 식을 썼어. 발전기는 출력(전기)이 주어지니 분모에 손실을 더해.' },
          { v: (L / P) * 100, why: '손실이 차지하는 비율을 구했어.' },
          { v: ((P - L) / (P + L)) * 100, why: '분자에서 빼고 분모에도 더했어. 손실은 한 번만 반영해.' },
          { v: (P / (P + 2 * L)) * 100, why: '손실을 두 번 더했어.' },
        ],
        conclusion: (motor ? 'η = (' + n(P) + ' − ' + n(L) + ')/' + n(P) : 'η = ' + n(P) + '/(' + n(P) + ' + ' + n(L) + ')') + ' × 100 ≈ ' + q(eta, '%', 2),
        steps: [
          '규약 효율은 "전기 쪽 값은 재기 쉽다"는 점을 이용해. 전동기는 전기 입력, 발전기는 전기 출력을 기준으로 해.',
          motor ? '전동기: 출력 = 입력 − 손실 = ' + q(P - L, 'kW') + '.' : '발전기: 입력 = 출력 + 손실 = ' + q(P + L, 'kW') + '.',
          'η = ' + (motor ? n(P - L) + ' ÷ ' + n(P) : n(P) + ' ÷ ' + n(P + L)) + ' × 100 ≈ ' + q(eta, '%', 2) + '.',
        ],
        check: '효율은 100%보다 작아야 하고, 손실이 클수록 낮아져. ' + n(eta, 2) + '%로 맞아.',
        traps: ['"전동기 = (입력 − 손실)/입력, 발전기 = 출력/(출력 + 손실)".'],
      };
    },
  });
})(globalThis.GISA);
