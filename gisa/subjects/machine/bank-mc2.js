// 문제은행 확장 묶음 mc2: 전기기기(유도기 · 동기기 · 정류 · 사이리스터)
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const S = G.defineStatic;
  const PI = Math.PI;
  const S2 = F.SQRT2;
  const S3 = F.SQRT3;
  const DEG = PI / 180;
  const times = (v) => n(v, 3) + '배';
  const poles = (v) => n(v) + '극';
  // 글자 보기(개념 판별형): 보기마다 서로 다른 번호를 key 로 준다
  const opt = (label, code, why) => ({ label, fn: () => code, why });

  // ═════════ 유도전동기: 동기속도 · 슬립 ═════════
  T({
    id: 'mc2-slip-poles',
    concept: 'mc-im-slip',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([2, 4, 6, 8, 10, 12]);
      const s = r.pick([2, 3, 4, 5]);
      const Ns = (120 * f) / P;
      const N = Ns * (1 - s / 100);
      if (!F.isNice(N, 1)) return null;
      return {
        params: { f, P, N },
        text: f + ' Hz 전원에 연결한 3상 유도전동기의 정격 회전수가 ' + q(N, 'rpm') + '이야. 정격 슬립이 5% 이하라면 이 전동기는 몇 극이야?',
        formula: 'Ns = 120f/P → P = 120f/Ns (Ns는 N보다 조금 큰 동기속도)',
        unit: '극',
        label: poles,
        answer: P,
        distractors: [
          { v: P / 2, why: '극의 쌍 수(극쌍수)를 답했어. 극수는 N극과 S극을 모두 센 값이야.' },
          { v: P + 2, why: '극수를 하나 크게 잡았어. 그러면 동기속도가 ' + n((120 * f) / (P + 2), 1) + ' rpm이라 지금 회전수보다 느려져서 안 돼.' },
          { v: P - 2, why: '극수를 하나 작게 잡았어. 그러면 동기속도가 너무 빨라서 슬립이 5%를 넘어.' },
          { v: 2 * P, why: '120 대신 240을 넣은 꼴이야. P = 120f/Ns를 써.' },
        ],
        conclusion: 'N보다 조금 빠른 동기속도는 ' + n(Ns) + ' rpm → P = 120×' + f + '/' + n(Ns) + ' = ' + poles(P),
        steps: [
          '유도전동기는 동기속도 Ns(회전자계가 도는 속도)보다 조금 느리게 돌아. 그러니까 Ns는 ' + n(N) + ' rpm보다 조금 큰 값이야.',
          f + ' Hz에서 나올 수 있는 동기속도는 120×' + f + '/P: 2극 ' + n(60 * f) + ', 4극 ' + n(30 * f) + ', 6극 ' + n(20 * f) + ' rpm … 이 중 바로 위의 값이 ' + n(Ns) + ' rpm이야.',
          'P = 120f/Ns = ' + 120 * f + ' ÷ ' + n(Ns) + ' = ' + poles(P) + '.',
        ],
        check: '슬립 = (' + n(Ns) + ' − ' + n(N) + ')/' + n(Ns) + ' = ' + n(s) + '%. 5% 이하라 조건에 맞아.',
        traps: ['회전수를 그대로 120f/N에 넣으면 딱 떨어지지 않아. 가장 가까운 짝수로, 동기속도가 회전수보다 큰 쪽을 골라.'],
      };
    },
  });

  T({
    id: 'mc2-slip-freq',
    concept: 'mc-im-slip',
    gen(r) {
      const f = r.pick([30, 40, 50, 60, 70]);
      const P = r.pick([4, 6, 8]);
      const s = r.pick([2, 3, 4, 5]);
      const N = ((120 * f) / P) * (1 - s / 100);
      if (!F.isNice(N, 1)) return null;
      return {
        params: { P, s, N },
        text: '인버터로 운전하는 ' + P + '극 3상 유도전동기가 슬립 ' + q(s, '%') + '에서 ' + q(N, 'rpm') + '으로 돌고 있어. 지금 공급 주파수는 몇 Hz야?',
        formula: 'N = (1 − s)·120f/P → f = N·P / (120(1 − s))',
        unit: 'Hz',
        answer: f,
        distractors: [
          { v: (N * P) / 120, why: '슬립을 무시하고 N을 동기속도로 봤어. 먼저 (1 − s)로 나눠 동기속도를 구해야 해.' },
          { v: (N * P * (1 - s / 100)) / 120, why: '(1 − s)를 곱했어. 동기속도는 실제 속도보다 빨라야 하니까 나눠야 해.' },
          { v: (N * P) / (60 * (1 - s / 100)), why: '120 대신 60을 썼어. P가 극수일 땐 Ns = 120f/P야.' },
          { v: (N * P) / (120 * (1 + s / 100)), why: '1 + s로 나눴어. 회전수는 (1 − s)Ns야.' },
        ],
        conclusion: 'f = ' + n(N) + ' × ' + P + ' / (120 × ' + n(1 - s / 100) + ') = ' + q(f, 'Hz'),
        steps: [
          '실제 회전수 N은 동기속도 Ns의 (1 − s)배야. s = ' + n(s) + '% = ' + n(s / 100) + '.',
          '동기속도 Ns = N/(1 − s) = ' + n(N) + ' ÷ ' + n(1 - s / 100) + ' = ' + q((120 * f) / P, 'rpm') + '.',
          'Ns = 120f/P를 f에 대해 풀면 f = Ns·P/120 = ' + n((120 * f) / P) + ' × ' + P + ' ÷ 120 = ' + q(f, 'Hz') + '.',
        ],
        check: f + ' Hz, ' + P + '극이면 Ns = ' + n((120 * f) / P) + ' rpm, 여기에 (1 − ' + n(s / 100) + ')를 곱하면 ' + n(N) + ' rpm. 문제와 같아.',
        traps: ['인버터(VVVF)는 주파수를 바꿔 속도를 조절해. 주파수가 곧 속도라고 생각하면 돼.'],
      };
    },
  });

  T({
    id: 'mc2-slip-rotor-freq',
    concept: 'mc-im-slip',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([4, 6, 8]);
      const s = r.pick([2, 3, 4, 5, 6, 8, 10]);
      const N = ((120 * f) / P) * (1 - s / 100);
      if (!F.isNice(N, 1)) return null;
      const f2 = (s / 100) * f;
      return {
        params: { f, P, N },
        text: f + ' Hz, ' + P + '극 3상 유도전동기가 ' + q(N, 'rpm') + '으로 운전 중이야. 이때 회전자(2차) 권선에 흐르는 전류의 주파수는?',
        formula: 'f₂ = s·f,  s = (Ns − N)/Ns',
        unit: 'Hz',
        answer: f2,
        distractors: [
          { v: (1 - s / 100) * f, why: '(1 − s)f를 구했어. 회전자가 느끼는 주파수는 뒤처진 만큼인 s·f야.' },
          { v: f, why: '전원 주파수를 그대로 답했어. 회전자가 정지(s = 1)일 때만 2차 주파수가 f야.' },
          { v: s * f, why: '슬립을 %숫자 그대로 곱했어. ' + n(s) + '%는 ' + n(s / 100) + '이야.' },
          { v: (((120 * f) / P - N) / 60) * 1, why: '속도 차이를 초당 회전수로만 바꿨어. 주파수는 극쌍수 P/2를 더 곱해야 해(결국 s·f).' },
        ],
        conclusion: 's = ' + n(s / 100) + ' → f₂ = s·f = ' + n(s / 100) + ' × ' + f + ' = ' + q(f2, 'Hz'),
        steps: [
          '동기속도: Ns = 120f/P = 120 × ' + f + ' ÷ ' + P + ' = ' + q((120 * f) / P, 'rpm') + '.',
          '슬립: s = (Ns − N)/Ns = (' + n((120 * f) / P) + ' − ' + n(N) + ')/' + n((120 * f) / P) + ' = ' + n(s / 100) + '.',
          '회전자가 보기에 회전자계는 (Ns − N)만큼만 지나가. 그래서 2차 주파수는 f₂ = s·f = ' + q(f2, 'Hz') + '.',
        ],
        check: '운전 중 2차 주파수는 몇 Hz 수준으로 아주 낮아야 해. ' + n(f2) + ' Hz, 맞아.',
        traps: ['2차 주파수를 "슬립 주파수"라고도 해. 기동 순간(s = 1)에는 전원 주파수와 같아.'],
      };
    },
  });

  T({
    id: 'mc2-slip-rotor-emf',
    concept: 'mc-im-slip',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([4, 6, 8]);
      const s = r.pick([2, 3, 4, 5, 6, 8]);
      const E2 = r.pick([100, 150, 200, 250, 300, 400]);
      const Ns = (120 * f) / P;
      const N = Ns * (1 - s / 100);
      if (!F.isNice(N, 1)) return null;
      const ans = (s / 100) * E2;
      return {
        params: { f, P, N, E2 },
        text: '정지해 있을 때 2차 1상에 ' + q(E2, 'V') + '가 유기되는 ' + f + ' Hz, ' + P + '극 권선형 유도전동기가 있어. ' + q(N, 'rpm') + '으로 돌 때 2차 1상 유기기전력은?',
        formula: 'E₂ₛ = s·E₂',
        unit: 'V',
        answer: ans,
        distractors: [
          { v: E2, why: '정지 때 값을 그대로 답했어. 돌기 시작하면 자속을 자르는 속도가 줄어 기전력도 작아져.' },
          { v: (1 - s / 100) * E2, why: '(1 − s)를 곱했어. 기전력은 상대속도, 즉 s에 비례해.' },
          { v: E2 * (N / (Ns - N)), why: '회전수와 속도차의 비를 곱했어. E₂에는 s만 곱하면 돼.' },
          { v: (s / 100) * E2 * S3, why: '선간 값으로 바꿨어. 문제는 1상 값을 물었어.' },
        ],
        conclusion: 's = ' + n(s / 100) + ' → E₂ₛ = s·E₂ = ' + n(s / 100) + ' × ' + n(E2) + ' = ' + q(ans, 'V'),
        steps: [
          'Ns = 120f/P = ' + q(Ns, 'rpm') + ', 슬립 s = (' + n(Ns) + ' − ' + n(N) + ')/' + n(Ns) + ' = ' + n(s / 100) + '.',
          '기전력은 도체가 자속을 자르는 빠르기에 비례해. 정지 때는 Ns 전부, 회전 중에는 (Ns − N) = sNs만큼만 잘라.',
          'E₂ₛ = s·E₂ = ' + n(s / 100) + ' × ' + n(E2) + ' = ' + q(ans, 'V') + '.',
        ],
        check: 'N = 0(정지)이면 s = 1이라 ' + n(E2) + ' V, N = Ns이면 0 V. 두 끝값과 맞아.',
        traps: ['회전 중에는 2차 기전력 sE₂, 2차 주파수 sf, 2차 리액턴스 sx₂ — 셋 다 s배야. 저항 r₂만 그대로야.'],
      };
    },
  });

  T({
    id: 'mc2-slip-rotor-current',
    concept: 'mc-im-slip',
    gen(r) {
      const E2 = r.pick([100, 200, 250, 300]);
      const s = r.pick([0.04, 0.05, 0.1]);
      const k = r.pick([0.02, 0.04, 0.05, 0.1]);
      const [a, b] = r.pick([[3, 4], [4, 3]]);
      const r2 = Number((a * k).toFixed(3));
      const x2 = Number(((b * k) / s).toFixed(3));
      if (!F.isNice(x2, 2)) return null;
      const I = (s * E2) / Math.hypot(r2, s * x2);
      return {
        params: { E2, s, r2, x2 },
        text: '2차 1상의 저항 ' + q(r2, 'Ω') + ', 정지 시 리액턴스 ' + q(x2, 'Ω') + ', 정지 시 유기기전력 ' + q(E2, 'V') + '인 유도전동기가 슬립 ' + n(s * 100) + '%로 돌고 있어. 2차 1상 전류는?',
        formula: 'I₂ = sE₂ / √(r₂² + (s·x₂)²)',
        unit: 'A',
        answer: I,
        distractors: [
          { v: E2 / Math.hypot(r2, x2), why: '정지(기동) 순간의 전류를 구했어. 운전 중에는 기전력과 리액턴스에 s를 곱해.' },
          { v: (s * E2) / Math.hypot(r2, x2), why: '리액턴스에 s를 안 곱했어. 2차 주파수가 sf라서 리액턴스는 s·x₂야.' },
          { v: (s * E2) / r2, why: '리액턴스를 무시했어.' },
          { v: E2 / Math.hypot(r2, s * x2), why: '기전력에 s를 안 곱했어. 회전 중 2차 기전력은 sE₂야.' },
          { v: (s * E2) / (r2 + s * x2), why: '저항과 리액턴스를 그냥 더했어. 90° 차이라서 제곱해 더하고 √를 씌워.' },
        ],
        conclusion: 'I₂ = ' + n(s * E2) + ' / √(' + n(r2) + '² + ' + n(s * x2) + '²) = ' + q(I, 'A'),
        steps: [
          '회전 중 2차 기전력: sE₂ = ' + n(s) + ' × ' + n(E2) + ' = ' + q(s * E2, 'V') + '.',
          '회전 중 2차 리액턴스: s·x₂ = ' + n(s) + ' × ' + n(x2) + ' = ' + q(s * x2, 'Ω') + ' (주파수가 sf로 줄어서).',
          '2차 임피던스: √(r₂² + (sx₂)²) = √(' + n(r2) + '² + ' + n(s * x2) + '²) = ' + q(Math.hypot(r2, s * x2), 'Ω') + '.',
          'I₂ = ' + n(s * E2) + ' ÷ ' + n(Math.hypot(r2, s * x2)) + ' = ' + q(I, 'A') + '.',
        ],
        check: '분자·분모를 s로 나눈 식 E₂/√((r₂/s)² + x₂²) = ' + n(E2) + '/√(' + n(r2 / s) + '² + ' + n(x2) + '²)도 같은 값이 나와.',
        traps: ['운전 중에는 r₂는 그대로, E₂와 x₂에만 s가 붙어.'],
      };
    },
  });

  T({
    id: 'mc2-slip-plugging',
    concept: 'mc-im-slip',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([4, 6, 8]);
      const s = r.pick([2, 3, 4, 5, 6, 8, 10]);
      const Ns = (120 * f) / P;
      const N = Ns * (1 - s / 100);
      if (!F.isNice(N, 1)) return null;
      const ans = 2 - s / 100;
      return {
        params: { f, P, N },
        text: f + ' Hz, ' + P + '극 3상 유도전동기가 ' + q(N, 'rpm') + '으로 돌다가 전원 3선 중 2선을 서로 바꿔 역상제동을 걸었어. 바꾼 직후(속도가 변하기 전)의 슬립은?',
        formula: 's′ = (Ns + N)/Ns = 2 − s',
        unit: '',
        decimals: 3,
        answer: ans,
        distractors: [
          { v: s / 100, why: '제동 전의 슬립이야. 선을 바꾸면 회전자계 방향이 반대가 돼.' },
          { v: 1 - s / 100, why: '1 − s(= N/Ns)를 답했어. 회전자계가 반대로 도니까 속도 차는 Ns + N이야.' },
          { v: 1 + s / 100, why: '1 + s로 계산했어. (Ns + N)/Ns = 1 + N/Ns = 2 − s야.' },
          { v: 2 + s / 100, why: '2 + s로 계산했어. N = (1 − s)Ns라서 1 + (1 − s) = 2 − s야.' },
        ],
        conclusion: 's′ = 2 − ' + n(s / 100) + ' = ' + n(ans, 3),
        steps: [
          '제동 전: Ns = ' + n(Ns) + ' rpm, s = (' + n(Ns) + ' − ' + n(N) + ')/' + n(Ns) + ' = ' + n(s / 100) + '.',
          '두 선을 바꾸면 회전자계가 반대로 돌아. 회전자계 기준으로 회전자 속도는 −N이야.',
          's′ = (Ns − (−N))/Ns = (' + n(Ns) + ' + ' + n(N) + ')/' + n(Ns) + ' = ' + n(ans, 3) + '.',
        ],
        check: '제동기 영역은 1 < s < 2야. ' + n(ans, 3) + '는 그 안에 있어.',
        traps: ['역상제동(플러깅)은 슬립이 2에 가까운 값에서 시작해. 멈추는 순간 전원을 끊지 않으면 반대로 돌아.'],
      };
    },
  });

  T({
    id: 'mc2-slip-change',
    concept: 'mc-im-slip',
    gen(r) {
      const mode = r.pick(['f', 'P']);
      const s = r.pick([2, 3, 4, 5]);
      if (mode === 'f') {
        const [f1, f2] = r.pick([[60, 50], [50, 60], [60, 40], [60, 30], [50, 40]]);
        const P = r.pick([4, 6, 8]);
        const N1 = ((120 * f1) / P) * (1 - s / 100);
        const N2 = (N1 * f2) / f1;
        if (!F.isNice(N1, 1) || !F.isNice(N2, 1)) return null;
        return {
          params: { mode, a: f1, b: f2, N1 },
          text: f1 + ' Hz에서 ' + q(N1, 'rpm') + '으로 도는 3상 유도전동기가 있어. 극수와 슬립이 그대로이고 주파수만 ' + f2 + ' Hz가 되면 회전수는?',
          formula: 'N = (1 − s)·120f/P → N ∝ f',
          unit: 'rpm',
          answer: N2,
          distractors: [
            { v: (N1 * f1) / f2, why: '반비례로 계산했어. 속도는 주파수에 비례해.' },
            { v: N1, why: '주파수가 바뀌어도 속도가 같다고 봤어. 회전자계 속도 자체가 바뀌어.' },
            { v: (120 * f2) / P, why: '새 동기속도를 답했어. 슬립만큼은 여전히 느려.' },
            { v: (N1 * f2 * f2) / (f1 * f1), why: '주파수비를 제곱했어. 속도는 주파수에 1제곱 비례야.' },
          ],
          conclusion: 'N₂ = ' + n(N1) + ' × ' + f2 + '/' + f1 + ' = ' + q(N2, 'rpm'),
          steps: ['N = (1 − s)·120f/P에서 s와 P가 그대로면 N은 f에 비례해.', 'N₂ = N₁ × f₂/f₁ = ' + n(N1) + ' × ' + f2 + ' ÷ ' + f1 + ' = ' + q(N2, 'rpm') + '.'],
          check: '주파수를 ' + (f2 < f1 ? '낮췄으니 느려져야' : '높였으니 빨라져야') + ' 해. ' + n(N2) + (f2 < f1 ? ' < ' : ' > ') + n(N1) + ', 맞아.',
          traps: ['60 Hz용 전동기를 50 Hz에 쓰면 속도가 5/6로 줄어.'],
        };
      }
      const f = r.pick([50, 60]);
      const [P1, P2] = r.pick([[4, 8], [8, 4], [4, 6], [6, 4], [6, 12], [12, 6]]);
      const N1 = ((120 * f) / P1) * (1 - s / 100);
      const N2 = (N1 * P1) / P2;
      if (!F.isNice(N1, 1) || !F.isNice(N2, 1)) return null;
      return {
        params: { mode, a: P1, b: P2, N1 },
        text: '극수 변환 전동기가 ' + P1 + '극으로 ' + q(N1, 'rpm') + '에서 돌고 있어. 같은 전원에서 ' + P2 + '극으로 바꾸고 슬립이 같다면 회전수는?',
        formula: 'N = (1 − s)·120f/P → N ∝ 1/P',
        unit: 'rpm',
        answer: N2,
        distractors: [
          { v: (N1 * P2) / P1, why: '극수에 비례한다고 봤어. 속도는 극수에 반비례해.' },
          { v: N1, why: '극수를 바꾸면 동기속도가 바뀌어.' },
          { v: (120 * f) / P2, why: f + ' Hz의 동기속도를 답했어. 슬립만큼 느려.' },
          { v: (N1 * P1 * P1) / (P2 * P2), why: '극수비를 제곱했어. 1제곱 반비례야.' },
        ],
        conclusion: 'N₂ = ' + n(N1) + ' × ' + P1 + '/' + P2 + ' = ' + q(N2, 'rpm'),
        steps: ['주파수와 슬립이 같으면 N은 극수 P에 반비례해.', 'N₂ = N₁ × P₁/P₂ = ' + n(N1) + ' × ' + P1 + ' ÷ ' + P2 + ' = ' + q(N2, 'rpm') + '.'],
        check: '극수 × 속도가 같아야 해: ' + P1 + ' × ' + n(N1) + ' = ' + P2 + ' × ' + n(N2) + '. 맞아.',
        traps: ['극수 변환은 주로 농형 전동기의 속도를 계단식으로 바꿀 때 써.'],
      };
    },
  });

  const CASCADE = {
    add: { name: '직렬 종속(두 전동기의 회전자계 방향이 같게 연결)', short: '직렬 종속', f: (f, a, b) => (120 * f) / (a + b), say: '120f/(P₁ + P₂)' },
    sub: { name: '차동 종속(두 전동기의 회전자계 방향이 반대가 되게 연결)', short: '차동 종속', f: (f, a, b) => (120 * f) / (a - b), say: '120f/(P₁ − P₂)' },
    par: { name: '병렬 종속', short: '병렬 종속', f: (f, a, b) => (240 * f) / (a + b), say: '2 × 120f/(P₁ + P₂)' },
  };
  T({
    id: 'mc2-slip-cascade',
    concept: 'mc-im-slip',
    gen(r) {
      const mode = r.pick(['add', 'sub', 'par']);
      const f = r.pick([50, 60]);
      const P1 = r.pick([6, 8, 10, 12]);
      const P2 = r.pick([2, 4, 6, 8]);
      if (P1 <= P2) return null;
      const C = CASCADE[mode];
      const ans = C.f(f, P1, P2);
      if (!F.isNice(ans, 1)) return null;
      const others = Object.keys(CASCADE).filter((k) => k !== mode);
      return {
        params: { mode, f, P1, P2 },
        text: '극수가 ' + P1 + '극, ' + P2 + '극인 유도전동기 2대를 축을 직결해 ' + C.name + '으로 속도를 제어해. 전원이 ' + f + ' Hz일 때 무부하 속도(슬립 무시)는?',
        formula: '직렬 종속 120f/(P₁+P₂), 차동 종속 120f/(P₁−P₂), 병렬 종속 2×120f/(P₁+P₂)',
        unit: 'rpm',
        answer: ans,
        distractors: others
          .map((k) => ({ v: CASCADE[k].f(f, P1, P2), why: CASCADE[k].short + '의 식(' + CASCADE[k].say + ')을 썼어.' }))
          .concat([
            { v: (120 * f) / P1, why: P1 + '극 전동기 한 대만의 동기속도야.' },
            { v: (120 * f) / P2, why: P2 + '극 전동기 한 대만의 동기속도야.' },
          ]),
        conclusion: C.short + ': N = ' + C.say + ' = ' + q(ans, 'rpm'),
        steps: ['종속접속은 2대를 함께 묶어 극수가 다른 한 대처럼 만드는 속도 제어법이야.', C.short + '의 속도: ' + C.say + '.', 'f = ' + f + ', P₁ = ' + P1 + ', P₂ = ' + P2 + '를 넣으면 ' + q(ans, 'rpm') + '.'],
        check: mode === 'add' ? '직렬 종속은 극수가 더해지니까 각 전동기 단독 속도보다 느려야 해. 맞아.' : mode === 'sub' ? '차동 종속은 극수가 빠지니까 큰 쪽 전동기 단독 속도보다 빨라져. 맞아.' : '병렬 종속은 평균 극수 (P₁+P₂)/2 = ' + n((P1 + P2) / 2) + '극의 동기속도와 같아.',
        traps: ['직렬은 더하기, 차동은 빼기, 병렬은 평균 극수라고 외우면 돼.'],
      };
    },
  });

  const SLIP_STATE = {
    motor: { code: 1, label: '전동기로 동작 (0 < s < 1)', note: '회전자계와 같은 방향으로 동기속도보다 느리게' },
    gen: { code: 2, label: '발전기로 동작 (s < 0)', note: '회전자계와 같은 방향으로 동기속도보다 빠르게' },
    brake: { code: 3, label: '제동기로 동작 (s > 1)', note: '회전자계와 반대 방향으로' },
    sync: { code: 4, label: '토크가 생기지 않음 (s = 0)', note: '회전자계와 정확히 같은 속도' },
  };
  T({
    id: 'mc2-slip-state',
    concept: 'mc-im-slip',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([4, 6, 8]);
      const Ns = (120 * f) / P;
      const state = r.pick(['motor', 'gen', 'brake', 'sync']);
      const k = state === 'motor' ? r.pick([0.95, 0.96, 0.98]) : state === 'gen' ? r.pick([1.02, 1.04, 1.05]) : state === 'brake' ? r.pick([0.2, 0.5, 0.8]) : 1;
      const N = Math.round(Ns * k * 10) / 10;
      const dir = state === 'brake' ? '반대' : '같은';
      const signed = state === 'brake' ? -N : N;
      const s = (Ns - signed) / Ns;
      const A = SLIP_STATE[state];
      return {
        params: { f, P, N, rev: state === 'brake' },
        kind: 'expr',
        text: f + ' Hz, ' + P + '극 유도기의 회전자를 회전자계와 ' + dir + ' 방향으로 ' + q(N, 'rpm') + '으로 돌리고 있어(전원은 연결된 상태). 이 유도기의 상태는?',
        formula: 's = (Ns − N)/Ns (회전자계 반대 방향이면 N은 음수)',
        answer: opt(A.label, A.code),
        distractors: Object.keys(SLIP_STATE)
          .filter((x) => x !== state)
          .map((x) => opt(SLIP_STATE[x].label, SLIP_STATE[x].code, '그 상태는 회전자가 ' + SLIP_STATE[x].note + ' 돌 때야. 지금 슬립은 ' + n(s, 3) + '이야.')),
        conclusion: 's = ' + n(s, 3) + ' → ' + A.label,
        steps: [
          '동기속도: Ns = 120f/P = ' + q(Ns, 'rpm') + '.',
          '슬립: s = (Ns − N)/Ns. 회전자계와 ' + dir + ' 방향이니까 N = ' + n(signed) + ' rpm → s = (' + n(Ns) + ' − (' + n(signed) + '))/' + n(Ns) + ' = ' + n(s, 3) + '.',
          '0 < s < 1이면 전동기, s < 0이면 발전기, s > 1이면 제동기, s = 0이면 상대속도가 없어 토크가 안 생겨. 그래서 답은 "' + A.label + '".',
        ],
        check: '회전자가 ' + A.note + ' 도는 경우와 일치해.',
        traps: ['부호를 볼 땐 "회전자계 방향을 +"로 정해 놓고 N에 부호를 붙여.'],
      };
    },
  });

  // ═════════ 동기기 ═════════
  T({
    id: 'mc2-sync-emf',
    concept: 'mc-sync',
    gen(r) {
      const f = r.pick([50, 60]);
      const Nt = r.pick([100, 120, 150, 200, 250, 300]);
      const phi = r.pick([0.05, 0.08, 0.1, 0.15, 0.2]);
      const kw = r.pick([0.9, 0.92, 0.95, 0.96]);
      const E = 4.44 * kw * f * Nt * phi;
      const V = S3 * E;
      return {
        params: { f, Nt, phi, kw },
        text: 'Y결선 3상 동기발전기가 있어. 주파수 ' + q(f, 'Hz') + ', 1상 직렬 권수 ' + Nt + '회, 극당 자속 ' + q(phi, 'Wb') + ', 권선계수 ' + n(kw) + '일 때 무부하 선간전압은 약 몇 V야? (계수 4.44 사용)',
        formula: 'E(상) = 4.44·kw·f·N·Φ,  Y결선 선간 = √3·E',
        unit: 'V',
        decimals: 0,
        answer: V,
        distractors: [
          { v: E, why: '상전압에서 멈췄어. Y결선의 선간전압은 √3배야.' },
          { v: 3 * E, why: '√3이 아니라 3을 곱했어.' },
          { v: S3 * 4.44 * f * Nt * phi, why: '권선계수 kw를 빠뜨렸어.' },
          { v: E / S3, why: '√3으로 나눴어. Y결선은 선간이 상전압보다 커.' },
          { v: (S3 * E) / 2, why: '4.44 대신 2.22를 썼어. N이 권수(turn)일 때는 4.44야.' },
        ],
        conclusion: 'V = √3 × 4.44 × ' + n(kw) + ' × ' + f + ' × ' + Nt + ' × ' + n(phi) + ' ≈ ' + q(V, 'V', 0),
        steps: [
          '1상 유기기전력: E = 4.44·kw·f·N·Φ. (N은 1상에 직렬로 감긴 권수, kw는 분포·단절 때문에 줄어드는 비율)',
          'E = 4.44 × ' + n(kw) + ' × ' + f + ' × ' + Nt + ' × ' + n(phi) + ' ≈ ' + q(E, 'V', 1) + '.',
          'Y결선이라 선간전압 = √3 × E ≈ ' + q(V, 'V', 0) + '.',
        ],
        check: 'V/√3 = ' + n(V / S3, 1) + ' V가 상전압이고, 이 값이 4.44·kw·fNΦ와 같아.',
        traps: ['문제가 "상전압(유기기전력)"을 물었는지 "선간전압"을 물었는지 꼭 확인해.'],
      };
    },
  });

  T({
    id: 'mc2-sync-dist',
    concept: 'mc-sync',
    gen(r) {
      const P = r.pick([4, 6, 8, 10, 12]);
      const qn = r.pick([2, 3, 4, 5]);
      const slots = 3 * P * qn;
      const kd = 0.5 / (qn * Math.sin((30 / qn) * DEG));
      return {
        params: { P, slots },
        text: P + '극, 전체 슬롯 ' + slots + '개인 3상 동기발전기의 전기자를 분포권으로 감았어. 기본파의 분포권 계수는 약 얼마야?',
        formula: 'kd = sin(π/2m) / (q·sin(π/2mq)),  q = 슬롯 수/(극수 × 상수)',
        unit: '',
        decimals: 3,
        answer: kd,
        distractors: [
          { v: 1 / (qn * Math.sin((30 / qn) * DEG)), why: '분자의 sin(π/2m) = sin30° = 0.5를 빠뜨렸어.' },
          { v: 0.5 / Math.sin((30 / qn) * DEG), why: '분모의 q를 빠뜨렸어.' },
          { v: Math.sin(60 * DEG) / (qn * Math.sin((60 / qn) * DEG)), why: '상수 m = 3 대신 다른 각도(π/m = 60°)를 넣었어. π/2m = 30°야.' },
          { v: 1 / kd, why: '분자와 분모를 뒤집었어. 분포권 계수는 1보다 작아.' },
        ],
        conclusion: 'q = ' + qn + ' → kd = sin30° / (' + qn + '·sin(30°/' + qn + ')) ≈ ' + n(kd, 3),
        steps: [
          '매극 매상 슬롯 수 q = 슬롯 수 ÷ (극수 × 상수) = ' + slots + ' ÷ (' + P + ' × 3) = ' + qn + '.',
          '3상이니까 m = 3, π/2m = 30°. 분자는 sin30° = 0.5.',
          '분모는 q·sin(30°/q) = ' + qn + ' × sin' + n(30 / qn, 2) + '° ≈ ' + n(qn * Math.sin((30 / qn) * DEG), 4) + '.',
          'kd ≈ 0.5 ÷ ' + n(qn * Math.sin((30 / qn) * DEG), 4) + ' ≈ ' + n(kd, 3) + '.',
        ],
        check: '분포권 계수는 1보다 약간 작아야 해. 3상에서는 0.955~0.966 사이가 나와. 맞아.',
        traps: ['q를 구할 때 상수 3으로도 나눠야 해. 슬롯 ÷ 극수만 하면 안 돼.'],
      };
    },
  });

  T({
    id: 'mc2-sync-pitch',
    concept: 'mc-sync',
    gen(r) {
      const tau = r.pick([6, 9, 12, 15, 18]);
      const y = r.int(Math.ceil((tau * 2) / 3), tau - 1);
      const beta = y / tau;
      const kp = Math.sin((beta * PI) / 2);
      return {
        params: { tau, y },
        text: '극 간격이 ' + tau + '슬롯인 교류 발전기에서 코일 간격을 ' + y + '슬롯으로 감았어. 기본파의 단절권 계수는 약 얼마야?',
        formula: 'kp = sin(βπ/2),  β = 코일 간격/극 간격',
        unit: '',
        decimals: 3,
        answer: kp,
        distractors: [
          { v: beta, why: '단절비 β를 그대로 답했어. 계수는 sin(β × 90°)야.' },
          { v: Math.cos((beta * PI) / 2), why: 'sin 대신 cos을 썼어.' },
          { v: Math.sin((beta * PI) / 3), why: '각도를 β × 60°로 계산했어. βπ/2 = β × 90°야.' },
          { v: 1 / kp, why: '역수를 답했어. 단절권 계수는 1보다 작아.' },
          { v: kp * kp, why: '계수를 제곱했어.' },
        ],
        conclusion: 'β = ' + y + '/' + tau + ' → kp = sin(' + n(beta * 90, 2) + '°) ≈ ' + n(kp, 3),
        steps: [
          '단절비 β = 코일 간격 ÷ 극 간격 = ' + y + ' ÷ ' + tau + ' ≈ ' + n(beta, 4) + '.',
          '단절권 계수 kp = sin(βπ/2) = sin(' + n(beta, 4) + ' × 90°) = sin' + n(beta * 90, 2) + '°.',
          'kp ≈ ' + n(kp, 3) + '.',
        ],
        check: '전절권(β = 1)이면 kp = sin90° = 1. 단절권은 1보다 작아야 해. 맞아.',
        traps: ['단절권은 기전력이 조금 줄지만 고조파를 없애 파형이 좋아지고 구리도 절약돼.'],
      };
    },
  });

  T({
    id: 'mc2-sync-harmonic',
    concept: 'mc-sync',
    gen(r) {
      const h = r.pick([3, 5, 7]);
      const k = r.pick([2, 3, 4]);
      const tau = h * k;
      const y = tau - k;
      return {
        params: { h, tau },
        text: '극 간격이 ' + tau + '슬롯인 교류 발전기야. 단절권(코일 간격이 극 간격보다 좁음)으로 제' + h + '고조파 기전력을 없애면서 전절권에 가장 가깝게 감으려면 코일 간격은 몇 슬롯이야?',
        formula: 'kph = sin(h·βπ/2) = 0 → β = (h − 1)/h',
        unit: '슬롯',
        answer: y,
        distractors: [
          { v: k, why: '줄여야 하는 양(극 간격의 1/' + h + ')을 답했어. 코일 간격은 그만큼 뺀 값이야.' },
          { v: tau, why: '전절권이야. 전절권은 고조파가 그대로 남아.' },
          { v: tau - 1, why: '1슬롯만 줄였어. 극 간격의 1/' + h + '만큼 줄여야 해.' },
          { v: tau - 2 * k, why: '극 간격의 2/' + h + '을 줄였어. 이러면 제' + h + '고조파가 없어지지 않아.' },
          { v: tau + k, why: '늘렸어(장절권). 문제는 단절권이야.' },
        ],
        conclusion: 'β = (' + h + ' − 1)/' + h + ' → 코일 간격 = ' + tau + ' × ' + (h - 1) + '/' + h + ' = ' + q(y, '슬롯'),
        steps: [
          '제h고조파의 단절권 계수는 sin(h·β×90°)야. 이 값이 0이면 그 고조파가 사라져.',
          '1보다 작으면서 1에 가장 가까운 β는 h·β = h − 1, 즉 β = (h − 1)/h = ' + (h - 1) + '/' + h + '.',
          '코일 간격 = 극 간격 × β = ' + tau + ' × ' + (h - 1) + '/' + h + ' = ' + q(y, '슬롯') + '.',
        ],
        check: 'sin(' + h + ' × ' + (h - 1) + '/' + h + ' × 90°) = sin(' + (h - 1) * 90 + '°) = 0. 제' + h + '고조파가 사라져.',
        traps: ['제5고조파는 β ≈ 0.8, 제7고조파는 β ≈ 0.857.'],
      };
    },
  });

  T({
    id: 'mc2-sync-circ',
    concept: 'mc-sync',
    gen(r) {
      const E2 = r.pick([3000, 3200, 3300, 3500, 3800]);
      const dE = r.pick([80, 100, 160, 200, 300, 400]);
      const Xs = r.pick([4, 5, 8, 10]);
      const E1 = E2 + dE;
      const I = dE / (2 * Xs);
      return {
        params: { E1, E2, Xs },
        text: '1상 동기리액턴스가 ' + q(Xs, 'Ω') + '로 같은 3상 동기발전기 2대를 무부하로 병렬운전 중이야. 1상 유기기전력이 각각 ' + q(E1, 'V') + ', ' + q(E2, 'V') + '(위상은 같음)일 때 두 발전기 사이에 흐르는 무효 순환전류는? (저항 무시)',
        formula: 'Ic = (E₁ − E₂)/(2Xs)',
        unit: 'A',
        answer: I,
        distractors: [
          { v: dE / Xs, why: '리액턴스를 한 대분만 넣었어. 순환전류는 두 발전기의 Xs를 직렬로 지나가.' },
          { v: (E1 + E2) / (2 * Xs), why: '기전력을 더했어. 순환전류는 차이 전압 때문에 흘러.' },
          { v: dE / (2 * Xs) / S3, why: '√3으로 나눴어. 1상 값으로 주어졌으니 그대로 계산해.' },
          { v: (2 * dE) / Xs, why: 'Xs를 병렬로 합쳤어. 두 대의 Xs는 직렬이야.' },
        ],
        conclusion: 'Ic = (' + n(E1) + ' − ' + n(E2) + ') / (2 × ' + n(Xs) + ') = ' + q(I, 'A'),
        steps: [
          '두 기전력의 차 E₁ − E₂ = ' + n(dE) + ' V가 순환전류를 흘려.',
          '전류가 지나가는 길은 발전기 1 → 발전기 2라서 리액턴스가 ' + n(Xs) + ' + ' + n(Xs) + ' = ' + n(2 * Xs) + ' Ω.',
          'Ic = ' + n(dE) + ' ÷ ' + n(2 * Xs) + ' = ' + q(I, 'A') + '.',
        ],
        check: '각 발전기 단자전압이 같아야 해: E₁ − Ic·Xs = ' + n(E1 - I * Xs) + ' V, E₂ + Ic·Xs = ' + n(E2 + I * Xs) + ' V. 같아.',
        traps: ['기전력 크기 차이 → 무효 순환전류, 위상 차이 → 유효(동기화) 전류.'],
      };
    },
  });

  T({
    id: 'mc2-sync-phase-diff',
    concept: 'mc-sync',
    gen(r) {
      const mode = r.pick(['I', 'P']);
      const E = r.pick([2000, 3000, 3300, 4000, 6000]);
      const Xs = r.pick([4, 5, 8, 10, 12]);
      const d = r.pick([10, 20, 30, 40, 60]);
      const I = (E * Math.sin((d / 2) * DEG)) / Xs;
      const P = (E * E * Math.sin(d * DEG)) / (2 * Xs) / 1000;
      const common = '1상 유기기전력이 ' + q(E, 'V') + '로 같고 1상 동기리액턴스가 ' + q(Xs, 'Ω') + '인 두 3상 동기발전기가 병렬운전 중이야. 두 기전력의 위상이 ' + d + '° 벌어졌을 때 ';
      if (mode === 'I')
        return {
          params: { mode, E, Xs, d },
          text: common + '흐르는 동기화 전류(유효 순환전류)는 약 몇 A야? (저항 무시)',
          formula: 'Is = E·sin(δ/2)/Xs',
          unit: 'A',
          decimals: 1,
          answer: I,
          distractors: [
            { v: (E * Math.sin(d * DEG)) / Xs, why: 'δ/2 대신 δ를 그대로 넣었어.' },
            { v: (2 * E * Math.sin((d / 2) * DEG)) / Xs, why: '리액턴스 2Xs로 나누지 않고 Xs로만 나눴어. 차이전압 2E sin(δ/2)를 2Xs로 나눠.' },
            { v: (E * Math.sin((d / 2) * DEG)) / (2 * Xs), why: '차이전압의 2를 빠뜨렸어. 차이전압은 2E·sin(δ/2)야.' },
            { v: (E * Math.cos((d / 2) * DEG)) / Xs, why: 'sin 대신 cos을 썼어. 위상차가 0이면 전류도 0이어야 해.' },
          ],
          conclusion: 'Is = ' + n(E) + ' × sin' + n(d / 2) + '° / ' + n(Xs) + ' ≈ ' + q(I, 'A', 1),
          steps: ['크기가 같고 위상이 δ만큼 다른 두 기전력의 차는 2E·sin(δ/2)야.', '순환전류는 두 대의 리액턴스 2Xs를 지나: Is = 2E sin(δ/2)/(2Xs) = E sin(δ/2)/Xs.', 'Is = ' + n(E) + ' × sin' + n(d / 2) + '° ÷ ' + n(Xs) + ' ≈ ' + q(I, 'A', 1) + '.'],
          check: 'δ = 0이면 전류 0, δ가 커질수록 전류가 커져. 식과 맞아.',
          traps: ['동기화 전류는 앞선 발전기를 늦추고 뒤진 발전기를 당겨서 다시 위상을 맞춰.'],
        };
      return {
        params: { mode, E, Xs, d },
        text: common + '앞선 발전기에서 뒤진 발전기로 넘어가는 1상당 전력(수수전력)은 약 몇 kW야? (저항 무시)',
        formula: 'Ps = E²·sinδ/(2Xs) (1상당)',
        unit: 'kW',
        decimals: 1,
        answer: P,
        distractors: [
          { v: 2 * P, why: '2Xs가 아니라 Xs로 나눴어. 전류는 두 대의 리액턴스를 지나.' },
          { v: 3 * P, why: '3상 전체 값이야. 문제는 1상당 전력을 물었어.' },
          { v: (E * E * Math.sin((d / 2) * DEG)) / (2 * Xs) / 1000, why: 'sinδ 대신 sin(δ/2)를 썼어. sin(δ/2)는 전류 식에 나와.' },
          { v: (E * E * Math.cos(d * DEG)) / (2 * Xs) / 1000, why: 'sin 대신 cos을 썼어.' },
        ],
        conclusion: 'Ps = ' + n(E) + '² × sin' + d + '° / (2 × ' + n(Xs) + ') ≈ ' + q(P, 'kW', 1),
        steps: ['위상이 다르면 앞선 쪽에서 뒤진 쪽으로 유효전력이 넘어가.', '1상당 수수전력 Ps = E²·sinδ/(2Xs).', 'Ps = ' + n(E) + '² × sin' + d + '° ÷ ' + n(2 * Xs) + ' ≈ ' + n(P * 1000, 0) + ' W = ' + q(P, 'kW', 1) + '.'],
        check: 'δ = 0이면 주고받는 전력이 없어야 해. sin0 = 0이라 맞아.',
        traps: ['발전기 1대와 큰 계통 사이의 식 EV sinδ/Xs와 헷갈리지 마. 같은 발전기 2대 사이는 분모가 2Xs야.'],
      };
    },
  });

  const REACT = {
    cross: { code: 1, label: '교차 자화 작용(횡축 반작용)' },
    demag: { code: 2, label: '감자 작용(자속 감소)' },
    mag: { code: 3, label: '증자 작용(자속 증가)' },
    none: { code: 4, label: '전기자 반작용이 생기지 않음' },
  };
  T({
    id: 'mc2-sync-reaction',
    concept: 'mc-sync',
    gen(r) {
      const machine = r.pick(['gen', 'motor']);
      const phase = r.pick(['same', 'lag', 'lead']);
      const base = machine === 'gen' ? '유기기전력' : '공급(단자) 전압';
      const phaseText = phase === 'same' ? base + '과 동상' : base + '보다 90° ' + (phase === 'lag' ? '뒤진' : '앞선') + ' 위상';
      const ans = phase === 'same' ? 'cross' : (machine === 'gen') === (phase === 'lag') ? 'demag' : 'mag';
      const A = REACT[ans];
      const M = machine === 'gen' ? '동기발전기' : '동기전동기';
      const why = {
        cross: '교차 자화는 전류가 전압과 동상(역률 1)일 때야.',
        demag: '감자 작용은 발전기에서는 뒤진 전류, 전동기에서는 앞선 전류일 때야.',
        mag: '증자 작용은 발전기에서는 앞선 전류, 전동기에서는 뒤진 전류일 때야.',
        none: '전기자 전류가 흐르면 그 전류가 자속을 만들어서 반드시 반작용이 있어.',
      };
      return {
        params: { machine, phase },
        kind: 'expr',
        text: M + '에서 전기자 전류가 ' + phaseText + '으로 흘러. 이때 전기자 반작용은?',
        formula: '발전기: 뒤진 전류 감자, 앞선 전류 증자 (전동기는 반대), 동상은 교차 자화',
        answer: opt(A.label, A.code),
        distractors: Object.keys(REACT)
          .filter((x) => x !== ans)
          .map((x) => opt(REACT[x].label, REACT[x].code, why[x])),
        conclusion: M + ' + ' + (phase === 'same' ? '동상 전류' : phase === 'lag' ? '뒤진 전류' : '앞선 전류') + ' → ' + A.label,
        steps: [
          '전기자 반작용은 전기자 전류가 만든 자속이 계자 자속에 영향을 주는 현상이야. 전류의 위상에 따라 방향이 달라져.',
          '동상이면 계자 자속과 직각 방향(횡축)으로 작용해서 교차 자화.',
          '발전기는 뒤진 전류면 계자를 깎고(감자), 앞선 전류면 돕는다(증자). 전동기는 전류 방향이 반대라 결과도 반대야.',
          '그래서 이 경우는 ' + A.label + '.',
        ],
        check: machine === 'gen' ? '발전기에 콘덴서(앞선) 부하를 걸면 전압이 올라가는 것(증자)과 연결해 확인해.' : '동기전동기는 발전기의 결과를 뒤집으면 돼.',
        traps: ['"발전기 L → 감자, C → 증자" 하나만 외우고 전동기는 뒤집어.'],
      };
    },
  });

  T({
    id: 'mc2-sync-torque',
    concept: 'mc-sync',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([4, 6, 8, 10, 12, 20]);
      const PkW = r.pick([50, 100, 150, 200, 300, 500, 1000]);
      const Ns = (120 * f) / P;
      const Tq = (PkW * 1000 * 60) / (2 * PI * Ns);
      return {
        params: { f, P, PkW },
        text: f + ' Hz 전원에서 운전하는 ' + P + '극 동기전동기의 출력이 ' + q(PkW, 'kW') + '야. 토크는 약 몇 N·m야?',
        formula: 'T = P/ω = 60P/(2πNs),  Ns = 120f/P',
        unit: 'N·m',
        decimals: 1,
        answer: Tq,
        distractors: [
          { v: (PkW * 1000 * 60) / Ns, why: '2π를 빠뜨렸어. ω = 2πNs/60이야.' },
          { v: (PkW * 1000) / (2 * PI * Ns), why: '60을 빠뜨렸어. rpm을 초당 회전수로 바꿔야 해.' },
          { v: Tq / 2, why: '동기속도를 240f/P처럼 2배로 잡았어.' },
          { v: Tq * 2, why: '동기속도를 60f/P로 잡았어. Ns = 120f/P야.' },
          { v: Tq / 9.8, why: 'kg·m 단위 값이야. 문제는 N·m를 물었어.' },
        ],
        conclusion: 'Ns = ' + n(Ns) + ' rpm → T = 60 × ' + n(PkW * 1000) + ' / (2π × ' + n(Ns) + ') ≈ ' + q(Tq, 'N·m', 1),
        steps: [
          '동기전동기는 슬립 없이 동기속도로 돌아: Ns = 120 × ' + f + ' ÷ ' + P + ' = ' + q(Ns, 'rpm') + '.',
          '각속도 ω = 2πNs/60 ≈ ' + n((2 * PI * Ns) / 60, 2) + ' rad/s.',
          '토크 T = 출력 ÷ ω = ' + n(PkW * 1000) + ' ÷ ' + n((2 * PI * Ns) / 60, 2) + ' ≈ ' + q(Tq, 'N·m', 1) + '.',
        ],
        check: 'T × ω ≈ ' + n(PkW * 1000) + ' W로 출력과 같아.',
        traps: ['동기전동기는 부하가 변해도 속도는 그대로고 부하각만 변해.'],
      };
    },
  });

  T({
    id: 'mc2-sync-torque-v',
    concept: 'mc-sync',
    gen(r) {
      const k = r.pick([0.8, 0.9, 1.1, 1.2]);
      const m = r.pick([0.8, 0.9, 1, 1.1, 1.2, 1.5]);
      const ans = k * m;
      return {
        params: { k, m },
        text: '비돌극형 동기전동기에서 공급 전압이 ' + n(k * 100) + '%로, 여자에 의한 역기전력이 ' + n(m * 100) + '%로 바뀌었어. 동기리액턴스가 그대로라면 최대 토크는 처음의 몇 배야? (저항 무시)',
        formula: 'Tmax ∝ V·E/Xs',
        unit: '배',
        label: times,
        answer: ans,
        distractors: [
          { v: k * k * m, why: '전압의 제곱에 비례한다고 봤어. 제곱은 유도전동기 얘기야.' },
          { v: k * k, why: '유도전동기처럼 T ∝ V²으로 계산했어.' },
          { v: k / m, why: '역기전력으로 나눴어. 토크는 V와 E의 곱에 비례해.' },
          { v: k, why: '역기전력 변화를 빠뜨렸어.' },
          { v: m, why: '공급 전압 변화를 빠뜨렸어.' },
        ],
        conclusion: 'Tmax ∝ V·E → ' + n(k) + ' × ' + n(m) + ' = ' + times(ans),
        steps: ['동기전동기의 토크는 T ∝ (V·E/Xs)·sinδ이고, 최대는 sinδ = 1일 때야.', '속도(동기속도)와 Xs가 그대로라서 최대 토크는 V·E에 비례해.', '(' + n(k) + ') × (' + n(m) + ') = ' + times(ans) + '.'],
        check: 'V와 E를 하나도 안 바꾸면 1배가 되어야 해. 식 V·E의 비율이라 맞아.',
        traps: ['동기기 토크는 전압에 1제곱 비례, 유도기 토크는 전압에 2제곱 비례. 시험에 자주 섞여 나와.'],
      };
    },
  });

  T({
    id: 'mc2-sync-peripheral',
    concept: 'mc-sync',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([2, 4, 6, 10, 12, 20, 24]);
      const D = r.pick([0.8, 1, 1.2, 1.5, 2, 3, 4, 5]);
      const Ns = (120 * f) / P;
      const v = (PI * D * Ns) / 60;
      if (v > 200 || v < 10) return null;
      return {
        params: { f, P, D },
        text: '회전자 지름이 ' + q(D, 'm') + '인 ' + P + '극 동기발전기가 ' + f + ' Hz 전압을 낼 때 회전자 표면의 주변속도는 약 몇 m/s야?',
        formula: 'v = π·D·Ns/60,  Ns = 120f/P',
        unit: 'm/s',
        decimals: 1,
        answer: v,
        distractors: [
          { v: PI * D * Ns, why: '60으로 나누지 않았어. 이건 분당 거리야.' },
          { v: (D * Ns) / 60, why: 'π를 빠뜨렸어. 둘레는 πD야.' },
          { v: v / 2, why: '지름 대신 반지름으로 둘레를 구했어(πD가 원둘레야).' },
          { v: 2 * v, why: '지름을 반지름처럼 써서 2πD로 계산했어.' },
        ],
        conclusion: 'Ns = ' + n(Ns) + ' rpm → v = π × ' + n(D) + ' × ' + n(Ns) + '/60 ≈ ' + q(v, 'm/s', 1),
        steps: ['동기속도: Ns = 120f/P = ' + q(Ns, 'rpm') + '.', '한 바퀴에 표면이 움직이는 거리 = 원둘레 πD ≈ ' + n(PI * D, 3) + ' m.', '1초 동안 도는 횟수 Ns/60 = ' + n(Ns / 60, 3) + '회 → v ≈ ' + q(v, 'm/s', 1) + '.'],
        check: 'v ÷ (πD) × 60 ≈ ' + n(Ns) + ' rpm으로 되돌아와.',
        traps: ['터빈 발전기(2~4극)는 빨라서 지름을 작게, 수차 발전기(다극)는 지름을 크게 만들어.'],
      };
    },
  });

  T({
    id: 'mc2-sync-mg',
    concept: 'mc-sync',
    gen(r) {
      const f1 = r.pick([50, 60]);
      const P1 = r.pick([2, 4, 6, 8, 10, 12, 20, 24]);
      const f2 = r.pick([50, 60, 100, 120, 180, 200, 300, 400]);
      const P2 = (P1 * f2) / f1;
      if (f1 === f2 || !Number.isInteger(P2) || P2 % 2 !== 0 || P2 > 48) return null;
      return {
        params: { f1, P1, f2 },
        text: P1 + '극 동기전동기(' + f1 + ' Hz)에 동기발전기를 직결해서 ' + f2 + ' Hz 전원을 만들려고 해. 발전기의 극수는?',
        formula: 'Ns = 120f₁/P₁ = 120f₂/P₂ → P₂ = P₁·f₂/f₁',
        unit: '극',
        label: poles,
        answer: P2,
        distractors: [
          { v: (P1 * f1) / f2, why: '주파수비를 뒤집었어. 주파수를 높이려면 극수가 많아야 해.' },
          { v: P1, why: '같은 축이라 속도는 같지만 주파수가 다르니 극수가 달라야 해.' },
          { v: P2 / 2, why: '극쌍수를 답했어.' },
          { v: P2 * 2, why: '2배로 잡았어. 양쪽 모두 120f/P를 쓰면 상수 120은 약분돼.' },
          { v: P2 + 2, why: '속도가 맞지 않아. 직결이라 두 기계의 동기속도가 정확히 같아야 해.' },
        ],
        conclusion: 'P₂ = ' + P1 + ' × ' + f2 + '/' + f1 + ' = ' + poles(P2),
        steps: ['전동기 속도: Ns = 120 × ' + f1 + ' ÷ ' + P1 + ' = ' + q((120 * f1) / P1, 'rpm') + '.', '직결이라 발전기도 같은 속도야.', 'P₂ = 120f₂/Ns = 120 × ' + f2 + ' ÷ ' + n((120 * f1) / P1) + ' = ' + poles(P2) + '.'],
        check: '발전기 주파수 = P₂·Ns/120 = ' + P2 + ' × ' + n((120 * f1) / P1) + '/120 = ' + f2 + ' Hz. 맞아.',
        traps: ['직결(같은 축) = 같은 rpm. 이 한 줄이 식을 세우는 열쇠야.'],
      };
    },
  });

  // ═════════ 정류회로 ═════════
  const RECT = {
    h1: { name: '단상 반파', k: S2 / PI, approx: '0.45', pulses: 1, src: '교류 실효값' },
    f1: { name: '단상 전파', k: (2 * S2) / PI, approx: '0.9', pulses: 2, src: '교류 실효값' },
    h3: { name: '3상 반파', k: (3 * Math.sqrt(6)) / (2 * PI), approx: '1.17', pulses: 3, src: '상전압 실효값' },
    f3: { name: '3상 전파(브리지)', k: (3 * S2) / PI, approx: '1.35', pulses: 6, src: '선간전압 실효값' },
  };

  T({
    id: 'mc2-rect-current',
    concept: 'mc-rectifier',
    gen(r) {
      const type = r.pick(['h1', 'f1']);
      const E = r.pick([100, 110, 200, 220, 380]);
      const R = r.pick([5, 10, 20, 25, 50]);
      const C = RECT[type];
      const Id = (C.k * E) / R;
      return {
        params: { type, E, R },
        text: C.name + ' 다이오드 정류회로에 교류 실효값 ' + q(E, 'V') + '를 넣고 ' + q(R, 'Ω') + ' 저항 부하를 연결했어. 부하에 흐르는 직류 평균전류는 약 몇 A야? (다이오드 강하 무시)',
        formula: 'Id = Ed/R,  단상 반파 Ed = 0.45E, 단상 전파 Ed = 0.9E',
        unit: 'A',
        decimals: 2,
        answer: Id,
        distractors: [
          { v: E / R, why: '교류 실효값을 직류 전압처럼 썼어.' },
          { v: (S2 * E) / R, why: '최댓값 전류를 구했어. 평균은 더 작아.' },
          { v: (RECT[type === 'h1' ? 'f1' : 'h1'].k * E) / R, why: (type === 'h1' ? '전파' : '반파') + ' 정류의 계수를 썼어.' },
          { v: C.k * E, why: '평균전압에서 멈췄어. 저항으로 나눠야 전류야.' },
        ],
        conclusion: 'Id = ' + C.approx + ' × ' + n(E) + ' / ' + n(R) + ' ≈ ' + q(Id, 'A', 2),
        steps: ['평균 직류전압: Ed ≈ ' + C.approx + ' × ' + n(E) + ' ≈ ' + q(C.k * E, 'V', 1) + '.', '옴의 법칙: Id = Ed/R = ' + n(C.k * E, 1) + ' ÷ ' + n(R) + ' ≈ ' + q(Id, 'A', 2) + '.'],
        check: '최댓값 전류 √2E/R = ' + n((S2 * E) / R, 2) + ' A보다 평균이 작아야 해. 맞아.',
        traps: ['평균값(직류)과 실효값, 최댓값을 구분해. 직류 전류계가 가리키는 건 평균값이야.'],
      };
    },
  });

  T({
    id: 'mc2-rect-reverse',
    concept: 'mc-rectifier',
    gen(r) {
      const type = r.pick(['h1', 'f1', 'h3', 'f3']);
      const C = RECT[type];
      const Ed = r.pick([100, 150, 200, 220, 250, 300]);
      const e = type === 'h1' ? r.pick([2, 5, 10, 15, 20]) : 0;
      const E = (Ed + e) / C.k;
      const others = Object.keys(RECT).filter((k) => k !== type);
      return {
        params: { type, Ed, e },
        text: C.name + ' 다이오드 정류회로(저항 부하)에서 직류 평균전압 ' + q(Ed, 'V') + '를 얻으려고 해. ' + (e ? '다이오드 전압강하 때문에 평균전압이 ' + q(e, 'V') + ' 낮아진다고 보고(Ed = 0.45E − 강하) ' : '(다이오드 강하 무시) ') + '정류기에 넣는 ' + C.src + '은 약 몇 V여야 해?',
        formula: e ? 'Ed = 0.45E − e → E = (Ed + e)/0.45' : 'E = Ed / (정류 계수)',
        unit: 'V',
        decimals: 1,
        answer: E,
        distractors: others
          .map((k) => ({ v: (Ed + e) / RECT[k].k, why: RECT[k].name + '의 계수(' + RECT[k].approx + ')로 나눴어. ' + C.name + '는 ' + C.approx + '이야.' }))
          .concat([
            { v: Ed * C.k, why: '계수를 곱했어. 직류에서 교류를 거꾸로 구할 땐 나눠.' },
            { v: Ed / C.k, why: e ? '다이오드 전압강하를 빠뜨렸어.' : '' },
            { v: (Ed - e) / C.k, why: e ? '강하를 뺐어. 잃는 만큼 더 높게 넣어야 해.' : '' },
          ]),
        conclusion: 'E = ' + (e ? '(' + n(Ed) + ' + ' + n(e) + ')' : n(Ed)) + ' / ' + C.approx + ' ≈ ' + q(E, 'V', 1),
        steps: [
          C.name + ' 정류의 평균전압: Ed ≈ ' + C.approx + ' × E' + (e ? ' − e (다이오드에서 e만큼 잃음).' : '.'),
          'E에 대해 풀면 E = ' + (e ? '(Ed + e)' : 'Ed') + ' ÷ ' + C.approx + '.',
          'E = ' + n(Ed + e) + ' ÷ ' + n(C.k, 4) + ' ≈ ' + q(E, 'V', 1) + '.',
        ],
        check: n(C.k, 4) + ' × ' + n(E, 1) + (e ? ' − ' + n(e) : '') + ' ≈ ' + n(Ed) + ' V. 목표값과 같아.',
        traps: ['역산 문제는 "정류 계수로 나눈다". 답이 직류값보다 커지는지(반파는 2배 넘게) 확인해.'],
      };
    },
  });

  const PIV = {
    h1: { name: '단상 반파 정류회로(저항 부하, 평활 콘덴서 없음)', src: '전원 전압 실효값', kE: S2, kEd: PI, say: '√2E', sayEd: 'πEd' },
    ct: { name: '중간탭(2개 다이오드) 단상 전파 정류회로(저항 부하)', src: '중간탭에서 2차 권선 한쪽 끝까지의 실효값', kE: 2 * S2, kEd: PI, say: '2√2E', sayEd: 'πEd' },
    br: { name: '브리지(4개 다이오드) 단상 전파 정류회로(저항 부하)', src: '전원 전압 실효값', kE: S2, kEd: PI / 2, say: '√2E', sayEd: '(π/2)Ed' },
  };

  T({
    id: 'mc2-rect-piv',
    concept: 'mc-rectifier',
    gen(r) {
      const type = r.pick(['h1', 'ct', 'br']);
      const E = r.pick([50, 100, 110, 200, 220]);
      const C = PIV[type];
      const ans = C.kE * E;
      return {
        params: { type, E },
        text: C.name + '에서 ' + C.src + '이 ' + q(E, 'V') + '야. 다이오드 한 개에 걸리는 최대 역전압(PIV)은 약 몇 V야? (다이오드 강하 무시)',
        formula: '반파·브리지 PIV = √2E, 중간탭 PIV = 2√2E',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: E, why: '실효값을 그대로 답했어. 역전압은 순간 최댓값으로 따져.' },
          { v: (type === 'ct' ? 1 : 2) * S2 * E, why: type === 'ct' ? '중간탭은 반대쪽 권선 전압까지 더해져서 2√2E야.' : '2√2E는 중간탭 방식의 값이야.' },
          { v: 2 * E, why: '√2 대신 2만 곱했어.' },
          { v: ((type === 'h1' ? S2 : 2 * S2) / PI) * E, why: '직류 평균전압을 구했어. PIV는 다이오드가 막을 때 걸리는 최댓값이야.' },
          { v: ans / 2, why: '최대 역전압의 절반이야.' },
        ],
        conclusion: 'PIV = ' + C.say + ' ≈ ' + n(C.kE, 3) + ' × ' + n(E) + ' ≈ ' + q(ans, 'V', 1),
        steps: [
          'PIV는 다이오드가 꺼져 있을 때 거꾸로 걸리는 전압의 최댓값이야. 실효값 E의 최댓값은 √2E.',
          type === 'ct' ? '중간탭 방식은 켜진 다이오드를 통해 반대쪽 권선까지 이어져서, 꺼진 다이오드에는 권선 전체 최댓값 2√2E가 걸려.' : '이 회로는 꺼진 다이오드에 전원 최댓값 √2E만 걸려.',
          'PIV ≈ ' + n(C.kE, 3) + ' × ' + n(E) + ' ≈ ' + q(ans, 'V', 1) + '.',
        ],
        check: 'PIV는 직류 평균전압보다 커야 해. 맞아.',
        traps: ['같은 직류 출력이면 브리지의 PIV가 중간탭의 절반이라 다이오드 선정에 유리해.'],
      };
    },
  });

  T({
    id: 'mc2-rect-piv-dc',
    concept: 'mc-rectifier',
    gen(r) {
      const type = r.pick(['h1', 'ct', 'br']);
      const Ed = r.pick([50, 100, 150, 200, 250, 300]);
      const C = PIV[type];
      const ans = C.kEd * Ed;
      return {
        params: { type, Ed },
        text: C.name + '의 직류 평균전압이 ' + q(Ed, 'V') + '야. 다이오드 한 개의 최대 역전압(PIV)은 약 몇 V야? (다이오드 강하 무시)',
        formula: '반파·중간탭 PIV = πEd, 브리지 PIV = (π/2)Ed',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: S2 * Ed, why: '직류 평균값에 √2를 곱했어. 먼저 교류 실효값(E)을 되돌려 구해야 해.' },
          { v: type === 'br' ? PI * Ed : (PI / 2) * Ed, why: type === 'br' ? '반파·중간탭의 값(πEd)이야. 브리지는 그 절반이야.' : '브리지의 값((π/2)Ed)이야.' },
          { v: 2 * PI * Ed, why: '2배를 더 곱했어.' },
          { v: Ed, why: '직류 평균전압을 그대로 답했어.' },
          { v: 2 * S2 * Ed, why: '2√2를 직류값에 바로 곱했어.' },
        ],
        conclusion: 'PIV = ' + C.sayEd + ' ≈ ' + q(ans, 'V', 1),
        steps: [
          '먼저 직류값에서 교류 실효값을 거꾸로 구해: E = Ed ÷ ' + (type === 'h1' ? '0.45' : '0.9') + ' (정확히는 ' + (type === 'h1' ? 'πEd/√2' : 'πEd/(2√2)') + ').',
          '이 회로의 PIV는 ' + C.say + '.',
          '두 식을 합치면 PIV = ' + C.sayEd + ' ≈ ' + q(ans, 'V', 1) + '.',
        ],
        check: 'E ≈ ' + n(ans / C.kE, 1) + ' V를 다시 PIV 식 ' + C.say + '에 넣으면 ' + n(ans, 1) + ' V가 돼.',
        traps: ['"직류 100 V 반파 → PIV 약 314 V"처럼 π배가 되는 걸 기억해.'],
      };
    },
  });

  T({
    id: 'mc2-rect-ripple-freq',
    concept: 'mc-rectifier',
    gen(r) {
      const type = r.pick(['h1', 'f1', 'h3', 'f3']);
      const f = r.pick([50, 60]);
      const C = RECT[type];
      const ans = C.pulses * f;
      return {
        params: { type, f },
        text: f + ' Hz 전원을 쓰는 ' + C.name + ' 다이오드 정류회로의 출력 맥동 주파수는?',
        formula: '맥동 주파수 = 펄스 수 × f (단상 반파 1, 전파 2, 3상 반파 3, 3상 전파 6)',
        unit: 'Hz',
        answer: ans,
        distractors: [1, 2, 3, 6, 12]
          .filter((k) => k !== C.pulses)
          .sort((a, b) => Math.abs(a - C.pulses) - Math.abs(b - C.pulses))
          .map((k) => ({ v: k * f, why: '한 주기에 ' + k + '번 맥동한다고 봤어. ' + C.name + '는 ' + C.pulses + '번이야.' })),
        conclusion: C.name + '는 한 주기에 ' + C.pulses + '번 맥동 → ' + C.pulses + ' × ' + f + ' = ' + q(ans, 'Hz'),
        steps: ['맥동 주파수는 직류 출력의 물결이 1초에 몇 번 생기는지야.', C.name + '는 전원 한 주기 동안 ' + C.pulses + '개의 봉우리가 나와.', C.pulses + ' × ' + f + ' Hz = ' + q(ans, 'Hz') + '.'],
        check: '전원 1주기 = 1/' + f + '초, 봉우리 간격 = 1/' + ans + '초. 비율이 ' + C.pulses + '배로 맞아.',
        traps: ['펄스 수가 많을수록 맥동 주파수는 높고 맥동률은 작아.'],
      };
    },
  });

  T({
    id: 'mc2-rect-ripple',
    concept: 'mc-rectifier',
    gen(r) {
      const mode = r.pick(['ac', 'rms']);
      if (mode === 'ac') {
        const Vd = r.pick([50, 100, 200, 220, 250, 300]);
        const Va = r.pick([4, 5, 8, 10, 12, 15, 20]);
        const ans = (Va / Vd) * 100;
        return {
          params: { mode, a: Vd, b: Va },
          text: '정류회로 출력에서 직류 성분이 ' + q(Vd, 'V') + ', 섞여 있는 교류 성분의 실효값이 ' + q(Va, 'V') + '야. 맥동률은 약 몇 %야?',
          formula: '맥동률 = 교류분 실효값 / 직류분 × 100',
          unit: '%',
          decimals: 2,
          answer: ans,
          distractors: [
            { v: (Va / (Vd + Va)) * 100, why: '분모에 교류분을 더했어. 분모는 직류분만이야.' },
            { v: ((Va * S2) / Vd) * 100, why: '교류분을 최댓값으로 바꿨어. 맥동률은 실효값을 써.' },
            { v: (Va / Math.hypot(Vd, Va)) * 100, why: '전체 실효값으로 나눴어.' },
            { v: ((Va * Va) / (Vd * Vd)) * 100, why: '비율을 제곱했어.' },
          ],
          conclusion: '맥동률 = ' + n(Va) + ' / ' + n(Vd) + ' × 100 ≈ ' + q(ans, '%', 2),
          steps: ['맥동률은 직류에 섞인 물결(교류분)이 얼마나 큰지의 비율이야.', '교류분 실효값 ÷ 직류분 × 100 = ' + n(Va) + ' ÷ ' + n(Vd) + ' × 100 ≈ ' + q(ans, '%', 2) + '.'],
          check: '직류분 ' + n(Vd) + ' V의 ' + n(ans, 2) + '%가 ' + n(Va) + ' V야. 맞아.',
          traps: ['맥동률이 작을수록 깨끗한 직류야.'],
        };
      }
      const [d, a, h] = r.pick([[4, 3, 5], [12, 5, 13], [24, 7, 25], [15, 8, 17], [40, 9, 41]]);
      const k = r.pick([2, 4, 5, 8, 10]);
      const Vd = d * k;
      const Vr = h * k;
      const ans = (a / d) * 100;
      return {
        params: { mode, a: Vd, b: Vr },
        text: '정류회로 출력 전압의 전체 실효값이 ' + q(Vr, 'V') + ', 평균값(직류 성분)이 ' + q(Vd, 'V') + '야. 맥동률은 약 몇 %야?',
        formula: '맥동률 = √(Vrms² − Vd²) / Vd × 100',
        unit: '%',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: ((Vr - Vd) / Vd) * 100, why: '실효값에서 평균을 그냥 뺐어. 직류분과 교류분은 제곱해서 더해지는 관계야.' },
          { v: (Math.sqrt(Vr * Vr - Vd * Vd) / Vr) * 100, why: '전체 실효값으로 나눴어. 분모는 직류분이야.' },
          { v: (Vd / Vr) * 100, why: '평균값/실효값 비를 구했어.' },
          { v: (Math.hypot(Vr, Vd) / Vd) * 100, why: '제곱을 더했어. 빼야 교류분이 나와.' },
        ],
        conclusion: '교류분 = √(' + n(Vr) + '² − ' + n(Vd) + '²) = ' + n(a * k) + ' V → 맥동률 ≈ ' + q(ans, '%', 2),
        steps: ['전체 실효값² = 직류분² + 교류분 실효값². 그래서 교류분 = √(Vrms² − Vd²).', '√(' + n(Vr) + '² − ' + n(Vd) + '²) = ' + q(a * k, 'V') + '.', '맥동률 = ' + n(a * k) + ' ÷ ' + n(Vd) + ' × 100 ≈ ' + q(ans, '%', 2) + '.'],
        check: n(Vd) + '² + ' + n(a * k) + '² = ' + n(Vr) + '². 맞아.',
        traps: ['이론값: 단상 반파 121%, 단상 전파 48%, 3상 반파 17%, 3상 전파 4%.'],
      };
    },
  });

  T({
    id: 'mc2-rect-rotary',
    concept: 'mc-rectifier',
    gen(r) {
      const m = r.pick([2, 3, 6]);
      const Ed = r.pick([220, 250, 440, 500, 600, 750, 1500]);
      const name = m === 2 ? '단상(슬립링 2개)' : m === 3 ? '3상(슬립링 3개)' : '6상(슬립링 6개)';
      const ratio = Math.sin(PI / m) / S2;
      const ans = ratio * Ed;
      return {
        params: { m, Ed },
        text: name + ' 회전변류기의 직류 쪽 전압이 ' + q(Ed, 'V') + '야. ' + (m === 2 ? '두' : '이웃한 두') + ' 슬립링 사이의 교류 전압(실효값)은 약 몇 V야? (전압강하 무시)',
        formula: 'Ea/Ed = sin(π/m)/√2  (m: 슬립링 수)',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: Ed / S2, why: m === 2 ? '' : '단상(m = 2)의 비율 1/√2를 그대로 썼어.' },
          { v: Math.sin(PI / m) * Ed, why: '√2로 나누지 않았어. 이건 최댓값이야.' },
          { v: (Math.sin((2 * PI) / m) / S2) * Ed, why: 'sin(2π/m)을 썼어. 식은 sin(π/m)이야.' },
          { v: Ed / ratio, why: '비율을 나눴어. 교류 쪽 전압은 직류보다 낮아.' },
          { v: Ed * S2, why: '√2를 곱했어.' },
          { v: (Ed * S2) / PI, why: '단상 반파 다이오드 정류의 계수(0.45)를 썼어. 회전변류기는 다른 식이야.' },
        ],
        conclusion: 'Ea = sin(180°/' + m + ')/√2 × ' + n(Ed) + ' ≈ ' + q(ans, 'V', 1),
        steps: [
          '회전변류기는 같은 전기자에서 교류는 슬립링, 직류는 정류자로 뽑아서 전압비가 정해져 있어.',
          '슬립링 수 m = ' + m + ' → sin(180°/' + m + ') = ' + n(Math.sin(PI / m), 4) + '.',
          '비율 = ' + n(Math.sin(PI / m), 4) + ' ÷ √2 ≈ ' + n(ratio, 4) + ' → Ea ≈ ' + q(ans, 'V', 1) + '.',
        ],
        check: '직류 전압은 교류 최댓값(지름 방향)과 같아서, 교류 실효값은 항상 직류보다 작아. 맞아.',
        traps: ['단상 0.707, 3상 0.612, 6상 0.354.'],
      };
    },
  });

  // ═════════ 이론형 ═════════
  S({
    id: 'st-mc2-damper',
    concepts: ['mc-sync'],
    text: '동기기에서 난조(회전자가 동기속도 근처에서 앞뒤로 흔들리는 현상)를 막으려고 자극 면에 설치하는 것은?',
    choices: [
      { label: '제동권선', why: '정답이야. 속도가 흔들리면 제동권선에 전류가 유도되어 흔들림을 줄여.' },
      { label: '보상권선', why: '보상권선은 직류기에서 전기자 반작용을 없애려고 계자극 면에 감는 권선이야.' },
      { label: '보극', why: '보극은 직류기의 정류를 좋게 하려고 주자극 사이에 두는 작은 극이야.' },
      { label: '균압환', why: '균압환은 중권 전기자의 순환전류를 줄이려고 같은 전위점을 잇는 도선이야.' },
    ],
    answer: 0,
    formula: '난조 방지: 제동권선',
    conclusion: '난조는 제동권선으로 막아.',
    steps: ['난조는 부하가 갑자기 변할 때 부하각이 흔들리며 생겨.', '자극 면에 감은 제동권선은 동기속도에서 벗어날 때만 전류가 유도돼.', '그 전류가 흔들림을 방해하는 힘을 내서 난조를 막아. 동기전동기에서는 기동 토크도 만들어.'],
    check: '동기속도로 일정하게 돌 때는 제동권선에 전류가 안 흘러서 평소 운전에는 영향이 없어.',
    traps: ['제동권선 = 난조 방지 + 동기전동기 기동용.'],
  });

  S({
    id: 'st-mc2-parallel',
    concepts: ['mc-sync'],
    text: '3상 동기발전기의 병렬운전 조건이 아닌 것은?',
    choices: [
      { label: '정격 용량이 같을 것', why: '정답이야. 용량이 달라도 병렬운전은 할 수 있어. 부하를 나눠 맡는 양이 다를 뿐이야.' },
      { label: '기전력의 크기가 같을 것', why: '크기가 다르면 무효 순환전류가 흘러. 필요한 조건이야.' },
      { label: '기전력의 위상이 같을 것', why: '위상이 다르면 동기화 전류가 흘러. 필요한 조건이야.' },
      { label: '기전력의 주파수가 같을 것', why: '주파수가 다르면 위상이 계속 벌어져. 필요한 조건이야.' },
    ],
    answer: 0,
    formula: '병렬운전 조건: 기전력의 크기·위상·주파수·파형(3상은 상회전 방향)이 같을 것',
    conclusion: '용량은 달라도 돼.',
    steps: ['병렬운전은 두 발전기 전압이 순간순간 똑같아야 순환전류가 없어.', '그래서 크기, 위상, 주파수, 파형, 상회전 방향이 같아야 해.', '용량이나 극수, 회전수는 달라도 위 조건만 맞으면 돼.'],
    check: '극수가 달라도 회전수를 맞춰 주파수가 같으면 병렬운전할 수 있어.',
    traps: ['"용량, 출력, 회전수가 같을 것"은 조건이 아니야.'],
  });

  S({
    id: 'st-mc2-vcurve',
    concepts: ['mc-sync'],
    text: '동기전동기를 무부하로 과여자 운전하면 전력계통에 대해 어떻게 동작해?',
    choices: [
      { label: '앞선 전류를 흘려 콘덴서처럼 동작한다', why: '정답이야. 과여자면 진상 전류가 흘러서 역률 개선용 동기조상기로 쓸 수 있어.' },
      { label: '뒤진 전류를 흘려 리액터처럼 동작한다', why: '이건 부족여자일 때야.' },
      { label: '순저항처럼 동작해 역률이 항상 1이다', why: '역률 1은 전기자 전류가 최소가 되는 특정한 계자전류에서만이야.' },
      { label: '발전기가 되어 유효전력을 공급한다', why: '원동기가 없으니 유효전력을 낼 수 없어. 바뀌는 건 무효전력이야.' },
    ],
    answer: 0,
    formula: 'V곡선: 과여자 → 진상(콘덴서), 부족여자 → 지상(리액터)',
    conclusion: '과여자 동기전동기는 콘덴서처럼 앞선 전류를 흘려.',
    steps: ['동기전동기는 계자전류를 바꾸면 전기자 전류의 크기와 위상이 변해(V곡선).', '계자전류를 늘리면(과여자) 앞선 전류, 줄이면(부족여자) 뒤진 전류가 흘러.', 'V곡선의 맨 아래 점이 역률 1인 곳이야.'],
    check: '송전선 중부하 때는 과여자(콘덴서), 경부하 때는 부족여자(리액터)로 써.',
    traps: ['"과 → 진상, 부족 → 지상".'],
  });

  S({
    id: 'st-mc2-freewheel',
    concepts: ['mc-rectifier'],
    text: '유도성 부하를 가진 정류회로에서 부하와 병렬로 환류 다이오드를 넣는 주된 이유는?',
    choices: [
      { label: '부하에 저장된 에너지를 순환시켜 역전압을 막고 전류를 이어 준다', why: '정답이야. 코일이 만드는 역기전력의 길을 열어 줘.' },
      { label: '교류 전원의 주파수를 높인다', why: '다이오드는 주파수를 바꾸지 않아.' },
      { label: '직류 출력 전압의 최댓값을 2배로 만든다', why: '최댓값은 전원 전압으로 정해져.' },
      { label: '사이리스터의 게이트 신호를 만든다', why: '게이트 신호는 별도의 점호 회로가 만들어.' },
    ],
    answer: 0,
    formula: '환류 다이오드: 부하와 병렬, 코일 전류의 되돌이 길',
    conclusion: '환류 다이오드는 코일 에너지를 순환시켜.',
    steps: ['코일은 전류가 갑자기 끊기는 걸 싫어해서 큰 역전압을 만들어.', '부하와 병렬로 다이오드를 두면 그 전류가 다이오드를 돌아서 흘러.', '출력의 음(−) 전압 구간이 없어지고 전류가 매끄러워져.'],
    check: '환류 구간에는 출력 전압이 거의 0 V라서 평균전압이 음(−) 부분만큼 깎이지 않아.',
    traps: ['평활 콘덴서와 역할이 달라. 환류 다이오드는 코일 부하용이야.'],
  });

  // ═════════ 유도전동기: 전력 흐름 · 토크 ═════════
  T({
    id: 'mc2-imp-slip-from-loss',
    concept: 'mc-im-power',
    gen(r) {
      const mode = r.pick(['in', 'out']);
      const s = r.pick([2, 3, 4, 5, 6, 8]);
      const P2 = r.pick([10, 20, 25, 50, 100]);
      const Pc = Number(((s / 100) * P2).toFixed(3));
      const Po = Number((P2 - Pc).toFixed(3));
      return {
        params: { mode, x: mode === 'in' ? P2 : Po, Pc },
        text: '유도전동기의 ' + (mode === 'in' ? '2차 입력이 ' + q(P2, 'kW') : '기계적 출력(기계손 포함)이 ' + q(Po, 'kW')) + '이고 2차 동손이 ' + q(Pc, 'kW') + '야. 슬립은 몇 %야?',
        formula: mode === 'in' ? 's = Pc₂/P₂' : 's = Pc₂/(Po + Pc₂)',
        unit: '%',
        answer: s,
        distractors: [
          { v: mode === 'in' ? (Pc / (P2 - Pc)) * 100 : (Pc / Po) * 100, why: mode === 'in' ? '동손을 출력으로 나눴어. 슬립의 분모는 2차 입력이야.' : '동손을 출력으로만 나눴어. 분모는 2차 입력 = 출력 + 동손이야.' },
          { v: mode === 'in' ? (Pc / (P2 + Pc)) * 100 : (Pc / (Po + 2 * Pc)) * 100, why: '2차 입력을 잘못 잡았어. 입력 안에 이미 동손이 들어 있어.' },
          { v: 100 - s, why: '2차 효율(1 − s)을 구했어.' },
          { v: s / 100, why: '%로 바꾸지 않았어.' },
        ],
        conclusion: mode === 'in' ? 's = ' + n(Pc) + '/' + n(P2) + ' × 100 = ' + q(s, '%') : 's = ' + n(Pc) + '/(' + n(Po) + ' + ' + n(Pc) + ') × 100 = ' + q(s, '%'),
        steps: [
          '2차 입력 P₂는 2차 동손(sP₂)과 기계적 출력((1 − s)P₂)으로 나뉘어.',
          mode === 'in' ? '그래서 s = Pc₂ ÷ P₂ = ' + n(Pc) + ' ÷ ' + n(P2) + ' = ' + n(s / 100) + '.' : '먼저 P₂ = 출력 + 동손 = ' + n(Po) + ' + ' + n(Pc) + ' = ' + q(P2, 'kW') + '. 그다음 s = ' + n(Pc) + ' ÷ ' + n(P2) + ' = ' + n(s / 100) + '.',
          '%로 바꾸면 ' + q(s, '%') + '.',
        ],
        check: 'sP₂ = ' + n(s / 100) + ' × ' + n(P2) + ' = ' + n(Pc) + ' kW로 동손과 같아.',
        traps: ['"동손 = s × 2차 입력"이야. 출력에 s를 곱하면 안 돼.'],
      };
    },
  });

  T({
    id: 'mc2-imp-mech-loss',
    concept: 'mc-im-power',
    gen(r) {
      const Pout = r.pick([5, 7.5, 10, 15, 20, 30]);
      const Pm = r.pick([0.2, 0.3, 0.5, 0.8, 1]);
      const s = r.pick([2, 3, 4, 5, 6]);
      if (Pm > Pout * 0.1) return null;
      const k = s / 100;
      const ans = (k / (1 - k)) * (Pout + Pm) * 1000;
      return {
        params: { Pout, Pm, s },
        text: '정격 출력 ' + q(Pout, 'kW') + '인 3상 유도전동기의 기계손이 ' + q(Pm, 'kW') + '야. 전부하 슬립이 ' + q(s, '%') + '일 때 2차 동손은 약 몇 W야?',
        formula: 'P₂ : Pc₂ : Po = 1 : s : (1 − s),  Po = 정격출력 + 기계손',
        unit: 'W',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (k / (1 - k)) * Pout * 1000, why: '기계손을 빠뜨렸어. 회전자가 만든 기계적 출력 Po는 축 출력에 기계손을 더한 값이야.' },
          { v: k * (Pout + Pm) * 1000, why: '출력에 s만 곱했어. 동손 = s × 2차 입력 = s/(1 − s) × Po.' },
          { v: (k / (1 - k)) * (Pout - Pm) * 1000, why: '기계손을 뺐어. 더해야 해.' },
          { v: k * Pout * 1000, why: '정격 출력에 s만 곱했어.' },
        ],
        conclusion: 'Pc₂ = ' + n(k) + '/(1 − ' + n(k) + ') × (' + n(Pout) + ' + ' + n(Pm) + ') kW ≈ ' + q(ans, 'W', 1),
        steps: [
          '회전자가 만들어 낸 기계적 출력 Po = 축 출력 + 기계손(마찰·바람) = ' + n(Pout) + ' + ' + n(Pm) + ' = ' + q(Pout + Pm, 'kW') + '.',
          'Po : Pc₂ = (1 − s) : s 이니까 Pc₂ = s/(1 − s) × Po.',
          'Pc₂ = ' + n(k) + ' ÷ ' + n(1 - k) + ' × ' + n((Pout + Pm) * 1000) + ' W ≈ ' + q(ans, 'W', 1) + '.',
        ],
        check: 'P₂ = Po + Pc₂ ≈ ' + n((Pout + Pm) * 1000 + ans, 1) + ' W, 여기에 s를 곱하면 ' + n(ans, 1) + ' W.',
        traps: ['"정격 출력"은 축에서 쓰는 값이라 기계손이 빠진 뒤의 값이야.'],
      };
    },
  });

  T({
    id: 'mc2-imp-eff2',
    concept: 'mc-im-power',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([4, 6, 8]);
      const s = r.pick([3, 4, 5, 6, 8, 10]);
      const Ns = (120 * f) / P;
      const N = Ns * (1 - s / 100);
      if (!F.isNice(N, 1)) return null;
      const ans = (N / Ns) * 100;
      return {
        params: { f, P, N },
        text: f + ' Hz, ' + P + '극 3상 유도전동기가 ' + q(N, 'rpm') + '으로 운전 중이야. 2차 효율은 몇 %야?',
        formula: 'η₂ = Po/P₂ = 1 − s = N/Ns',
        unit: '%',
        answer: ans,
        minGap: 0.005,
        distractors: [
          { v: s, why: '슬립을 답했어. 2차 효율은 1 − s야.' },
          { v: (Ns / N) * 100, why: '비율을 뒤집었어. 효율은 100%를 넘을 수 없어.' },
          { v: (N / (Ns + (Ns - N))) * 100, why: '분모에 속도차를 더했어. η₂ = N/Ns야.' },
          { v: (1 - (2 * s) / 100) * 100, why: '슬립을 두 번 뺐어.' },
        ],
        conclusion: 'η₂ = N/Ns × 100 = ' + n(N) + '/' + n(Ns) + ' × 100 = ' + q(ans, '%'),
        steps: ['Ns = 120f/P = ' + q(Ns, 'rpm') + '.', '2차 효율 = 기계적 출력/2차 입력 = 1 − s = N/Ns.', 'η₂ = ' + n(N) + ' ÷ ' + n(Ns) + ' × 100 = ' + q(ans, '%') + '.'],
        check: 's = ' + n(s) + '%이니까 1 − s = ' + n(100 - s) + '%. 같아.',
        traps: ['전체 효율은 1차 손실·기계손까지 있어서 2차 효율보다 낮아.'],
      };
    },
  });

  T({
    id: 'mc2-imp-sync-watt',
    concept: 'mc-im-power',
    gen(r) {
      const f = r.pick([50, 60]);
      const P = r.pick([4, 6, 8]);
      const P2 = r.pick([5, 10, 15, 20, 30, 50]);
      const s = r.pick([3, 4, 5, 8]);
      const Ns = (120 * f) / P;
      const ans = (P2 * 1000 * 60) / (2 * PI * Ns);
      return {
        params: { f, P, P2, s },
        text: f + ' Hz, ' + P + '극 3상 유도전동기의 2차 입력이 ' + q(P2, 'kW') + ', 슬립이 ' + q(s, '%') + '야. 발생 토크는 약 몇 N·m야?',
        formula: 'T = P₂/ωs = 60·P₂/(2πNs)',
        unit: 'N·m',
        decimals: 2,
        answer: ans,
        minGap: 0.005,
        distractors: [
          { v: ans / (1 - s / 100), why: '2차 입력을 실제 회전속도로 나눴어. 2차 입력은 동기속도로, 출력은 실제 속도로 나눠.' },
          { v: ans * (1 - s / 100), why: '출력((1 − s)P₂)을 동기속도로 나눴어.' },
          { v: (P2 * 1000 * 60) / Ns, why: '2π를 빠뜨렸어.' },
          { v: ans / 9.8, why: 'kg·m 단위 값이야. 문제는 N·m를 물었어.' },
          { v: ans / 2, why: '동기속도를 2배로 잡았어. Ns = 120f/P야.' },
        ],
        conclusion: 'T = 60 × ' + n(P2 * 1000) + ' / (2π × ' + n(Ns) + ') ≈ ' + q(ans, 'N·m', 2),
        steps: [
          '2차 입력 P₂를 "동기와트 토크"라고 해. 토크 = P₂ ÷ 동기각속도.',
          'Ns = 120f/P = ' + q(Ns, 'rpm') + ', ωs = 2πNs/60 ≈ ' + n((2 * PI * Ns) / 60, 2) + ' rad/s.',
          'T = ' + n(P2 * 1000) + ' ÷ ' + n((2 * PI * Ns) / 60, 2) + ' ≈ ' + q(ans, 'N·m', 2) + '. (슬립은 여기선 필요 없어)',
        ],
        check: '출력/실제 각속도로도 (1 − s)P₂ ÷ ((1 − s)ωs) = P₂/ωs라 같아.',
        traps: ['2차 입력 ↔ 동기속도, 기계적 출력 ↔ 실제 속도. 짝을 섞지 마.'],
      };
    },
  });

  T({
    id: 'mc2-imp-primary',
    concept: 'mc-im-power',
    gen(r) {
      const P1 = r.pick([20, 25, 30, 40, 50, 60]);
      const loss = r.pick([1, 1.5, 2, 2.5, 3]);
      const s = r.pick([3, 4, 5, 6]);
      const P2 = P1 - loss;
      const ans = (1 - s / 100) * P2;
      return {
        params: { P1, loss, s },
        text: '3상 유도전동기의 1차 입력이 ' + q(P1, 'kW') + ', 1차 쪽 손실(1차 동손 + 철손)이 ' + q(loss, 'kW') + '이고 슬립이 ' + q(s, '%') + '야. 기계적 출력은? (기계손을 빼기 전 값)',
        formula: 'P₂ = P₁ − 1차 손실,  Po = (1 − s)P₂',
        unit: 'kW',
        decimals: 3,
        answer: ans,
        minGap: 0.005,
        distractors: [
          { v: (1 - s / 100) * P1, why: '1차 손실을 빼지 않았어. 1차 입력이 그대로 회전자에 가는 게 아니야.' },
          { v: P2, why: '2차 입력에서 멈췄어. 슬립만큼 2차 동손이 더 빠져.' },
          { v: (1 - s / 100) * P1 - loss, why: '순서가 틀렸어. 1차 손실을 먼저 빼고 (1 − s)를 곱해.' },
          { v: P2 / (1 - s / 100), why: '(1 − s)로 나눴어. 출력은 2차 입력보다 작아.' },
          { v: (s / 100) * P2, why: '2차 동손을 구했어.' },
        ],
        conclusion: 'Po = (1 − ' + n(s / 100) + ') × (' + n(P1) + ' − ' + n(loss) + ') = ' + q(ans, 'kW', 3),
        steps: [
          '전력은 1차 입력 → (1차 손실 빠짐) → 2차 입력 → (2차 동손 빠짐) → 기계적 출력 순서로 흘러.',
          '2차 입력 P₂ = ' + n(P1) + ' − ' + n(loss) + ' = ' + q(P2, 'kW') + '.',
          '출력 Po = (1 − s)P₂ = ' + n(1 - s / 100) + ' × ' + n(P2) + ' = ' + q(ans, 'kW', 3) + '.',
        ],
        check: '2차 동손 ' + n((s / 100) * P2, 3) + ' + 출력 ' + n(ans, 3) + ' + 1차 손실 ' + n(loss) + ' = ' + n(P1) + ' kW.',
        traps: ['"1차 손실"과 "2차 동손"은 다른 단계에서 빠져.'],
      };
    },
  });

  T({
    id: 'mc2-imp-shift',
    concept: 'mc-im-power',
    gen(r) {
      const mode = r.pick(['s', 'R']);
      const r2 = r.pick([0.1, 0.2, 0.3, 0.4, 0.5]);
      const k = r.pick([2, 3, 4, 5]);
      const s1 = r.pick([2, 3, 4, 5]);
      const R = Number(((k - 1) * r2).toFixed(3));
      const s2 = s1 * k;
      if (mode === 's')
        return {
          params: { mode, r2, s: s1, x: R },
          text: '2차 저항이 ' + q(r2, 'Ω') + '인 권선형 유도전동기가 슬립 ' + q(s1, '%') + '로 돌고 있어. 2차에 ' + q(R, 'Ω') + '를 직렬로 더 넣으면 같은 토크를 내는 슬립은?',
          formula: '비례추이: r₂/s₁ = (r₂ + R)/s₂',
          unit: '%',
          answer: s2,
          distractors: [
            { v: (s1 * R) / r2, why: '(r₂ + R)가 아니라 R만 비율에 넣었어.' },
            { v: (s1 * r2) / (r2 + R), why: '비율을 뒤집었어. 저항을 넣으면 슬립은 커져.' },
            { v: s1, why: '저항을 넣어도 슬립이 같다고 봤어. 비례추이로 곡선이 옮겨 가.' },
            { v: s1 * (k + 1), why: '전체 저항 비를 하나 더 크게 잡았어.' },
          ],
          conclusion: 's₂ = ' + n(s1) + ' × (' + n(r2) + ' + ' + n(R) + ')/' + n(r2) + ' = ' + q(s2, '%'),
          steps: ['권선형 전동기는 2차 저항과 슬립의 비 r₂/s가 같으면 토크가 같아(비례추이).', '전체 2차 저항 = ' + n(r2) + ' + ' + n(R) + ' = ' + q(r2 + R, 'Ω') + ', 처음의 ' + k + '배야.', '슬립도 ' + k + '배: ' + n(s1) + ' × ' + k + ' = ' + q(s2, '%') + '.'],
          check: n(r2) + '/' + n(s1) + ' = ' + n(r2 / s1, 4) + ', ' + n(r2 + R) + '/' + n(s2) + ' = ' + n((r2 + R) / s2, 4) + '. 같아.',
          traps: ['비례추이해도 최대 토크 크기는 변하지 않아.'],
        };
      return {
        params: { mode, r2, s: s1, x: s2 },
        text: '2차 저항 ' + q(r2, 'Ω') + '인 권선형 유도전동기가 슬립 ' + q(s1, '%') + '에서 내는 토크를 슬립 ' + q(s2, '%') + '에서 내게 하려면, 2차에 직렬로 넣어야 할 저항은?',
        formula: 'r₂/s₁ = (r₂ + R)/s₂ → R = r₂(s₂/s₁ − 1)',
        unit: 'Ω',
        decimals: 3,
        answer: R,
        distractors: [
          { v: k * r2, why: '전체 저항을 답했어. 원래 있던 r₂를 빼야 넣는 저항이야.' },
          { v: r2 / k, why: '비를 뒤집었어.' },
          { v: (k + 1) * r2, why: 'r₂를 빼지 않고 더했어.' },
          { v: r2, why: '원래 2차 저항이야.' },
          { v: (k - 1) * r2 * 2, why: '2배가 됐어. 식은 R = r₂(s₂/s₁ − 1).' },
        ],
        conclusion: 'R = ' + n(r2) + ' × (' + n(s2) + '/' + n(s1) + ' − 1) = ' + q(R, 'Ω', 3),
        steps: ['토크가 같으려면 r₂/s₁ = (r₂ + R)/s₂.', 'r₂ + R = r₂ × s₂/s₁ = ' + n(r2) + ' × ' + k + ' = ' + q(k * r2, 'Ω') + '.', 'R = ' + n(k * r2) + ' − ' + n(r2) + ' = ' + q(R, 'Ω', 3) + '.'],
        check: n(r2) + '/' + n(s1) + ' = ' + n(r2 / s1, 4) + ', (' + n(r2) + ' + ' + n(R) + ')/' + n(s2) + ' = ' + n((r2 + R) / s2, 4) + '.',
        traps: ['"전체 저항"과 "추가 저항"을 구분해.'],
      };
    },
  });

  T({
    id: 'mc2-imp-start-r',
    concept: 'mc-im-power',
    gen(r) {
      const r2 = r.pick([0.02, 0.03, 0.04, 0.05, 0.1, 0.2]);
      const s = r.pick([2, 4, 5, 8, 10]);
      const ans = (r2 * (100 - s)) / s;
      return {
        params: { r2, s },
        text: '2차 저항 ' + q(r2, 'Ω') + '인 권선형 유도전동기의 전부하 슬립이 ' + q(s, '%') + '야. 기동할 때 전부하 토크와 같은 토크를 내려면 2차에 직렬로 넣을 저항은?',
        formula: 'r₂/s = (r₂ + R)/1 → R = r₂(1 − s)/s',
        unit: 'Ω',
        decimals: 3,
        answer: ans,
        distractors: [
          { v: r2 / (s / 100), why: '전체 저항 r₂/s를 답했어. 원래의 r₂를 빼야 해.' },
          { v: r2 * (1 - s / 100), why: 's로 나누지 않았어.' },
          { v: (r2 * s) / (100 - s), why: '비를 뒤집었어.' },
          { v: r2 * (s / 100), why: 'r₂에 s를 곱했어. 기동(s = 1)은 저항을 크게 늘려야 해.' },
          { v: r2 * (1 + 100 / s), why: 'r₂를 빼지 않고 더했어.' },
        ],
        conclusion: 'R = ' + n(r2) + ' × (1 − ' + n(s / 100) + ')/' + n(s / 100) + ' = ' + q(ans, 'Ω', 3),
        steps: ['기동 순간은 슬립 s = 1이야.', '비례추이: r₂/s가 같으면 토크가 같아. r₂/' + n(s / 100) + ' = (r₂ + R)/1.', 'R = r₂/s − r₂ = ' + n(r2 / (s / 100), 3) + ' − ' + n(r2) + ' = ' + q(ans, 'Ω', 3) + '.'],
        check: 'r₂ + R = ' + n(r2 + ans, 3) + ' Ω ÷ 1 = ' + n(r2, 3) + ' ÷ ' + n(s / 100) + '. 같아.',
        traps: ['이 저항 r₂(1 − s)/s는 등가회로에서 "기계적 출력을 대신하는 저항"과 같은 식이야.'],
      };
    },
  });

  T({
    id: 'mc2-imp-max-torque',
    concept: 'mc-im-power',
    gen(r) {
      const mode = r.pick(['sm', 'R']);
      const r2 = r.pick([0.1, 0.2, 0.3, 0.4, 0.5]);
      const k = r.pick([4, 5, 8, 10]);
      const x2 = Number((r2 * k).toFixed(3));
      const common = '1차 임피던스를 무시할 수 있는 권선형 유도전동기의 2차 1상 저항이 ' + q(r2, 'Ω') + ', 정지 시 리액턴스가 ' + q(x2, 'Ω') + '야. ';
      if (mode === 'sm') {
        const ans = 100 / k;
        return {
          params: { mode, r2, x2 },
          text: common + '최대 토크가 생기는 슬립은 몇 %야?',
          formula: 'sm = r₂/x₂',
          unit: '%',
          answer: ans,
          distractors: [
            { v: (r2 / (r2 + x2)) * 100, why: '분모에 r₂를 더했어. 최대 토크 슬립은 r₂/x₂야.' },
            { v: (r2 / Math.hypot(r2, x2)) * 100, why: '임피던스로 나눴어. 그건 역률(cos)이야.' },
            { v: 2 * ans, why: '2배를 더 곱했어.' },
            { v: ans / 2, why: '절반으로 계산했어.' },
            { v: r2 * x2 * 100, why: '곱했어. 나눠야 해.' },
          ],
          conclusion: 'sm = ' + n(r2) + '/' + n(x2) + ' × 100 = ' + q(ans, '%'),
          steps: ['1차 임피던스를 무시하면 최대 토크는 r₂/s = x₂일 때 생겨.', 's = r₂/x₂ = ' + n(r2) + ' ÷ ' + n(x2) + ' = ' + n(1 / k, 4) + ' → ' + q(ans, '%') + '.'],
          check: 'r₂/sm = ' + n(r2 / (ans / 100), 3) + ' Ω = x₂.',
          traps: ['최대 토크의 크기는 r₂와 무관하고, 최대 토크가 생기는 슬립만 r₂에 비례해.'],
        };
      }
      const ans = Number((x2 - r2).toFixed(3));
      return {
        params: { mode, r2, x2 },
        text: common + '기동할 때 최대 토크를 내려면 2차 1상에 직렬로 넣을 저항은?',
        formula: '기동(s = 1)에서 최대 토크: r₂ + R = x₂',
        unit: 'Ω',
        decimals: 3,
        answer: ans,
        distractors: [
          { v: x2, why: '전체 저항(x₂)을 답했어. 원래의 r₂를 빼야 해.' },
          { v: x2 + r2, why: 'r₂를 더했어. 빼야 해.' },
          { v: r2 / k, why: 'r₂/x₂에 r₂를 곱한 꼴이야.' },
          { v: Math.sqrt(x2 * x2 - r2 * r2), why: '제곱해서 뺐어. 크기 그대로 x₂ − r₂야.' },
          { v: r2, why: '원래 2차 저항이야.' },
        ],
        conclusion: 'R = x₂ − r₂ = ' + n(x2) + ' − ' + n(r2) + ' = ' + q(ans, 'Ω', 3),
        steps: ['최대 토크 조건은 (전체 2차 저항)/s = x₂.', '기동은 s = 1이니까 r₂ + R = x₂.', 'R = ' + n(x2) + ' − ' + n(r2) + ' = ' + q(ans, 'Ω', 3) + '.'],
        check: 'sm = (r₂ + R)/x₂ = ' + n((r2 + ans) / x2, 3) + ' = 1. 기동 순간에 최대 토크야.',
        traps: ['1차 임피던스를 고려하면 식이 달라져. 문제의 가정을 확인해.'],
      };
    },
  });

  T({
    id: 'mc2-imp-ydelta',
    concept: 'mc-im-power',
    gen(r) {
      const mode = r.pick(['I', 'T', 'back']);
      const I = r.pick([90, 120, 150, 180, 210, 240, 300, 360]);
      const Tq = r.pick([120, 150, 180, 240, 300, 360]);
      if (mode === 'back') {
        const Iy = I / 3;
        return {
          params: { mode, x: Iy },
          text: 'Y-Δ 기동하는 농형 유도전동기의 Y 기동 때 선전류가 ' + q(Iy, 'A') + '야. 처음부터 Δ로 전전압 기동했다면 기동 선전류는?',
          formula: 'I(Y 기동) = I(Δ 기동)/3',
          unit: 'A',
          answer: I,
          distractors: [
            { v: Iy * S3, why: '√3배로 계산했어. 선전류는 3배 차이야.' },
            { v: Iy / 3, why: '거꾸로 나눴어. 전전압 기동이 더 커.' },
            { v: Iy * 2, why: '2배로 계산했어.' },
            { v: Iy, why: '기동법에 따라 전류가 달라져.' },
          ],
          conclusion: 'IΔ = 3 × ' + n(Iy) + ' = ' + q(I, 'A'),
          steps: ['Y로 기동하면 권선에 V/√3만 걸리고, 선전류는 Δ 전전압 기동의 1/3이야.', '거꾸로 구하면 3배: ' + n(Iy) + ' × 3 = ' + q(I, 'A') + '.'],
          check: n(I) + ' ÷ 3 = ' + n(Iy) + ' A.',
          traps: ['Y-Δ 기동은 선전류 1/3, 토크 1/3.'],
        };
      }
      const full = mode === 'I' ? I : Tq;
      const unit = mode === 'I' ? 'A' : 'N·m';
      const ans = full / 3;
      return {
        params: { mode, x: full },
        text: 'Δ 결선 전전압 기동에서 기동 ' + (mode === 'I' ? '선전류가 ' : '토크가 ') + q(full, unit) + '인 농형 유도전동기를 Y-Δ 기동하면 기동 ' + (mode === 'I' ? '선전류' : '토크') + '는?',
        formula: 'Y-Δ 기동: 기동 선전류 1/3, 기동 토크 1/3',
        unit,
        answer: ans,
        distractors: [
          { v: full / S3, why: '1/√3로 계산했어. √3은 권선 전압 비율이고, ' + (mode === 'I' ? '선전류' : '토크') + '는 1/3이야.' },
          { v: full * 3, why: '3배로 키웠어. Y 기동은 줄이려고 하는 거야.' },
          { v: full / 2, why: '절반으로 계산했어.' },
          { v: full, why: '기동법을 바꿔도 같다고 봤어.' },
        ],
        conclusion: n(full) + ' × 1/3 = ' + q(ans, unit),
        steps: ['Y 결선이면 상 권선 전압이 선간전압의 1/√3이야.', mode === 'I' ? '상전류도 1/√3, 거기에 Δ의 선전류 = √3 × 상전류 차이까지 더해져 선전류는 1/3.' : '토크는 권선 전압의 제곱에 비례: (1/√3)² = 1/3.', n(full) + ' ÷ 3 = ' + q(ans, unit) + '.'],
        check: n(ans) + ' × 3 = ' + n(full) + '.',
        traps: ['전류를 줄이는 대신 토크도 같이 1/3이 돼서 무거운 부하 기동에는 불리해.'],
      };
    },
  });

  T({
    id: 'mc2-imp-start-tap',
    concept: 'mc-im-power',
    gen(r) {
      const mode = r.pick(['T', 'Iline', 'Imotor']);
      const tap = r.pick([50, 60, 65, 70, 80]);
      const full = mode === 'T' ? r.pick([100, 150, 200, 300, 400]) : r.pick([200, 300, 400, 500, 600]);
      const k = tap / 100;
      const ans = mode === 'Imotor' ? k * full : k * k * full;
      const unit = mode === 'T' ? 'N·m' : 'A';
      const what = mode === 'T' ? '기동 토크' : mode === 'Iline' ? '전원 쪽 기동전류' : '전동기 권선 쪽 기동전류';
      return {
        params: { mode, tap, full },
        text: '전전압 기동 때 기동 ' + (mode === 'T' ? '토크가 ' : '전류가 ') + q(full, unit) + '인 농형 유도전동기를 기동보상기(단권변압기)의 ' + tap + '% 탭으로 기동해. ' + what + '는? (보상기 손실·여자전류 무시)',
        formula: '전동기 전류 k배, 전원 전류 k²배, 토크 k²배',
        unit,
        answer: ans,
        distractors: [
          { v: mode === 'Imotor' ? k * k * full : k * full, why: mode === 'Imotor' ? '전원 쪽 전류(k²배)를 구했어. 전동기에는 전압 k배가 걸려 전류도 k배야.' : mode === 'T' ? '토크를 전압에 비례로 봤어. 전압의 제곱이야.' : '전동기 쪽 전류(k배)를 구했어. 보상기 1차는 다시 k배 줄어.' },
          { v: full, why: '전전압 값 그대로야.' },
          { v: full / 3, why: '1/3은 Y-Δ 기동의 값이야.' },
          { v: k * k * k * full, why: 'k를 세 번 곱했어.' },
        ],
        conclusion: what + ' = ' + (mode === 'Imotor' ? n(k) : n(k) + '²') + ' × ' + n(full) + ' = ' + q(ans, unit),
        steps: [
          '탭 ' + tap + '%면 전동기에 걸리는 전압이 k = ' + n(k) + '배야.',
          '전동기 전류는 전압에 비례(k배), 토크는 전압의 제곱(k²배). 전원 쪽 전류는 단권변압기 때문에 한 번 더 k배가 돼서 k²배.',
          what + ' = ' + (mode === 'Imotor' ? n(k) : n(k * k, 4)) + ' × ' + n(full) + ' = ' + q(ans, unit) + '.',
        ],
        check: 'k = 1(전전압)이면 ' + n(full) + ' ' + unit + '가 그대로 나와야 해. 맞아.',
        traps: ['리액터 기동은 전원 전류가 k배, 기동보상기는 k²배. 기동법을 꼭 확인해.'],
      };
    },
  });

  T({
    id: 'mc2-imp-start-need',
    concept: 'mc-im-power',
    gen(r) {
      const Ts = r.pick([150, 200, 250, 300]);
      const pct = r.pick([60, 70, 80, 90]);
      const Treq = (Ts * pct * pct) / 10000;
      return {
        params: { Ts, Treq },
        text: '전전압 기동 토크가 ' + q(Ts, '%') + '(전부하 토크 기준)인 유도전동기를 감전압 기동하려고 해. 기동 토크가 ' + q(Treq, '%') + ' 이상 필요하다면 전동기에 걸 전압은 정격의 최소 몇 %여야 해?',
        formula: 'T ∝ V² → V/Vn = √(T/Ts)',
        unit: '%',
        answer: pct,
        distractors: [
          { v: (Treq / Ts) * 100, why: '√를 빠뜨렸어. 토크는 전압의 제곱에 비례해.' },
          { v: (Treq / Ts) ** 2 * 100, why: '제곱을 했어. 거꾸로 구할 땐 제곱근이야.' },
          { v: Math.sqrt(Ts / Treq) * 100, why: '비를 뒤집었어. 전압이 100%를 넘게 돼.' },
          { v: 100 - (Treq / Ts) * 100, why: '100에서 뺐어.' },
        ],
        conclusion: 'V = √(' + n(Treq) + '/' + n(Ts) + ') × 100 = ' + q(pct, '%'),
        steps: ['기동 토크는 전압의 제곱에 비례해: T/Ts = (V/Vn)².', 'V/Vn = √(' + n(Treq) + ' ÷ ' + n(Ts) + ') = √' + n(Treq / Ts, 4) + ' = ' + n(pct / 100) + '.', '그래서 정격의 ' + q(pct, '%') + '.'],
        check: n(pct / 100) + '² × ' + n(Ts) + '% = ' + n(Treq) + '%.',
        traps: ['감전압 기동은 전류를 줄이지만 토크는 더 크게 줄어.'],
      };
    },
  });

  T({
    id: 'mc2-imp-slip-volt',
    concept: 'mc-im-power',
    gen(r) {
      const s1 = r.pick([2, 3, 4, 5]);
      const k = r.pick([80, 90, 110, 120]);
      const ans = s1 / ((k / 100) * (k / 100));
      return {
        params: { s1, k },
        text: '일정한 토크의 부하를 구동하는 유도전동기가 슬립 ' + q(s1, '%') + '로 돌고 있어. 공급 전압이 ' + k + '%가 되면 슬립은 약 몇 %야? (슬립이 작아 토크가 sV²에 비례한다고 봐)',
        formula: 'T ∝ s·V² (일정) → s ∝ 1/V²',
        unit: '%',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: s1 * (k / 100) ** 2, why: '전압 제곱에 비례한다고 봤어. 토크가 일정하면 슬립은 V²에 반비례해.' },
          { v: s1 / (k / 100), why: '전압에 반비례(1제곱)로 봤어.' },
          { v: s1 * (k / 100), why: '전압에 비례한다고 봤어.' },
          { v: s1, why: '전압이 변해도 슬립이 같다고 봤어.' },
        ],
        conclusion: 's₂ = ' + n(s1) + ' / ' + n(k / 100) + '² ≈ ' + q(ans, '%', 2),
        steps: ['슬립이 작은 구간에서는 토크 T ∝ s·V²이야.', '부하 토크가 그대로면 s₁V₁² = s₂V₂².', 's₂ = ' + n(s1) + ' ÷ ' + n(k / 100) + '² ≈ ' + q(ans, '%', 2) + '.'],
        check: '전압이 ' + (k < 100 ? '낮아지면 슬립이 커져야' : '높아지면 슬립이 작아져야') + ' 해. 맞아.',
        traps: ['전압이 떨어지면 슬립이 커지고 2차 동손이 늘어 전동기가 뜨거워져.'],
      };
    },
  });

  // ═════════ 동기발전기 출력 · 단락비 ═════════
  T({
    id: 'mc2-so-angle',
    concept: 'mc-sync-out',
    gen(r) {
      const V = r.pick([6, 10, 20, 30]);
      const E = V * r.pick([1.2, 1.5]);
      const Xs = r.pick([3, 4, 5, 6, 8, 10]);
      const x = r.pick([0.5, 0.6, 0.8, 0.9]);
      const P = (V * E * x) / Xs;
      if (!F.isNice(P, 2)) return null;
      const d = Math.asin(x) / DEG;
      return {
        params: { V, E, Xs, P },
        text: '3상 비돌극형 동기발전기의 단자 선간전압 ' + q(V, 'kV') + ', 선간 유기기전력 ' + q(E, 'kV') + ', 1상 동기리액턴스 ' + q(Xs, 'Ω') + '이고 출력이 ' + q(P, 'MW') + '야. 부하각은 약 몇 도야? (전기자 저항 무시)',
        formula: 'P = V·E·sinδ/Xs → δ = sin⁻¹(P·Xs/(V·E))',
        unit: '°',
        decimals: 1,
        answer: d,
        distractors: [
          { v: Math.atan(x) / DEG, why: 'sin⁻¹ 대신 tan⁻¹을 썼어.' },
          { v: x * 90, why: '출력이 각도에 비례한다고 봤어. sin δ에 비례해.' },
          { v: Math.asin(x / 3) / DEG, why: '선간값 식에 3을 한 번 더 넣었어. 선간값이면 P = VE sinδ/Xs야.' },
          { v: 90 - d, why: 'cos⁻¹로 구한 값이야. 식은 sinδ야.' },
          { v: Math.asin(x / S3) / DEG, why: '√3을 잘못 넣었어.' },
        ],
        conclusion: 'sinδ = ' + n(x) + ' → δ ≈ ' + q(d, '°', 1),
        steps: ['3상 출력 P = V·E·sinδ/Xs (V, E가 선간값이면 kV·kV÷Ω = MW).', 'sinδ = P·Xs/(V·E) = ' + n(P) + ' × ' + n(Xs) + ' ÷ (' + n(V) + ' × ' + n(E) + ') = ' + n(x) + '.', 'δ = sin⁻¹' + n(x) + ' ≈ ' + q(d, '°', 1) + '.'],
        check: '최대 출력 VE/Xs = ' + n((V * E) / Xs, 2) + ' MW보다 지금 출력이 작아서 δ < 90°야.',
        traps: ['계산기 각도 단위가 DEG(도)인지 확인해.'],
      };
    },
  });

  T({
    id: 'mc2-so-ratio',
    concept: 'mc-sync-out',
    gen(r) {
      const d1 = r.pick([20, 30]);
      const d2 = r.pick([45, 60, 90]);
      const P1 = r.pick([1000, 2000, 3000, 4000, 5000, 6000]);
      const ans = (P1 * Math.sin(d2 * DEG)) / Math.sin(d1 * DEG);
      const toMax = d2 === 90;
      return {
        params: { d1, d2, P1 },
        text: '비돌극형 동기발전기가 부하각 ' + d1 + '°에서 ' + q(P1, 'kW') + '를 내고 있어. 전압과 여자가 그대로일 때 ' + (toMax ? '낼 수 있는 최대 출력' : '부하각이 ' + d2 + '°가 되면 출력') + '은 약 몇 kW야?',
        formula: 'P ∝ sinδ → P₂ = P₁·sinδ₂/sinδ₁',
        unit: 'kW',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (P1 * d2) / d1, why: '출력이 각도에 비례한다고 봤어. sinδ에 비례해.' },
          { v: (P1 * Math.sin(d1 * DEG)) / Math.sin(d2 * DEG), why: '비를 뒤집었어. 부하각이 커지면 출력이 커져.' },
          { v: P1 * Math.sin(d2 * DEG), why: '처음 출력이 최대 출력이라고 착각했어. 먼저 최대값 P₁/sinδ₁을 구해.' },
          { v: (P1 * Math.cos(d2 * DEG)) / Math.cos(d1 * DEG), why: 'cos 비를 썼어.' },
          { v: P1 / Math.cos(d1 * DEG), why: 'cos으로 나눴어.' },
        ],
        conclusion: 'P₂ = ' + n(P1) + ' × sin' + d2 + '°/sin' + d1 + '° ≈ ' + q(ans, 'kW', 1),
        steps: ['비돌극형 출력 P = (VE/Xs)·sinδ. 전압·여자·Xs가 같으면 VE/Xs는 그대로야.', '그래서 P₂/P₁ = sin δ₂/sin δ₁.', 'P₂ = ' + n(P1) + ' × ' + n(Math.sin(d2 * DEG), 4) + ' ÷ ' + n(Math.sin(d1 * DEG), 4) + ' ≈ ' + q(ans, 'kW', 1) + '.'],
        check: 'δ₂ > δ₁이니까 출력이 늘어야 해. ' + n(ans, 1) + ' > ' + n(P1) + '.',
        traps: ['δ = 30°의 출력은 최대 출력의 절반이야.'],
      };
    },
  });

  T({
    id: 'mc2-so-scr-ohm',
    concept: 'mc-sync-out',
    gen(r) {
      const V = r.pick([3.3, 6.6, 11]);
      const kVA = r.pick([2000, 3000, 5000, 7500, 10000]);
      const Z = r.pick([2, 3, 4, 5, 6, 8, 10, 12]);
      const pz = (kVA * Z) / (10 * V * V);
      if (pz < 50 || pz > 180) return null;
      const K = 100 / pz;
      return {
        params: { V, kVA, Z },
        text: '정격 ' + q(kVA, 'kVA') + ', ' + q(V, 'kV') + '인 3상 동기발전기의 1상 동기임피던스가 ' + q(Z, 'Ω') + '야. 단락비는 약 얼마야?',
        formula: '%Zs = P[kVA]·Z / (10·V²[kV]),  Ks = 100/%Zs',
        unit: '',
        decimals: 3,
        answer: K,
        distractors: [
          { v: pz / 100, why: '%Zs를 단위법으로 바꾼 값(Zs[pu])에서 멈췄어. 단락비는 그 역수야.' },
          { v: K / 3, why: '전압에 상전압(V/√3)을 넣었어. %Z 식의 V는 선간전압(kV)이야.' },
          { v: 3 * K, why: '3상 용량 대신 1상 용량 식에 선간전압을 섞었어.' },
          { v: K / S3, why: '√3으로 나눴어.' },
          { v: K * S3, why: '√3을 곱했어.' },
        ],
        conclusion: '%Zs = ' + n(pz, 2) + '% → Ks = 100/' + n(pz, 2) + ' ≈ ' + n(K, 3),
        steps: ['%Zs = (정격용량 kVA × Z) ÷ (10 × 선간전압 kV²) = ' + n(kVA) + ' × ' + n(Z) + ' ÷ (10 × ' + n(V) + '²) ≈ ' + n(pz, 2) + '%.', '단락비 Ks = 100 ÷ %Zs ≈ ' + n(K, 3) + '.'],
        check: '정격전류 In = ' + n((kVA) / (S3 * V), 1) + ' A, 단락전류 = (V/√3)/Z = ' + n((V * 1000) / S3 / Z, 1) + ' A. 비가 ' + n(K, 3) + '로 같아.',
        traps: ['kVA, kV 단위 그대로 넣는 공식이야. V를 [V]로 넣으면 100만 배 틀려.'],
      };
    },
  });

  T({
    id: 'mc2-so-zs',
    concept: 'mc-sync-out',
    gen(r) {
      const V = r.pick([3.3, 6.6, 11]);
      const kVA = r.pick([2000, 3000, 5000, 10000]);
      const K = r.pick([0.6, 0.8, 1, 1.2, 1.25]);
      const Zb = (V * V * 1000) / kVA;
      const ans = Zb / K;
      return {
        params: { V, kVA, K },
        text: '정격 ' + q(kVA, 'kVA') + ', ' + q(V, 'kV') + ', 단락비 ' + n(K) + '인 3상 동기발전기의 1상 동기임피던스는 약 몇 Ω이야?',
        formula: 'Zs[pu] = 1/Ks,  Zs[Ω] = Zs[pu] × V²/P',
        unit: 'Ω',
        decimals: 3,
        answer: ans,
        distractors: [
          { v: Zb * K, why: '단락비를 곱했어. 단위법 임피던스는 1/Ks야.' },
          { v: Zb, why: '단락비를 빠뜨렸어. 이건 100% 임피던스(기준 임피던스)야.' },
          { v: ans / 3, why: '상전압의 제곱(V²/3)과 3상 용량을 섞었어.' },
          { v: ans * 3, why: '1상 용량(P/3)에 선간전압을 넣었어.' },
          { v: ans * S3, why: '√3을 곱했어.' },
        ],
        conclusion: 'Zs = (' + n(V) + '²×1000/' + n(kVA) + ') / ' + n(K) + ' ≈ ' + q(ans, 'Ω', 3),
        steps: ['단위법 동기임피던스 Zs[pu] = 1/Ks = ' + n(1 / K, 4) + '.', '기준 임피던스 = V²/P = (' + n(V * 1000) + ')² ÷ ' + n(kVA * 1000) + ' ≈ ' + q(Zb, 'Ω', 3) + '.', 'Zs = ' + n(Zb, 3) + ' × ' + n(1 / K, 4) + ' ≈ ' + q(ans, 'Ω', 3) + '.'],
        check: '단락전류 (V/√3)/Zs ≈ ' + n((V * 1000) / S3 / ans, 1) + ' A = Ks × 정격전류 ' + n(kVA / (S3 * V), 1) + ' A.',
        traps: ['단락비가 크면 Zs가 작아.'],
      };
    },
  });

  T({
    id: 'mc2-so-isc',
    concept: 'mc-sync-out',
    gen(r) {
      const V = r.pick([3.3, 6.6, 11]);
      const kVA = r.pick([1000, 2000, 3000, 5000, 10000]);
      const K = r.pick([0.6, 0.8, 0.9, 1.2, 1.5]);
      const In = kVA / (S3 * V);
      const ans = K * In;
      return {
        params: { V, kVA, K },
        text: '정격 ' + q(kVA, 'kVA') + ', ' + q(V, 'kV') + ', 단락비 ' + n(K) + '인 3상 동기발전기를 무부하 정격전압 상태의 여자 그대로 3상 단락하면 지속 단락전류는 약 몇 A야?',
        formula: 'Is = Ks × In,  In = P/(√3·V)',
        unit: 'A',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: In, why: '정격전류에서 멈췄어. 단락전류는 정격전류의 Ks배야.' },
          { v: In / K, why: '단락비로 나눴어. 단락비가 클수록 단락전류가 커.' },
          { v: (K * kVA) / V, why: '√3을 빠뜨렸어.' },
          { v: (K * kVA) / (3 * V), why: '√3 대신 3으로 나눴어.' },
          { v: ans * S3, why: '√3을 한 번 더 곱했어.' },
        ],
        conclusion: 'Is = ' + n(K) + ' × ' + n(kVA) + '/(√3 × ' + n(V) + ') ≈ ' + q(ans, 'A', 1),
        steps: ['정격전류 In = P/(√3V) = ' + n(kVA) + ' ÷ (√3 × ' + n(V) + ') ≈ ' + q(In, 'A', 1) + '.', '단락비의 뜻: 무부하 정격전압 여자에서 흐르는 단락전류가 정격전류의 몇 배인가.', 'Is = ' + n(K) + ' × ' + n(In, 1) + ' ≈ ' + q(ans, 'A', 1) + '.'],
        check: 'Is/In = ' + n(K) + ' = 단락비.',
        traps: ['돌발(순간) 단락전류는 누설 리액턴스만으로 제한돼서 훨씬 커. 여기선 지속 단락전류야.'],
      };
    },
  });

  T({
    id: 'mc2-so-test',
    concept: 'mc-sync-out',
    gen(r) {
      const V = r.pick([3300, 6600, 11000]);
      const I = r.pick([200, 250, 300, 400, 500, 600, 800]);
      const ans = V / S3 / I;
      return {
        params: { V, I },
        text: '3상 동기발전기 시험에서 어떤 계자전류일 때 무부하 선간전압이 ' + q(V, 'V') + '였고, 같은 계자전류로 3상 단락하면 단락전류가 ' + q(I, 'A') + '였어. 1상 동기임피던스는 약 몇 Ω이야? (Y결선)',
        formula: 'Zs = (V/√3)/Is',
        unit: 'Ω',
        decimals: 3,
        answer: ans,
        distractors: [
          { v: V / I, why: '선간전압을 그대로 나눴어. 1상 값은 V/√3이야.' },
          { v: (S3 * V) / I, why: '√3을 곱했어. 나눠야 해.' },
          { v: V / (3 * I), why: '3으로 나눴어. 상전압은 V/√3이야.' },
          { v: I / (V / S3), why: '어드미턴스를 구했어. Z = 전압/전류야.' },
        ],
        conclusion: 'Zs = (' + n(V) + '/√3)/' + n(I) + ' ≈ ' + q(ans, 'Ω', 3),
        steps: ['단락하면 1상의 유기기전력이 그대로 동기임피던스에 걸려.', '1상 기전력 = 무부하 선간전압 ÷ √3 = ' + n(V / S3, 1) + ' V.', 'Zs = ' + n(V / S3, 1) + ' ÷ ' + n(I) + ' ≈ ' + q(ans, 'Ω', 3) + '.'],
        check: 'Zs × Is × √3 ≈ ' + n(V) + ' V.',
        traps: ['무부하 시험(전압)과 단락 시험(전류)은 같은 계자전류에서 짝지어야 해.'],
      };
    },
  });

  // ═════════ 사이리스터 ═════════
  T({
    id: 'mc2-thy-angle',
    concept: 'mc-thyristor',
    gen(r) {
      const load = r.pick(['R', 'L']);
      const pct = load === 'R' ? r.pick([75, 50, 25]) : r.pick([86.6, 70.7, 50]);
      const k = pct / 100;
      const al = load === 'R' ? Math.round(Math.acos(2 * k - 1) / DEG) : Math.round(Math.acos(k) / DEG);
      return {
        params: { load, pct },
        text: (load === 'R' ? '저항 부하' : '인덕턴스가 매우 커서 전류가 끊어지지 않는 부하') + '의 단상 전파 위상제어 정류회로에서 평균 출력전압을 제어각 0°일 때의 약 ' + n(pct) + '%로 하려면 제어각은 몇 도여야 해?',
        formula: load === 'R' ? 'Ed(α)/Ed(0) = (1 + cosα)/2' : 'Ed(α)/Ed(0) = cosα',
        unit: '°',
        decimals: 0,
        answer: al,
        distractors: [
          { v: Math.round(Math.acos(load === 'R' ? k : Math.max(-1, 2 * k - 1)) / DEG), why: load === 'R' ? '유도성 부하 식(cosα)을 썼어.' : '저항 부하 식((1 + cosα)/2)을 썼어.' },
          { v: Math.round(90 * (1 - k)), why: '출력이 각도에 직선으로 줄어든다고 봤어. cos을 따라 줄어.' },
          { v: Math.round(Math.asin(k) / DEG), why: 'sin⁻¹로 계산했어.' },
          { v: 180 - al, why: '보각을 답했어. 그러면 출력이 훨씬 ' + (al < 90 ? '작아' : '커') + '져.' },
          { v: 30, why: '30°면 출력이 ' + (load === 'R' ? '약 93%' : '약 87%') + '야.' },
          { v: 150, why: '150°면 ' + (load === 'R' ? '약 7%밖에 안 나와.' : '출력 평균이 음(−)이 돼.') },
        ],
        conclusion: (load === 'R' ? 'cosα = 2 × ' + n(k, 3) + ' − 1' : 'cosα = ' + n(k, 3)) + ' → α ≈ ' + q(al, '°', 0),
        steps: [
          '제어각 α가 클수록 늦게 켜져서 평균 전압이 줄어. α = 0°일 때를 100%로 두고 비교해.',
          load === 'R' ? '저항 부하: (1 + cosα)/2 = ' + n(k) + ' → cosα = ' + n(2 * k - 1, 3) + '.' : '전류 연속(유도성): cosα = ' + n(k, 3) + '.',
          'α = cos⁻¹' + n(load === 'R' ? 2 * k - 1 : k, 3) + ' ≈ ' + q(al, '°', 0) + '.',
        ],
        check: 'α = ' + al + '°를 식에 다시 넣으면 ' + n((load === 'R' ? (1 + Math.cos(al * DEG)) / 2 : Math.cos(al * DEG)) * 100, 1) + '%.',
        traps: ['같은 비율이라도 저항 부하와 유도성 부하는 제어각이 달라.'],
      };
    },
  });

  T({
    id: 'mc2-thy-ratio',
    concept: 'mc-thyristor',
    gen(r) {
      const load = r.pick(['R', 'L']);
      const set = load === 'R' ? [0, 30, 60, 90, 120] : [0, 30, 45, 60];
      const a1 = r.pick(set);
      const a2 = r.pick(set);
      if (a1 === a2) return null;
      const f = (a) => (load === 'R' ? 1 + Math.cos(a * DEG) : Math.cos(a * DEG));
      const g = (a) => (load === 'R' ? Math.cos(a * DEG) : 1 + Math.cos(a * DEG));
      const ans = f(a2) / f(a1);
      return {
        params: { load, a1, a2 },
        text: (load === 'R' ? '저항 부하' : '전류가 연속인 큰 유도성 부하') + '의 단상 전파 위상제어 정류회로에서 전원은 그대로 두고 제어각을 ' + a1 + '°에서 ' + a2 + '°로 바꿨어. 평균 출력전압은 처음의 약 몇 배야?',
        formula: load === 'R' ? 'Ed ∝ 1 + cosα' : 'Ed ∝ cosα',
        unit: '배',
        label: times,
        answer: ans,
        distractors: [
          { v: g(a2) / g(a1), why: load === 'R' ? '유도성 부하 식(cosα)을 썼어.' : '저항 부하 식(1 + cosα)을 썼어.' },
          { v: 1 / ans, why: '비를 뒤집었어.' },
          { v: (180 - a2) / (180 - a1), why: '켜져 있는 각도의 비로 계산했어. 평균은 파형의 넓이라서 cos을 써.' },
          { v: ans * ans, why: '비를 제곱했어. 전압은 1제곱이야(전력은 제곱).' },
          { v: Math.abs(1 - ans), why: '변화량을 답했어. 몇 배인지를 물었어.' },
        ],
        conclusion: load === 'R' ? '(1 + cos' + a2 + '°)/(1 + cos' + a1 + '°) ≈ ' + times(ans) : 'cos' + a2 + '°/cos' + a1 + '° ≈ ' + times(ans),
        steps: [load === 'R' ? '저항 부하 단상 전파: Ed = 0.9E(1 + cosα)/2.' : '유도성(전류 연속) 단상 전파: Ed = 0.9E·cosα.', '전원이 같으니 0.9E는 약분돼.', '비 = ' + n(f(a2), 4) + ' ÷ ' + n(f(a1), 4) + ' ≈ ' + times(ans) + '.'],
        check: '제어각이 ' + (a2 > a1 ? '커졌으니 1배보다 작아야' : '작아졌으니 1배보다 커야') + ' 해. ' + n(ans, 3) + '.',
        traps: ['출력 "전력"은 저항 부하에서 전압 실효값의 제곱으로 따져서 평균전압 비의 제곱과는 달라.'],
      };
    },
  });

  T({
    id: 'mc2-thy-three',
    concept: 'mc-thyristor',
    gen(r) {
      const type = r.pick(['full', 'half']);
      const V = r.pick([200, 220, 380, 440]);
      const al = type === 'full' ? r.pick([30, 45, 60]) : r.pick([30, 45, 60]);
      const kF = (3 * S2) / PI;
      const kH = (3 * Math.sqrt(6)) / (2 * PI);
      const k = type === 'full' ? kF : kH;
      const other = type === 'full' ? kH : kF;
      const c = Math.cos(al * DEG);
      const ans = k * V * c;
      return {
        params: { type, V, al },
        text: '전류가 끊어지지 않는 큰 유도성 부하의 3상 ' + (type === 'full' ? '전파(브리지)' : '반파') + ' 위상제어 정류회로야. ' + (type === 'full' ? '선간전압' : '상전압') + ' 실효값 ' + q(V, 'V') + ', 제어각 ' + al + '°일 때 평균 출력전압은 약 몇 V야?',
        formula: type === 'full' ? 'Ed = 1.35·V(선간)·cosα' : 'Ed = 1.17·E(상)·cosα',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: k * V, why: '제어각을 빠뜨렸어. 이건 α = 0° 값이야.' },
          { v: other * V * c, why: (type === 'full' ? '3상 반파' : '3상 전파') + '의 계수를 썼어.' },
          { v: (k * V * (1 + c)) / 2, why: '단상 저항부하 식 (1 + cosα)/2를 썼어. 전류 연속이면 cosα야.' },
          { v: k * V * Math.sin(al * DEG), why: 'cos 대신 sin을 썼어.' },
          { v: ((2 * S2) / PI) * V * c, why: '단상 전파 계수 0.9를 썼어.' },
        ],
        conclusion: 'Ed = ' + (type === 'full' ? '1.35' : '1.17') + ' × ' + n(V) + ' × cos' + al + '° ≈ ' + q(ans, 'V', 1),
        steps: ['3상 ' + (type === 'full' ? '전파는 선간전압에 1.35(= 3√2/π)' : '반파는 상전압에 1.17(= 3√6/2π)') + '를 곱해.', '전류가 연속이면 제어각은 cosα배로 반영돼.', 'Ed = ' + n(k, 4) + ' × ' + n(V) + ' × ' + n(c, 4) + ' ≈ ' + q(ans, 'V', 1) + '.'],
        check: 'α = 0°의 ' + n(k * V, 1) + ' V보다 작아야 해. 맞아.',
        traps: ['3상 전파는 선간전압, 3상 반파는 상전압 기준이야.'],
      };
    },
  });

  T({
    id: 'mc2-thy-power',
    concept: 'mc-thyristor',
    gen(r) {
      const mode = r.pick(['I', 'P']);
      const E = r.pick([100, 200, 220]);
      const al = r.pick([30, 45, 60]);
      const R = r.pick([5, 10, 20]);
      const k = (2 * S2) / PI;
      const Ed = k * E * Math.cos(al * DEG);
      const ans = mode === 'I' ? Ed / R : (Ed * Ed) / R / 1000;
      const unit = mode === 'I' ? 'A' : 'kW';
      const f = (v) => (mode === 'I' ? v / R : (v * v) / R / 1000);
      return {
        params: { mode, E, al, R },
        text: '교류 실효값 ' + q(E, 'V') + '의 단상 전파 사이리스터 정류회로에 저항 ' + q(R, 'Ω') + '과 아주 큰 인덕턴스를 직렬로 연결했어. 제어각 ' + al + '°일 때 부하 ' + (mode === 'I' ? '직류 전류는 약 몇 A야?' : '소비 전력은 약 몇 kW야?') + ' (전류는 맥동 없이 일정하다고 봐)',
        formula: 'Ed = 0.9E·cosα,  Id = Ed/R' + (mode === 'P' ? ',  P = Id²R' : ''),
        unit,
        decimals: 2,
        answer: ans,
        distractors: [
          { v: f(k * E), why: '제어각을 빠뜨렸어.' },
          { v: f((k * E * (1 + Math.cos(al * DEG))) / 2), why: '저항 부하 식 (1 + cosα)/2를 썼어. 인덕턴스가 커서 전류가 연속이야.' },
          { v: f(Ed / 2), why: '반파 계수 0.45를 썼어.' },
          { v: f(E * Math.cos(al * DEG)), why: '0.9 계수를 빠뜨렸어.' },
          { v: f(E), why: '교류 실효값을 그대로 직류처럼 썼어.' },
        ],
        conclusion: (mode === 'I' ? 'Id = ' + n(Ed, 1) + '/' + n(R) : 'P = ' + n(Ed, 1) + '²/' + n(R)) + ' ≈ ' + q(ans, unit, 2),
        steps: ['Ed = 0.9E·cosα ≈ ' + n(k, 4) + ' × ' + n(E) + ' × cos' + al + '° ≈ ' + q(Ed, 'V', 1) + '.', '인덕턴스는 직류 평균전압을 먹지 않아서 Id = Ed/R ≈ ' + q(Ed / R, 'A', 2) + '.', mode === 'P' ? '전류가 일정하니까 P = Id²R ≈ ' + q(ans, 'kW', 2) + '.' : '그래서 직류 전류는 ' + q(ans, 'A', 2) + '.'],
        check: 'α = 0°일 때보다 작아야 해: ' + n(f(k * E), 2) + ' ' + unit + ' > ' + n(ans, 2) + ' ' + unit + '.',
        traps: ['인덕턴스는 전류를 매끄럽게 할 뿐, 직류 평균 전압강하는 0이야.'],
      };
    },
  });

  const DEVICE = {
    scr: { label: 'SCR', desc: '게이트 신호로 켜고, 한 방향으로만 전류를 흘리는 3단자 소자야. 게이트 신호만으로는 끌 수 없어', tip: 'SCR은 단방향 3단자고 게이트로 끌 수 없어.' },
    gto: { label: 'GTO', desc: '사이리스터 계열인데 게이트에 음(−)의 전류를 흘려 스스로 끌 수 있어', tip: 'GTO는 게이트로 끌 수 있는(자기 소호) 사이리스터야.' },
    triac: { label: 'TRIAC', desc: '게이트가 있는 3단자 소자로, 교류처럼 양방향으로 전류를 흘릴 수 있어', tip: 'TRIAC은 양방향 3단자야.' },
    diac: { label: 'DIAC', desc: '게이트 없이 2단자만 있고 양방향으로 도통해서, 주로 트리거 신호를 만드는 데 써', tip: 'DIAC은 양방향 2단자 트리거 소자야.' },
    scs: { label: 'SCS', desc: '게이트 단자가 2개인 4단자 단방향 소자야', tip: 'SCS는 게이트가 2개인 단방향 4단자야.' },
    lascr: { label: 'LASCR', desc: '빛을 비춰서 켜는(점호하는) 사이리스터야', tip: 'LASCR은 빛으로 점호해.' },
    igbt: { label: 'IGBT', desc: 'MOSFET처럼 게이트 전압으로 구동하면서 BJT처럼 큰 전류를 흘리는 복합 소자야', tip: 'IGBT는 전압 구동 + 대전류의 복합 소자야.' },
  };
  T({
    id: 'mc2-thy-device',
    concept: 'mc-thyristor',
    gen(r) {
      const keys = Object.keys(DEVICE);
      const key = r.pick(keys);
      const D = DEVICE[key];
      const code = (k) => keys.indexOf(k) + 1;
      return {
        params: { desc: key },
        kind: 'expr',
        text: '다음 설명에 맞는 전력용 반도체 소자는? "' + D.desc + '."',
        formula: '방향(단방향/양방향), 단자 수, 켜고 끄는 방법으로 구분',
        answer: opt(D.label, code(key)),
        distractors: r.shuffle(keys.filter((k) => k !== key)).map((k) => opt(DEVICE[k].label, code(k), DEVICE[k].tip)),
        conclusion: '설명에 맞는 소자는 ' + D.label,
        steps: ['소자는 ① 전류 방향(단방향/양방향) ② 단자 수 ③ 켜고 끄는 방법으로 구분해.', D.tip],
        check: '다른 보기의 특징(' + keys.filter((k) => k !== key).slice(0, 2).map((k) => DEVICE[k].label).join(', ') + ' 등)과 겹치지 않는지 확인해.',
        traps: ['TRIAC(양방향 3단자)과 DIAC(양방향 2단자)을 헷갈리기 쉬워.'],
      };
    },
  });

  S({
    id: 'st-mc2-holding',
    concepts: ['mc-thyristor'],
    text: '켜져 있는 SCR을 끄는(소호하는) 방법으로 옳은 것은?',
    choices: [
      { label: '애노드 전류를 유지전류 아래로 줄이거나 역전압을 건다', why: '정답이야. 게이트를 떼는 것만으로는 안 꺼져.' },
      { label: '게이트 신호를 없앤다', why: 'SCR은 한 번 켜지면 게이트 신호가 없어져도 계속 도통해.' },
      { label: '게이트 전류를 더 크게 흘린다', why: '이미 켜진 상태라 게이트를 더 흘려도 꺼지지 않아.' },
      { label: '애노드 전압을 순방향으로 높인다', why: '순방향 전압을 높이면 계속 켜져 있어.' },
    ],
    answer: 0,
    formula: '소호: Ia < 유지전류(holding current) 또는 역전압 인가',
    conclusion: 'SCR은 전류를 유지전류 아래로 낮춰야 꺼져.',
    steps: ['SCR은 게이트로 켜기만 할 수 있어.', '도통 중에는 게이트가 영향이 없어.', '전류를 유지전류 아래로 낮추거나 역전압을 걸면 차단 상태로 돌아가. 교류 회로는 전류가 0을 지날 때 저절로 꺼져.'],
    check: '게이트로 끌 수 있는 건 GTO야. SCR과 구분해.',
    traps: ['래칭전류(켜지는 데 필요한 최소 전류)는 유지전류보다 커.'],
  });

  S({
    id: 'st-mc2-alpha',
    concepts: ['mc-thyristor'],
    text: '사이리스터 위상제어 정류회로에서 평균 출력전압을 낮추려면 어떻게 해야 해?',
    choices: [
      { label: '제어각(점호각) α를 크게 한다', why: '정답이야. 늦게 켤수록 평균이 작아져.' },
      { label: '제어각 α를 작게 한다', why: 'α를 줄이면 일찍 켜져서 출력이 커져.' },
      { label: '게이트 전류의 크기를 줄인다', why: '게이트 전류는 켜는 신호일 뿐이라 크기로 출력 전압을 조절하지 않아.' },
      { label: '전원 주파수를 2배로 한다', why: '평균전압 식에 주파수는 없어.' },
    ],
    answer: 0,
    formula: 'Ed ∝ (1 + cosα)/2 (저항 부하)',
    conclusion: 'α를 키우면 평균 출력전압이 낮아져.',
    steps: ['점호(켜는) 시점을 늦추면 파형의 앞부분이 잘려.', '잘린 만큼 평균 전압이 줄어.', 'α = 0°이면 다이오드 정류와 같고 α가 180°에 가까울수록 0에 가까워(저항 부하).'],
    check: 'cosα가 α에 따라 감소하니까 식과 일치해.',
    traps: ['게이트 신호의 "크기"가 아니라 "시점"으로 조절해.'],
  });
})(globalThis.GISA);
