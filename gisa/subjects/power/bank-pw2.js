// 문제은행 확장 묶음 pw2 (전력공학: 서지·손실·이도·선로정수·송전·배전·%임피던스·차단기)
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const S = G.defineStatic;
  const S3 = F.SQRT3;
  const times = (v) => n(v, 4) + '배';

  // 개념 판별형: opts = [{label, why}], c = 정답 위치. 보기가 글자라서 kind 'expr' 로 만든다.
  const pickOne = (r, opts, c) => {
    const item = (i) => ({ label: opts[i].label, fn: () => i + 1 });
    const rest = r.shuffle(opts.map((o, i) => i).filter((i) => i !== c)).slice(0, 3);
    return {
      kind: 'expr',
      answer: item(c),
      correctWhy: '정답이야. ' + opts[c].why,
      distractors: rest.map((i) => Object.assign(item(i), { why: opts[i].why })),
    };
  };

  // ═════════ 서지(진행파)·피뢰기 ═════════
  T({
    id: 'pw2-surge-z',
    concept: 'pw-surge',
    gen(r) {
      const cable = r.chance(0.4);
      const Z = cable ? r.pick([30, 40, 50]) : r.pick([300, 400, 500]);
      const C = cable ? r.pick([0.2, 0.25, 0.4]) : r.pick([0.008, 0.009, 0.01]);
      const L = F.round(Z * Z * C * 1e-3, 6);
      const ans = Math.sqrt((L / C) * 1000);
      return {
        params: { L, C },
        text: '손실을 무시할 수 있는 ' + (cable ? '지중 케이블' : '가공선로') + '의 인덕턴스가 ' + q(L, 'mH/km', 4) + ', 정전용량이 ' + q(C, 'μF/km', 4) + '이야. 진행파가 느끼는 특성(서지)임피던스는 몇 Ω이야?',
        formula: 'Z = √(L / C)  (L은 H, C는 F)',
        unit: 'Ω',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: Math.sqrt(L / C), why: '단위를 안 맞췄어. mH는 10⁻³, μF는 10⁻⁶이라서 비가 1000배 차이 나.' },
          { v: (L / C) * 1000, why: '제곱근을 안 씌웠어. 이 값은 Z²이야.' },
          { v: L / C, why: '제곱근도 단위 환산도 빠졌어.' },
          { v: 1000 / ans, why: 'C/L 로 거꾸로 넣었어. 특성임피던스는 √(L/C)야.' },
        ],
        conclusion: 'Z = √(L/C) = ' + q(ans, 'Ω', 1),
        steps: [
          '특성임피던스는 선로를 달려가는 파동의 "전압 ÷ 전류" 값이야. 길이와 상관없이 Z = √(L/C).',
          '단위를 맞춰: L = ' + n(L, 4) + ' × 10⁻³ H/km, C = ' + n(C, 4) + ' × 10⁻⁶ F/km.',
          'L/C = ' + n(L, 4) + ' ÷ ' + n(C, 4) + ' × 1000 = ' + n((L / C) * 1000, 1) + ', 제곱근을 씌우면 ' + q(ans, 'Ω', 1) + '.',
        ],
        check: n(ans, 1) + '² × ' + n(C, 4) + ' μF = ' + n(ans * ans * C * 1e-3, 4) + ' mH. 주어진 L과 같아.',
        traps: ['가공선로는 수백 Ω, 케이블은 수십 Ω 정도야. 자릿수가 이상하면 단위를 다시 봐.'],
      };
    },
  });

  T({
    id: 'pw2-surge-z2',
    concept: 'pw-surge',
    gen(r) {
      const Z1 = r.pick([300, 400, 500]);
      const Z2 = r.pick([50, 100, 200, 600, 900, 1100, 1200, 1500, 2000]);
      const e = r.pick([100, 150, 200, 300, 450, 600]);
      const et = (2 * Z2 * e) / (Z1 + Z2);
      if (!F.isNice(et, 1)) return null;
      return {
        params: { Z1, e, et },
        text: '특성임피던스 ' + q(Z1, 'Ω') + '인 선로를 따라 ' + q(e, 'kV') + '의 진행파가 와서 다른 선로와의 접속점을 지났더니, 넘어간 투과파 전압이 ' + q(et, 'kV', 1) + '였어. 넘어간 쪽 선로의 특성임피던스 Z₂는?',
        formula: 'e_t = 2Z₂/(Z₁ + Z₂) · e  →  Z₂ = Z₁·e_t / (2e − e_t)',
        unit: 'Ω',
        decimals: 1,
        answer: Z2,
        distractors: [
          { v: (Z1 * et) / e, why: '전압비가 임피던스비와 같다고 봤어. 투과계수는 2Z₂/(Z₁+Z₂)야.' },
          { v: (Z1 * (2 * e - et)) / et, why: '분자와 분모를 거꾸로 정리했어.' },
          { v: (Z1 * et) / (2 * e + et), why: '이항할 때 부호를 틀렸어. 2Z₂e − Z₂e_t = Z₁e_t 야.' },
          { v: (Z1 * et) / (2 * e), why: '분모의 e_t를 빠뜨렸어. Z₂가 양쪽에 있어서 모아야 해.' },
        ],
        conclusion: 'Z₂ = Z₁·e_t/(2e − e_t) = ' + q(Z2, 'Ω', 1),
        steps: [
          '투과 공식 e_t = 2Z₂/(Z₁+Z₂) × e 에서 모르는 건 Z₂ 하나야.',
          '양변에 (Z₁+Z₂)를 곱하면 e_t·Z₁ + e_t·Z₂ = 2e·Z₂.',
          'Z₂끼리 모으면 Z₂ = Z₁·e_t ÷ (2e − e_t) = ' + n(Z1) + ' × ' + n(et, 1) + ' ÷ ' + n(2 * e - et, 1) + ' = ' + q(Z2, 'Ω', 1) + '.',
        ],
        check: '2 × ' + n(Z2) + ' ÷ ' + n(Z1 + Z2) + ' × ' + n(e) + ' = ' + n(et, 1) + ' kV. 맞아.',
        traps: ['투과 전압이 입사 전압보다 크면 Z₂ > Z₁, 작으면 Z₂ < Z₁이야. 답을 이걸로 먼저 걸러.'],
      };
    },
  });

  T({
    id: 'pw2-surge-current',
    concept: 'pw-surge',
    gen(r) {
      const Z1 = r.pick([300, 400, 500]);
      const Z2 = r.pick([30, 40, 50, 100, 200, 600, 800, 1000]);
      const e = r.pick([100, 200, 300, 400, 500]);
      const ans = (2 * e * 1000) / (Z1 + Z2);
      return {
        params: { Z1, Z2, e },
        text: '특성임피던스 ' + q(Z1, 'Ω') + '인 선로에서 ' + q(e, 'kV') + '의 진행파가 특성임피던스 ' + q(Z2, 'Ω') + '인 선로로 넘어가. 넘어간 투과파 "전류"는 약 몇 A야?',
        formula: 'i_t = e_t / Z₂ = 2e / (Z₁ + Z₂)',
        unit: 'A',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (e * 1000) / Z1, why: '이건 접속점에 오기 전의 입사 전류(e/Z₁)야.' },
          { v: (e * 1000) / Z2, why: '투과 전압을 구하지 않고 입사 전압을 Z₂로 나눴어.' },
          { v: (e * 1000) / (Z1 + Z2), why: '2를 빠뜨렸어. 투과 전압이 2Z₂e/(Z₁+Z₂)라서 전류는 2e/(Z₁+Z₂)야.' },
          { v: (2 * e * 1000) / Z2, why: '접속점이 완전히 개방된 것처럼 전압을 2배로 잡았어.' },
        ],
        conclusion: 'i_t = 2e/(Z₁+Z₂) = ' + q(ans, 'A', 1),
        steps: [
          '먼저 투과 전압: e_t = 2Z₂/(Z₁+Z₂) × e = ' + n((2 * Z2 * e) / (Z1 + Z2), 2) + ' kV.',
          '전류는 그 전압을 넘어간 선로의 임피던스로 나눠: i_t = e_t / Z₂.',
          'kV를 V로 바꿔 계산하면 ' + q(ans, 'A', 1) + '.',
        ],
        check: '전류 연속: 입사 전류 ' + n((e * 1000) / Z1, 1) + ' A − 반사 전류 ' + n((((Z2 - Z1) / (Z2 + Z1)) * e * 1000) / Z1, 1) + ' A = 투과 전류 ' + n(ans, 1) + ' A.',
        traps: ['전류의 반사 부호는 전압과 반대야. 투과 전류는 2e/(Z₁+Z₂)로 바로 구해도 돼.'],
      };
    },
  });

  T({
    id: 'pw2-surge-branch',
    concept: 'pw-surge',
    gen(r) {
      const Z1 = r.pick([300, 400, 500]);
      const Z = r.pick([300, 400, 500, 600]);
      const k = r.pick([2, 3, 4]);
      const e = r.pick([150, 300, 600, 900, 1200]);
      const Z2 = Z / k;
      const ans = ((2 * Z2) / (Z1 + Z2)) * e;
      return {
        params: { Z1, Z, k, e },
        text: '특성임피던스 ' + q(Z1, 'Ω') + '인 선로에서 ' + q(e, 'kV') + '의 진행파가 분기점에 도달했어. 분기점 뒤에는 특성임피던스 ' + q(Z, 'Ω') + '인 긴 선로 ' + k + '개가 병렬로 갈라져 있어(분기선 끝에서 되돌아오는 파는 생각하지 않아). 분기점의 전압은 약 몇 kV야?',
        formula: 'Z₂ = Z/n (병렬),  e_t = 2Z₂/(Z₁ + Z₂) · e',
        unit: 'kV',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: ((2 * Z) / (Z1 + Z)) * e, why: '분기선 하나만 있는 것처럼 계산했어. 병렬 ' + k + '개면 합성 임피던스는 Z/' + k + '야.' },
          { v: ((2 * k * Z) / (Z1 + k * Z)) * e, why: '분기선들을 직렬로 더했어. 같은 분기점에 매달렸으니 병렬이야.' },
          { v: (Z2 / (Z1 + Z2)) * e, why: '투과계수의 2를 빠뜨렸어.' },
          { v: e / k, why: '전압이 갈래 수만큼 나눠진다고 봤어. 병렬 갈래에는 같은 전압이 걸려.' },
        ],
        conclusion: '분기점 전압 = 2Z₂/(Z₁+Z₂) × e ≈ ' + q(ans, 'kV', 1),
        steps: [
          '파동이 분기점에서 보는 것은 선로 ' + k + '개의 병렬이야: Z₂ = ' + n(Z) + ' ÷ ' + k + ' = ' + n(Z2, 2) + ' Ω.',
          '투과계수 = 2Z₂/(Z₁+Z₂) = 2 × ' + n(Z2, 2) + ' ÷ ' + n(Z1 + Z2, 2) + ' = ' + n((2 * Z2) / (Z1 + Z2), 4) + '.',
          '분기점 전압 = 계수 × ' + n(e) + ' ≈ ' + q(ans, 'kV', 1) + '.',
        ],
        check: '들어온 전류 (e − e_r)/Z₁ 와 갈라진 ' + k + '개 전류의 합 ' + k + ' × e_t/Z 가 같아야 해(' + n((2 * e - ans) / Z1, 4) + ' kA).',
        traps: ['갈래가 많을수록 Z₂가 작아져서 분기점 전압은 낮아져.'],
      };
    },
  });

  T({
    id: 'pw2-surge-which',
    concept: 'pw-surge',
    gen(r) {
      const kind = r.pick([0, 1, 2, 3, 4]); // 단락, Z2<Z1, 정합, Z2>Z1, 개방
      const Z1 = r.pick([300, 400, 500]);
      const Z2 = kind === 1 ? r.pick([30, 50, 100, 200]) : kind === 3 ? r.pick([700, 1000, 1500, 2000]) : kind === 2 ? Z1 : 0;
      const where =
        kind === 0 ? '끝이 대지에 단락(접지)된 곳' : kind === 4 ? '끝이 아무것도 연결되지 않고 열려 있는 곳' : '특성임피던스 ' + q(Z2, 'Ω') + '인 선로와의 접속점';
      const opts = [
        { label: '0이 된다', why: '전압이 0이 되는 건 끝이 단락(Z₂ = 0)일 때야.' },
        { label: '0보다 크고 e보다 작다', why: '이건 Z₂가 Z₁보다 작을 때야. 반사파가 반대 극성이라 전압이 깎여.' },
        { label: 'e와 같다', why: '이건 Z₂ = Z₁(정합)이라 반사가 없을 때야.' },
        { label: 'e보다 크고 2e보다 작다', why: '이건 Z₂가 Z₁보다 크지만 무한대는 아닐 때야. 같은 극성 반사가 더해져.' },
        { label: '정확히 2e가 된다', why: '2배는 끝이 개방(Z₂ = ∞)일 때야.' },
      ];
      const base = pickOne(r, opts, kind);
      return Object.assign(base, {
        params: { Z1, Z2, kind },
        text: '특성임피던스 ' + q(Z1, 'Ω') + '인 선로를 따라 전압 e의 진행파가 ' + where + '에 도달했어. 그 점의 전압은?',
        formula: '접속점 전압 = 2Z₂/(Z₁ + Z₂) · e',
        conclusion: '접속점 전압은 "' + base.answer.label + '" 야.',
        steps: [
          '접속점 전압 = 입사 + 반사 = 2Z₂/(Z₁+Z₂) × e.',
          kind === 0 ? '단락이면 Z₂ = 0 → 계수 0.' : kind === 4 ? '개방이면 Z₂ = ∞ → 계수 2.' : 'Z₂ = ' + n(Z2) + ', Z₁ = ' + n(Z1) + ' → 계수 ' + n((2 * Z2) / (Z1 + Z2), 3) + '.',
        ],
        check: '계수는 Z₂가 0에서 ∞로 커질 때 0 → 1(Z₂ = Z₁) → 2 로 커져.',
        traps: ['Z₂가 커질수록 접속점 전압이 커지고, 최대는 2배야.'],
      });
    },
  });

  T({
    id: 'pw2-surge-arrester',
    concept: 'pw-surge',
    gen(r) {
      const Z = r.pick([300, 400, 500]);
      const e = r.pick([300, 400, 500, 600, 700, 800]);
      const Va = r.pick([200, 250, 300, 350, 450]);
      const ans = (2 * e - Va) / Z;
      return {
        params: { Z, e, Va },
        text: '특성임피던스 ' + q(Z, 'Ω') + '인 선로의 끝에 피뢰기가 있어(그 뒤 기기 쪽은 개방으로 봐). 파고값 ' + q(e, 'kV') + '의 진행파가 들어와 피뢰기가 방전했고, 제한전압이 ' + q(Va, 'kV') + '였어. 피뢰기 방전전류는 몇 kA야?',
        formula: 'i = (2e − Vₐ) / Z',
        unit: 'kA',
        decimals: 3,
        answer: ans,
        distractors: [
          { v: (e - Va) / Z, why: '2e가 아니라 e를 썼어. 선로 끝에서는 전압이 2배가 되려고 해.' },
          { v: e / Z, why: '이건 입사 전류야. 피뢰기 전류는 (2e − Vₐ)/Z.' },
          { v: (2 * e) / Z, why: '제한전압을 안 뺐어. 피뢰기 양단에 Vₐ가 남아 있어.' },
          { v: (2 * e + Va) / Z, why: '제한전압은 더하는 게 아니라 빼야 해.' },
        ],
        conclusion: 'i = (2e − Vₐ)/Z = ' + q(ans, 'kA', 3),
        steps: [
          '선로 끝을 전원처럼 바꾸면 "전압 2e, 내부 임피던스 Z"인 회로가 돼.',
          '피뢰기는 양단 전압을 Vₐ로 붙잡으니까 Z에 걸리는 전압은 2e − Vₐ = ' + n(2 * e - Va) + ' kV.',
          '전류 = ' + n(2 * e - Va) + ' kV ÷ ' + n(Z) + ' Ω = ' + q(ans, 'kA', 3) + '.',
        ],
        check: 'kV ÷ Ω = kA. Vₐ + Z·i = ' + n(Va) + ' + ' + n(Z * ans, 1) + ' = 2e.',
        traps: ['방전전류 공식의 2e를 잊지 마.'],
      };
    },
  });

  T({
    id: 'pw2-surge-margin',
    concept: 'pw-surge',
    gen(r) {
      const B = r.pick([550, 650, 750, 900, 1050]);
      const Va = r.pick([380, 400, 460, 500, 600, 700]);
      if (B < Va * 1.15) return null;
      const ans = ((B - Va) / Va) * 100;
      return {
        params: { B, Va },
        text: '어떤 기기의 충격절연강도(BIL)가 ' + q(B, 'kV') + '이고, 이 기기를 지키는 피뢰기의 제한전압이 ' + q(Va, 'kV') + '야. 보호 여유도는 약 몇 %야?',
        formula: '보호 여유도 = (BIL − 제한전압) / 제한전압 × 100',
        unit: '%',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: ((B - Va) / B) * 100, why: '분모를 BIL로 했어. 여유도의 기준은 제한전압이야.' },
          { v: (B / Va) * 100, why: '빼지 않고 비율만 구했어. 여유는 "남는 몫"이야.' },
          { v: (Va / B) * 100, why: '제한전압이 BIL의 몇 %인지 구했어.' },
          { v: B - Va, why: '전압 차이(kV)를 그대로 %라고 썼어.' },
        ],
        conclusion: '여유도 = (' + n(B) + ' − ' + n(Va) + ') ÷ ' + n(Va) + ' × 100 ≈ ' + q(ans, '%', 1),
        steps: ['BIL은 기기가 견디는 충격전압, 제한전압은 피뢰기가 동작할 때 남는 전압이야.', '남는 여유 = ' + n(B) + ' − ' + n(Va) + ' = ' + n(B - Va) + ' kV.', '제한전압으로 나눠 %로: ≈ ' + q(ans, '%', 1) + '.'],
        check: n(Va) + ' × (1 + ' + n(ans / 100, 4) + ') ≈ ' + n(B) + ' kV.',
        traps: ['분모는 피뢰기 제한전압이야.'],
      };
    },
  });

  // ═════════ 선로 손실 ═════════
  T({
    id: 'pw2-loss-rate',
    concept: 'pw-loss',
    gen(r) {
      const P = r.pick([1000, 2000, 3000, 5000]);
      const V = r.pick([6.6, 11, 22.9, 33]);
      const pf = r.pick([0.8, 0.9, 1]);
      const R = r.pick([0.5, 1, 2, 3, 4]);
      const ans = ((P * 1000 * R) / ((V * 1000) ** 2 * pf * pf)) * 100;
      if (ans < 0.5 || ans > 20) return null;
      return {
        params: { P, V, pf, R },
        text: '선간전압 ' + q(V, 'kV') + '의 3상 3선식 선로로 역률 ' + n(pf) + '인 ' + q(P, 'kW') + '를 보내고 있어. 한 선의 저항이 ' + q(R, 'Ω') + '일 때 전력손실률(손실 ÷ 보낸 전력)은 약 몇 %야?',
        formula: '손실률 = PR / (V²cos²θ) × 100',
        unit: '%',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: ans * pf * pf, why: '역률을 빠뜨렸어.' },
          { v: ans * pf, why: '역률을 제곱하지 않았어.' },
          { v: ans * 3, why: '3을 한 번 더 곱했어. 3I²R에 I를 넣으면 3이 약분돼.' },
          { v: ans * S3, why: '√3을 곱했어. 손실률 식에는 √3이 남지 않아.' },
          { v: ans / 3, why: '한 선의 손실만 셌어.' },
        ],
        conclusion: '손실률 = PR/(V²cos²θ) × 100 ≈ ' + q(ans, '%', 2),
        steps: [
          '손실 Pℓ = P²R/(V²cos²θ) 를 P로 나누면 손실률 = PR/(V²cos²θ).',
          '단위를 W, V로: P = ' + n(P * 1000) + ' W, V = ' + n(V * 1000) + ' V.',
          n(P * 1000) + ' × ' + n(R) + ' ÷ (' + n(V * 1000) + '² × ' + n(pf) + '²) × 100 ≈ ' + q(ans, '%', 2) + '.',
        ],
        check: '선전류 ' + n((P * 1000) / (S3 * V * 1000 * pf), 2) + ' A 로 3I²R을 구해 P로 나눠도 같아.',
        traps: ['손실"률"은 P에 비례, 손실은 P²에 비례해.'],
      };
    },
  });

  T({
    id: 'pw2-loss-maxp',
    concept: 'pw-loss',
    gen(r) {
      const k = r.pick([5, 8, 10]);
      const V = r.pick([6.6, 11, 22.9, 33]);
      const pf = r.pick([0.8, 0.9, 1]);
      const R = r.pick([2, 4, 5, 8]);
      const ans = ((k / 100) * (V * 1000) ** 2 * pf * pf) / R / 1000;
      return {
        params: { k, V, pf, R },
        text: '선간전압 ' + q(V, 'kV') + ', 역률 ' + n(pf) + '인 3상 3선식 선로가 있어. 한 선의 저항이 ' + q(R, 'Ω') + '일 때 전력손실률을 ' + q(k, '%') + '로 하면 보낼 수 있는 전력은 약 몇 kW야? (손실률 = 손실 ÷ 보낸 전력)',
        formula: 'k = PR/(V²cos²θ)  →  P = kV²cos²θ / R',
        unit: 'kW',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: ans / (pf * pf), why: '역률을 빠뜨렸어.' },
          { v: ans / pf, why: '역률을 제곱하지 않았어.' },
          { v: ans / 3, why: 'R 자리에 3R을 넣었어. 공식의 R은 한 선 값 그대로야.' },
          { v: ans * 3, why: '3을 한 번 더 곱했어.' },
          { v: ans * S3, why: '√3을 더 곱했어.' },
          { v: ans * 2, why: '단상 2선식처럼 2를 섞었어.' },
        ],
        conclusion: 'P = kV²cos²θ/R ≈ ' + q(ans, 'kW', 1),
        steps: [
          '손실률 k = PR/(V²cos²θ) 를 P에 대해 풀어.',
          'P = ' + n(k / 100) + ' × (' + n(V * 1000) + ')² × ' + n(pf) + '² ÷ ' + n(R) + ' = ' + n(ans * 1000, 0) + ' W.',
          'kW로 바꾸면 ≈ ' + q(ans, 'kW', 1) + '.',
        ],
        check: '그 전력의 선전류 ' + n((ans * 1000) / (S3 * V * 1000 * pf), 2) + ' A 로 3I²R ≈ ' + n((3 * ((ans * 1000) / (S3 * V * 1000 * pf)) ** 2 * R) / 1000, 1) + ' kW, 전력의 ' + n(k) + '%야.',
        traps: ['손실률이 일정하면 보낼 수 있는 전력은 V²에 비례해.'],
      };
    },
  });

  T({
    id: 'pw2-loss-cap',
    concept: 'pw-loss',
    gen(r) {
      const [V1, V2] = r.pick([[3.3, 6.6], [3.3, 5.7], [6.6, 22.9], [11, 22], [22, 66], [66, 154], [154, 345]]);
      const P1 = r.pick([500, 1000, 2000, 3000, 6000]);
      const ans = P1 * (V2 / V1) ** 2;
      return {
        params: { V1, V2, P1 },
        text: '어떤 선로가 ' + q(V1, 'kV') + '로 ' + q(P1, 'kW') + '를 보내고 있어. 같은 선로에서 전압을 ' + q(V2, 'kV') + '로 올리고 전력손실률은 그대로 두면 약 몇 kW까지 보낼 수 있어? (역률 일정)',
        formula: '손실률 일정 → P ∝ V²',
        unit: 'kW',
        decimals: 0,
        answer: ans,
        distractors: [
          { v: (P1 * V2) / V1, why: '전압에 비례한다고 봤어. 손실률이 같으면 전압의 제곱에 비례해.' },
          { v: P1 * Math.sqrt(V2 / V1), why: '제곱 대신 제곱근을 썼어.' },
          { v: P1 * (V1 / V2) ** 2, why: '비를 거꾸로 넣었어. 전압을 올리면 더 많이 보낼 수 있어.' },
          { v: P1 * (V2 / V1) ** 3, why: '세제곱이 아니라 제곱이야.' },
        ],
        conclusion: 'P₂ = P₁ × (V₂/V₁)² ≈ ' + q(ans, 'kW', 0),
        steps: ['손실률 k = PR/(V²cos²θ). k, R, cosθ가 그대로면 P는 V²에 비례해.', '전압비 = ' + n(V2) + ' ÷ ' + n(V1) + ' = ' + n(V2 / V1, 4) + '.', 'P₂ = ' + n(P1) + ' × ' + n(V2 / V1, 4) + '² ≈ ' + q(ans, 'kW', 0) + '.'],
        check: 'P/V² 값이 전과 후에 같아: ' + n(P1 / (V1 * V1), 3) + ' = ' + n(ans / (V2 * V2), 3) + '.',
        traps: ['"손실률 일정"이면 P ∝ V², "전력 일정"이면 손실 ∝ 1/V².'],
      };
    },
  });

  T({
    id: 'pw2-loss-area',
    concept: 'pw-loss',
    gen(r) {
      const k = r.pick([2, 3, 4, 5]);
      const [a, b] = r.pick([[0.8, 1], [0.6, 0.8], [0.6, 1], [0.8, 0.8], [0.9, 0.9]]);
      const ans = (a / (k * b)) ** 2;
      return {
        params: { k, a, b },
        text: '같은 전력을 같은 거리에 같은 재질의 전선으로 보내고 전력손실도 같게 할 거야. 송전전압을 ' + k + '배로 올리고 역률이 ' + n(a) + '에서 ' + n(b) + (a === b ? '로 그대로라면' : '로 바뀐다면') + ', 필요한 전선 단면적은 처음의 몇 배야?',
        formula: 'A ∝ 1 / (V²cos²θ)',
        label: times,
        answer: ans,
        distractors: [
          { v: a / (k * b), why: '제곱을 하지 않았어.' },
          { v: 1 / (k * k), why: '전압 효과만 넣고 역률 변화를 빠뜨렸어.' },
          { v: (a / b) ** 2, why: '역률만 넣고 전압 효과를 빠뜨렸어.' },
          { v: k * k, why: '전압을 올리면 전선이 굵어져야 한다고 거꾸로 봤어.' },
          { v: 1 / k, why: '단면적이 전압에 반비례한다고 봤어. 전압의 제곱에 반비례해.' },
        ],
        conclusion: 'A₂/A₁ = (' + n(a) + ' / (' + k + ' × ' + n(b) + '))² = ' + times(ans),
        steps: ['전류 I = P/(√3Vcosθ), 손실 3I²(ρl/A) 를 같게 두면 A ∝ I² ∝ 1/(V²cos²θ).', 'A₂/A₁ = (V₁cosθ₁ / V₂cosθ₂)².', '= (' + n(a) + ' ÷ (' + k + ' × ' + n(b) + '))² = ' + times(ans) + '.'],
        check: '전류가 ' + n(a / (k * b), 4) + '배가 되니, 저항이 1/' + n(a / (k * b), 4) + '² 배여도 손실은 같아. 저항은 단면적에 반비례해.',
        traps: ['전선 "중량"도 길이가 같으면 단면적에 비례해.'],
      };
    },
  });

  T({
    id: 'pw2-loss-pfc',
    concept: 'pw-loss',
    gen(r) {
      const Pl = r.pick([50, 80, 100, 120, 160, 200, 250]);
      const [a, b] = r.pick([[0.6, 0.8], [0.6, 0.9], [0.7, 0.9], [0.8, 1], [0.6, 1], [0.7, 0.95]]);
      const ans = Pl * (1 - (a / b) ** 2);
      return {
        params: { Pl, a, b },
        text: '선로 손실이 ' + q(Pl, 'kW') + '인 배전선의 부하 역률을 콘덴서로 ' + n(a) + '에서 ' + n(b) + '로 개선했어(부하 전력과 수전 전압은 같아). 손실은 약 몇 kW 줄어들어?',
        formula: '감소량 = Pℓ × {1 − (cosθ₁/cosθ₂)²}',
        unit: 'kW',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: Pl * (a / b) ** 2, why: '이건 개선 후 "남는" 손실이야. 묻는 건 줄어든 양이야.' },
          { v: Pl * (1 - a / b), why: '손실이 역률에 1차로 반비례한다고 봤어. 제곱이야.' },
          { v: Pl * ((b / a) ** 2 - 1), why: '기준을 개선 후 손실로 잡았어. 지금 손실은 개선 전 값이야.' },
          { v: Pl * (b - a), why: '역률 차이를 그냥 곱했어.' },
        ],
        conclusion: '줄어드는 손실 = ' + n(Pl) + ' × {1 − (' + n(a) + '/' + n(b) + ')²} ≈ ' + q(ans, 'kW', 1),
        steps: ['손실은 전류의 제곱, 전류는 역률에 반비례해 → 손실 ∝ 1/cos²θ.', '개선 후 손실 = ' + n(Pl) + ' × (' + n(a) + '/' + n(b) + ')² ≈ ' + n(Pl * (a / b) ** 2, 1) + ' kW.', '줄어든 양 = ' + n(Pl) + ' − ' + n(Pl * (a / b) ** 2, 1) + ' ≈ ' + q(ans, 'kW', 1) + '.'],
        check: '남는 손실 + 줄어든 손실 = ' + n(Pl) + ' kW.',
        traps: ['"줄어든 양"인지 "남은 손실"인지 끝까지 읽어.'],
      };
    },
  });

  T({
    id: 'pw2-loss-wire',
    concept: 'pw-loss',
    gen(r) {
      const len = r.pick([1, 2, 3, 5]);
      const A = r.pick([38, 60, 100, 150, 200]);
      const I = r.pick([50, 100, 150, 200]);
      const R = (len * 1000) / (55 * A);
      const ans = (3 * I * I * R) / 1000;
      return {
        params: { len, A, I },
        text: '길이 ' + q(len, 'km') + '인 3상 3선식 선로의 전선 단면적이 ' + q(A, 'mm²') + '이고 고유저항은 1/55 Ω·mm²/m야. 선전류가 ' + q(I, 'A') + '일 때 선로 전체의 손실은 약 몇 kW야?',
        formula: 'R = ρl/A,  Pℓ = 3I²R',
        unit: 'kW',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: ans / 3, why: '한 선의 손실만 구했어. 3선이니 3배야.' },
          { v: (ans * 2) / 3, why: '단상 2선식처럼 2선으로 계산했어.' },
          { v: ans * 2, why: '길이를 왕복으로 2배 했어. 3상 3I²R의 R은 한 선(편도) 저항이야.' },
          { v: ans / S3, why: '3 대신 √3을 곱했어.' },
        ],
        conclusion: 'R ≈ ' + n(R, 4) + ' Ω, Pℓ = 3I²R ≈ ' + q(ans, 'kW', 2),
        steps: ['한 선의 저항: R = ρ × 길이 ÷ 단면적 = (1/55) × ' + n(len * 1000) + ' ÷ ' + n(A) + ' ≈ ' + n(R, 4) + ' Ω.', '3선 손실: 3 × ' + n(I) + '² × ' + n(R, 4) + ' ≈ ' + n(ans * 1000, 1) + ' W.', 'kW로 ≈ ' + q(ans, 'kW', 2) + '.'],
        check: '단면적을 2배로 하면 저항과 손실이 절반이 돼야 해. R ∝ 1/A.',
        traps: ['길이 단위는 m로 바꿔. 고유저항이 Ω·mm²/m이라서 그래.'],
      };
    },
  });

  T({
    id: 'pw2-loss-factor',
    concept: 'pw-loss',
    gen(r) {
      const Pm = r.pick([50, 80, 100, 200]);
      const Fl = r.pick([0.4, 0.5, 0.6, 0.7, 0.8]);
      const al = r.pick([0.1, 0.2, 0.3, 0.4]);
      const H = al * Fl + (1 - al) * Fl * Fl;
      const ans = H * Pm * 24;
      return {
        params: { Pm, Fl, al },
        text: '배전선로의 최대부하 때 손실이 ' + q(Pm, 'kW') + '이고 하루 부하율 F = ' + n(Fl) + '야. 손실계수를 H = αF + (1 − α)F², α = ' + n(al) + '로 볼 때 하루 손실 전력량은 몇 kWh야?',
        formula: '손실계수 H = 평균손실/최대손실,  W = H × Pm × 24',
        unit: 'kWh',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: Fl * Pm * 24, why: '손실계수 대신 부하율을 곱했어. 손실은 전류 제곱이라 따로 손실계수를 써.' },
          { v: Fl * Fl * Pm * 24, why: 'H = F² 로만 봤어. 주어진 식에는 αF 항도 있어.' },
          { v: ((1 - al) * Fl + al * Fl * Fl) * Pm * 24, why: 'α와 (1 − α) 자리를 바꿨어.' },
          { v: Pm * 24, why: '하루 종일 최대부하라고 본 거야.' },
          { v: H * Pm, why: '24시간을 곱하지 않았어. 이건 평균 손실전력(kW)이야.' },
        ],
        conclusion: 'H = ' + n(H, 4) + ', W = H·Pm·24 = ' + q(ans, 'kWh', 2),
        steps: ['H = ' + n(al) + ' × ' + n(Fl) + ' + ' + n(1 - al) + ' × ' + n(Fl) + '² = ' + n(H, 4) + '.', '평균 손실 = H × 최대손실 = ' + n(H * Pm, 3) + ' kW.', '하루 손실 전력량 = 평균 손실 × 24 h = ' + q(ans, 'kWh', 2) + '.'],
        check: 'H는 F²(' + n(Fl * Fl, 4) + ')과 F(' + n(Fl) + ') 사이여야 해. ' + n(H, 4) + ' 맞아.',
        traps: ['부하율 ≥ 손실계수 ≥ 부하율².'],
      };
    },
  });

  T({
    id: 'pw2-loss-uniform',
    concept: 'pw-loss',
    gen(r) {
      const X = r.pick([12, 18, 24, 30, 36, 45, 60, 90, 120]);
      const toU = r.chance(0.6);
      const ans = toU ? X / 3 : X * 3;
      const from = toU ? '부하가 모두 선로 끝에 몰려 있을 때' : '부하가 선로 전체에 균등하게 분포해 있을 때';
      const to = toU ? '선로 전체에 균등하게 분포시키면' : '모두 선로 끝에 몰아 놓으면';
      return {
        params: { X, toU },
        text: from + ' 선로의 전력손실이 ' + q(X, 'kW') + '였어. 선로와 부하 전류의 합은 그대로 두고 부하를 ' + to + ' 손실은 몇 kW야?',
        formula: '균등분포 손실 = 말단 집중 손실 × 1/3',
        unit: 'kW',
        decimals: 2,
        answer: ans,
        distractors: toU
          ? [
              { v: X / 2, why: '1/2배는 전압강하의 비야. 손실은 1/3이야.' },
              { v: X, why: '부하 분포가 바뀌면 선로에 흐르는 전류 분포가 달라져서 손실도 달라져.' },
              { v: X * 3, why: '거꾸로야. 분산시키면 손실이 줄어.' },
              { v: (X * 2) / 3, why: '2/3이 아니라 1/3이야.' },
            ]
          : [
              { v: X * 2, why: '2배는 전압강하 쪽 비야. 손실은 3배야.' },
              { v: X, why: '부하 위치가 바뀌면 손실도 달라져.' },
              { v: X / 3, why: '거꾸로야. 끝에 몰면 손실이 커져.' },
              { v: X * 1.5, why: '1.5배가 아니라 3배야.' },
            ],
        conclusion: '손실은 ' + (toU ? '1/3' : '3') + '배 → ' + q(ans, 'kW', 2),
        steps: ['끝에 몰려 있으면 선로 전 구간에 전체 전류 I가 흘러: 손실 I²R.', '균등하면 끝으로 갈수록 전류가 I(1 − x)로 줄어. ∫I²(1−x)²R dx = I²R/3.', '그래서 ' + n(X) + (toU ? ' ÷ 3 = ' : ' × 3 = ') + q(ans, 'kW', 2) + '.'],
        check: '전압강하는 ∫I(1−x)R dx = IR/2 라서 1/2배야. 손실(1/3)과 구분돼.',
        traps: ['균등분포: 전압강하 1/2, 손실 1/3.'],
      };
    },
  });

  // ═════════ 이도 ═════════
  T({
    id: 'pw2-sag-safety',
    concept: 'pw-sag',
    gen(r) {
      const Tb = r.pick([2000, 3000, 4000, 5000, 6000]);
      const sf = r.pick([2.2, 2.5, 4]);
      const W = r.pick([0.5, 1, 1.5, 2]);
      const Sp = r.pick([100, 150, 200, 250, 300]);
      const Th = Tb / sf;
      const ans = (W * Sp * Sp) / (8 * Th);
      if (ans > 20 || ans < 0.3) return null;
      return {
        params: { Tb, sf, W, S: Sp },
        text: '경간 ' + q(Sp, 'm') + ', 전선 무게 ' + q(W, 'kg/m') + '인 가공전선이 있어. 전선의 인장하중이 ' + q(Tb, 'kg') + '이고 안전율을 ' + n(sf) + '로 하면 이도는 약 몇 m야?',
        formula: 'T = 인장하중/안전율,  D = WS²/(8T)',
        unit: 'm',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: (W * Sp * Sp) / (8 * Tb), why: '안전율을 빼고 인장하중을 그대로 장력으로 썼어.' },
          { v: (W * Sp * Sp) / (8 * Tb * sf), why: '장력에 안전율을 곱했어. 나눠야 해.' },
          { v: (W * Sp * Sp) / (2 * Th), why: '8T가 아니라 2T로 나눴어.' },
          { v: (W * Sp * Sp) / Th, why: '8로 나누는 걸 빠뜨렸어.' },
        ],
        conclusion: 'T = ' + n(Th, 2) + ' kg, D = WS²/(8T) ≈ ' + q(ans, 'm', 2),
        steps: ['전선이 끊어지는 힘(인장하중)을 안전율로 나눈 값이 실제로 당기는 수평장력이야: T = ' + n(Tb) + ' ÷ ' + n(sf) + ' = ' + n(Th, 2) + ' kg.', 'D = ' + n(W) + ' × ' + n(Sp) + '² ÷ (8 × ' + n(Th, 2) + ') ≈ ' + q(ans, 'm', 2) + '.'],
        check: '안전율이 클수록 장력이 작아지고 이도는 커져.',
        traps: ['인장하중(끊어지는 값)과 수평장력(실제로 당기는 값)을 구분해.'],
      };
    },
  });

  T({
    id: 'pw2-sag-wind',
    concept: 'pw-sag',
    gen(r) {
      const [v, h] = r.pick([[0.8, 0.6], [1.2, 0.9], [1.6, 1.2], [1.2, 0.5], [1.5, 0.8], [2.4, 0.7], [1.2, 1.6], [2.4, 1]]);
      const Wi = r.pick([0, 0.2, 0.3, 0.5]);
      const Wc = F.round(v - Wi, 2);
      const Sp = r.pick([100, 150, 200, 250, 300]);
      const Tn = r.pick([1000, 1500, 2000, 2500]);
      const Wt = Math.sqrt(v * v + h * h);
      const ans = (Wt * Sp * Sp) / (8 * Tn);
      return {
        params: { Wc, Wi, Ww: h, S: Sp, T: Tn },
        text: '경간 ' + q(Sp, 'm') + ', 수평장력 ' + q(Tn, 'kg') + '인 전선이 있어. 1 m당 전선 무게 ' + q(Wc, 'kg') + (Wi ? ', 붙은 빙설 무게 ' + q(Wi, 'kg') : '') + ', 수평으로 작용하는 풍압하중 ' + q(h, 'kg') + '이야. 합성하중을 고려한 이도는 약 몇 m야?',
        formula: 'W = √((전선 + 빙설)² + 풍압²),  D = WS²/(8T)',
        unit: 'm',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: ((v + h) * Sp * Sp) / (8 * Tn), why: '방향이 다른 하중을 그냥 더했어. 수직과 수평은 피타고라스로 합쳐.' },
          { v: (v * Sp * Sp) / (8 * Tn), why: '풍압하중을 빠뜨렸어.' },
          { v: (h * Sp * Sp) / (8 * Tn), why: '풍압하중만 넣었어.' },
          { v: (Math.sqrt(Wc * Wc + h * h) * Sp * Sp) / (8 * Tn), why: '빙설 무게를 빠뜨렸어.' },
          { v: ((v * v + h * h) * Sp * Sp) / (8 * Tn), why: '합성하중의 제곱근을 씌우지 않았어.' },
        ],
        conclusion: '합성하중 ' + n(Wt, 2) + ' kg/m, D ≈ ' + q(ans, 'm', 2),
        steps: ['아래로 향하는 하중: ' + (Wi ? n(Wc) + ' + ' + n(Wi) + ' = ' : '') + n(v) + ' kg/m.', '옆으로 부는 풍압 ' + n(h) + ' kg/m 과 직각이니까 W = √(' + n(v) + '² + ' + n(h) + '²) = ' + n(Wt, 2) + ' kg/m.', 'D = ' + n(Wt, 2) + ' × ' + n(Sp) + '² ÷ (8 × ' + n(Tn) + ') ≈ ' + q(ans, 'm', 2) + '.'],
        check: '합성하중은 각 하중보다 크고 둘의 단순 합보다 작아야 해: ' + n(Wt, 2) + ' < ' + n(v + h, 2) + '.',
        traps: ['빙설은 무게(수직)에 더하고, 풍압은 수직으로 합성해.'],
      };
    },
  });

  T({
    id: 'pw2-sag-height',
    concept: 'pw-sag',
    gen(r) {
      const H = r.pick([15, 18, 20, 25, 30]);
      const W = r.pick([1, 1.5, 2, 2.5]);
      const Sp = r.pick([200, 250, 300, 400]);
      const Tn = r.pick([1500, 2000, 2500, 3000]);
      const D = (W * Sp * Sp) / (8 * Tn);
      if (D < 2 || D > H - 6) return null;
      const ans = H - (2 * D) / 3;
      return {
        params: { H, W, S: Sp, T: Tn },
        text: '높이 ' + q(H, 'm') + '로 같은 두 지지점 사이(경간 ' + q(Sp, 'm') + ')에 전선을 가설했어. 전선 무게 ' + q(W, 'kg/m') + ', 수평장력 ' + q(Tn, 'kg') + '일 때 지표면에서 전선의 평균 높이는 약 몇 m야?',
        formula: '평균 높이 h = H − (2/3)D,  D = WS²/(8T)',
        unit: 'm',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: H - D, why: '이건 가장 낮은 점(가운데)의 높이야. 평균 높이가 아니야.' },
          { v: H - D / 2, why: '절반을 뺐어. 포물선의 평균 처짐은 2D/3야.' },
          { v: H - D / 3, why: 'D/3이 아니라 2D/3을 빼야 해.' },
          { v: H + (2 * D) / 3, why: '처짐은 높이를 낮추니까 빼야 해.' },
        ],
        conclusion: 'D = ' + n(D, 2) + ' m, h = H − 2D/3 ≈ ' + q(ans, 'm', 2),
        steps: ['이도 D = ' + n(W) + ' × ' + n(Sp) + '² ÷ (8 × ' + n(Tn) + ') = ' + n(D, 2) + ' m.', '처진 전선(포물선)의 평균 처짐은 D의 2/3야.', 'h = ' + n(H) + ' − 2 × ' + n(D, 2) + ' ÷ 3 ≈ ' + q(ans, 'm', 2) + '.'],
        check: '평균 높이는 최저 높이 ' + n(H - D, 2) + ' m 와 지지점 높이 ' + n(H) + ' m 사이여야 해.',
        traps: ['최저 높이는 H − D, 평균 높이는 H − 2D/3.'],
      };
    },
  });

  T({
    id: 'pw2-sag-ratio',
    concept: 'pw-sag',
    gen(r) {
      const a = r.pick([1.5, 2, 3, 0.5]);
      const b = r.pick([0.5, 1.5, 2, 3, 4]);
      const c = r.pick([1, 1.5, 2]);
      const askT = r.chance(0.4);
      const ans = askT ? c * a * a : (c * a * a) / b;
      if (Math.abs(ans - 1) < 0.05) return null;
      const wTxt = c === 1 ? '전선 무게는 그대로 두고' : '전선 1 m당 무게를 ' + n(c) + '배로 하고';
      return {
        params: { a, b, c, askT },
        text: askT
          ? '경간을 ' + n(a) + '배로 바꾸고, ' + wTxt + ', 이도는 처음과 똑같이 유지하려면 수평장력은 몇 배로 해야 해?'
          : '경간을 ' + n(a) + '배, 수평장력을 ' + n(b) + '배로 바꾸고, ' + wTxt + ' 가설하면 이도는 몇 배가 돼?',
        formula: 'D = WS²/(8T)',
        label: times,
        answer: ans,
        distractors: askT
          ? [
              { v: c * a, why: '경간을 제곱하지 않았어.' },
              { v: (a * a) / c, why: '무게가 늘면 장력도 늘려야 해. 나누지 말고 곱해.' },
              { v: 1 / (c * a * a), why: '비를 거꾸로 잡았어. D를 그대로 두려면 T ∝ WS².' },
              { v: a * a, why: '전선 무게 변화를 빠뜨렸어.' },
              { v: c * a * a * a, why: '경간은 세제곱이 아니라 제곱이야.' },
            ]
          : [
              { v: (c * a) / b, why: '경간을 제곱하지 않았어.' },
              { v: c * a * a * b, why: '장력은 분모라서 나눠야 해.' },
              { v: (a * a) / b, why: '전선 무게 변화를 빠뜨렸어.' },
              { v: (c * a * a) / (b * b), why: '장력은 제곱이 아니야.' },
              { v: b / (c * a * a), why: '비를 거꾸로 구했어.' },
            ],
        conclusion: (askT ? '장력은 ' : '이도는 ') + times(ans),
        steps: [
          'D = WS²/(8T) 에서 S만 제곱이고 W는 분자, T는 분모야.',
          askT ? 'D가 그대로려면 WS²/T 가 같아야 해 → T ∝ WS² = ' + n(c) + ' × ' + n(a) + '² = ' + times(ans) + '.' : 'D의 배수 = ' + n(c) + ' × ' + n(a) + '² ÷ ' + n(b) + ' = ' + times(ans) + '.',
        ],
        check: '처음 W = S = T = 1 로 두고 바뀐 값을 넣어 보면 ' + (askT ? 'T = WS² = ' : 'D의 비 = WS²/T = ') + n(ans, 4) + '.',
        traps: ['경간의 효과만 제곱이야.'],
      };
    },
  });

  T({
    id: 'pw2-sag-drop',
    concept: 'pw-sag',
    gen(r) {
      const k = r.pick([2, 3]);
      const D = r.pick([0.8, 1, 1.2, 1.5, 2, 2.5, 3]);
      const Sp = r.pick([100, 150, 200]);
      const ans = k * D;
      return {
        params: { k, D, S: Sp },
        text: '높이가 같은 지지점들 사이에 경간 ' + q(Sp, 'm') + ', 이도 ' + q(D, 'm') + '로 같은 경간이 ' + k + '개 이어져 있어. 중간 지지점 ' + (k - 1) + '개에서 전선이 모두 풀려 하나의 긴 경간이 되면 이도는 약 몇 m야? (전선은 늘어나지 않고, 땅에 닿지 않아)',
        formula: 'L = S + 8D²/(3S),  전선 길이는 그대로',
        unit: 'm',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: Math.sqrt(k) * D, why: '새 경간의 길이(' + k + 'S)를 분모에 넣지 않았어.' },
          { v: k * k * D, why: '장력이 그대로라고 보고 D ∝ S²를 썼어. 여기서 그대로인 건 전선 길이야.' },
          { v: D, why: '경간이 길어지면 이도가 커져.' },
          { v: 2 * k * D, why: '2를 더 곱했어.' },
        ],
        conclusion: '전선 길이가 같으니 D′ = ' + k + 'D = ' + q(ans, 'm', 2),
        steps: [
          '풀리기 전 전선 길이 = ' + k + ' × (S + 8D²/(3S)).',
          '풀린 뒤 길이 = ' + k + 'S + 8D′²/(3 × ' + k + 'S).',
          '두 길이를 같게 두면 D′² = ' + k * k + 'D² → D′ = ' + k + 'D = ' + q(ans, 'm', 2) + '.',
        ],
        check: '늘어난 길이 비교: ' + k + ' × 8 × ' + n(D) + '²/(3 × ' + n(Sp) + ') = 8 × ' + n(ans, 2) + '²/(3 × ' + n(k * Sp) + ').',
        traps: ['"전선 길이가 일정"이 핵심 조건이야.'],
      };
    },
  });

  T({
    id: 'pw2-sag-from-len',
    concept: 'pw-sag',
    gen(r) {
      const Sp = r.pick([150, 200, 300, 400]);
      const D = r.pick([2, 3, 4, 5, 6, 9]);
      const dL = (8 * D * D) / (3 * Sp);
      if (!F.isNice(dL, 4) || D > Sp / 40) return null;
      return {
        params: { S: Sp, dL: F.round(dL, 4) },
        text: '경간 ' + q(Sp, 'm') + '인 가공전선의 실제 길이가 경간보다 ' + q(dL, 'm', 4) + ' 더 길어. 이 전선의 이도는 몇 m야?',
        formula: 'L − S = 8D²/(3S)  →  D = √(3S(L − S)/8)',
        unit: 'm',
        decimals: 2,
        answer: D,
        distractors: [
          { v: (3 * Sp * dL) / 8, why: '제곱근을 씌우지 않았어. 이건 D²이야.' },
          { v: Math.sqrt((8 * Sp * dL) / 3), why: '8과 3의 자리를 바꿨어.' },
          { v: Math.sqrt((Sp * dL) / 8), why: '3을 빠뜨렸어.' },
          { v: Math.sqrt(3 * Sp * dL) / 8, why: '8까지 제곱근 안에 있어야 해.' },
        ],
        conclusion: 'D = √(3 × ' + n(Sp) + ' × ' + n(dL, 4) + ' / 8) = ' + q(D, 'm', 2),
        steps: ['늘어난 길이 ΔL = 8D²/(3S) 를 D에 대해 풀어: D² = 3S·ΔL/8.', 'D² = 3 × ' + n(Sp) + ' × ' + n(dL, 4) + ' ÷ 8 = ' + n(D * D) + '.', 'D = √' + n(D * D) + ' = ' + q(D, 'm', 2) + '.'],
        check: '8 × ' + n(D) + '² ÷ (3 × ' + n(Sp) + ') = ' + n(dL, 4) + ' m.',
        traps: ['마지막 제곱근을 잊지 마.'],
      };
    },
  });
})(globalThis.GISA);
