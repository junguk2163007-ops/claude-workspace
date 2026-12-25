// 문제은행 확장 묶음 em1 — 전기자기학: 전류가 만드는 자계
// 진공·공기 기준: 1/(4πε₀) = 9×10⁹, ε₀ = 8.855×10⁻¹², μ₀ = 4π×10⁻⁷
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const PI = Math.PI;
  const S3 = Math.sqrt(3);
  const U = (u, d) => (v) => q(v, u, d);
  const SC = (u) => (v) => F.qs(v, u);

  T({
    id: 'em1-mag-finite',
    concept: 'em-magfield',
    gen(r) {
      const [h, a] = r.pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]);
      const I = r.pick([2, 5, 10, 20, 50]);
      const hm = h / 10;
      const am = a / 10;
      const s = h / Math.hypot(h, a);
      const H = (I * s) / (2 * PI * am);
      const lab = U('AT/m', 3);
      return {
        params: { l: 2 * hm, r: am, I },
        text: '길이 ' + q(2 * hm, 'm') + '인 곧은 도선 토막에 ' + q(I, 'A') + '가 흘러. 도선의 한가운데에서 도선과 수직으로 ' + q(am, 'm') + ' 떨어진 점에, 이 토막이 만드는 자계의 세기는 약 몇 AT/m야?',
        formula: 'H = I / (4πr) × (sinθ₁ + sinθ₂)',
        label: lab,
        answer: H,
        distractors: [
          { v: I / (2 * PI * am), why: '무한히 긴 도선 공식 I/(2πr)을 썼어. 토막은 길이가 정해져 있어서 그보다 작아져.' },
          { v: (I * s) / (4 * PI * am), why: 'sinθ를 한쪽만 더했어. 점이 가운데라서 위·아래 절반이 똑같이 기여해.' },
          { v: (I * (a / Math.hypot(h, a))) / (2 * PI * am), why: 'sinθ 자리에 cosθ를 넣었어. θ는 수직선과 "도선 끝을 바라보는 선" 사이의 각이야.' },
          { v: (I * s) / (2 * am), why: 'π를 빠뜨렸어.' },
        ],
        conclusion: 'sinθ = ' + n(s, 4) + ' → H = ' + n(I) + ' × ' + n(s, 4) + ' / (2π × ' + n(am) + ') ≈ ' + lab(H),
        steps: [
          '길이가 정해진 도선 토막은 H = I/(4πr) × (sinθ₁ + sinθ₂)를 써. r은 도선까지의 수직 거리, θ는 그 수직선에서 도선 양 끝을 올려다본 각이야.',
          '점이 한가운데 맞은편이라 양쪽 길이는 ' + n(hm) + ' m씩. 끝까지의 빗변 = √(' + n(hm) + '² + ' + n(am) + '²) = ' + n(Math.hypot(hm, am), 4) + ' m.',
          'sinθ₁ = sinθ₂ = ' + n(hm) + ' ÷ ' + n(Math.hypot(hm, am), 4) + ' = ' + n(s, 4) + '.',
          'H = ' + n(I) + ' ÷ (4π × ' + n(am) + ') × 2 × ' + n(s, 4) + ' ≈ ' + lab(H) + '.',
        ],
        check: '도선이 아주 길어지면 sinθ → 1이라 I/(2πr) = ' + n(I / (2 * PI * am), 3) + '이 돼. 토막의 답은 그보다 작아야 해.',
        traps: ['각 θ는 수직선을 기준으로 재. 도선을 기준으로 재면 sin과 cos이 바뀌어.'],
      };
    },
  });

  T({
    id: 'em1-mag-square',
    concept: 'em-magfield',
    gen(r) {
      const a = r.pick([0.1, 0.2, 0.4, 0.5, 1, 2]);
      const I = r.pick([1, 2, 4, 5, 10]);
      const N = r.pick([1, 5, 10, 20]);
      const H = (2 * Math.SQRT2 * N * I) / (PI * a);
      const lab = U('AT/m', 2);
      return {
        params: { a, I, N },
        text: '한 변이 ' + q(a, 'm') + '인 정사각형 모양으로 ' + N + '회 감은 코일에 ' + q(I, 'A') + '를 흘렸어. 정사각형 한가운데의 자계의 세기는 약 몇 AT/m야?',
        formula: 'H = 2√2·NI / (πa)',
        label: lab,
        answer: H,
        distractors: [
          { v: H / 4, why: '한 변이 만드는 자계만 구했어. 네 변이 같은 방향으로 더해지니까 4배야.' },
          { v: (N * I) / a, why: '반지름 a/2인 원형 코일로 바꿔서 풀었어. 정사각형은 원이 아니야.' },
          { v: (4 * N * I) / (PI * a), why: '각 변을 무한히 긴 도선 I/(2πr)으로 계산했어. 변은 길이가 정해져 있어서 sin45°를 곱해야 해.' },
          { v: H / Math.SQRT2 / 2, why: 'sin45°를 한쪽 끝만 넣고 계산했어.' },
        ],
        conclusion: 'H = 2√2 × ' + N + ' × ' + n(I) + ' / (π × ' + n(a) + ') ≈ ' + lab(H),
        steps: [
          '정사각형 중심에서 각 변까지의 수직 거리는 a/2 = ' + n(a / 2) + ' m, 변 끝을 바라보는 각은 45°야.',
          '한 변: H₁ = I/(4π × a/2) × (sin45° + sin45°) = I/(√2·πa).',
          '네 변의 방향이 모두 같아서 4배, ' + N + '번 감았으니 다시 ' + N + '배.',
          'H = 2√2 × ' + n(N * I) + ' ÷ (3.1416 × ' + n(a) + ') ≈ ' + lab(H) + '.',
        ],
        check: '변에 내접하는 원(반지름 a/2)의 NI/a = ' + n((N * I) / a, 2) + '보다 조금 작아야 해. 도선이 원보다 멀리 돌기 때문이야.',
        traps: ['정사각형 2√2I/(πa), 정삼각형 9I/(2πa), 정육각형 √3I/(πa). a는 "한 변의 길이"야.'],
      };
    },
  });

  T({
    id: 'em1-mag-polygon',
    concept: 'em-magfield',
    gen(r) {
      const tri = r.chance(0.5);
      const a = r.pick([0.1, 0.2, 0.3, 0.5, 1, 2]);
      const I = r.pick([1, 2, 3, 5, 10, 20]);
      const H = tri ? (9 * I) / (2 * PI * a) : (S3 * I) / (PI * a);
      const lab = U('AT/m', 2);
      const name = tri ? '정삼각형' : '정육각형';
      return {
        params: { shape: tri ? 3 : 6, a, I },
        text: '한 변이 ' + q(a, 'm') + '인 ' + name + ' 회로(1회)에 ' + q(I, 'A') + '가 흘러. 도형 중심의 자계의 세기는 약 몇 AT/m야?',
        formula: tri ? '정삼각형 중심 H = 9I / (2πa)' : '정육각형 중심 H = √3·I / (πa)',
        label: lab,
        answer: H,
        distractors: [
          { v: tri ? (S3 * I) / (PI * a) : (9 * I) / (2 * PI * a), why: (tri ? '정육각형' : '정삼각형') + ' 공식을 썼어.' },
          { v: (2 * Math.SQRT2 * I) / (PI * a), why: '정사각형 공식 2√2I/(πa)을 썼어.' },
          { v: H / (tri ? 3 : 6), why: '한 변이 만드는 자계만 구했어. 변의 수만큼 더해야 해.' },
          { v: H * PI, why: 'π를 빠뜨렸어.' },
          { v: H / 2, why: '변 끝을 바라보는 각의 sin을 한쪽만 더했어.' },
        ],
        conclusion: 'H = ' + (tri ? '9 × ' + n(I) + ' / (2π × ' + n(a) + ')' : '√3 × ' + n(I) + ' / (π × ' + n(a) + ')') + ' ≈ ' + lab(H),
        steps: [
          '중심에서 한 변까지의 수직 거리: ' + (tri ? 'a/(2√3)' : '√3a/2') + ', 변 끝을 바라보는 각: ' + (tri ? '60°' : '30°') + '.',
          '한 변의 자계 = I/(4πr) × 2sinθ 를 구한 뒤 ' + (tri ? '3' : '6') + '배 하면 ' + (tri ? '9I/(2πa)' : '√3I/(πa)') + '가 돼.',
          '값을 넣으면 H ≈ ' + lab(H) + '.',
        ],
        check: '변 수가 많아질수록 원에 가까워져. 중심에서 변까지가 가까운 정삼각형 쪽이 같은 a에서 훨씬 커.',
        traps: ['도형마다 계수가 달라. a가 한 변인지 외접원 반지름인지 문제에서 꼭 확인해.'],
      };
    },
  });

  T({
    id: 'em1-mag-arc',
    concept: 'em-magfield',
    gen(r) {
      const th = r.pick([60, 90, 120, 135, 240, 270]);
      const a = r.pick([0.1, 0.2, 0.25, 0.5]);
      const I = r.pick([2, 4, 6, 12, 24]);
      const H = ((I / (2 * a)) * th) / 360;
      const lab = U('AT/m', 3);
      return {
        params: { th, a, I },
        text: '반지름 ' + q(a, 'm') + ', 중심각 ' + th + '°인 원호 모양 도선에 ' + q(I, 'A') + '가 흘러. 전류를 넣고 빼는 나머지 도선은 원의 중심을 향하는 곧은 선(연장선이 중심을 지남)이야. 원 중심의 자계의 세기는?',
        formula: 'H = I/(2a) × θ/360°',
        label: lab,
        answer: H,
        distractors: [
          { v: I / (2 * a), why: '원 한 바퀴 전체로 계산했어. 원호는 ' + th + '°만큼만 있어.' },
          { v: ((I / (2 * a)) * (360 - th)) / 360, why: '없는 쪽 원호(360° − ' + th + '°)를 계산했어.' },
          { v: ((I / (2 * PI * a)) * th) / 360, why: '직선 도선의 2πa를 분모에 넣었어. 원형 중심은 2a야.' },
          { v: ((I / (2 * a)) * th) / 180, why: '반원(180°)을 1로 잘못 잡았어. 기준은 한 바퀴 360°.' },
          { v: ((I / (4 * PI * a)) * th) / 360, why: '비오-사바르의 4π만 남기고 원호 길이를 빠뜨렸어.' },
        ],
        conclusion: 'H = ' + n(I) + ' / (2 × ' + n(a) + ') × ' + th + '/360 = ' + lab(H),
        steps: [
          '원 한 바퀴가 중심에 만드는 자계는 I/(2a)야.',
          '원호는 그중 θ/360 만큼이야: ' + th + '/360 = ' + n(th / 360, 4) + '.',
          '중심을 향하는 곧은 도선은 비오-사바르 법칙의 sin 값이 0이라 중심 자계를 만들지 않아.',
          'H = ' + n(I / (2 * a), 3) + ' × ' + n(th / 360, 4) + ' = ' + lab(H) + '.',
        ],
        check: '원호 길이 aθ로 직접 계산: I × (a × ' + n((th * PI) / 180, 4) + ') / (4πa²) = ' + n(H, 3) + '.',
        traps: ['반원이면 I/(4a), 4분의 1원이면 I/(8a).'],
      };
    },
  });

  T({
    id: 'em1-mag-axis',
    concept: 'em-magfield',
    gen(r) {
      const [a, x] = r.pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]);
      const am = a / 100;
      const xm = x / 100;
      const I = r.pick([1, 2, 5, 10]);
      const N = r.pick([10, 20, 50, 100]);
      const d = Math.hypot(am, xm);
      const H = (N * I * am * am) / (2 * d * d * d);
      const lab = U('AT/m', 1);
      return {
        params: { a: am, x: xm, I, N },
        text: '반지름 ' + q(a, 'cm') + ', ' + N + '회 감은 원형 코일에 ' + q(I, 'A') + '를 흘렸어. 코일 중심에서 중심축을 따라 ' + q(x, 'cm') + ' 떨어진 점의 자계의 세기는?',
        formula: 'H = N·I·a² / (2·(a² + x²)^(3/2))',
        label: lab,
        answer: H,
        distractors: [
          { v: (N * I) / (2 * am), why: '코일 중심(x = 0)의 값을 썼어. 축을 따라 멀어지면 작아져.' },
          { v: (N * I) / (2 * d), why: '거리만 빗변으로 바꾸고 a²/(a² + x²)를 빠뜨렸어.' },
          { v: (N * I * am) / (2 * d * d), why: '지수를 3/2 대신 1로 계산했어.' },
          { v: (N * I * am * am) / (2 * xm * xm * xm), why: '거리를 x만 썼어. 도선의 각 점까지 거리는 √(a² + x²)야.' },
          { v: (I * am * am) / (2 * d * d * d), why: '감은 수 N을 빠뜨렸어.' },
        ],
        conclusion: '거리 √(a² + x²) = ' + n(d, 4) + ' m → H = ' + N + ' × ' + n(I) + ' × ' + n(am) + '² / (2 × ' + n(d, 4) + '³) ≈ ' + lab(H),
        steps: [
          'cm를 m로: a = ' + n(am) + ' m, x = ' + n(xm) + ' m.',
          '도선 위의 점에서 그 축 위 점까지 거리 = √(a² + x²) = ' + n(d, 4) + ' m.',
          '축 방향 성분만 남아서 H = NIa²/(2(a² + x²)^(3/2)).',
          '값을 넣으면 H ≈ ' + lab(H) + '.',
        ],
        check: 'x = 0을 넣으면 NI/(2a) = ' + n((N * I) / (2 * am), 1) + '. 축을 따라 나가면 그보다 작아지니 맞아.',
        traps: ['(a² + x²)의 3/2 제곱 = (빗변)³이야. 3·4·5 삼각형이면 암산돼.'],
      };
    },
  });

  T({
    id: 'em1-mag-cylinder',
    concept: 'em-magfield',
    gen(r) {
      const a = r.pick([2, 4, 5, 8, 10]);
      const k = r.pick([0.25, 0.4, 0.5, 0.6, 0.8]);
      const rr = a * k;
      const I = r.pick([10, 20, 50, 100, 200]);
      const H = ((rr / 100) * I) / (2 * PI * (a / 100) ** 2);
      const lab = U('AT/m', 1);
      return {
        params: { a, rr, I },
        text: '반지름 ' + q(a, 'cm') + '인 긴 원통형 도체에 ' + q(I, 'A') + '가 단면에 고르게 흘러. 중심축에서 ' + q(rr, 'cm') + ' 떨어진 도체 "내부" 점의 자계의 세기는 약 몇 AT/m야?',
        formula: '도체 내부 H = r·I / (2πa²)',
        label: lab,
        answer: H,
        distractors: [
          { v: I / (2 * PI * (rr / 100)), why: '바깥쪽 공식 I/(2πr)을 썼어. 안쪽 점은 반지름 r 안에 든 전류만 자계를 만들어.' },
          { v: I / (2 * PI * (a / 100)), why: '도체 표면(r = a)의 값이야.' },
          { v: H * k, why: '안에 든 전류는 면적비 (r/a)²인데, 나누는 둘레까지 2πa로 해서 r/a가 한 번 더 곱해졌어.' },
          { v: 2 * H, why: '분모의 2를 빠뜨렸어.' },
          { v: ((rr / 100) * I) / (2 * PI * (a / 100)), why: '분모의 a를 제곱하지 않았어.' },
        ],
        conclusion: 'H = ' + n(rr / 100) + ' × ' + n(I) + ' / (2π × ' + n(a / 100) + '²) ≈ ' + lab(H),
        steps: [
          '반지름 r인 원 안에 든 전류는 면적 비율만큼: I × (r/a)² = ' + n(I * k * k) + ' A.',
          '앙페르 법칙: H × 2πr = 안에 든 전류.',
          '정리하면 H = rI/(2πa²). cm는 m로 바꿔서 넣어.',
          'H ≈ ' + lab(H) + '.',
        ],
        check: '중심(r = 0)에서는 0, 표면에서는 I/(2πa) = ' + n(I / (2 * PI * (a / 100)), 1) + '. 지금 점은 r/a = ' + n(k) + '배라서 그 값의 ' + n(k) + '배야.',
        traps: ['전류가 고르게 흐르면 내부는 r에 비례, 외부는 1/r. 전류가 표면에만 흐르면 내부 자계는 0이야.'],
      };
    },
  });

  T({
    id: 'em1-mag-two-wires',
    concept: 'em-magfield',
    gen(r) {
      const I1 = r.pick([5, 10, 15, 20, 30]);
      const I2 = r.pick([2, 4, 6, 8, 12, 25]);
      const d = r.pick([0.2, 0.4, 0.5, 1, 2]);
      const same = r.chance(0.5);
      const H = (same ? Math.abs(I1 - I2) : I1 + I2) / (PI * d);
      const lab = U('AT/m', 3);
      return {
        params: { I1, I2, d, same },
        text: '간격 ' + q(d, 'm') + '인 무한히 긴 두 평행 도선에 ' + q(I1, 'A') + '와 ' + q(I2, 'A') + '가 서로 ' + (same ? '같은' : '반대') + ' 방향으로 흘러. 두 도선 사이 정확히 가운데 점의 자계의 세기는 약 몇 AT/m야?',
        formula: '가운데 점: 같은 방향 |I₁ − I₂|/(πd), 반대 방향 (I₁ + I₂)/(πd)',
        label: lab,
        answer: H,
        distractors: [
          { v: (same ? I1 + I2 : Math.abs(I1 - I2)) / (PI * d), why: '더하기/빼기를 반대로 했어. 가운데에서는 같은 방향 전류의 자계끼리 서로 반대라 빼야 하고, 반대 방향 전류의 자계끼리는 더해져.' },
          { v: H / 2, why: '거리를 d로 넣었어. 가운데 점은 각 도선에서 d/2 떨어져 있어.' },
          { v: I1 / (PI * d), why: '한쪽 도선의 자계만 구했어.' },
          { v: Math.hypot(I1, I2) / (PI * d), why: '두 자계를 직각으로 보고 √ 합성했어. 가운데 점에서는 두 자계가 한 직선 위에 있어.' },
          { v: H * PI, why: 'π를 빠뜨렸어.' },
        ],
        conclusion: 'H = ' + (same ? '|' + I1 + ' − ' + I2 + '|' : '(' + I1 + ' + ' + I2 + ')') + ' / (π × ' + n(d) + ') ≈ ' + lab(H),
        steps: [
          '가운데 점은 각 도선에서 d/2 = ' + n(d / 2) + ' m 떨어져 있어. 각 자계는 I/(2π × d/2) = I/(πd).',
          '오른나사 법칙으로 방향을 봐: ' + (same ? '같은 방향 전류면 가운데에서 두 자계가 서로 반대야 → 뺄셈.' : '반대 방향 전류면 가운데에서 두 자계가 같은 쪽이야 → 덧셈.'),
          'H = ' + (same ? n(Math.abs(I1 - I2)) : n(I1 + I2)) + ' ÷ (3.1416 × ' + n(d) + ') ≈ ' + lab(H) + '.',
        ],
        check: '각각의 자계는 ' + n(I1 / (PI * d), 3) + ', ' + n(I2 / (PI * d), 3) + ' AT/m. 이 둘의 ' + (same ? '차' : '합') + '가 답이야.',
        traps: ['같은 전류가 같은 방향으로 흐르면 가운데 자계는 0이야.'],
      };
    },
  });

  T({
    id: 'em1-mag-inverse',
    concept: 'em-magfield',
    gen(r) {
      const mode = r.pick(['I', 'N', 'n']);
      if (mode === 'n') {
        const I = r.pick([0.5, 1, 2, 4, 5]);
        const nn = r.pick([200, 400, 500, 800, 1000, 1500, 2000]);
        const H = nn * I;
        const lab = U('회/m');
        return {
          params: { mode, H, I },
          text: '아주 긴 솔레노이드에 ' + q(I, 'A') + '를 흘려서 내부 자계를 ' + q(H, 'AT/m') + '로 만들려고 해. 길이 1 m당 몇 회 감아야 해?',
          formula: 'H = n·I → n = H / I',
          label: lab,
          answer: nn,
          distractors: [
            { v: H * I, why: '곱했어. H = nI니까 n은 H를 I로 나눠.' },
            { v: (2 * PI * H) / I, why: '2π를 곱했어. 긴 솔레노이드 공식에는 π가 없어.' },
            { v: nn / 2, why: '원형 코일 중심의 2를 끌어왔어.' },
            { v: nn * 2, why: '2를 곱할 이유가 없어.' },
          ],
          conclusion: 'n = ' + n(H) + ' / ' + n(I) + ' = ' + lab(nn),
          steps: ['긴 솔레노이드 안의 자계는 H = nI (n: 1 m당 감은 수).', 'n에 대해 풀면 n = H/I.', n(H) + ' ÷ ' + n(I) + ' = ' + lab(nn) + '.'],
          check: n(nn) + '회/m × ' + n(I) + ' A = ' + n(H) + ' AT/m.',
          traps: ['n은 "전체 감은 수"가 아니라 "1 m당" 감은 수야.'],
        };
      }
      const a = r.pick([0.05, 0.1, 0.2, 0.25, 0.5]);
      const N = r.pick([10, 20, 40, 50, 100, 200]);
      const I = r.pick([1, 2, 4, 5, 8]);
      const H = (N * I) / (2 * a);
      const askI = mode === 'I';
      const ans = askI ? I : N;
      const lab = U(askI ? 'A' : '회');
      return {
        params: { mode, H, a, N, I },
        text: askI
          ? '반지름 ' + q(a, 'm') + ', ' + N + '회 감은 원형 코일의 중심 자계를 ' + q(H, 'AT/m') + '로 만들려면 전류를 얼마 흘려야 해?'
          : '반지름 ' + q(a, 'm') + '인 원형 코일에 ' + q(I, 'A') + '를 흘려 중심 자계를 ' + q(H, 'AT/m') + '로 만들려면 코일을 몇 회 감아야 해?',
        formula: askI ? 'H = NI/(2a) → I = 2aH/N' : 'H = NI/(2a) → N = 2aH/I',
        label: lab,
        answer: ans,
        distractors: [
          { v: ans / 2, why: '분모의 2a를 a로 잘못 뒤집었어. H = NI/(2a)라서 2aH가 필요해.' },
          { v: ans * PI, why: '직선 도선처럼 2πa를 썼어. 원형 코일 중심은 2a야.' },
          { v: ans * 2, why: '2를 한 번 더 곱했어.' },
          { v: ans / (2 * a), why: '2a를 곱하지 않았거나 나눠 버렸어.' },
          { v: ans * 4, why: '지름을 반지름처럼 다시 2배 했어.' },
        ],
        conclusion: (askI ? 'I = 2 × ' + n(a) + ' × ' + n(H) + ' / ' + N : 'N = 2 × ' + n(a) + ' × ' + n(H) + ' / ' + n(I)) + ' = ' + lab(ans),
        steps: [
          '원형 코일 중심 자계: H = NI/(2a). N은 감은 수, a는 반지름.',
          '모르는 값만 남기고 옮겨: ' + (askI ? 'I = 2aH/N.' : 'N = 2aH/I.'),
          '2 × ' + n(a) + ' × ' + n(H) + ' ÷ ' + n(askI ? N : I) + ' = ' + lab(ans) + '.',
        ],
        check: n(N) + ' × ' + n(I) + ' ÷ (2 × ' + n(a) + ') = ' + n(H) + ' AT/m.',
        traps: ['역산 문제는 공식을 먼저 정리한 뒤 숫자를 넣으면 실수가 줄어.'],
      };
    },
  });

  T({
    id: 'em1-mag-rewind',
    concept: 'em-magfield',
    gen(r) {
      const n1 = r.pick([1, 1, 2, 3]);
      const n2 = r.pick([2, 3, 4, 5, 6, 8, 10]);
      if (n1 === n2) return null;
      const k = (n2 / n1) ** 2;
      const lab = (v) => n(v, 3) + '배';
      return {
        params: { n1, n2 },
        text: '길이가 일정한 도선으로 ' + n1 + '회 감은 원형 코일을 만들었다가, 같은 도선을 모두 풀어 ' + n2 + '회 감은 원형 코일로 다시 만들었어. 전류가 같다면 중심 자계는 처음의 몇 배야?',
        formula: 'H = NI/(2a), 도선 길이 = N × 2πa (일정)',
        label: lab,
        answer: k,
        distractors: [
          { v: n2 / n1, why: '감은 수만 바꾸고 반지름이 줄어드는 것을 놓쳤어. 도선 길이가 같으니 반지름도 작아져.' },
          { v: n1 / n2, why: '반지름 변화만 거꾸로 반영했어.' },
          { v: (n1 / n2) ** 2, why: '배수를 뒤집었어. 촘촘히 감을수록 중심 자계는 커져.' },
          { v: (n2 / n1) ** 3, why: '반지름 효과를 두 번 곱했어.' },
          { v: n2 * n1, why: '두 감은 수를 곱했어. 비율을 써야 해.' },
        ],
        conclusion: '감은 수 ' + n(n2 / n1, 3) + '배 × 반지름 때문에 또 ' + n(n2 / n1, 3) + '배 → ' + lab(k),
        steps: [
          '도선 길이 = 감은 수 × 원둘레 = N × 2πa가 일정해. 그래서 N이 커지면 반지름 a는 그 비율만큼 작아져.',
          '반지름은 ' + n1 + '/' + n2 + '배가 돼.',
          'H = NI/(2a): N이 ' + n(n2 / n1, 3) + '배, 분모 a가 ' + n(n1 / n2, 4) + '배 → H는 (' + n2 + '/' + n1 + ')² = ' + lab(k) + '.',
        ],
        check: '처음 N = ' + n1 + ', a = 1로 두면 새 반지름 = ' + n(n1 / n2, 4) + ', H 비 = (' + n2 + '/' + n(n1 / n2, 4) + ') ÷ ' + n1 + ' = ' + n(k, 3) + '.',
        traps: ['"같은 도선"이라는 말이 나오면 길이 일정 → 반지름이 같이 변해.'],
      };
    },
  });

  T({
    id: 'em1-mag-pole',
    concept: 'em-magfield',
    gen(r) {
      const askF = r.chance(0.5);
      const m1 = r.pick([1, 2, 3, 4, 5]);
      const m2 = r.pick([1, 2, 3, 4, 5, 8]);
      const d = r.pick([0.05, 0.1, 0.2, 0.3, 0.5]);
      const k = 6.33e4;
      const H = (k * m1 * 1e-4) / (d * d);
      const Fv = H * m2 * 1e-4;
      const ans = askF ? Fv : H;
      const lab = SC(askF ? 'N' : 'AT/m');
      return {
        params: askF ? { mode: 'F', m1, m2, d } : { mode: 'H', m1, d },
        text: askF
          ? '공기 중에서 세기 ' + m1 + '×10⁻⁴ Wb와 ' + m2 + '×10⁻⁴ Wb인 두 점자극이 ' + q(d, 'm') + ' 떨어져 있어. 작용하는 힘의 크기는? (1/(4πμ₀) = 6.33×10⁴)'
          : '공기 중의 세기 ' + m1 + '×10⁻⁴ Wb인 점자극에서 ' + q(d, 'm') + ' 떨어진 점의 자계의 세기는? (1/(4πμ₀) = 6.33×10⁴)',
        formula: askF ? 'F = 6.33×10⁴ × m₁m₂ / r²  [N]' : 'H = 6.33×10⁴ × m / r²  [AT/m]',
        label: lab,
        answer: ans,
        distractors: [
          { v: ans * d, why: '거리를 제곱하지 않았어. 자극의 쿨롱 법칙도 1/r²이야.' },
          { v: (ans * 9e9) / k, why: '전하의 상수 9×10⁹를 썼어. 자극은 6.33×10⁴이야.' },
          { v: ans / (4 * PI), why: '6.33×10⁴에 이미 4π가 들어 있는데 한 번 더 나눴어.' },
          { v: ans / d, why: '거리를 세 번 나눴어.' },
          { v: ans * 10, why: '10의 지수를 하나 틀렸어.' },
        ],
        conclusion: askF
          ? 'F = 6.33×10⁴ × ' + m1 + '×10⁻⁴ × ' + m2 + '×10⁻⁴ / ' + n(d) + '² ≈ ' + lab(ans)
          : 'H = 6.33×10⁴ × ' + m1 + '×10⁻⁴ / ' + n(d) + '² ≈ ' + lab(ans),
        steps: [
          '자극의 세기 m[Wb]에도 전하와 똑같은 모양의 쿨롱 법칙이 있어. 상수만 1/(4πμ₀) = 6.33×10⁴.',
          askF ? '분자: 6.33×10⁴ × ' + m1 * m2 + '×10⁻⁸. 분모: r² = ' + n(d * d, 4) + '.' : '분자: 6.33×10⁴ × ' + m1 + '×10⁻⁴. 분모: r² = ' + n(d * d, 4) + '.',
          '나누면 ' + lab(ans) + '.',
        ],
        check: askF ? '자계를 먼저 구하면 H = ' + F.qs(H, 'AT/m') + ', F = mH로 곱해도 같아.' : '거리를 2배로 하면 1/4인 ' + lab(ans / 4) + '가 돼야 해.',
        traps: ['전기: F = 9×10⁹Q₁Q₂/r², 자기: F = 6.33×10⁴m₁m₂/r², 그리고 F = mH.'],
      };
    },
  });

  T({
    id: 'em1-mag-biot',
    concept: 'em-magfield',
    gen(r) {
      const I = r.pick([5, 10, 20, 50, 100]);
      const dl = r.pick([1, 2, 4, 5]);
      const rr = r.pick([0.1, 0.2, 0.5, 1]);
      const th = r.pick([30, 45, 60, 90]);
      const dH = (I * (dl / 100) * Math.sin((th * PI) / 180)) / (4 * PI * rr * rr);
      const lab = SC('AT/m');
      return {
        params: { I, dl, rr, th },
        text: '전류 ' + q(I, 'A') + '가 흐르는 도선의 아주 짧은 부분(길이 ' + q(dl, 'cm') + ')이 있어. 이 부분에서 거리 ' + q(rr, 'm') + ', 전류 방향과 ' + th + '°를 이루는 점에 이 부분이 만드는 자계의 세기는?',
        formula: '비오-사바르: ΔH = I·Δl·sinθ / (4πr²)',
        label: lab,
        answer: dH,
        distractors: [
          { v: dH * 4 * PI, why: '4π를 빠뜨렸어.' },
          { v: dH * 2 * rr, why: '직선 도선처럼 2πr로 나눴어. 짧은 토막 하나는 4πr²이야.' },
          { v: dH * rr, why: '거리를 제곱하지 않았어.' },
          { v: dH * 100, why: 'cm를 m로 바꾸지 않았어.' },
          { v: dH / Math.sin((th * PI) / 180), why: 'sinθ를 빠뜨렸어.' },
        ],
        conclusion: 'ΔH = ' + n(I) + ' × ' + n(dl / 100) + ' × sin ' + th + '° / (4π × ' + n(rr) + '²) ≈ ' + lab(dH),
        steps: [
          '비오-사바르 법칙은 "도선 한 토막"이 만드는 자계를 알려 줘.',
          '단위: Δl = ' + n(dl) + ' cm = ' + n(dl / 100) + ' m. sin ' + th + '° = ' + n(Math.sin((th * PI) / 180), 4) + '.',
          'ΔH = I·Δl·sinθ/(4πr²) ≈ ' + lab(dH) + '.',
        ],
        check: '전류 방향의 연장선 위(θ = 0°)라면 0, 수직(90°)일 때 가장 커.',
        traps: ['토막은 4πr², 무한 직선은 2πr, 원형 중심은 2a.'],
      };
    },
  });

  T({
    id: 'em1-mag-rect-flux',
    concept: 'em-magfield',
    gen(r) {
      const I = r.pick([10, 20, 50, 100, 200]);
      const a = r.pick([0.1, 0.2, 0.5]);
      const k = r.pick([2, 3, 4, 5]);
      const w = a * (k - 1);
      const l = r.pick([0.5, 1, 2, 4]);
      const phi = 2e-7 * I * l * Math.log(k) * 1e6;
      const lab = U('μWb', 3);
      return {
        params: { I, a, w: +w.toFixed(3), l },
        text: '긴 직선 도선에 ' + q(I, 'A') + '가 흘러. 도선과 같은 평면에, 긴 변(길이 ' + q(l, 'm') + ')이 도선과 평행한 직사각형을 놓았어. 가까운 변은 도선에서 ' + q(a, 'm') + ', 짧은 변의 길이는 ' + q(+w.toFixed(3), 'm') + '야. 직사각형을 통과하는 자속은 약 몇 μWb야? (공기 중)',
        formula: 'Φ = (μ₀I·l / 2π) × ln((a + w)/a)',
        label: lab,
        answer: phi,
        distractors: [
          { v: 2e-7 * I * l * Math.log(1 + w) * 1e6, why: 'ln 안을 (a + w)/a가 아니라 1 + w로 넣었어.' },
          { v: ((2e-7 * I * l * w) / a) * 1e6, why: '가까운 변의 B가 전체에 똑같다고 보고 넓이를 곱했어. B는 거리에 따라 줄어서 적분해야 해.' },
          { v: 2e-7 * I * l * Math.log10(k) * 1e6, why: '상용로그 log를 썼어. 적분에서 나오는 건 자연로그 ln이야.' },
          { v: phi * 2 * PI, why: '2π로 나누지 않았어.' },
          { v: ((2e-7 * I * l * w) / (a + w / 2)) * 1e6, why: '가운데 거리의 B로 근사했어. 정확한 값은 ln이 들어가.' },
        ],
        conclusion: 'Φ = 2×10⁻⁷ × ' + n(I) + ' × ' + n(l) + ' × ln ' + k + ' ≈ ' + lab(phi),
        steps: [
          '도선에서 x만큼 떨어진 곳의 자속밀도는 B = μ₀I/(2πx). 거리에 따라 달라져.',
          '폭 dx인 가는 띠의 자속 B·l·dx를 x = a부터 a + w까지 더해(적분).',
          '∫dx/x = ln, 그래서 Φ = (μ₀Il/2π)·ln((a + w)/a). (a + w)/a = ' + k + '.',
          'μ₀/2π = 2×10⁻⁷ → Φ ≈ ' + lab(phi) + '.',
        ],
        check: '가까운 변의 B를 전체에 곱한 값(' + n((2e-7 * I * l * w * 1e6) / a, 3) + ')보다 작고, 먼 변의 B를 곱한 값(' + n((2e-7 * I * l * w * 1e6) / (a + w), 3) + ')보다 커야 해.',
        traps: ['B가 위치마다 다르면 Φ = BS를 바로 쓰면 안 돼.'],
      };
    },
  });
})(globalThis.GISA);

// ── 전계와 전위 ──
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const PI = Math.PI;
  const EPS0 = 8.855e-12;
  const U = (u, d) => (v) => q(v, u, d);
  const SC = (u) => (v) => F.qs(v, u);
  const times = (v) => F.ratio(v) + '배';

  T({
    id: 'em1-ef-midpoint',
    concept: 'em-efield',
    gen(r) {
      const Q1 = r.pick([3, 4, 5, 6, 8, 10]);
      const Q2 = r.pick([1, 2, 7, 9, 12]);
      const d = r.pick([0.2, 0.4, 0.6, 1, 2]);
      const same = r.chance(0.5);
      const h = d / 2;
      const E = (9 * (same ? Math.abs(Q1 - Q2) : Q1 + Q2)) / (h * h);
      const lab = U('V/m', 2);
      return {
        params: { Q1, Q2, d, same },
        text: '진공 중에 +' + q(Q1, 'nC') + '과 ' + (same ? '+' : '−') + q(Q2, 'nC') + '의 점전하가 ' + q(d, 'm') + ' 떨어져 있어. 두 전하를 잇는 선분의 한가운데에서 전계의 세기는?',
        formula: 'E = 9×10⁹·Q/r², 방향을 보고 더하거나 빼기',
        label: lab,
        answer: E,
        distractors: [
          { v: (9 * (same ? Q1 + Q2 : Math.abs(Q1 - Q2))) / (h * h), why: '방향을 반대로 판단했어. 가운데에서 같은 부호 전하의 전계는 서로 반대, 다른 부호는 같은 방향이야.' },
          { v: (9 * (same ? Math.abs(Q1 - Q2) : Q1 + Q2)) / (d * d), why: '거리를 d로 넣었어. 가운데 점은 각 전하에서 d/2야.' },
          { v: (9 * Math.hypot(Q1, Q2)) / (h * h), why: '두 전계를 직각인 것처럼 합성했어. 가운데에서는 한 직선 위에 있어.' },
          { v: (9 * Q1) / (h * h), why: '한쪽 전하의 전계만 구했어.' },
          { v: (9 * (same ? Math.abs(Q1 - Q2) : Q1 + Q2)) / h, why: '거리를 제곱하지 않았어(그건 전위 식이야).' },
        ],
        conclusion: 'E = 9 × ' + (same ? '|' + Q1 + ' − ' + Q2 + '|' : '(' + Q1 + ' + ' + Q2 + ')') + ' / ' + n(h) + '² = ' + lab(E),
        steps: [
          '가운데 점까지 거리는 각각 d/2 = ' + n(h) + ' m.',
          'nC이면 9×10⁹ × 10⁻⁹ = 9라서 E = 9Q/r². 각각 ' + n((9 * Q1) / (h * h), 2) + ', ' + n((9 * Q2) / (h * h), 2) + ' V/m.',
          '+1 C을 가운데에 놓는다고 상상해 봐. ' + (same ? '양쪽에서 서로 밀어서 방향이 반대 → 빼기.' : '+는 밀고 −는 당겨서 같은 방향 → 더하기.'),
          'E = ' + lab(E) + '.',
        ],
        check: '같은 크기, 같은 부호라면 가운데 전계는 0이어야 해. 식에 넣어 보면 빼기라서 0이 돼.',
        traps: ['전계는 벡터라 방향을 먼저, 전위는 스칼라라 부호 그대로 더해.'],
      };
    },
  });

  T({
    id: 'em1-ef-zero',
    concept: 'em-efield',
    gen(r) {
      const k = r.pick([2, 3, 4, 1 / 2, 1 / 3, 1 / 4]);
      const base = r.pick([1, 2, 3]);
      const Q1 = k < 1 ? base * Math.round(1 / k) ** 2 : base;
      const Q2 = k < 1 ? base : base * k * k;
      const d = (1 + k) * r.pick([0.1, 0.2, 0.3, 0.6, 1.2]);
      const dd = +d.toFixed(2);
      if (Math.abs(dd - d) > 1e-9) return null;
      const x = dd / (1 + k);
      const lab = U('m', 3);
      return {
        params: { Q1, Q2, d: dd },
        text: '+' + q(Q1, 'μC') + '(A)과 +' + q(Q2, 'μC') + '(B)의 점전하가 ' + q(dd, 'm') + ' 떨어져 있어. 두 전하 사이에서 전계가 0인 점은 A에서 몇 m 떨어진 곳이야?',
        formula: 'Q₁/x² = Q₂/(d − x)² → x = d·√Q₁ / (√Q₁ + √Q₂)',
        label: lab,
        answer: x,
        distractors: [
          { v: dd - x, why: 'B에서 잰 거리야. 문제는 A에서의 거리를 물었어.' },
          { v: (dd * Q1) / (Q1 + Q2), why: '√를 빠뜨렸어. 전계가 거리의 제곱에 반비례하니까 거리 비는 전하 비의 제곱근이야.' },
          { v: (dd * Q2) / (Q1 + Q2), why: '√도 빠뜨리고 A, B도 바뀌었어.' },
          { v: dd / 2, why: '가운데는 두 전하가 같을 때만 0이야.' },
          { v: (dd * Q1 * Q1) / (Q1 * Q1 + Q2 * Q2), why: '제곱근이 아니라 제곱을 했어.' },
        ],
        conclusion: 'x : (d − x) = √' + Q1 + ' : √' + Q2 + ' → x = ' + lab(x),
        steps: [
          '전계가 0 = 두 전하가 만드는 전계가 크기는 같고 방향은 반대.',
          '9×10⁹Q₁/x² = 9×10⁹Q₂/(d − x)². 양변에 제곱근을 씌우면 √Q₁/x = √Q₂/(d − x).',
          '거리 비 x : (d − x) = √' + Q1 + ' : √' + Q2 + ' = ' + n(Math.sqrt(Q1), 3) + ' : ' + n(Math.sqrt(Q2), 3) + '.',
          'x = ' + n(dd) + ' × ' + n(Math.sqrt(Q1), 3) + ' / ' + n(Math.sqrt(Q1) + Math.sqrt(Q2), 3) + ' = ' + lab(x) + '.',
        ],
        check: 'Q₁/x² = ' + n(Q1 / (x * x), 3) + ', Q₂/(d − x)² = ' + n(Q2 / (dd - x) ** 2, 3) + '. 같아.',
        traps: ['0점은 항상 "작은 전하" 쪽에 가까워.'],
      };
    },
  });

  T({
    id: 'em1-ef-ball',
    concept: 'em-efield',
    gen(r) {
      const Q = r.pick([1, 2, 4, 5, 8]);
      const a = r.pick([0.1, 0.2, 0.5, 1]);
      const k = r.pick([0.2, 0.4, 0.5, 0.6, 0.8]);
      const x = +(a * k).toFixed(3);
      const E = (9e9 * Q * 1e-9 * x) / a ** 3;
      const lab = U('V/m', 2);
      return {
        params: { Q, a, x },
        text: '반지름 ' + q(a, 'm') + '인 구 "전체 부피"에 +' + q(Q, 'nC') + '의 전하가 고르게 퍼져 있어(안팎의 유전율은 ε₀). 중심에서 ' + q(x, 'm') + ' 떨어진 내부 점의 전계의 세기는?',
        formula: '균일 대전 구 내부 E = 9×10⁹·Q·r / a³',
        label: lab,
        answer: E,
        distractors: [
          { v: (9 * Q) / (x * x), why: '전체 전하가 중심에 모였다고 봤어. 안쪽 점에는 반지름 r 안의 전하만 영향을 줘.' },
          { v: (9 * Q) / (a * a), why: '표면(r = a)의 전계야.' },
          { v: (9 * Q * x * x) / a ** 4, why: 'r/a를 두 번 곱했어. 안의 전하 (r/a)³을 r²으로 나누면 r/a가 한 번 남아.' },
          { v: (9 * Q * x ** 3) / a ** 3, why: '안에 든 전하만 구하고 r²으로 나누지 않았어.' },
          { v: (9 * Q) / (a * x), why: '1/r로 줄어드는 것처럼 계산했어. 내부에서는 r에 비례해.' },
        ],
        conclusion: 'E = 9 × ' + Q + ' × ' + n(x) + ' / ' + n(a) + '³ = ' + lab(E),
        steps: [
          '반지름 r인 구 안에 든 전하 = Q × (r/a)³ (부피 비).',
          '가우스 법칙: 그 전하가 중심에 있는 것처럼 E = 9×10⁹ × Q(r/a)³ / r².',
          '정리하면 E = 9×10⁹Qr/a³. nC이면 9×10⁹×10⁻⁹ = 9.',
          'E = ' + lab(E) + '.',
        ],
        check: '표면값 ' + n((9 * Q) / (a * a), 2) + ' V/m의 r/a = ' + n(k) + '배야. 중심에서는 0.',
        traps: ['도체구(전하가 표면에만)면 내부 전계는 0. "부피에 고르게"와 구분해.'],
      };
    },
  });

  T({
    id: 'em1-ef-flux-cube',
    concept: 'em-efield',
    gen(r) {
      const mode = r.pick(['face-psi', 'face-lines', 'corner']);
      const Q = r.pick([6, 12, 18, 24, 48, 72]);
      let ans, lab, text, dis, concl, steps, check;
      if (mode === 'face-psi') {
        ans = Q / 6;
        lab = U('nC', 3);
        text = '정육면체의 정중앙에 +' + q(Q, 'nC') + '의 점전하가 있어. 정육면체의 한 면을 통과하는 전속은?';
        dis = [
          { v: Q, why: '여섯 면 전체를 지나는 전속이야.' },
          { v: Q / 8, why: '8로 나눴어. 정육면체의 면은 6개야.' },
          { v: Q / 4, why: '면의 수를 4로 봤어.' },
          { v: Q / 12, why: '모서리 수 12로 나눴어.' },
        ];
        concl = '전속 = ' + Q + ' / 6 = ' + lab(ans);
        steps = ['가우스 법칙: 닫힌 면을 지나는 전체 전속 = 안의 전하 Q.', '전하가 정중앙이라 6개 면이 똑같이 나눠 가져.', Q + ' ÷ 6 = ' + lab(ans) + '.'];
        check = lab(ans) + ' × 6 = ' + Q + ' nC.';
      } else if (mode === 'face-lines') {
        ans = (Q * 1e-9) / (6 * EPS0);
        lab = U('개', 1);
        text = '진공 중 정육면체의 정중앙에 +' + q(Q, 'nC') + '의 점전하가 있어. 한 면을 통과하는 전기력선 수는 약 몇 개야? (ε₀ = 8.855×10⁻¹²)';
        dis = [
          { v: ans * 6, why: '여섯 면 전체의 전기력선 수야.' },
          { v: Q / 6, why: '이건 한 면의 전속(nC)이야. 전기력선 수는 Q/ε₀.' },
          { v: (Q * 1e-9) / (8 * EPS0), why: '면을 8개로 봤어.' },
          { v: (Q * 1e-9 * EPS0 * 1e24) / 6, why: 'ε₀로 나누지 않고 곱했어.' },
          { v: ans / 2, why: '계수를 잘못 잡았어.' },
        ];
        concl = '전기력선 = ' + Q + '×10⁻⁹ / (6 × 8.855×10⁻¹²) ≈ ' + lab(ans);
        steps = ['진공에서 전하 Q가 내는 전기력선 수는 Q/ε₀개야(전속은 Q).', '정중앙이라 한 면은 1/6.', Q + '×10⁻⁹ ÷ 8.855×10⁻¹² ÷ 6 ≈ ' + lab(ans) + '.'];
        check = '여섯 면 합 ' + n(ans * 6, 1) + '개 × ε₀ = ' + Q + ' nC.';
      } else {
        ans = Q / 8;
        lab = U('nC', 3);
        text = '+' + q(Q, 'nC') + '의 점전하가 어떤 정육면체의 한 "꼭짓점"에 정확히 놓여 있어. 그 정육면체의 표면을 통해 밖으로 나가는 전체 전속은?';
        dis = [
          { v: Q, why: '전하가 면 안쪽에 완전히 들어 있지 않아. 꼭짓점에 걸쳐 있어.' },
          { v: Q / 6, why: '면의 수로 나눴어. 꼭짓점 전하는 정육면체 8개가 나눠 가져.' },
          { v: Q / 4, why: '모서리에 있을 때의 값이야.' },
          { v: Q / 2, why: '면 위에 있을 때의 값이야.' },
        ];
        concl = '전속 = ' + Q + ' / 8 = ' + lab(ans);
        steps = ['같은 정육면체 8개를 모으면 그 꼭짓점이 큰 정육면체의 정중앙이 돼.', '전속 Q를 8개가 똑같이 나눠 가져.', Q + ' ÷ 8 = ' + lab(ans) + '.'];
        check = '입체각으로도 전체 구의 1/8만 정육면체 안쪽을 향해.';
      }
      return {
        params: { mode, Q },
        text,
        formula: '가우스: 전속 = Q, 전기력선 수 = Q/ε₀',
        label: lab,
        answer: ans,
        distractors: dis,
        conclusion: concl,
        steps,
        check,
        traps: ['전속(C)은 매질과 무관하게 Q, 전기력선 수(개)는 Q/ε.'],
      };
    },
  });

  T({
    id: 'em1-ef-gradient',
    concept: 'em-efield',
    gen(r) {
      const [ex, ey] = r.pick([[6, 8], [8, 6], [12, 16], [16, 12], [24, 32], [10, 24], [24, 10]]);
      const x = r.pick([1, 2]);
      const y = r.pick([1, 2]);
      const a = ex / (2 * x);
      const b = ey / (2 * y);
      const E = Math.hypot(ex, ey);
      const V = a * x * x + b * y * y;
      const lab = U('V/m', 2);
      return {
        params: { a, b, x, y },
        text: '어느 공간의 전위가 V = ' + n(a) + 'x² + ' + n(b) + 'y² [V] 로 주어져. 점 (' + x + ' m, ' + y + ' m)에서 전계의 세기(크기)는?',
        formula: 'E = −∇V = −(∂V/∂x, ∂V/∂y), |E| = √(Ex² + Ey²)',
        label: lab,
        answer: E,
        distractors: [
          { v: ex + ey, why: 'x, y 성분을 그냥 더했어. 서로 직각이라 √(Ex² + Ey²)야.' },
          { v: V, why: '전위 값을 그대로 답했어. 전계는 전위를 미분한 값(기울기)이야.' },
          { v: E / 2, why: 'x²을 미분하면 2x야. 2를 빠뜨렸어.' },
          { v: Math.max(ex, ey), why: '한 방향 성분만 구했어.' },
          { v: Math.hypot(a * x * x, b * y * y), why: '미분하지 않고 각 항을 성분으로 썼어.' },
        ],
        conclusion: '|E| = √(' + ex + '² + ' + ey + '²) = ' + lab(E),
        steps: [
          '전계는 전위의 "내리막 기울기"야: Ex = −∂V/∂x, Ey = −∂V/∂y.',
          'Ex = −2 × ' + n(a) + ' × ' + x + ' = −' + ex + ', Ey = −2 × ' + n(b) + ' × ' + y + ' = −' + ey + ' [V/m].',
          '크기 = √(' + ex + '² + ' + ey + '²) = ' + lab(E) + '.',
        ],
        check: '부호(−)는 전위가 커지는 반대 방향이라는 뜻이고 크기에는 영향이 없어.',
        traps: ['미분할 때 다른 변수는 상수로 봐.'],
      };
    },
  });

  T({
    id: 'em1-ef-move-work',
    concept: 'em-efield',
    gen(r) {
      const Q = r.pick([1, 2, 5, 10]);
      const qq = r.pick([1, 2, 3, 4]);
      const [r1, r2] = r.pick([[2, 1], [1, 0.5], [3, 1], [1, 0.2], [2, 0.5], [6, 2], [0.5, 0.1]]);
      const W = 9e9 * Q * 1e-6 * qq * 1e-6 * (1 / r2 - 1 / r1) * 1000;
      const lab = U('mJ', 3);
      return {
        params: { Q, qq, r1, r2 },
        text: '진공 중에 +' + q(Q, 'μC') + '의 점전하가 고정돼 있어. +' + q(qq, 'μC') + '의 전하를 거리 ' + q(r1, 'm') + '인 점에서 ' + q(r2, 'm') + '인 점까지 천천히 가까이 옮길 때 외부에서 해 줘야 하는 일은 몇 mJ야?',
        formula: 'W = q(V₂ − V₁), V = 9×10⁹·Q/r',
        label: lab,
        answer: W,
        distractors: [
          { v: (9e9 * Q * qq * 1e-12 * 1000) / r2, why: '나중 점의 위치에너지만 구했어. 처음 위치에너지를 빼야 해.' },
          { v: 9e9 * Q * qq * 1e-12 * (1 / r2 ** 2 - 1 / r1 ** 2) * 1000, why: '전위 대신 1/r²(전계)을 썼어.' },
          { v: 9e9 * Q * qq * 1e-12 * (r1 - r2) * 1000, why: '1/r의 차가 아니라 거리 차를 곱했어.' },
          { v: 9e9 * Q * qq * 1e-12 * (1 / r2 + 1 / r1) * 1000, why: '전위를 빼지 않고 더했어.' },
          { v: (9e9 * Q * qq * 1e-12 * 1000) / (r1 - r2), why: '거리 차 하나를 r로 넣었어.' },
        ],
        conclusion: 'W = 9×10⁹ × ' + Q + '×10⁻⁶ × ' + qq + '×10⁻⁶ × (1/' + n(r2) + ' − 1/' + n(r1) + ') = ' + lab(W),
        steps: [
          '전하를 옮기는 일 = 전하 × 전위 차. W = q(V₂ − V₁).',
          '점전하의 전위 V = 9×10⁹Q/r: V₂ = ' + n((9e3 * Q) / r2, 1) + ' V, V₁ = ' + n((9e3 * Q) / r1, 1) + ' V.',
          'W = ' + qq + '×10⁻⁶ × ' + n(9e3 * Q * (1 / r2 - 1 / r1), 1) + ' V = ' + lab(W) + '.',
        ],
        check: '같은 부호를 가까이 가져가면 밀어내는 힘을 이겨야 해서 일이 양(+)이 맞아.',
        traps: ['일은 경로와 무관, 처음과 끝의 전위만 보면 돼.'],
      };
    },
  });

  T({
    id: 'em1-ef-electron',
    concept: 'em-efield',
    gen(r) {
      const V = r.pick([50, 100, 200, 400, 500, 800, 1000, 2000, 5000]);
      const v = Math.sqrt((2 * 1.602e-19 * V) / 9.11e-31) / 1e6;
      const lab = U('×10⁶ m/s', 2);
      return {
        params: { V },
        text: '정지해 있던 전자가 전위차 ' + q(V, 'V') + '로 가속됐어. 얻는 속도는 약 얼마야? (e = 1.602×10⁻¹⁹ C, 전자 질량 m = 9.11×10⁻³¹ kg)',
        formula: 'eV = ½mv² → v = √(2eV/m)',
        label: lab,
        answer: v,
        distractors: [
          { v: v / Math.SQRT2, why: '2를 빠뜨렸어. ½mv² = eV에서 v² = 2eV/m.' },
          { v: v / 2, why: '2를 분모에 넣었어.' },
          { v: v * Math.SQRT2, why: '2를 두 번 곱했어.' },
          { v: v * v, why: '제곱근을 씌우지 않았어.' },
          { v: v * 2, why: '√ 밖에서 2를 곱했어.' },
        ],
        conclusion: 'v = √(2 × 1.602×10⁻¹⁹ × ' + n(V) + ' / 9.11×10⁻³¹) ≈ ' + lab(v),
        steps: [
          '전계가 해 준 일 eV가 모두 운동에너지 ½mv²이 돼.',
          'v = √(2eV/m).',
          '숫자를 넣으면 v ≈ ' + n(v * 1e6, 0) + ' m/s = ' + lab(v) + '.',
        ],
        check: '속도는 √V에 비례해. 전압을 4배로 하면 2배인 ' + n(2 * v, 2) + '×10⁶ m/s.',
        traps: ['전압이 2배여도 속도는 √2배.'],
      };
    },
  });

  T({
    id: 'em1-ef-distance-law',
    concept: 'em-efield',
    noCalc: true,
    gen(r) {
      const cases = [
        ['점전하', '전계의 세기', 2],
        ['점전하', '전위(무한원 기준)', 1],
        ['무한히 긴 직선 전하', '전계의 세기', 1],
        ['무한히 넓은 평면 전하', '전계의 세기', 0],
        ['아주 작은 전기 쌍극자(같은 방향각)', '전계의 세기', 3],
        ['아주 작은 전기 쌍극자(같은 방향각)', '전위', 2],
      ];
      const i = r.int(0, cases.length - 1);
      const [src, what, p] = cases[i];
      const k = r.pick([2, 3, 4]);
      const ans = 1 / k ** p;
      const pool = [1, 1 / k, 1 / k ** 2, 1 / k ** 3, k];
      return {
        params: { i, k, p },
        text: '진공 중 ' + src + '에서 떨어진 거리를 ' + k + '배로 늘리면, 그 점의 ' + what + '은(는) 몇 배가 돼?',
        formula: '점: E ∝ 1/r², V ∝ 1/r / 선: E ∝ 1/r / 면: E 일정 / 쌍극자: E ∝ 1/r³, V ∝ 1/r²',
        label: times,
        answer: ans,
        distractors: pool.filter((v) => Math.abs(v - ans) > 1e-9).map((v) => ({ v, why: v === k ? '멀어지면 커진다고 착각했어.' : v === 1 ? '거리와 무관한 건 무한 평면의 전계뿐이야.' : '거리의 ' + Math.round(Math.log(1 / v) / Math.log(k)) + '제곱에 반비례한다고 착각했어. ' + src + '의 ' + what + '은(는) 차수가 달라.' })),
        conclusion: src + '의 ' + what + (p === 0 ? '은(는) 거리와 무관 → ' : '은(는) 1/r' + (p > 1 ? F.sup(p) : '') + '에 비례 → ') + times(ans),
        steps: [
          '전하의 모양마다 거리 의존이 달라.',
          src + '의 ' + what + (p === 0 ? ': σ/(2ε₀)로 거리와 상관없어.' : ': r' + (p > 1 ? F.sup(p) : '') + '에 반비례.'),
          '거리 ' + k + '배 → ' + times(ans) + '.',
        ],
        check: '퍼지는 방향이 많을수록(면 → 선 → 점 → 쌍극자) 더 빨리 약해져.',
        traps: ['전위는 전계보다 r의 차수가 하나 낮아.'],
      };
    },
  });

  T({
    id: 'em1-ef-breakdown',
    concept: 'em-efield',
    gen(r) {
      const a = r.pick([1, 2, 5, 10, 20, 30, 50]);
      const Eb = r.pick([3, 3, 2, 2.5]);
      const askV = r.chance(0.5);
      const am = a / 100;
      const E = Eb * 1e6;
      const V = (E * am) / 1000;
      const Qm = ((E * am * am) / 9e9) * 1e6;
      const ans = askV ? V : Qm;
      const lab = U(askV ? 'kV' : 'μC', 4);
      return {
        params: { a, Eb, mode: askV ? 'V' : 'Q' },
        text: '공기 중의 반지름 ' + q(a, 'cm') + '인 고립 도체구가 있어. 주위 공기가 견디는 전계의 최대값이 ' + q(Eb, 'kV/mm') + '일 때, ' + (askV ? '이 구의 전위는 최대 몇 kV까지 올릴 수 있어?' : '이 구에 줄 수 있는 최대 전하는 몇 μC야?'),
        formula: askV ? 'V = E·a' : 'E = 9×10⁹·Q/a² → Q = E·a²/(9×10⁹)',
        label: lab,
        answer: ans,
        distractors: askV
          ? [
              { v: ans * 2, why: '지름을 넣었어. 구 표면의 관계 V = Ea의 a는 반지름이야.' },
              { v: E / am / 1000, why: 'V = E/a로 나눴어. 전위는 전계 × 거리야.' },
              { v: ans / 1000, why: 'kV/mm를 V/m로 바꿀 때 ×10⁶인데 ×10³만 했어.' },
              { v: ans * 100, why: 'cm를 m로 바꾸지 않았어.' },
              { v: ans / 2, why: '2로 나눌 이유가 없어.' },
            ]
          : [
              { v: ans * 4, why: '지름을 반지름처럼 넣었어.' },
              { v: ans / am, why: 'a를 한 번만 곱했어. E는 a²에 반비례하니까 Q = Ea²/(9×10⁹).' },
              { v: ans * 4 * PI, why: '9×10⁹ 안에 이미 4π가 들어 있어.' },
              { v: ans / 1000, why: 'kV/mm → V/m 환산(×10⁶)이 틀렸어.' },
              { v: ans * 10000, why: 'cm를 m로 바꾸지 않았어.' },
            ],
        conclusion: (askV ? 'V = ' + n(Eb) + '×10⁶ × ' + n(am) + ' = ' : 'Q = ' + n(Eb) + '×10⁶ × ' + n(am) + '² / 9×10⁹ = ') + lab(ans),
        steps: [
          '단위: ' + n(Eb) + ' kV/mm = ' + n(Eb) + '×10⁶ V/m, ' + a + ' cm = ' + n(am) + ' m.',
          '도체구는 표면 전계가 가장 커. 표면에서 E = 9×10⁹Q/a², V = 9×10⁹Q/a → V = Ea.',
          askV ? 'V = E × a = ' + lab(ans) + '.' : 'Q = Ea²/(9×10⁹) = ' + lab(ans) + '.',
        ],
        check: askV ? '구가 클수록 더 높은 전압을 견뎌.' : 'V = 9×10⁹Q/a = ' + n(V, 1) + ' kV = E·a.',
        traps: ['뾰족한 곳(반지름 작음)일수록 낮은 전압에서 방전해.'],
      };
    },
  });

  T({
    id: 'em1-ef-ring',
    concept: 'em-efield',
    gen(r) {
      const [a, x] = r.pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]);
      const Q = r.pick([1, 2, 4, 5, 10]);
      const askV = r.chance(0.5);
      const am = a / 10;
      const xm = x / 10;
      const d = Math.hypot(am, xm);
      const V = (9 * Q) / d;
      const E = (9 * Q * xm) / d ** 3;
      const ans = askV ? V : E;
      const lab = U(askV ? 'V' : 'V/m', 3);
      return {
        params: { a: am, x: xm, Q, mode: askV ? 'V' : 'E' },
        text: '진공 중 반지름 ' + q(am, 'm') + '인 가는 원형 고리에 +' + q(Q, 'nC') + '이 고르게 퍼져 있어. 고리 중심에서 중심축을 따라 ' + q(xm, 'm') + ' 떨어진 점의 ' + (askV ? '전위' : '전계의 세기') + '는?',
        formula: askV ? 'V = 9×10⁹·Q / √(a² + x²)' : 'E = 9×10⁹·Q·x / (a² + x²)^(3/2)',
        label: lab,
        answer: ans,
        distractors: askV
          ? [
              { v: (9 * Q) / xm, why: '고리를 중심의 점전하로 봤어. 전하는 모두 √(a² + x²) 거리에 있어.' },
              { v: (9 * Q) / am, why: '중심(x = 0)의 전위야.' },
              { v: (9 * Q) / (d * d), why: '거리를 제곱했어(전계 꼴).' },
              { v: (9 * Q * xm) / (d * d), why: '전위는 스칼라라서 방향 성분(x/거리)을 곱하지 않아.' },
            ]
          : [
              { v: (9 * Q) / (d * d), why: '축 방향 성분 x/√(a² + x²)를 곱하지 않았어. 옆 방향 성분은 서로 지워져.' },
              { v: (9 * Q) / (xm * xm), why: '점전하처럼 거리 x만 썼어.' },
              { v: (9 * Q * am) / d ** 3, why: '분자에 x 대신 a를 넣었어.' },
              { v: (9 * Q * xm) / (d * d), why: '지수를 3/2이 아니라 1로 했어.' },
              { v: (9 * Q) / d, why: '이건 전위(V)야.' },
            ],
        conclusion: '거리 √(' + n(am) + '² + ' + n(xm) + '²) = ' + n(d) + ' m → ' + (askV ? 'V = 9 × ' + Q + ' / ' + n(d) : 'E = 9 × ' + Q + ' × ' + n(xm) + ' / ' + n(d) + '³') + ' = ' + lab(ans),
        steps: [
          '고리의 모든 점은 축 위 점에서 똑같이 √(a² + x²) = ' + n(d) + ' m 떨어져 있어.',
          askV ? '전위는 스칼라라 그냥 다 더하면 V = 9×10⁹Q/거리.' : '전계는 벡터. 옆 방향은 마주 보는 조각끼리 지워지고 축 방향(cosθ = x/거리)만 남아.',
          (askV ? 'V = ' : 'E = ') + lab(ans) + '.',
        ],
        check: askV ? 'x = 0이면 9Q/a = ' + n((9 * Q) / am, 2) + ' V로 가장 커.' : '중심(x = 0)에서는 전계가 0, 아주 멀면 점전하처럼 돼.',
        traps: ['중심에서 전위는 0이 아니지만 전계는 0이야.'],
      };
    },
  });

  T({
    id: 'em1-ef-shell',
    concept: 'em-efield',
    gen(r) {
      const a = r.pick([1, 2, 4, 5]);
      const b = a * r.pick([2, 3]);
      const c = b + r.pick([1, 2, 4]);
      const Q = r.pick([1, 2, 3, 5]);
      const grounded = r.chance(0.5);
      const am = a / 10;
      const bm = b / 10;
      const cm = c / 10;
      const V = 9 * Q * (1 / am - 1 / bm + (grounded ? 0 : 1 / cm));
      const lab = U('V', 2);
      return {
        params: { a: am, b: bm, c: cm, Q, grounded },
        text: '진공 중 반지름 ' + q(am, 'm') + '인 도체구(내구)를 안지름 반지름 ' + q(bm, 'm') + ', 바깥 반지름 ' + q(cm, 'm') + '인 동심 도체 껍질(외구)이 감싸고 있어. 내구에만 +' + q(Q, 'nC') + '을 주었고, 외구는 ' + (grounded ? '접지돼 있어' : '접지하지 않았고 원래 전하가 없어') + '. 내구의 전위는?',
        formula: grounded ? 'V = 9×10⁹·Q·(1/a − 1/b)' : 'V = 9×10⁹·Q·(1/a − 1/b + 1/c)',
        label: lab,
        answer: V,
        distractors: [
          { v: 9 * Q * (1 / am - 1 / bm + (grounded ? 1 / cm : 0)), why: grounded ? '접지한 외구는 전위가 0이라 바깥쪽 1/c 항이 없어져.' : '접지하지 않은 외구는 바깥면에 +Q가 유도돼서 1/c 항이 남아.' },
          { v: (9 * Q) / am, why: '외구가 없는 고립 도체구로 계산했어.' },
          { v: 9 * Q * (1 / am + 1 / bm + (grounded ? 0 : 1 / cm)), why: '안쪽 면의 유도 전하 −Q의 부호를 놓쳤어.' },
          { v: (9 * Q) / cm, why: '외구 바깥면의 전위만 구했어.' },
          { v: (9 * Q) / bm, why: '거리 b의 점전하 전위만 구했어.' },
        ],
        conclusion: 'V = 9 × ' + Q + ' × (1/' + n(am) + ' − 1/' + n(bm) + (grounded ? '' : ' + 1/' + n(cm)) + ') = ' + lab(V),
        steps: [
          '내구의 +Q 때문에 외구 안쪽 면에 −Q가 유도돼.',
          grounded ? '외구를 접지했으니 바깥면 전하는 땅으로 빠지고 외구 전위는 0.' : '외구 전체는 중성이라 바깥면에 +Q가 생겨.',
          '각 구면 전하의 전위를 더해: +Q(a), −Q(b)' + (grounded ? '' : ', +Q(c)') + '.',
          'V = ' + lab(V) + '.',
        ],
        check: grounded ? '두 구 사이 전위차 9Q(1/a − 1/b)가 그대로 내구 전위야.' : '외구 전위 9Q/c = ' + n((9 * Q) / cm, 2) + ' V에 두 구 사이 전위차를 더한 값이야.',
        traps: ['도체 내부(껍질 두께 안)는 전계가 0이라 그 구간에서는 전위가 안 변해.'],
      };
    },
  });

  T({
    id: 'em1-ef-levitate',
    concept: 'em-efield',
    gen(r) {
      const m = r.pick([1, 2, 3, 4, 5, 8]);
      const qq = r.pick([1, 2, 4, 5]);
      const d = r.pick([1, 2, 4, 5]);
      const V = (((m * 1e-6 * 9.8) / (qq * 1e-9)) * d) / 100;
      const lab = U('V', 2);
      return {
        params: { m, qq, d },
        text: '위아래로 놓인 평행판 사이 간격이 ' + q(d, 'cm') + '야. 그 사이에 질량 ' + q(m, 'mg') + ', 전하 ' + q(qq, 'nC') + '인 입자를 공중에 멈춰 있게 하려면 두 판의 전위차를 몇 V로 해야 해? (g = 9.8 m/s²)',
        formula: 'qE = mg, E = V/d → V = mgd/q',
        label: lab,
        answer: V,
        distractors: [
          { v: V / 9.8, why: '중력가속도 g를 빠뜨렸어. 무게는 mg야.' },
          { v: V * 100, why: 'cm를 m로 바꾸지 않았어.' },
          { v: V * 1000, why: 'mg를 kg으로 바꿀 때 10⁻⁶인데 10⁻³만 곱했어.' },
          { v: V / (d / 100), why: '전계 E까지만 구하고 d를 곱하지 않은 채 d로 또 나눴어.' },
          { v: (m * 1e-6 * 9.8) / (qq * 1e-9), why: '이건 전계 E(V/m)야. 전위차는 E × d.' },
        ],
        conclusion: 'V = ' + m + '×10⁻⁶ × 9.8 × ' + n(d / 100) + ' / ' + qq + '×10⁻⁹ = ' + lab(V),
        steps: [
          '멈춰 있다 = 위로 당기는 전기력 qE와 아래로 당기는 무게 mg가 같아.',
          '단위: ' + m + ' mg = ' + m + '×10⁻⁶ kg, ' + qq + ' nC = ' + qq + '×10⁻⁹ C, ' + d + ' cm = ' + n(d / 100) + ' m.',
          'E = mg/q = ' + n((m * 1e-6 * 9.8) / (qq * 1e-9), 1) + ' V/m.',
          'V = Ed = ' + lab(V) + '.',
        ],
        check: 'qV/d = ' + F.sci((qq * 1e-9 * V) / (d / 100)) + ' N, mg = ' + F.sci(m * 1e-6 * 9.8) + ' N. 같아.',
        traps: ['1 mg = 10⁻⁶ kg이야(1 g = 10⁻³ kg).'],
      };
    },
  });
})(globalThis.GISA);

// ── 인덕턴스 ──
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const PI = Math.PI;
  const MU0 = 4 * PI * 1e-7;
  const U = (u, d) => (v) => q(v, u, d);
  const SC = (u) => (v) => F.qs(v, u);
  const times = (v) => F.ratio(v) + '배';

  T({
    id: 'em1-ind-solenoid',
    concept: 'em-inductance',
    gen(r) {
      const N = r.pick([200, 400, 500, 1000, 2000]);
      const S = r.pick([2, 4, 5, 10, 20]);
      const l = r.pick([20, 40, 50, 80, 100]);
      const mu = r.pick([100, 500, 1000, 2000]);
      const L = ((MU0 * mu * N * N * S * 1e-4) / (l / 100)) * 1000;
      const lab = SC('mH');
      return {
        params: { N, S, l, mu },
        text: '비투자율 ' + n(mu) + '인 환상 철심(평균 자로 길이 ' + q(l, 'cm') + ', 단면적 ' + q(S, 'cm²') + ')에 코일을 ' + n(N) + '회 감았어. 누설 자속이 없다면 자기 인덕턴스는 약 몇 mH야?',
        formula: 'L = μ₀μr·N²·S / l',
        label: lab,
        answer: L,
        distractors: [
          { v: L / N, why: 'N을 한 번만 곱했어. 자속이 N에 비례하고 쇄교도 N번이라 N²이야.' },
          { v: L / mu, why: '비투자율을 빠뜨렸어.' },
          { v: L * 100, why: 'cm²를 m²로 바꿀 때 10⁻⁴인데 10⁻²만 했어.' },
          { v: L / 100, why: '길이 cm → m 환산이 빠졌어.' },
          { v: L / 2, why: '½은 에너지 식(½LI²)에만 있어.' },
        ],
        conclusion: 'L = 4π×10⁻⁷ × ' + n(mu) + ' × ' + n(N) + '² × ' + S + '×10⁻⁴ / ' + n(l / 100) + ' ≈ ' + lab(L),
        steps: [
          '코일 인덕턴스 L = NΦ/I. 철심 자속 Φ = μ₀μr(N I/l)S를 넣으면 L = μ₀μrN²S/l.',
          '단위: S = ' + S + '×10⁻⁴ m², l = ' + n(l / 100) + ' m.',
          '계산하면 ' + F.sci(L / 1000) + ' H = ' + lab(L) + '.',
        ],
        check: '자기저항 Rm = l/(μS) = ' + F.sci(l / 100 / (MU0 * mu * S * 1e-4)) + ' AT/Wb로도 L = N²/Rm이야.',
        traps: ['인덕턴스는 감은 수의 "제곱"에 비례해.'],
      };
    },
  });

  T({
    id: 'em1-ind-scale',
    concept: 'em-inductance',
    gen(r) {
      const a = r.pick([1, 2, 3, 4]);
      const b = r.pick([1, 2, 3]);
      const c = r.pick([1, 2, 4]);
      if (a === 1 && b === 1 && c === 1) return null;
      const ans = (a * a * b) / c;
      const parts = [];
      if (a !== 1) parts.push('감은 수를 ' + a + '배');
      if (b !== 1) parts.push('철심 단면적을 ' + b + '배');
      if (c !== 1) parts.push('자로 길이를 ' + c + '배');
      return {
        params: { a, b, c },
        text: '환상 솔레노이드에서 ' + parts.join(', ') + '로 바꿨어(재질은 같고 누설·포화 없음). 자기 인덕턴스는 몇 배가 될까?',
        formula: 'L = μN²S / l',
        label: times,
        answer: ans,
        distractors: [
          { v: (a * b) / c, why: '감은 수를 제곱하지 않았어.' },
          { v: a * a * b * c, why: '길이는 분모야. 길어지면 L은 줄어.' },
          { v: (a * a * c) / b, why: '단면적과 길이의 자리를 바꿨어.' },
          { v: a * a, why: '감은 수 변화만 반영했어.' },
          { v: c / (a * a * b), why: '배수를 뒤집었어.' },
        ],
        conclusion: 'L ∝ N²S/l → ' + a + '² × ' + b + ' ÷ ' + c + ' = ' + times(ans),
        steps: ['L = μN²S/l: N은 제곱, S는 분자, l은 분모.', 'N ' + a + '배 → ' + a * a + '배, S ' + b + '배, l ' + c + '배.', a * a + ' × ' + b + ' ÷ ' + c + ' = ' + times(ans) + '.'],
        check: '모두 1로 두고 바꾼 값을 넣으면 ' + a + '²·' + b + '/' + c + ' = ' + F.ratio(ans) + '.',
        traps: ['L ∝ N²이라 감은 수 2배면 인덕턴스 4배야.'],
      };
    },
  });

  T({
    id: 'em1-ind-turns-reverse',
    concept: 'em-inductance',
    gen(r) {
      const N1 = r.pick([100, 200, 300, 400, 500, 600]);
      const L1 = r.pick([2, 4, 5, 8, 10, 20]);
      const k = r.pick([2, 3, 1.5, 0.5, 4]);
      const L2 = L1 * k * k;
      const N2 = N1 * k;
      const lab = U('회');
      return {
        params: { N1, L1, L2 },
        text: n(N1) + '회 감은 환상 코일의 자기 인덕턴스가 ' + q(L1, 'mH') + '야. 철심은 그대로 두고 인덕턴스를 ' + q(L2, 'mH') + '로 만들려면 감은 수를 몇 회로 해야 해?',
        formula: 'L ∝ N² → N₂ = N₁√(L₂/L₁)',
        label: lab,
        answer: N2,
        distractors: [
          { v: (N1 * L2) / L1, why: 'L이 N에 그냥 비례한다고 봤어. N²에 비례해.' },
          { v: N1 * (L2 / L1) ** 2, why: '제곱근을 해야 하는데 제곱했어.' },
          { v: N1 * Math.sqrt(L1 / L2), why: '비를 뒤집었어.' },
          { v: N2 * 2, why: '2배를 더했어.' },
        ],
        conclusion: 'N₂ = ' + n(N1) + ' × √(' + n(L2) + '/' + n(L1) + ') = ' + lab(N2),
        steps: ['철심이 같으면 L은 N²에만 비례해: L₂/L₁ = (N₂/N₁)².', '그래서 N₂ = N₁√(L₂/L₁) = ' + n(N1) + ' × √' + n(k * k) + '.', '= ' + lab(N2) + '.'],
        check: n(L1) + ' × (' + n(N2) + '/' + n(N1) + ')² = ' + n(L2) + ' mH.',
        traps: ['인덕턴스 4배 → 감은 수 2배.'],
      };
    },
  });

  T({
    id: 'em1-ind-coupling',
    concept: 'em-inductance',
    gen(r) {
      const [L1, L2] = r.pick([[4, 9], [9, 16], [4, 25], [16, 25], [1, 4], [2, 8], [8, 18], [25, 36]]);
      const k = r.pick([0.2, 0.4, 0.5, 0.6, 0.75, 0.8, 0.9]);
      const M = +(k * Math.sqrt(L1 * L2)).toFixed(4);
      const lab = U('', 3);
      return {
        params: { L1, L2, M },
        text: '자기 인덕턴스가 ' + q(L1, 'mH') + '와 ' + q(L2, 'mH') + '인 두 코일 사이의 상호 인덕턴스가 ' + q(M, 'mH') + '야. 결합계수 k는?',
        formula: 'k = M / √(L₁L₂)',
        label: lab,
        answer: k,
        distractors: [
          { v: M / (L1 * L2), why: '√를 씌우지 않았어.' },
          { v: (2 * M) / (L1 + L2), why: '산술평균으로 나눴어. 기하평균 √(L₁L₂)이야.' },
          { v: (M * M) / (L1 * L2), why: '이건 k²이야. 마지막에 제곱근을 취해야 해.' },
          { v: M / L1, why: 'L₁만으로 나눴어.' },
          { v: 1 - k, why: '누설 쪽 값을 답했어.' },
        ],
        conclusion: 'k = ' + n(M) + ' / √(' + L1 + ' × ' + L2 + ') = ' + lab(k),
        steps: ['결합계수는 "완전 결합일 때의 M"에 대한 실제 M의 비율이야. 완전 결합값 = √(L₁L₂).', '√(' + L1 + ' × ' + L2 + ') = ' + n(Math.sqrt(L1 * L2), 4) + ' mH.', 'k = ' + n(M) + ' ÷ ' + n(Math.sqrt(L1 * L2), 4) + ' = ' + lab(k) + '.'],
        check: 'k는 항상 0과 1 사이여야 해.',
        traps: ['누설 자속이 없으면 k = 1, 두 코일이 직교하면 k = 0.'],
      };
    },
  });

  T({
    id: 'em1-ind-m-measure',
    concept: 'em-inductance',
    gen(r) {
      const M = r.pick([2, 3, 4, 5, 6, 8, 10, 12, 15]);
      const base = r.pick([60, 80, 100, 120, 150]);
      const La = base + 2 * M;
      const Lb = base - 2 * M;
      const lab = U('mH', 2);
      return {
        params: { La, Lb },
        text: '두 코일을 직렬로 이어 합성 인덕턴스를 쟀더니, 한 방향으로 이으면 ' + q(La, 'mH') + ', 한 코일의 단자를 뒤집어 이으면 ' + q(Lb, 'mH') + '였어. 두 코일의 상호 인덕턴스는?',
        formula: 'M = (L가동 − L차동) / 4',
        label: lab,
        answer: M,
        distractors: [
          { v: (La - Lb) / 2, why: '4가 아니라 2로 나눴어. 가동과 차동의 차이는 +2M − (−2M) = 4M.' },
          { v: La - Lb, why: '차이 자체는 4M이야.' },
          { v: (La + Lb) / 4, why: '더했어. 합은 L₁ + L₂의 2배라 M이 지워져.' },
          { v: (La + Lb) / 2, why: '이건 L₁ + L₂야.' },
          { v: (La - Lb) / 8, why: '8로 나눴어.' },
        ],
        conclusion: 'M = (' + n(La) + ' − ' + n(Lb) + ') / 4 = ' + lab(M),
        steps: ['큰 값이 가동: L₁ + L₂ + 2M = ' + n(La) + '.', '작은 값이 차동: L₁ + L₂ − 2M = ' + n(Lb) + '.', '두 식을 빼면 4M = ' + n(La - Lb) + ' → M = ' + lab(M) + '.'],
        check: 'L₁ + L₂ = ' + n(base) + ' mH, ' + n(base) + ' ± 2×' + n(M) + ' = ' + n(La) + ', ' + n(Lb) + '.',
        traps: ['가동 − 차동 = 4M, 가동 + 차동 = 2(L₁ + L₂).'],
      };
    },
  });

  T({
    id: 'em1-ind-parallel',
    concept: 'em-inductance',
    gen(r) {
      const L1 = r.pick([4, 6, 8, 10, 12]);
      const L2 = r.pick([6, 9, 12, 16, 20]);
      const M = r.pick([1, 2, 3, 4, 5]);
      if (M * M >= L1 * L2 * 0.8 || M >= Math.min(L1, L2)) return null;
      const aid = r.chance(0.5);
      const num = L1 * L2 - M * M;
      const ans = num / (L1 + L2 + (aid ? -2 : 2) * M);
      const lab = U('mH', 3);
      return {
        params: { L1, L2, M, aid },
        text: '자기 인덕턴스 ' + q(L1, 'mH') + ', ' + q(L2, 'mH') + '인 두 코일(상호 인덕턴스 ' + q(M, 'mH') + ')을 ' + (aid ? '가동 결합(같은 극성끼리 연결)' : '차동 결합(반대 극성끼리 연결)') + '이 되도록 병렬 접속했어. 합성 인덕턴스는 약 몇 mH야?',
        formula: aid ? 'L = (L₁L₂ − M²)/(L₁ + L₂ − 2M)' : 'L = (L₁L₂ − M²)/(L₁ + L₂ + 2M)',
        label: lab,
        answer: ans,
        distractors: [
          { v: num / (L1 + L2 + (aid ? 2 : -2) * M), why: '분모의 부호를 반대로 썼어. 병렬에서는 가동이 −2M, 차동이 +2M.' },
          { v: (L1 * L2) / (L1 + L2), why: '상호 인덕턴스를 무시했어.' },
          { v: L1 + L2 + (aid ? 2 : -2) * M, why: '직렬 합성식을 썼어.' },
          { v: (L1 * L2 + M * M) / (L1 + L2 + (aid ? -2 : 2) * M), why: '분자는 L₁L₂ − M²이야.' },
          { v: num / (L1 + L2), why: '분모의 2M을 빠뜨렸어.' },
        ],
        conclusion: 'L = (' + L1 + '×' + L2 + ' − ' + M + '²) / (' + L1 + ' + ' + L2 + (aid ? ' − ' : ' + ') + 2 * M + ') = ' + lab(ans),
        steps: ['병렬 결합 코일: 분자는 L₁L₂ − M².', (aid ? '가동은 분모가 L₁ + L₂ − 2M' : '차동은 분모가 L₁ + L₂ + 2M') + ' (직렬과 부호가 반대로 보여).', num + ' ÷ ' + (L1 + L2 + (aid ? -2 : 2) * M) + ' = ' + lab(ans) + '.'],
        check: 'M = 0이면 저항 병렬처럼 L₁L₂/(L₁ + L₂)이 돼.',
        traps: ['직렬 가동 +2M, 병렬 가동 분모 −2M.'],
      };
    },
  });

  T({
    id: 'em1-ind-mutual-emf',
    concept: 'em-inductance',
    gen(r) {
      const M = r.pick([20, 50, 100, 200, 500]);
      const I1 = r.pick([1, 2, 3, 5]);
      const I2 = I1 + r.pick([2, 4, 5, 8, 10]);
      const t = r.pick([2, 5, 10, 20, 50]);
      const e = (M * 1e-3 * (I2 - I1)) / (t * 1e-3);
      const lab = U('V', 2);
      return {
        params: { M, I1, I2, t },
        text: '상호 인덕턴스가 ' + q(M, 'mH') + '인 두 코일이 있어. 1차 코일 전류가 ' + q(t, 'ms') + ' 동안 ' + q(I1, 'A') + '에서 ' + q(I2, 'A') + '로 고르게 늘었을 때 2차 코일에 유도되는 기전력의 크기는?',
        formula: 'e₂ = M × ΔI₁/Δt',
        label: lab,
        answer: e,
        distractors: [
          { v: (M * 1e-3 * I2) / (t * 1e-3), why: '전류의 "변화량"이 아니라 나중 값을 썼어.' },
          { v: (M * 1e-3 * (I2 - I1)) / t, why: 'ms를 s로 바꾸지 않았어.' },
          { v: e * 1000, why: 'mH를 H로 바꾸지 않았어.' },
          { v: M * 1e-3 * (I2 - I1), why: '시간으로 나누지 않았어.' },
          { v: e / 2, why: '½은 에너지 식에만 붙어.' },
        ],
        conclusion: 'e₂ = ' + n(M / 1000) + ' × (' + I2 + ' − ' + I1 + ') / ' + n(t / 1000) + ' = ' + lab(e),
        steps: ['1차 전류가 변하면 그 자속이 2차 코일을 뚫고 지나가며 변해.', '단위: M = ' + n(M / 1000) + ' H, Δt = ' + n(t / 1000) + ' s, ΔI = ' + (I2 - I1) + ' A.', 'e₂ = M·ΔI/Δt = ' + lab(e) + '.'],
        check: '1 H, 1 A/s면 1 V라는 정의에 맞춰 ' + n(M / 1000) + ' × ' + n((I2 - I1) / (t / 1000), 1) + ' A/s.',
        traps: ['상호 유도는 "1차 전류 변화 → 2차 전압". 전류가 일정하면 0.'],
      };
    },
  });

  T({
    id: 'em1-ind-coax',
    concept: 'em-inductance',
    gen(r) {
      const a = r.pick([1, 2, 3, 5]);
      const k = r.pick([2, 3, 4, 5, 8, 10]);
      const b = a * k;
      const len = r.pick([1, 2, 5, 10]);
      const L = 0.2 * Math.log(k) * len;
      const lab = U('mH', 4);
      return {
        params: { a, b, len },
        text: '내부 도체의 바깥 반지름이 ' + q(a, 'mm') + ', 외부 도체의 안 반지름이 ' + q(b, 'mm') + '인 동축 케이블(사이는 비투자율 1)이 있어. 전류는 도체 표면으로만 흐른다고 볼 때 길이 ' + q(len, 'km') + '의 인덕턴스는 약 몇 mH야?',
        formula: 'L = (μ₀l / 2π) × ln(b/a)',
        label: lab,
        answer: L,
        distractors: [
          { v: 0.2 * Math.log10(k) * len, why: '상용로그를 썼어. 자연로그 ln이야.' },
          { v: 0.4 * Math.log(k) * len, why: '평행 2선(μ₀/π) 식을 썼어. 동축은 μ₀/(2π).' },
          { v: 0.2 * k * len, why: 'ln을 빼먹고 b/a만 곱했어.' },
          { v: (0.2 * len) / Math.log(k), why: 'ln(b/a)를 분모에 뒀어. 그건 정전용량 식의 모양이야.' },
          { v: L * 2 * PI, why: '2π로 나누지 않았어.' },
        ],
        conclusion: 'L = 2×10⁻⁷ × ln ' + k + ' × ' + len * 1000 + ' m = ' + lab(L),
        steps: ['두 도체 사이의 자계 H = I/(2πr)에서 사이를 지나는 자속을 a부터 b까지 더하면 (μ₀I/2π)ln(b/a) (1 m당).', 'L = Φ/I = (μ₀/2π)ln(b/a) = 2×10⁻⁷ × ln(b/a) [H/m].', 'b/a = ' + k + ', 길이 ' + n(len * 1000) + ' m를 곱해 ' + lab(L) + '.'],
        check: '동축선의 C = 2πε/ln(b/a)와 곱하면 LC = με가 돼.',
        traps: ['동축 μ/(2π), 평행 2선 μ/π.'],
      };
    },
  });

  T({
    id: 'em1-ind-internal',
    concept: 'em-inductance',
    gen(r) {
      const d = r.pick([2, 4, 5, 10, 20]);
      const len = r.pick([10, 50, 100, 200, 500, 1000, 2000]);
      const mu = r.pick([1, 1, 100, 200, 500]);
      const L = 0.05 * mu * len;
      const lab = U('μH', 2);
      return {
        params: { len, mu },
        text: '지름 ' + q(d, 'mm') + ', 길이 ' + q(len, 'm') + ', 비투자율 ' + n(mu) + '인 원통 도선에 전류가 단면에 고르게 흘러. 도선 "내부" 자속에 의한 인덕턴스는 몇 μH야?',
        formula: 'L내부 = μ·l / (8π)  (반지름과 무관)',
        label: lab,
        answer: L,
        distractors: [
          { v: 2 * L, why: '8π가 아니라 4π로 나눴어.' },
          { v: 4 * L, why: '2π로 나눴어. 내부 인덕턴스는 μ/(8π).' },
          { v: L / 2, why: '16π로 나눴어.' },
          { v: (L * d) / 2, why: '반지름을 곱했어. 내부 인덕턴스는 굵기와 상관없어.' },
          { v: L * 1000, why: '단위를 잘못 바꿨어. 4π×10⁻⁷/(8π) = 0.05×10⁻⁶.' },
        ],
        conclusion: 'L = 4π×10⁻⁷ × ' + n(mu) + ' × ' + n(len) + ' / (8π) = ' + lab(L),
        steps: ['도선 안쪽에도 자계 H = rI/(2πa²)가 있어 자기 에너지가 저장돼.', '그 에너지를 적분해 ½LI²과 비교하면 1 m당 μ/(8π).', 'μ₀/(8π) = 0.05 μH/m → 0.05 × ' + n(mu) + ' × ' + n(len) + ' = ' + lab(L) + '.'],
        check: '지름 ' + d + ' mm는 답에 들어가지 않아. a가 지워지는 것이 정상이야.',
        traps: ['내부 인덕턴스 μ/(8π) [H/m]는 도선 반지름과 무관.'],
      };
    },
  });

  T({
    id: 'em1-ind-sin-emf',
    concept: 'em-inductance',
    gen(r) {
      const L = r.pick([10, 20, 50, 100, 200, 500]);
      const Im = r.pick([1, 2, 4, 5, 10]);
      const f = r.pick([50, 60, 100, 400, 1000]);
      const e = 2 * PI * f * L * 1e-3 * Im;
      const lab = U('V', 2);
      return {
        params: { L, Im, f },
        text: '인덕턴스 ' + q(L, 'mH') + '인 코일에 i = ' + Im + '·sin(2π×' + f + '·t) [A] 의 전류가 흘러. 코일에 유도되는 기전력의 최대값은?',
        formula: 'e = −L·di/dt → 최대값 = ωL·Im',
        label: lab,
        answer: e,
        distractors: [
          { v: f * L * 1e-3 * Im, why: 'ω 대신 f를 넣었어. ω = 2πf야.' },
          { v: L * 1e-3 * Im, why: '미분하면 앞으로 나오는 ω를 빠뜨렸어.' },
          { v: e / Math.SQRT2, why: '실효값이야. 최대값을 물었어.' },
          { v: e * 1000, why: 'mH를 H로 바꾸지 않았어.' },
          { v: (L * 1e-3 * Im) / (2 * PI * f), why: 'ω로 나눴어. 적분이 아니라 미분이야.' },
        ],
        conclusion: 'Em = 2π × ' + f + ' × ' + n(L / 1000) + ' × ' + Im + ' ≈ ' + lab(e),
        steps: ['기전력의 크기는 L × (전류가 변하는 빠르기).', 'sin ωt를 미분하면 ω cos ωt라서 최대 변화율은 ω·Im.', 'Em = ωLIm = ' + n(2 * PI * f, 2) + ' × ' + n(L / 1000) + ' × ' + Im + ' ≈ ' + lab(e) + '.'],
        check: '주파수가 2배면 기전력도 2배.',
        traps: ['기전력 파형은 전류보다 90° 앞서거나(전압 강하) 뒤져(역기전력).'],
      };
    },
  });

  T({
    id: 'em1-ind-coupled-energy',
    concept: 'em-inductance',
    gen(r) {
      const L1 = r.pick([4, 6, 8, 10]);
      const L2 = r.pick([5, 9, 12, 16]);
      const M = r.pick([1, 2, 3, 4]);
      const I1 = r.pick([2, 3, 4, 5]);
      const I2 = r.pick([1, 2, 3, 4]);
      const aid = r.chance(0.5);
      const W = 0.5 * L1 * I1 * I1 + 0.5 * L2 * I2 * I2 + (aid ? 1 : -1) * M * I1 * I2;
      const lab = U('mJ', 2);
      return {
        params: { L1, L2, M, I1, I2, aid },
        text: '결합된 두 코일의 자기 인덕턴스가 ' + q(L1, 'mH') + ', ' + q(L2, 'mH') + ', 상호 인덕턴스가 ' + q(M, 'mH') + '야. 각각 ' + q(I1, 'A') + ', ' + q(I2, 'A') + '의 직류가 흘러 두 자속이 서로 ' + (aid ? '더해지는' : '상쇄되는') + ' 방향일 때 저장된 전체 에너지는?',
        formula: 'W = ½L₁I₁² + ½L₂I₂² ± M·I₁I₂',
        label: lab,
        answer: W,
        distractors: [
          { v: 0.5 * L1 * I1 * I1 + 0.5 * L2 * I2 * I2, why: '상호 인덕턴스 항을 빠뜨렸어.' },
          { v: 0.5 * L1 * I1 * I1 + 0.5 * L2 * I2 * I2 + (aid ? -1 : 1) * M * I1 * I2, why: 'M 항의 부호가 반대야. 자속이 더해지면 +, 상쇄되면 −.' },
          { v: 0.5 * L1 * I1 * I1 + 0.5 * L2 * I2 * I2 + (aid ? 0.5 : -0.5) * M * I1 * I2, why: 'M 항에는 ½이 붙지 않아(서로 주고받는 2개가 합쳐져서).' },
          { v: L1 * I1 * I1 + L2 * I2 * I2 + (aid ? 2 : -2) * M * I1 * I2, why: '전체에 ½을 빠뜨렸어.' },
          { v: 0.5 * (L1 + L2 + (aid ? 2 : -2) * M) * I1 * I2, why: '두 전류가 같을 때 쓰는 직렬식을 억지로 썼어.' },
        ],
        conclusion: 'W = ' + n(0.5 * L1 * I1 * I1) + ' + ' + n(0.5 * L2 * I2 * I2) + (aid ? ' + ' : ' − ') + n(M * I1 * I2) + ' = ' + lab(W),
        steps: ['L은 mH 그대로 두면 답이 mJ로 나와.', '½L₁I₁² = ' + n(0.5 * L1 * I1 * I1) + ', ½L₂I₂² = ' + n(0.5 * L2 * I2 * I2) + ', M·I₁I₂ = ' + n(M * I1 * I2) + '.', (aid ? '더하는' : '빼는') + ' 방향이라 W = ' + lab(W) + '.'],
        check: '어느 방향이든 에너지는 음수가 될 수 없어(M² < L₁L₂).',
        traps: ['상호 항 MI₁I₂에는 ½이 없어.'],
      };
    },
  });
})(globalThis.GISA);

// ── 전자파 ──
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const PI = Math.PI;
  const EPS0 = 8.855e-12;
  const MU0 = 4 * PI * 1e-7;
  const U = (u, d) => (v) => q(v, u, d);
  const SC = (u) => (v) => F.qs(v, u);
  const times = (v) => F.ratio(v) + '배';

  T({
    id: 'em1-wave-field-from-power',
    concept: 'em-wave',
    gen(r) {
      const P = r.pick([1, 5, 10, 20, 50, 100]);
      const d = r.pick([1, 2, 5, 10, 20, 50]);
      const S = (P * 1000) / (4 * PI * (d * 1000) ** 2);
      const E = Math.sqrt(377 * S);
      const lab = SC('V/m');
      return {
        params: { P, d },
        text: '자유 공간의 한 점에서 ' + q(P, 'kW') + '의 전파를 모든 방향으로 고르게 방사해. ' + q(d, 'km') + ' 떨어진 곳의 전계의 세기(실효값)는 약 얼마야? (고유 임피던스 377 Ω)',
        formula: 'S = P/(4πr²),  S = E²/377',
        label: lab,
        answer: E,
        distractors: [
          { v: Math.sqrt(2) * E, why: '최대값이야. S = E²/377의 E는 실효값이야.' },
          { v: E * Math.sqrt(4 * PI), why: '구의 넓이 4πr²에서 4π를 빠뜨렸어.' },
          { v: E * 1000, why: 'km를 m로 바꾸지 않았어.' },
          { v: S, why: '이건 포인팅 벡터(W/m²)야. 전계를 구하려면 √(377S).' },
          { v: Math.sqrt(S / 377), why: '이건 자계 H야.' },
        ],
        conclusion: 'S = ' + F.sci(S) + ' W/m² → E = √(377 × S) ≈ ' + lab(E),
        steps: ['사방으로 퍼지니 거리 r에서는 반지름 r인 구 겉넓이 4πr²에 전력이 나눠져.', 'S = ' + P * 1000 + ' / (4π × ' + n(d * 1000) + '²) = ' + F.sci(S) + ' W/m².', '평면파에서 S = EH = E²/377 → E = √(377S) ≈ ' + lab(E) + '.'],
        check: '거리가 2배면 전계는 절반(S는 1/4).',
        traps: ['S는 1/r², E는 1/r로 줄어.'],
      };
    },
  });

  T({
    id: 'em1-wave-er-from-eh',
    concept: 'em-wave',
    gen(r) {
      const er = r.pick([4, 9, 16, 25, 36, 49, 64, 81, 2.25]);
      const eta = 377 / Math.sqrt(er);
      const H = r.pick([0.1, 0.2, 0.5, 1, 2]);
      const E = +(eta * H).toFixed(4);
      const lab = U('', 2);
      return {
        params: { E, H },
        text: '비투자율이 1인 어떤 유전체 속을 평면 전자파가 지나가. 전계가 ' + q(E, 'V/m', 4) + ', 같은 순간의 자계가 ' + q(H, 'A/m') + '였다면 이 유전체의 비유전율은 약 얼마야? (진공의 고유 임피던스 377 Ω)',
        formula: 'η = E/H = 377/√εr → εr = (377·H/E)²',
        label: lab,
        answer: (377 * H / E) ** 2,
        distractors: [
          { v: (377 * H) / E, why: '제곱하지 않았어. 377/η = √εr이야.' },
          { v: Math.sqrt((377 * H) / E), why: '제곱 대신 제곱근을 씌웠어.' },
          { v: (E / H) ** 2 / 377, why: '식을 잘못 옮겼어.' },
          { v: (377 * H / E) ** 2 * 2, why: '2를 곱할 이유가 없어.' },
          { v: 377 / E, why: '자계 H를 빠뜨렸어.' },
        ],
        conclusion: 'η = ' + n(E / H, 2) + ' Ω → εr = (377/' + n(E / H, 2) + ')² ≈ ' + lab((377 * H / E) ** 2),
        steps: ['평면파에서 E/H는 매질의 고유 임피던스 η야.', 'η = ' + n(E, 4) + ' / ' + n(H) + ' = ' + n(E / H, 2) + ' Ω.', 'μr = 1이면 η = 377/√εr → εr = (377/η)² ≈ ' + lab((377 * H / E) ** 2) + '.'],
        check: 'εr이 1보다 크면 η는 377보다 작아야 해.',
        traps: ['마지막 제곱을 잊지 마.'],
      };
    },
  });

  T({
    id: 'em1-wave-displacement',
    concept: 'em-wave',
    gen(r) {
      const er = r.pick([1, 2, 4, 5, 10, 80]);
      const Em = r.pick([10, 20, 50, 100, 500]);
      const f = r.pick([1, 5, 10, 50, 100, 500]);
      const J = 2 * PI * f * 1e6 * EPS0 * er * Em;
      const lab = SC('A/m²');
      return {
        params: { er, Em, f },
        text: '비유전율 ' + er + '인 유전체에 E = ' + Em + '·sin(2π×' + f + '×10⁶·t) [V/m] 의 전계가 있어. 변위전류밀도의 최대값은 약 얼마야? (ε₀ = 8.855×10⁻¹²)',
        formula: 'i_d = ∂D/∂t = ε·∂E/∂t → 최대값 ωε₀εr·Em',
        label: lab,
        answer: J,
        distractors: [
          { v: J / er, why: '비유전율을 빠뜨렸어.' },
          { v: J / (2 * PI), why: 'ω 대신 f를 넣었어.' },
          { v: EPS0 * er * Em, why: '이건 전속밀도 D의 최대값이야. 시간 미분(ω)을 해야 전류밀도야.' },
          { v: J / 1e6, why: 'MHz의 10⁶을 빠뜨렸어.' },
          { v: (EPS0 * er * Em) / (2 * PI * f * 1e6), why: '미분이 아니라 적분을 했어.' },
        ],
        conclusion: 'i_d = 2π × ' + f + '×10⁶ × 8.855×10⁻¹² × ' + er + ' × ' + Em + ' ≈ ' + lab(J),
        steps: ['변위전류는 전속밀도 D = ε₀εrE가 시간에 따라 변해서 생기는 전류야.', 'sin을 미분하면 ω가 앞으로 나와. ω = 2π × ' + f + '×10⁶.', '최대값 = ω ε₀ εr Em ≈ ' + lab(J) + '.'],
        check: '주파수에 비례하니 직류(f = 0)면 변위전류가 0.',
        traps: ['변위전류는 전계보다 위상이 90° 앞서.'],
      };
    },
  });

  T({
    id: 'em1-wave-critical',
    concept: 'em-wave',
    gen(r) {
      const sig = r.pick([1e-3, 2e-3, 5e-3, 1e-2, 0.04, 0.1, 4]);
      const er = r.pick([2, 4, 5, 10, 15, 80]);
      const f = sig / (2 * PI * EPS0 * er);
      const lab = SC('Hz');
      return {
        params: { sig, er },
        text: '도전율 ' + F.sci(sig) + ' S/m, 비유전율 ' + er + '인 매질이 있어. 전도전류와 변위전류의 크기가 같아지는 주파수는 약 얼마야? (ε₀ = 8.855×10⁻¹²)',
        formula: 'σE = ωεE → f = σ / (2πε₀εr)',
        label: lab,
        answer: f,
        distractors: [
          { v: f * 2 * PI, why: '이건 각주파수 ω야. f = ω/(2π).' },
          { v: f * er, why: '비유전율을 빠뜨렸어.' },
          { v: (2 * PI * EPS0 * er) / sig, why: '분자와 분모를 뒤집었어.' },
          { v: f / 2, why: '4π로 나눴어.' },
          { v: f * PI, why: 'π를 빠뜨렸어.' },
        ],
        conclusion: 'f = ' + F.sci(sig) + ' / (2π × 8.855×10⁻¹² × ' + er + ') ≈ ' + lab(f),
        steps: ['전도전류밀도 = σE, 변위전류밀도 크기 = ωεE.', '둘이 같으면 σ = ωε, 즉 ω = σ/ε.', 'f = σ/(2πε₀εr) ≈ ' + lab(f) + '.'],
        check: '이 주파수보다 낮으면 도체처럼(전도전류가 큼), 높으면 유전체처럼 행동해.',
        traps: ['E는 양변에서 지워지니 전계 크기는 필요 없어.'],
      };
    },
  });

  T({
    id: 'em1-wave-skin',
    concept: 'em-wave',
    gen(r) {
      const f = r.pick([50, 60, 1000, 1e4, 1e5, 1e6]);
      const sig = r.pick([5.8e7, 3.5e7, 1.0e7]);
      const d = (1 / Math.sqrt(PI * f * MU0 * sig)) * 1000;
      const lab = SC('mm');
      return {
        params: { f, sig },
        text: '도전율 ' + F.sci(sig) + ' S/m, 비투자율 1인 도체에 주파수 ' + q(f, 'Hz') + '의 교류가 흐를 때 표피 깊이(침투 깊이)는 약 몇 mm야?',
        formula: 'δ = 1 / √(π·f·μ·σ)',
        label: lab,
        answer: d,
        distractors: [
          { v: d * Math.SQRT2, why: 'π 대신 π/2를 넣었어. δ = √(2/(ωμσ)) = 1/√(πfμσ).' },
          { v: d / Math.SQRT2, why: '2πfμσ의 제곱근을 썼어.' },
          { v: d * Math.sqrt(PI), why: 'π를 빠뜨렸어.' },
          { v: d / 1000, why: 'm를 mm로 바꾸지 않았어.' },
          { v: d * 2, why: '2배 했어.' },
        ],
        conclusion: 'δ = 1/√(π × ' + n(f) + ' × 4π×10⁻⁷ × ' + F.sci(sig) + ') ≈ ' + lab(d),
        steps: ['교류는 도체 겉쪽으로 몰려. 전류밀도가 표면의 1/e(약 37%)로 줄어드는 깊이가 δ.', 'δ = 1/√(πfμσ), μ = 4π×10⁻⁷ H/m.', '계산하면 m 단위로 나오니 1000을 곱해 ' + lab(d) + '.'],
        check: '주파수가 높을수록 얇아져. 구리 60 Hz는 약 8.5 mm야.',
        traps: ['f, μ, σ가 모두 제곱근 안의 분모에 있어.'],
      };
    },
  });

  T({
    id: 'em1-wave-skin-scale',
    concept: 'em-wave',
    gen(r) {
      const a = r.pick([1, 4, 9, 16, 25, 100]);
      const b = r.pick([1, 4]);
      const c = r.pick([1, 4, 9]);
      if (a === 1 && b === 1 && c === 1) return null;
      const ans = 1 / Math.sqrt(a * b * c);
      const parts = [];
      if (a !== 1) parts.push('주파수를 ' + a + '배');
      if (b !== 1) parts.push('도전율을 ' + b + '배');
      if (c !== 1) parts.push('투자율을 ' + c + '배');
      return {
        params: { a, b, c },
        text: '도체의 표피 효과에서 ' + parts.join(', ') + '로 하면 표피 깊이는 몇 배가 될까?',
        formula: 'δ = 1/√(πfμσ)',
        label: times,
        answer: ans,
        distractors: [
          { v: 1 / (a * b * c), why: '제곱근을 빠뜨렸어.' },
          { v: Math.sqrt(a * b * c), why: '거꾸로야. 주파수·투자율·도전율이 커지면 표피 깊이는 얕아져.' },
          { v: a * b * c, why: '비례한다고 착각했어.' },
          { v: 1 / Math.sqrt(a), why: '주파수만 반영했거나 다른 값을 빠뜨렸어.' },
          { v: 1, why: '변하지 않는다고 봤어.' },
          { v: 1 / (a * b * c) ** 2, why: '제곱을 했어.' },
        ],
        conclusion: 'δ ∝ 1/√(fμσ) → 1/√(' + a * b * c + ') = ' + times(ans),
        steps: ['δ = 1/√(πfμσ)라서 f·μ·σ 곱의 제곱근에 반비례해.', '곱의 변화: ' + a + ' × ' + c + ' × ' + b + ' = ' + a * b * c + '배.', '1/√' + a * b * c + ' = ' + times(ans) + '.'],
        check: '표피 깊이가 얕아지면 전류가 흐르는 단면이 줄어 교류 저항은 커져.',
        traps: ['주파수 4배 → 표피 깊이 1/2.'],
      };
    },
  });

  T({
    id: 'em1-wave-expression',
    concept: 'em-wave',
    gen(r) {
      const er = r.pick([4, 9, 16, 25]);
      const b = r.pick([1, 2, 4, 5, 10]);
      const w = +((3 * b) / Math.sqrt(er)).toFixed(4); // ×10⁸
      const ask = r.pick(['er', 'lam', 'f']);
      const v = (w * 1e8) / b;
      let ans, lab, question, dis, concl, last;
      if (ask === 'er') {
        ans = (3e8 / v) ** 2;
        lab = U('', 2);
        question = '이 매질의 비유전율은? (비투자율 1, c = 3×10⁸ m/s)';
        dis = [
          { v: 3e8 / v, why: '제곱하지 않았어. v = c/√εr.' },
          { v: v / 3e8, why: '비를 뒤집고 제곱도 안 했어.' },
          { v: (3e8 / v) ** 4, why: '두 번 제곱했어.' },
          { v: ans * 2, why: '2배 했어.' },
        ];
        concl = 'εr = (c/v)² = (3×10⁸ / ' + F.sci(v) + ')² = ' + lab(ans);
        last = 'εr = (c/v)² = ' + lab(ans) + '.';
      } else if (ask === 'lam') {
        ans = (2 * PI) / b;
        lab = U('m', 3);
        question = '파장은 약 몇 m야?';
        dis = [
          { v: b / (2 * PI), why: '뒤집었어. λ = 2π/β.' },
          { v: PI / b, why: '2를 빠뜨렸어.' },
          { v: (2 * PI) / (w * 1e8), why: 'ω로 나눈 건 주기(s)야.' },
          { v: 1 / b, why: '2π를 빠뜨렸어.' },
        ];
        concl = 'λ = 2π/β = 2π/' + b + ' ≈ ' + lab(ans);
        last = 'λ = 2π/β ≈ ' + lab(ans) + '.';
      } else {
        ans = (w * 1e8) / (2 * PI) / 1e6;
        lab = U('MHz', 2);
        question = '주파수는 약 몇 MHz야?';
        dis = [
          { v: w * 100, why: '이건 ω를 그대로 읽은 값이야. f = ω/(2π).' },
          { v: ans * 2, why: 'π로만 나눴어.' },
          { v: (b / (2 * PI)) * 100, why: '위상정수 β를 주파수로 착각했어.' },
          { v: ans / 2, why: '4π로 나눴어.' },
        ];
        concl = 'f = ω/(2π) = ' + n(w) + '×10⁸/(2π) ≈ ' + lab(ans);
        last = 'f = ω/(2π) ≈ ' + lab(ans) + '.';
      }
      return {
        params: { w, b, ask },
        text: '어떤 매질에서 평면파의 전계가 E = 10·sin(' + n(w) + '×10⁸·t − ' + b + '·z) [V/m] 로 표현돼. ' + question,
        formula: 'sin(ωt − βz): v = ω/β, λ = 2π/β, f = ω/(2π)',
        label: lab,
        answer: ans,
        distractors: dis,
        conclusion: concl,
        steps: ['식 sin(ωt − βz)에서 t 앞의 수가 ω = ' + n(w) + '×10⁸ rad/s, z 앞의 수가 β = ' + b + ' rad/m.', '전파 속도 v = ω/β = ' + F.sci(v) + ' m/s.', last],
        check: 'f × λ = v = ' + F.sci(v) + ' m/s.',
        traps: ['− 부호는 +z 방향 진행이라는 뜻이야.'],
      };
    },
  });
})(globalThis.GISA);
