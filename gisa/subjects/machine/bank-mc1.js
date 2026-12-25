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

  // ───────── 변압기: 전압변동률 ─────────
  T({
    id: 'mc1-reg-leadlag',
    concept: 'mc-tr-reg',
    gen(r) {
      const p = r.pick([1.5, 2, 2.5, 3, 4]);
      const qx = r.pick([1, 1.5, 3, 4, 5, 6]);
      const [c, s] = r.pick([[0.8, 0.6], [0.6, 0.8]]);
      const lead = r.chance(0.6);
      const e = lead ? p * c - qx * s : p * c + qx * s;
      if (e < 0.25) return null;
      return {
        params: { p, q: qx, pf: c, lead },
        text: '%저항강하 ' + q(p, '%') + ', %리액턴스강하 ' + q(qx, '%') + '인 변압기에 역률 ' + n(c) + '(' + (lead ? '진상, 앞선' : '지상, 뒤진') + ') 정격부하를 걸었어. 전압변동률은?',
        formula: 'ε ≈ p cosθ ± q sinθ  (지상 +, 진상 −)',
        unit: '%',
        answer: e,
        distractors: [
          { v: Math.abs(lead ? p * c + qx * s : p * c - qx * s), why: lead ? '지상 역률의 +를 썼어. 진상이면 q sinθ를 빼.' : '진상 역률의 −를 썼어. 지상이면 q sinθ를 더해.' },
          { v: Math.abs(lead ? p * s - qx * c : p * s + qx * c), why: 'p와 q에 붙는 cos·sin을 바꿨어. 저항(p)은 cos, 리액턴스(q)는 sin이야.' },
          { v: p + qx, why: '역률을 반영하지 않고 더했어.' },
          { v: Math.sqrt(p * p + qx * qx), why: '%임피던스(√(p² + q²))를 답했어.' },
          { v: p * c, why: '리액턴스 몫(q sinθ)을 빠뜨렸어.' },
        ],
        conclusion: 'ε = ' + n(p) + '×' + n(c) + (lead ? ' − ' : ' + ') + n(qx) + '×' + n(s) + ' = ' + q(e, '%'),
        steps: [
          '역률 cosθ = ' + n(c) + '이면 sinθ = √(1 − cos²θ) = ' + n(s) + '.',
          (lead ? '진상(전류가 앞섬, 콘덴서성)이면 리액턴스 강하가 전압을 올려 주는 방향이라 ε = p cosθ − q sinθ.' : '지상(전류가 뒤짐, 모터성)이면 ε = p cosθ + q sinθ.'),
          'ε = ' + n(p * c) + (lead ? ' − ' : ' + ') + n(qx * s) + ' = ' + q(e, '%') + '.',
        ],
        check: '전압변동률의 크기는 %임피던스 ' + n(Math.sqrt(p * p + qx * qx), 2) + '%를 넘을 수 없어. ' + n(e) + '%, 맞아.',
        traps: ['문제에서 "앞선/뒤진"을 먼저 표시해 두고 부호를 정해.'],
      };
    },
  });

  T({
    id: 'mc1-reg-max',
    concept: 'mc-tr-reg',
    gen(r) {
      const [p, qx, z] = r.pick([[3, 4, 5], [4, 3, 5], [1.5, 2, 2.5], [2, 1.5, 2.5], [6, 8, 10], [1.2, 1.6, 2], [2.4, 1.8, 3], [5, 12, 13], [1.8, 2.4, 3]]);
      const askPf = r.chance(0.5);
      const ans = askPf ? p / z : z;
      return {
        params: { p, q: qx, askPf },
        text: '%저항강하 ' + q(p, '%') + ', %리액턴스강하 ' + q(qx, '%') + '인 변압기가 있어. 부하의 지상 역률을 바꿀 때 ' + (askPf ? '전압변동률이 최대가 되는 역률(cosθ)은 약 얼마야?' : '전압변동률의 최댓값은?'),
        formula: 'ε = p cosθ + q sinθ → 최대 √(p² + q²), 그때 cosθ = p/√(p² + q²)',
        unit: askPf ? '' : '%',
        decimals: askPf ? 3 : 2,
        answer: ans,
        distractors: askPf
          ? [
              { v: qx / z, why: 'sinθ 값(q/√(p²+q²))을 답했어. 역률은 p 쪽이야.' },
              { v: p / (p + qx), why: '분모를 p + q로 했어. √(p² + q²)야.' },
              { v: 1, why: '역률 1에서 최대라고 봤어. 그때 변동률은 p뿐이라 최대가 아니야.' },
              { v: p < qx ? p / qx : qx / p, why: '두 강하의 비(tan 값)를 답했어.' },
            ]
          : [
              { v: p + qx, why: 'p + q로 그냥 더했어. cosθ와 sinθ가 동시에 1이 될 수는 없어.' },
              { v: Math.max(p, qx), why: '둘 중 큰 값을 골랐어.' },
              { v: p * 0.8 + qx * 0.6, why: '역률 0.8을 임의로 넣었어.' },
              { v: (p + qx) / 2, why: '평균을 냈어.' },
              { v: p * p + qx * qx, why: '제곱근을 씌우지 않았어.' },
            ],
        conclusion: askPf ? 'cosθ = ' + n(p) + '/' + n(z) + ' ≈ ' + q(ans, '', 3) : '최대 ε = √(' + n(p) + '² + ' + n(qx) + '²) = ' + q(ans, '%'),
        steps: [
          'ε = p cosθ + q sinθ는 벡터 (p, q)와 (cosθ, sinθ)의 내적이라, 두 방향이 같을 때 가장 커.',
          '그때 최댓값은 √(p² + q²) = √(' + n(p) + '² + ' + n(qx) + '²) = ' + q(z, '%') + ' (= %임피던스).',
          askPf ? '그때의 역률 cosθ = p/√(p² + q²) = ' + n(p) + ' ÷ ' + n(z) + ' ≈ ' + q(ans, '', 3) + '.' : '그래서 최대 전압변동률 = ' + q(ans, '%') + '.',
        ],
        check: 'cosθ = ' + n(p / z, 3) + ', sinθ = ' + n(qx / z, 3) + '을 넣으면 ε = ' + n(p * (p / z) + qx * (qx / z), 3) + '% = ' + n(z) + '%. 맞아.',
        traps: ['최대 전압변동률 = %임피던스, 그때 tanθ = q/p.'],
      };
    },
  });

  T({
    id: 'mc1-reg-q-from-z',
    concept: 'mc-tr-reg',
    gen(r) {
      const [p, qx, z] = r.pick([[1.5, 2, 2.5], [2, 1.5, 2.5], [1.2, 1.6, 2], [3, 4, 5], [1.8, 2.4, 3], [2.4, 3.2, 4], [1, 2.4, 2.6]]);
      const Pn = r.pick([5, 10, 20, 50, 100]);
      const Ws = (p / 100) * Pn * 1000;
      if (!F.isNice(Ws, 0)) return null;
      return {
        params: { Pn, Ws: Math.round(Ws), z },
        text: '정격용량 ' + q(Pn, 'kVA') + ' 단상 변압기의 임피던스 와트(정격전류를 흘린 단락 시험의 입력)가 ' + q(Math.round(Ws), 'W') + ', %임피던스 강하가 ' + q(z, '%') + '야. %리액턴스 강하는?',
        formula: 'p = Ws / Pn[VA] × 100,  q = √(z² − p²)',
        unit: '%',
        answer: qx,
        distractors: [
          { v: p, why: '%저항강하 p를 답했어. 문제는 리액턴스 강하 q야.' },
          { v: z - p, why: '그냥 뺐어. 저항·리액턴스 강하는 90° 어긋나 있어 제곱해서 빼.' },
          { v: Math.sqrt(z * z + p * p), why: '제곱을 더했어. z가 빗변이니까 빼야 해.' },
          { v: z, why: '%임피던스를 그대로 답했어.' },
          { v: z * z - p * p, why: '제곱근을 씌우지 않았어.' },
        ],
        conclusion: 'p = ' + n(p) + '% → q = √(' + n(z) + '² − ' + n(p) + '²) = ' + q(qx, '%'),
        steps: [
          '임피던스 와트 Ws는 정격전류가 흐를 때의 구리손이야. 그래서 %저항강하 p = Ws ÷ 정격용량[VA] × 100.',
          'p = ' + n(Ws) + ' ÷ ' + n(Pn * 1000) + ' × 100 = ' + q(p, '%') + '.',
          '%Z는 p와 q를 직각삼각형으로 합친 값이라 q = √(z² − p²) = √(' + n(z * z, 4) + ' − ' + n(p * p, 4) + ') = ' + q(qx, '%') + '.',
        ],
        check: '√(' + n(p) + '² + ' + n(qx) + '²) = ' + n(z) + '%. 문제의 %Z와 같아.',
        traps: ['임피던스 와트 → p, 임피던스 전압 → %Z. 짝을 헷갈리지 마.'],
      };
    },
  });

  T({
    id: 'mc1-reg-short-test',
    concept: 'mc-tr-reg',
    gen(r) {
      const Pn = r.pick([5, 10, 20, 50]);
      const p = r.pick([1, 1.5, 2, 2.5]);
      const qx = r.pick([3, 4, 5, 6]);
      const [c, s] = r.pick([[0.8, 0.6], [0.6, 0.8]]);
      const Ws = Math.round((p / 100) * Pn * 1000);
      const e = p * c + qx * s;
      return {
        params: { Pn, Ws, q: qx, pf: c },
        text: '정격용량 ' + q(Pn, 'kVA') + ' 단상 변압기의 임피던스 와트가 ' + q(Ws, 'W') + ', %리액턴스 강하가 ' + q(qx, '%') + '야. 역률 ' + n(c) + '(지상) 정격부하에서 전압변동률은 약 몇 %야?',
        formula: 'p = Ws/Pn × 100,  ε ≈ p cosθ + q sinθ',
        unit: '%',
        answer: e,
        distractors: [
          { v: p * s + qx * c, why: 'cos과 sin을 바꿔 붙였어.' },
          { v: qx * s, why: '저항 몫(p cosθ)을 빠뜨렸어. 임피던스 와트로 p를 먼저 구해.' },
          { v: p + qx, why: '역률을 반영하지 않았어.' },
          { v: Math.abs(p * c - qx * s), why: '진상 역률의 − 부호를 썼어.' },
          { v: (p / 10) * c + qx * s, why: 'p를 구할 때 단위(kVA → VA)를 틀렸어.' },
        ],
        conclusion: 'p = ' + n(p) + '% → ε = ' + n(p) + '×' + n(c) + ' + ' + n(qx) + '×' + n(s) + ' = ' + q(e, '%'),
        steps: [
          '%저항강하 p = 임피던스 와트 ÷ 정격용량 × 100 = ' + n(Ws) + ' ÷ ' + n(Pn * 1000) + ' × 100 = ' + q(p, '%') + '.',
          'sinθ = √(1 − ' + n(c) + '²) = ' + n(s) + '.',
          'ε = p cosθ + q sinθ = ' + n(p * c) + ' + ' + n(qx * s) + ' = ' + q(e, '%') + '.',
        ],
        check: '%Z = √(p² + q²) = ' + n(Math.sqrt(p * p + qx * qx), 2) + '%보다 ε이 작거나 같아야 해. 맞아.',
        traps: ['단락 시험(임피던스 와트) = 동손 = p. 무부하 시험 = 철손.'],
      };
    },
  });

  T({
    id: 'mc1-reg-primary-voltage',
    concept: 'mc-tr-reg',
    gen(r) {
      const a = r.pick([15, 30, 20, 60]);
      const V2 = r.pick([100, 110, 220]);
      const eps = r.pick([2, 3, 4, 5]);
      const V1 = a * V2 * (1 + eps / 100);
      if (!F.isNice(V1, 1)) return null;
      return {
        params: { a, V2, eps },
        text: '권수비 ' + a + '인 단상 변압기의 2차 정격전압이 ' + q(V2, 'V') + ', 전압변동률이 ' + q(eps, '%') + '야. 정격부하에서 2차가 정격전압이 되도록 할 때 1차에 가하는 전압은? (여자전류 무시)',
        formula: 'ε = (V₂₀ − V₂n)/V₂n × 100,  V₁ = a·V₂₀',
        unit: 'V',
        answer: V1,
        minGap: 0.008,
        distractors: [
          { v: a * V2, why: '전압변동률을 빠뜨렸어. 부하에서 떨어지는 만큼 1차를 더 걸어야 해.' },
          { v: a * V2 * (1 - eps / 100), why: '뺐어. 무부하 2차 전압 V₂₀는 정격보다 높아.' },
          { v: (V2 * (1 + eps / 100)) / a, why: '권수비로 나눴어. 1차 전압은 a배야.' },
          { v: a * V2 * (1 + (2 * eps) / 100), why: '전압변동률을 두 번 반영했어.' },
        ],
        conclusion: 'V₁ = ' + a + ' × ' + n(V2) + ' × ' + n(1 + eps / 100) + ' = ' + q(V1, 'V'),
        steps: [
          '무부하 2차 전압 V₂₀는 정격전압보다 ε%만큼 높아: V₂₀ = V₂n(1 + ε/100) = ' + n(V2 * (1 + eps / 100)) + ' V.',
          '1차 전압은 무부하 2차 전압에 권수비를 곱해: V₁ = a × V₂₀.',
          'V₁ = ' + a + ' × ' + n(V2 * (1 + eps / 100)) + ' = ' + q(V1, 'V') + '.',
        ],
        check: 'V₁/a = ' + n(V1 / a) + ' V가 무부하 전압이고, 여기서 ' + n(eps) + '% 기준만큼 떨어지면 ' + n(V2) + ' V. 맞아.',
        traps: ['"정격 2차 전압을 유지하려면 1차를 높여야 한다"가 핵심이야.'],
      };
    },
  });

  T({
    id: 'mc1-reg-impedance-volt',
    concept: 'mc-tr-reg',
    gen(r) {
      const V1 = r.pick([2200, 3300, 6600, 22900]);
      const z = r.pick([2.5, 3, 4, 5, 6]);
      const Vs = (V1 * z) / 100;
      if (!F.isNice(Vs, 1)) return null;
      const askZ = r.chance(0.5);
      return {
        params: { V1, x: askZ ? Vs : z, askZ },
        text: askZ
          ? '1차 정격전압 ' + q(V1, 'V') + '인 변압기의 2차를 단락하고 1차에 ' + q(Vs, 'V') + '를 걸었더니 정격전류가 흘렀어. %임피던스 강하는?'
          : '1차 정격전압 ' + q(V1, 'V') + ', %임피던스 ' + q(z, '%') + '인 변압기의 임피던스 전압(2차 단락 시 정격전류를 흘리는 1차 전압)은?',
        formula: '%Z = Vs / V1n × 100',
        unit: askZ ? '%' : 'V',
        answer: askZ ? z : Vs,
        distractors: askZ
          ? [
              { v: (Vs / (V1 - Vs)) * 100, why: '분모에 정격전압에서 임피던스 전압을 뺀 값을 썼어.' },
              { v: Vs / V1, why: '×100을 빠뜨렸어.' },
              { v: (Vs / V1) * 100 * Math.sqrt(3), why: '단상인데 √3을 곱했어.' },
              { v: (V1 / Vs), why: '분자·분모를 뒤집었어.' },
              { v: (Vs / V1) * 200, why: '2배를 했어.' },
            ]
          : [
              { v: V1 * z, why: '%를 100으로 나누지 않았어.' },
              { v: V1 / z, why: '%Z로 나눴어. 곱해야 해.' },
              { v: (V1 * z) / 1000, why: '100 대신 1000으로 나눴어.' },
              { v: V1 - Vs, why: '정격전압에서 뺀 나머지를 답했어.' },
              { v: Vs * Math.sqrt(3), why: '단상인데 √3을 곱했어.' },
            ],
        conclusion: askZ ? '%Z = ' + n(Vs) + '/' + n(V1) + ' × 100 = ' + q(z, '%') : 'Vs = ' + n(V1) + ' × ' + n(z) + '/100 = ' + q(Vs, 'V'),
        steps: [
          '%임피던스 = (정격전류가 흐를 때 변압기 내부 임피던스에서 떨어지는 전압) ÷ 정격전압 × 100이야.',
          '2차를 단락하면 가한 전압이 전부 내부에서 떨어지니까 그 전압(임피던스 전압 Vs)이 바로 그 값이야.',
          askZ ? '%Z = ' + n(Vs) + ' ÷ ' + n(V1) + ' × 100 = ' + q(z, '%') + '.' : 'Vs = ' + n(V1) + ' × ' + n(z) + ' ÷ 100 = ' + q(Vs, 'V') + '.',
        ],
        check: 'Vs/V1n = ' + n(Vs / V1, 4) + ' = ' + n(z) + '/100. 맞아.',
        traps: ['단락 시험에서 재는 전압이 임피던스 전압, 전력이 임피던스 와트야.'],
      };
    },
  });

  T({
    id: 'mc1-reg-short-current',
    concept: 'mc-tr-reg',
    gen(r) {
      const P = r.pick([10, 20, 30, 50, 100, 200]);
      const V1 = r.pick([2000, 2200, 3300, 6600]);
      const z = r.pick([2.5, 4, 5]);
      const In = (P * 1000) / V1;
      const Is = (100 / z) * In;
      return {
        params: { P, V1, z },
        text: '용량 ' + q(P, 'kVA') + ', 1차 정격전압 ' + q(V1, 'V') + ', %임피던스 ' + q(z, '%') + '인 단상 변압기의 2차를 단락하면 1차 단락전류는 약 몇 A야? (전원 임피던스 무시, 1차에는 정격전압)',
        formula: 'I1n = P/V1,  Is = (100/%Z) × I1n',
        unit: 'A',
        decimals: 1,
        answer: Is,
        distractors: [
          { v: In, why: '정격전류를 답했어. 단락전류는 100/%Z배야.' },
          { v: (100 / z) * (P / V1), why: 'kVA를 VA로 바꾸지 않았어.' },
          { v: Is / Math.sqrt(3), why: '단상인데 √3으로 나눴어.' },
          { v: In * z, why: '%Z를 곱했어. 임피던스가 클수록 단락전류는 작아.' },
          { v: (100 / z) * P, why: '용량에 배율만 곱했어(단락용량 kVA). 전류를 물었어.' },
        ],
        conclusion: 'I1n ≈ ' + n(In, 2) + ' A → Is = 100/' + n(z) + ' × ' + n(In, 2) + ' ≈ ' + q(Is, 'A', 1),
        steps: [
          '1차 정격전류: I1n = P ÷ V1 = ' + n(P * 1000) + ' ÷ ' + n(V1) + ' ≈ ' + q(In, 'A', 2) + '.',
          '%Z = z이면 정격전압을 그대로 걸고 단락할 때 전류는 정격의 100/z배.',
          'Is = 100 ÷ ' + n(z) + ' × ' + n(In, 2) + ' ≈ ' + q(Is, 'A', 1) + '.',
        ],
        check: '임피던스 Z = %Z × V1/(100 × I1n) = ' + n((z * V1) / (100 * In), 3) + ' Ω, V1/Z ≈ ' + n(Is, 1) + ' A. 맞아.',
        traps: ['%Z가 작을수록 단락전류가 커져서 차단기 용량도 커져야 해.'],
      };
    },
  });

  // ───────── 변압기: 권수비·기전력 ─────────
  T({
    id: 'mc1-ratio-matching',
    concept: 'mc-tr-ratio',
    gen(r) {
      const a = r.pick([2, 3, 4, 5, 10, 20]);
      const Z2 = r.pick([4, 8, 16, 2, 5, 10]);
      const Z1 = a * a * Z2;
      return {
        params: { Z1, Z2 },
        text: '내부 임피던스가 ' + q(Z1, 'Ω') + '인 증폭기 출력에 ' + q(Z2, 'Ω') + ' 스피커를 이상 변압기로 임피던스 정합하려고 해. 필요한 권수비 N₁/N₂는?',
        formula: 'Z₁ = a² Z₂ → a = √(Z₁/Z₂)',
        unit: '',
        answer: a,
        distractors: [
          { v: Z1 / Z2, why: '제곱근을 씌우지 않았어. 임피던스는 권수비의 제곱이야.' },
          { v: Math.sqrt(Z2 / Z1), why: '분자·분모를 뒤집었어(N₂/N₁ 값이야).' },
          { v: Z2 / Z1, why: '뒤집고 제곱근도 빠뜨렸어.' },
          { v: Math.sqrt(Z1 * Z2), why: '두 임피던스를 곱했어.' },
          { v: a * a * a, why: '제곱이 아니라 세제곱처럼 계산했어.' },
        ],
        conclusion: 'a = √(' + n(Z1) + '/' + n(Z2) + ') = ' + q(a, ''),
        steps: [
          '임피던스 정합이란 1차에서 본 부하 임피던스를 전원 내부 임피던스와 같게 만드는 거야.',
          '2차 부하 Z₂는 1차에서 a²Z₂로 보여. 그래서 a² × ' + n(Z2) + ' = ' + n(Z1) + '.',
          'a = √(' + n(Z1) + ' ÷ ' + n(Z2) + ') = √' + n(a * a) + ' = ' + q(a, '') + '.',
        ],
        check: a + '² × ' + n(Z2) + ' = ' + n(Z1) + ' Ω = 증폭기 내부 임피던스. 맞아.',
        traps: ['정합은 "제곱근", 전압·전류 비는 그냥 권수비.'],
      };
    },
  });

  T({
    id: 'mc1-ratio-equiv-r',
    concept: 'mc-tr-ratio',
    gen(r) {
      const a = r.pick([10, 20, 30]);
      const r2 = r.pick([0.005, 0.01, 0.02]);
      const r1 = r.pick([1, 2, 3, 5, 8]);
      const to1 = r.chance(0.5);
      const ans = to1 ? r1 + a * a * r2 : r2 + r1 / (a * a);
      if (!F.isNice(ans, 5)) return null;
      return {
        params: { a, r1, r2, to1 },
        text: '권수비 ' + a + '인 변압기의 1차 저항이 ' + q(r1, 'Ω') + ', 2차 저항이 ' + q(r2, 'Ω') + '야. ' + (to1 ? '1차' : '2차') + ' 쪽으로 환산한 전체 저항은?',
        formula: to1 ? "R₁' = r₁ + a² r₂" : "R₂' = r₂ + r₁/a²",
        unit: 'Ω',
        answer: ans,
        distractors: [
          { v: to1 ? r2 + r1 / (a * a) : r1 + a * a * r2, why: '반대쪽으로 환산한 값이야.' },
          { v: to1 ? r1 + a * r2 : r2 + r1 / a, why: '권수비를 제곱하지 않았어. 임피던스는 a²배야.' },
          { v: r1 + r2, why: '환산 없이 그냥 더했어.' },
          { v: to1 ? a * a * r2 : r1 / (a * a), why: '원래 ' + (to1 ? '1차' : '2차') + ' 저항을 더하지 않았어.' },
          { v: to1 ? r1 + r2 / (a * a) : r2 + a * a * r1, why: '곱하기와 나누기를 뒤집었어.' },
        ],
        conclusion: (to1 ? n(r1) + ' + ' + a + '² × ' + n(r2) : n(r2) + ' + ' + n(r1) + '/' + a + '²') + ' = ' + q(ans, 'Ω'),
        steps: [
          '저항을 한쪽으로 옮길 때는 a²(권수비의 제곱)을 써. 2차 → 1차는 ×a², 1차 → 2차는 ÷a².',
          to1 ? '2차 저항을 1차로: a² r₂ = ' + a * a + ' × ' + n(r2) + ' = ' + q(a * a * r2, 'Ω') + '.' : '1차 저항을 2차로: r₁/a² = ' + n(r1) + ' ÷ ' + a * a + ' = ' + q(r1 / (a * a), 'Ω') + '.',
          '같은 쪽 저항과 더해: ' + q(ans, 'Ω') + '.',
        ],
        check: '두 환산값의 비는 a² = ' + a * a + '배가 돼야 해: ' + n(r1 + a * a * r2, 4) + ' ÷ ' + n(r2 + r1 / (a * a), 6) + ' = ' + n((r1 + a * a * r2) / (r2 + r1 / (a * a)), 2) + '. 맞아.',
        traps: ['"옮겨 가는 쪽이 고압(권수 많음)이면 값이 커진다"로 방향을 확인해.'],
      };
    },
  });

  T({
    id: 'mc1-tr-emf',
    concept: 'mc-tr-ratio',
    gen(r) {
      const f = r.pick([50, 60]);
      const N = r.pick([100, 200, 300, 500, 1000]);
      const Bm = r.pick([0.8, 1, 1.2, 1.4, 1.5]);
      const A = r.pick([20, 40, 50, 80, 100, 200]);
      const phi = Bm * A * 1e-4;
      const E = 4.44 * f * N * phi;
      if (E < 20 || E > 20000) return null;
      return {
        params: { f, N, Bm, A },
        text: '철심 단면적 ' + q(A, 'cm²') + ', 최대 자속밀도 ' + q(Bm, 'Wb/m²') + '인 변압기의 ' + N + '회 권선에 유도되는 기전력의 실효값은 약 몇 V야? (주파수 ' + f + ' Hz, 정현파)',
        formula: 'E = 4.44 f N Φm,  Φm = Bm × A',
        unit: 'V',
        decimals: 1,
        answer: E,
        distractors: [
          { v: 4 * f * N * phi, why: '4.44 대신 4를 썼어. 4.44 = 4 × 1.11(정현파 파형률)이야.' },
          { v: 2 * Math.PI * f * N * phi, why: '최댓값(2πfNΦm)을 답했어. 실효값은 √2로 나눠야 해.' },
          { v: E * 100, why: 'cm²를 m²로 바꿀 때 10⁻⁴가 아니라 10⁻²를 썼어.' },
          { v: 4.44 * f * phi, why: '권수 N을 곱하지 않았어.' },
          { v: 4.44 * N * phi, why: '주파수를 곱하지 않았어.' },
        ],
        conclusion: 'Φm = ' + n(Bm) + ' × ' + n(A) + '×10⁻⁴ = ' + n(phi) + ' Wb → E = 4.44 × ' + f + ' × ' + N + ' × ' + n(phi) + ' ≈ ' + q(E, 'V', 1),
        steps: [
          '최대 자속 Φm = 자속밀도 × 단면적. cm²는 10⁻⁴ m²라 A = ' + n(A) + '×10⁻⁴ m².',
          'Φm = ' + n(Bm) + ' × ' + n(A * 1e-4) + ' = ' + q(phi, 'Wb') + '.',
          '변압기 유도기전력(실효값) E = 4.44 f N Φm = 4.44 × ' + f + ' × ' + N + ' × ' + n(phi) + ' ≈ ' + q(E, 'V', 1) + '.',
        ],
        check: '4.44 ≈ 2π/√2 = ' + n((2 * Math.PI) / Math.SQRT2, 3) + '. 최댓값 2πfNΦm ≈ ' + n(2 * Math.PI * f * N * phi, 1) + ' V를 √2로 나누면 같은 값이 돼.',
        traps: ['Φm은 "최댓값", E는 "실효값"이라는 게 4.44 안에 들어 있어.'],
      };
    },
  });

  T({
    id: 'mc1-tr-flux-reverse',
    concept: 'mc-tr-ratio',
    gen(r) {
      const f = r.pick([50, 60]);
      const N = r.pick([200, 400, 500, 800, 1000, 2000, 3000]);
      const E = r.pick([1100, 2200, 3300, 6600]);
      const phi = E / (4.44 * f * N);
      const mWb = phi * 1000;
      if (mWb < 2 || mWb > 100) return null;
      return {
        params: { f, N, E },
        text: f + ' Hz에서 1차 권수 ' + N + '회인 변압기의 1차 유도기전력이 ' + q(E, 'V') + '야. 철심의 최대 자속은 약 몇 mWb야?',
        formula: 'Φm = E / (4.44 f N)',
        unit: 'mWb',
        decimals: 2,
        answer: mWb,
        distractors: [
          { v: (E / (2 * Math.PI * f * N)) * 1000, why: '분모에 2π를 썼어. 실효값이 주어졌으니 4.44를 써야 해.' },
          { v: (E / (4 * f * N)) * 1000, why: '4.44 대신 4를 썼어.' },
          { v: (E / (4.44 * N)) * 1000, why: '주파수를 나누지 않았어.' },
          { v: mWb * Math.SQRT2, why: '√2를 한 번 더 곱했어. 4.44에 이미 반영돼 있어.' },
          { v: mWb / Math.SQRT2, why: '실효값 자속을 구했어. 문제는 최댓값이야.' },
        ],
        conclusion: 'Φm = ' + n(E) + '/(4.44 × ' + f + ' × ' + N + ') ≈ ' + q(mWb, 'mWb', 2),
        steps: [
          '변압기 유도기전력 E = 4.44 f N Φm에서 Φm만 남기면 Φm = E/(4.44 f N).',
          '분모: 4.44 × ' + f + ' × ' + N + ' = ' + n(4.44 * f * N) + '.',
          'Φm = ' + n(E) + ' ÷ ' + n(4.44 * f * N) + ' ≈ ' + n(phi, 6) + ' Wb = ' + q(mWb, 'mWb', 2) + ' (×1000).',
        ],
        check: '다시 E = 4.44 × ' + f + ' × ' + N + ' × ' + n(mWb, 2) + '×10⁻³ ≈ ' + n(4.44 * f * N * mWb / 1000, 0) + ' V. 맞아.',
        traps: ['단위: 1 Wb = 1000 mWb.'],
      };
    },
  });

  T({
    id: 'mc1-tr-tap',
    concept: 'mc-tr-ratio',
    gen(r) {
      const [T1, T2] = r.pick([[6600, 6300], [6300, 6600], [6600, 6000], [6000, 6600], [6900, 6600], [6600, 6900]]);
      const V2a = r.pick([200, 205, 210, 215, 190, 195]);
      const askTap = r.chance(0.5);
      const V2b = (V2a * T1) / T2;
      if (!F.isNice(V2b, 2) && !askTap) return null;
      if (askTap) {
        const k = r.pick([[6600, 6300], [6300, 6000], [6600, 6000], [6900, 6600]]);
        const target = (V2a * k[0]) / k[1];
        if (!F.isNice(target, 1)) return null;
        return {
          params: { T1: k[0], V2a, V2b: target, askTap },
          text: '1차 탭이 ' + q(k[0], 'V') + '일 때 2차 전압이 ' + q(V2a, 'V') + '야. 1차 공급 전압은 그대로 두고 2차 전압을 ' + q(target, 'V') + '로 올리려면 1차 탭을 몇 V로 바꿔야 해?',
          formula: 'V₂ ∝ 1/탭전압 → 새 탭 = 처음 탭 × V₂처음 / V₂나중',
          unit: 'V',
          answer: k[1],
          distractors: [
            { v: (k[0] * target) / V2a, why: '비를 뒤집었어. 2차를 올리려면 1차 탭(권수)을 낮춰야 해.' },
            { v: k[0] - (target - V2a), why: '2차 전압 차이를 탭에서 그냥 뺐어. 비율로 바뀌어.' },
            { v: (k[0] * V2a * V2a) / (target * target), why: '비를 제곱했어. 전압은 권수에 1제곱으로 비례해.' },
            { v: k[0], why: '탭을 안 바꾸면 2차 전압은 그대로야.' },
          ],
          conclusion: '새 탭 = ' + n(k[0]) + ' × ' + n(V2a) + '/' + n(target) + ' = ' + q(k[1], 'V'),
          steps: [
            '2차 전압 = 공급전압 × (2차 권수/1차 탭 권수). 공급전압과 2차 권수가 그대로면 V₂는 1차 탭에 반비례해.',
            '그래서 탭 × V₂ = 일정: ' + n(k[0]) + ' × ' + n(V2a) + ' = 새 탭 × ' + n(target) + '.',
            '새 탭 = ' + q(k[1], 'V') + '.',
          ],
          check: '탭을 낮추면(' + n(k[0]) + ' → ' + n(k[1]) + ') 2차 전압이 올라가. 방향도 맞아.',
          traps: ['2차 전압을 올리려면 1차 탭 전압(권수)을 낮은 쪽으로.'],
        };
      }
      return {
        params: { T1, T2, V2a, askTap },
        text: '1차 탭을 ' + q(T1, 'V') + '에 두었을 때 2차 전압이 ' + q(V2a, 'V') + '야. 1차 공급 전압은 그대로 두고 탭을 ' + q(T2, 'V') + '로 바꾸면 2차 전압은?',
        formula: 'V₂ ∝ 1/탭전압 → V₂나중 = V₂처음 × 처음 탭/나중 탭',
        unit: 'V',
        answer: V2b,
        minGap: 0.008,
        distractors: [
          { v: (V2a * T2) / T1, why: '비를 뒤집었어. 1차 권수(탭)가 늘면 2차 전압은 내려가.' },
          { v: V2a, why: '탭을 바꿔도 안 변한다고 봤어. 권수비가 바뀌어.' },
          { v: (V2a * T1 * T1) / (T2 * T2), why: '비를 제곱했어. 전압은 권수비에 1제곱이야.' },
          { v: V2a + (T1 - T2) / 10, why: '탭 차이를 임의로 나눠 더했어.' },
          { v: V2a - (T1 - T2) / 10, why: '탭 차이를 임의로 나눠 뺐어.' },
        ],
        conclusion: 'V₂ = ' + n(V2a) + ' × ' + n(T1) + '/' + n(T2) + ' = ' + q(V2b, 'V'),
        steps: [
          '2차 전압 = 공급전압 × (2차 권수/1차 탭 권수)라서 1차 탭에 반비례해.',
          'V₂나중 = ' + n(V2a) + ' × ' + n(T1) + ' ÷ ' + n(T2) + ' = ' + q(V2b, 'V') + '.',
        ],
        check: '탭을 ' + (T2 > T1 ? '높였으니 2차가 낮아져야' : '낮췄으니 2차가 높아져야') + ' 해. ' + n(V2b) + (T2 > T1 ? ' < ' : ' > ') + n(V2a) + ', 맞아.',
        traps: ['탭 전압 숫자가 커지면 1차 권수가 늘어난 거야.'],
      };
    },
  });

  // ───────── 변압기: 효율 ─────────
  T({
    id: 'mc1-eff-max-value',
    concept: 'mc-tr-eff',
    gen(r) {
      const [Pi, Pc, m] = r.pick([[0.5, 2, 0.5], [0.25, 1, 0.5], [0.9, 1.6, 0.75], [0.45, 0.8, 0.75], [0.8, 1.25, 0.8], [1.6, 2.5, 0.8], [0.1, 0.4, 0.5]]);
      const Sn = Pi >= 0.8 ? r.pick([100, 200]) : Pi >= 0.4 ? r.pick([50, 100]) : r.pick([10, 20]);
      const pf = r.pick([0.8, 1]);
      const out = m * Sn * pf;
      const eta = (out / (out + 2 * Pi)) * 100;
      const full = (Sn * pf) / (Sn * pf + Pi + Pc) * 100;
      return {
        params: { Sn, pf, Pi, Pc },
        text: '용량 ' + q(Sn, 'kVA') + ', 철손 ' + q(Pi, 'kW') + ', 전부하 동손 ' + q(Pc, 'kW') + '인 변압기가 역률 ' + n(pf) + '로 운전할 때 최대 효율은 약 몇 %야?',
        formula: 'm = √(Pi/Pc),  ηmax = mS·cosθ / (mS·cosθ + 2Pi) × 100',
        unit: '%',
        decimals: 2,
        answer: eta,
        minGap: 0.0015,
        distractors: [
          { v: full, why: '전부하 효율을 구했어. 최대 효율은 m = √(Pi/Pc)인 부하에서야.' },
          { v: (out / (out + Pi)) * 100, why: '최대 효율에서는 철손과 동손이 같아서 손실이 2Pi야. Pi 하나만 더했어.' },
          { v: (out / (out + Pi + Pc)) * 100, why: '동손에 m²을 곱하지 않았어.' },
          { v: ((Sn * pf) / (Sn * pf + 2 * Pi)) * 100, why: '출력에 부하율 m을 곱하지 않았어.' },
          { v: ((out - 2 * Pi) / out) * 100, why: '손실을 출력에서 뺐어. 분모는 출력 + 손실이야.' },
        ],
        conclusion: 'm = ' + n(m) + ' → ηmax = ' + n(out) + '/(' + n(out) + ' + ' + n(2 * Pi) + ') × 100 ≈ ' + q(eta, '%', 2),
        steps: [
          '최대 효율은 철손 = 동손(m²Pc)일 때: m = √(Pi/Pc) = √(' + n(Pi) + '/' + n(Pc) + ') = ' + n(m) + '.',
          '그때 출력 = m × S × 역률 = ' + q(out, 'kW') + '.',
          '손실 = 철손 + 동손 = 2Pi = ' + q(2 * Pi, 'kW') + '.',
          'ηmax = ' + n(out) + ' ÷ ' + n(out + 2 * Pi) + ' × 100 ≈ ' + q(eta, '%', 2) + '.',
        ],
        check: '전부하 효율 ' + n(full, 2) + '%보다 최대 효율 ' + n(eta, 2) + '%가 크거나 같아야 해. 맞아.',
        traps: ['최대 효율 계산에는 손실을 "2 × 철손"으로 쓰면 빨라.'],
      };
    },
  });

  T({
    id: 'mc1-eff-allday',
    concept: 'mc-tr-eff',
    gen(r) {
      const Sn = r.pick([10, 20, 30, 50, 100]);
      const Pi = r.pick([0.1, 0.15, 0.2, 0.25]) * (Sn / 20);
      const Pc = r.pick([0.3, 0.4, 0.5, 0.6]) * (Sn / 20);
      const h = r.pick([6, 8, 10, 12]);
      const m = r.pick([1, 1, 0.5]);
      const pf = 1;
      const We = m * Sn * pf * h;
      const Li = 24 * Pi;
      const Lc = m * m * Pc * h;
      const eta = (We / (We + Li + Lc)) * 100;
      return {
        params: { Sn, Pi, Pc, h, m },
        text: '용량 ' + q(Sn, 'kVA') + ', 철손 ' + q(Pi, 'kW') + ', 전부하 동손 ' + q(Pc, 'kW') + '인 변압기가 하루 ' + h + '시간은 ' + (m === 1 ? '전부하' : n(m * 100) + '% 부하') + '(역률 1)로, 나머지 시간은 무부하로 운전해. 전일 효율은 약 몇 %야? (전원은 24시간 연결)',
        formula: '전일효율 = 하루 출력량 / (하루 출력량 + 24Pi + h·m²Pc) × 100',
        unit: '%',
        decimals: 2,
        answer: eta,
        minGap: 0.0015,
        distractors: [
          { v: (We / (We + h * Pi + Lc)) * 100, why: '철손도 ' + h + '시간만 셌어. 철손은 전원이 연결된 24시간 동안 계속 생겨.' },
          { v: (We / (We + Li + 24 * m * m * Pc)) * 100, why: '동손도 24시간 셌어. 동손은 부하가 걸린 ' + h + '시간만이야.' },
          { v: ((m * Sn) / (m * Sn + Pi + m * m * Pc)) * 100, why: '한 순간의 효율을 구했어. 전일효율은 하루 전력량(kWh)으로 계산해.' },
          { v: (We / (We + Li)) * 100, why: '동손을 빠뜨렸어.' },
          { v: (We / (We + Lc)) * 100, why: '철손을 빠뜨렸어.' },
        ],
        conclusion: 'η = ' + n(We) + '/(' + n(We) + ' + ' + n(Li) + ' + ' + n(Lc) + ') × 100 ≈ ' + q(eta, '%', 2),
        steps: [
          '하루 출력량 = m × S × 역률 × 시간 = ' + n(m) + ' × ' + n(Sn) + ' × ' + h + ' = ' + q(We, 'kWh') + '.',
          '철손은 24시간 내내: ' + n(Pi) + ' × 24 = ' + q(Li, 'kWh') + '.',
          '동손은 부하 시간만, m² 배: ' + n(m * m) + ' × ' + n(Pc) + ' × ' + h + ' = ' + q(Lc, 'kWh') + '.',
          'η = ' + n(We) + ' ÷ ' + n(We + Li + Lc) + ' × 100 ≈ ' + q(eta, '%', 2) + '.',
        ],
        check: '손실 전력량 합 ' + n(Li + Lc) + ' kWh는 출력 ' + n(We) + ' kWh보다 훨씬 작아야 해. 맞아.',
        traps: ['전일효율이 최대가 되려면 하루의 철손 전력량 = 동손 전력량.'],
      };
    },
  });

  T({
    id: 'mc1-eff-two-loads',
    concept: 'mc-tr-eff',
    gen(r) {
      const Pi = r.pick([100, 150, 200, 300, 400, 500]);
      const Pc = r.pick([400, 600, 800, 1000, 1200, 1600]);
      const askIron = r.chance(0.5);
      const L1 = Pi + Pc;
      const L2 = Pi + Pc / 4;
      const ans = askIron ? Pi : Pc;
      return {
        params: { L1, L2, askIron },
        text: '어떤 변압기의 전체 손실(철손 + 동손)이 전부하에서 ' + q(L1, 'W') + ', 1/2 부하에서 ' + q(L2, 'W') + '야. ' + (askIron ? '철손은?' : '전부하 동손은?') + ' (전압·주파수 일정)',
        formula: '전부하 Pi + Pc,  1/2 부하 Pi + Pc/4',
        unit: 'W',
        answer: ans,
        distractors: [
          { v: askIron ? Pc : Pi, why: askIron ? '동손을 답했어. 문제는 철손이야.' : '철손을 답했어. 문제는 전부하 동손이야.' },
          { v: askIron ? L1 - 2 * (L1 - L2) : 2 * (L1 - L2), why: '1/2 부하에서 동손이 1/2이라고 봤어. 동손은 (1/2)² = 1/4이야.' },
          { v: L1 - L2, why: '두 손실의 차이를 답했어. 그건 전부하 동손의 3/4이야.' },
          { v: askIron ? L2 : L2 * 2, why: '1/2 부하 손실을 그대로 썼어.' },
          { v: askIron ? L1 / 2 : (L1 * 3) / 4, why: '식을 두 개 세워 풀지 않고 비율로 어림했어.' },
        ],
        conclusion: 'Pc = 4 × (' + n(L1) + ' − ' + n(L2) + ')/3 = ' + n(Pc) + ' W, Pi = ' + n(L1) + ' − ' + n(Pc) + ' = ' + n(Pi) + ' W → ' + q(ans, 'W'),
        steps: [
          '부하가 바뀌어도 철손 Pi는 그대로고, 동손은 부하율의 제곱에 비례해.',
          '전부하: Pi + Pc = ' + n(L1) + ',  1/2 부하: Pi + Pc/4 = ' + n(L2) + '.',
          '두 식을 빼면 (3/4)Pc = ' + n(L1 - L2) + ' → Pc = ' + q(Pc, 'W') + '.',
          'Pi = ' + n(L1) + ' − ' + n(Pc) + ' = ' + q(Pi, 'W') + '.',
        ],
        check: 'Pi + Pc/4 = ' + n(Pi) + ' + ' + n(Pc / 4) + ' = ' + n(L2) + ' W. 1/2 부하 값과 같아.',
        traps: ['연립방정식 2개 — 철손은 상수항, 동손은 m² 계수.'],
      };
    },
  });

  T({
    id: 'mc1-eff-loss-ratio',
    concept: 'mc-tr-eff',
    gen(r) {
      const [num, den] = r.pick([[1, 2], [3, 4], [4, 5], [2, 3], [3, 5]]);
      const m = num / den;
      const askInv = r.chance(0.5);
      const ans = askInv ? m * m : 1 / (m * m);
      return {
        params: { num, den, askInv },
        text: '변압기가 ' + num + '/' + den + ' 부하에서 최대 효율이 났어. ' + (askInv ? '철손 ÷ 전부하 동손' : '전부하 동손 ÷ 철손') + '의 값은 약 얼마야?',
        formula: 'Pi = m² Pc',
        unit: '',
        decimals: 3,
        answer: ans,
        distractors: [
          { v: askInv ? m : 1 / m, why: '제곱하지 않았어. 동손은 m²에 비례해.' },
          { v: askInv ? 1 / (m * m) : m * m, why: '비를 뒤집었어.' },
          { v: askInv ? 1 / m : m, why: '제곱도 안 하고 방향도 뒤집었어.' },
          { v: askInv ? m * m * m : 1 / (m * m * m), why: '세제곱을 했어.' },
          { v: 1, why: '전부하 동손과 철손이 같으면 전부하에서 최대야. 여기선 ' + num + '/' + den + ' 부하야.' },
        ],
        conclusion: (askInv ? 'Pi/Pc = m² = (' + num + '/' + den + ')² ≈ ' : 'Pc/Pi = 1/m² = (' + den + '/' + num + ')² ≈ ') + q(ans, '', 3),
        steps: [
          '최대 효율 조건: 그 부하에서 동손 = 철손. 부하율 m에서 동손은 m²Pc니까 Pi = m²Pc.',
          'm = ' + num + '/' + den + ' → m² = ' + num * num + '/' + den * den + '.',
          (askInv ? 'Pi/Pc = m² ≈ ' : 'Pc/Pi = 1/m² ≈ ') + q(ans, '', 3) + '.',
        ],
        check: '1보다 ' + (askInv ? '작아야(철손 < 전부하 동손)' : '커야(전부하 동손 > 철손)') + ' 해: 전부하보다 가벼운 곳에서 효율이 최대니까. 맞아.',
        traps: ['"철손/동손"인지 "동손/철손"인지 문제를 끝까지 읽어.'],
      };
    },
  });

  // ───────── 변압기: 병렬운전 ─────────
  T({
    id: 'mc1-par-max-load',
    concept: 'mc-tr-parallel',
    gen(r) {
      const Sa = r.pick([50, 100, 150, 200, 300]);
      const Sb = r.pick([50, 100, 150, 200, 300]);
      const za = r.pick([3, 4, 5, 6, 8]);
      const zb = r.pick([3, 4, 5, 6, 8]);
      if (za === zb) return null;
      const zmin = Math.min(za, zb);
      const max = Sa * (zmin / za) + Sb * (zmin / zb);
      if (!F.isNice(max, 1)) return null;
      const small = za < zb ? 'A' : 'B';
      const wrong = Sa * (Math.max(za, zb) / za) + Sb * (Math.max(za, zb) / zb);
      return {
        params: { Sa, Sb, za, zb },
        text: '전압비가 같은 단상 변압기 A(' + q(Sa, 'kVA') + ', %Z ' + q(za, '%') + ')와 B(' + q(Sb, 'kVA') + ', %Z ' + q(zb, '%') + ')를 병렬운전해. 어느 쪽도 과부하가 되지 않게 공급할 수 있는 최대 합성 부하는? (두 변압기의 저항/리액턴스 비는 같아)',
        formula: '분담 ∝ S/%Z, %Z가 작은 쪽이 먼저 정격에 도달 → Pmax = Σ S × (최소 %Z / %Z)',
        unit: 'kVA',
        answer: max,
        distractors: [
          { v: Sa + Sb, why: '두 용량을 그냥 더했어. %Z가 다르면 한쪽이 먼저 꽉 차.' },
          { v: wrong, why: '%Z가 큰 쪽을 기준으로 했어. %Z가 작은 쪽이 먼저 정격에 도달해.' },
          { v: 2 * Math.min(Sa, Sb), why: '작은 용량의 2배라고 봤어. 분담은 S/%Z 비야.' },
          { v: (Sa + Sb) * (zmin / Math.max(za, zb)), why: '전체 용량에 %Z 비를 곱했어.' },
          { v: Math.max(Sa, Sb), why: '큰 변압기 용량만 답했어.' },
        ],
        conclusion: small + '가 먼저 정격 → Pmax = ' + n(Sa) + '×' + n(zmin) + '/' + n(za) + ' + ' + n(Sb) + '×' + n(zmin) + '/' + n(zb) + ' = ' + q(max, 'kVA'),
        steps: [
          '병렬운전 분담은 S/%Z의 비야. 부하를 늘리면 %Z가 작은 ' + small + '가 먼저 정격(100%)이 돼.',
          small + '가 100%일 때 다른 쪽은 ' + n(zmin) + '/' + n(Math.max(za, zb)) + ' 만큼만 차.',
          'Pmax = ' + n(Sa * (zmin / za)) + ' + ' + n(Sb * (zmin / zb)) + ' = ' + q(max, 'kVA') + '.',
        ],
        check: '합(' + n(max) + ')은 두 용량 합(' + n(Sa + Sb) + ')보다 작아야 해. 맞아.',
        traps: ['%Z가 작은 변압기가 과부하되기 쉬워.'],
      };
    },
  });

  T({
    id: 'mc1-par-circulating',
    concept: 'mc-tr-parallel',
    gen(r) {
      const EA = r.pick([205, 208, 210, 212, 215, 220]);
      const EB = EA - r.pick([2, 3, 4, 5, 6, 8, 10]);
      const ZA = r.pick([0.02, 0.04, 0.05, 0.08, 0.1]);
      const ZB = r.pick([0.02, 0.04, 0.05, 0.08, 0.1]);
      const I = (EA - EB) / (ZA + ZB);
      if (!F.isNice(I, 1)) return null;
      return {
        params: { EA, EB, ZA, ZB },
        text: '단상 변압기 A, B를 병렬로 연결했어. 무부하 2차 전압이 A는 ' + q(EA, 'V') + ', B는 ' + q(EB, 'V') + '이고, 2차로 환산한 임피던스는 A ' + q(ZA, 'Ω') + ', B ' + q(ZB, 'Ω') + '(임피던스 각은 같음)야. 무부하에서 두 변압기 사이에 흐르는 순환전류는?',
        formula: 'Ic = (EA − EB)/(ZA + ZB)',
        unit: 'A',
        answer: I,
        distractors: [
          { v: (EA - EB) / ZA, why: 'A의 임피던스만 썼어. 순환전류는 두 변압기를 한 바퀴 돌아.' },
          { v: (EA - EB) / ((ZA * ZB) / (ZA + ZB)), why: '임피던스를 병렬로 합쳤어. 순환 경로에서는 직렬이야.' },
          { v: (EA + EB) / (ZA + ZB), why: '전압을 더했어. 두 2차 전압은 서로 반대 방향이라 차이가 남아.' },
          { v: (EA - EB) / ZB, why: 'B의 임피던스만 썼어.' },
          { v: (EA - EB) / (2 * (ZA + ZB)), why: '2로 한 번 더 나눴어.' },
        ],
        conclusion: 'Ic = (' + n(EA) + ' − ' + n(EB) + ')/(' + n(ZA) + ' + ' + n(ZB) + ') = ' + q(I, 'A'),
        steps: [
          '2차 전압이 다르면 부하가 없어도 두 2차 권선으로 만든 고리에 전류가 돌아.',
          '고리에 남는 전압 = ' + n(EA) + ' − ' + n(EB) + ' = ' + q(EA - EB, 'V') + '.',
          '고리의 임피던스는 직렬: ' + n(ZA) + ' + ' + n(ZB) + ' = ' + q(ZA + ZB, 'Ω') + '.',
          'Ic = ' + n(EA - EB) + ' ÷ ' + n(ZA + ZB) + ' = ' + q(I, 'A') + '.',
        ],
        check: 'A에서 EA − Ic·ZA = ' + n(EA - I * ZA, 3) + ' V, B에서 EB + Ic·ZB = ' + n(EB + I * ZB, 3) + ' V. 두 마디 전압이 같아.',
        traps: ['순환전류를 막으려면 권수비(2차 전압)가 같아야 해.'],
      };
    },
  });

  T({
    id: 'mc1-par-share-ratio',
    concept: 'mc-tr-parallel',
    gen(r) {
      const Sa = r.pick([50, 100, 200, 300]);
      const Sb = r.pick([50, 100, 200, 300]);
      const za = r.pick([3, 4, 5, 6]);
      const zb = r.pick([3, 4, 5, 6]);
      if (Sa === Sb || za === zb) return null;
      const ans = (Sa * zb) / (Sb * za);
      if (Math.abs(ans - 1) < 0.05) return null;
      return {
        params: { Sa, Sb, za, zb },
        text: '권수비(전압비)가 같아 병렬운전 중인 변압기 A(' + q(Sa, 'kVA') + ', %Z ' + q(za, '%') + ')와 B(' + q(Sb, 'kVA') + ', %Z ' + q(zb, '%') + ')에서 A가 분담하는 부하는 B가 분담하는 부하의 약 몇 배야?',
        formula: 'PA/PB = (SA/%ZA) / (SB/%ZB)',
        label: times,
        answer: ans,
        distractors: [
          { v: Sa / Sb, why: '용량 비만 봤어. %Z도 반영해야 해.' },
          { v: zb / za, why: '%Z 비만 봤어. 용량도 반영해야 해.' },
          { v: (Sa * za) / (Sb * zb), why: '%Z를 곱했어. 분담은 %Z에 반비례해.' },
          { v: 1 / ans, why: 'B가 A의 몇 배인지 구했어.' },
        ],
        conclusion: 'PA/PB = (' + n(Sa) + '/' + n(za) + ')/(' + n(Sb) + '/' + n(zb) + ') ≈ ' + times(ans),
        steps: [
          '병렬운전 분담은 용량에 비례하고 %임피던스에 반비례해: P ∝ S/%Z.',
          'A: ' + n(Sa) + '/' + n(za) + ' = ' + n(Sa / za, 3) + ',  B: ' + n(Sb) + '/' + n(zb) + ' = ' + n(Sb / zb, 3) + '.',
          'PA/PB ≈ ' + n(Sa / za, 3) + ' ÷ ' + n(Sb / zb, 3) + ' ≈ ' + times(ans) + '.',
        ],
        check: 'PA·%ZA/SA 와 PB·%ZB/SB(내부 전압강하 %)가 같아야 해: PA/PB = ' + n(ans, 4) + '를 넣으면 성립해.',
        traps: ['"병렬이면 내부 전압강하가 같다"가 분담 공식의 뿌리야.'],
      };
    },
  });

  T({
    id: 'mc1-par-z-reverse',
    concept: 'mc-tr-parallel',
    gen(r) {
      const Sa = r.pick([50, 100, 200, 300]);
      const Sb = r.pick([50, 100, 200, 300]);
      const za = r.pick([4, 5, 6]);
      const zb = r.pick([3, 4, 5, 6, 8]);
      const k = r.pick([0.5, 0.6, 0.8]);
      const Pa = k * Sa;
      const Pb = (Pa * Sb * za) / (Sa * zb);
      if (!F.isNice(Pb, 1) || Pb > Sb) return null;
      return {
        params: { Sa, Sb, za, Pa, Pb },
        text: '권수비(전압비)가 같은 두 변압기를 병렬운전해. A(' + q(Sa, 'kVA') + ', %Z ' + q(za, '%') + ')가 ' + q(Pa, 'kVA') + '를 분담할 때 B(' + q(Sb, 'kVA') + ')는 ' + q(Pb, 'kVA') + '를 분담해. B의 %임피던스는?',
        formula: 'PA·%ZA/SA = PB·%ZB/SB → %ZB = %ZA × (PA/SA) × (SB/PB)',
        unit: '%',
        answer: zb,
        distractors: [
          { v: (za * Pa) / Pb, why: '용량을 빠뜨리고 분담 비만 썼어.' },
          { v: (za * Pb * Sa) / (Pa * Sb), why: '비를 뒤집었어. %Z는 분담(부하율)에 반비례해.' },
          { v: (za * Pb) / Pa, why: '분담이 많으면 %Z도 크다고 봤어. 반대야.' },
          { v: (za * Sb) / Sa, why: '용량 비만 썼어.' },
          { v: za, why: '두 변압기의 %Z가 같다고 봤어.' },
        ],
        conclusion: '%ZB = ' + n(za) + ' × (' + n(Pa) + '/' + n(Sa) + ') × (' + n(Sb) + '/' + n(Pb) + ') = ' + q(zb, '%'),
        steps: [
          '병렬이면 두 변압기 내부의 전압강하(%)가 같아. 강하(%) = %Z × (분담/용량).',
          'A: ' + n(za) + ' × ' + n(Pa) + '/' + n(Sa) + ' = ' + n((za * Pa) / Sa, 4) + '%.',
          'B도 같아야 해: %ZB × ' + n(Pb) + '/' + n(Sb) + ' = ' + n((za * Pa) / Sa, 4) + '.',
          '%ZB = ' + q(zb, '%') + '.',
        ],
        check: 'S/%Z 비 = ' + n(Sa / za, 3) + ' : ' + n(Sb / zb, 3) + ', 분담 비 = ' + n(Pa) + ' : ' + n(Pb) + '. 같은 비야.',
        traps: ['분담 ÷ 용량 = 부하율. %Z × 부하율이 두 대에서 같아.'],
      };
    },
  });

  // ───────── 철손 ─────────
  T({
    id: 'mc1-core-split',
    concept: 'mc-core-loss',
    gen(r) {
      const f1 = r.pick([50, 60]);
      const f2 = f1 === 50 ? 60 : 50;
      const kh = r.pick([0.5, 1, 1.5, 2]);
      const ke = r.pick([0.005, 0.01, 0.02]);
      const L1 = kh * f1 + ke * f1 * f1;
      const L2 = kh * f2 + ke * f2 * f2;
      const askH = r.chance(0.5);
      const ans = askH ? kh * f1 : ke * f1 * f1;
      return {
        params: { f1, f2, L1, L2, askH },
        text: '최대 자속밀도를 일정하게 유지하면서 어떤 철심의 철손을 쟀더니 ' + f1 + ' Hz에서 ' + q(L1, 'W') + ', ' + f2 + ' Hz에서 ' + q(L2, 'W') + '였어. ' + f1 + ' Hz에서의 ' + (askH ? '히스테리시스손' : '와류손') + '은?',
        formula: 'Bm 일정: Pi = A f + B f²  →  Pi/f = A + B f',
        unit: 'W',
        answer: ans,
        distractors: [
          { v: askH ? ke * f1 * f1 : kh * f1, why: askH ? '와류손을 답했어.' : '히스테리시스손을 답했어.' },
          { v: L1 / 2, why: '철손을 반반으로 나눴어. 주파수 의존성이 달라 식을 세워 풀어야 해.' },
          { v: askH ? (L1 * f1) / (f1 + f2) : (L1 * f2) / (f1 + f2), why: '주파수 비로 나눠 버렸어. 와류손은 f², 히스테리시스손은 f에 비례해.' },
          { v: askH ? kh * f2 : ke * f2 * f2, why: f2 + ' Hz의 값을 답했어.' },
          { v: Math.abs(L2 - L1), why: '두 측정값의 차이를 답했어.' },
        ],
        conclusion: f1 + ' Hz ' + (askH ? '히스테리시스손 = A·f = ' + n(kh) + '×' + f1 : '와류손 = B·f² = ' + n(ke) + '×' + f1 + '²') + ' = ' + q(ans, 'W'),
        steps: [
          'Bm이 일정하면 히스테리시스손 = A·f, 와류손 = B·f² (f 주파수). 그래서 Pi = Af + Bf².',
          '양변을 f로 나누면 Pi/f = A + Bf: ' + f1 + ' Hz → ' + n(L1 / f1, 4) + ',  ' + f2 + ' Hz → ' + n(L2 / f2, 4) + '.',
          '두 식을 빼서 B = ' + n(ke, 4) + ', 그다음 A = ' + n(kh, 4) + '.',
          (askH ? '히스테리시스손 = ' + n(kh) + ' × ' + f1 : '와류손 = ' + n(ke) + ' × ' + f1 + '²') + ' = ' + q(ans, 'W') + '.',
        ],
        check: '히스테리시스 ' + n(kh * f1) + ' + 와류 ' + n(ke * f1 * f1) + ' = ' + n(L1) + ' W. ' + f1 + ' Hz 측정값과 같아.',
        traps: ['"Pi/f 그래프는 직선" — 절편이 히스테리시스, 기울기가 와류.'],
      };
    },
  });

  T({
    id: 'mc1-core-freq-bconst',
    concept: 'mc-core-loss',
    gen(r) {
      const Ph = r.pick([100, 200, 300, 400, 500]);
      const Pe = r.pick([50, 100, 150, 200]);
      const k = r.pick([0.5, 1.2, 1.5, 2]);
      const ans = Ph * k + Pe * k * k;
      return {
        params: { Ph, Pe, k },
        text: '히스테리시스손 ' + q(Ph, 'W') + ', 와류손 ' + q(Pe, 'W') + '인 철심에서 전압과 주파수를 함께 ' + n(k) + '배로 바꿔 최대 자속밀도를 일정하게 유지했어. 전체 철손은?',
        formula: 'Bm 일정: Ph ∝ f,  Pe ∝ f²',
        unit: 'W',
        answer: ans,
        distractors: [
          { v: (Ph + Pe) * k, why: '둘 다 f에 비례한다고 봤어. 와류손은 f²이야.' },
          { v: (Ph + Pe) * k * k, why: '둘 다 f²에 비례한다고 봤어. 히스테리시스손은 f에 비례해.' },
          { v: Ph * k * k + Pe * k, why: '지수를 서로 바꿨어.' },
          { v: Ph + Pe, why: '전압·주파수를 함께 바꾸면 손실이 그대로라고 봤어. Bm이 같아도 f가 바뀌면 손실은 바뀌어.' },
          { v: Ph * Math.pow(k, -0.6) + Pe, why: '"전압 일정, 주파수만 변화"일 때의 식을 썼어. 여기선 전압도 같이 바뀌어.' },
        ],
        conclusion: 'Pi = ' + n(Ph) + '×' + n(k) + ' + ' + n(Pe) + '×' + n(k) + '² = ' + q(ans, 'W'),
        steps: [
          'V = 4.44 f N Φm이라 V와 f를 같은 배율로 바꾸면 Φm(따라서 Bm)은 그대로야.',
          'Bm이 그대로면 히스테리시스손은 f에, 와류손은 f²에 비례해.',
          'Ph′ = ' + n(Ph * k) + ' W, Pe′ = ' + n(Pe * k * k) + ' W → 합 ' + q(ans, 'W') + '.',
        ],
        check: '배율 ' + n(k) + '가 1보다 ' + (k > 1 ? '크니 손실이 늘어야' : '작으니 손실이 줄어야') + ' 해: ' + n(Ph + Pe) + ' → ' + n(ans) + '. 맞아.',
        traps: ['"전압 일정"인지 "자속밀도 일정(V/f 일정)"인지가 갈림길이야.'],
      };
    },
  });

  T({
    id: 'mc1-core-flux-change',
    concept: 'mc-core-loss',
    gen(r) {
      const kv = r.pick([0.8, 0.9, 1, 1.1, 1.2]);
      const [f1, f2] = r.pick([[60, 50], [50, 60]]);
      const ans = (kv * f1) / f2;
      if (Math.abs(ans - 1) < 0.02) return null;
      return {
        params: { kv, f1, f2 },
        text: f1 + ' Hz용 변압기에 ' + (kv === 1 ? '같은 크기의 전압' : '정격전압의 ' + n(kv * 100) + '% 전압') + '을 ' + f2 + ' Hz로 걸면 철심의 최대 자속밀도는 약 몇 배가 될까? (권수는 그대로)',
        formula: 'V = 4.44 f N Φm → Bm ∝ V/f',
        label: times,
        answer: ans,
        distractors: [
          { v: (kv * f2) / f1, why: '주파수 비를 뒤집었어. 주파수가 높아지면 자속밀도는 내려가.' },
          { v: kv, why: '주파수 변화를 빠뜨렸어.' },
          { v: f1 / f2, why: '전압 변화를 빠뜨렸어.', skip: kv === 1 },
          { v: kv * Math.pow(f1 / f2, 2), why: '주파수 비를 제곱했어. Bm은 1/f에 비례해.' },
          { v: Math.pow(f1 / f2, 1.6), why: '히스테리시스손의 지수 1.6을 자속밀도에 썼어.' },
          { v: 1, why: '자속밀도가 그대로라고 봤어.' },
        ].filter((d) => !d.skip),
        conclusion: 'Bm 배율 = ' + n(kv) + ' × ' + f1 + '/' + f2 + ' ≈ ' + times(ans),
        steps: [
          '유도기전력 V ≈ E = 4.44 f N Φm에서 N은 그대로, Φm = Bm × 단면적.',
          '그래서 Bm ∝ V/f.',
          '전압 ' + n(kv) + '배, 주파수 ' + f2 + '/' + f1 + '배 → Bm = ' + n(kv) + ' ÷ (' + f2 + '/' + f1 + ') ≈ ' + times(ans) + '.',
        ],
        check: 'V/f 비를 직접 비교해: (' + n(kv) + '/' + f2 + ') ÷ (1/' + f1 + ') ≈ ' + n(ans, 4) + '. 같은 값이야.',
        traps: ['60 Hz 기기를 50 Hz에 쓰면 자속이 1.2배가 돼 포화되기 쉬워.'],
      };
    },
  });

  T({
    id: 'mc1-core-thickness',
    concept: 'mc-core-loss',
    gen(r) {
      const kt = r.pick([0.5, 2, 1.5, 3]);
      const kb = r.pick([1, 0.5, 1.2, 2, 1.5]);
      const ans = kt * kt * kb * kb;
      if (Math.abs(ans - 1) < 0.02) return null;
      return {
        params: { kt, kb },
        text: '주파수는 그대로 두고 철심 강판의 두께를 ' + n(kt) + '배' + (kb === 1 ? '' : ', 최대 자속밀도를 ' + n(kb) + '배') + '로 바꾸면 와류손은 약 몇 배가 될까? (재료는 같음)',
        formula: 'Pe ∝ (t·f·Bm)²',
        label: times,
        answer: ans,
        distractors: [
          { v: kt * kb, why: '제곱하지 않았어.' },
          { v: kt * kb * kb, why: '두께를 1제곱으로 봤어. 와류손은 두께의 제곱에 비례해.' },
          { v: kt * kt * Math.pow(kb, 1.6), why: '자속밀도에 히스테리시스손의 지수 1.6을 썼어.', skip: kb === 1 },
          { v: 1 / ans, why: '반비례로 뒤집었어.' },
          { v: kt * kt * kb, why: '자속밀도를 1제곱으로 봤어.', skip: kb === 1 },
          { v: kt * kt * kt, why: '두께를 세제곱했어.' },
        ].filter((d) => !d.skip),
        conclusion: 'Pe 배율 = (' + n(kt) + ' × ' + n(kb) + ')² ≈ ' + times(ans),
        steps: [
          '와류손 Pe ∝ t² f² Bm² (t 강판 두께). 판이 얇을수록 소용돌이 전류가 돌 수 있는 폭이 좁아져.',
          'f는 그대로니까 두께 배율² × 자속밀도 배율²만 남아.',
          '(' + n(kt) + ')² × (' + n(kb) + ')² ≈ ' + times(ans) + '.',
        ],
        check: '두께만 절반이면 1/4배가 되는 것과 같은 제곱 규칙이야.',
        traps: ['두께는 와류손에만 영향을 줘. 히스테리시스손은 두께와 거의 무관해.'],
      };
    },
  });

  // ───────── 단권변압기 ─────────
  T({
    id: 'mc1-auto-load-reverse',
    concept: 'mc-autotr',
    gen(r) {
      const [Vl, Vh] = r.pick([[3000, 3300], [200, 220], [6000, 6600], [100, 110], [3000, 3200], [200, 250], [2000, 2200], [380, 440]]);
      const Sw = r.pick([5, 10, 15, 20, 30]);
      const S = (Sw * Vh) / (Vh - Vl);
      if (!F.isNice(S, 1)) return null;
      return {
        params: { Vl, Vh, Sw },
        text: '자기용량 ' + q(Sw, 'kVA') + '인 단권변압기를 ' + q(Vl, 'V') + ' → ' + q(Vh, 'V') + ' 승압용으로 쓰면 공급할 수 있는 부하용량은 몇 kVA야?',
        formula: '부하용량 = 자기용량 × Vh/(Vh − Vl)',
        unit: 'kVA',
        answer: S,
        distractors: [
          { v: (Sw * Vl) / (Vh - Vl), why: '분자에 낮은 쪽 전압을 썼어. 분자는 높은 쪽 전압이야.' },
          { v: (Sw * (Vh - Vl)) / Vh, why: '거꾸로 곱했어. 부하용량은 자기용량보다 커야 해.' },
          { v: (Sw * Vh) / Vl, why: '전압비만 곱했어. 분모는 두 전압의 차이야.' },
          { v: Sw, why: '자기용량과 부하용량이 같다고 봤어. 그건 일반 변압기야.' },
          { v: (Sw * (Vh + Vl)) / (Vh - Vl), why: '분자에 두 전압의 합을 썼어.' },
        ],
        conclusion: '부하용량 = ' + n(Sw) + ' × ' + n(Vh) + '/(' + n(Vh) + ' − ' + n(Vl) + ') = ' + q(S, 'kVA'),
        steps: [
          '단권변압기: 자기용량/부하용량 = (Vh − Vl)/Vh (Vh 높은 전압, Vl 낮은 전압).',
          '부하용량을 구하는 것이니 뒤집어: S = 자기용량 × Vh/(Vh − Vl).',
          'S = ' + n(Sw) + ' × ' + n(Vh) + ' ÷ ' + n(Vh - Vl) + ' = ' + q(S, 'kVA') + '.',
        ],
        check: '자기용량 = ' + n(S) + ' × ' + n(Vh - Vl) + '/' + n(Vh) + ' = ' + n(Sw) + ' kVA. 맞아.',
        traps: ['전압 차이가 작을수록 같은 변압기로 더 큰 부하를 감당해.'],
      };
    },
  });

  T({
    id: 'mc1-auto-booster',
    concept: 'mc-autotr',
    gen(r) {
      const E1 = r.pick([3000, 3300, 6000, 6600]);
      const E2 = E1 >= 6000 ? r.pick([200, 220, 400]) : r.pick([200, 220, 300]);
      const Sw = r.pick([5, 10, 20, 30]);
      const Vh = E1 + E2;
      const I2 = (Sw * 1000) / E2;
      const S = (Vh * I2) / 1000;
      if (!F.isNice(S, 1)) return null;
      return {
        params: { E1, E2, Sw },
        text: '정격 1차 ' + q(E1, 'V') + ', 2차 ' + q(E2, 'V') + ', ' + q(Sw, 'kVA') + '인 단상 변압기를 승압용 단권변압기로 결선해서 ' + q(E1, 'V') + ' 선로의 전압을 올려. 공급할 수 있는 최대 부하용량은 몇 kVA야? (이상 변압기)',
        formula: '2차 전압 Vh = E1 + E2,  직렬권선 정격전류 I = 자기용량/E2,  부하용량 = Vh × I',
        unit: 'kVA',
        answer: S,
        minGap: 0.008,
        distractors: [
          { v: (E1 * I2) / 1000, why: '승압된 전압 대신 원래 전압을 곱했어. 부하에는 E1 + E2가 걸려.' },
          { v: (E2 * I2) / 1000, why: '자기용량을 그대로 답했어.' },
          { v: (Sw * Vh) / E1, why: '분모에 직렬 권선 전압 대신 E1을 썼어.' },
          { v: (Sw * (Vh + E2)) / E2, why: '부하 전압을 E1 + 2E2로 잡았어.' },
        ],
        conclusion: 'Vh = ' + n(Vh) + ' V, I = ' + n(Sw * 1000) + '/' + n(E2) + ' → 부하용량 = ' + q(S, 'kVA'),
        steps: [
          '원래 변압기 2차(' + n(E2) + ' V) 권선을 1차 위에 직렬로 이으면 부하 전압은 Vh = ' + n(E1) + ' + ' + n(E2) + ' = ' + q(Vh, 'V') + '.',
          '부하 전류는 직렬 권선을 지나니까 그 권선 정격전류가 한계: I = ' + n(Sw * 1000) + ' ÷ ' + n(E2) + ' ≈ ' + q(I2, 'A', 2) + '.',
          '부하용량 = Vh × I = ' + q(S, 'kVA') + '.',
        ],
        check: '자기용량 = 직렬권선 전압 × 전류 = ' + n(E2) + ' × ' + n(I2, 2) + ' ≈ ' + n(Sw * 1000) + ' VA. 원래 용량과 같아.',
        traps: ['직렬 권선(추가한 권선)의 전류가 용량 한계를 정해.'],
      };
    },
  });

  T({
    id: 'mc1-auto-connection',
    concept: 'mc-autotr',
    gen(r) {
      const conn = r.pick(['Y', 'V', 'D']);
      const [Vl, Vh] = r.pick([[3000, 3300], [6000, 6600], [3000, 3600], [2000, 2400], [5000, 6000], [200, 250]]);
      const x = (Vh - Vl) / Vh;
      const ratios = { Y: x, V: (2 / Math.sqrt(3)) * x, D: (Vh * Vh - Vl * Vl) / (Math.sqrt(3) * Vh * Vl) };
      const nm = { Y: '단권변압기 3대를 Y결선', V: '단권변압기 2대를 V결선', D: '단권변압기 3대의 권선을 고압 쪽 선간에 Δ로 잇고, 세 권선 모두 같은 방향·같은 비율의 도중 한 점에서 뽑은 탭을 저압 단자로 쓰는 Δ결선을' };
      const ans = ratios[conn];
      const others = ['Y', 'V', 'D'].filter((k) => k !== conn);
      return {
        params: { conn, Vl, Vh },
        text: nm[conn] + (conn === 'D' ? ' 써서 3상 ' : '해서 3상 ') + q(Vl, 'V') + '를 ' + q(Vh, 'V') + '로 승압해. 자기용량/부하용량은 약 얼마야?',
        formula: 'Y: (Vh−Vl)/Vh,  V: (2/√3)(Vh−Vl)/Vh,  Δ: (Vh²−Vl²)/(√3·Vh·Vl)',
        unit: '',
        decimals: 4,
        answer: ans,
        minGap: 0.015,
        distractors: [
          { v: ratios[others[0]], why: (others[0] === 'D' ? 'Δ' : others[0]) + '결선의 식을 썼어.' },
          { v: ratios[others[1]], why: (others[1] === 'D' ? 'Δ' : others[1]) + '결선의 식을 썼어.' },
          { v: (Vh - Vl) / Vl, why: '분모에 낮은 쪽 전압을 넣었어.' },
          { v: x / Math.sqrt(3), why: '√3으로 나눴어.' },
          { v: Vl / Vh, why: '전압비 자체를 답했어.' },
        ],
        conclusion: (conn === 'D' ? 'Δ' : conn) + '결선 자기용량/부하용량 ≈ ' + q(ans, '', 4),
        steps: [
          '단권변압기 3상 결선마다 자기용량 비 식이 달라. 기본(1상, Y)은 (Vh − Vl)/Vh.',
          conn === 'Y' ? 'Y결선은 상마다 1상 식이 그대로라 (Vh − Vl)/Vh.' : conn === 'V' ? 'V결선은 2대로 3상을 만들어서 2/√3배가 붙어.' : '권선의 탭으로 만드는 Δ결선은 (Vh² − Vl²)/(√3 Vh Vl)을 써.',
          '대입: ' + (conn === 'Y' ? '(' + n(Vh) + ' − ' + n(Vl) + ')/' + n(Vh) : conn === 'V' ? '(2/√3) × (' + n(Vh) + ' − ' + n(Vl) + ')/' + n(Vh) : '(' + n(Vh) + '² − ' + n(Vl) + '²)/(√3 × ' + n(Vh) + ' × ' + n(Vl) + ')') + ' ≈ ' + q(ans, '', 4) + '.',
        ],
        check: '전압 차이가 작은 승압이라 자기용량 비는 1보다 훨씬 작아야 해. ' + n(ans, 4) + ', 맞아.',
        traps: ['V결선은 Y결선 값의 2/√3 ≈ 1.155배.'],
      };
    },
  });

  T({
    id: 'mc1-auto-common-current',
    concept: 'mc-autotr',
    gen(r) {
      const [Vl, Vh] = r.pick([[200, 220], [100, 200], [200, 250], [3000, 3300], [220, 440], [2000, 2500], [100, 110]]);
      const S = r.pick([11, 22, 33, 50, 66, 100, 110]);
      const Il = (S * 1000) / Vl;
      const Ih = (S * 1000) / Vh;
      const ans = Il - Ih;
      if (!F.isNice(ans, 1)) return null;
      return {
        params: { Vl, Vh, S },
        text: '단권변압기로 ' + q(Vh, 'V') + '를 ' + q(Vl, 'V') + '로 낮춰 ' + q(S, 'kVA') + ' 부하에 공급해. 1·2차가 같이 쓰는 분로(공통) 권선에 흐르는 전류는 몇 A야? (단상, 이상 변압기)',
        formula: '공통 권선 전류 = 낮은 쪽 전류 − 높은 쪽 전류',
        unit: 'A',
        answer: ans,
        distractors: [
          { v: Il, why: '낮은 쪽 선로 전류를 답했어. 공통 권선에는 입력 전류만큼 빠진 값이 흘러.' },
          { v: Ih, why: '높은 쪽 전류(직렬 권선 전류)를 답했어.' },
          { v: Il + Ih, why: '두 전류를 더했어. 공통 권선에서는 서로 반대 방향이라 빼.' },
          { v: (S * 1000) / (Vh - Vl), why: '전압 차로 나눴어.' },
          { v: (Il - Ih) / 2, why: '2로 나눴어.' },
        ],
        conclusion: 'Ic = ' + n(Il, 2) + ' − ' + n(Ih, 2) + ' = ' + q(ans, 'A'),
        steps: [
          '낮은 쪽(부하) 전류 I2 = S/Vl = ' + n(S * 1000) + ' ÷ ' + n(Vl) + ' ≈ ' + q(Il, 'A', 2) + '.',
          '높은 쪽(전원) 전류 I1 = S/Vh = ' + n(S * 1000) + ' ÷ ' + n(Vh) + ' ≈ ' + q(Ih, 'A', 2) + '.',
          '분기점에서 전류가 합쳐지므로 공통 권선에는 I2 − I1 = ' + q(ans, 'A') + '.',
        ],
        check: '직렬 권선 (' + n(Vh - Vl) + ' V × ' + n(Ih, 2) + ' A) = 공통 권선 (' + n(Vl) + ' V × ' + n(ans, 2) + ' A) ≈ ' + n((Vh - Vl) * Ih / 1000, 3) + ' kVA. 두 권선 용량이 같아.',
        traps: ['공통 권선은 전류가 작아져서 가는 선을 써도 돼(구리 절약).'],
      };
    },
  });

  // ───────── 개념 판별(이론형) ─────────
  const st = (id, concept, text, correct, wrongs, conclusion, steps, check, traps, formula) =>
    S({
      id,
      concepts: [concept],
      text,
      choices: [{ label: correct[0], why: correct[1] }].concat(wrongs.map((w) => ({ label: w[0], why: w[1] }))),
      answer: 0,
      formula,
      conclusion,
      steps,
      check,
      traps,
    });

  st(
    'st-mc1-compensating',
    'mc-dc-gen',
    '직류기에서 전기자 반작용을 가장 효과적으로 없애는 방법은?',
    ['주자극 면에 보상 권선을 설치하고 전기자 전류와 반대 방향으로 전류를 흘린다', '정답이야. 전기자 도체 바로 앞에서 반대 방향 기자력을 만들어 지워 버려.'],
    [
      ['계자 권선의 저항을 줄인다', '계자 저항은 자속 크기를 바꿀 뿐 전기자 기자력을 지우지 못해.'],
      ['전기자 도체 수를 늘린다', '도체가 늘면 전기자 기자력이 커져 반작용이 더 심해져.'],
      ['브러시의 접촉 면적을 넓힌다', '접촉 면적은 전기자 반작용과 관계가 없어.'],
    ],
    '전기자 반작용에 가장 좋은 대책은 보상 권선이야.',
    ['전기자 반작용은 전기자 전류가 만든 자속이 주자속을 찌그러뜨리는 현상이야.', '보상 권선은 주자극 면에 홈을 파서 넣고, 전기자와 직렬로 이어 전류를 반대 방향으로 흘려.'],
    '보극은 중성축 부근의 정류를 돕는 것이고, 보상 권선은 극면 아래 전 구간의 반작용을 지워.',
    ['"반작용 대책 = 보상 권선, 정류 개선 = 보극"으로 구분해.']
  );

  st(
    'st-mc1-interpole',
    'mc-dc-gen',
    '직류기에 보극(interpole)을 설치하는 주된 목적은?',
    ['정류 중인 코일에 리액턴스 전압을 상쇄하는 전압을 유도해 정류를 좋게 한다', '정답이야. 중성축 위치의 작은 극이 정류 코일에 반대 방향 기전력을 만들어.'],
    [
      ['유기기전력을 크게 하기 위해서다', '보극 자속은 정류 구역에만 작용해 전압을 키우려는 게 아니야.'],
      ['회전수를 일정하게 유지하기 위해서다', '속도 제어는 계자·전압·저항 제어가 해.'],
      ['철손을 줄이기 위해서다', '철손은 규소강판 성층으로 줄여.'],
    ],
    '보극은 정류 개선용이야.',
    ['정류 중인 코일은 전류 방향이 급히 바뀌어 리액턴스 전압(L di/dt)이 생겨 불꽃이 나.', '보극은 그 전압과 반대인 전압(정류 전압)을 만들어 불꽃을 줄여.'],
    '보극 권선은 전기자와 직렬이라 전류가 커질수록 보상 전압도 커져.',
    ['"양호한 정류 = 보극, 탄소 브러시, 정류 주기 길게, 인덕턴스 작게".']
  );

  st(
    'st-mc1-self-excite',
    'mc-dc-gen',
    '분권 발전기가 자기 여자로 전압을 확립하지 못하는 원인이 될 수 있는 것은?',
    ['회전 방향을 반대로 돌려 계자전류가 잔류 자기를 지운다', '정답이야. 역회전하면 처음 생기는 전압 방향이 뒤집혀 잔류 자속을 없애는 쪽으로 계자전류가 흘러.'],
    [
      ['잔류 자기가 남아 있다', '잔류 자기는 자기 여자에 꼭 필요한 조건이야.'],
      ['계자 저항이 임계 저항보다 작다', '임계 저항보다 작아야 전압이 잘 확립돼.'],
      ['무부하로 기동한다', '분권 발전기는 무부하에서 전압을 확립하는 게 정상이야.'],
    ],
    '역회전하면 잔류 자기가 없어져 전압이 안 올라가.',
    ['자기 여자 조건: 잔류 자기가 있고, 계자저항 < 임계저항, 회전 방향이 올바를 것.', '역회전하면 잔류 전압이 반대로 생겨 계자전류가 잔류 자속을 상쇄해.'],
    '세 조건 중 하나라도 깨지면 전압이 확립되지 않아.',
    ['"잔류 자기 · 임계 저항 · 회전 방향" 세 가지를 세트로.']
  );

  st(
    'st-mc1-series-runaway',
    'mc-dc-motor',
    '직류 직권 전동기를 벨트로 부하에 연결하면 안 되는 이유는?',
    ['벨트가 벗겨지면 무부하가 되어 속도가 위험하게 올라간다', '정답이야. 직권은 부하전류 = 계자전류라 무부하면 자속이 거의 없어져 속도가 폭주해.'],
    [
      ['벨트가 벗겨지면 전동기가 갑자기 멈춘다', '멈추는 게 아니라 반대로 속도가 올라가.'],
      ['기동 토크가 작아서 벨트가 미끄러진다', '직권은 기동 토크가 오히려 커.'],
      ['벨트 때문에 전기자 저항이 늘어난다', '벨트는 전기 저항과 관계없어.'],
    ],
    '직권 전동기는 무부하 운전이 위험해서 벨트를 쓰지 않아.',
    ['N ∝ (V − IR)/Φ에서 직권은 Φ ∝ I야.', '무부하면 I가 거의 0이라 Φ가 거의 0 → N이 매우 커져.'],
    '분권 전동기에서는 계자가 전원에 병렬이라 무부하에서도 자속이 유지돼.',
    ['직권 → 무부하 위험(톱니바퀴·직결), 분권 → 계자 회로 끊김 위험.']
  );

  st(
    'st-mc1-speed-control',
    'mc-dc-motor',
    '직류 전동기 속도 제어 방법 중, 정출력 가변속도(속도가 올라가면 토크는 줄고 출력은 일정)에 해당하는 것은?',
    ['계자 제어', '정답이야. 자속을 줄이면 속도는 오르고 토크는 줄어 출력(T×ω)은 거의 일정해.'],
    [
      ['전압 제어', '전압 제어는 자속이 일정해 토크가 일정한 "정토크" 방식이야.'],
      ['직렬 저항 제어', '저항 제어는 저항 손실이 커서 효율이 나쁘고 정출력 방식이 아니야.'],
      ['2차 여자 제어', '유도전동기 속도 제어 방식이야.'],
    ],
    '계자 제어가 정출력 제어야.',
    ['N ∝ (V − IaRa)/Φ. 자속 Φ를 줄이면 속도가 올라가.', 'T = kΦIa라서 같은 전기자 전류면 토크는 줄어. 출력 = T × ω는 거의 일정.'],
    '워드 레오나드(전압 제어) 방식은 정토크, 계자 제어는 정출력.',
    ['"계자 = 정출력, 전압 = 정토크".']
  );

  st(
    'st-mc1-parallel-cond',
    'mc-tr-parallel',
    '3상 변압기 두 대를 병렬운전할 수 없는 결선 조합은?',
    ['Δ-Δ 결선과 Δ-Y 결선', '정답이야. Δ-Y는 2차 위상이 30° 어긋나서 순환전류가 크게 흘러.'],
    [
      ['Δ-Δ 결선과 Y-Y 결선', '둘 다 위상 변위가 0°라 병렬운전이 돼.'],
      ['Δ-Y 결선과 Y-Δ 결선', '둘 다 위상 변위가 30°로 같은 방향으로 맞추면 가능해.'],
      ['Δ-Y 결선과 Δ-Y 결선', '같은 결선은 위상이 같아 가능해.'],
    ],
    'Δ-Δ와 Δ-Y는 위상 변위가 달라 병렬운전이 안 돼.',
    ['병렬운전하려면 2차 전압의 크기와 위상이 같아야 해.', 'Δ와 Y의 개수가 홀수면(Δ-Δ와 Δ-Y 등) 30° 차이가 생겨.'],
    '조합에서 Δ(또는 Y)가 모두 짝수 개면 가능, 홀수 개면 불가능으로 확인해.',
    ['3상 병렬운전은 상회전 방향과 각 변위까지 같아야 해.']
  );

  st(
    'st-mc1-par-polarity',
    'mc-tr-parallel',
    '단상 변압기 두 대를 병렬운전할 때 극성이 맞지 않게 연결하면 어떻게 되는가?',
    ['두 2차 권선 사이에 매우 큰 순환전류가 흘러 권선이 소손된다', '정답이야. 2차 전압이 더해지는 방향이 되어 사실상 단락이 돼.'],
    [
      ['부하 분담이 용량 비대로 정확히 나눠진다', '극성이 틀리면 분담 이전에 단락 상태야.'],
      ['2차 전압이 절반이 된다', '전압이 줄지 않고 큰 순환전류가 흘러.'],
      ['철손만 조금 늘고 정상 운전한다', '정상 운전이 불가능해.'],
    ],
    '극성 불일치는 큰 순환전류로 이어져.',
    ['극성이 맞으면 두 2차 전압은 순환 경로에서 서로 상쇄돼.', '극성이 반대면 두 전압이 더해져 작은 내부 임피던스만 거쳐 전류가 흘러.'],
    '병렬운전 조건: 극성, 권수비(정격전압), %임피던스 전압, 저항·리액턴스 비가 같을 것.',
    ['용량이 달라도 %Z가 같으면 용량 비례 분담이야.']
  );

  st(
    'st-mc1-autotr-feature',
    'mc-autotr',
    '같은 부하를 담당할 때 일반(2권선) 변압기와 비교한 단권변압기의 설명으로 옳지 않은 것은?',
    ['1차와 2차가 전기적으로 절연되어 있어 고압 쪽 사고가 저압 쪽에 전달되지 않는다', '정답이야(틀린 설명). 단권변압기는 권선을 공유해 1·2차가 전기적으로 이어져 있어.'],
    [
      ['동량이 줄어 가볍고 값이 싸다', '옳은 설명이야. 공통 권선 전류가 작아 구리를 아껴.'],
      ['손실이 작아 효율이 높다', '옳은 설명이야. 같은 부하에서 자기용량이 작아 손실도 작아.'],
      ['누설 임피던스가 작아 단락전류가 크다', '옳은 설명이야. %Z가 작아서 단락전류 대책이 필요해.'],
    ],
    '단권변압기는 1·2차가 절연되어 있지 않아.',
    ['단권변압기는 권선 하나에서 탭을 내어 1·2차를 같이 써.', '그래서 고압 쪽 전압이 저압 쪽에 그대로 걸릴 위험이 있어 절연을 고압 기준으로 해야 해.'],
    '장점(작고 싸고 효율 좋음)과 단점(절연 없음, 단락전류 큼)을 함께 기억해.',
    ['"옳지 않은 것"을 묻는지 확인해.']
  );
})(globalThis.GISA);
