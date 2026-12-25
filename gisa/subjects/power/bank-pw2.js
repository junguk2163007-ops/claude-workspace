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
        check: '전류 연속: 반사 전압 e_r = ' + n(((Z2 - Z1) / (Z2 + Z1)) * e, 2) + ' kV(부호 포함)를 넣은 (e − e_r)/Z₁ 도 ' + n(ans, 1) + ' A야.',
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
        text: '배전선로의 최대부하 때 손실이 ' + q(Pm, 'kW') + '이야. 하루 부하율 F가 ' + n(Fl) + '이고 손실계수를 H = αF + (1 − α)F², α = ' + n(al) + '로 볼 때 하루 손실 전력량은 몇 kWh야?',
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

  // ═════════ 선로정수 ═════════
  T({
    id: 'pw2-line-bundle-r',
    concept: 'pw-line',
    gen(r) {
      const rr = r.pick([0.8, 1, 1.2, 1.5, 2]);
      const s = r.pick([30, 40, 45, 50]);
      const m = r.pick([2, 3]);
      const ans = Math.pow(rr * Math.pow(s, m - 1), 1 / m);
      return {
        params: { r: rr, s, m },
        text: '반지름 ' + q(rr, 'cm') + '인 소도체 ' + m + '가닥을 ' + (m === 2 ? '' : '정삼각형 모양으로, ') + '소도체 간격 ' + q(s, 'cm') + '인 복도체(다도체)로 만들었어. 등가 반지름은 약 몇 cm야?',
        formula: 'rₑ = ⁿ√(r · sⁿ⁻¹)',
        unit: 'cm',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: m * rr, why: '반지름을 가닥 수만큼 더했어. 등가 반지름은 r과 간격 s의 기하평균으로 구해.' },
          { v: (rr + s) / 2, why: '산술평균을 냈어. 곱해서 거듭제곱근을 구하는 기하평균이야.' },
          { v: Math.pow(Math.pow(rr, m - 1) * s, 1 / m), why: 'r과 s의 지수를 바꿨어. 간격 s가 (n−1)번 곱해져.' },
          { v: rr * Math.pow(s, m - 1), why: 'n제곱근을 씌우지 않았어.' },
          { v: Math.sqrt(m) * rr, why: '단면적이 같은 전선 하나의 반지름을 구했어. 복도체는 간격을 벌려서 등가 반지름이 훨씬 커.' },
        ],
        conclusion: 'rₑ = ' + (m === 2 ? '√(' + n(rr) + ' × ' + n(s) + ')' : '∛(' + n(rr) + ' × ' + n(s) + '²)') + ' ≈ ' + q(ans, 'cm', 2),
        steps: [
          '복도체는 여러 가닥이 "굵은 전선 하나"처럼 동작해. 그 굵은 전선의 반지름이 등가 반지름이야.',
          '한 가닥에서 본 거리들(자기 반지름 r, 다른 가닥까지 간격 s)의 기하평균: rₑ = ⁿ√(r·sⁿ⁻¹).',
          'n = ' + m + ' 이므로 rₑ ≈ ' + q(ans, 'cm', 2) + '.',
        ],
        check: '등가 반지름은 소도체 반지름(' + n(rr) + ')보다 크고 간격(' + n(s) + ')보다 작아야 해. 맞아.',
        traps: ['등가 반지름이 커지면 L은 줄고 C는 늘고, 코로나는 덜 생겨.'],
      };
    },
  });

  T({
    id: 'pw2-line-bundle-l',
    concept: 'pw-line',
    gen(r) {
      const Dm = r.pick([4, 5, 6, 8, 10]);
      const rr = r.pick([1, 1.2, 1.5]);
      const s = r.pick([30, 40, 50]);
      const re = Math.sqrt(rr * s);
      const Dr = (Dm * 100) / re;
      const ans = 0.025 + 0.4605 * Math.log10(Dr);
      return {
        params: { Dm, r: rr, s },
        text: '등가선간거리 ' + q(Dm, 'm') + '인 3상 선로의 각 상이 반지름 ' + q(rr, 'cm') + ' 소도체 2가닥(간격 ' + q(s, 'cm') + ')인 복도체야. 한 상의 작용 인덕턴스는 약 몇 mH/km야?',
        formula: 'L = 0.05/n + 0.4605 log₁₀(D/rₑ),  rₑ = √(r·s)',
        unit: 'mH/km',
        decimals: 3,
        answer: ans,
        minGap: 0.01,
        distractors: [
          { v: 0.05 + 0.4605 * Math.log10((Dm * 100) / rr), why: '단도체(1가닥) 식이야. 복도체는 rₑ를 쓰고 내부 인덕턴스도 1/n이 돼.' },
          { v: 0.05 + 0.4605 * Math.log10(Dr), why: '내부 인덕턴스 0.05를 가닥 수 2로 나누지 않았어.' },
          { v: 0.025 + 0.4605 * Math.log10((Dm * 100) / (2 * rr)), why: '등가 반지름을 2r로 잡았어. √(r·s)야.' },
          { v: 0.025 + 0.4605 * Math.log(Dr), why: '자연로그(ln)를 썼어. 이 식은 상용로그(log₁₀)야.' },
          { v: (0.05 + 0.4605 * Math.log10((Dm * 100) / rr)) / 2, why: '단도체 값을 그냥 반으로 나눴어. 두 가닥이 가까이 있어서 절반이 되진 않아.' },
        ],
        conclusion: 'L = 0.05/2 + 0.4605 log₁₀(D/rₑ) ≈ ' + q(ans, 'mH/km', 3),
        steps: [
          '등가 반지름 rₑ = √(r·s) = √(' + n(rr) + ' × ' + n(s) + ') ≈ ' + n(re, 3) + ' cm.',
          'D를 cm로: ' + n(Dm * 100) + ' cm. D/rₑ ≈ ' + n(Dr, 2) + '.',
          'L = 0.05/2 + 0.4605 × log₁₀(' + n(Dr, 2) + ') ≈ ' + q(ans, 'mH/km', 3) + '.',
        ],
        check: '같은 굵기의 단도체(' + n(0.05 + 0.4605 * Math.log10((Dm * 100) / rr), 3) + ' mH/km)보다 작아야 해.',
        traps: ['n도체는 0.05가 0.05/n이 되고 r이 rₑ로 바뀌어.'],
      };
    },
  });

  T({
    id: 'pw2-line-gmd-arr',
    concept: 'pw-line',
    gen(r) {
      const sq = r.chance(0.5);
      const d = r.pick([2, 3, 4, 5, 6, 8, 10]);
      const ans = sq ? d * Math.pow(2, 1 / 6) : d * Math.cbrt(2);
      return {
        params: { d, sq },
        text: sq
          ? '전선 4가닥이 한 변 ' + q(d, 'm') + '인 정사각형 꼭짓점에 놓여 있어. 전선 사이 6개 거리의 기하평균 거리는 약 몇 m야?'
          : '3상 전선 3가닥이 한 직선 위에 이웃 간격 ' + q(d, 'm') + '로 나란히 놓여 있어. 등가선간거리는 약 몇 m야?',
        formula: sq ? 'D = ⁶√(D₁₂·D₂₃·D₃₄·D₄₁·D₁₃·D₂₄) = ⁶√2 · d' : 'D = ∛(d · d · 2d) = ∛2 · d',
        unit: 'm',
        decimals: 3,
        answer: ans,
        distractors: sq
          ? [
              { v: (d * (4 + 2 * Math.SQRT2)) / 6, why: '산술평균을 냈어. 기하평균이야.' },
              { v: d, why: '대각선 2개를 빠뜨리고 네 변만 셌어.' },
              { v: d * Math.SQRT2, why: '대각선 길이만 썼어.' },
              { v: d * Math.cbrt(2), why: '이건 일직선 3가닥 배치의 값이야.' },
            ]
          : [
              { v: (4 * d) / 3, why: '산술평균 (d + d + 2d)/3 을 냈어. 기하평균이야.' },
              { v: d, why: '양 끝 전선 사이 거리 2d를 빼먹었어.' },
              { v: d * Math.SQRT2, why: '세제곱근 대신 제곱근을 썼어.' },
              { v: 2 * d, why: '가장 먼 거리만 썼어.' },
            ],
        conclusion: 'D = ' + (sq ? '⁶√2' : '∛2') + ' × ' + n(d) + ' ≈ ' + q(ans, 'm', 3),
        steps: sq
          ? ['거리는 변 4개(각 ' + n(d) + ' m)와 대각선 2개(각 √2 × ' + n(d) + ' m)야.', '6개를 모두 곱하면 ' + n(d) + '⁶ × 2.', '6제곱근: D = ⁶√2 × ' + n(d) + ' ≈ ' + q(ans, 'm', 3) + '.']
          : ['거리 세 개: ' + n(d) + ', ' + n(d) + ', ' + n(2 * d) + ' m (양 끝끼리는 2배).', '곱해서 세제곱근: D = ∛(2 × ' + n(d) + '³).', '= ∛2 × ' + n(d) + ' ≈ ' + q(ans, 'm', 3) + '.'],
        check: '기하평균은 산술평균보다 작거나 같아야 해.',
        traps: ['세 개면 세제곱근, 여섯 개면 6제곱근. 곱한 개수만큼 근을 씌워.'],
      };
    },
  });

  T({
    id: 'pw2-line-cw',
    concept: 'pw-line',
    gen(r) {
      const three = r.chance(0.65);
      const Cs = r.pick([0.003, 0.004, 0.005, 0.006]);
      const Cm = r.pick([0.001, 0.0015, 0.002]);
      const len = r.pick([50, 100, 200]);
      const k = three ? 3 : 2;
      const ans = (Cs + k * Cm) * len;
      return {
        params: { Cs, Cm, len, k },
        text: (three ? '3상 1회선' : '단상 2선식') + ' 송전선의 1 km당 대지 정전용량 Cs = ' + q(Cs, 'μF', 4) + ', 선간 정전용량 Cm = ' + q(Cm, 'μF', 4) + '이야. 길이 ' + q(len, 'km') + ' 선로에서 전선 1가닥의 작용 정전용량은 몇 μF야?',
        formula: three ? '3상: Cw = Cs + 3Cm' : '단상 2선식: Cw = Cs + 2Cm',
        unit: 'μF',
        decimals: 4,
        answer: ans,
        distractors: [
          { v: (Cs + (three ? 2 : 3) * Cm) * len, why: three ? '2Cm은 단상 2선식 식이야. 3상은 3Cm.' : '3Cm은 3상 식이야. 단상 2선식은 2Cm.' },
          { v: (Cs + Cm) * len, why: '선간 정전용량을 1배만 더했어. Δ로 연결된 Cm을 Y로 바꾸면 배수가 커져.' },
          { v: (3 * Cs + Cm) * len, why: '배수를 Cs에 곱했어. 곱하는 건 선간 정전용량 Cm이야.' },
          { v: Cs * len, why: '선간 정전용량을 빠뜨렸어. 이건 대지 정전용량뿐이야.' },
        ],
        conclusion: 'Cw = (Cs + ' + k + 'Cm) × 길이 = ' + q(ans, 'μF', 4),
        steps: [
          '작용 정전용량은 전선 1가닥에서 중성점까지 본 전체 정전용량이야.',
          three ? '선간 Cm(Δ 연결)을 Y로 바꾸면 3Cm → Cw = Cs + 3Cm.' : '두 선 사이 Cm은 한 선에서 중성점까지 보면 2Cm → Cw = Cs + 2Cm.',
          '(' + n(Cs, 4) + ' + ' + k + ' × ' + n(Cm, 4) + ') × ' + n(len) + ' = ' + q(ans, 'μF', 4) + '.',
        ],
        check: '작용 정전용량은 대지 정전용량 Cs × 길이(' + n(Cs * len, 4) + ' μF)보다 커야 해.',
        traps: ['3상 +3Cm, 단상 +2Cm.'],
      };
    },
  });

  T({
    id: 'pw2-line-cm',
    concept: 'pw-line',
    gen(r) {
      const Cs = r.pick([0.004, 0.005, 0.006]);
      const Cm = r.pick([0.001, 0.0012, 0.0015, 0.0018, 0.002]);
      const Cw = F.round(Cs + 3 * Cm, 6);
      return {
        params: { Cs, Cw },
        text: '3상 1회선 송전선의 1선당 작용 정전용량이 ' + q(Cw, 'μF/km', 4) + ', 대지 정전용량이 ' + q(Cs, 'μF/km', 4) + '이야. 선간 정전용량은 몇 μF/km야?',
        formula: 'Cw = Cs + 3Cm  →  Cm = (Cw − Cs)/3',
        unit: 'μF/km',
        decimals: 4,
        answer: Cm,
        distractors: [
          { v: (Cw - Cs) / 2, why: '단상 2선식 식(Cw = Cs + 2Cm)을 썼어.' },
          { v: Cw - Cs, why: '3으로 나누지 않았어.' },
          { v: Cw / 3, why: 'Cs를 빼지 않았어.' },
          { v: (Cw + Cs) / 3, why: 'Cs를 더했어. 이항하면 빼야 해.' },
        ],
        conclusion: 'Cm = (Cw − Cs)/3 = ' + q(Cm, 'μF/km', 4),
        steps: ['3상 1회선에서 Cw = Cs + 3Cm 이야.', 'Cm = (' + n(Cw, 4) + ' − ' + n(Cs, 4) + ') ÷ 3 = ' + q(Cm, 'μF/km', 4) + '.'],
        check: n(Cs, 4) + ' + 3 × ' + n(Cm, 4) + ' = ' + n(Cw, 4) + '.',
        traps: ['선간은 3배로 들어가니까 거꾸로 구할 땐 3으로 나눠.'],
      };
    },
  });

  T({
    id: 'pw2-line-z0',
    concept: 'pw-line',
    gen(r) {
      const Z0 = r.pick([300, 350, 400, 450, 500]);
      const t = r.pick([0.2, 0.25, 0.4, 0.5]);
      const Zs = Z0 * t;
      const Zo = Z0 / t;
      return {
        params: { Zs, Zo },
        text: '무손실 송전선의 수전단을 단락하고 송전단에서 잰 임피던스의 크기가 ' + q(Zs, 'Ω') + ', 수전단을 개방하고 잰 임피던스의 크기가 ' + q(Zo, 'Ω') + '이야. 이 선로의 특성임피던스는 몇 Ω이야?',
        formula: 'Z₀ = √(Z단락 × Z개방)',
        unit: 'Ω',
        decimals: 1,
        answer: Z0,
        distractors: [
          { v: (Zs + Zo) / 2, why: '산술평균을 냈어. 기하평균(곱의 제곱근)이야.' },
          { v: Math.sqrt(Zs / Zo), why: '곱이 아니라 나눴어. 단위가 Ω이 안 나와.' },
          { v: Math.sqrt(Zs * Zs + Zo * Zo), why: '제곱해서 더했어. 이건 임피던스 합성 크기 계산이야.' },
          { v: Zs + Zo, why: '두 값을 더했어.' },
        ],
        conclusion: 'Z₀ = √(' + n(Zs) + ' × ' + n(Zo) + ') = ' + q(Z0, 'Ω', 1),
        steps: ['특성임피던스는 단락 임피던스와 개방 임피던스의 기하평균이야: Z₀ = √(Z/Y), Y = 1/Z개방.', '√(' + n(Zs) + ' × ' + n(Zo) + ') = √' + n(Zs * Zo) + ' = ' + q(Z0, 'Ω', 1) + '.'],
        check: 'Z₀는 두 측정값 사이에 있어야 해. ' + n(Zs) + ' < ' + n(Z0) + ' < ' + n(Zo) + '.',
        traps: ['Z₀는 선로 길이와 상관없는 값이야.'],
      };
    },
  });

  T({
    id: 'pw2-line-d',
    concept: 'pw-line',
    gen(r) {
      const rr = r.pick([0.8, 1, 1.2, 1.5]);
      const ratio = r.pick([200, 250, 300, 400, 500, 600]);
      const L = F.round(0.05 + 0.4605 * Math.log10(ratio), 4);
      const ans = (rr * Math.pow(10, (L - 0.05) / 0.4605)) / 100;
      return {
        params: { r: rr, L },
        text: '반지름 ' + q(rr, 'cm') + '인 단도체 3상 선로의 1선당 작용 인덕턴스가 ' + q(L, 'mH/km', 4) + '이야. 등가선간거리는 약 몇 m야?',
        formula: 'L = 0.05 + 0.4605 log₁₀(D/r)  →  D = r × 10^((L − 0.05)/0.4605)',
        unit: 'm',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: (rr * Math.pow(10, L / 0.4605)) / 100, why: '내부 인덕턴스 0.05를 빼지 않았어.' },
          { v: (rr * Math.exp((L - 0.05) / 0.4605)) / 100, why: '상용로그인데 e의 거듭제곱으로 풀었어.' },
          { v: Math.pow(10, (L - 0.05) / 0.4605) / 100, why: '이건 D/r 값이야. 반지름을 곱해야 D가 돼.' },
          { v: (rr * Math.pow(10, (L - 0.05) / 0.4605)) / 1000, why: 'cm를 m로 바꿀 때 100이 아니라 1000으로 나눴어.' },
        ],
        conclusion: 'D = r × 10^((L − 0.05)/0.4605) ≈ ' + q(ans, 'm', 2),
        steps: [
          '0.05를 빼고 0.4605로 나누면 log₁₀(D/r) = (' + n(L, 4) + ' − 0.05)/0.4605 ≈ ' + n((L - 0.05) / 0.4605, 4) + '.',
          'log를 풀면 D/r = 10^' + n((L - 0.05) / 0.4605, 4) + ' ≈ ' + n(Math.pow(10, (L - 0.05) / 0.4605), 1) + '.',
          'D = 그 값 × ' + n(rr) + ' cm = ' + n(ans * 100, 1) + ' cm ≈ ' + q(ans, 'm', 2) + '.',
        ],
        check: '0.05 + 0.4605 × log₁₀(' + n(ans * 100, 1) + '/' + n(rr) + ') ≈ ' + n(L, 4) + ' mH/km.',
        traps: ['log₁₀(x) = y 이면 x = 10^y. 계산기에서는 SHIFT + log.'],
      };
    },
  });

  T({
    id: 'pw2-line-effect',
    concept: 'pw-line',
    gen(r) {
      const what = r.pick([0, 1, 2, 3, 4]);
      const desc = [
        '전선 굵기는 그대로 두고 선간거리를 넓히면',
        '전선 굵기는 그대로 두고 선간거리를 좁히면',
        '선간거리는 그대로 두고 더 굵은 전선으로 바꾸면',
        '선간거리는 그대로 두고 더 가는 전선으로 바꾸면',
        '선간거리와 소도체 굵기는 그대로 두고 단도체를 복도체로 바꾸면',
      ][what];
      // 0: L↑C↓, 1: L↓C↑
      const c = [0, 1, 1, 0, 1][what];
      const opts = [
        { label: 'L은 늘고 C는 줄어든다', why: 'D/r 이 커질 때(간격을 넓히거나 전선을 가늘게) 이렇게 돼.' },
        { label: 'L은 줄고 C는 늘어난다', why: 'D/r 이 작아질 때(간격을 좁히거나 등가 반지름을 키울 때) 이렇게 돼.' },
        { label: 'L과 C가 모두 늘어난다', why: 'L은 log(D/r)에 비례, C는 반비례라서 같은 방향으로 움직일 수 없어.' },
        { label: 'L과 C가 모두 줄어든다', why: 'L과 C는 log(D/r)에 대해 반대로 움직여.' },
      ];
      const base = pickOne(r, opts, c);
      return Object.assign(base, {
        params: { what },
        text: '3상 가공선로에서 ' + desc + ' 작용 인덕턴스 L과 작용 정전용량 C는 어떻게 돼?',
        formula: 'L = 0.05/n + 0.4605 log₁₀(D/r),  C = 0.02413 / log₁₀(D/r)',
        conclusion: '"' + base.answer.label + '" 야.',
        steps: [
          '두 식의 열쇠는 D/r 이야. L은 log(D/r)에 비례하고 C는 반비례해.',
          desc + ' ' + (c === 0 ? 'D/r 이 커져.' : what === 4 ? '등가 반지름이 커져서 D/r 이 작아져.' : 'D/r 이 작아져.'),
        ],
        check: 'LC의 곱은 (내부 인덕턴스를 빼면) 거의 일정해서 하나가 늘면 하나가 줄어.',
        traps: ['복도체: L 감소, C 증가, 송전용량 증가, 코로나 감소.'],
      });
    },
  });

  // ═════════ 송전 전력·안정도 ═════════
  T({
    id: 'pw2-stab-angle',
    concept: 'pw-stability',
    gen(r) {
      const [Vs, Vr] = r.pick([[154, 150], [154, 154], [345, 345], [66, 64]]);
      const X = r.pick([20, 30, 40, 50, 60]);
      const d0 = r.pick([20, 30, 40, 45, 60]);
      const P = F.round((Vs * Vr * Math.sin((d0 * Math.PI) / 180)) / X, 1);
      const x = (P * X) / (Vs * Vr);
      const ans = (Math.asin(x) * 180) / Math.PI;
      return {
        params: { Vs, Vr, X, P },
        text: '송전단 ' + q(Vs, 'kV') + ', 수전단 ' + q(Vr, 'kV') + '(선간전압), 선로 리액턴스 ' + q(X, 'Ω') + '인 3상 송전선이 ' + q(P, 'MW', 1) + '를 보내고 있어. 송·수전단 전압의 위상차 δ는 약 몇 도야? (δ < 90°, 저항 무시)',
        formula: 'P = VsVr sinδ / X  →  δ = sin⁻¹(PX / VsVr)',
        unit: '°',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: 90 - ans, why: 'sin⁻¹ 대신 cos⁻¹을 눌렀어.' },
          { v: (Math.atan(x) * 180) / Math.PI, why: 'sin⁻¹ 대신 tan⁻¹을 눌렀어.' },
          { v: (Math.asin(x / Math.sqrt(3)) * 180) / Math.PI, why: '√3을 한 번 더 나눴어. 선간전압 식에는 √3이 없어.' },
          { v: x * 90, why: '전력이 각도에 비례한다고 봤어. sinδ에 비례해.' },
          { v: ans * 2, why: '각도를 2배 했어.' },
        ],
        conclusion: 'δ = sin⁻¹(PX/VsVr) ≈ ' + q(ans, '°', 1),
        steps: ['P = VsVr sinδ/X 에서 sinδ = P·X/(Vs·Vr).', 'sinδ = ' + n(P, 1) + ' × ' + n(X) + ' ÷ (' + n(Vs) + ' × ' + n(Vr) + ') ≈ ' + n(x, 4) + '.', 'δ = sin⁻¹(' + n(x, 4) + ') ≈ ' + q(ans, '°', 1) + '.'],
        check: 'δ = 90°일 때의 최대 전력 ' + n((Vs * Vr) / X, 1) + ' MW 중 ' + n(x * 100, 1) + ' %를 보내는 중이야.',
        traps: ['kV²/Ω = MW라서 단위를 그대로 넣어도 돼.'],
      };
    },
  });

  T({
    id: 'pw2-stab-2line',
    concept: 'pw-stability',
    gen(r) {
      const V = r.pick([154, 345]);
      const Xa = r.pick([10, 20, 30]);
      const Xb = r.pick([10, 20]);
      const XL = r.pick([40, 60, 80, 100]);
      const m = r.pick([1, 2]);
      const ans = (V * V) / (Xa + XL / m + Xb);
      return {
        params: { V, Xa, Xb, XL, m },
        text:
          '송전단과 수전단 전압(선간)이 모두 ' + q(V, 'kV') + '로 유지되는 계통이 있어. 송전단 쪽 직렬 리액턴스 ' + q(Xa, 'Ω') + ', 수전단 쪽 ' + q(Xb, 'Ω') + ' 사이를 회선당 ' + q(XL, 'Ω') + '인 송전선 2회선이 잇고 있어. ' +
          (m === 1 ? '1회선이 개방되어 1회선만 남았을 때' : '2회선이 모두 운전 중일 때') + ' 최대 송전전력은 약 몇 MW야? (저항 무시)',
        formula: 'Pmax = VsVr / X합,  2회선 병렬이면 선로분은 XL/2',
        unit: 'MW',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (V * V) / (Xa + XL / (3 - m) + Xb), why: (m === 1 ? '2회선이 다 살아 있는' : '1회선만 있는') + ' 경우로 계산했어.' },
          { v: (V * V) / (XL / m), why: '양쪽 직렬 리액턴스를 빠뜨렸어.' },
          { v: (V * V) / ((Xa + XL + Xb) / m), why: '직렬 리액턴스까지 병렬 회선 수로 다뤘어. 병렬은 선로 부분뿐이야.' },
          { v: (V * V) / (Xa + 2 * XL + Xb), why: '2회선을 직렬로 더했어.' },
          { v: (V * V) / XL, why: '직렬 리액턴스를 빠뜨리고 1회선 선로만 넣었어.' },
        ],
        conclusion: 'X = ' + n(Xa + XL / m + Xb) + ' Ω, Pmax = V²/X ≈ ' + q(ans, 'MW', 1),
        steps: [
          '선로 부분 리액턴스: ' + (m === 1 ? '1회선이니 ' + n(XL) + ' Ω.' : '2회선 병렬이니 ' + n(XL) + '/2 = ' + n(XL / 2) + ' Ω.'),
          '전체 직렬 리액턴스 = ' + n(Xa) + ' + ' + n(XL / m) + ' + ' + n(Xb) + ' = ' + n(Xa + XL / m + Xb) + ' Ω.',
          'Pmax = ' + n(V) + '² ÷ ' + n(Xa + XL / m + Xb) + ' ≈ ' + q(ans, 'MW', 1) + ' (δ = 90°).',
        ],
        check: (m === 1 ? '2회선 모두' : '1회선만') + ' 운전하면 ' + q((V * V) / (Xa + XL / (3 - m) + Xb), 'MW', 1) + '. 회선이 많을수록 리액턴스가 작아 더 많이 보낼 수 있어.',
        traps: ['병렬이 되는 건 선로뿐이야. 발전기·변압기 리액턴스는 그대로.'],
      };
    },
  });

  T({
    id: 'pw2-stab-coef',
    concept: 'pw-stability',
    gen(r) {
      const [Vr, k] = r.pick([[66, 600], [110, 800], [154, 1200], [345, 1200]]);
      const len = r.pick([50, 80, 100, 150, 200]);
      const ans = (k * Vr * Vr) / len;
      return {
        params: { Vr, k, len },
        text: '수전단 선간전압 ' + q(Vr, 'kV') + ', 송전거리 ' + q(len, 'km') + '인 선로의 송전용량을 송전용량 계수법으로 어림해. 계수 k = ' + n(k) + '일 때 송전용량은 약 몇 kW야?',
        formula: 'P = k · Vr² / l  [kW]  (Vr: kV, l: km)',
        unit: 'kW',
        decimals: 0,
        answer: ans,
        distractors: [
          { v: (k * Vr) / len, why: '전압을 제곱하지 않았어.' },
          { v: (Vr * Vr) / len, why: '계수 k를 빠뜨렸어.' },
          { v: (k * Vr * Vr) / (len * len), why: '거리를 제곱했어. 거리는 1제곱이야.' },
          { v: (k * Vr * Vr) / (3 * len), why: '상전압으로 바꿨어. 이 식은 선간전압 kV를 그대로 넣어.' },
        ],
        conclusion: 'P = k·Vr²/l = ' + q(ans, 'kW', 0),
        steps: ['송전용량 계수법: 전압의 제곱에 비례하고 거리에 반비례해.', 'P = ' + n(k) + ' × ' + n(Vr) + '² ÷ ' + n(len) + ' ≈ ' + q(ans, 'kW', 0) + '.'],
        check: '거리를 2배로 하면 값이 절반이 돼야 해.',
        traps: ['단위: Vr은 kV, l은 km, 결과는 kW.'],
      };
    },
  });

  T({
    id: 'pw2-stab-still',
    concept: 'pw-stability',
    gen(r) {
      const len = r.pick([50, 80, 100, 150, 200]);
      const P = r.pick([10000, 20000, 30000, 40000, 60000, 90000]);
      const ans = 5.5 * Math.sqrt(0.6 * len + P / 100);
      return {
        params: { len, P },
        text: '송전거리 ' + q(len, 'km') + ', 송전전력 ' + q(P, 'kW') + '인 선로의 경제적인 송전전압을 Still 식으로 어림하면 약 몇 kV야?',
        formula: 'V = 5.5 √(0.6 l + P/100)  [kV]  (l: km, P: kW)',
        unit: 'kV',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: 5.5 * Math.sqrt(len + P / 100), why: '거리에 0.6을 곱하지 않았어.' },
          { v: 5.5 * Math.sqrt(0.6 * len + P / 1000), why: 'P를 100이 아니라 1000으로 나눴어.' },
          { v: 5.5 * Math.sqrt(0.6 * len + P), why: 'P를 100으로 나누지 않았어.' },
          { v: Math.sqrt(0.6 * len + P / 100), why: '계수 5.5를 빠뜨렸어.' },
          { v: 5.5 * Math.sqrt(0.6 * len), why: '전력 항을 빠뜨렸어.' },
        ],
        conclusion: 'V = 5.5 × √(0.6 × ' + n(len) + ' + ' + n(P) + '/100) ≈ ' + q(ans, 'kV', 1),
        steps: ['Still 식은 거리와 전력으로 알맞은 송전전압을 어림하는 경험식이야.', '괄호 안: 0.6 × ' + n(len) + ' + ' + n(P) + ' ÷ 100 = ' + n(0.6 * len + P / 100) + '.', 'V = 5.5 × √' + n(0.6 * len + P / 100) + ' ≈ ' + q(ans, 'kV', 1) + '.'],
        check: '거꾸로 (V/5.5)² = ' + n((ans / 5.5) ** 2, 1) + ' 로 괄호 안 값과 같아.',
        traps: ['P는 kW, l은 km 단위 그대로.'],
      };
    },
  });

  T({
    id: 'pw2-stab-sil',
    concept: 'pw-stability',
    gen(r) {
      const V = r.pick([66, 154, 345, 765]);
      const Z0 = r.pick([250, 300, 350, 400, 500]);
      const ans = (V * V) / Z0;
      return {
        params: { V, Z0 },
        text: '선간전압 ' + q(V, 'kV') + ', 특성임피던스 ' + q(Z0, 'Ω') + '인 3상 송전선의 고유부하(SIL)는 약 몇 MW야?',
        formula: 'P = V² / Z₀  [MW]  (V: kV, Z₀: Ω)',
        unit: 'MW',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: V / Z0, why: '전압을 제곱하지 않았어.' },
          { v: (V * V) / (3 * Z0), why: '한 상 값만 구했어. 선간전압 V를 쓰면 3상 합이 V²/Z₀야.' },
          { v: (V * V) / (Math.sqrt(3) * Z0), why: '√3으로 나눴어. 3상 합에는 √3이 안 남아.' },
          { v: (3 * V * V) / Z0, why: '3을 곱했어. V가 이미 선간전압이야.' },
        ],
        conclusion: 'P = V²/Z₀ ≈ ' + q(ans, 'MW', 1),
        steps: ['고유부하는 선로를 특성임피던스로 끝냈을 때 받는 전력이야.', '한 상 (V/√3)²/Z₀ 의 3배 = V²/Z₀.', n(V) + '² ÷ ' + n(Z0) + ' ≈ ' + q(ans, 'MW', 1) + '.'],
        check: '선전류 V/(√3Z₀) 로 √3VI를 구해도 V²/Z₀야.',
        traps: ['kV²/Ω = MW.'],
      };
    },
  });

  const STAB_GOOD = [
    ['직렬 콘덴서를 설치한다', '선로 리액턴스를 상쇄해서 최대 송전전력이 커져.'],
    ['복도체를 사용한다', '선로 인덕턴스가 줄어.'],
    ['병행 회선 수를 늘린다', '전달 리액턴스가 줄어.'],
    ['속응 여자방식을 채용한다', '사고 때 발전기 전압을 빨리 회복시켜.'],
    ['고장 구간을 고속도로 차단한다', '발전기가 가속되는 시간이 짧아져.'],
    ['고속도 재폐로 방식을 채용한다', '끊어진 선로를 빨리 다시 투입해.'],
    ['중간 조상방식을 채용한다', '선로 중간 전압을 지지해 줘.'],
    ['단락비가 큰 발전기를 쓴다', '동기 리액턴스가 작아져.'],
    ['계통을 연계한다', '계통이 커지고 전달 리액턴스가 줄어.'],
    ['제동저항기를 설치한다', '사고 때 남는 발전 에너지를 흡수해.'],
  ];
  const STAB_BAD = [
    ['직렬 리액턴스를 크게 한다', '최대 송전전력 VsVr/X 가 작아져.'],
    ['고장 차단 시간을 늦춘다', '그동안 발전기가 더 가속돼.'],
    ['단락비가 작은 발전기를 쓴다', '동기 리액턴스가 커져.'],
    ['병행 회선 중 일부를 개방해 둔다', '전달 리액턴스가 커져.'],
    ['여자기의 응답을 느리게 한다', '전압 회복이 늦어져.'],
  ];

  T({
    id: 'pw2-stab-measure',
    concept: 'pw-stability',
    gen(r) {
      const bad = r.pick(STAB_BAD.map((x, i) => i));
      const goods = r.shuffle(STAB_GOOD.map((x, i) => i)).slice(0, 3);
      const item = (label) => {
        const code = Array.from(label).reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7);
        return { label, fn: () => code };
      };
      const answer = item(STAB_BAD[bad][0]);
      return {
        kind: 'expr',
        params: { labels: r.shuffle([STAB_BAD[bad][0]].concat(goods.map((i) => STAB_GOOD[i][0]))) },
        text: '송전계통의 안정도를 높이는 대책이 "아닌" 것은?',
        formula: '안정도 대책: 리액턴스 줄이기, 전압 변동 줄이기, 고장 빨리 제거, 입출력 불평형 줄이기',
        answer,
        correctWhy: '정답이야. ' + STAB_BAD[bad][1] + ' 안정도는 나빠져.',
        distractors: goods.map((i) => Object.assign(item(STAB_GOOD[i][0]), { why: '이건 대책이 맞아. ' + STAB_GOOD[i][1] })),
        conclusion: '대책이 아닌 것은 "' + STAB_BAD[bad][0] + '" 야.',
        steps: ['안정도를 높이려면 X를 줄이고, 전압을 잘 유지하고, 고장을 빨리 없애야 해.', '"' + STAB_BAD[bad][0] + '": ' + STAB_BAD[bad][1]],
        check: '나머지 셋은 ' + goods.map((i) => '"' + STAB_GOOD[i][0] + '"').join(', ') + ' — 모두 안정도 향상책이야.',
        traps: ['"아닌 것"을 묻는지 끝까지 읽어.'],
      };
    },
  });

  // ═════════ 배전 방식 ═════════
  T({
    id: 'pw2-wires-neutral',
    concept: 'pw-wires',
    gen(r) {
      const list = [1100, 2200, 3300, 4400, 5500];
      const P1 = r.pick(list);
      const P2 = r.pick(list);
      if (P1 === P2) return null;
      const ans = Math.abs(P1 - P2) / 110;
      return {
        params: { P1, P2 },
        text: '전압선–중성선이 110 V, 전압선끼리는 220 V인 단상 3선식에서 한쪽 전압선–중성선에 ' + q(P1, 'W') + ', 다른 쪽에 ' + q(P2, 'W') + '의 전열 부하(역률 1)가 연결돼 있어. 중성선에 흐르는 전류는 몇 A야?',
        formula: 'IN = |I₁ − I₂|',
        unit: 'A',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (P1 + P2) / 110, why: '두 전류를 더했어. 중성선에서는 두 전류가 반대 방향이라 차가 흘러.' },
          { v: Math.abs(P1 - P2) / 220, why: '전압을 220 V로 나눴어. 각 부하는 110 V에 걸려 있어.' },
          { v: (P1 + P2) / 220, why: '220 V 단상으로 합쳐 계산했어.' },
          { v: Math.max(P1, P2) / 110, why: '큰 쪽 전압선의 전류를 골랐어.' },
        ],
        conclusion: 'IN = |' + n(P1 / 110) + ' − ' + n(P2 / 110) + '| = ' + q(ans, 'A', 1),
        steps: ['각 부하 전류 = 전력 ÷ 110 V: ' + n(P1 / 110) + ' A, ' + n(P2 / 110) + ' A.', '중성선은 두 전류의 차만 흘러.', '차 = ' + q(ans, 'A', 1) + '.'],
        check: '두 부하가 같으면 중성선 전류는 0이 돼.',
        traps: ['역률이 서로 다르면 크기만 빼면 안 되지만, 여기서는 둘 다 1이야.'],
      };
    },
  });

  T({
    id: 'pw2-wires-broken',
    concept: 'pw-wires',
    gen(r) {
      const list = [100, 200, 300, 400, 500, 600, 1000];
      const Pa = r.pick(list);
      const Pb = r.pick(list);
      if (Pa === Pb) return null;
      const ans = (200 * Pb) / (Pa + Pb);
      return {
        params: { Pa, Pb },
        text: '전압선–중성선이 100 V, 전압선끼리는 200 V인 단상 3선식에서 A쪽에 100 V·' + q(Pa, 'W') + ', B쪽에 100 V·' + q(Pb, 'W') + '의 저항 부하가 있어. 중성선이 끊어지면 A쪽 부하에 걸리는 전압은 약 몇 V야? (저항값은 변하지 않아)',
        formula: 'R = V²/P,  V_A = 200 × R_A/(R_A + R_B)',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (200 * Pa) / (Pa + Pb), why: '전력비를 그대로 전압비로 썼어. 전력이 작을수록 저항이 커서 전압을 더 가져가. 이건 B쪽 전압이야.' },
          { v: 100, why: '중성선이 있을 때의 전압이야. 끊기면 두 부하가 직렬이 돼.' },
          { v: 200, why: '선간전압 전부가 A에만 걸리진 않아. B와 나눠 가져.' },
          { v: (100 * Pb) / Pa, why: '100 V에 전력비를 곱했어. 200 V를 직렬 저항이 나눠 가져.' },
        ],
        conclusion: 'V_A = 200 × R_A/(R_A+R_B) ≈ ' + q(ans, 'V', 1),
        steps: [
          '각 저항: R_A = 100²/' + n(Pa) + ' = ' + n(10000 / Pa, 2) + ' Ω, R_B = 100²/' + n(Pb) + ' = ' + n(10000 / Pb, 2) + ' Ω.',
          '중성선이 끊기면 R_A와 R_B가 200 V에 직렬로 걸려.',
          'V_A = 200 × ' + n(10000 / Pa, 2) + ' ÷ ' + n(10000 / Pa + 10000 / Pb, 2) + ' ≈ ' + q(ans, 'V', 1) + '.',
        ],
        check: 'V_B = ' + n((200 * Pa) / (Pa + Pb), 1) + ' V 와 더하면 200 V야.',
        traps: ['소비전력이 작은 부하(저항이 큰 쪽)에 높은 전압이 걸려.'],
      };
    },
  });

  T({
    id: 'pw2-wires-perline',
    concept: 'pw-wires',
    gen(r) {
      const m = r.pick([0, 1, 2]);
      const base = r.pick([30, 60, 90, 120, 150]);
      const names = ['단상 3선식', '3상 3선식', '3상 4선식'];
      const ratio = [4 / 3, 2 / S3, 3 / 2];
      const lines = [3, 3, 4];
      const ans = base * ratio[m];
      const ds = [0, 1, 2]
        .filter((i) => i !== m)
        .map((i) => ({ v: base * ratio[i], why: '이건 ' + names[i] + '의 값이야.' }));
      ds.push({ v: base * [2, S3, 3][m], why: '전체 공급전력의 비를 그대로 썼어. 전선 수(' + lines[m] + '가닥)로 나눈 뒤 비교해야 해.' });
      ds.push({ v: base, why: '방식이 달라지면 1선당 공급전력도 달라져.' });
      return {
        params: { m, base },
        text: '전선에 흐르는 전류와 역률이 같고, 부하에 거는 전압 V(단상 3선·3상 4선은 전압선–중성선, 3상 3선은 선간)도 같다고 하자. 단상 2선식의 전선 1가닥당 공급전력이 ' + q(base, 'kW') + '이면 ' + names[m] + '의 1가닥당 공급전력은 약 몇 kW야? (부하는 평형, 중성선도 1가닥으로 셈)',
        formula: '1선당: 단2 VI/2,  단3 2VI/3,  3상3선 √3VI/3,  3상4선 3VI/4',
        unit: 'kW',
        decimals: 1,
        answer: ans,
        distractors: ds,
        conclusion: names[m] + ' = ' + n(base) + ' × ' + n(ratio[m], 4) + ' ≈ ' + q(ans, 'kW', 1),
        steps: [
          '단상 2선식: 전력 VIcosθ를 2가닥이 나르니 1가닥당 VIcosθ/2.',
          names[m] + ': 전체 ' + ['2VIcosθ', '√3VIcosθ', '3VIcosθ'][m] + ' 를 ' + lines[m] + '가닥으로 나눠.',
          '비 = ' + n(ratio[m], 4) + '배 → ' + q(ans, 'kW', 1) + '.',
        ],
        check: '1가닥당 효율은 3상 4선(1.5) > 단상 3선(1.33) > 3상 3선(1.15) > 단상 2선(1) 순이야.',
        traps: ['"전체 전력"이 아니라 "1가닥당"이야.'],
      };
    },
  });

  T({
    id: 'pw2-wires-loss',
    concept: 'pw-wires',
    gen(r) {
      const Pl = r.pick([12, 24, 36, 48, 60, 72, 96, 120]);
      const same = r.chance(0.5);
      const ans = same ? Pl / 2 : (Pl * 3) / 4;
      return {
        params: { Pl, same },
        text: '같은 선간전압, 전력, 역률, 거리, 재질로 배전해. 단상 2선식의 선로 손실이 ' + q(Pl, 'kW') + '일 때, ' + (same ? '같은 굵기의 전선을 쓰는' : '전선 총 중량을 똑같이 맞춘') + ' 3상 3선식의 손실은 몇 kW야?',
        formula: same ? '굵기 같음: 3상/단상 손실 = 1/2' : '총 중량 같음: 3상/단상 손실 = 3/4',
        unit: 'kW',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: same ? (Pl * 3) / 4 : Pl / 2, why: same ? '이건 총 중량을 같게 했을 때의 값이야.' : '이건 전선 굵기를 같게 했을 때의 값이야. 중량이 같으면 3상 전선은 더 가늘어.' },
          { v: (Pl * 3) / 2, why: '전선이 3가닥이니 1.5배라고 봤어. 3상은 선전류가 1/√3로 줄어.' },
          { v: Pl / S3, why: '전류비 1/√3을 손실비로 썼어. 손실은 전류 제곱에 선 수를 곱해.' },
          { v: Pl / 3, why: '전류비 제곱만 보고 선 수(3/2)를 빠뜨렸어.' },
        ],
        conclusion: '3상 손실 = ' + n(Pl) + ' × ' + (same ? '1/2' : '3/4') + ' = ' + q(ans, 'kW', 1),
        steps: [
          '전류: 단상 I₁ = P/(Vcosθ), 3상 I₃ = I₁/√3.',
          '손실: 단상 2I₁²R₁, 3상 3I₃²R₃ = I₁²R₃.',
          same ? 'R₃ = R₁ 이면 비 = 1/2.' : '중량이 같으면 2A₁ = 3A₃ → R₃ = 1.5R₁ → 비 = 1.5/2 = 3/4.',
          n(Pl) + ' × ' + (same ? '1/2' : '3/4') + ' = ' + q(ans, 'kW', 1) + '.',
        ],
        check: '어느 조건이든 3상이 손실이 작아.',
        traps: ['"전선 굵기 같음"과 "총 중량 같음"은 답이 달라.'],
      };
    },
  });

  T({
    id: 'pw2-wires-convert',
    concept: 'pw-wires',
    gen(r) {
      const list = [
        { name: '단상 3선식', num: 3, den: 8 },
        { name: '3상 3선식', num: 3, den: 4 },
        { name: '3상 4선식', num: 1, den: 3 },
      ];
      const [i, j] = r.shuffle([0, 1, 2]).slice(0, 2);
      const base = r.pick([240, 480, 720, 960, 1200]);
      const from = list[i];
      const to = list[j];
      const Wf = (base * from.num) / from.den;
      const ans = (base * to.num) / to.den;
      return {
        params: { Wf, i, j },
        text: '부하에 걸리는 전압(3상 3선식은 선간, 단상 3선식·3상 4선식은 전선–중성선), 전력, 역률, 손실, 거리, 재질이 같고 부하가 평형인 조건에서 ' + from.name + '에 드는 전선 총 중량이 ' + q(Wf, 'kg') + '이야. 같은 부하를 ' + to.name + '으로 배전하면 전선 총 중량은 몇 kg이야? (중성선은 외선과 같은 굵기)',
        formula: '단상 2선 = 1 일 때: 단상 3선 3/8,  3상 3선 3/4,  3상 4선 1/3',
        unit: 'kg',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (Wf * to.num) / to.den, why: '주어진 값을 단상 2선식 값으로 착각하고 비율을 바로 곱했어.' },
          { v: (Wf * (from.num * to.den)) / (from.den * to.num), why: '비율을 거꾸로 나눴어.' },
          { v: base, why: '이건 단상 2선식의 중량이야. 한 번 더 ' + to.name + ' 비율을 곱해.' },
          { v: Wf, why: '방식이 다르면 전선량이 달라.' },
        ],
        conclusion: to.name + ' = ' + n(Wf) + ' ÷ (' + from.num + '/' + from.den + ') × (' + to.num + '/' + to.den + ') = ' + q(ans, 'kg', 1),
        steps: [
          '먼저 단상 2선식 값으로 돌려: ' + n(Wf) + ' ÷ (' + from.num + '/' + from.den + ') = ' + n(base) + ' kg.',
          '거기에 ' + to.name + ' 비율 ' + to.num + '/' + to.den + '을 곱해: ' + q(ans, 'kg', 1) + '.',
        ],
        check: '무게 순서는 3상 3선 > 단상 3선 > 3상 4선. 답의 크기가 이 순서에 맞는지 봐.',
        traps: ['비율은 모두 단상 2선식 기준이야. 바로 서로 곱하면 안 돼.'],
      };
    },
  });

  // ═════════ %임피던스 ═════════
  T({
    id: 'pw2-pctz-base',
    concept: 'pw-pctz',
    gen(r) {
      const Pn = r.pick([5, 15, 20, 25, 30, 50]);
      const Pb = r.pick([10, 100]);
      const z = r.pick([4, 5, 6, 7.5, 8, 10, 12]);
      const ans = (z * Pb) / Pn;
      return {
        params: { Pn, Pb, z },
        text: '자기 용량 ' + q(Pn, 'MVA') + ' 기준으로 %임피던스가 ' + q(z, '%') + '인 변압기를 기준 용량 ' + q(Pb, 'MVA') + '로 환산하면 %임피던스는 약 몇 %야?',
        formula: '%Z\' = %Z × 기준용량 / 자기용량',
        unit: '%',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: (z * Pn) / Pb, why: '용량비를 거꾸로 곱했어. %Z는 기준 용량에 비례해.' },
          { v: z, why: '기준이 바뀌면 %Z도 바뀌어.' },
          { v: z * (Pb / Pn) ** 2, why: '용량비를 제곱했어. 1제곱이야.' },
          { v: z * Math.sqrt(Pb / Pn), why: '제곱근을 씌웠어.' },
        ],
        conclusion: '%Z\' = ' + n(z) + ' × ' + n(Pb) + '/' + n(Pn) + ' ≈ ' + q(ans, '%', 2),
        steps: ['%Z = PZ/(10V²) 라서 같은 Z라면 기준 용량 P에 비례해.', n(z) + ' × ' + n(Pb) + ' ÷ ' + n(Pn) + ' ≈ ' + q(ans, '%', 2) + '.'],
        check: '단락용량은 기준을 바꿔도 같아야 해: ' + n((100 / z) * Pn, 2) + ' MVA = ' + n((100 / ans) * Pb, 2) + ' MVA.',
        traps: ['여러 %Z를 더하기 전에 반드시 같은 기준 용량으로 맞춰.'],
      };
    },
  });

  T({
    id: 'pw2-pctz-series',
    concept: 'pw-pctz',
    gen(r) {
      const Pg = r.pick([20, 25, 50]);
      const zg = r.pick([10, 15, 20]);
      const Pt = r.pick([20, 25, 50]);
      const zt = r.pick([5, 8, 10]);
      const zl = r.pick([4, 6, 10, 12]);
      const total = (zg * 100) / Pg + (zt * 100) / Pt + zl;
      const ans = (100 / total) * 100;
      return {
        params: { Pg, zg, Pt, zt, zl },
        text:
          '발전기(' + q(Pg, 'MVA') + ', ' + q(zg, '%') + ') — 변압기(' + q(Pt, 'MVA') + ', ' + q(zt, '%') + ') — 송전선(100 MVA 기준 ' + q(zl, '%') + ')이 직렬로 이어져 있어. 송전선 끝에서 3상 단락이 나면 단락용량은 약 몇 MVA야? (각 %임피던스의 크기는 그대로 더해도 되고, 다른 전원은 없어)',
        formula: '같은 기준으로 환산해 더한 뒤 Ps = (100/%Z합) × 기준용량',
        unit: 'MVA',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (100 / (zg + zt + zl)) * 100, why: '기준 용량 환산을 하지 않고 그냥 더했어.' },
          { v: (100 / ((zg * 100) / Pg + (zt * 100) / Pt)) * 100, why: '송전선 %Z를 빠뜨렸어.' },
          { v: (100 / ((zg * Pg) / 100 + (zt * Pt) / 100 + zl)) * 100, why: '환산을 거꾸로(자기용량/기준용량) 했어.' },
          { v: (100 / ((zt * 100) / Pt + zl)) * 100, why: '발전기 임피던스를 빠뜨렸어.' },
        ],
        conclusion: '%Z합 = ' + n(total, 2) + ' %, Ps = 100/%Z × 100 MVA ≈ ' + q(ans, 'MVA', 1),
        steps: [
          '기준을 100 MVA로 통일: 발전기 ' + n(zg) + ' × 100/' + n(Pg) + ' = ' + n((zg * 100) / Pg, 2) + ' %, 변압기 ' + n(zt) + ' × 100/' + n(Pt) + ' = ' + n((zt * 100) / Pt, 2) + ' %.',
          '직렬이니 더해: ' + n((zg * 100) / Pg, 2) + ' + ' + n((zt * 100) / Pt, 2) + ' + ' + n(zl) + ' = ' + n(total, 2) + ' %.',
          'Ps = 100 ÷ ' + n(total, 2) + ' × 100 ≈ ' + q(ans, 'MVA', 1) + '.',
        ],
        check: '사고점까지 임피던스가 있으니 발전기만의 단락용량 ' + n((100 / zg) * Pg, 1) + ' MVA보다 작아야 해.',
        traps: ['환산 → 합산 → 100/%Z 순서야.'],
      };
    },
  });

  T({
    id: 'pw2-pctz-limit',
    concept: 'pw-pctz',
    gen(r) {
      const Pn = r.pick([10, 20, 30, 50]);
      const Ps = r.pick([100, 150, 200, 250, 400, 500]);
      const ans = (100 * Pn) / Ps;
      if (!F.isNice(ans, 2) || ans >= 50) return null;
      return {
        params: { Pn, Ps },
        text: '용량 ' + q(Pn, 'MVA') + ' 변압기 2차의 3상 단락용량을 ' + q(Ps, 'MVA') + ' 이하로 억제하려고 해. 변압기 %임피던스는 자기 용량 기준으로 최소 몇 %여야 해? (전원 쪽 임피던스는 무시)',
        formula: 'Ps = (100/%Z)·Pn  →  %Z = 100·Pn / Ps',
        unit: '%',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: Ps / Pn, why: '비를 거꾸로 잡았어. 이건 단락용량이 정격의 몇 배인지야.' },
          { v: Pn / Ps, why: '100을 곱하지 않았어.' },
          { v: (100 * Ps) / Pn, why: '용량비를 거꾸로 해서 100을 곱했어.' },
          { v: (100 * Pn) / (S3 * Ps), why: '√3을 넣었어. 용량끼리는 √3이 없어.' },
        ],
        conclusion: '%Z = 100 × ' + n(Pn) + '/' + n(Ps) + ' = ' + q(ans, '%', 2),
        steps: ['단락용량 = 100/%Z × 정격용량이 ' + n(Ps) + ' MVA 이하여야 해.', '%Z ≥ 100 × ' + n(Pn) + ' ÷ ' + n(Ps) + ' = ' + q(ans, '%', 2) + '.'],
        check: '100 ÷ ' + n(ans, 2) + ' × ' + n(Pn) + ' = ' + n(Ps) + ' MVA.',
        traps: ['%Z를 키우면 단락전류는 줄지만 전압강하(변동)는 커져.'],
      };
    },
  });

  T({
    id: 'pw2-pctz-parallel',
    concept: 'pw-pctz',
    gen(r) {
      const P1 = r.pick([10, 20, 30]);
      const P2 = r.pick([10, 20, 30]);
      const z1 = r.pick([5, 8, 10]);
      const z2 = r.pick([5, 8, 10, 12.5]);
      const ans = (100 * P1) / z1 + (100 * P2) / z2;
      return {
        params: { P1, z1, P2, z2 },
        text: '전원 임피던스를 무시할 수 있는 모선에 변압기 두 대를 병렬로 연결했어. 1번은 ' + q(P1, 'MVA') + '·' + q(z1, '%') + ', 2번은 ' + q(P2, 'MVA') + '·' + q(z2, '%') + '(각각 자기 용량 기준)야. 병렬로 묶인 2차 모선에서 3상 단락이 나면 단락용량은 몇 MVA야?',
        formula: '병렬 전원: Ps = 100P₁/%Z₁ + 100P₂/%Z₂',
        unit: 'MVA',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (100 * (P1 + P2)) / (z1 + z2), why: '%Z를 직렬처럼 더했어. 병렬이라 단락용량이 더해져.' },
          { v: (100 * P1) / z1, why: '1번 변압기가 주는 몫만 셌어.' },
          { v: (100 * (P1 + P2)) / Math.min(z1, z2), why: '작은 %Z를 두 대 모두에 적용했어.' },
          { v: (100 * (P1 + P2)) / Math.max(z1, z2), why: '큰 %Z를 두 대 모두에 적용했어.' },
          { v: (100 * P2) / z2, why: '2번 변압기가 주는 몫만 셌어.' },
        ],
        conclusion: 'Ps = ' + n((100 * P1) / z1, 1) + ' + ' + n((100 * P2) / z2, 1) + ' = ' + q(ans, 'MVA', 1),
        steps: ['각 변압기가 따로 사고점에 전류를 보내 줘.', '1번: 100 × ' + n(P1) + '/' + n(z1) + ' = ' + n((100 * P1) / z1, 1) + ' MVA, 2번: 100 × ' + n(P2) + '/' + n(z2) + ' = ' + n((100 * P2) / z2, 1) + ' MVA.', '합: ' + q(ans, 'MVA', 1) + '.'],
        check: '병렬이면 한 대일 때보다 단락용량이 커져야 해.',
        traps: ['변압기를 병렬로 늘리면 단락전류도 커져.'],
      };
    },
  });

  // ═════════ 차단기 ═════════
  T({
    id: 'pw2-breaker-isc',
    concept: 'pw-breaker',
    gen(r) {
      const Pn = r.pick([10, 20, 30, 50, 100]);
      const V = r.pick([6.6, 22.9, 66, 154]);
      const z = r.pick([5, 8, 10, 12.5]);
      const In = Pn / (S3 * V);
      const ans = (100 / z) * In;
      if (ans > 40) return null; // 그 전압급에서 비현실적으로 큰 차단전류는 빼
      return {
        params: { Pn, V, z },
        text: '용량 ' + q(Pn, 'MVA') + ', %임피던스 ' + q(z, '%') + '인 3상 변압기의 2차 정격전압이 ' + q(V, 'kV') + '야. 2차 측 3상 단락전류를 끊으려면 차단기의 차단전류는 최소 약 몇 kA여야 해? (전원 임피던스는 무시)',
        formula: 'In = Pn/(√3V),  Is = (100/%Z)·In',
        unit: 'kA',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: In, why: '정격전류야. 단락전류는 여기에 100/%Z를 곱해야 해.' },
          { v: (100 / z) * (Pn / V), why: '√3을 빠뜨렸어.' },
          { v: (z / 100) * In, why: '%Z를 곱했어. %Z가 작을수록 단락전류는 커져야 해.' },
          { v: (100 / z) * Pn, why: '이건 단락용량(MVA)이야. 전류로 바꾸려면 √3V로 나눠.' },
          { v: ans / S3, why: '√3으로 한 번 더 나눴어.' },
        ],
        conclusion: 'Is = (100/' + n(z) + ') × ' + n(In, 4) + ' kA ≈ ' + q(ans, 'kA', 2),
        steps: ['정격전류 In = ' + n(Pn) + ' MVA ÷ (√3 × ' + n(V) + ' kV) ≈ ' + n(In, 4) + ' kA.', '%Z가 ' + n(z) + '%면 단락전류는 정격의 ' + n(100 / z) + '배.', 'Is ≈ ' + q(ans, 'kA', 2) + '.'],
        check: '√3 × ' + n(V) + ' × ' + n(ans, 2) + ' ≈ ' + n((100 / z) * Pn, 1) + ' MVA (단락용량).',
        traps: ['MVA ÷ kV = kA.'],
      };
    },
  });

  T({
    id: 'pw2-breaker-select',
    concept: 'pw-breaker',
    noCalc: true,
    gen(r) {
      const list = [50, 100, 150, 250, 350, 500, 750, 1000, 1500, 2000];
      const Pn = r.pick([10, 15, 20, 30, 45, 60]);
      const z = r.pick([4, 5, 6, 8, 10, 12]);
      const Ps = (100 / z) * Pn;
      const idx = list.findIndex((x) => x >= Ps);
      if (idx < 0 || list.some((x) => Math.abs(x - Ps) / x < 0.02)) return null;
      const lo = Math.max(0, idx - 3);
      const start = r.pick([lo, Math.max(lo, idx - 2), Math.max(lo, idx - 1), idx].filter((s) => s + 4 <= list.length));
      if (start === undefined) return null;
      const four = list.slice(start, start + 4);
      const ans = list[idx];
      return {
        params: { Pn, z, four },
        text: q(Pn, 'MVA') + ', %임피던스 ' + q(z, '%') + '인 변압기 2차에 차단기를 달아. 정격 차단용량이 ' + four.map((x) => n(x)).join(', ') + ' MVA인 제품 중, 2차 3상 단락을 끊을 수 있는 가장 작은 것은? (전원 임피던스 무시)',
        formula: '정격 차단용량 ≥ 단락용량 = (100/%Z)·Pn',
        unit: 'MVA',
        answer: ans,
        distractors: four
          .filter((x) => x !== ans)
          .map((x) => ({ v: x, why: x < ans ? '단락용량 ' + n(Ps, 1) + ' MVA보다 작아서 끊을 수 없어.' : '끊을 수는 있지만 조건을 만족하는 가장 작은 정격이 아니야.' })),
        conclusion: '단락용량 ≈ ' + n(Ps, 1) + ' MVA → 정격 ' + q(ans, 'MVA'),
        steps: ['단락용량 = 100/' + n(z) + ' × ' + n(Pn) + ' ≈ ' + n(Ps, 1) + ' MVA.', '차단용량은 이 값 이상이어야 하니까 보기 중 처음으로 넘는 ' + q(ans, 'MVA') + '.'],
        check: n(ans) + ' ≥ ' + n(Ps, 1) + ' 이고, 그보다 작은 정격은 모두 ' + n(Ps, 1) + '보다 작아.',
        traps: ['가까운 값이 아니라 "이상"인 값을 골라야 해.'],
      };
    },
  });

  T({
    id: 'pw2-breaker-time',
    concept: 'pw-breaker',
    gen(r) {
      const to = r.pick([20, 25, 30, 35, 40]);
      const ta = r.pick([10, 13, 15, 20, 25]);
      const f = 60;
      const ans = ((to + ta) / 1000) * f;
      return {
        params: { to, ta, f },
        text: '60 Hz 계통의 차단기가 트립 코일이 여자된 뒤 접점이 열리기까지 ' + q(to, 'ms') + ', 그 뒤 아크가 꺼지기까지 ' + q(ta, 'ms') + ' 걸려. 이 차단기의 차단시간은 몇 사이클이야?',
        formula: '차단시간 = 개극시간 + 아크시간,  사이클 = 초 × f',
        unit: '사이클',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: (to / 1000) * f, why: '개극시간만 셌어. 아크가 꺼져야 차단이 끝나.' },
          { v: (ta / 1000) * f, why: '아크시간만 셌어.' },
          { v: ((to + ta) / 1000) * 50, why: '50 Hz로 계산했어.' },
          { v: (Math.abs(to - ta) / 1000) * f, why: '두 시간을 뺐어. 더해야 해.' },
          { v: ((to + ta) / 1000) * 2 * f, why: '반 사이클 수를 구했어.' },
        ],
        conclusion: '(' + n(to) + ' + ' + n(ta) + ') ms × 60 Hz = ' + q(ans, '사이클', 2),
        steps: ['정격 차단시간은 트립 코일 여자부터 아크 소호까지야: ' + n(to) + ' + ' + n(ta) + ' = ' + n(to + ta) + ' ms.', '1사이클 = 1/60초. 사이클 수 = ' + n((to + ta) / 1000, 3) + ' s × 60 = ' + q(ans, '사이클', 2) + '.'],
        check: n(ans, 2) + ' 사이클 ÷ 60 = ' + n((to + ta) / 1000, 3) + ' 초.',
        traps: ['ms는 1000으로 나눠 초로 바꿔.'],
      };
    },
  });

  // ═════════ 이론형 ═════════
  S({
    id: 'st-pw2-ground-wire',
    concepts: ['pw-surge'],
    text: '송전선로에서 전력선 위에 가공지선을 설치하는 주된 목적은?',
    choices: [
      { label: '직격뢰로부터 전선을 차폐한다', why: '정답이야. 벼락이 전력선 대신 가공지선에 맞게 해.' },
      { label: '코로나 임계전압을 높인다', why: '코로나 대책은 굵은 전선·복도체야.' },
      { label: '선로의 작용 인덕턴스를 키운다', why: '가공지선의 목적은 인덕턴스 조절이 아니라 낙뢰 보호야.' },
      { label: '전선의 진동을 막는다', why: '진동 방지는 댐퍼가 해.' },
    ],
    answer: 0,
    formula: '가공지선: 직격뢰 차폐, 유도뢰 저감, 통신선 유도장해 경감',
    conclusion: '가공지선은 직격뢰 차폐가 주목적이야.',
    steps: ['가공지선은 철탑 꼭대기에 치는 접지된 선이야.', '벼락을 대신 맞아 땅으로 흘려 보내.'],
    check: '차폐각(보호각)이 작을수록 차폐 효과가 좋아.',
    traps: ['가공지선 = 차폐, 매설지선 = 탑각 접지저항 감소.'],
  });

  S({
    id: 'st-pw2-counterpoise',
    concepts: ['pw-surge'],
    text: '철탑에서 일어나는 역섬락을 막으려고 매설지선을 설치하는 이유는?',
    choices: [
      { label: '탑각 접지저항을 낮추기 위해', why: '정답이야. 접지저항이 낮으면 뇌전류가 흘러도 철탑 전위가 덜 올라가.' },
      { label: '애자련의 무게를 줄이기 위해', why: '매설지선은 땅속에 묻는 선이라 애자 무게와 관계없어.' },
      { label: '가공지선의 차폐각을 키우기 위해', why: '차폐각은 가공지선의 위치로 정해지고, 작을수록 좋아.' },
      { label: '선로의 정전용량을 없애기 위해', why: '매설지선은 접지를 개선하는 것이지 정전용량과 무관해.' },
    ],
    answer: 0,
    formula: '역섬락 방지: 매설지선 → 탑각 접지저항 감소',
    conclusion: '매설지선은 탑각 접지저항을 낮춰 역섬락을 막아.',
    steps: ['벼락이 철탑에 맞으면 전위 = 뇌전류 × 접지저항만큼 올라가.', '너무 올라가면 철탑에서 전선 쪽으로 거꾸로 섬락(역섬락)해.', '그래서 접지저항을 낮춰.'],
    check: 'V = IR 에서 R을 줄이면 철탑 전위가 낮아져.',
    traps: ['역섬락 대책은 피뢰침이 아니라 접지저항 감소야.'],
  });

  S({
    id: 'st-pw2-transposition',
    concepts: ['pw-line'],
    text: '3상 송전선로를 일정 구간마다 연가(전선 위치 바꾸기)하는 주된 이유는?',
    choices: [
      { label: '각 상의 선로정수를 평형시킨다', why: '정답이야. 세 상의 L, C가 같아져 중성점 잔류전압과 통신선 유도장해가 줄어.' },
      { label: '전선의 이도를 줄인다', why: '이도는 장력·무게·경간으로 정해져.' },
      { label: '전선의 고유저항을 낮춘다', why: '저항률은 재질의 성질이라 위치를 바꿔도 안 변해.' },
      { label: '직격뢰를 막는다', why: '직격뢰 차폐는 가공지선이 해.' },
    ],
    answer: 0,
    formula: '연가: 선로정수 평형, 잔류전압 감소, 유도장해 감소, 직렬공진 방지',
    conclusion: '연가는 선로정수를 평형시키려고 해.',
    steps: ['세 선은 땅이나 서로와의 거리가 달라 L, C가 조금씩 달라.', '구간마다 위치를 돌려 가며 바꾸면 전체 평균이 같아져.'],
    check: '선로 전체를 3의 배수 구간으로 나눠 한 바퀴 돌려.',
    traps: ['연가 = 평형, 복도체 = 코로나·인덕턴스 감소.'],
  });

  S({
    id: 'st-pw2-damper',
    concepts: ['pw-sag'],
    text: '가벼운 바람에 가공전선이 계속 진동해서 지지점 부근이 끊어지는 것을 막으려고 설치하는 것은?',
    choices: [
      { label: '댐퍼', why: '정답이야. 진동 에너지를 흡수하는 추를 지지점 근처에 달아.' },
      { label: '아킹혼', why: '아킹혼은 섬락 때 애자를 아크 열에서 보호해.' },
      { label: '스페이서', why: '스페이서는 복도체의 소도체 간격을 유지해.' },
      { label: '매설지선', why: '매설지선은 탑각 접지저항을 낮춰.' },
    ],
    answer: 0,
    formula: '전선 진동 방지: 댐퍼, 아머로드',
    conclusion: '전선 진동은 댐퍼로 막아.',
    steps: ['미풍이 전선 뒤에 소용돌이를 만들어 전선이 떨려(미풍진동).', '댐퍼가 진동을 흡수해.'],
    check: '아머로드는 지지점에 덧감아 전선을 보강하는 방법이야.',
    traps: ['댐퍼(진동), 아킹혼(섬락), 스페이서(복도체 간격)를 구분해.'],
  });

  S({
    id: 'st-pw2-offset',
    concepts: ['pw-sag'],
    text: '전선에 붙은 빙설이 떨어지면서 전선이 튀어 올라 위쪽 전선과 닿는 사고를 막는 방법은?',
    choices: [
      { label: '상하 전선을 수평으로 어긋나게 배치한다', why: '정답이야. 이 어긋난 거리를 오프셋(off-set)이라고 해.' },
      { label: '전선의 지지점에 아킹혼을 단다', why: '아킹혼은 애자 섬락 보호용이야.' },
      { label: '가공지선의 차폐각을 작게 한다', why: '낙뢰 차폐를 좋게 하는 방법이야.' },
      { label: '중성점을 직접 접지한다', why: '지락 때 전위 상승을 줄이는 방법이야.' },
    ],
    answer: 0,
    formula: '상하 전선 혼촉(도약) 방지: 오프셋',
    conclusion: '오프셋을 둬서 상하 전선이 닿지 않게 해.',
    steps: ['빙설이 한꺼번에 떨어지면 가벼워진 전선이 위로 튀어.', '위아래 전선이 같은 수직선에 있으면 닿을 수 있어서 옆으로 어긋나게 해.'],
    check: '튀어 오르는 길 위에 다른 전선이 없으면 혼촉이 안 나.',
    traps: ['도약 = 오프셋, 진동 = 댐퍼.'],
  });

  S({
    id: 'st-pw2-ds-order',
    concepts: ['pw-breaker'],
    text: '차단기(CB)와 단로기(DS)가 직렬로 있는 회로를 정전시키거나 다시 급전할 때의 조작 원칙으로 옳은 것은?',
    choices: [
      { label: '정전은 CB를 먼저 열고, 급전은 CB를 나중에 닫는다', why: '정답이야. 단로기는 부하전류를 못 끊으니까 전류가 없을 때만 움직여야 해.' },
      { label: '정전은 DS를 먼저 열고, 급전은 DS를 나중에 닫는다', why: '부하전류가 흐르는 DS를 열고 닫게 돼서 아크 사고가 나.' },
      { label: '정전은 CB를 먼저 열고, 급전은 CB를 먼저 닫는다', why: 'CB를 먼저 닫으면 그다음 DS를 닫는 순간 부하전류가 DS에 흘러.' },
      { label: '정전은 DS를 먼저 열고, 급전은 DS를 먼저 닫는다', why: '정전 때 부하전류가 흐르는 DS를 먼저 여는 건 위험해.' },
    ],
    answer: 0,
    formula: 'DS는 무부하 상태에서만 개폐: 열 때 CB→DS, 닫을 때 DS→CB',
    conclusion: '열 때는 CB 먼저, 닫을 때는 CB 나중이야.',
    steps: ['단로기는 아크를 끌 능력이 없어.', '차단기가 열려 전류가 0인 상태에서만 단로기를 움직여.'],
    check: '인터록 장치는 CB가 닫혀 있으면 DS가 안 움직이게 막아.',
    traps: ['"CB는 나중에 닫고 먼저 연다."'],
  });

  S({
    id: 'st-pw2-vcb',
    concepts: ['pw-breaker'],
    text: '차단기 이름과 아크를 끄는 방법(소호 매질)이 잘못 짝지어진 것은?',
    choices: [
      { label: 'ABB — 진공', why: '정답이야. ABB(공기차단기)는 압축 공기를 불어 아크를 꺼. 진공은 VCB야.' },
      { label: 'VCB — 진공', why: '맞는 짝이야. 진공차단기.' },
      { label: 'GCB — SF₆ 가스', why: '맞는 짝이야. 가스차단기.' },
      { label: 'OCB — 절연유', why: '맞는 짝이야. 유입차단기.' },
    ],
    answer: 0,
    formula: 'VCB 진공, GCB SF₆, OCB 절연유, ABB 압축공기, MBB 자기력, ACB 대기',
    conclusion: 'ABB는 압축 공기를 쓰니까 "ABB — 진공"이 틀린 짝이야.',
    steps: ['약자의 첫 글자가 매질을 알려줘: V(vacuum), G(gas), O(oil).', 'ABB는 Air Blast Breaker, 즉 압축 공기를 불어 끄는 방식이야.'],
    check: 'MBB(자기차단기)는 자기력으로 아크를 늘여서 끄는 방식이야.',
    traps: ['ABB와 ACB는 둘 다 공기지만 ABB는 압축 공기야.'],
  });
})(globalThis.GISA);
