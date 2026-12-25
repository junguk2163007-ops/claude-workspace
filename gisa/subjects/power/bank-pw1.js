// 문제은행 확장 묶음 pw1: 수용률·부하율, 전압강하, 역률 개선, 발전, 중성점 접지, 보호계전기
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const S = G.defineStatic;
  const S3 = F.SQRT3;
  const PI = Math.PI;
  const TAN = { 0.6: 4 / 3, 0.8: 0.75, 1: 0 };
  const SIN = { 0.6: 0.8, 0.8: 0.6, 1: 0 };
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const sumLoads = (loads) => sum(loads.map(([p, d]) => (p * d) / 100));
  const loadText = (loads) => loads.map(([p, d]) => n(p) + ' kW(수용률 ' + n(d) + '%)').join(', ');
  const loadSteps = (loads) => loads.map(([p, d]) => n(p) + '×' + n(d / 100) + ' = ' + n((p * d) / 100)).join(', ');
  const pickLoads = (r, k) => {
    const out = [];
    for (let i = 0; i < k; i++) out.push([r.pick([100, 150, 200, 250, 300, 400, 500]), r.pick([40, 50, 60, 70, 80])]);
    return out;
  };

  // ═════════ 수용률·부등률·부하율 ═════════
  T({
    id: 'pw1-demand-diversity',
    concept: 'pw-demand',
    gen(r) {
      const loads = pickLoads(r, r.pick([2, 3]));
      const tot = sumLoads(loads);
      const inst = sum(loads.map((l) => l[0]));
      const k = r.pick([1.1, 1.2, 1.25, 1.4, 1.5, 1.6]);
      const M = tot / k;
      if (!F.isNice(M, 1)) return null;
      return {
        params: { loads, M },
        text: '설비가 ' + loadText(loads) + '인 수용가들이 있어. 이들을 모두 합친 합성 최대전력이 ' + q(M, 'kW') + '라면 부등률은 얼마야?',
        formula: '부등률 = 각 부하 최대전력의 합 / 합성 최대전력',
        unit: '',
        decimals: 3,
        answer: k,
        distractors: [
          { v: M / tot, why: '분자와 분모를 뒤집었어. 부등률은 1 이상이 나와야 해.' },
          { v: inst / M, why: '수용률을 곱하지 않고 설비용량 합계를 썼어. 분자는 "각 부하의 최대전력" 합이야.' },
          { v: inst / tot, why: '합성 최대전력을 쓰지 않고 설비 합계를 최대전력 합으로 나눴어.' },
          { v: k - 1, why: '(합 − 합성) ÷ 합성 을 구했어. 부등률은 비율 그대로야.' },
          { v: k * k, why: '부등률을 두 번 곱한 값이야. 나눗셈은 한 번이면 돼.' },
        ],
        conclusion: '부등률 = ' + n(tot) + ' / ' + n(M) + ' = ' + q(k, '', 3),
        steps: [
          '먼저 부하마다 최대전력을 구해. 최대전력 = 설비용량 × 수용률: ' + loadSteps(loads) + ' (kW).',
          '각 최대전력을 그냥 더하면 ' + n(tot) + ' kW야. 그런데 최대가 나는 시간이 서로 달라서 실제 합성 최대는 ' + n(M) + ' kW밖에 안 돼.',
          '부등률 = ' + n(tot) + ' ÷ ' + n(M) + ' = ' + q(k, '', 3) + '.',
        ],
        check: n(M) + ' kW × ' + n(k, 3) + ' = ' + n(tot) + ' kW. 최대전력의 합과 같아.',
        traps: ['부등률 = (따로따로 최대의 합) ÷ (합쳐서 본 최대). 항상 1 이상이야.'],
      };
    },
  });

  T({
    id: 'pw1-demand-cap-reverse',
    concept: 'pw-demand',
    gen(r) {
      const Sn = r.pick([100, 150, 200, 300, 500, 750]);
      const d = r.pick([40, 50, 60, 70, 80]);
      const k = r.pick([1.1, 1.2, 1.4, 1.5]);
      const pf = r.pick([0.8, 0.9]);
      const P = (Sn * pf * k) / (d / 100);
      if (!F.isNice(P, 1)) return null;
      return {
        params: { Sn, d, k, pf },
        text: '변압기 용량이 ' + q(Sn, 'kVA') + '야. 수용률이 모두 ' + n(d) + '%, 부하 사이 부등률이 ' + n(k) + ', 종합 역률이 ' + n(pf) + '라면, 이 변압기에 접속할 수 있는 설비용량 합계는 최대 몇 kW야?',
        formula: '변압기 [kVA] = 설비합 × 수용률 / (부등률 × 역률)',
        unit: 'kW',
        decimals: 1,
        answer: P,
        distractors: [
          { v: (Sn * pf) / (k * (d / 100)), why: '부등률로 나눴어. 거꾸로 풀 때는 부등률을 곱해야 해.' },
          { v: (Sn * k) / (d / 100), why: '역률을 빠뜨렸어. kVA에 역률을 곱해야 kW가 돼.' },
          { v: (Sn * pf) / (d / 100), why: '부등률을 빠뜨렸어.' },
          { v: Sn * pf * k * (d / 100), why: '수용률을 곱했어. 거꾸로 풀 때는 수용률로 나눠야 해.' },
          { v: (Sn * k) / (pf * (d / 100)), why: '역률로 나눴어. kVA → kW는 역률을 곱해.' },
        ],
        conclusion: '설비합 = ' + n(Sn) + ' × ' + n(pf) + ' × ' + n(k) + ' / ' + n(d / 100) + ' = ' + q(P, 'kW', 1),
        steps: [
          '원래 공식은 kVA = 설비합 × 수용률 ÷ (부등률 × 역률)이야. 모르는 게 설비합이니까 식을 뒤집어.',
          '설비합 = kVA × 역률 × 부등률 ÷ 수용률.',
          '넣으면 ' + n(Sn) + ' × ' + n(pf) + ' × ' + n(k) + ' ÷ ' + n(d / 100) + ' = ' + q(P, 'kW', 1) + '.',
        ],
        check: n(P) + ' × ' + n(d / 100) + ' ÷ (' + n(k) + ' × ' + n(pf) + ') = ' + n(Sn) + ' kVA. 변압기 용량이 다시 나와.',
        traps: ['부등률이 클수록 같은 변압기에 설비를 더 많이 달 수 있어.'],
      };
    },
  });

  T({
    id: 'pw1-demand-curve-lf',
    concept: 'pw-demand',
    gen(r) {
      const hs = r.pick([[8, 8, 8], [6, 12, 6], [8, 10, 6], [10, 8, 6], [12, 6, 6], [6, 10, 8]]);
      const P = [r.pick([100, 200, 300]), r.pick([500, 600, 800]), r.pick([250, 350, 400, 450])];
      const W = sum(P.map((p, i) => p * hs[i]));
      const Pm = Math.max(...P);
      const lf = (W / 24 / Pm) * 100;
      return {
        params: { hs, P },
        text: '하루 부하가 처음 ' + hs[0] + '시간은 ' + q(P[0], 'kW') + ', 다음 ' + hs[1] + '시간은 ' + q(P[1], 'kW') + ', 나머지 ' + hs[2] + '시간은 ' + q(P[2], 'kW') + '로 일정해. 일 부하율은 약 몇 %야?',
        formula: '부하율 = 평균전력 / 최대전력 × 100,  평균전력 = 하루 전력량 / 24',
        unit: '%',
        decimals: 1,
        answer: lf,
        distractors: [
          { v: (sum(P) / 3 / Pm) * 100, why: '시간 길이를 무시하고 세 값을 그냥 평균 냈어. 시간마다 곱해서 전력량을 구해야 해.' },
          { v: (Math.min(...P) / Pm) * 100, why: '최소 ÷ 최대를 구했어. 분자는 평균전력이야.' },
          { v: (Pm / (W / 24)) * 100, why: '분자와 분모를 뒤집었어. 부하율은 100%를 넘지 않아.' },
          { v: 100 - lf, why: '100에서 뺀 값(남는 비율)을 구했어.' },
          { v: (Math.min(...P) / (W / 24)) * 100, why: '최소 ÷ 평균을 구했어.' },
        ],
        conclusion: '평균 ' + n(W / 24, 1) + ' kW → 부하율 = 평균 / ' + n(Pm) + ' × 100 ≈ ' + q(lf, '%', 1),
        steps: [
          '하루 전력량 = 전력 × 시간을 구간마다 더해: ' + P.map((p, i) => n(p) + '×' + hs[i]).join(' + ') + ' = ' + n(W) + ' kWh.',
          '평균전력 = ' + n(W) + ' ÷ 24 ≈ ' + q(W / 24, 'kW', 1) + '.',
          '최대전력은 ' + n(Pm) + ' kW → 부하율 ≈ ' + q(lf, '%', 1) + '.',
        ],
        check: n(Pm) + ' kW를 24시간 내내 쓰면 ' + n(Pm * 24) + ' kWh야. 실제 ' + n(W) + ' kWh를 이걸로 나눠도 ' + n((W / (Pm * 24)) * 100, 1) + '%.',
        traps: ['부하율은 "시간을 고려한 평균"이 필요해. 값만 평균 내면 안 돼.'],
      };
    },
  });

  T({
    id: 'pw1-demand-energy',
    concept: 'pw-demand',
    gen(r) {
      const Pi = r.pick([500, 1000, 1500, 2000, 3000]);
      const d = r.pick([40, 50, 60, 70, 80]);
      const k = r.pick([1.2, 1.25, 1.5]);
      const f = r.pick([40, 50, 60, 75]);
      const M = (Pi * (d / 100)) / k;
      const W = M * (f / 100) * 720;
      if (!F.isNice(M, 1) || !F.isNice(W, 0)) return null;
      return {
        params: { Pi, d, k, f },
        text: '설비용량 합계가 ' + q(Pi, 'kW') + '인 여러 수용가가 있어. 수용률은 모두 ' + n(d) + '%, 수용가 사이 부등률은 ' + n(k) + ', 전체를 합쳐서 본 부하율은 ' + n(f) + '%야. 30일 동안 쓰는 전력량은 몇 kWh야?',
        formula: '합성 최대 = 설비 × 수용률 / 부등률,  전력량 = 합성 최대 × 부하율 × 시간',
        unit: 'kWh',
        decimals: 0,
        answer: W,
        distractors: [
          { v: Pi * (d / 100) * (f / 100) * 720, why: '부등률로 나누지 않았어. 합쳐서 본 최대는 개별 최대의 합보다 작아.' },
          { v: Pi * (d / 100) * k * (f / 100) * 720, why: '부등률을 곱했어. 나눠야 해.' },
          { v: M * 720, why: '부하율을 빠뜨렸어. 최대전력으로 30일 내내 쓰진 않아.' },
          { v: M * (f / 100) * 24, why: '하루치만 계산했어. 30일이면 24 × 30 = 720시간.' },
          { v: (Pi / k) * (f / 100) * 720, why: '수용률을 빠뜨렸어.' },
        ],
        conclusion: '전력량 = ' + n(M) + ' kW × ' + n(f / 100) + ' × 720 h = ' + q(W, 'kWh', 0),
        steps: [
          '개별 최대의 합 = ' + n(Pi) + ' × ' + n(d / 100) + ' = ' + n((Pi * d) / 100) + ' kW. 부등률로 나누면 합성 최대 = ' + n(M) + ' kW.',
          '평균전력 = 합성 최대 × 부하율 = ' + n(M) + ' × ' + n(f / 100) + ' = ' + n((M * f) / 100) + ' kW.',
          '30일 = 720시간 → ' + n((M * f) / 100) + ' × 720 = ' + q(W, 'kWh', 0) + '.',
        ],
        check: '평균전력 ' + n((M * f) / 100) + ' kW는 설비용량 ' + n(Pi) + ' kW보다 훨씬 작아야 해. 맞아.',
        traps: ['수용률 → 부등률 → 부하율 순서로 차례차례 적용하면 안 헷갈려.'],
      };
    },
  });

  T({
    id: 'pw1-demand-loss-factor',
    concept: 'pw-demand',
    gen(r) {
      const Fl = r.pick([40, 50, 60, 70, 80]);
      const a = r.pick([0.1, 0.2, 0.3, 0.4]);
      const f = Fl / 100;
      const H = a * f + (1 - a) * f * f;
      return {
        params: { Fl, a },
        text: '부하율 F = ' + n(Fl) + '%인 배전선로가 있어. 손실계수를 H = αF + (1 − α)F² 로 구하고 α = ' + n(a) + '이라면 손실계수는 얼마야? (F는 소수로 넣어)',
        formula: 'H = αF + (1 − α)F²,  F² ≤ H ≤ F',
        unit: '',
        decimals: 4,
        answer: H,
        distractors: [
          { v: f, why: '부하율을 그대로 썼어. 손실계수는 보통 부하율보다 작아.' },
          { v: f * f, why: 'F²만 계산했어. αF 항과 (1 − α) 곱이 빠졌어.' },
          { v: a * f * f + (1 - a) * f, why: 'α와 (1 − α)의 자리를 바꿨어.' },
          { v: a * f + f * f, why: 'F²에 (1 − α)를 곱하지 않았어.' },
          { v: (1 - a) * f * f, why: '앞의 αF 항을 빠뜨렸어.' },
        ],
        conclusion: 'H = ' + n(a) + '×' + n(f) + ' + ' + n(1 - a) + '×' + n(f) + '² = ' + q(H, '', 4),
        steps: [
          'F는 %를 소수로 바꿔: ' + n(Fl) + '% = ' + n(f) + '.',
          'αF = ' + n(a) + ' × ' + n(f) + ' = ' + n(a * f, 4) + ', (1 − α)F² = ' + n(1 - a) + ' × ' + n(f * f, 4) + ' = ' + n((1 - a) * f * f, 4) + '.',
          '둘을 더하면 H = ' + q(H, '', 4) + '.',
        ],
        check: '손실계수는 F²(' + n(f * f, 4) + ')와 F(' + n(f) + ') 사이여야 해. ' + n(H, 4) + '는 그 사이에 있어.',
        traps: ['1 ≥ F ≥ H ≥ F² ≥ 0 관계를 외워 두면 답을 걸러낼 수 있어.'],
      };
    },
  });

  T({
    id: 'pw1-demand-loss-profile',
    concept: 'pw-demand',
    gen(r) {
      const t = r.pick([4, 6, 8, 12, 16]);
      const I1 = r.pick([100, 200, 300, 400]);
      const x = r.pick([0.2, 0.25, 0.4, 0.5, 0.6]);
      const I2 = I1 * x;
      const H = (t * I1 * I1 + (24 - t) * I2 * I2) / (24 * I1 * I1);
      const lf = (t * I1 + (24 - t) * I2) / (24 * I1);
      return {
        params: { t, I1, I2 },
        text: '어느 배전선에 하루 중 ' + t + '시간은 ' + q(I1, 'A') + ', 나머지 ' + (24 - t) + '시간은 ' + q(I2, 'A') + '가 흘러(전압·역률 일정). 이 선로의 일 손실계수(평균 손실전력 ÷ 최대 손실전력)는 약 얼마야?',
        formula: '손실계수 = 평균 I² / 최대 I²',
        unit: '',
        decimals: 3,
        answer: H,
        distractors: [
          { v: lf, why: '전류를 제곱하지 않았어. 그건 부하율이야. 손실은 I²에 비례해.' },
          { v: lf * lf, why: '부하율을 제곱했어. "제곱의 평균"과 "평균의 제곱"은 달라.' },
          { v: (I1 * I1 + I2 * I2) / (2 * I1 * I1), why: '시간 길이를 무시하고 두 값을 반반으로 평균 냈어.' },
          { v: (t * I1 * I1 + (24 - t) * I2 * I2) / (24 * (I1 * I1 + I2 * I2)), why: '분모에 최대 손실이 아니라 두 손실의 합을 넣었어.' },
          { v: t / 24, why: '큰 전류가 흐르는 시간의 비율만 구했어. 작은 전류일 때의 손실도 있어.' },
        ],
        conclusion: '손실계수 = (' + t + '×' + n(I1) + '² + ' + (24 - t) + '×' + n(I2) + '²) / (24×' + n(I1) + '²) ≈ ' + q(H, '', 3),
        steps: [
          '선로 손실은 I²R이라 시간마다 전류를 제곱해서 평균 내야 해. R은 분자·분모에서 지워져.',
          '전류를 최대값 기준 비율로 바꾸면 편해: 작은 쪽은 ' + n(I2) + '/' + n(I1) + ' = ' + n(x) + ', 제곱하면 ' + n(x * x, 4) + '.',
          'H = (' + t + ' × 1 + ' + (24 - t) + ' × ' + n(x * x, 4) + ') ÷ 24 ≈ ' + q(H, '', 3) + '.',
        ],
        check: '부하율은 ' + n(lf, 3) + '. 손실계수 ' + n(H, 3) + '는 부하율보다 작고 부하율²(' + n(lf * lf, 3) + ')보다 커야 해. 맞아.',
        traps: ['손실계수는 "I²의 평균 ÷ 최대 I²". 전류를 먼저 평균 내고 제곱하면 틀려.'],
      };
    },
  });

  T({
    id: 'pw1-demand-peak-cut',
    concept: 'pw-demand',
    gen(r) {
      const P1 = r.pick([600, 900, 1200, 1500, 2400, 3000]);
      const [a, b] = r.pick([[40, 50], [40, 60], [50, 75], [60, 75], [50, 80], [60, 80], [45, 60], [50, 60]]);
      const P2 = (P1 * a) / b;
      const d = P1 - P2;
      if (!F.isNice(d, 1)) return null;
      return {
        params: { P1, a, b },
        text: '하루 최대전력이 ' + q(P1, 'kW') + ', 일 부하율이 ' + n(a) + '%인 수용가가 있어. 하루 사용 전력량은 그대로 두고 부하율을 ' + n(b) + '%로 올리면 최대전력은 몇 kW 줄어?',
        formula: '전력량 = 최대전력 × 부하율 × 24 (일정)',
        unit: 'kW',
        decimals: 1,
        answer: d,
        distractors: [
          { v: P2, why: '새 최대전력을 답했어. 문제는 "줄어든 양"을 물었어.' },
          { v: (P1 * (b - a)) / 100, why: '부하율 차이를 원래 최대전력에 곱했어. 최대전력은 부하율에 반비례해서 줄어.' },
          { v: (P1 * b) / a - P1, why: '최대전력이 부하율에 비례한다고 봤어. 부하율이 오르면 최대는 줄어.' },
          { v: (P1 * a) / 100, why: '원래 평균전력을 구했어.' },
        ],
        conclusion: '새 최대 ' + n(P2) + ' kW → ' + n(P1) + ' − ' + n(P2) + ' = ' + q(d, 'kW', 1),
        steps: [
          '평균전력 = 최대 × 부하율 = ' + n(P1) + ' × ' + n(a / 100) + ' = ' + n((P1 * a) / 100) + ' kW. 전력량이 같으니 평균전력도 그대로야.',
          '새 최대전력 = 평균 ÷ 새 부하율 = ' + n((P1 * a) / 100) + ' ÷ ' + n(b / 100) + ' = ' + n(P2) + ' kW.',
          '줄어든 양 = ' + n(P1) + ' − ' + n(P2) + ' = ' + q(d, 'kW', 1) + '.',
        ],
        check: n(P2) + ' kW × ' + n(b / 100) + ' × 24 = ' + n(((P2 * b) / 100) * 24) + ' kWh, ' + n(P1) + ' × ' + n(a / 100) + ' × 24 와 같아.',
        traps: ['전력량이 일정하면 최대전력 × 부하율이 일정해. 반비례 관계야.'],
      };
    },
  });

  T({
    id: 'pw1-demand-tr-select',
    concept: 'pw-demand',
    gen(r) {
      const STD = [50, 75, 100, 150, 200, 300, 500, 750, 1000, 1500];
      const loads = pickLoads(r, r.pick([2, 3]));
      const k = r.pick([1.1, 1.2, 1.3, 1.5]);
      const pf = r.pick([0.8, 0.85, 0.9]);
      const kva = sumLoads(loads) / (k * pf);
      const i = STD.findIndex((s) => s >= kva);
      if (i < 1 || i > STD.length - 3) return null;
      if (kva > STD[i] * 0.98 || kva < STD[i - 1] * 1.02) return null;
      const ans = STD[i];
      return {
        params: { loads, k, pf, STD },
        text: '설비가 ' + loadText(loads) + '인 부하에 공급할 변압기를 고르려고 해. 부등률 ' + n(k) + ', 종합 역률 ' + n(pf) + '이고, 표준 용량이 ' + STD.join(', ') + ' kVA 중에 있을 때 계산값 이상인 가장 작은 것은?',
        formula: '필요 용량 = Σ(설비 × 수용률) / (부등률 × 역률)',
        unit: 'kVA',
        decimals: 0,
        answer: ans,
        distractors: [
          { v: STD[i - 1], why: '계산값보다 작은 용량이야. 모자라면 과부하가 돼.' },
          { v: STD[i + 1], why: '한 단계 큰 용량이야. 들어가긴 하지만 "가장 작은 것"이 아니야.' },
          { v: STD[i + 2], why: '부등률을 곱하는 식으로 계산하면 이렇게 크게 나와. 부등률은 나눠.' },
          { v: STD[i - 2 >= 0 ? i - 2 : i + 2], why: '수용률이나 역률을 잘못 적용하면 이런 값이 나와.' },
        ],
        conclusion: '필요 용량 ≈ ' + n(kva, 1) + ' kVA → 표준 용량 ' + q(ans, 'kVA', 0),
        steps: [
          '각 부하의 최대전력 = 설비 × 수용률: ' + loadSteps(loads) + ' → 합 ' + n(sumLoads(loads)) + ' kW.',
          '변압기가 감당할 kVA = ' + n(sumLoads(loads)) + ' ÷ (' + n(k) + ' × ' + n(pf) + ') ≈ ' + n(kva, 1) + ' kVA.',
          '이 값 이상인 표준 용량 중 가장 작은 것은 ' + q(ans, 'kVA', 0) + '.',
        ],
        check: n(STD[i - 1]) + ' kVA < ' + n(kva, 1) + ' kVA ≤ ' + n(ans) + ' kVA 이야. 사이에 잘 들어가.',
        traps: ['변압기 선정 문제는 계산값을 "올려서" 표준 용량을 골라.'],
      };
    },
  });

  // ═════════ 전압강하 ═════════
  T({
    id: 'pw1-vdrop-multi',
    concept: 'pw-vdrop',
    gen(r) {
      const r1 = r.pick([0.05, 0.1, 0.2, 0.3]);
      const r2 = r.pick([0.1, 0.2, 0.3, 0.4]);
      const Ia = r.pick([20, 30, 40, 50, 60]);
      const Ib = r.pick([10, 20, 30, 40]);
      const Vs = r.pick([220, 380, 440]);
      const e = 2 * ((Ia + Ib) * r1 + Ib * r2);
      if (e > Vs * 0.2) return null;
      const askV = r.chance(0.5);
      const ans = askV ? Vs - e : e;
      const out = (x) => (askV ? Vs - x : x);
      return {
        params: { r1, r2, Ia, Ib, Vs, ask: askV ? 'V' : 'e' },
        text:
          '단상 2선식 배전선(리액턴스 무시, 역률 1)에서 급전점 → A점 → B점 순서로 이어져 있어. 급전점~A 구간은 한 선 저항 ' + q(r1, 'Ω') + ', A~B 구간은 ' + q(r2, 'Ω') + '이야. A점 부하전류 ' + q(Ia, 'A') + ', B점 부하전류 ' + q(Ib, 'A') + '일 때 ' +
          (askV ? '급전점 전압이 ' + q(Vs, 'V') + '라면 B점 전압은 몇 V야?' : '급전점에서 B점까지의 전압강하는 몇 V야?'),
        formula: '구간마다 e = 2 × (그 구간에 흐르는 전류) × (한 선 저항)',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: out(e / 2), why: '왕복 두 선의 2를 빠뜨렸어.' },
          { v: out(2 * (Ia * r1 + Ib * r2)), why: '급전점~A 구간에는 A와 B 두 부하 전류가 모두 흘러. 합쳐야 해.' },
          { v: out(2 * (Ia + Ib) * (r1 + r2)), why: '모든 전류가 B까지 간다고 봤어. A에서 ' + n(Ia) + ' A는 빠져나가.' },
          { v: out(2 * (Ia + Ib) * r1), why: 'A~B 구간의 전압강하를 빠뜨렸어.' },
          { v: out(S3 * ((Ia + Ib) * r1 + Ib * r2)), why: '3상 계수 √3을 썼어. 단상 2선식은 2야.' },
        ],
        conclusion: (askV ? 'B점 전압 = ' + n(Vs) + ' − ' + n(e) + ' = ' : '전압강하 = 2 × (' + n(Ia + Ib) + '×' + n(r1) + ' + ' + n(Ib) + '×' + n(r2) + ') = ') + q(ans, 'V', 1),
        steps: [
          '급전점~A 구간에는 두 부하 전류가 다 흘러: ' + n(Ia) + ' + ' + n(Ib) + ' = ' + n(Ia + Ib) + ' A. 이 구간 강하 = 2 × ' + n(Ia + Ib) + ' × ' + n(r1) + ' = ' + n(2 * (Ia + Ib) * r1) + ' V.',
          'A~B 구간에는 B 부하 전류만 흘러: 2 × ' + n(Ib) + ' × ' + n(r2) + ' = ' + n(2 * Ib * r2) + ' V.',
          '전체 강하 = ' + n(e) + ' V.' + (askV ? ' B점 전압 = ' + n(Vs) + ' − ' + n(e) + ' = ' + q(ans, 'V', 1) + '.' : ''),
        ],
        check: '부하별로 따로 봐도 2 × (' + n(Ia) + '×' + n(r1) + ' + ' + n(Ib) + '×' + n(r1 + r2) + ') = ' + n(e) + ' V로 같아.',
        traps: ['앞 구간일수록 전류가 많이 흘러. 구간 전류부터 정해.'],
      };
    },
  });

  T({
    id: 'pw1-vdrop-two-end',
    concept: 'pw-vdrop',
    gen(r) {
      const L = r.pick([400, 500, 600, 800, 1000]);
      const d1 = r.pick([100, 150, 200, 250]);
      const d2 = d1 + r.pick([100, 200, 300]);
      const I1 = r.pick([20, 30, 40, 50, 60]);
      const I2 = r.pick([30, 50, 80, 100]);
      if (d2 >= L) return null;
      const IA = (I1 * (L - d1) + I2 * (L - d2)) / L;
      const IB = I1 + I2 - IA;
      if (!F.isNice(IA, 1) || Math.abs(IA - IB) < 2) return null;
      return {
        params: { L, d1, d2, I1, I2 },
        text: '길이 ' + q(L, 'm')  + '인 배전선을 양 끝 A, B에서 같은 전압으로 급전해(전선 굵기 일정, 역률 1). A에서 ' + q(d1, 'm') + ' 지점에 ' + q(I1, 'A') + ', A에서 ' + q(d2, 'm') + ' 지점에 ' + q(I2, 'A') + ' 부하가 있어. A에서 공급하는 전류는 몇 A야?',
        formula: 'I_A = Σ(부하전류 × B까지의 거리) / 전체 길이',
        unit: 'A',
        decimals: 1,
        answer: IA,
        distractors: [
          { v: IB, why: '그건 B에서 공급하는 전류야. A쪽에는 "B까지의 거리"를 곱해.' },
          { v: (I1 + I2) / 2, why: '반씩 나눠 공급한다고 봤어. 부하 위치에 따라 달라.' },
          { v: I1 + I2, why: '전체 부하전류야. 양쪽에서 나눠 공급해.' },
          { v: (I1 * (L - d1)) / L, why: '첫 번째 부하 몫만 계산했어.' },
          { v: (I2 * (L - d2)) / L, why: '두 번째 부하 몫만 계산했어.' },
        ],
        conclusion: 'I_A = (' + n(I1) + '×' + n(L - d1) + ' + ' + n(I2) + '×' + n(L - d2) + ') / ' + n(L) + ' = ' + q(IA, 'A', 1),
        steps: [
          '양 끝 전압이 같으면 A→B로 가면서 생긴 전압강하 합이 0이 돼야 해. 그 결과가 "부하 모멘트" 식이야.',
          '부하에서 B까지 거리: ' + n(L - d1) + ' m, ' + n(L - d2) + ' m.',
          'I_A = (' + n(I1 * (L - d1)) + ' + ' + n(I2 * (L - d2)) + ') ÷ ' + n(L) + ' = ' + q(IA, 'A', 1) + '.',
        ],
        check: '반대로 I_B = (' + n(I1) + '×' + n(d1) + ' + ' + n(I2) + '×' + n(d2) + ')/' + n(L) + ' = ' + n(IB, 1) + ' A. 둘을 더하면 ' + n(I1 + I2) + ' A.',
        traps: ['A쪽 전류를 구할 때 곱하는 거리는 "반대쪽(B)까지" 거리야. 지렛대랑 같아.'],
      };
    },
  });

  T({
    id: 'pw1-vdrop-uniform',
    concept: 'pw-vdrop',
    gen(r) {
      const I = r.pick([20, 40, 60, 80, 100, 120]);
      const R = r.pick([0.05, 0.1, 0.15, 0.2, 0.25]);
      const Vs = r.pick([110, 220, 380]);
      const e = I * R;
      if (e > Vs * 0.2) return null;
      const askV = r.chance(0.5);
      const ans = askV ? Vs - e : e;
      const out = (x) => (askV ? Vs - x : x);
      return {
        params: { I, R, Vs, ask: askV ? 'V' : 'e' },
        text:
          '단상 2선식 배전선(리액턴스 무시, 역률 1)의 한 선 전체 저항이 ' + q(R, 'Ω') + '이고, 총 ' + q(I, 'A') + '의 부하가 선로 전체에 균등하게 퍼져 있어. ' +
          (askV ? '급전점 전압이 ' + q(Vs, 'V') + '일 때 선로 끝의 전압은 몇 V야?' : '급전점에서 선로 끝까지의 전압강하는 몇 V야?'),
        formula: '균등 분포 부하의 전압강하 = 말단 집중 부하의 1/2',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: out(2 * e), why: '부하가 모두 끝에 몰려 있을 때의 값(2IR)이야. 균등 분포는 그 절반.' },
          { v: out((2 * e) / 3), why: '1/3을 잘못 섞었어. 1/3은 균등 분포 부하의 "전력손실"이고, 전압강하는 1/2.' },
          { v: out(e / 2), why: '1/2은 맞게 했는데 왕복 두 선의 2를 빠뜨렸어.' },
          { v: out(4 * e), why: '2배를 한 번 더 곱했어.' },
        ],
        conclusion: (askV ? '끝 전압 = ' + n(Vs) + ' − ' + n(e) + ' = ' : '전압강하 = 2 × ' + n(I) + ' × ' + n(R) + ' × 1/2 = ') + q(ans, 'V', 1),
        steps: [
          '부하가 전부 끝에 있다면 전압강하는 2IR = 2 × ' + n(I) + ' × ' + n(R) + ' = ' + n(2 * e) + ' V야.',
          '균등하게 퍼져 있으면 뒤로 갈수록 흐르는 전류가 I에서 0으로 줄어. 평균이 I/2라서 전압강하는 절반: ' + n(e) + ' V.',
          askV ? '끝 전압 = ' + n(Vs) + ' − ' + n(e) + ' = ' + q(ans, 'V', 1) + '.' : '그래서 ' + q(ans, 'V', 1) + '.',
        ],
        check: '"균등 분포: 전압강하 1/2, 전력손실 1/3". 집중 부하 ' + n(2 * e) + ' V의 절반이 ' + n(e) + ' V야.',
        traps: ['전압강하는 1/2, 전력손실은 1/3. 두 숫자를 바꿔 쓰지 마.'],
      };
    },
  });

  T({
    id: 'pw1-vdrop-power',
    concept: 'pw-vdrop',
    gen(r) {
      const P = r.pick([300, 500, 600, 900, 1200, 1500, 3000]);
      const Vk = r.pick([3, 6, 10, 20]);
      const R = r.pick([0.5, 1, 2, 3, 4]);
      const X = r.pick([1, 2, 3, 4, 6]);
      const pf = r.pick([0.6, 0.8]);
      const t = TAN[pf];
      const e = (P * (R + X * t)) / Vk;
      if (e > Vk * 1000 * 0.15 || !F.isNice(e, 1)) return null;
      return {
        params: { P, Vk, R, X, pf },
        text: '수전단 선간전압 ' + q(Vk, 'kV') + '에서 3상 부하 ' + q(P, 'kW') + '(역률 ' + n(pf) + ' 지상)에 공급해. 한 선의 저항 ' + q(R, 'Ω') + ', 리액턴스 ' + q(X, 'Ω') + '일 때 선로 전압강하는 몇 V야?',
        formula: 'e = P(R + X tanθ) / Vr',
        unit: 'V',
        decimals: 1,
        answer: e,
        distractors: [
          { v: (P * (R * pf + X * SIN[pf])) / Vk, why: 'P를 쓸 때는 R + X tanθ야. cos·sin은 전류 I를 쓸 때 붙어.' },
          { v: (P * R) / Vk, why: '리액턴스에 의한 전압강하를 빠뜨렸어.' },
          { v: (S3 * P * (R + X * t)) / Vk, why: '√3을 또 곱했어. P = √3VI cosθ 안에 이미 √3이 들어 있어서 지워져.' },
          { v: (P * (R + X * t)) / (S3 * Vk), why: '√3으로 나눴어. 이 식에는 √3이 남지 않아.' },
          { v: (P * (R + X / t)) / Vk, why: 'tanθ를 거꾸로(cosθ/sinθ) 구했어.' },
        ],
        conclusion: 'e = ' + n(P) + ' × (' + n(R) + ' + ' + n(X) + '×' + n(t, 4) + ') / ' + n(Vk) + ' = ' + q(e, 'V', 1),
        steps: [
          '3상 e = √3 I(R cosθ + X sinθ)에 I = P/(√3 V cosθ)를 넣으면 √3이 지워지고 e = P(R + X tanθ)/V 가 돼.',
          'tanθ = sinθ/cosθ = ' + n(SIN[pf]) + '/' + n(pf) + ' = ' + n(t, 4) + '.',
          'P[kW] ÷ V[kV]를 하면 단위가 저절로 맞아서 e [V]: ' + n(P) + ' × ' + n(R + X * t, 4) + ' ÷ ' + n(Vk) + ' = ' + q(e, 'V', 1) + '.',
        ],
        check: '전류로도 확인: I = ' + n(P / (S3 * Vk * pf), 2) + ' A, √3·I(R cosθ + X sinθ) ≈ ' + n(S3 * (P / (S3 * Vk * pf)) * (R * pf + X * SIN[pf]), 1) + ' V.',
        traps: ['전력을 주면 P(R + X tanθ)/V, 전류를 주면 √3 I(R cosθ + X sinθ).'],
      };
    },
  });

  T({
    id: 'pw1-vdrop-max-power',
    concept: 'pw-vdrop',
    gen(r) {
      const Vk = r.pick([3, 6, 10, 20]);
      const eps = r.pick([5, 8, 10]);
      const R = r.pick([1, 2, 3, 4, 5]);
      const X = r.pick([3, 4, 6, 8]);
      const pf = r.pick([0.6, 0.8]);
      const t = TAN[pf];
      const P = (10 * eps * Vk * Vk) / (R + X * t);
      if (!F.isNice(P, 1)) return null;
      return {
        params: { Vk, eps, R, X, pf },
        text: '수전단 선간전압 ' + q(Vk, 'kV') + ', 한 선의 저항 ' + q(R, 'Ω') + '·리액턴스 ' + q(X, 'Ω') + '인 3상 선로에서 부하 역률이 ' + n(pf) + '(지상)야. 전압강하율을 ' + n(eps) + '% 이하로 하려면 보낼 수 있는 최대 부하는 몇 kW야?',
        formula: 'ε = P(R + X tanθ)/Vr²  →  P = ε Vr² / (R + X tanθ)',
        unit: 'kW',
        decimals: 1,
        answer: P,
        distractors: [
          { v: (10 * eps * Vk * Vk) / (R * pf + X * SIN[pf]), why: 'R + X tanθ 자리에 R cosθ + X sinθ를 넣었어.' },
          { v: (10 * eps * Vk * Vk) / R, why: '리액턴스를 빠뜨렸어.' },
          { v: (10 * eps * Vk * Vk) / (R + X), why: '역률을 무시하고 R + X를 그대로 더했어.' },
          { v: (10 * eps * Vk * Vk) / (S3 * (R + X * t)), why: '√3으로 한 번 더 나눴어.' },
          { v: (10 * eps * Vk) / (R + X * t), why: '전압을 제곱하지 않았어.' },
        ],
        conclusion: 'P = ' + n(eps / 100) + ' × (' + n(Vk * 1000) + ')² / (' + n(R) + ' + ' + n(X) + '×' + n(t, 4) + ') = ' + q(P, 'kW', 1),
        steps: [
          '허용 전압강하 e = ' + n(eps) + '% × ' + n(Vk * 1000) + ' V = ' + n(eps * Vk * 10) + ' V.',
          'e = P(R + X tanθ)/Vr 을 P에 대해 풀면 P = e × Vr ÷ (R + X tanθ). tanθ = ' + n(t, 4) + '.',
          'P = ' + n(eps * Vk * 10) + ' V × ' + n(Vk) + ' kV ÷ ' + n(R + X * t, 4) + ' Ω = ' + q(P, 'kW', 1) + '.',
        ],
        check: '거꾸로: ' + n(P, 1) + ' × ' + n(R + X * t, 4) + ' ÷ ' + n(Vk) + ' ≈ ' + n((P * (R + X * t)) / Vk, 1) + ' V → ' + n(((P * (R + X * t)) / Vk / (Vk * 1000)) * 100, 2) + '%.',
        traps: ['V × kV 로 계산하면 결과가 kW가 돼. 단위를 섞지 마.'],
      };
    },
  });

  T({
    id: 'pw1-vdrop-times',
    concept: 'pw-vdrop',
    gen(r) {
      const k = r.pick([2, 3, 4, 5, 10]);
      const mode = r.pick(['V', 'rate']);
      const ans = mode === 'V' ? 1 / k : 1 / (k * k);
      const what = mode === 'V' ? '전압강하(V 단위 크기)' : '전압강하율(%)';
      return {
        params: { k, mode },
        text: '같은 선로로 같은 전력을 같은 역률로 보내면서 수전단 전압만 ' + k + '배로 올리면 ' + what + '는 몇 배가 될까?',
        formula: 'e = P(R + X tanθ)/V,  ε = e/V',
        unit: '배',
        label: (v) => F.ratio(v) + '배',
        answer: ans,
        distractors: [
          { v: mode === 'V' ? 1 / (k * k) : 1 / k, why: mode === 'V' ? '그건 전압강하"율"이야. 전압강하(V)는 1/V에 비례해.' : '그건 전압강하(V)의 배수야. 비율은 전압으로 한 번 더 나눠.' },
          { v: k, why: '전압이 오르면 강하도 커진다고 봤어. 같은 전력이면 전류가 줄어.' },
          { v: k * k, why: '방향을 거꾸로 하고 제곱했어.' },
          { v: 1 / (k * k * k), why: '전압으로 한 번 더 나눴어.' },
        ],
        conclusion: what + '는 ' + F.ratio(ans) + '배',
        steps: [
          '같은 전력이면 전압이 ' + k + '배가 될 때 전류는 1/' + k + '배야.',
          '전압강하 e = P(R + X tanθ)/V 라서 1/' + k + '배.',
          mode === 'V' ? '묻는 건 강하의 크기니까 ' + F.ratio(ans) + '배.' : '강하율 ε = e/V 는 분모 V도 ' + k + '배라서 1/' + k + ' ÷ ' + k + ' = ' + F.ratio(ans) + '배.',
        ],
        check: '예를 들어 100 V에서 강하 10 V(10%)였다면, 전압 ' + k + '배면 강하 ' + n(10 / k) + ' V, 비율 ' + n(10 / (k * k)) + '%.',
        traps: ['전압강하(V) ∝ 1/V, 전압강하율 ∝ 1/V², 전력손실 ∝ 1/V².'],
      };
    },
  });

  T({
    id: 'pw1-vdrop-regulation',
    concept: 'pw-vdrop',
    gen(r) {
      const Vr = r.pick([3000, 6000, 6600, 20000, 60000]);
      const eps = r.pick([4, 5, 8, 10]);
      const dv = r.pick([3, 6, 7, 9, 12]);
      const Vs = Vr * (1 + eps / 100);
      const V0 = Vr * (1 + dv / 100);
      if (!F.isNice(Vs, 0) || !F.isNice(V0, 0) || dv === eps) return null;
      return {
        params: { Vs, V0, eps },
        text: '송전단 전압이 ' + q(Vs, 'V') + '일 때 전부하에서 전압강하율이 ' + n(eps) + '%야. 부하를 모두 끊으면 수전단 전압이 ' + q(V0, 'V') + '가 돼. 전압변동률은 몇 %야?',
        formula: 'Vr = Vs/(1 + ε),  전압변동률 = (V0 − Vr)/Vr × 100',
        unit: '%',
        decimals: 2,
        answer: dv,
        distractors: [
          { v: ((V0 - Vr) / V0) * 100, why: '무부하 전압으로 나눴어. 분모는 전부하 수전단 전압이야.' },
          { v: (Math.abs(V0 - Vs) / Vs) * 100, why: '송전단 전압과 비교했어. 전압변동률은 수전단의 무부하·전부하를 비교해.' },
          { v: eps, why: '전압강하율을 그대로 답했어. 변동률은 다른 값이야.' },
          { v: ((V0 - Vs * (1 - eps / 100)) / (Vs * (1 - eps / 100))) * 100, why: 'Vr을 Vs × (1 − ε)로 구했어. ε의 기준은 Vr이라서 Vs ÷ (1 + ε)야.' },
        ],
        conclusion: 'Vr = ' + n(Vr) + ' V → 전압변동률 = (' + n(V0) + ' − ' + n(Vr) + ')/' + n(Vr) + ' × 100 = ' + q(dv, '%', 2),
        steps: [
          '먼저 전부하 수전단 전압. 강하율의 기준은 수전단이라 Vs = Vr × (1 + ' + n(eps / 100) + ').',
          'Vr = ' + n(Vs) + ' ÷ ' + n(1 + eps / 100) + ' = ' + n(Vr) + ' V.',
          '전압변동률 = (무부하 − 전부하) ÷ 전부하 × 100 = ' + q(dv, '%', 2) + '.',
        ],
        check: n(Vr) + ' × ' + n(1 + dv / 100) + ' = ' + n(V0) + ' V. 무부하 전압이 다시 나와.',
        traps: ['강하율: 송전단 vs 수전단. 변동률: 무부하 vs 전부하(둘 다 수전단).'],
      };
    },
  });

  // ═════════ 역률 개선 ═════════
  T({
    id: 'pw1-pfc-after',
    concept: 'pw-pfc',
    gen(r) {
      const P = r.pick([150, 300, 600, 900, 1200]);
      const a = r.pick([0.6, 0.8]);
      const Qc = r.pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.75]) * P;
      const Q1 = P * TAN[a];
      if (Qc >= Q1 * 0.9) return null;
      const rest = Q1 - Qc;
      const pf = (P / Math.hypot(P, rest)) * 100;
      return {
        params: { P, a, Qc },
        text: '유효전력 ' + q(P, 'kW') + ', 역률 ' + n(a) + '(지상)인 부하에 ' + q(Qc, 'kVA') + ' 전력용 콘덴서를 병렬로 달았어. 개선된 역률은 약 몇 %야?',
        formula: 'cosθ₂ = P / √(P² + (P tanθ₁ − Qc)²)',
        unit: '%',
        decimals: 1,
        answer: pf,
        distractors: [
          { v: (P / (P / a - Qc)) * 100, why: '콘덴서 용량을 피상전력에서 바로 뺐어. 콘덴서는 무효전력에서만 빼야 해.' },
          { v: (P / Math.hypot(P, Q1 + Qc)) * 100, why: '콘덴서 용량을 더했어. 콘덴서는 지상 무효전력을 줄여.' },
          { v: (P / Math.hypot(P, Qc)) * 100, why: '남은 무효전력이 아니라 콘덴서 용량을 무효전력으로 썼어.' },
          { v: (rest / Math.hypot(P, rest)) * 100, why: 'sinθ(무효율)를 구했어. 역률은 P가 분자야.' },
          { v: a * 100, why: '개선 전 역률 그대로야.' },
        ],
        conclusion: '남은 무효전력 ' + n(rest, 1) + ' kvar → 역률 = ' + n(P) + '/√(' + n(P) + '² + ' + n(rest, 1) + '²) ≈ ' + q(pf, '%', 1),
        steps: [
          '개선 전 무효전력 = P tanθ₁ = ' + n(P) + ' × ' + n(TAN[a], 4) + ' = ' + n(Q1, 1) + ' kvar.',
          '콘덴서가 ' + n(Qc) + ' 만큼 상쇄하면 남는 건 ' + n(rest, 1) + ' kvar.',
          '역률 = 유효 ÷ 피상 = ' + n(P) + ' ÷ ' + n(Math.hypot(P, rest), 1) + ' ≈ ' + q(pf, '%', 1) + '.',
        ],
        check: '콘덴서를 달았으니 처음 ' + n(a * 100) + '%보다 높아야 해. ' + n(pf, 1) + '%라 맞아.',
        traps: ['전력 삼각형에서 콘덴서는 "세로(무효)"만 줄여. 가로(유효)는 그대로야.'],
      };
    },
  });

  T({
    id: 'pw1-pfc-spare',
    concept: 'pw-pfc',
    gen(r) {
      const Sn = r.pick([200, 300, 500, 1000, 1500]);
      const [a, b] = r.pick([[0.6, 0.8], [0.6, 0.9], [0.7, 0.9], [0.8, 0.95], [0.75, 0.95], [0.8, 1], [0.7, 0.95]]);
      const dP = Sn * (b - a);
      return {
        params: { Sn, a, b },
        text: q(Sn, 'kVA') + ' 변압기가 역률 ' + n(a) + ' 부하로 꽉 차 있어. 콘덴서로 역률을 ' + n(b) + '로 개선한 뒤, 같은 역률(' + n(b) + ')이 유지되도록 부하를 더 붙이면 변압기 용량을 넘지 않고 몇 kW를 늘릴 수 있어?',
        formula: 'ΔP = S(cosθ₂ − cosθ₁)',
        unit: 'kW',
        decimals: 1,
        answer: dP,
        distractors: [
          { v: (Sn * (b - a)) / b, why: '그건 남는 피상전력 쪽 값(kVA)이야. 늘어나는 유효전력은 S(cosθ₂ − cosθ₁).' },
          { v: Sn * (1 - a), why: '개선 후 역률을 1로 계산했거나 1에서 뺐어.' },
          { v: (Sn * (b - a)) / a, why: '개선 전 역률로 나눴어.' },
          { v: Sn * b, why: '개선 후 변압기가 낼 수 있는 전체 kW야. 늘어난 양은 원래 값을 빼야 해.' },
          { v: Sn * a, why: '원래 쓰고 있던 kW야.' },
        ],
        conclusion: 'ΔP = ' + n(Sn) + ' × (' + n(b) + ' − ' + n(a) + ') = ' + q(dP, 'kW', 1),
        steps: [
          '변압기는 kVA(피상전력)로 한계가 정해져 있어. 지금 유효전력 = ' + n(Sn) + ' × ' + n(a) + ' = ' + n(Sn * a) + ' kW.',
          '역률이 ' + n(b) + '면 같은 ' + n(Sn) + ' kVA로 ' + n(Sn * b) + ' kW까지 보낼 수 있어.',
          '늘릴 수 있는 양 = ' + n(Sn * b) + ' − ' + n(Sn * a) + ' = ' + q(dP, 'kW', 1) + '.',
        ],
        check: '(' + n(Sn * a) + ' + ' + n(dP) + ') ÷ ' + n(b) + ' = ' + n(Sn) + ' kVA. 변압기 용량에 딱 맞아.',
        traps: ['역률 개선의 효과: 손실 감소, 전압강하 감소, 설비 여유 증가.'],
      };
    },
  });

  T({
    id: 'pw1-pfc-cap-uf',
    concept: 'pw-pfc',
    gen(r) {
      const Qk = r.pick([30, 50, 75, 100, 150, 300]);
      const V = r.pick([220, 380, 3300, 6600]);
      const f = r.pick([50, 60]);
      const conn = r.pick(['D', 'Y']);
      const name = conn === 'D' ? 'Δ' : 'Y';
      const w = 2 * PI * f;
      const base = (Qk * 1000) / (w * V * V);
      const C = (conn === 'D' ? base / 3 : base) * 1e6;
      return {
        params: { Qk, V, f, conn },
        text: '선간전압 ' + q(V, 'V') + ', ' + q(f, 'Hz') + ' 3상 회로에 총 ' + q(Qk, 'kVA') + '의 콘덴서를 ' + name + ' 결선으로 달려고 해. 한 상의 정전용량은 약 몇 μF야?',
        formula: conn === 'D' ? 'Δ: Q = 3ωCV²' : 'Y: Q = ωCV²',
        unit: 'μF',
        decimals: 2,
        answer: C,
        distractors: [
          { v: (conn === 'D' ? base : base / 3) * 1e6, why: 'Δ와 Y를 바꿨어. 콘덴서에 걸리는 전압이 Δ는 V, Y는 V/√3이야.' },
          { v: ((Qk * 1000) / (f * V * V)) * (conn === 'D' ? 1 / 3 : 1) * 1e6, why: 'ω = 2πf 대신 f를 썼어.' },
          { v: (C / S3), why: '√3으로 한 번 더 나눴어.' },
          { v: C * 3, why: '한 상 값이 아니라 3을 잘못 곱했어.' },
          { v: C * S3, why: '√3을 잘못 곱했어.' },
        ],
        conclusion: 'C = ' + n(Qk * 1000) + ' / (' + (conn === 'D' ? '3 × ' : '') + '2π×' + n(f) + ' × ' + n(V) + '²) ≈ ' + q(C, 'μF', 2),
        steps: [
          '콘덴서 하나의 용량은 ωC × (콘덴서에 걸리는 전압)². 3개를 합치면 전체 Q야.',
          name + ' 결선에서 콘덴서 전압은 ' + (conn === 'D' ? '선간전압 V 그대로라서 Q = 3ωCV².' : 'V/√3이라서 Q = 3ωC(V/√3)² = ωCV².'),
          'ω = 2π×' + n(f) + ' ≈ ' + n(w, 2) + '. C = Q ÷ (' + (conn === 'D' ? '3' : '') + 'ωV²) 를 μF로(×10⁶) 바꾸면 ≈ ' + q(C, 'μF', 2) + '.',
        ],
        check: '같은 Q라면 Y 결선은 Δ보다 정전용량이 3배 필요해. 그래서 콘덴서는 보통 Δ로 달면 유리해.',
        traps: ['kVA → VA(×1000), F → μF(×10⁶) 변환을 놓치지 마.'],
      };
    },
  });

  T({
    id: 'pw1-pfc-reactor',
    concept: 'pw-pfc',
    gen(r) {
      const h = r.pick([3, 5]);
      const Qc = r.pick([90, 180, 225, 450, 900, 1800]);
      const QL = Qc / (h * h);
      if (!F.isNice(QL, 1)) return null;
      return {
        params: { h, Qc },
        text: '전력용 콘덴서 ' + q(Qc, 'kVA') + '에 직렬 리액터를 달아서 제' + h + '고조파에 직렬공진시키려고 해. 이론상 필요한 직렬 리액터 용량은 몇 kVA야?',
        formula: 'nωL = 1/(nωC)  →  ωL = (1/ωC)/n²',
        unit: 'kVA',
        decimals: 1,
        answer: QL,
        distractors: [
          { v: Qc / h, why: '고조파 차수를 제곱하지 않았어. 리액턴스는 n배, 용량 리액턴스는 1/n배라 n²이 생겨.' },
          { v: Qc / (h * h - 1), why: '(n² − 1)로 나눴어. 공진 조건은 ωL = 1/(n²ωC)야.' },
          { v: Qc / (2 * h), why: '2n으로 나눴어.' },
          { v: Qc / (h * h * h), why: 'n을 세 번 곱했어.' },
          { v: (Qc * h) / 100, why: 'n%를 곱했어. 비율은 1/n²이야.' },
        ],
        conclusion: 'Q_L = ' + n(Qc) + ' / ' + h + '² = ' + q(QL, 'kVA', 1),
        steps: [
          '제' + h + '고조파에서 주파수가 ' + h + '배라 리액터의 리액턴스는 ' + h + '배, 콘덴서의 리액턴스는 1/' + h + '배가 돼.',
          '둘이 같아지는 조건: ' + h + 'ωL = 1/(' + h + 'ωC) → ωL = (1/ωC) ÷ ' + h * h + '.',
          '직렬이라 전류가 같으니 용량 비 = 리액턴스 비: ' + n(Qc) + ' ÷ ' + h * h + ' = ' + q(QL, 'kVA', 1) + '.',
        ],
        check: h === 5 ? '5고조파는 1/25 = 4%. 실제로는 여유를 둬 5~6%를 써.' : '3고조파는 1/9 ≈ 11.1%. 실제로는 여유를 둬 13% 정도를 써.',
        traps: ['직렬 리액터는 고조파 억제용, 방전 코일은 잔류전하 방전용이야.'],
      };
    },
  });

  T({
    id: 'pw1-pfc-volt-freq',
    concept: 'pw-pfc',
    gen(r) {
      const Q1 = r.pick([50, 100, 150, 200, 300]);
      const V1 = r.pick([3300, 6600]);
      const x = r.pick([0.8, 0.9, 0.95, 1.1]);
      const [f1, f2] = r.pick([[60, 50], [50, 60], [60, 60]]);
      const V2 = Math.round(V1 * x);
      const Q2 = Q1 * x * x * (f2 / f1);
      return {
        params: { Q1, V1, V2, f1, f2 },
        text: '정격 ' + q(V1, 'V') + '·' + q(f1, 'Hz') + '에서 ' + q(Q1, 'kVA') + '인 전력용 콘덴서를 ' + q(V2, 'V') + '·' + q(f2, 'Hz') + ' 회로에 연결했어. 실제 공급하는 용량은 약 몇 kVA야?',
        formula: 'Qc = 2πfCV²  →  Q ∝ f V²',
        unit: 'kVA',
        decimals: 2,
        answer: Q2,
        distractors: [
          { v: Q1 * x * (f2 / f1), why: '전압을 제곱하지 않았어. 콘덴서 용량은 V²에 비례해.' },
          { v: Q1 * x * x * (f1 / f2), why: '주파수를 거꾸로 넣었어. 주파수가 높을수록 콘덴서 전류가 커.' },
          { v: (Q1 / (x * x)) * (f2 / f1), why: '전압비를 거꾸로 넣었어.' },
          { v: Q1 * x * x, why: f1 === f2 ? '전압비를 한 번 더 확인해.' : '주파수 변화를 빠뜨렸어.' },
          { v: Q1 * x, why: '전압비를 그대로 곱했어. 제곱해야 해.' },
          { v: Q1, why: '콘덴서는 정격과 다른 전압·주파수에서는 용량이 달라져.' },
        ],
        conclusion: 'Q = ' + n(Q1) + ' × (' + n(V2) + '/' + n(V1) + ')² × (' + n(f2) + '/' + n(f1) + ') ≈ ' + q(Q2, 'kVA', 2),
        steps: [
          '콘덴서의 정전용량 C는 그대로야. 바뀌는 건 전압과 주파수.',
          'Q = 2πfCV² 이라서 주파수에 비례하고 전압의 제곱에 비례해.',
          '비율로 곱하면 ' + n(Q1) + ' × ' + n(x * x, 4) + ' × ' + n(f2 / f1, 4) + ' ≈ ' + q(Q2, 'kVA', 2) + '.',
        ],
        check: '전류로 보면 I = 2πfCV라서 ' + n(x * (f2 / f1), 4) + '배, 거기에 전압 ' + n(x, 4) + '배를 곱하면 ' + n(x * x * (f2 / f1), 4) + '배야.',
        traps: ['전압 제곱, 주파수는 1제곱.'],
      };
    },
  });

  T({
    id: 'pw1-pfc-combined',
    concept: 'pw-pfc',
    gen(r) {
      const P1 = r.pick([120, 240, 360, 480]);
      const P2 = r.pick([120, 240, 360, 600]);
      const [a, b] = r.pick([[0.6, 1], [0.6, 0.8], [0.8, 1], [0.8, 0.6], [1, 0.6]]);
      const P = P1 + P2;
      const Q = P1 * TAN[a] + P2 * TAN[b];
      const pf = (P / Math.hypot(P, Q)) * 100;
      return {
        params: { P1, P2, a, b },
        text: '부하 A는 ' + q(P1, 'kW') + '에 역률 ' + n(a) + ', 부하 B는 ' + q(P2, 'kW') + '에 역률 ' + n(b) + '(모두 지상 또는 1)야. 두 부하를 합친 종합 역률은 약 몇 %야?',
        formula: 'cosθ = ΣP / √((ΣP)² + (ΣQ)²)',
        unit: '%',
        decimals: 1,
        answer: pf,
        distractors: [
          { v: ((a + b) / 2) * 100, why: '역률을 단순 평균 냈어. 역률은 그냥 평균 낼 수 없어.' },
          { v: ((a * P1 + b * P2) / P) * 100, why: '유효전력으로 가중평균했어. 유효·무효를 따로 더해야 해.' },
          { v: (P / (P1 / a + P2 / b)) * 100, why: '피상전력의 크기를 그냥 더했어. 위상이 달라서 벡터로 더해야 해.' },
          { v: (Q / Math.hypot(P, Q)) * 100, why: '무효율(sinθ)을 구했어.' },
          { v: (P / (P + Q)) * 100, why: '유효와 무효를 직각이 아니라 그냥 더했어.' },
        ],
        conclusion: '종합 역률 = ' + n(P) + '/√(' + n(P) + '² + ' + n(Q, 1) + '²) ≈ ' + q(pf, '%', 1),
        steps: [
          '무효전력 = P tanθ: A = ' + n(P1 * TAN[a], 1) + ' kvar, B = ' + n(P2 * TAN[b], 1) + ' kvar.',
          '유효끼리, 무효끼리 더해: P = ' + n(P) + ' kW, Q = ' + n(Q, 1) + ' kvar.',
          '피상전력 = √(P² + Q²) = ' + n(Math.hypot(P, Q), 1) + ' kVA → 역률 ≈ ' + q(pf, '%', 1) + '.',
        ],
        check: '종합 역률은 두 역률 ' + n(a) + '과 ' + n(b) + ' 사이에 있어야 해. ' + n(pf, 1) + '%라 맞아.',
        traps: ['합성할 때는 P, Q를 따로 더해. 역률·kVA를 직접 더하면 틀려.'],
      };
    },
  });

  // ═════════ 이론형 ═════════
  S({
    id: 'st-pw1-factor-meaning',
    concepts: ['pw-demand'],
    text: '수용률·부등률·부하율에 대한 설명으로 옳은 것은?',
    choices: [
      { label: '부등률이 클수록 같은 수용가들에 필요한 변압기 용량은 작아진다', why: '정답이야. 변압기 용량 식에서 부등률은 분모에 있어. 최대가 겹치지 않을수록 작은 변압기로 돼.' },
      { label: '부등률은 항상 1보다 작다', why: '개별 최대의 합은 합성 최대 이상이라 부등률은 1 이상이야.' },
      { label: '부하율이 낮을수록 설비를 효율적으로 쓰는 것이다', why: '반대야. 부하율이 높을수록(평균이 최대에 가까울수록) 설비를 고르게 잘 써.' },
      { label: '수용률은 평균전력을 최대전력으로 나눈 값이다', why: '그건 부하율이야. 수용률은 최대수용전력 ÷ 설비용량.' },
    ],
    answer: 0,
    formula: '부등률 = Σ개별최대 / 합성최대 ≥ 1',
    conclusion: '부등률이 클수록 필요한 변압기 용량은 작아져.',
    steps: ['변압기 용량 = Σ(설비 × 수용률) / (부등률 × 역률).', '부등률이 분모에 있으니 클수록 결과가 작아져.'],
    check: '부등률이 1이면 모든 최대가 동시에 생긴다는 뜻이라 가장 큰 변압기가 필요해.',
    traps: ['수용률 = 설비 기준, 부하율 = 시간 평균 기준, 부등률 = 최대끼리 비교.'],
  });

  S({
    id: 'st-pw1-discharge-coil',
    concepts: ['pw-pfc'],
    text: '전력용 콘덴서를 회로에서 분리했을 때 남아 있는 전하를 빨리 없애기 위해 설치하는 것은?',
    choices: [
      { label: '방전 코일', why: '정답이야. 콘덴서 양단에 달아 두면 분리 후 남은 전하를 코일로 흘려 없애.' },
      { label: '직렬 리액터', why: '직렬 리액터는 고조파(주로 제5고조파) 억제와 돌입전류 억제용이야.' },
      { label: '소호 리액터', why: '소호 리액터는 중성점에 달아 지락 아크를 끄는 장치야.' },
      { label: '분로 리액터', why: '분로 리액터는 장거리 선로의 진상 전류(페란티 현상)를 잡는 장치야.' },
    ],
    answer: 0,
    formula: '콘덴서 설비: 방전 코일(잔류전하), 직렬 리액터(고조파)',
    conclusion: '잔류전하는 방전 코일로 없애.',
    steps: ['콘덴서는 전원을 끊어도 전하가 남아 있어 감전·재투입 때 과전압 위험이 있어.', '방전 코일이 그 전하를 빠르게 흘려 보내.'],
    check: '직렬 리액터는 콘덴서와 "직렬", 방전 장치는 콘덴서 단자 사이에 "병렬"로 연결해.',
    traps: ['리액터 이름이 비슷해. 직렬(고조파), 분로(페란티), 소호(지락), 방전 코일(잔류전하).'],
  });
})(globalThis.GISA);
