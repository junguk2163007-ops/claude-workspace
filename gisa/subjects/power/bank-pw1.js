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
          { v: STD[i + 2], why: '필요한 값보다 두 단계나 큰 용량이야. 부등률과 역률로 나눴는지 확인해.' },
          { v: STD[i - 2 >= 0 ? i - 2 : i + 2], why: '계산값과 두 단계 차이 나는 용량이야. 수용률과 역률을 제대로 적용했는지 확인해.' },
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
      if (!F.isNice(Vs, 0) || !F.isNice(V0, 0) || dv >= eps) return null; // 무부하 수전단 전압이 송전단 전압을 넘지 않게
      return {
        params: { Vs, V0, eps },
        text: '송전단 전압이 ' + q(Vs, 'V') + '일 때 전부하에서 전압강하율이 ' + n(eps) + '%야. 부하를 모두 끊고 송전단 전압을 다시 조정했더니 수전단 전압이 ' + q(V0, 'V') + '가 됐어. 전압변동률은 몇 %야?',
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

  // ═════════ 발전 (수력·화력·원자력) ═════════
  T({
    id: 'pw1-gen-total-head',
    concept: 'pw-gen',
    gen(r) {
      const z = r.pick([5, 10, 20, 30, 40]);
      const p = r.pick([98, 196, 294, 490, 980]);
      const v = r.pick([7, 9.8, 14]);
      const hp = p / 9.8;
      const hv = (v * v) / 19.6;
      const H = z + hp + hv;
      return {
        params: { z, p, v },
        text: '수압관의 어느 지점이 기준면보다 ' + q(z, 'm') + ' 높고, 그곳의 수압(게이지)이 ' + q(p, 'kPa') + ', 유속이 ' + q(v, 'm/s') + '야. 이 지점의 총 수두는 몇 m야? (물의 밀도 1000 kg/m³, g = 9.8 m/s²)',
        formula: 'H = z + p/(ρg) + v²/(2g)',
        unit: 'm',
        decimals: 2,
        answer: H,
        distractors: [
          { v: z + hp, why: '속도수두 v²/(2g)를 빠뜨렸어.' },
          { v: z + hp + (v * v) / 9.8, why: '속도수두의 분모 2를 빠뜨렸어.' },
          { v: hp + hv, why: '위치수두(높이 z)를 빠뜨렸어.' },
          { v: z + hv, why: '압력수두 p/(ρg)를 빠뜨렸어.' },
          { v: z + p / 1000 + hv, why: '압력을 m로 바꿀 때 p(Pa)를 ρg = 9800으로 나눠야 해.' },
        ],
        conclusion: '총 수두 = ' + n(z) + ' + ' + n(hp, 2) + ' + ' + n(hv, 2) + ' = ' + q(H, 'm', 2),
        steps: [
          '위치수두는 높이 그대로 ' + n(z) + ' m.',
          '압력수두 = p/(ρg) = ' + n(p * 1000) + ' Pa ÷ (1000 × 9.8) = ' + n(hp, 2) + ' m.',
          '속도수두 = v²/(2g) = ' + n(v) + '² ÷ 19.6 = ' + n(hv, 2) + ' m.',
          '세 가지를 더하면 ' + q(H, 'm', 2) + '.',
        ],
        check: '물기둥 10 m가 약 98 kPa야. ' + n(p) + ' kPa는 약 ' + n(hp, 1) + ' m라서 압력수두가 맞아.',
        traps: ['베르누이: 위치 + 압력 + 속도수두의 합이 일정(손실 무시).'],
      };
    },
  });

  T({
    id: 'pw1-gen-jet',
    concept: 'pw-gen',
    gen(r) {
      const H = r.pick([40, 90, 160, 250, 360, 490]);
      const Cv = r.pick([0.95, 0.96, 0.98]);
      const mode = r.pick(['v', 'H']);
      if (mode === 'v') {
        const v = Cv * Math.sqrt(19.6 * H);
        return {
          params: { mode, H, Cv },
          text: '유효낙차 ' + q(H, 'm') + '인 펠톤 수차의 노즐에서 물이 분출돼. 속도계수가 ' + n(Cv) + '일 때 분출 속도는 약 몇 m/s야? (g = 9.8)',
          formula: 'v = Cv √(2gH)',
          unit: 'm/s',
          decimals: 1,
          answer: v,
          distractors: [
            { v: Math.sqrt(19.6 * H), why: '속도계수를 곱하지 않았어. 그건 손실이 없는 이론 속도야.' },
            { v: Cv * Math.sqrt(9.8 * H), why: '2gH의 2를 빠뜨렸어.' },
            { v: Cv * Cv * Math.sqrt(19.6 * H), why: '속도계수를 두 번 곱했어.' },
            { v: Math.sqrt(19.6 * H) / Cv, why: '속도계수로 나눴어. 실제 속도는 이론값보다 작아.' },
          ],
          conclusion: 'v = ' + n(Cv) + ' × √(2×9.8×' + n(H) + ') ≈ ' + q(v, 'm/s', 1),
          steps: ['위치에너지가 속도에너지로 바뀌면 mgH = ½mv² → v = √(2gH).', '√(2×9.8×' + n(H) + ') = ' + n(Math.sqrt(19.6 * H), 2) + ' m/s.', '속도계수 ' + n(Cv) + '를 곱하면 ≈ ' + q(v, 'm/s', 1) + '.'],
          check: '이론 속도 ' + n(Math.sqrt(19.6 * H), 1) + ' m/s보다 약간 작아야 해. 맞아.',
          traps: ['낙차가 4배가 되면 분출 속도는 2배야.'],
        };
      }
      const v = r.pick([28, 42, 56, 70]);
      const h = (v / Cv) ** 2 / 19.6;
      return {
        params: { mode, v, Cv },
        text: '노즐에서 분출하는 물의 속도가 ' + q(v, 'm/s') + '이고 속도계수가 ' + n(Cv) + '야. 유효낙차는 약 몇 m야? (g = 9.8)',
        formula: 'v = Cv √(2gH)  →  H = (v/Cv)² / (2g)',
        unit: 'm',
        decimals: 1,
        answer: h,
        distractors: [
          { v: (v * v) / 19.6, why: '속도계수를 고려하지 않았어.' },
          { v: (v * Cv) ** 2 / 19.6, why: '속도계수를 곱했어. 이론 속도는 v/Cv야.' },
          { v: (v / Cv) ** 2 / 9.8, why: '분모의 2를 빠뜨렸어.' },
          { v: (v * v) / (19.6 * Cv), why: '속도계수도 제곱해야 해.' },
        ],
        conclusion: 'H = (' + n(v) + '/' + n(Cv) + ')² / 19.6 ≈ ' + q(h, 'm', 1),
        steps: ['분출 속도 v = Cv√(2gH)를 H에 대해 풀어.', '이론 속도 v/Cv = ' + n(v / Cv, 2) + ' m/s.', 'H = ' + n(v / Cv, 2) + '² ÷ 19.6 ≈ ' + q(h, 'm', 1) + '.'],
        check: 'Cv√(2×9.8×' + n(h, 1) + ') ≈ ' + n(Cv * Math.sqrt(19.6 * h), 1) + ' m/s.',
        traps: ['역산할 때 속도계수는 나눈 뒤 제곱해.'],
      };
    },
  });

  T({
    id: 'pw1-gen-inflow',
    concept: 'pw-gen',
    gen(r) {
      const A = r.pick([100, 200, 300, 500, 800, 1000]);
      const R = r.pick([1000, 1200, 1500, 1800, 2000]);
      const k = r.pick([0.5, 0.6, 0.7, 0.8]);
      const Qv = (A * 1e6 * (R / 1000) * k) / (365 * 24 * 3600);
      return {
        params: { A, R, k },
        text: '유역면적 ' + q(A, 'km²') + ', 연간 강수량 ' + q(R, 'mm') + ', 유출계수 ' + n(k) + '인 하천의 연평균 유량은 약 몇 m³/s야? (1년 = 365일)',
        formula: 'Q = 유역면적 × 강수량 × 유출계수 / (365×24×3600)',
        unit: 'm³/s',
        decimals: 2,
        answer: Qv,
        distractors: [
          { v: Qv / k, why: '유출계수를 곱하지 않았어. 비가 전부 강으로 흘러가진 않아.' },
          { v: Qv * 24, why: '하루를 24시간으로 바꾸지 않았어(초 환산 빠짐).' },
          { v: (A * 1e6 * (R / 1000) * k) / (365 * 24 * 60), why: '분 단위로 나눴어. 초 단위(×60)로 바꿔야 해.' },
          { v: (A * 1e3 * (R / 1000) * k) / (365 * 24 * 3600), why: '1 km² = 10⁶ m²인데 10³으로 바꿨어.' },
          { v: Qv * k, why: '유출계수를 두 번 곱했어.' },
        ],
        conclusion: 'Q = ' + n(A) + '×10⁶ × ' + n(R / 1000) + ' × ' + n(k) + ' / 31,536,000 ≈ ' + q(Qv, 'm³/s', 2),
        steps: [
          '단위를 m로 통일해: 면적 ' + n(A) + ' km² = ' + n(A) + '×10⁶ m², 강수량 ' + n(R) + ' mm = ' + n(R / 1000) + ' m.',
          '1년 동안 강으로 흘러드는 물 = 면적 × 강수량 × 유출계수 = ' + n(A * (R / 1000) * k, 1) + '×10⁶ m³.',
          '1년 = 365×24×3600 = 31,536,000초로 나누면 ≈ ' + q(Qv, 'm³/s', 2) + '.',
        ],
        check: '유역 100 km², 강수 1 m, 유출계수 1이면 약 3.17 m³/s. 비례로 따지면 ' + n((A / 100) * (R / 1000) * k * 3.171, 1) + ' m³/s 정도야.',
        traps: ['단위(km², mm, 초)를 하나씩 확인해.'],
      };
    },
  });

  T({
    id: 'pw1-gen-pump-energy',
    concept: 'pw-gen',
    gen(r) {
      const V = r.pick([18000, 36000, 72000, 180000, 360000]);
      const H = r.pick([100, 150, 200, 300, 450]);
      const eta = r.pick([0.7, 0.75, 0.8, 0.84]);
      const W = (9.8 * V * H) / 3600 / eta;
      return {
        params: { V, H, eta },
        text: '양수 발전소에서 물 ' + q(V, 'm³') + '를 양정 ' + q(H, 'm') + '만큼 끌어올리려고 해. 펌프와 전동기의 종합 효율이 ' + n(eta * 100) + '%일 때 필요한 전력량은 약 몇 kWh야? (g = 9.8)',
        formula: 'W = 9.8 V H / (3600 η)  [kWh]',
        unit: 'kWh',
        decimals: 0,
        answer: W,
        distractors: [
          { v: (9.8 * V * H * eta) / 3600, why: '효율을 곱했어. 끌어올릴 때는 손실만큼 더 써야 해서 나눠.' },
          { v: (9.8 * V * H) / 3600, why: '효율을 빠뜨렸어.' },
          { v: (V * H) / 3600 / eta, why: '9.8을 빠뜨렸어.' },
          { v: (9.8 * V * H) / 60 / eta, why: '1시간 = 3600초야.' },
        ],
        conclusion: 'W = 9.8 × ' + n(V) + ' × ' + n(H) + ' / (3600 × ' + n(eta) + ') ≈ ' + q(W, 'kWh', 0),
        steps: [
          '물 ' + n(V) + ' m³ = ' + n(V) + ' t. 끌어올리는 에너지(위치에너지) = mgH = 1000V × 9.8 × H [J] = 9.8VH [kJ].',
          '1 kWh = 3600 kJ이므로 ' + n(9.8 * V * H, 0) + ' ÷ 3600 = ' + n((9.8 * V * H) / 3600, 0) + ' kWh.',
          '펌프 손실까지 채우려면 효율로 나눠: ÷ ' + n(eta) + ' ≈ ' + q(W, 'kWh', 0) + '.',
        ],
        check: '필요 전력량은 이론값 ' + n((9.8 * V * H) / 3600, 0) + ' kWh보다 커야 해. 맞아.',
        traps: ['발전은 효율을 곱하고, 양수(펌프)는 효율로 나눠.'],
      };
    },
  });

  T({
    id: 'pw1-gen-pumped-cycle',
    concept: 'pw-gen',
    gen(r) {
      const H = r.pick([100, 200, 300, 400, 500]);
      const h = r.pick([2, 3, 4, 5]) * (H / 100);
      const ep = r.pick([80, 85, 90]);
      const eg = r.pick([80, 85, 90]);
      const eff = (((H - h) / (H + h)) * ep * eg) / 100;
      return {
        params: { H, h, ep, eg },
        text: '양수 발전소의 상·하 저수지 수위차가 ' + q(H, 'm') + '이고, 양수할 때와 발전할 때 손실수두가 각각 ' + q(h, 'm') + '야. 펌프(전동기 포함) 효율 ' + n(ep) + '%, 수차(발전기 포함) 효율 ' + n(eg) + '%일 때 양수 전력량에 대한 발전 전력량의 비율은 약 몇 %야?',
        formula: 'η = (H − h)/(H + h) × η_펌프 × η_발전',
        unit: '%',
        decimals: 1,
        answer: eff,
        distractors: [
          { v: (ep * eg) / 100, why: '손실수두를 빠뜨렸어. 올릴 때는 더 높게, 내릴 때는 낮게 느껴.' },
          { v: (((H - h) / H) * ep * eg) / 100, why: '양수할 때 손실수두(H + h)를 반영하지 않았어.' },
          { v: (((H + h) / (H - h)) * ep * eg) / 100, why: '양정과 낙차를 뒤집었어.' },
          { v: ((H - h) / (H + h)) * 100, why: '기기 효율을 곱하지 않았어.' },
          { v: (ep + eg) / 2, why: '효율을 평균 냈어. 직렬 과정의 효율은 곱해.' },
        ],
        conclusion: 'η = (' + n(H - h) + '/' + n(H + h) + ') × ' + n(ep / 100) + ' × ' + n(eg / 100) + ' ≈ ' + q(eff, '%', 1),
        steps: [
          '펌프는 수위차에 손실을 더한 ' + n(H + h) + ' m만큼 올려야 하고, 발전은 손실을 뺀 ' + n(H - h) + ' m의 낙차만 써.',
          '양수 전력량 ∝ (H + h)/η_펌프, 발전 전력량 ∝ (H − h) × η_발전.',
          '비율 = (H − h)/(H + h) × η_펌프 × η_발전 ≈ ' + q(eff, '%', 1) + '.',
        ],
        check: '양수 발전 종합 효율은 보통 70%대 안팎이고 100%를 넘을 수 없어. ' + n(eff, 1) + '%는 그럴듯해.',
        traps: ['양정 = H + h, 유효낙차 = H − h.'],
      };
    },
  });

  T({
    id: 'pw1-gen-flow-reverse',
    concept: 'pw-gen',
    gen(r) {
      const P = r.pick([1000, 2000, 5000, 10000, 20000]);
      const H = r.pick([20, 50, 80, 100, 150]);
      const et = r.pick([0.85, 0.88, 0.9]);
      const eg = r.pick([0.95, 0.96, 0.98]);
      const Qv = P / (9.8 * H * et * eg);
      return {
        params: { P, H, et, eg },
        text: '유효낙차 ' + q(H, 'm') + ', 수차 효율 ' + n(et * 100) + '%, 발전기 효율 ' + n(eg * 100) + '%인 수력 발전소에서 ' + q(P, 'kW') + '를 내려면 사용 유량은 약 몇 m³/s야?',
        formula: 'P = 9.8 Q H η_t η_g  →  Q = P/(9.8 H η_t η_g)',
        unit: 'm³/s',
        decimals: 2,
        answer: Qv,
        distractors: [
          { v: (P * et * eg) / (9.8 * H), why: '효율을 곱했어. 필요한 유량은 손실만큼 더 많아야 해서 효율로 나눠.' },
          { v: P / (9.8 * H), why: '효율을 빠뜨렸어.' },
          { v: P / (9.8 * H * et), why: '발전기 효율을 빠뜨렸어.' },
          { v: P / (H * et * eg), why: '9.8을 빠뜨렸어.' },
        ],
        conclusion: 'Q = ' + n(P) + ' / (9.8 × ' + n(H) + ' × ' + n(et) + ' × ' + n(eg) + ') ≈ ' + q(Qv, 'm³/s', 2),
        steps: ['발전 출력 P = 9.8QHη_tη_g [kW]. 종합 효율 = ' + n(et) + ' × ' + n(eg) + ' = ' + n(et * eg, 4) + '.', 'Q에 대해 풀면 Q = P ÷ (9.8 × H × η).', 'Q = ' + n(P) + ' ÷ ' + n(9.8 * H * et * eg, 2) + ' ≈ ' + q(Qv, 'm³/s', 2) + '.'],
        check: '9.8 × ' + n(Qv, 2) + ' × ' + n(H) + ' × ' + n(et * eg, 4) + ' ≈ ' + n(9.8 * Qv * H * et * eg, 0) + ' kW.',
        traps: ['종합 효율은 수차 효율 × 발전기 효율.'],
      };
    },
  });

  T({
    id: 'pw1-gen-annual-energy',
    concept: 'pw-gen',
    gen(r) {
      const Qv = r.pick([10, 20, 30, 40, 50]);
      const H = r.pick([30, 50, 80, 100]);
      const eta = r.pick([0.8, 0.85, 0.9]);
      const cf = r.pick([40, 50, 60, 70]);
      const W = (9.8 * Qv * H * eta * 8760 * (cf / 100)) / 1000;
      return {
        params: { Qv, H, eta, cf },
        text: '최대 사용 유량 ' + q(Qv, 'm³/s') + ', 유효낙차 ' + q(H, 'm') + ', 종합 효율 ' + n(eta * 100) + '%인 수력 발전소의 연간 설비이용률이 ' + n(cf) + '%야. 1년 발전 전력량은 약 몇 MWh야?',
        formula: 'P = 9.8QHη [kW],  W = P × 8760 × 이용률',
        unit: 'MWh',
        decimals: 0,
        answer: W,
        distractors: [
          { v: W / (cf / 100), why: '이용률을 곱하지 않았어. 1년 내내 최대 출력을 낸 게 아니야.' },
          { v: W / eta, why: '효율을 빠뜨렸어.' },
          { v: (W * 24) / 8760, why: '하루치(24시간)만 계산했어.' },
          { v: W / 9.8, why: '9.8을 빠뜨렸어.' },
          { v: W * 1000, why: 'kWh를 MWh로 바꿀 때 1000으로 나눠야 해.' },
        ],
        conclusion: 'W = 9.8×' + n(Qv) + '×' + n(H) + '×' + n(eta) + ' kW × 8760 × ' + n(cf / 100) + ' ≈ ' + q(W, 'MWh', 0),
        steps: [
          '최대 출력 = 9.8 × ' + n(Qv) + ' × ' + n(H) + ' × ' + n(eta) + ' = ' + n(9.8 * Qv * H * eta, 1) + ' kW.',
          '설비이용률은 평균 출력 ÷ 최대 출력이니 평균 = ' + n(9.8 * Qv * H * eta * (cf / 100), 1) + ' kW.',
          '1년 8760시간을 곱하고 MWh로(÷1000) 바꾸면 ≈ ' + q(W, 'MWh', 0) + '.',
        ],
        check: '이용률 100%였다면 ' + n((9.8 * Qv * H * eta * 8760) / 1000, 0) + ' MWh. 거기의 ' + n(cf) + '%가 답이야.',
        traps: ['1년 = 8760시간.'],
      };
    },
  });

  T({
    id: 'pw1-gen-fuel',
    concept: 'pw-gen',
    gen(r) {
      const P = r.pick([100, 200, 300, 500]);
      const t = r.pick([10, 24, 100]);
      const Hf = r.pick([5000, 5500, 6000, 6500]);
      const eta = r.pick([34, 36, 38, 40]);
      const m = (860 * P * t) / (Hf * (eta / 100));
      return {
        params: { P, t, Hf, eta },
        text: '출력 ' + q(P, 'MW') + '인 화력 발전소를 ' + q(t, 'h') + ' 동안 전출력으로 운전해. 발열량 ' + q(Hf, 'kcal/kg') + ', 발전소 열효율 ' + n(eta) + '%일 때 연료는 약 몇 t 필요해?',
        formula: 'm[kg] = 860 W[kWh] / (H η)',
        unit: 't',
        decimals: 1,
        answer: m,
        distractors: [
          { v: (860 * P * t) / Hf, why: '열효율을 빠뜨렸어. 손실만큼 연료가 더 필요해.' },
          { v: (860 * P * t * (eta / 100)) / Hf, why: '효율을 곱했어. 연료량은 효율로 나눠.' },
          { v: (P * t) / (Hf * (eta / 100)), why: '860을 빠뜨렸어. kWh를 kcal로 바꿔야 해.' },
          { v: m / t, why: '운전 시간을 곱하지 않았어(1시간분).' },
          { v: m * 1000, why: 'kg 값을 t으로 바꾸지 않았어.' },
        ],
        conclusion: 'm = 860 × ' + n(P * 1000 * t) + ' / (' + n(Hf) + ' × ' + n(eta / 100) + ') kg ≈ ' + q(m, 't', 1),
        steps: [
          '발전 전력량 = ' + n(P) + ' MW × ' + n(t) + ' h = ' + n(P * 1000 * t) + ' kWh.',
          '필요한 열량 = 860 × 전력량 ÷ 효율, 연료량 = 열량 ÷ 발열량.',
          '계산하면 ' + n((860 * P * 1000 * t) / (Hf * (eta / 100)), 0) + ' kg = ' + q(m, 't', 1) + '.',
        ],
        check: n(m, 1) + ' t × ' + n(Hf) + ' × ' + n(eta / 100) + ' ÷ 860 ≈ ' + n((m * 1000 * Hf * (eta / 100)) / 860, 0) + ' kWh.',
        traps: ['MW → kW(×1000), kg → t(÷1000) 변환을 챙겨.'],
      };
    },
  });

  T({
    id: 'pw1-gen-unit-fuel',
    concept: 'pw-gen',
    gen(r) {
      const eb = r.pick([85, 88, 90]);
      const et = r.pick([40, 42, 45]);
      const eg = r.pick([98, 99]);
      const Hf = r.pick([5500, 6000, 6500]);
      const eta = (eb / 100) * (et / 100) * (eg / 100);
      const b = 860 / (Hf * eta);
      return {
        params: { eb, et, eg, Hf },
        text: '보일러 효율 ' + n(eb) + '%, 터빈 사이클 효율 ' + n(et) + '%, 발전기 효율 ' + n(eg) + '%인 화력 발전소에서 발열량 ' + q(Hf, 'kcal/kg') + '인 연료를 써. 1 kWh를 발전하는 데 드는 연료는 약 몇 kg이야? (소내 소비 무시)',
        formula: 'η = η_b η_t η_g,  연료소비율 = 860/(H η)',
        unit: 'kg/kWh',
        decimals: 3,
        answer: b,
        distractors: [
          { v: 860 / Hf, why: '효율을 무시했어. 그건 손실이 전혀 없을 때의 값이야.' },
          { v: 860 / (Hf * (et / 100)), why: '터빈 효율만 썼어. 세 효율을 모두 곱해.' },
          { v: (860 * eta) / Hf, why: '효율을 곱했어. 연료는 효율로 나눠.' },
          { v: 860 / (Hf * (eb / 100) * (eg / 100)), why: '터빈 사이클 효율을 빠뜨렸어. 가장 큰 손실이야.' },
          { v: Hf / (860 / eta), why: '분자·분모를 뒤집었어.' },
        ],
        conclusion: '860 / (' + n(Hf) + ' × ' + n(eta, 4) + ') ≈ ' + q(b, 'kg/kWh', 3),
        steps: [
          '연료의 열이 보일러 → 터빈 → 발전기를 차례로 지나므로 효율을 곱해: ' + n(eb / 100) + ' × ' + n(et / 100) + ' × ' + n(eg / 100) + ' = ' + n(eta, 4) + '.',
          '1 kWh = 860 kcal의 전기를 얻으려면 연료 열은 860 ÷ η = ' + n(860 / eta, 1) + ' kcal 필요해(열소비율).',
          '연료량 = ' + n(860 / eta, 1) + ' ÷ ' + n(Hf) + ' ≈ ' + q(b, 'kg/kWh', 3) + '.',
        ],
        check: '석탄 화력은 보통 0.3~0.5 kg/kWh 정도야. ' + n(b, 3) + '은 그 범위야.',
        traps: ['효율은 덧셈이 아니라 곱셈.'],
      };
    },
  });

  T({
    id: 'pw1-gen-nuclear',
    concept: 'pw-gen',
    gen(r) {
      const m = r.pick([1, 2, 3, 4, 5, 10]);
      const eta = r.pick([30, 32, 33, 40]);
      const W = m * 2.5e7 * (eta / 100);
      return {
        params: { m, eta },
        text: '원자로에서 핵분열로 질량이 ' + q(m, 'g') + ' 줄었어. 나온 에너지의 ' + n(eta) + '%가 전기로 바뀐다면 발전 전력량은 몇 kWh야? (빛의 속도 3×10⁸ m/s)',
        formula: 'E = mc² [J],  1 kWh = 3.6×10⁶ J',
        unit: 'kWh',
        decimals: 0,
        answer: W,
        distractors: [
          { v: m * 2.5e7, why: '전기로 바뀌는 비율(효율)을 빠뜨렸어.' },
          { v: W * 1000, why: 'g을 kg으로 바꾸지 않았어.' },
          { v: W * 3.6, why: '3.6×10⁶ 이 아니라 10⁶ 으로 나눴어.' },
          { v: W / 2, why: 'mc²에 ½을 붙였어. 질량-에너지식에는 ½이 없어.' },
          { v: W * 3600, why: 'J를 kWh로 바꿀 때 3600초를 빠뜨렸어.' },
        ],
        conclusion: 'W = ' + n(m) + '×10⁻³ × (3×10⁸)² / 3.6×10⁶ × ' + n(eta / 100) + ' = ' + q(W, 'kWh', 0),
        steps: [
          '줄어든 질량이 에너지로 바뀌어: E = mc². m은 kg으로 = ' + n(m) + '×10⁻³ kg.',
          'E = ' + n(m) + '×10⁻³ × 9×10¹⁶ = ' + n(m * 9) + '×10¹³ J.',
          'kWh로 바꾸면(÷3.6×10⁶) ' + n(m * 2.5e7) + ' kWh, 효율 ' + n(eta) + '%를 곱해 ' + q(W, 'kWh', 0) + '.',
        ],
        check: '질량 1 g은 약 2500만 kWh(효율 반영 전). ' + n(m) + ' g이면 그 ' + n(m) + '배야.',
        traps: ['g → kg, J → kWh 두 번 바꿔.'],
      };
    },
  });

  T({
    id: 'pw1-gen-specific-speed',
    concept: 'pw-gen',
    gen(r) {
      const N = r.pick([120, 150, 180, 200, 300, 360, 400, 500, 600]);
      const P = r.pick([400, 900, 1600, 2500, 6400, 10000]);
      const H = r.pick([16, 81, 256]);
      const Ns = (N * Math.sqrt(P)) / Math.pow(H, 1.25);
      if (Ns < 20 || Ns > 400 || !F.isNice(Ns, 2)) return null;
      return {
        params: { N, P, H },
        text: '정격 회전수 ' + q(N, 'rpm') + ', 유효낙차 ' + q(H, 'm') + ', 러너 1개의 출력 ' + q(P, 'kW') + '인 수차의 특유속도(비속도)는 몇 m·kW야?',
        formula: 'Ns = N √P / H^(5/4)',
        unit: '',
        decimals: 2,
        answer: Ns,
        distractors: [
          { v: (N * Math.sqrt(P)) / H, why: 'H의 지수가 1이 아니라 5/4야.' },
          { v: (N * Math.sqrt(P)) / Math.pow(H, 1.5), why: 'H의 지수는 3/2가 아니라 5/4야.' },
          { v: (N * P) / Math.pow(H, 1.25), why: '출력에 제곱근을 씌우지 않았어.' },
          { v: (N * Math.sqrt(P)) / Math.sqrt(H), why: 'H에 제곱근을 씌웠어. H^(5/4) = H × H^(1/4).' },
        ],
        conclusion: 'Ns = ' + n(N) + ' × √' + n(P) + ' / ' + n(H) + '^(5/4) = ' + q(Ns, '', 2),
        steps: ['√P = √' + n(P) + ' = ' + n(Math.sqrt(P)) + '.', 'H^(5/4) = H × ⁴√H = ' + n(H) + ' × ' + n(Math.pow(H, 0.25)) + ' = ' + n(Math.pow(H, 1.25)) + '.', 'Ns = ' + n(N) + ' × ' + n(Math.sqrt(P)) + ' ÷ ' + n(Math.pow(H, 1.25)) + ' = ' + q(Ns, '', 2) + '.'],
        check: '거꾸로: N = Ns·H^(5/4)/√P = ' + n((Ns * Math.pow(H, 1.25)) / Math.sqrt(P), 1) + ' rpm.',
        traps: ['특유속도가 큰 수차(프로펠러)는 저낙차용, 작은 수차(펠톤)는 고낙차용.'],
      };
    },
  });

  T({
    id: 'pw1-gen-head-change',
    concept: 'pw-gen',
    gen(r) {
      const [H1, H2] = r.pick([[100, 81], [100, 121], [100, 64], [100, 144], [64, 100]]);
      const x = Math.sqrt(H2 / H1);
      const what = r.pick(['P', 'N', 'Q']);
      const NAME = { P: [['출력', '이', '은'], 'kW', [1000, 5000, 10000, 20000], 3], N: [['회전수', '가', '는'], 'rpm', [180, 300, 360, 600], 1], Q: [['유량', '이', '은'], 'm³/s', [20, 50, 80, 100], 1] };
      const [[nm, iga, eun], unit, set, pow] = NAME[what];
      const a = r.pick(set);
      const ans = a * Math.pow(x, pow);
      if (!F.isNice(ans, 2)) return null;
      const lawTxt = what === 'P' ? 'P ∝ H^(3/2)' : (what === 'N' ? 'N' : 'Q') + ' ∝ √H';
      return {
        params: { H1, H2, a, what },
        text: '유효낙차 ' + q(H1, 'm') + '에서 ' + nm + iga + ' ' + q(a, unit) + '인 수차가 있어. 낙차가 ' + q(H2, 'm') + '로 바뀌고 안내날개 개도와 효율이 같다면 바뀐 ' + nm + eun + ' 몇 ' + unit + '일까?',
        formula: 'Q ∝ √H,  N ∝ √H,  P ∝ H^(3/2)',
        unit,
        decimals: 2,
        answer: ans,
        distractors: [
          { v: (a * H2) / H1, why: '낙차에 정비례한다고 봤어. ' + lawTxt + '야.' },
          { v: a * Math.pow(x, what === 'P' ? 1 : 3), why: what === 'P' ? '출력은 유량 × 낙차라 √H × H = H^(3/2)야.' : nm + eun + ' √H에 비례해. 3/2승은 출력이야.' },
          { v: a * Math.pow(H2 / H1, 2), why: '낙차비를 제곱했어.' },
          { v: a / Math.pow(x, pow), why: '비율을 뒤집었어.' },
        ],
        conclusion: n(a) + ' × (' + n(H2) + '/' + n(H1) + ')^(' + (what === 'P' ? '3/2' : '1/2') + ') = ' + q(ans, unit, 2),
        steps: [
          '수차는 낙차가 바뀌면 물의 속도가 √H에 비례해 바뀌어. 그래서 유량과 회전수도 √H에 비례해.',
          '출력은 9.8QHη라 √H × H = H^(3/2)에 비례해. 여기서는 ' + lawTxt + '.',
          '√(' + n(H2) + '/' + n(H1) + ') = ' + n(x, 4) + ' → ' + n(a) + ' × ' + n(Math.pow(x, pow), 4) + ' = ' + q(ans, unit, 2) + '.',
        ],
        check: '낙차가 ' + (H2 > H1 ? '늘었으니 값도 커져야' : '줄었으니 값도 작아져야') + ' 해. ' + n(a) + ' → ' + n(ans, 2) + '.',
        traps: ['회전수·유량은 1/2승, 출력은 3/2승.'],
      };
    },
  });

  // ═════════ 중성점 접지 ═════════
  T({
    id: 'pw1-neutral-residual',
    concept: 'pw-neutral',
    gen(r) {
      const Vk = r.pick([6.6, 22, 33, 66]);
      const set = [0.4, 0.5, 0.6, 0.8, 1];
      const Ca = r.pick(set);
      const Cb = r.pick(set);
      const Cc = r.pick(set);
      if (Ca === Cb && Cb === Cc) return null;
      const num = Math.sqrt(Ca * (Ca - Cb) + Cb * (Cb - Cc) + Cc * (Cc - Ca));
      const tot = Ca + Cb + Cc;
      const E = (Vk * 1000) / S3;
      const En = (num / tot) * E;
      return {
        params: { Vk, Ca, Cb, Cc },
        text: '선간전압 ' + q(Vk, 'kV') + '인 중성점 비접지 3상 선로의 각 선 대지 정전용량이 a ' + q(Ca, 'μF') + ', b ' + q(Cb, 'μF') + ', c ' + q(Cc, 'μF') + '야. 중성점 잔류전압의 크기는 약 몇 V야? (전원은 평형)',
        formula: 'En = √(Ca(Ca−Cb) + Cb(Cb−Cc) + Cc(Cc−Ca)) / (Ca+Cb+Cc) × V/√3',
        unit: 'V',
        decimals: 1,
        answer: En,
        distractors: [
          { v: (num / tot) * Vk * 1000, why: '상전압 V/√3이 아니라 선간전압을 곱했어.' },
          { v: ((num * num) / (tot * tot)) * E, why: '분자에 제곱근을 씌우지 않았어.' },
          { v: ((Math.max(Ca, Cb, Cc) - Math.min(Ca, Cb, Cc)) / tot) * E, why: '최대와 최소의 차만 썼어. 세 선을 벡터로 합쳐야 해.' },
          { v: (num / (tot / 3)) * E, why: '분모는 세 정전용량의 합이야. 평균이 아니야.' },
          { v: (num / tot) * (E / S3), why: '√3으로 두 번 나눴어.' },
        ],
        conclusion: 'En = ' + n(num, 4) + ' / ' + n(tot) + ' × ' + n(E, 1) + ' ≈ ' + q(En, 'V', 1),
        steps: [
          '세 선의 정전용량이 다르면 중성점이 0 V에서 벗어나. 그 전압이 잔류전압이야.',
          '루트 안: Ca(Ca−Cb) + Cb(Cb−Cc) + Cc(Cc−Ca) = ' + n(num * num, 4) + ' → 제곱근 ' + n(num, 4) + '.',
          '상전압 = ' + n(Vk * 1000) + '/√3 ≈ ' + n(E, 1) + ' V, 합 ' + n(tot) + ' μF로 나눠 곱하면 ≈ ' + q(En, 'V', 1) + '.',
        ],
        check: '세 정전용량이 같으면 루트 안이 0이 돼서 잔류전압이 없어. 그래서 연가를 해.',
        traps: ['μF 단위는 분자·분모에서 지워져서 그대로 넣어도 돼.'],
      };
    },
  });

  T({
    id: 'pw1-neutral-petersen-tr',
    concept: 'pw-neutral',
    gen(r) {
      const C = r.pick([0.5, 1, 1.5, 2, 3]);
      const Xt = r.pick([30, 45, 60, 90, 120]);
      const f = 60;
      const w = 2 * PI * f;
      const Xc = 1 / (3 * w * C * 1e-6);
      const XL = Xc - Xt / 3;
      if (XL <= Xt / 3) return null;
      return {
        params: { C, Xt, f },
        text: '1선당 대지 정전용량 ' + q(C, 'μF') + '인 3상 선로(' + n(f) + ' Hz)의 중성점에 소호리액터를 달아. 변압기 1상의 리액턴스 ' + q(Xt, 'Ω') + '까지 고려하면 완전 공진하는 소호리액터의 리액턴스는 약 몇 Ω이야?',
        formula: 'ωL = 1/(3ωC) − x_t/3',
        unit: 'Ω',
        decimals: 1,
        answer: XL,
        distractors: [
          { v: Xc, why: '변압기 리액턴스를 빼지 않았어.' },
          { v: Xc - Xt, why: '변압기 리액턴스는 세 상이 병렬이라 x_t/3만 빼야 해.' },
          { v: Xc + Xt / 3, why: '더했어. 리액터에 필요한 값은 그만큼 줄어.' },
          { v: 3 * Xc - Xt / 3, why: '3C를 쓰지 않고 1/(ωC)에서 시작했어.' },
          { v: Xc / 3 - Xt / 3, why: '3으로 한 번 더 나눴어.' },
        ],
        conclusion: 'ωL = 1/(3×' + n(w, 1) + '×' + n(C) + '×10⁻⁶) − ' + n(Xt) + '/3 ≈ ' + q(XL, 'Ω', 1),
        steps: [
          'ω = 2π × ' + n(f) + ' ≈ ' + n(w, 2) + '. 세 선 정전용량을 합친 용량 리액턴스 1/(3ωC) ≈ ' + n(Xc, 1) + ' Ω.',
          '지락전류는 리액터를 거쳐 변압기 권선 세 개를 병렬로 지나. 그래서 직렬로 x_t/3 = ' + n(Xt / 3, 1) + ' Ω이 이미 있어.',
          '공진하려면 ωL + x_t/3 = 1/(3ωC) → ωL = ' + n(Xc, 1) + ' − ' + n(Xt / 3, 1) + ' ≈ ' + q(XL, 'Ω', 1) + '.',
        ],
        check: n(XL, 1) + ' + ' + n(Xt / 3, 1) + ' = ' + n(Xc, 1) + ' Ω = 1/(3ωC). 딱 공진이야.',
        traps: ['변압기 리액턴스는 3으로 나눠서 빼.'],
      };
    },
  });

  T({
    id: 'pw1-neutral-compensation',
    concept: 'pw-neutral',
    gen(r) {
      const i = r.pick([0.5, 0.8, 1, 1.2, 1.5]);
      const L = r.pick([40, 50, 80, 100, 150]);
      const Pc = r.pick([5, 8, 10, 12, 15, 20]);
      const Ic = i * L;
      const IL = (Ic * (100 + Pc)) / 100;
      if (!F.isNice(IL, 1)) return null;
      return {
        params: { i, L, IL },
        text: '소호리액터 접지 선로의 길이가 ' + q(L, 'km') + '이고, 대지 충전전류(세 선 합)는 1 km당 ' + q(i, 'A') + '야. 소호리액터의 탭 전류가 ' + q(IL, 'A') + '일 때 합조도는 몇 %야?',
        formula: '합조도 P = (I_L − I_C)/I_C × 100',
        unit: '%',
        decimals: 1,
        answer: Pc,
        distractors: [
          { v: ((IL - Ic) / IL) * 100, why: '탭 전류로 나눴어. 기준(분모)은 대지 충전전류 I_C야.' },
          { v: (IL / Ic) * 100, why: '1을 빼지 않았어.' },
          { v: IL - Ic, why: '전류 차이(A)를 답했어. %로 바꾸려면 I_C로 나눠.' },
          { v: (Ic / IL) * 100, why: '비율을 뒤집었어.' },
        ],
        conclusion: 'I_C = ' + n(Ic) + ' A → P = (' + n(IL) + ' − ' + n(Ic) + ')/' + n(Ic) + ' × 100 = ' + q(Pc, '%', 1),
        steps: [
          '전대지 충전전류 I_C = 1 km당 전류 × 길이 = ' + n(i) + ' × ' + n(L) + ' = ' + n(Ic) + ' A.',
          '리액터 전류 I_L = ' + n(IL) + ' A가 I_C보다 ' + n(IL - Ic, 2) + ' A 커(과보상).',
          '합조도 = ' + n(IL - Ic, 2) + ' ÷ ' + n(Ic) + ' × 100 = ' + q(Pc, '%', 1) + '.',
        ],
        check: n(Ic) + ' × ' + n(1 + Pc / 100) + ' = ' + n(IL) + ' A.',
        traps: ['합조도가 +면 과보상, 0이면 완전 공진, −면 부족보상. 보통 직렬공진을 피하려고 과보상을 써.'],
      };
    },
  });

  T({
    id: 'pw1-neutral-overcomp-l',
    concept: 'pw-neutral',
    gen(r) {
      const C = r.pick([0.5, 1, 2, 3, 4]);
      const Pc = r.pick([5, 8, 10, 15, 20, 25]);
      const f = r.pick([50, 60]);
      const w = 2 * PI * f;
      const L0 = 1 / (3 * w * w * C * 1e-6);
      const L = L0 / (1 + Pc / 100);
      return {
        params: { C, Pc, f },
        text: '1선당 대지 정전용량 ' + q(C, 'μF') + ', ' + n(f) + ' Hz인 3상 선로에 합조도 +' + n(Pc) + '%(과보상)가 되도록 소호리액터를 정하려고 해. 인덕턴스는 약 몇 H야?',
        formula: 'I_L = (1 + P) I_C  →  L = 1/(3ω²C(1 + P))',
        unit: 'H',
        decimals: 3,
        answer: L,
        distractors: [
          { v: L0, why: '완전 공진(합조도 0)일 때 값이야. 과보상은 리액터 전류를 더 크게 해.' },
          { v: L0 * (1 + Pc / 100), why: '인덕턴스를 키웠어. 전류를 키우려면 L은 작아져야 해.' },
          { v: (3 * L0) / (1 + Pc / 100), why: '3C를 쓰지 않았어.' },
          { v: 1 / (3 * w * C * 1e-6 * (1 + Pc / 100)), why: '리액턴스(Ω)를 답했어. ω로 한 번 더 나눠야 H야.' },
        ],
        conclusion: 'L = 1/(3 × ' + n(w, 1) + '² × ' + n(C) + '×10⁻⁶ × ' + n(1 + Pc / 100) + ') ≈ ' + q(L, 'H', 3),
        steps: [
          '완전 공진이면 ωL₀ = 1/(3ωC) → L₀ = ' + n(L0, 3) + ' H.',
          '리액터 전류는 E/(ωL)이라 L에 반비례해. 전류를 ' + n(1 + Pc / 100) + '배로 하려면 L = L₀ ÷ ' + n(1 + Pc / 100) + '.',
          'L = ' + n(L0, 3) + ' ÷ ' + n(1 + Pc / 100) + ' ≈ ' + q(L, 'H', 3) + '.',
        ],
        check: '과보상은 공진값보다 작은 L. ' + n(L, 3) + ' < ' + n(L0, 3) + ' H.',
        traps: ['합조도 +는 리액터 전류가 더 큰 쪽(L이 더 작은 쪽)이야.'],
      };
    },
  });

  T({
    id: 'pw1-neutral-resistance',
    concept: 'pw-neutral',
    gen(r) {
      const Vk = r.pick([6.6, 22, 33, 66]);
      const I = r.pick([100, 200, 300, 400, 600]);
      const Rn = r.pick([20, 40, 100, 200, 400]);
      const mode = r.pick(['R', 'I']);
      const E = (Vk * 1000) / S3;
      const ans = mode === 'R' ? E / I : E / Rn;
      const other = mode === 'R' ? I : Rn;
      return {
        params: { Vk, I, Rn, mode },
        text:
          '선간전압 ' + q(Vk, 'kV') + '인 3상 선로의 중성점을 저항 접지해. 선로 임피던스와 대지 정전용량은 무시할 때, ' +
          (mode === 'R' ? '1선 지락전류를 ' + q(I, 'A') + '로 제한하려면 접지저항은 약 몇 Ω이어야 해?' : '접지저항이 ' + q(Rn, 'Ω') + '이면 1선 완전 지락전류는 약 몇 A야?'),
        formula: 'Ig = E/R = V/(√3 R)',
        unit: mode === 'R' ? 'Ω' : 'A',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: (Vk * 1000) / other, why: '선간전압을 썼어. 지락점과 중성점 사이에는 상전압 V/√3이 걸려.' },
          { v: (S3 * Vk * 1000) / other, why: '√3을 곱했어. 나눠야 해.' },
          { v: (Vk * 1000) / (3 * other), why: '√3이 아니라 3으로 나눴어.' },
          { v: Vk / S3 / other, why: 'kV를 V로 바꾸지 않았어.' },
        ],
        conclusion: (mode === 'R' ? 'R = ' : 'Ig = ') + n(E, 1) + ' / ' + n(other) + ' ≈ ' + q(ans, mode === 'R' ? 'Ω' : 'A', 2),
        steps: [
          '1선이 땅에 닿으면 그 상의 상전압이 중성점 저항에 걸려. E = V/√3.',
          'E = ' + n(Vk * 1000) + ' ÷ √3 ≈ ' + n(E, 1) + ' V.',
          (mode === 'R' ? 'R = E ÷ Ig' : 'Ig = E ÷ R') + ' = ' + n(E, 1) + ' ÷ ' + n(other) + ' ≈ ' + q(ans, mode === 'R' ? 'Ω' : 'A', 2) + '.',
        ],
        check: '√3 × ' + n(ans, 2) + ' × ' + n(other) + ' ≈ ' + n(S3 * ans * other, 0) + ' V = 선간전압.',
        traps: ['직접 접지는 저항이 0에 가까워 지락전류가 크고, 저항이 클수록 지락전류가 작아.'],
      };
    },
  });

  T({
    id: 'pw1-neutral-c-reverse',
    concept: 'pw-neutral',
    gen(r) {
      const Vk = r.pick([3.3, 6.6, 22.9, 66]);
      const Ig = r.pick([1, 2, 3, 5, 8, 10]);
      const f = r.pick([50, 60]);
      const w = 2 * PI * f;
      const C = (Ig / (S3 * w * Vk * 1000)) * 1e6;
      return {
        params: { Vk, Ig, f },
        text: '선간전압 ' + q(Vk, 'kV') + ', ' + n(f) + ' Hz인 비접지 3상 선로에서 1선 완전 지락전류를 재니 ' + q(Ig, 'A') + '였어. 1선당 대지 정전용량은 약 몇 μF야? (선로 임피던스 무시)',
        formula: 'Ig = √3 ωCV  →  C = Ig/(√3 ωV)',
        unit: 'μF',
        decimals: 3,
        answer: C,
        distractors: [
          { v: C * 3, why: '3을 빠뜨렸어(Ig = ωCE로 계산). 지락전류는 세 선 몫이 합쳐진 3ωCE야.' },
          { v: C * S3, why: 'Ig = ωCV로 계산했어. √3ωCV야.' },
          { v: C / S3, why: 'Ig = 3ωCV로 선간전압을 넣었어. 3ωCE의 E는 상전압이야.' },
          { v: (Ig / (S3 * f * Vk * 1000)) * 1e6, why: 'ω = 2πf 대신 f를 썼어.' },
        ],
        conclusion: 'C = ' + n(Ig) + ' / (√3 × 2π×' + n(f) + ' × ' + n(Vk * 1000) + ') ≈ ' + q(C, 'μF', 3),
        steps: ['1선 지락전류 Ig = 3ωCE = √3ωCV.', 'C = Ig ÷ (√3 × ω × V), ω ≈ ' + n(w, 2) + ', V = ' + n(Vk * 1000) + ' V.', '계산한 F 값에 10⁶을 곱하면 ≈ ' + q(C, 'μF', 3) + '.'],
        check: '√3 × ' + n(w, 2) + ' × ' + n(C, 3) + '×10⁻⁶ × ' + n(Vk * 1000) + ' ≈ ' + n(S3 * w * C * 1e-6 * Vk * 1000, 2) + ' A.',
        traps: ['μF ↔ F 변환(10⁶)을 챙겨.'],
      };
    },
  });

  T({
    id: 'pw1-neutral-ig-times',
    concept: 'pw-neutral',
    gen(r) {
      const a = r.pick([2, 3, 4, 0.5]);
      const b = r.pick([2, 3, 0.5]);
      const [f1, f2] = r.pick([[60, 60], [50, 60], [60, 50]]);
      const ans = a * b * (f2 / f1);
      const ftxt = f1 === f2 ? '주파수는 그대로야' : '주파수는 ' + f1 + ' Hz에서 ' + f2 + ' Hz로 바뀌어';
      return {
        params: { a, b, f1, f2 },
        text: '비접지 3상 선로(대지 정전용량은 길이에 비례)에서 선로 길이를 ' + n(a) + '배, 전압을 ' + n(b) + '배로 바꿔. ' + ftxt + '. 1선 지락전류는 처음의 몇 배야?',
        formula: 'Ig = √3 ω C V ∝ f × 길이 × 전압',
        unit: '배',
        label: (v) => n(v, 3) + '배',
        answer: ans,
        distractors: [
          { v: a * (f2 / f1), why: '전압이 바뀐 걸 빠뜨렸어.' },
          { v: b * (f2 / f1), why: '길이가 바뀐 걸(정전용량 변화) 빠뜨렸어.' },
          { v: a * b * b * (f2 / f1), why: '전압을 제곱했어. 전류는 전압에 1제곱 비례(충전용량 kVA가 제곱).' },
          { v: (b / a) * (f2 / f1), why: '길이가 길수록 정전용량이 늘어 전류가 커져.' },
          { v: a * b * (f1 / f2), why: '주파수 비를 거꾸로 넣었어.' },
          { v: a * b, why: '주파수 변화를 빠뜨렸어.' },
          { v: a + b, why: '배수를 더했어. 곱해야 해.' },
        ],
        conclusion: 'Ig 배수 = ' + n(a) + ' × ' + n(b) + (f1 === f2 ? '' : ' × ' + f2 + '/' + f1) + ' = ' + n(ans, 3) + '배',
        steps: ['Ig = √3 × 2πf × C × V. 바뀌는 것만 곱하면 돼.', '길이가 ' + n(a) + '배면 C도 ' + n(a) + '배, 전압 ' + n(b) + '배.', (f1 === f2 ? '주파수는 그대로라서 ' : '주파수 ' + n(f2 / f1, 3) + '배까지 곱해 ') + n(ans, 3) + '배.'],
        check: '처음 지락전류가 10 A였다면 ' + n(10 * ans, 2) + ' A가 돼.',
        traps: ['지락(충전)전류는 V에 비례, 충전용량(kVA)은 V²에 비례.'],
      };
    },
  });

  // ═════════ 보호계전기 · 계기용 변성기 ═════════
  T({
    id: 'pw1-relay-distance-z',
    concept: 'pw-relay',
    gen(r) {
      const Z1 = r.pick([10, 20, 30, 40, 50, 60]);
      const V1 = r.pick([22000, 66000, 154000]);
      const I1 = r.pick([200, 300, 400, 600, 1200]);
      const ptr = V1 / 110;
      const ctr = I1 / 5;
      const Z2 = (Z1 * ctr) / ptr;
      return {
        params: { Z1, V1, I1 },
        text: 'PT비 ' + n(V1) + '/110 V, CT비 ' + n(I1) + '/5 A를 쓰는 거리계전기가 있어. 1차 측(선로) 임피던스 ' + q(Z1, 'Ω') + ' 지점까지를 보호하려면 계전기(2차 측)에 정정할 임피던스는 약 몇 Ω이야?',
        formula: 'Z₂ = Z₁ × CT비 / PT비',
        unit: 'Ω',
        decimals: 3,
        answer: Z2,
        distractors: [
          { v: (Z1 * ptr) / ctr, why: 'CT비와 PT비를 뒤집었어. 임피던스 = 전압/전류라서 PT비로 나누고 CT비를 곱해.' },
          { v: Z1 / ptr, why: 'CT비를 빠뜨렸어.' },
          { v: Z1 / ctr, why: 'PT비를 빠뜨리고 CT비로 나눴어.' },
          { v: Z1 / (ptr * ctr), why: '두 비로 모두 나눴어. CT비는 곱해야 해.' },
          { v: Z1 * ctr, why: 'PT비를 빠뜨렸어.' },
        ],
        conclusion: 'Z₂ = ' + n(Z1) + ' × ' + n(ctr) + ' / ' + n(ptr, 2) + ' ≈ ' + q(Z2, 'Ω', 3),
        steps: [
          'PT비 = ' + n(V1) + '/110 = ' + n(ptr, 2) + ', CT비 = ' + n(I1) + '/5 = ' + n(ctr) + '.',
          '2차 전압 = 1차 전압 ÷ PT비, 2차 전류 = 1차 전류 ÷ CT비.',
          '따라서 Z₂ = V₂/I₂ = Z₁ × CT비 ÷ PT비 ≈ ' + q(Z2, 'Ω', 3) + '.',
        ],
        check: '1차 전류 ' + n(I1) + ' A일 때 고장점까지 전압강하 ' + n(Z1 * I1) + ' V → 2차 ' + n((Z1 * I1) / ptr, 2) + ' V ÷ 5 A = ' + n((Z1 * I1) / ptr / 5, 3) + ' Ω.',
        traps: ['거리 계전기: 전압/전류 = 임피던스라서 CT비는 분자, PT비는 분모.'],
      };
    },
  });

  T({
    id: 'pw1-relay-ct-select',
    concept: 'pw-relay',
    gen(r) {
      const STD = [10, 15, 20, 30, 40, 50, 75, 100, 150, 200, 300, 400, 500, 600, 800];
      const kVA = r.pick([300, 500, 750, 1000, 1500, 2000, 3000]);
      const Vk = r.pick([3.3, 6.6, 22.9]);
      const k = r.pick([1.25, 1.5]);
      const I = kVA / (S3 * Vk);
      const need = I * k;
      const i = STD.findIndex((s) => s >= need);
      if (i < 1 || i > STD.length - 3) return null;
      if (need > STD[i] * 0.98 || need < STD[i - 1] * 1.02) return null;
      return {
        params: { kVA, Vk, k, STD },
        text: '3상 ' + q(kVA, 'kVA') + ', ' + q(Vk, 'kV') + ' 수전 설비의 1차 측에 CT를 달아. CT 1차 정격은 정격 부하전류의 ' + n(k) + '배 이상인 것 중 가장 작은 값으로 골라. 표준값이 ' + STD.join(', ') + ' A일 때 알맞은 것은?',
        formula: 'I = P/(√3 V),  CT 1차 ≥ I × 여유배수',
        unit: 'A',
        decimals: 0,
        answer: STD[i],
        distractors: [
          { v: STD[i - 1], why: '필요한 값보다 작아. 정상 부하에서도 CT가 포화되거나 오동작할 수 있어.' },
          { v: STD[i + 1], why: '한 단계 큰 값이야. "가장 작은 것"을 골라야 해.' },
          { v: STD[i + 2], why: '필요한 값보다 두 단계나 커. 정격전류를 구할 때 √3으로 나눴는지 확인해.' },
          { v: STD[i - 2 >= 0 ? i - 2 : i + 2], why: '필요한 값과 두 단계 차이가 나. 정격전류와 여유배수를 다시 계산해 봐.' },
        ],
        conclusion: '필요 ' + n(need, 1) + ' A → CT 1차 ' + q(STD[i], 'A', 0),
        steps: ['정격 전류 = ' + n(kVA) + ' ÷ (√3 × ' + n(Vk) + ') ≈ ' + n(I, 2) + ' A.', '여유를 곱하면 ' + n(I, 2) + ' × ' + n(k) + ' ≈ ' + n(need, 1) + ' A.', '이 값 이상의 첫 표준값은 ' + q(STD[i], 'A', 0) + '.'],
        check: n(STD[i - 1]) + ' A < ' + n(need, 1) + ' A ≤ ' + n(STD[i]) + ' A.',
        traps: ['kVA ÷ (√3 × kV)를 하면 바로 A가 돼.'],
      };
    },
  });

  T({
    id: 'pw1-relay-ocr-reverse',
    concept: 'pw-relay',
    gen(r) {
      const I1 = r.pick([50, 100, 150, 200, 300]);
      const tap = r.pick([3, 4, 5, 6]);
      const Vk = r.pick([3.3, 6.6, 22.9]);
      const pf = r.pick([0.8, 0.9]);
      const Iop = (tap * I1) / 5;
      const P = S3 * Vk * Iop * pf;
      return {
        params: { I1, tap, Vk, pf },
        text: 'CT비 ' + n(I1) + '/5 A에 OCR 탭을 ' + q(tap, 'A') + '로 정했어. ' + q(Vk, 'kV') + ' 3상 선로에서 역률 ' + n(pf) + '인 평형 부하가 몇 kW에 이르면 계전기 동작 전류에 도달해?',
        formula: '1차 동작전류 = 탭 × CT비,  P = √3 V I cosθ',
        unit: 'kW',
        decimals: 1,
        answer: P,
        distractors: [
          { v: S3 * Vk * tap * pf, why: '탭 전류를 CT비로 1차 값으로 바꾸지 않았어.' },
          { v: Vk * Iop * pf, why: '√3을 빠뜨렸어.' },
          { v: S3 * Vk * Iop, why: '역률을 빠뜨렸어. 그건 kVA야.' },
          { v: (S3 * Vk * Iop) / pf, why: '역률로 나눴어. 유효전력은 곱해.' },
          { v: 3 * Vk * Iop * pf, why: '선간전압인데 3을 곱했어. √3이야.' },
        ],
        conclusion: '1차 ' + n(Iop) + ' A → P = √3 × ' + n(Vk) + ' × ' + n(Iop) + ' × ' + n(pf) + ' ≈ ' + q(P, 'kW', 1),
        steps: [
          'CT비 = ' + n(I1) + '/5 = ' + n(I1 / 5) + '. 계전기 탭은 2차 값이라 1차로 바꿔.',
          '1차 동작 전류 = ' + n(tap) + ' × ' + n(I1 / 5) + ' = ' + n(Iop) + ' A.',
          '그 전류일 때 부하 = √3 × ' + n(Vk) + ' kV × ' + n(Iop) + ' A × ' + n(pf) + ' ≈ ' + q(P, 'kW', 1) + '.',
        ],
        check: n(P, 1) + ' ÷ (√3 × ' + n(Vk) + ' × ' + n(pf) + ') ≈ ' + n(P / (S3 * Vk * pf), 1) + ' A → 2차 ' + n(P / (S3 * Vk * pf) / (I1 / 5), 2) + ' A = 탭.',
        traps: ['탭(2차) → 1차 전류 → 전력 순서로 거슬러 올라가.'],
      };
    },
  });

  T({
    id: 'pw1-relay-diff',
    concept: 'pw-relay',
    gen(r) {
      const a = r.pick([100, 150, 200, 300]);
      const b = r.pick([600, 900, 1200, 1500]);
      const i1 = r.pick([2.5, 3, 3.5, 4, 4.5]);
      const d = r.pick([-1.2, -0.8, -0.5, 0.4, 0.6, 0.9, 1.5]);
      const i2 = Math.round((i1 + d) * 10) / 10;
      const I1 = i1 * (a / 5);
      const I2 = i2 * (b / 5);
      const id = Math.abs(i1 - i2);
      return {
        params: { a, b, I1, I2 },
        text: '변압기 차동 보호에서 1차 측 CT비는 ' + n(a) + '/5 A, 2차 측 CT비는 ' + n(b) + '/5 A야(위상 보정은 끝났어). 1차 측 전류 ' + q(I1, 'A') + ', 2차 측 전류 ' + q(I2, 'A') + '가 흐를 때 동작 코일에 흐르는 차전류는 몇 A야?',
        formula: '차전류 = |I₁/CT비₁ − I₂/CT비₂|',
        unit: 'A',
        decimals: 2,
        answer: id,
        distractors: [
          { v: i1 + i2, why: '두 2차 전류를 더했어. 차동은 "차"야.' },
          { v: (i1 + i2) / 2, why: '두 값의 평균(억제 쪽 값)이야.' },
          { v: Math.abs(I1 - I2), why: 'CT로 환산하지 않고 1차 전류끼리 뺐어.' },
          { v: i1, why: '1차 측 CT 2차 전류만 답했어.' },
          { v: i2, why: '2차 측 CT 2차 전류만 답했어.' },
        ],
        conclusion: '차전류 = |' + n(i1) + ' − ' + n(i2) + '| = ' + q(id, 'A', 2),
        steps: ['1차 측 CT 2차 전류 = ' + n(I1) + ' ÷ ' + n(a / 5) + ' = ' + n(i1) + ' A.', '2차 측 CT 2차 전류 = ' + n(I2) + ' ÷ ' + n(b / 5) + ' = ' + n(i2) + ' A.', '동작 코일에는 두 전류의 차 ' + q(id, 'A', 2) + '가 흘러.'],
        check: '두 전류가 같으면 차전류 0으로 동작하지 않아(외부 고장·정상). 여기선 ' + n(id, 2) + ' A 차이.',
        traps: ['각 CT의 2차 값으로 바꾼 뒤에 빼.'],
      };
    },
  });

  T({
    id: 'pw1-relay-ct-delta',
    concept: 'pw-relay',
    gen(r) {
      const MVA = r.pick([10, 15, 20, 30, 45, 60]);
      const Vk = r.pick([66, 154]);
      const a = r.pick([100, 150, 200, 300, 400, 600]);
      const I = (MVA * 1000) / (S3 * Vk);
      const i2 = I / (a / 5);
      if (i2 < 0.8 || i2 > 5) return null;
      const ans = S3 * i2;
      return {
        params: { MVA, Vk, a },
        text: '3상 ' + q(MVA, 'MVA') + ' 변압기의 ' + q(Vk, 'kV') + ' Y결선 측에 ' + n(a) + '/5 A CT 3개를 Δ로 접속했어. 정격 부하일 때 CT 접속에서 차동계전기로 나가는 선전류는 약 몇 A야?',
        formula: 'CT Δ접속: 계전기 전류 = √3 × (선전류 / CT비)',
        unit: 'A',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: i2, why: 'CT를 Δ로 접속하면 계전기 쪽 선전류는 CT 2차 전류의 √3배야.' },
          { v: i2 / S3, why: '√3으로 나눴어. 곱해야 해.' },
          { v: 3 * i2, why: '3배가 아니라 √3배야.' },
          { v: (S3 * MVA * 1000) / Vk / (a / 5), why: '정격전류를 구할 때 √3으로 나누는 걸 빠뜨렸어.' },
          { v: (MVA * 1000) / Vk / (a / 5) / 3, why: '정격전류를 3Vk로 나눴어.' },
        ],
        conclusion: '√3 × ' + n(i2, 3) + ' ≈ ' + q(ans, 'A', 2),
        steps: [
          '정격 선전류 = ' + n(MVA * 1000) + ' kVA ÷ (√3 × ' + n(Vk) + ' kV) ≈ ' + n(I, 2) + ' A.',
          'CT 2차 전류 = ' + n(I, 2) + ' ÷ ' + n(a / 5) + ' ≈ ' + n(i2, 3) + ' A.',
          'Δ 접속이라 선전류는 √3배: ≈ ' + q(ans, 'A', 2) + '.',
        ],
        check: '√3끼리 지워지면 ' + n(MVA * 1000) + ' ÷ ' + n(Vk) + ' ÷ ' + n(a / 5) + ' = ' + n((MVA * 1000) / Vk / (a / 5), 2) + ' A.',
        traps: ['변압기 Y 측 CT는 Δ, Δ 측 CT는 Y로 접속해 30° 위상차를 없애.'],
      };
    },
  });

  T({
    id: 'pw1-relay-ct-cross',
    concept: 'pw-relay',
    gen(r) {
      const a = r.pick([100, 150, 200, 300, 400]);
      const Am = r.pick([2, 3, 3.5, 4, 4.5]);
      const conn = r.pick(['sum', 'cross']);
      const I = (Am * (a / 5)) / (conn === 'cross' ? S3 : 1);
      return {
        params: { a, Am, conn },
        text: '평형 3상 선로의 a상과 c상에 ' + n(a) + '/5 A CT를 달고 2차를 ' + (conn === 'cross' ? '교차(차동) 접속' : 'V 결선(화동, 공통선에 전류계)') + '했어. 전류계가 ' + q(Am, 'A') + '를 가리키면 1차 선전류는 약 몇 A야?',
        formula: conn === 'cross' ? '교차 접속: 전류계 = √3 × 2차 상전류' : 'V 결선: 전류계 = |Ia + Ic| = 2차 상전류',
        unit: 'A',
        decimals: 1,
        answer: I,
        distractors: [
          { v: (Am * (a / 5)) / (conn === 'cross' ? 1 : S3), why: conn === 'cross' ? '교차 접속은 √3배가 읽히니 √3으로 나눠야 해.' : '√3은 교차 접속일 때만 생겨.' },
          { v: (Am * (a / 5)) / 2, why: '2로 나눴어. 두 전류의 위상차 때문에 단순히 2배가 되지 않아.' },
          { v: Am * (a / 5) * S3, why: '√3을 곱했어.' },
          { v: Am, why: 'CT비를 곱하지 않았어.' },
          { v: (Am * (a / 5)) / 3, why: '3으로 나눴어.' },
        ],
        conclusion: '1차 전류 = ' + n(Am) + (conn === 'cross' ? '/√3' : '') + ' × ' + n(a / 5) + ' ≈ ' + q(I, 'A', 1),
        steps: [
          conn === 'cross' ? '교차 접속하면 전류계에는 Ia − Ic가 흘러. 120° 차이 나는 두 전류의 차는 크기가 √3배야.' : 'V 결선 공통선에는 Ia + Ic가 흘러. 평형이면 Ia + Ic = −Ib라서 크기는 한 상 전류와 같아.',
          '2차 상전류 = ' + n(Am) + (conn === 'cross' ? ' ÷ √3 ≈ ' + n(Am / S3, 3) : '') + ' A.',
          'CT비 ' + n(a / 5) + '를 곱해 1차 전류 ≈ ' + q(I, 'A', 1) + '.',
        ],
        check: n(I, 1) + ' A ÷ ' + n(a / 5) + (conn === 'cross' ? ' × √3' : '') + ' ≈ ' + n((I / (a / 5)) * (conn === 'cross' ? S3 : 1), 2) + ' A.',
        traps: ['교차 접속이면 √3으로 나누고, V 결선이면 그대로.'],
      };
    },
  });

  T({
    id: 'pw1-relay-metering',
    concept: 'pw-relay',
    gen(r) {
      const V1 = r.pick([3300, 6600, 22000]);
      const I1 = r.pick([50, 100, 200, 300]);
      const W = r.pick([200, 300, 450, 600, 750]);
      const ptr = V1 / 110;
      const ctr = I1 / 5;
      const P = (W * ptr * ctr) / 1000;
      return {
        params: { V1, I1, W },
        text: 'PT비 ' + n(V1) + '/110 V, CT비 ' + n(I1) + '/5 A의 2차 측에 연결한 3상 전력계가 ' + q(W, 'W') + '를 가리켜. 1차 측 실제 전력은 몇 kW야?',
        formula: 'P₁ = P₂ × PT비 × CT비',
        unit: 'kW',
        decimals: 0,
        answer: P,
        distractors: [
          { v: (W * ctr) / 1000, why: 'PT비를 빠뜨렸어.' },
          { v: (W * ptr) / 1000, why: 'CT비를 빠뜨렸어.' },
          { v: (S3 * W * ptr * ctr) / 1000, why: '√3을 곱했어. 3상 전력계 지시에 이미 3상이 반영돼 있어.' },
          { v: (W * (ptr + ctr)) / 1000, why: '두 비를 더했어. 곱해야 해.' },
          { v: W * ptr * ctr, why: 'W를 kW로 바꾸지 않았어.' },
        ],
        conclusion: 'P₁ = ' + n(W) + ' × ' + n(ptr) + ' × ' + n(ctr) + ' / 1000 = ' + q(P, 'kW', 0),
        steps: ['PT비 = ' + n(V1) + '/110 = ' + n(ptr) + ', CT비 = ' + n(I1) + '/5 = ' + n(ctr) + '.', '전력은 전압 × 전류라서 두 비를 모두 곱해야 1차 값이 돼.', n(W) + ' × ' + n(ptr) + ' × ' + n(ctr) + ' = ' + n(W * ptr * ctr) + ' W = ' + q(P, 'kW', 0) + '.'],
        check: n(P, 0) + ' kW ÷ (PT비 × CT비) = ' + n((P * 1000) / (ptr * ctr)) + ' W.',
        traps: ['전압계는 PT비, 전류계는 CT비, 전력계는 둘의 곱.'],
      };
    },
  });

  S({
    id: 'st-pw1-gen-cavitation',
    concepts: ['pw-gen'],
    text: '수차의 캐비테이션(공동현상)을 막는 방법으로 알맞은 것은?',
    choices: [
      { label: '흡출 수두를 너무 크게 잡지 않는다', why: '정답이야. 흡출관 높이가 크면 출구 압력이 낮아져 기포가 생기기 쉬워.' },
      { label: '특유속도를 될수록 크게 잡는다', why: '특유속도가 지나치게 크면 유속이 빨라져 캐비테이션이 생기기 쉬워.' },
      { label: '흡출관의 설치 높이를 높인다', why: '높일수록 출구 압력이 떨어져 오히려 심해져.' },
      { label: '부분 부하로 오래 운전한다', why: '무리한 부분 부하 운전은 흐름이 흐트러져 캐비테이션을 늘려.' },
    ],
    answer: 0,
    formula: '캐비테이션 방지: 흡출수두 ↓, 특유속도 적정, 내식성 재료, 무리한 부분부하 피하기',
    conclusion: '흡출 수두를 크게 잡지 않아야 해.',
    steps: ['물속 압력이 포화증기압보다 낮아지면 기포가 생기고, 기포가 터지면서 러너를 깎아.', '압력이 낮아지는 원인(큰 흡출수두, 빠른 유속)을 줄이면 돼.'],
    check: '증상은 진동·소음·효율 저하·침식이야.',
    traps: ['"흡출관이 높을수록 낙차를 더 쓴다"만 외우면 캐비테이션 문제에서 틀려.'],
  });

  S({
    id: 'st-pw1-gen-moderator',
    concepts: ['pw-gen'],
    text: '원자로의 감속재가 갖춰야 할 성질로 옳은 것은?',
    choices: [
      { label: '중성자를 잘 감속시키고 흡수는 적게 한다', why: '정답이야. 중성자 속도를 늦추되 잡아먹지 않아야 연쇄반응이 이어져.' },
      { label: '중성자를 많이 흡수한다', why: '그건 제어봉 재료의 성질이야.' },
      { label: '원자량이 매우 크다', why: '원자량이 작아야 충돌할 때 중성자 에너지를 많이 빼앗아.' },
      { label: '핵분열을 일으키는 물질이다', why: '핵분열 물질은 연료(우라늄 등)야.' },
    ],
    answer: 0,
    formula: '감속재: 경수, 중수, 흑연 (가벼운 원소, 흡수 단면적 작음)',
    conclusion: '감속재는 감속은 크게, 흡수는 작게.',
    steps: ['핵분열에서 나온 빠른 중성자는 느려야 다음 핵분열을 잘 일으켜.', '감속재는 가벼운 원자와 충돌시켜 속도를 줄이되 중성자를 흡수하지 않아야 해.'],
    check: '제어봉(카드뮴·붕소)은 반대로 중성자를 흡수해.',
    traps: ['감속재·냉각재·제어봉·반사재의 역할을 구분해.'],
  });

  S({
    id: 'st-pw1-neutral-direct',
    concepts: ['pw-neutral'],
    text: '중성점 직접 접지 방식의 특징으로 옳은 것은?',
    choices: [
      { label: '1선 지락 때 건전상 전압 상승이 작아 절연을 낮출 수 있다', why: '정답이야. 중성점 전위가 거의 안 움직여서 건전상 전압이 낮아. 그래서 절연(기기·애자)을 줄일 수 있어.' },
      { label: '지락전류가 작아 통신선 유도장해가 작다', why: '반대야. 직접 접지는 지락전류가 가장 커서 유도장해가 커.' },
      { label: '1선 지락 때 건전상 전압이 선간전압까지 오른다', why: '그건 비접지 방식 특징이야.' },
      { label: '지락 고장이 나도 계속 송전할 수 있다', why: '비접지·소호리액터 접지의 장점이야. 직접 접지는 큰 지락전류를 빨리 차단해야 해.' },
    ],
    answer: 0,
    formula: '직접접지: 전압상승 ↓(절연 경감), 지락전류 ↑, 유도장해 ↑',
    conclusion: '직접접지는 건전상 전압 상승이 작아.',
    steps: ['중성점을 땅에 바로 묶으면 지락이 나도 중성점 전위가 거의 그대로야.', '대신 고장전류가 크게 흘러 보호계전기가 확실히 동작해.'],
    check: '우리나라 154 kV 이상 송전선에서 쓰는 방식이야. 22.9 kV 배전선은 중성점 다중 접지를 써.',
    traps: ['직접접지: 절연 경감·전류 큼. 비접지·소호리액터: 전압 상승 큼·전류 작음.'],
  });

  S({
    id: 'st-pw1-neutral-ungrounded',
    concepts: ['pw-neutral'],
    text: '중성점 비접지 3상 계통에서 a상이 완전 지락됐어. 건전한 b·c상의 대지전압은 지락 전의 몇 배가 될까?',
    choices: [
      { label: '√3배', why: '정답이야. a상이 땅 전위가 되니 b, c상의 대지전압은 선간전압(상전압의 √3배)이 돼.' },
      { label: '1/√3배', why: '방향이 반대야. 대지전압은 올라가.' },
      { label: '3배', why: '선간전압은 상전압의 √3배까지야. 3배가 아니야.' },
      { label: '변하지 않는다', why: '지락된 상이 0이 되면서 중성점 전위가 움직여 건전상 전압이 올라.' },
    ],
    answer: 0,
    formula: '비접지 1선 지락: 건전상 대지전압 = √3 × 상전압',
    conclusion: '건전상 대지전압은 √3배가 돼.',
    steps: ['평소 각 선의 대지전압은 상전압 E야.', 'a상이 땅에 닿으면 땅 전위가 a상과 같아져. 그러면 b상의 대지전압은 b−a 선간전압 = √3E.'],
    check: '그래서 비접지 계통은 절연을 선간전압 이상으로 해야 해.',
    traps: ['지락상 대지전압은 0, 건전상은 √3E.'],
  });

  S({
    id: 'st-pw1-relay-time',
    concepts: ['pw-relay'],
    text: '동작 전류가 클수록 동작 시간이 짧아지는 보호계전기의 시한 특성은?',
    choices: [
      { label: '반한시 특성', why: '정답이야. "한시"는 시간 지연, "반"은 반비례. 전류가 클수록 빨리 동작해.' },
      { label: '순한시 특성', why: '정해진 값을 넘으면 전류 크기와 관계없이 즉시 동작해.' },
      { label: '정한시 특성', why: '전류 크기와 관계없이 정해진 시간 뒤에 동작해.' },
      { label: '계단한시 특성', why: '구간별로 시간을 달리해 협조하는 방식이지, 전류에 반비례하는 특성 이름이 아니야.' },
    ],
    answer: 0,
    formula: '순한시(즉시), 정한시(일정), 반한시(전류↑ 시간↓), 반한시-정한시',
    conclusion: '전류에 반비례하면 반한시야.',
    steps: ['문제 말 그대로 "전류가 크면 시간이 짧다"는 반비례 관계야.', '반한시-정한시는 작은 전류에서는 반한시, 큰 전류에서는 일정 시간으로 동작해.'],
    check: '퓨즈도 큰 전류에서 빨리 끊어지는 반한시 성질이 있어.',
    traps: ['정한시와 순한시를 헷갈리지 마. 정한시는 "일정 시간 뒤".'],
  });

  S({
    id: 'st-pw1-relay-sgr',
    concepts: ['pw-relay'],
    text: '비접지 계통에서 여러 가닥의 배전선 중 지락이 난 회선을 골라 차단하는 데 쓰는 계전기는?',
    choices: [
      { label: '선택 지락 계전기(SGR)', why: '정답이야. 영상전압(GPT)과 영상전류(ZCT)의 방향을 보고 고장 회선만 골라.' },
      { label: '과전압 계전기(OVR)', why: '전압이 높아진 것만 알 뿐 어느 회선인지 골라내지 못해.' },
      { label: '부족전압 계전기(UVR)', why: '전압이 낮아지면 동작하는 계전기야.' },
      { label: '비율 차동 계전기', why: '발전기·변압기 내부 고장 보호용이야.' },
    ],
    answer: 0,
    formula: '지락 보호: GPT(영상전압) + ZCT(영상전류) → SGR',
    conclusion: '고장 회선 선택은 선택 지락 계전기가 해.',
    steps: ['비접지 계통은 지락전류가 작아서 영상 성분을 따로 검출해야 해.', 'SGR은 영상전압을 기준으로 각 회선 영상전류의 방향을 비교해 고장 회선을 골라.'],
    check: '회선이 하나뿐이면 지락 계전기(GR)만으로도 돼.',
    traps: ['ZCT = 영상전류, GPT = 영상전압.'],
  });

  T({
    id: 'pw1-neutral-induced',
    concept: 'pw-neutral',
    gen(r) {
      const M = r.pick([0.02, 0.04, 0.05, 0.06, 0.08]);
      const l = r.pick([10, 20, 30, 40, 50]);
      const I0 = r.pick([20, 30, 50, 80, 100]);
      const f = 60;
      const w = 2 * PI * f;
      const Em = w * M * 1e-3 * l * 3 * I0;
      return {
        params: { M, l, I0, f },
        text: '전력선과 통신선이 ' + q(l, 'km') + ' 나란히 가. 전력선 한 가닥과 통신선 사이의 상호 인덕턴스는 모두 1 km당 ' + q(M, 'mH') + '이고, 지락 사고로 영상전류 I₀ = ' + q(I0, 'A') + '가 흘러(' + n(f) + ' Hz). 통신선에 생기는 전자유도전압은 약 몇 V야?',
        formula: 'Em = ω M l (3I₀)',
        unit: 'V',
        decimals: 1,
        answer: Em,
        distractors: [
          { v: Em / 3, why: '영상전류 I₀는 한 선 몫이야. 대지로 돌아오는 전체는 3I₀.' },
          { v: Em / S3, why: '3이 아니라 √3을 곱했어. 같은 위상의 전류 3개를 더하니 3배야.' },
          { v: Em / (2 * PI), why: 'ω = 2πf 대신 f를 썼어.' },
          { v: Em / l, why: '나란히 가는 길이를 곱하지 않았어.' },
          { v: Em * 1000, why: 'mH를 H로 바꾸지 않았어.' },
        ],
        conclusion: 'Em = 2π×' + n(f) + ' × ' + n(M) + '×10⁻³ × ' + n(l) + ' × 3×' + n(I0) + ' ≈ ' + q(Em, 'V', 1),
        steps: [
          '전자유도는 전류가 만드는 자속이 통신선을 지나며 생겨: E = ωM × 길이 × 전류.',
          '세 선의 영상전류는 크기·위상이 같아서 합치면 3I₀ = ' + n(3 * I0) + ' A.',
          'ω ≈ ' + n(w, 2) + ', 상호 인덕턴스 전체 = ' + n(M) + ' × ' + n(l) + ' = ' + n(M * l, 2) + ' mH → Em ≈ ' + q(Em, 'V', 1) + '.',
        ],
        check: '평형 상태(Ia + Ib + Ic = 0)라면 유도전압이 거의 0이야. 지락 때만 크게 생겨.',
        traps: ['전자유도는 영상"전류"(M), 정전유도는 영상"전압"(C) 때문이야.'],
      };
    },
  });
})(globalThis.GISA);
