// 문제은행 확장 묶음 cd1: 전기설비기술기준
// 근거: 한국전기설비규정(KEC) 2026.1.5 개정 전문(기후에너지환경부 공고 제2025-227호). 수치는 조항 문구를 확인한 것만 쓰고,
// 근거 문구는 test/kec-verify.js 가 공식 전문과 대조한다.
(function (G) {
  'use strict';
  const F = G.fmt;
  const n = F.num;
  const q = F.q;
  const T = G.defineTemplate;
  const Q = G.codeQuote;
  const r2 = (x) => Math.round(x * 100) / 100;
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const kv = (v) => q(v, 'kV', 3);

  // ═════════ 1. 전압의 구분: 조건을 골라 세기 ═════════
  Q('cd1-volt-count', '111.1의 2', '저압: 교류는 1 kV 이하, 직류는 1.5 kV 이하인 것');
  Q('cd1-volt-count/high', '111.1의 2', '고압: 교류는 1 kV를, 직류는 1.5 kV를 초과하고, 7 kV 이하인 것');
  Q('cd1-volt-count/extra', '111.1의 2', '특고압: 7 kV를 초과하는 것');
  const VOLTS = {
    AC: [0.22, 0.38, 0.44, 0.66, 1, 1.2, 1.5, 3.3, 6.6, 7, 13.2, 22.9, 66, 154],
    DC: [0.6, 0.75, 1.2, 1.5, 1.8, 3, 6, 7, 25, 80],
  };
  const CLS = ['저압', '고압', '특고압'];
  const clsOf = (cur, v) => (v > 7 ? 2 : v > (cur === 'AC' ? 1 : 1.5) ? 1 : 0);
  const curName = (c) => (c === 'AC' ? '교류' : '직류');

  T({
    id: 'cd1-volt-count',
    concept: 'cd-volt',
    noCalc: true,
    gen(r) {
      const target = r.int(0, 2);
      const all = [];
      ['AC', 'DC'].forEach((c) => VOLTS[c].forEach((v) => all.push([c, v])));
      const items = r.shuffle(all).slice(0, 5);
      const count = (fn) => items.filter(([c, v]) => fn(c, v) === target).length;
      const ans = count(clsOf);
      if (ans < 1 || ans > 4) return null;
      const list = items.map(([c, v]) => curName(c) + ' ' + n(v) + ' kV').join(', ');
      const dis = [];
      const add = (v, why) => v >= 1 && v <= 5 && v !== ans && !dis.some((d) => d.v === v) && dis.push({ v, why });
      add(count((c, v) => clsOf('AC', v)), '직류에도 교류 기준(1 kV)을 적용해서 센 개수야. 직류의 저압 상한은 1.5 kV야.');
      add(count((c, v) => clsOf('DC', v)), '교류에도 직류 기준(1.5 kV)을 적용해서 센 개수야. 교류의 저압 상한은 1 kV야.');
      add(count((c, v) => (v >= 7 ? 2 : v >= (c === 'AC' ? 1 : 1.5) ? 1 : 0)), '경계값을 위 등급에 넣어서 센 개수야. 1 kV(교류)·1.5 kV(직류)는 저압, 7 kV는 고압이야.');
      const hit = items.filter(([c, v]) => clsOf(c, v) === target).map(([c, v]) => curName(c) + ' ' + n(v) + ' kV').join(', ');
      r.shuffle([1, 2, 3, 4, 5]).forEach((v) => add(v, (v < ans ? '빠뜨린 게 있어. ' : '다른 구분의 전압까지 셌어. ') + CLS[target] + '은 ' + hit + '로 ' + ans + '개야.'));
      const each = items.map(([c, v]) => curName(c) + ' ' + n(v) + ' kV는 ' + CLS[clsOf(c, v)]);
      return {
        params: { items: items.map(([c, v]) => c + ':' + v), target },
        text: '다음 5개 전압 중 한국전기설비규정의 "' + CLS[target] + '"에 해당하는 것은 몇 개야?  ' + list,
        formula: '저압: 교류 1 kV 이하, 직류 1.5 kV 이하 / 고압: 저압 초과 7 kV 이하 / 특고압: 7 kV 초과',
        unit: '개',
        decimals: 0,
        answer: ans,
        distractors: dis,
        conclusion: CLS[target] + '에 해당하는 것은 ' + q(ans, '개'),
        steps: [
          '먼저 교류인지 직류인지 봐. 저압의 경계가 교류는 1 kV, 직류는 1.5 kV로 달라.',
          '7 kV를 넘으면 교류·직류 모두 특고압이야. 저압 경계를 넘고 7 kV 이하면 고압이야.',
          '하나씩 나누면: ' + each.join(' / ') + '.',
          '이 중 ' + CLS[target] + '은 ' + q(ans, '개') + '.',
        ],
        check: '저압·고압·특고압의 개수를 더하면 ' + [0, 1, 2].map((k) => items.filter(([c, v]) => clsOf(c, v) === k).length).join(' + ') + ' = 5개로 전부 한 번씩 들어갔어.',
        traps: ['"이하"는 그 값까지 포함이야. 교류 1 kV와 직류 1.5 kV는 저압, 7 kV는 고압.'],
      };
    },
  });

  // ═════════ 2. 전로 절연내력: 표 132-1 줄 ═════════
  const LINE = [
    { key: 'le7', mult: 1.5, floor: 0, pool: [3.3, 3.45, 5.5, 6, 6.6, 6.9, 7], where: '최대사용전압 7 kV 이하인 전로', quote: '최대사용전압의 1.5배의 전압' },
    { key: 'multi', mult: 0.92, floor: 0, pool: [11, 13.2, 15, 20, 22, 24, 25], where: '7 kV 초과 25 kV 이하의 중성선 다중접지식 전로', quote: '최대사용전압의 0.92배의 전압' },
    { key: 'mid', mult: 1.25, floor: 10.5, pool: [10, 12, 20, 24, 30, 36, 46, 60], where: '7 kV 초과 60 kV 이하이고 중성선 다중접지식이 아닌 전로', quote: '최대사용전압의 1.25배의 전압(10.5 kV 미만으로 되는 경우는 10.5 kV)' },
    { key: 'unearthed', mult: 1.25, floor: 0, pool: [66, 70, 80, 100, 154], where: '60 kV를 초과하는 중성점 비접지식 전로', quote: '최대사용전압 60 kV 초과 중성점 비접지식전로' },
    { key: 'earthed', mult: 1.1, floor: 75, pool: [70, 80, 90, 100, 154, 170], where: '60 kV를 초과하고 직접접지식도 전위 변성기 접지도 아닌 중성점 접지식 전로', quote: '(75 kV 미만으로 되는 경우에는 75 kV)' },
    { key: 'direct', mult: 0.72, floor: 0, pool: [72.5, 100, 154, 170], where: '60 kV를 초과하는 중성점 직접접지식 전로', quote: '최대사용전압의 0.72배의 전압' },
    { key: 'station', mult: 0.64, floor: 0, pool: [242, 362, 550, 800], where: '170 kV를 초과하고 중성점이 직접 접지되어 있는 발전소·변전소 구내의 중성점 직접접지식 전로', quote: '최대사용전압의 0.64배의 전압' },
  ];
  LINE.forEach((row) => Q('cd1-insul-rev/' + row.key, '132, 표 132-1', row.quote));
  const MULTS = [1.5, 0.92, 1.25, 1.1, 0.72, 0.64];
  const multWho = {
    1.5: '7 kV 이하 전로',
    0.92: '25 kV 이하 중성선 다중접지식',
    1.25: '7 kV 초과 60 kV 이하, 또는 60 kV 초과 비접지식',
    1.1: '60 kV 초과 접지식',
    0.72: '60 kV 초과 직접접지식',
    0.64: '170 kV 초과 직접접지식 발전소·변전소 구내',
  };

  T({
    id: 'cd1-insul-rev',
    concept: 'cd-insul-line',
    gen(r) {
      const row = r.pick(LINE);
      const V = r.pick(row.pool);
      const test = r3(V * row.mult);
      if (row.floor && test <= row.floor) return null;
      const dis = [];
      dis.push({ v: r3(test * row.mult), why: '시험전압에 배수를 또 곱했어. 지금은 거꾸로 최대사용전압을 찾는 거라서 배수로 나눠야 해.' });
      r.shuffle(MULTS.filter((m) => m !== row.mult)).forEach((m) => dis.push({ v: r3(test / m), why: n(m) + '배로 나눴어. ' + n(m) + '배는 ' + multWho[m] + '에 쓰는 배수야. 이 전로는 ' + n(row.mult) + '배야.' }));
      return {
        params: { test, key: row.key },
        text: row.where + '의 절연내력 시험전압(교류)을 규정대로 정했더니 ' + kv(test) + '였어. 이 전로의 최대사용전압은 몇 kV야?',
        formula: '시험전압 = 최대사용전압 × 배수  →  최대사용전압 = 시험전압 ÷ 배수',
        unit: 'kV',
        decimals: 3,
        answer: V,
        distractors: dis,
        conclusion: '최대사용전압 = ' + n(test) + ' ÷ ' + n(row.mult) + ' = ' + kv(V),
        steps: [
          '절연내력 시험전압은 "최대사용전압 × 배수"로 정해(표 132-1). 배수는 전압 범위와 중성점 접지 방식으로 고르는 거야.',
          '이 문제의 전로는 ' + row.where + '라서 배수가 ' + n(row.mult) + '배야.',
          '곱하기를 거꾸로 하면 나누기: ' + n(test) + ' ÷ ' + n(row.mult) + ' = ' + kv(V) + '.',
        ],
        check: kv(V) + ' × ' + n(row.mult) + ' = ' + kv(test) + '로 문제의 시험전압과 같아' + (row.floor ? '(하한 ' + n(row.floor) + ' kV보다 크니까 하한에 걸린 값도 아니야).' : '.'),
        traps: ['거꾸로 구할 때는 곱하지 말고 나눠.', '하한값(10.5 kV, 75 kV)이 시험전압이라면 원래 전압이 하나로 안 정해져. 이 문제는 하한에 걸리지 않는 경우야.'],
      };
    },
  });

  Q('cd1-insul-dc', '132의 2 단서', '전선에 케이블을 사용하는 교류 전로로서 표 132-1에서 정한 시험전압의 2배의 직류전압');
  T({
    id: 'cd1-insul-dc',
    concept: 'cd-insul-line',
    gen(r) {
      const row = r.pick(LINE);
      const V = r.pick(row.pool.concat(row.key === 'mid' ? [7.2, 8] : row.key === 'earthed' ? [66] : []));
      const raw = r3(V * row.mult);
      const ac = row.floor && raw < row.floor ? row.floor : raw;
      const ans = r3(ac * 2);
      const dis = [];
      if (ac !== raw) dis.push({ v: r3(raw * 2), why: '하한을 빼먹었어. 교류 시험전압 계산값 ' + kv(raw) + '가 ' + kv(row.floor) + '보다 작으니까 ' + kv(row.floor) + '에 2배를 해야 해.' });
      dis.push({ v: ac, why: '교류 시험전압까지만 구했어. 케이블을 직류로 시험할 때는 그 값의 2배야.' });
      dis.push({ v: r3(V * 2), why: '최대사용전압에 바로 2배를 했어. 먼저 표 132-1의 배수(' + n(row.mult) + '배)를 곱해야 해.' });
      dis.push({ v: r3(ac * 1.5), why: '직류 시험은 1.5배가 아니라 교류 시험전압의 2배야.' });
      dis.push({ v: r3(ac * 1.6), why: '1.6배 직류전압은 회전기(회전변류기 제외)를 직류로 시험할 때의 값이야. 케이블 전로는 2배야.' });
      dis.push({ v: r3(ac * 3), why: '3배는 XLPE 케이블을 0.1 Hz 정현파로 시험할 때 "상전압"에 곱하는 배수야. 직류 시험은 2배야.' });
      return {
        params: { V, key: row.key },
        text: '전선에 케이블을 사용하는 교류 전로가 있어: ' + row.where + '(최대사용전압 ' + q(V, 'kV') + '). 이 전로의 절연내력을 직류전압으로 시험한다면 시험전압은 몇 kV야?',
        formula: '직류 시험전압 = (표 132-1의 교류 시험전압) × 2',
        unit: 'kV',
        decimals: 3,
        answer: ans,
        distractors: dis,
        conclusion: '직류 시험전압 = ' + n(ac) + ' × 2 = ' + kv(ans),
        steps: [
          '1단계: 먼저 교류 시험전압을 구해. ' + n(V) + ' × ' + n(row.mult) + ' = ' + kv(raw) + (ac !== raw ? '인데 하한 ' + kv(row.floor) + '보다 작아서 ' + kv(ac) + '를 써.' : '.'),
          '2단계: 케이블을 쓴 교류 전로는 교류 대신 직류로 시험할 수 있고, 이때는 교류 시험전압의 2배를 가해: ' + n(ac) + ' × 2 = ' + kv(ans) + '.',
          '가하는 시간은 교류 시험과 같이 연속 10분이야.',
        ],
        check: kv(ans) + ' ÷ 2 = ' + kv(ac) + '로 1단계의 교류 시험전압과 같아.',
        traps: ['2배를 곱하는 대상은 최대사용전압이 아니라 교류 "시험전압"이야.', '하한(10.5 kV, 75 kV)이 있는 줄은 하한을 먼저 적용하고 나서 2배를 해.'],
      };
    },
  });

  // ═════════ 3. 변압기 권선 시험전압(표 135-1) 조건 판별 ═════════
  const TR = [
    { key: 'lv-multi', mult: 0.92, floor: 0.5, pool: [0.38, 0.44, 3.3, 6.6, 6.9], where: '최대사용전압 7 kV 이하의 권선으로, 중성선을 다중접지하는 중성점 접지 전로에 접속', quote: '다만, 중성점이 접지되고 다중접지된 중성선을 가지는 전로에 접속하는 것은 0.92배의 전압(500 V 미만으로 되는 경우에는 500 V)' },
    { key: 'mid-multi', mult: 0.92, floor: 0, pool: [11, 13.2, 22.9, 24], where: '최대사용전압 7 kV 초과 25 kV 이하의 권선으로, 중성선을 다중접지하는 중성점 접지식 전로에 접속', quote: '2. 최대 사용전압 7 kV 초과 25 kV 이하의 권선으로서 중성점접지식전로' },
    { key: 'mid', mult: 1.25, floor: 10.5, pool: [7.2, 8, 13.2, 22, 30, 45], where: '최대사용전압 7 kV 초과 60 kV 이하의 권선으로, 중성선 다중접지식이 아닌 전로에 접속', quote: '최대 사용전압의 1.25배의 전압(10.5 kV 미만으로 되는 경우에는 10.5 kV)' },
    { key: 'unearthed', mult: 1.25, floor: 0, pool: [66, 77, 100], where: '최대사용전압 60 kV 초과의 권선으로, 중성점 비접지식 전로에 접속(정류기용 아님)', quote: '4. 최대 사용전압이 60 kV를 초과하는 권선으로서 중성점 비접지식 전로' },
    { key: 'earthed', mult: 1.1, floor: 75, pool: [66, 77, 154], where: '최대사용전압 60 kV 초과의 성형결선 권선으로, 중성점 접지식 전로(직접접지식 아님, 전위 변성기 접지도 아님)에 접속하고 중성점에 피뢰기를 시설', quote: '(75 kV 미만으로 되는 경우에는 75 kV)' },
    { key: 'direct', mult: 0.72, floor: 0, pool: [100, 154, 170], where: '최대사용전압 60 kV 초과 170 kV 이하의 성형결선 권선으로, 중성점 직접접지식 전로에 접속', quote: '6. 최대 사용전압이 60 kV를 초과하는 권선(성형전선연결의 것에 한한다. 8란의 것을 제외한다)으로서 중성점 직접접지식전로에 접속하는 것' },
    { key: 'direct-arr', mult: 0.72, floor: 0, pool: [242, 362], where: '최대사용전압 170 kV 초과의 성형결선 권선으로, 중성점 직접접지식 전로에 접속하되 중성점은 직접 접지하지 않고 피뢰기를 시설', quote: '다만, 170 kV를 초과하는 권선에는 그 중성점에 피뢰기를 시설하는 것에 한한다' },
    { key: 'direct-solid', mult: 0.64, floor: 0, pool: [242, 362, 800], where: '최대사용전압 170 kV 초과의 성형결선 권선으로, 중성점 직접접지식 전로에 접속하고 그 중성점도 직접 접지', quote: '최대 사용전압의 0.64배의 전압' },
  ];
  TR.forEach((row) => Q('cd1-tr-test/' + row.key, '135, 표 135-1', row.quote));
  const TR_WHO = {
    1.5: '7 kV 이하 권선(중성선 다중접지 전로용이 아닌 것)',
    0.92: '25 kV 이하로 중성선 다중접지 전로에 접속하는 권선(7 kV 이하 포함)',
    1.25: '7 kV 초과 60 kV 이하(다중접지식 아님) 또는 60 kV 초과 비접지식',
    1.1: '60 kV 초과 접지식(성형·스콧결선, 피뢰기 시설)',
    0.72: '60 kV 초과 직접접지식',
    0.64: '170 kV 초과, 중성점까지 직접 접지',
  };
  T({
    id: 'cd1-tr-test',
    concept: 'cd-insul-eq',
    gen(r) {
      const row = r.pick(TR);
      const V = r.pick(row.pool);
      const raw = r3(V * row.mult);
      const floored = row.floor > 0 && raw < row.floor;
      const ans = floored ? row.floor : raw;
      const dis = [];
      if (floored) dis.push({ v: raw, why: '계산값 ' + kv(raw) + '가 하한 ' + kv(row.floor) + '보다 작아서 하한값을 써야 해.' });
      r.shuffle(MULTS.filter((m) => m !== row.mult)).forEach((m) => dis.push({ v: r3(V * m), why: n(m) + '배는 ' + TR_WHO[m] + '에 쓰는 값이야. 이 권선의 조건은 ' + n(row.mult) + '배야.' }));
      return {
        params: { V, key: row.key },
        text: '변압기 권선의 절연내력 시험전압을 정하려고 해. ' + row.where + '하는 경우, 최대사용전압이 ' + q(V, 'kV') + '이면 시험전압은 몇 kV야?',
        formula: '시험전압 = 최대사용전압 × 배수 (표 135-1), 연속 10분',
        unit: 'kV',
        decimals: 3,
        answer: ans,
        distractors: dis,
        conclusion: n(V) + ' × ' + n(row.mult) + ' = ' + kv(raw) + (floored ? ' → 하한 적용 → ' + kv(ans) : ''),
        steps: [
          '변압기 권선은 표 135-1에서 "전압 범위 + 접속하는 전로의 접지 방식"으로 줄을 골라.',
          '이 조건의 배수는 ' + n(row.mult) + '배야' + (row.floor ? '(' + kv(row.floor) + ' 미만이면 ' + kv(row.floor) + ').' : '(하한 없음).'),
          n(V) + ' × ' + n(row.mult) + ' = ' + kv(raw) + (floored ? '인데 하한보다 작으니까 ' + kv(ans) + '.' : '.'),
        ],
        check: floored ? '계산값 ' + kv(raw) + ' < 하한 ' + kv(row.floor) + '이니까 하한이 답이야.' : kv(ans) + ' ÷ ' + n(V) + ' kV = ' + n(row.mult) + '배가 맞아.',
        traps: ['접지 방식이 센 쪽(직접접지)일수록 배수가 작아: 1.25 → 1.1 → 0.72 → 0.64.', '170 kV 초과 직접접지식에서 중성점을 "직접 접지"하면 0.64, "피뢰기만 시설"하면 0.72야.'],
      };
    },
  });

  // ═════════ 4. 회전기를 직류로 시험(1.6배) ═════════
  Q('cd1-rot-dc', '133, 표 133-1', '회전변류기 이외의 교류의 회전기로 표 133-1에서 정한 시험전압의 1.6배의 직류전압');
  Q('cd1-rot-dc/table', '133, 표 133-1', '최대사용전압의 1.5배의 전압(500 V 미만으로 되는 경우에는 500 V)');
  T({
    id: 'cd1-rot-dc',
    concept: 'cd-insul-eq',
    gen(r) {
      const V = r.pick([0.22, 0.3, 0.44, 0.69, 3.3, 3.45, 6.6, 6.9, 8, 11, 13.2, 15, 18, 22]);
      const low = V <= 7;
      const mult = low ? 1.5 : 1.25;
      const floor = low ? 0.5 : 10.5;
      const raw = r3(V * mult);
      const ac = raw < floor ? floor : raw;
      const ans = r3(ac * 1.6);
      const who = r.pick(['발전기', '전동기', '무효 전력 보상 장치']);
      const dis = [];
      if (ac !== raw) dis.push({ v: r3(raw * 1.6), why: '하한을 빼먹었어. 교류 시험전압 ' + kv(raw) + '가 ' + kv(floor) + '보다 작으니까 ' + kv(floor) + '에 1.6을 곱해야 해.' });
      dis.push({ v: ac, why: '교류 시험전압까지만 구했어. 직류로 시험하면 그 1.6배야.' });
      dis.push({ v: r3(ac * 2), why: '2배는 케이블을 쓴 전로를 직류로 시험할 때의 배수야. 회전기는 1.6배야.' });
      dis.push({ v: r3(V * 1.6), why: '최대사용전압에 바로 1.6을 곱했어. 먼저 교류 시험 배수 ' + n(mult) + '배를 곱해야 해.' });
      dis.push({ v: r3(ac * 1.5), why: '직류 시험은 교류 시험전압의 1.6배야. 1.5배가 아니야.' });
      dis.push({ v: r3(ac * 3), why: '3배는 회전기 직류 시험의 배수가 아니야. 1.6배야.' });
      return {
        params: { V },
        text: '최대사용전압 ' + q(V, 'kV') + '인 교류 ' + who + '(회전변류기 아님)의 절연내력을 직류전압으로 시험하려고 해. 시험전압은 몇 kV야?',
        formula: '직류 시험전압 = (표 133-1의 교류 시험전압) × 1.6',
        unit: 'kV',
        decimals: 3,
        answer: ans,
        distractors: dis,
        conclusion: '직류 시험전압 = ' + n(ac) + ' × 1.6 = ' + kv(ans),
        steps: [
          '1단계: 교류 시험전압. ' + (low ? '7 kV 이하라서 1.5배(최소 500 V)' : '7 kV 초과라서 1.25배(최소 10.5 kV)') + ': ' + n(V) + ' × ' + n(mult) + ' = ' + kv(raw) + (ac !== raw ? ' → 하한 ' + kv(ac) + '를 써.' : '.'),
          '2단계: 회전변류기가 아닌 교류 회전기는 그 1.6배의 직류전압으로 시험해도 돼: ' + n(ac) + ' × 1.6 = ' + kv(ans) + '.',
          '가하는 위치는 권선과 대지 사이, 시간은 연속 10분이야.',
        ],
        check: kv(ans) + ' ÷ 1.6 = ' + kv(ac) + '로 1단계 값과 같아.',
        traps: ['직류 배수가 대상마다 달라: 회전기는 1.6배, 케이블 전로는 2배.', '회전변류기는 이 직류 시험 방법을 쓸 수 없어.'],
      };
    },
  });

  // ═════════ 5. 변압기 중성점 접지저항 (142.5) ═════════
  Q('cd1-neutral/150', '142.5의 1 가', '변압기의 고압·특고압측 전로 1선 지락전류로 150을 나눈 값과 같은 저항 값 이하');
  Q('cd1-neutral/300', '142.5의 1 나 (1)', '1초 초과 2초 이내에 고압·특고압 전로를 자동으로 차단하는 장치를 설치할 때는 300을 나눈 값 이하');
  Q('cd1-neutral/600', '142.5의 1 나 (2)', '1초 이내에 고압·특고압 전로를 자동으로 차단하는 장치를 설치할 때는 600을 나눈 값 이하');
  Q('cd1-neutral/cond', '142.5의 1 나', '저압측 전로와 혼촉하고 저압전로의 대지전압이 150 V를 초과하는 경우');
  const NCASE = {
    none: { num: 150, desc: () => '고압측 전로를 자동으로 차단하는 장치가 없어', rule: '일반적인 경우: 150 ÷ 1선 지락전류' },
    mid: { num: 300, desc: (t) => '혼촉 시 저압전로의 대지전압이 150 V를 넘고, 고압측 전로를 ' + n(t) + '초 만에 자동 차단하는 장치가 있어', rule: '1초 초과 2초 이내 자동 차단: 300 ÷ 1선 지락전류' },
    fast: { num: 600, desc: (t) => '혼촉 시 저압전로의 대지전압이 150 V를 넘고, 고압측 전로를 ' + n(t) + '초 만에 자동 차단하는 장치가 있어', rule: '1초 이내 자동 차단: 600 ÷ 1선 지락전류' },
  };
  const NTIME = { none: [0], mid: [1.2, 1.5, 1.8, 2], fast: [0.3, 0.5, 0.8, 1] };
  const NUMS = [150, 300, 600];
  const NUM_WHO = { 150: '자동 차단 조건이 없는 일반적인 경우', 300: '1초 초과 2초 이내에 자동 차단하는 경우', 600: '1초 이내에 자동 차단하는 경우' };

  T({
    id: 'cd1-neutral-r',
    concept: 'cd-earth',
    gen(r) {
      const key = r.pick(['none', 'mid', 'fast']);
      const t = r.pick(NTIME[key]);
      const c = NCASE[key];
      const Ig = r.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50]);
      const ans = r2(c.num / Ig);
      const om = (v) => q(v, 'Ω', 2);
      const dis = [];
      NUMS.filter((x) => x !== c.num).forEach((x) => dis.push({ v: r2(x / Ig), why: x + '을 나눴어. ' + x + '은 ' + NUM_WHO[x] + '에 쓰는 값이야.' }));
      dis.push({ v: r2(c.num / (Math.sqrt(3) * Ig)), why: '1선 지락전류에 √3을 더 곱해서 나눴어. 규정은 지락전류로 그냥 나눠.' });
      dis.push({ v: r2(100 / Ig), why: '100을 나누는 규정은 없어. 150·300·600 중에서 골라야 해.' });
      return {
        params: { Ig, t, key },
        text: '변압기 중성점 접지를 하려고 해. 변압기 고압측 전로의 1선 지락전류는 ' + q(Ig, 'A') + '이고, ' + c.desc(t) + '. 중성점 접지저항 값은 몇 Ω 이하여야 해?',
        formula: 'R ≤ 150 ÷ Ig (일반),  300 ÷ Ig (1초 초과 2초 이내 차단),  600 ÷ Ig (1초 이내 차단)',
        unit: 'Ω',
        decimals: 2,
        answer: ans,
        distractors: dis,
        conclusion: 'R = ' + c.num + ' ÷ ' + n(Ig) + ' = ' + om(ans) + (Number.isInteger((c.num / Ig) * 100) ? '' : ' (약)') + ' 이하',
        steps: [
          '중성점 접지저항은 "어떤 수 ÷ 1선 지락전류(A)"로 정해. 어떤 수가 150인지 300인지 600인지가 문제야.',
          '이 문제의 조건: ' + c.rule + '.',
          c.num + ' ÷ ' + n(Ig) + ' = ' + om(ans) + '. 이 값 "이하"로 접지해야 해.',
          '왜 빨리 끊으면 저항이 커도 될까? 위험한 전압이 걸리는 시간이 짧으니까 여유를 주는 거야.',
        ],
        check: om(ans) + ' × ' + n(Ig) + ' A ≒ ' + n(ans * Ig, 0) + ' V로, 허용하는 전압 ' + c.num + ' V와 같아.',
        traps: ['150 → 300 → 600: 차단이 빠를수록 큰 수를 써.', '자동 차단 조건이 문제에 없으면 150이야.'],
      };
    },
  });

  T({
    id: 'cd1-neutral-ig',
    concept: 'cd-earth',
    gen(r) {
      const key = r.pick(['none', 'mid', 'fast']);
      const t = r.pick(NTIME[key]);
      const c = NCASE[key];
      const R = r.pick([5, 6, 7.5, 10, 12, 15, 20, 25, 30, 50, 60, 75]);
      const ans = r2(c.num / R);
      const amp = (v) => q(v, 'A', 2);
      const dis = [];
      NUMS.filter((x) => x !== c.num).forEach((x) => dis.push({ v: r2(x / R), why: x + '으로 계산했어. ' + x + '은 ' + NUM_WHO[x] + '에 쓰는 값이야.' }));
      dis.push({ v: r2(R / c.num), why: '거꾸로 나눴어. 지락전류 = ' + c.num + ' ÷ 저항이야.' });
      dis.push({ v: r2(c.num / (Math.sqrt(3) * R)), why: '√3을 더 곱해서 나눴어. 이 식에는 √3이 없어.' });
      dis.push({ v: r2(100 / R), why: '100을 쓰는 규정은 없어. 150·300·600 중에서 골라야 해.' });
      return {
        params: { R, t, key },
        text: '어떤 변압기의 중성점 접지저항 상한을 규정대로 계산했더니 정확히 ' + q(R, 'Ω') + '이었어. 이 변압기는 ' + c.desc(t) + '. 계산에 쓴 고압측 전로의 1선 지락전류는 몇 A야?',
        formula: 'R = (150, 300 또는 600) ÷ Ig  →  Ig = (150, 300 또는 600) ÷ R',
        unit: 'A',
        decimals: 2,
        answer: ans,
        distractors: dis,
        conclusion: 'Ig = ' + c.num + ' ÷ ' + n(R) + ' = ' + amp(ans),
        steps: [
          '원래 식은 "접지저항 상한 = 어떤 수 ÷ 1선 지락전류"야.',
          '이 조건의 어떤 수는 ' + c.num + '이야 (' + c.rule + ').',
          '식을 뒤집으면 지락전류 = ' + c.num + ' ÷ ' + n(R) + ' = ' + amp(ans) + '.',
        ],
        check: c.num + ' ÷ ' + n(ans) + ' = ' + q(R, 'Ω') + '으로 문제의 저항과 같아.',
        traps: ['먼저 150·300·600 중 어느 것인지 정하고 뒤집어.', '지락전류 = 수 ÷ 저항이야. 저항 ÷ 수가 아니야.'],
      };
    },
  });

  T({
    id: 'cd1-neutral-ratio',
    concept: 'cd-earth',
    gen(r) {
      const from = r.pick(['none', 'mid', 'fast']);
      const to = r.pick(['none', 'mid', 'fast'].filter((x) => x !== from));
      const k = r.pick([1, 2, 0.5]);
      const t1 = r.pick(NTIME[from]);
      const t2 = r.pick(NTIME[to]);
      const a = NCASE[from].num;
      const b = NCASE[to].num;
      const ans = b / a / k;
      const xx = (v) => q(v, '배', 3);
      const state = (key, t) => (key === 'none' ? '고압측 자동 차단 장치 없음' : n(t) + '초 만에 고압측을 자동 차단');
      const dis = [];
      dis.push({ v: a / b / k, why: '차단 조건의 수를 거꾸로 나눴어. (바뀐 뒤의 수) ÷ (바뀌기 전의 수)로 해야 해.' });
      if (k !== 1) {
        dis.push({ v: b / a, why: '지락전류가 ' + n(k) + '배가 된 걸 빼먹었어. 저항은 지락전류에 반비례해.' });
        dis.push({ v: (b / a) * k, why: '지락전류의 변화를 곱했어. 저항은 지락전류에 반비례하니까 나눠야 해.' });
      }
      [0.125, 0.25, 0.5, 1, 2, 4, 8].forEach((v) => dis.push({ v, why: '수의 비는 ' + b + ' ÷ ' + a + ', 지락전류 배수는 ' + n(k) + '야. 둘을 한 번씩만 반영하면 (' + b + ' ÷ ' + a + ') ÷ ' + n(k) + ' = ' + n(ans, 3) + '배가 돼.' }));
      return {
        params: { from, to, k, t1, t2 },
        text: '변압기 중성점 접지저항의 상한을 비교해 보자. 저압전로의 대지전압은 150 V를 넘어. 처음에는 "' + state(from, t1) + '"이었고, 지금은 "' + state(to, t2) + '"으로 바뀌었어. ' + (k === 1 ? '1선 지락전류는 그대로야.' : '또 1선 지락전류는 처음의 ' + n(k) + '배가 되었어.') + ' 접지저항 상한은 처음의 몇 배야?',
        formula: 'R = (150, 300, 600) ÷ Ig  →  배수 = (뒤의 수 ÷ 앞의 수) ÷ (지락전류 배수)',
        unit: '배',
        decimals: 3,
        answer: ans,
        distractors: dis,
        conclusion: '(' + b + ' ÷ ' + a + ') ÷ ' + n(k) + ' = ' + xx(ans),
        steps: [
          '접지저항 상한 = 어떤 수 ÷ 1선 지락전류. 어떤 수는 자동 차단 조건으로 정해져(없음 150, 1~2초 300, 1초 이내 600).',
          '처음의 수는 ' + a + ', 바뀐 뒤의 수는 ' + b + '이야. 수만 보면 ' + n(b / a, 3) + '배.',
          '저항은 지락전류에 반비례해. 지락전류가 ' + n(k) + '배니까 ' + n(b / a, 3) + ' ÷ ' + n(k) + ' = ' + xx(ans) + '.',
        ],
        check: '지락전류를 10 A로 잡아 보면: 처음 ' + n(a / 10) + ' Ω, 뒤 ' + n(b / (10 * k)) + ' Ω → ' + n(b / (10 * k)) + ' ÷ ' + n(a / 10) + ' = ' + n(ans, 3) + '배.',
        traps: ['지락전류가 커지면 저항 상한은 작아져(반비례).', '차단이 빨라지면 저항 상한은 커져.'],
      };
    },
  });

  // ═════════ 6. 저압설비 허용 상용주파 과전압 (표 142.6-1) ═════════
  Q('cd1-tov/long', '142.6의 1 나, 표 142.6-1', '＞5 + 250');
  Q('cd1-tov/short', '142.6의 1 나, 표 142.6-1', '≤5 + 1,200');
  Q('cd1-tov/u0', '142.6의 1 나, 표 142.6-1', '중성선 도체가 없는 계통에서 는 선간전압을 말한다');
  T({
    id: 'cd1-tov',
    concept: 'cd-earth',
    gen(r) {
      const noN = r.chance(0.4);
      const U0 = noN ? r.pick([220, 380, 440]) : r.pick([220, 230, 240, 400]);
      const t = r.pick([0.4, 1, 2, 3, 5, 6, 8, 10]);
      const short = t <= 5;
      const add = short ? 1200 : 250;
      const ans = U0 + add;
      const V = (v) => q(v, 'V', 1);
      const dis = [];
      dis.push({ v: U0 + (short ? 250 : 1200), why: (short ? '250' : '1,200') + ' V를 더했어. 지락고장시간이 ' + (short ? '5초 이하라서 1,200 V' : '5초를 넘어서 250 V') + '를 더해야 해.' });
      dis.push({ v: add, why: 'U0를 더하지 않았어. 표의 값은 U0 + ' + n(add) + ' V야.' });
      if (noN) {
        dis.push({ v: r2(U0 / Math.sqrt(3) + add), why: '선간전압을 √3으로 나눴어. 중성선이 없는 계통에서는 U0로 선간전압을 그대로 써.' });
      } else {
        dis.push({ v: r2(U0 * Math.sqrt(3) + add), why: 'U0에 √3을 곱했어. 문제에 준 U0를 그대로 더하면 돼.' });
      }
      dis.push({ v: U0 * 2 + add, why: 'U0를 2배로 했어. U0는 한 번만 더해.' });
      dis.push({ v: U0 + 1000, why: '1,000 V는 표에 없는 값이야. 250 V 또는 1,200 V를 더해.' });
      return {
        params: { U0, t, noN },
        text: '고압 계통에서 지락사고가 나면 저압설비에 상용주파 과전압이 걸릴 수 있어(공통접지시스템). 지락고장시간이 ' + q(t, '초') + '이고, ' + (noN ? '저압계통은 중성선 도체가 없으며 선간전압이 ' + q(U0, 'V') : '저압계통의 U0가 ' + q(U0, 'V')) + '일 때, 저압설비에 허용되는 상용주파 과전압은 최대 몇 V야?',
        formula: '지락고장시간 5초 초과: U0 + 250 V,  5초 이하: U0 + 1,200 V',
        unit: 'V',
        decimals: 1,
        answer: ans,
        distractors: dis,
        conclusion: n(U0) + ' + ' + n(add) + ' = ' + V(ans),
        steps: [
          (noN ? '중성선 도체가 없는 계통에서는 U0 자리에 선간전압을 넣어: U0 = ' + V(U0) + '.' : 'U0 = ' + V(U0) + '야.'),
          '지락고장시간 ' + q(t, '초') + '는 ' + (short ? '5초 이하' : '5초 초과') + '라서 더하는 값은 ' + n(add) + ' V야(표 142.6-1).',
          n(U0) + ' + ' + n(add) + ' = ' + V(ans) + '.',
          '오래 걸리는 고장(5초 초과)일수록 절연이 오래 버텨야 하니까 허용값이 낮아.',
        ],
        check: V(ans) + ' − ' + V(U0) + ' = ' + n(add) + ' V로 표의 더하는 값과 같아.',
        traps: ['5초 "이하"면 1,200 V, "초과"면 250 V야. 딱 5초는 1,200 V.', '빨리 끊는 쪽이 허용 과전압이 더 커.'],
      };
    },
  });

  // ═════════ 7. 보호도체: 계산식(차단시간 5초 이하) ═════════
  Q('cd1-pe-calc', '142.3.2의 1 나', '차단시간이 5초 이하인 경우에만 다음 계산식을 적용한다');
  T({
    id: 'cd1-pe-calc',
    concept: 'cd-pe',
    gen(r) {
      const I = r.pick([2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 15000]);
      const t = r.pick([0.04, 0.09, 0.16, 0.25, 0.36, 0.49, 0.64, 4]);
      const k = r.pick([115, 143, 176]);
      const ans = (I * Math.sqrt(t)) / k;
      const mm = (v) => q(v, '㎟', 1);
      return {
        params: { I, t, k },
        text: '보호장치를 통해 흐를 수 있는 예상 고장전류(실효값)가 ' + q(I, 'A') + ', 보호장치의 자동차단 동작시간이 ' + q(t, '초') + ', 계수 k가 ' + k + (k === 115 ? '야' : '이야') + '. 계산식으로 구한 보호도체의 최소 단면적은 약 몇 ㎟야? (표준 규격을 고르기 전의 계산값)',
        formula: 'S = √(I² t) / k  (차단시간 5초 이하)',
        unit: '㎟',
        decimals: 1,
        answer: ans,
        distractors: [
          { v: (I * t) / k, why: '시간 t에 제곱근을 씌우지 않았어. 식은 √(I² t) ÷ k = I × √t ÷ k야.' },
          { v: I / k, why: '차단시간을 빼먹었어. I에 √t를 곱해야 해.' },
          { v: (I * Math.sqrt(t)) / (k * Math.sqrt(3)), why: '√3을 더 나눴어. 이 식에는 √3이 없어.' },
          { v: Math.sqrt((I * t) / k), why: 'I를 제곱하지 않고 제곱근 안에 넣었어. I²t의 제곱근을 구한 다음 k로 나눠.' },
          { v: (I * Math.sqrt(t) * 2) / k, why: '2배를 했어. 식에 2는 없어.' },
        ],
        conclusion: 'S = √(' + n(I) + '² × ' + n(t) + ') ÷ ' + k + ' ≈ ' + mm(ans),
        steps: [
          '고장전류가 잠깐 흐를 때 보호도체가 열에 견디려면 얼마나 굵어야 하는지 구하는 식이야: S = √(I² t) ÷ k.',
          'I는 고장전류(A), t는 차단장치가 끊는 시간(초), k는 도체·절연 재질로 정해지는 계수야.',
          '√(I² t) = I × √t = ' + n(I) + ' × ' + n(Math.sqrt(t)) + ' = ' + n(I * Math.sqrt(t), 1) + '.',
          n(I * Math.sqrt(t), 1) + ' ÷ ' + k + ' ≈ ' + mm(ans) + '. 실제로는 이 값 이상의 규격을 골라.',
        ],
        check: '(k × S)² = I² × t가 되어야 해: (' + k + ' × ' + n(ans, 2) + ')² ≈ ' + n(I) + '² × ' + n(t) + '.',
        traps: ['제곱근은 I²t 전체에 씌워. 결국 I × √t야.', '이 계산식은 차단시간이 5초 이하일 때만 써.'],
      };
    },
  });

  // ═════════ 8. 보호도체: 선도체와 재질이 다른 경우 (표 142.3-1) ═════════
  Q('cd1-pe-diff', '142.3.2의 1 가, 표 142.3-1', '보호도체의 최소 단면적은 “나”에 따라 계산하거나 표 142.3-1에 따라 선정할 수 있다');
  Q('cd1-pe-diff/k1', '142.3.2의 1 가, 표 142.3-1', '선도체에 대한 k값');
  T({
    id: 'cd1-pe-diff',
    concept: 'cd-pe',
    gen(r) {
      const S = r.pick([10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240]);
      const k1 = r.pick([115, 143]);
      const k2 = r.pick([52, 76, 95, 159]);
      const base = S <= 16 ? S : S <= 35 ? 16 : S / 2;
      const ans = (k1 / k2) * base;
      const mm = (v) => q(v, '㎟', 1);
      const dis = [];
      dis.push({ v: base, why: '재질이 같을 때의 값(' + n(base) + ' ㎟)에서 멈췄어. 재질이 다르면 k₁/k₂를 곱해야 해.' });
      dis.push({ v: (k2 / k1) * base, why: 'k값의 비를 거꾸로 곱했어. (선도체 k₁) ÷ (보호도체 k₂)야.' });
      if (base !== S) dis.push({ v: (k1 / k2) * S, why: '선도체 단면적을 그대로 곱했어. S가 ' + n(S) + ' ㎟인 구간에서는 ' + n(base) + ' ㎟를 먼저 정해야 해.' });
      if (base !== 16) dis.push({ v: (k1 / k2) * 16, why: '16 ㎟는 선도체가 16 초과 35 이하일 때의 값이야. 이 문제의 구간이 아니야.' });
      if (base !== S / 2) dis.push({ v: (k1 / k2) * (S / 2), why: 'S/2는 선도체가 35 ㎟를 넘을 때만 써.' });
      dis.push({ v: base * 2, why: 'k값 비 대신 2배를 했어. k₁ ÷ k₂를 곱해야 해.' });
      return {
        params: { S, k1, k2 },
        text: '선도체 단면적이 ' + q(S, '㎟') + '이고, 보호도체의 재질이 선도체와 달라. 선도체의 k₁ = ' + k1 + ', 보호도체의 k₂ = ' + k2 + '일 때, 표 142.3-1로 정하는 보호도체의 최소 단면적은 약 몇 ㎟야? (계산값)',
        formula: '재질이 다를 때: (k₁/k₂) × (S ≤ 16이면 S,  16 < S ≤ 35면 16,  S > 35면 S/2)',
        unit: '㎟',
        decimals: 1,
        answer: ans,
        distractors: dis,
        conclusion: '(' + k1 + ' ÷ ' + k2 + ') × ' + n(base) + ' ≈ ' + mm(ans),
        steps: [
          '1단계: 선도체 S = ' + q(S, '㎟') + '가 어느 구간인지 봐. ' + (S <= 16 ? '16 이하라서 S를 그대로' : S <= 35 ? '16 초과 35 이하라서 16 ㎟를' : '35 초과라서 S/2 = ' + n(base) + ' ㎟를') + ' 써.',
          '2단계: 보호도체 재질이 다르면 k값의 비 k₁/k₂를 곱해. k가 작은(열에 약한) 보호도체는 더 굵어야 하니까.',
          '(' + k1 + ' ÷ ' + k2 + ') × ' + n(base) + ' ≈ ' + mm(ans) + '.',
        ],
        check: k2 < k1 ? '보호도체의 k가 더 작으니까 결과가 ' + n(base) + ' ㎟보다 커져야 맞아.' : '보호도체의 k가 더 크니까 결과가 ' + n(base) + ' ㎟보다 작아져야 맞아.',
        traps: ['곱하는 비는 "선도체 k ÷ 보호도체 k"야.', '구간 나누기(16, 35)를 먼저 하고 비를 곱해.'],
      };
    },
  });

  // ═════════ 9. 가공전선: 최대 장력과 합성하중 ═════════
  Q('cd1-wire-tension', '332.4', '안전율이 경동선 또는 내열 동합금선은 2.2 이상, 그 밖의 전선은 2.5 이상');
  const WIRES = [
    { name: '경동선', key: 'cu', sf: 2.2, pool: [11, 22, 33, 44, 55, 66] },
    { name: '내열 동합금선', key: 'cu-alloy', sf: 2.2, pool: [11, 22, 33, 44, 55, 66] },
    { name: '강심 알루미늄 연선(ACSR)', key: 'acsr', sf: 2.5, pool: [15, 20, 30, 35, 45, 55] },
    { name: '알루미늄 합금선', key: 'al', sf: 2.5, pool: [15, 20, 30, 35, 45, 55] },
  ];
  T({
    id: 'cd1-wire-tension',
    concept: 'cd-wire',
    gen(r) {
      const w = r.pick(WIRES);
      const B = r.pick(w.pool);
      const ans = B / w.sf;
      const other = w.sf === 2.2 ? 2.5 : 2.2;
      const kn = (v) => q(v, 'kN', 2);
      return {
        params: { B, key: w.key },
        text: '고압 가공전선(케이블 아님)으로 인장강도 ' + q(B, 'kN') + '인 ' + w.name + '을 써. 안전율 규정을 지키려면 전선에 걸리는 최대 장력은 몇 kN 이하여야 해?',
        formula: '최대 장력 = 인장강도 ÷ 안전율  (경동선·내열 동합금선 2.2, 그 밖 2.5)',
        unit: 'kN',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: B / other, why: '안전율 ' + n(other) + '를 썼어. ' + w.name + '의 안전율은 ' + n(w.sf) + ' 이상이야.' },
          { v: B * w.sf, why: '안전율을 곱했어. 걸리는 힘은 끊어지는 힘보다 작아야 하니까 나눠야 해.' },
          { v: B / 2, why: '2는 지지물 기초의 안전율이야. 전선은 ' + n(w.sf) + '로 나눠.' },
          { v: B / 1.5, why: '1.5는 전선의 안전율이 아니야. ' + n(w.sf) + '로 나눠.' },
          { v: B, why: '인장강도를 그대로 쓰면 여유가 없어. 안전율로 나눠야 해.' },
        ],
        conclusion: n(B) + ' ÷ ' + n(w.sf) + ' = ' + kn(ans),
        steps: [
          '안전율 = 인장강도(끊어지는 힘) ÷ 실제 걸리는 장력. 그러니까 장력 한도 = 인장강도 ÷ 안전율이야.',
          w.name + '은 ' + (w.sf === 2.2 ? '경동선·내열 동합금선에 해당해서 2.2 이상' : '경동선·내열 동합금선이 아니라서 2.5 이상') + '이야.',
          n(B) + ' ÷ ' + n(w.sf) + ' = ' + kn(ans) + '.',
        ],
        check: n(B) + ' ÷ ' + n(ans, 4) + ' ≈ ' + n(w.sf) + '로 안전율과 같아.',
        traps: ['경동선이 2.2로 더 낮고 그 밖의 전선이 2.5야.', '장력 한도는 인장강도를 안전율로 "나눈" 값이야.'],
      };
    },
  });

  Q('cd1-wire-load', '332.4 가', '그 지방의 평균온도에서 전선의 중량과 그 전선의 수직 투영면적 1 ㎡ 에 대하여 745 Pa 의 수평풍압과의 합성하중');
  Q('cd1-wire-load/min', '332.4 가', '그 지방의 최저온도에서 전선의 중량과 그 전선의 수직 투영면적 1 ㎡ 에 대하여 372 Pa 의 수평풍압과의 합성하중');
  T({
    id: 'cd1-wire-load',
    concept: 'cd-wire',
    gen(r) {
      const temp = r.pick(['avg', 'min']);
      const P = temp === 'avg' ? 745 : 372;
      const other = temp === 'avg' ? 372 : 745;
      const d = r.pick([8, 10, 12, 14, 16, 18, 20]);
      const w = r.pick([4, 5, 6, 8, 10, 12, 15]);
      const Fw = (P * d) / 1000;
      const ans = Math.sqrt(w * w + Fw * Fw);
      const nm = (v) => q(v, 'N', 2);
      const Fo = (other * d) / 1000;
      return {
        params: { d, w, temp },
        text: '빙설이 많은 지방이 아닌 곳의 고압 가공전선이야. 전선의 바깥지름은 ' + q(d, 'mm') + ', 1 m당 무게는 ' + q(w, 'N') + '이야. 그 지방의 ' + (temp === 'avg' ? '평균온도' : '최저온도') + ' 조건에서 전선 1 m에 걸리는 합성하중은 약 몇 N이야?',
        formula: '합성하중 = √(무게² + 풍압하중²),  풍압하중 = P × 지름(m) × 1 m  (평균온도 745 Pa, 최저온도 372 Pa)',
        unit: 'N',
        decimals: 2,
        answer: ans,
        distractors: [
          { v: w + Fw, why: '무게와 풍압하중을 그냥 더했어. 무게는 아래로, 바람은 옆으로 작용해서 직각이니까 제곱해서 더한 뒤 제곱근이야.' },
          { v: Math.sqrt(w * w + Fo * Fo), why: n(other) + ' Pa를 썼어. ' + (temp === 'avg' ? '평균온도' : '최저온도') + ' 조건은 ' + n(P) + ' Pa야.' },
          { v: Fw, why: '풍압하중만 구했어. 전선의 무게와 합성해야 해.' },
          { v: w, why: '전선 무게만 썼어. 바람이 옆에서 미는 힘도 합쳐야 해.' },
          { v: Math.sqrt(w * w + (Fw / 2) * (Fw / 2)), why: '지름 대신 반지름을 썼어. 바람이 닿는 면의 폭은 지름이야.' },
        ],
        conclusion: '√(' + n(w) + '² + ' + n(Fw, 3) + '²) ≈ ' + nm(ans),
        steps: [
          '바람이 닿는 면적(1 m 길이) = 지름 × 1 m = ' + n(d) + ' mm → ' + n(d / 1000, 3) + ' ㎡.',
          (temp === 'avg' ? '평균온도' : '최저온도') + ' 조건의 수평풍압은 ' + n(P) + ' Pa(= N/㎡)라서 풍압하중 = ' + n(P) + ' × ' + n(d / 1000, 3) + ' = ' + n(Fw, 3) + ' N.',
          '무게(아래 방향)와 바람(옆 방향)은 직각이니까 √(' + n(w) + '² + ' + n(Fw, 3) + '²) ≈ ' + nm(ans) + '.',
        ],
        check: '합성하중은 두 힘 중 큰 것보다 크고, 둘의 합(' + n(w + Fw, 2) + ' N)보다 작아야 해.',
        traps: ['평균온도 745 Pa, 최저온도 372 Pa.', '지름의 mm를 m로 바꿔야 해(÷ 1000).'],
      };
    },
  });

  // ═════════ 10. 풍압하중: 지방·계절을 골라 전선 1경간의 힘 ═════════
  Q('cd1-wind-span/b', '331.6의 1 나', '빙설이 부착된 상태에서 수직 투영면적 372 Pa(다도체를 구성하는 전선은 333 Pa)');
  Q('cd1-wind-span/c', '331.6의 1 다', '병종 풍압하중 “가”풍압의 2분의 1을 기초로 하여 계산한 것');
  Q('cd1-wind-span/hot', '331.6의 3 나', '빙설이 많은 지방(“다”의 지방은 제외한다)에서는 고온계절에는 갑종 풍압하중, 저온계절에는 을종 풍압 하중');
  Q('cd1-wind-span/a', '331.6의 3 가', '빙설이 많은 지방 이외의 지방에서는 고온계절에는 갑종 풍압하중, 저온계절에는 병종 풍압하중');
  const WCASE = [
    { key: 'snow-hot', region: '빙설이 많은 지방(해안지방 등 저온계절에 최대풍압이 생기는 곳은 아님)', season: '고온계절', type: 'a' },
    { key: 'snow-cold', region: '빙설이 많은 지방(해안지방 등 저온계절에 최대풍압이 생기는 곳은 아님)', season: '저온계절', type: 'b' },
    { key: 'plain-hot', region: '빙설이 많은 지방이 아닌 곳', season: '고온계절', type: 'a' },
    { key: 'plain-cold', region: '빙설이 많은 지방이 아닌 곳', season: '저온계절', type: 'c' },
  ];
  const WNAME = { a: '갑종', b: '을종', c: '병종' };
  T({
    id: 'cd1-wind-span',
    concept: 'cd-wind',
    gen(r) {
      const c = r.pick(WCASE);
      const d = r.pick([8, 10, 12, 14, 16, 18, 20]);
      const S = r.pick([50, 80, 100, 150, 200, 250]);
      const load = (type) => (type === 'a' ? (745 * d * S) / 1000 : type === 'b' ? (372 * (d + 12) * S) / 1000 : (745 * d * S) / 2000);
      const ans = load(c.type);
      const N = (v) => q(v, 'N', 1);
      const dis = [];
      ['a', 'b', 'c'].filter((t) => t !== c.type).forEach((t) => dis.push({ v: load(t), why: WNAME[t] + ' 풍압하중으로 계산했어. ' + c.region + '의 ' + c.season + '에는 ' + WNAME[c.type] + '이야.' }));
      if (c.type === 'b') {
        dis.push({ v: (372 * d * S) / 1000, why: '빙설 두께를 지름에 더하지 않았어. 6 mm 얼음이 둘레에 붙으면 지름이 12 mm 커져.' });
        dis.push({ v: (372 * (d + 6) * S) / 1000, why: '지름에 6 mm만 더했어. 얼음은 위아래(양쪽)에 6 mm씩 붙으니까 12 mm를 더해.' });
        dis.push({ v: (745 * (d + 12) * S) / 1000, why: '을종의 전선 풍압은 372 Pa야. 745 Pa가 아니야.' });
      } else {
        dis.push({ v: (745 * (d + 12) * S) / 1000, why: '빙설 두께를 더했어. 얼음이 붙은 것으로 보는 건 을종 풍압하중뿐이야.' });
        dis.push({ v: (666 * d * S) / 1000, why: '666 Pa는 다도체 전선의 갑종 풍압이야. 이 전선은 단도체야.' });
      }
      const dia = c.type === 'b' ? d + 12 : d;
      const P = c.type === 'a' ? '745' : c.type === 'b' ? '372' : '745 ÷ 2';
      return {
        params: { d, S, key: c.key },
        text: c.region + '의 ' + c.season + '이야(인가가 많이 이웃 연결된 장소는 아님). 바깥지름 ' + q(d, 'mm') + '인 단도체 전선 1가닥이 경간 ' + q(S, 'm') + '에 걸쳐 있을 때, 전선로와 직각 방향으로 이 전선이 받는 풍압하중은 몇 N이야?',
        formula: '풍압하중 = 풍압(Pa) × 투영면적(지름 × 길이).  갑종 745 Pa, 을종 372 Pa(빙설 6 mm 포함), 병종 = 갑종 × 1/2',
        unit: 'N',
        decimals: 1,
        answer: ans,
        distractors: dis,
        conclusion: WNAME[c.type] + ': ' + P + ' × ' + n(dia / 1000, 3) + ' × ' + n(S) + ' = ' + N(ans),
        steps: [
          '1단계(종류 고르기): ' + c.region + '의 ' + c.season + '에는 ' + WNAME[c.type] + ' 풍압하중을 써.',
          '2단계(지름): ' + (c.type === 'b' ? '을종은 전선 주위에 두께 6 mm 빙설이 붙은 상태라서 지름 = ' + n(d) + ' + 6 × 2 = ' + n(dia) + ' mm.' : '얼음이 없으니까 지름 ' + n(d) + ' mm 그대로야.'),
          '3단계: 면적 = 지름 × 길이 = ' + n(dia / 1000, 3) + ' m × ' + n(S) + ' m = ' + n((dia * S) / 1000, 3) + ' ㎡.',
          P + ' Pa × ' + n((dia * S) / 1000, 3) + ' ㎡ = ' + N(ans) + '.',
        ],
        check: N(ans) + ' ÷ ' + n((dia * S) / 1000, 3) + ' ㎡ ≈ ' + n(c.type === 'a' ? 745 : c.type === 'b' ? 372 : 372.5, 1) + ' Pa.',
        traps: ['을종은 빙설 때문에 지름이 12 mm 커져.', '빙설이 많은 지방은 저온계절에 을종, 그 밖의 지방은 저온계절에 병종이야.'],
      };
    },
  });

  // ═════════ 11. 지지물 간 거리: 지지물 개수·줄여야 하는 길이 ═════════
  Q('cd1-span/hv', '332.9, 표 332.9-1', '목주·A종 철주 또는 A종 철근 콘크리트주 150 m B종 철주 또는 B종 철근 콘크리트주 250 m 철 탑 600 m');
  Q('cd1-span/sec', '332.10 다, 표 332.10-1', '목주·A종 철주 또는 A종 철근 콘크리트주 100 m B종 철주 또는 B종 철근 콘크리트주 150 m 철탑 400 m');
  const POLE = {
    a: { name: '목주·A종 지지물', hv: 150, sec: 100 },
    b: { name: 'B종 지지물', hv: 250, sec: 150 },
    t: { name: '철탑', hv: 600, sec: 400 },
  };
  T({
    id: 'cd1-span-count',
    concept: 'cd-span',
    gen(r) {
      const kind = r.pick(['a', 'b', 't']);
      const sec = r.chance(0.5);
      const p = POLE[kind];
      const max = sec ? p.sec : p.hv;
      const L = r.int(4, 16) * (kind === 't' ? 250 : 100) + r.pick([0, 20, 50]);
      const spans = Math.ceil(L / max - 1e-9);
      const ans = spans + 1;
      const dis = [];
      const add = (v, why) => v > 1 && dis.push({ v, why });
      add(spans, '경간 수(구간 수)를 답했어. 지지물은 양 끝에 다 있으니까 구간 수보다 1개 많아.');
      add(Math.ceil(L / (sec ? p.hv : p.sec) - 1e-9) + 1, (sec ? '일반 구간의 상한(' + p.hv + ' m)으로 계산했어. 보안공사 구간은 ' + p.sec + ' m야.' : '보안공사의 상한(' + p.sec + ' m)으로 계산했어. 일반 구간은 ' + p.hv + ' m야.'));
      add(Math.floor(L / max) + 1, '나눈 값을 내림했어. 구간 수는 올림해야 모든 구간이 상한 이하가 돼.');
      add(spans + 2, '필요한 최소 개수보다 1개 많아.');
      add(spans - 1, '지지물이 모자라서 어떤 구간은 상한을 넘어.');
      add(spans + 3, '필요한 최소 개수보다 많아.');
      return {
        params: { L, kind, sec },
        text: '고압 가공전선로를 직선으로 ' + q(L, 'm') + ' 건설해(양 끝 지점에도 지지물을 세우고, 전선 굵기에 따른 완화 규정은 적용하지 않아). 전 구간이 ' + (sec ? '고압 보안공사 대상' : '일반(보안공사 대상 아님)') + '이고 지지물은 모두 ' + p.name + '일 때, 지지물은 최소 몇 기 필요해?',
        formula: '구간 수 = ⌈전체 길이 ÷ 최대 경간⌉,  지지물 수 = 구간 수 + 1',
        unit: '기',
        decimals: 0,
        answer: ans,
        distractors: dis,
        conclusion: n(L) + ' ÷ ' + max + ' = ' + n(L / max, 2) + ' → ' + spans + '구간 → 지지물 ' + q(ans, '기'),
        steps: [
          '먼저 최대 경간을 골라: ' + (sec ? '고압 보안공사' : '고압 일반') + '의 ' + p.name + '은 ' + max + ' m야.',
          '구간 수: ' + n(L) + ' ÷ ' + max + ' = ' + n(L / max, 2) + ' → 올림해서 ' + spans + '구간.',
          '양 끝에도 지지물이 있으니까 지지물 수 = ' + spans + ' + 1 = ' + q(ans, '기') + '.',
        ],
        check: n(L) + ' ÷ ' + spans + ' ≈ ' + n(L / spans, 1) + ' m로 상한 ' + max + ' m 이하야.',
        traps: ['나눈 값은 올림이야.', '지지물 수 = 구간 수 + 1 (울타리 말뚝 세기와 같아).'],
      };
    },
  });

  T({
    id: 'cd1-span-cut',
    concept: 'cd-span',
    gen(r) {
      const kind = r.pick(['a', 'b', 't']);
      const p = POLE[kind];
      const step = kind === 't' ? 20 : 10;
      const L = p.sec + step * r.int(1, (p.hv - p.sec) / step);
      const ans = L - p.sec;
      const m = (v) => q(v, 'm', 0);
      const dis = [];
      const add = (v, why) => v > 0 && dis.push({ v, why });
      add(p.hv - p.sec, '일반 상한과 보안공사 상한의 차이를 답했어. 지금 경간(' + L + ' m)에서 줄여야 하는 길이를 물었어.');
      add(p.hv - L, '일반 상한까지 남은 길이야. 보안공사 상한(' + p.sec + ' m)까지 줄여야 해.');
      add(p.sec, '보안공사의 상한 자체야. 줄여야 하는 길이는 지금 경간에서 이 값을 뺀 거야.');
      Object.keys(POLE).filter((k) => k !== kind).forEach((k) => add(L - POLE[k].sec, POLE[k].name + '의 상한(' + POLE[k].sec + ' m)을 썼어. 이 문제는 ' + p.name + '이라 ' + p.sec + ' m야.'));
      add(ans + step, '필요한 것보다 더 많이 줄였어. 상한까지만 줄이면 돼.');
      add(ans * 2, '줄이는 길이를 2배로 했어. 지금 경간에서 보안공사 상한을 한 번만 빼.');
      return {
        params: { L, kind },
        text: '고압 가공전선로의 지지물이 ' + p.name + '이고 지지물 간 거리가 ' + q(L, 'm') + '인 구간이 있어. 이 구간을 고압 보안공사로 바꿔야 한다면, 지지물 간 거리를 최소 몇 m 줄여야 해? (전선 굵기에 따른 완화 규정은 적용하지 않아)',
        formula: '고압 일반: 150 / 250 / 600 m,  고압 보안공사: 100 / 150 / 400 m (목주·A종 / B종 / 철탑)',
        unit: 'm',
        decimals: 0,
        answer: ans,
        distractors: dis,
        conclusion: n(L) + ' − ' + p.sec + ' = ' + m(ans),
        steps: [
          '보안공사는 더 안전하게 시설하는 방법이라 지지물 간 거리 상한이 짧아져.',
          p.name + '의 고압 보안공사 상한은 ' + p.sec + ' m야(일반은 ' + p.hv + ' m).',
          '지금 ' + n(L) + ' m에서 ' + p.sec + ' m까지 줄여야 하니까 ' + n(L) + ' − ' + p.sec + ' = ' + m(ans) + '.',
        ],
        check: n(L) + ' − ' + n(ans) + ' = ' + p.sec + ' m로 보안공사 상한과 같아.',
        traps: ['보안공사: 100 · 150 · 400 m.', '"상한이 얼마"가 아니라 "몇 m 줄이나"를 묻는지 끝까지 읽어.'],
      };
    },
  });

  // ═════════ 12. 지지선 소선 가닥 수 ═════════
  Q('cd1-guy-strands/sf', '331.11의 3 가', '지지선의 안전율은 2.5(제6에 의하여 시설하는 지지선은 1.5) 이상일 것');
  Q('cd1-guy-strands/n', '331.11의 3 나 (1)', '소선(素線) 3가닥 이상의 연선일 것');
  T({
    id: 'cd1-guy-strands',
    concept: 'cd-support',
    gen(r) {
      const [a, h, c] = r.pick([[6, 8, 10], [5, 12, 13], [8, 6, 10], [9, 12, 15], [12, 9, 15]]); // 부착 높이 6 m 이상(가공전선 높이에 맞게)
      const P = r.pick([6, 8, 9, 10, 12, 15, 18, 20, 24]);
      const B = r.pick([2.5, 3, 4, 5, 6]);
      const Tg = (P * c) / a;
      const need = (x) => Math.max(3, Math.ceil(x / B - 1e-9));
      const ans = need(2.5 * Tg);
      if (Tg < 4.31) return null;
      const dis = [];
      const add = (v, why) => dis.push({ v, why });
      add(need(Tg), '안전율 2.5를 곱하지 않았어.');
      add(need(2.5 * P), '전선의 수평장력을 지지선 장력으로 그대로 썼어. 비스듬한 지지선에는 더 큰 장력(수평장력 × 빗변 ÷ 밑변)이 걸려.');
      add(need((2.5 * P * c) / h), '밑변과 높이를 바꿔 썼어. 수평 성분은 "밑변 ÷ 빗변"이야.');
      add(need(2.2 * Tg), '안전율 2.2(경동선 가공전선)를 썼어. 지지선은 2.5야.');
      add(need(1.5 * Tg), '1.5는 특정한 지지선(제6)의 특례 안전율이야. 일반 지지선은 2.5야.');
      add(Math.max(3, Math.floor((2.5 * Tg) / B)), '가닥 수를 내림했어. 모자라면 안 되니까 올림해야 해.');
      add(ans + 1, '필요한 최소 가닥보다 하나 많아.');
      add(ans + 2, '필요한 최소 가닥보다 많아.');
      add(ans + 3, '필요한 최소 가닥보다 많아.');
      return {
        params: { P, a, h, B },
        text: '전주에서 전선의 수평장력 ' + q(P, 'kN') + '을 지지선으로 버티려고 해. 지지선은 전선과 같은 높이(지표상 ' + q(h, 'm') + ')에 붙이고, 전주 밑동에서 ' + q(a, 'm') + ' 떨어진 땅에 고정해. 소선 1가닥의 인장하중이 ' + q(B, 'kN') + '일 때 소선은 최소 몇 가닥이어야 해? (일반 지지선, 꼬임에 의한 강도 감소는 무시)',
        formula: '지지선 장력 T = P × √(a² + h²) ÷ a,  가닥 수 n ≥ 2.5 × T ÷ (소선 인장하중),  최소 3가닥',
        unit: '가닥',
        decimals: 0,
        answer: ans,
        distractors: dis,
        conclusion: 'n ≥ 2.5 × ' + n(Tg, 2) + ' ÷ ' + n(B) + ' = ' + n((2.5 * Tg) / B, 2) + ' → ' + q(ans, '가닥'),
        steps: [
          '1단계: 지지선 길이(빗변) = √(' + a + '² + ' + h + '²) = ' + c + ' m.',
          '2단계: 지지선 장력의 수평 성분이 전선 장력과 같아야 해. T × ' + a + '/' + c + ' = ' + n(P) + ' → T = ' + n(Tg, 2) + ' kN.',
          '3단계: 안전율 2.5 이상이라서 ' + n(2.5 * Tg, 2) + ' kN을 버텨야 해. ÷ ' + n(B) + ' kN = ' + n((2.5 * Tg) / B, 2) + ' → 올림.',
          '연선은 최소 3가닥이니까 답은 ' + q(ans, '가닥') + '.',
        ],
        check: ans + '가닥 × ' + n(B) + ' kN = ' + n(ans * B, 2) + ' kN ≥ ' + n(2.5 * Tg, 2) + ' kN.',
        traps: ['지지선 안전율은 2.5야.', '가닥 수는 올림이고, 3가닥보다 적을 수 없어.'],
      };
    },
  });

  // ═════════ 이론형 ═════════
  const S = G.defineStatic;
  const st = (o) => S(Object.assign({ answer: 0 }, o));
  st({
    id: 'st-cd1-pe-ban',
    concepts: ['cd-pe'],
    src: { clause: '142.3.2의 2 다', quote: '다음과 같은 금속부분은 보호도체 또는 보호본딩도체로 사용해서는 안 된다' },
    text: '다음 중 보호도체로 사용해서는 안 되는 것은?',
    choices: [
      { label: '금속 수도관', why: '정답이야. 금속 수도관은 보호도체나 보호본딩도체로 쓰면 안 돼.' },
      { label: '다심케이블의 도체', why: '다심케이블의 도체는 보호도체로 쓸 수 있는 종류야.' },
      { label: '고정된 절연도체', why: '고정된 절연도체 또는 나도체는 보호도체로 쓸 수 있어.' },
      { label: '충전도체와 같은 트렁킹에 수납된 절연도체', why: '충전도체와 같은 트렁킹에 수납된 절연도체나 나도체는 보호도체로 쓸 수 있어.' },
    ],
    formula: '보호도체 금지: 금속 수도관, 인화성 물질을 담은 금속관, 상시 기계적 응력을 받는 구조물, 가요 금속전선관, 지지선, 케이블트레이 등',
    conclusion: '금속 수도관은 보호도체로 쓸 수 없어.',
    steps: ['보호도체는 고장전류를 확실히 흘려야 하는 길이야.', '수도관은 중간에 부품이 바뀌거나 끊길 수 있어서 보호도체로 쓰면 안 돼.', '케이블 도체나 고정 설치한 도체는 쓸 수 있어.'],
    check: '"접지극"으로 쓸 수 있는 조건(수도관 3 Ω 이하)과 "보호도체" 사용 금지는 다른 이야기야.',
    traps: ['수도관은 조건을 지키면 접지극은 되지만 보호도체는 안 돼.'],
  });
  st({
    id: 'st-cd1-pen',
    concepts: ['cd-pe'],
    src: { clause: '142.3.4의 2', quote: '겸용도체는 고정된 전기설비에서만 사용할 수 있으며' },
    text: '중성선과 보호도체를 겸하는 겸용도체(PEN)에 대한 설명으로 옳은 것은?',
    choices: [
      { label: '고정된 전기설비에서만 사용할 수 있다', why: '정답이야. 겸용도체는 고정된 전기설비에서만 쓸 수 있어.' },
      { label: '전기설비의 부하 측에 시설해야 한다', why: '반대야. 중성선과 보호도체의 겸용도체는 전기설비의 부하 측으로 시설하면 안 돼.' },
      { label: '단면적은 구리 2.5 ㎟ 이상이면 된다', why: '겸용도체는 구리 10 ㎟ 또는 알루미늄 16 ㎟ 이상이어야 해.' },
      { label: '폭발성 분위기 장소에서 우선 사용한다', why: '폭발성 분위기 장소는 보호도체를 전용으로 해야 해. 겸용하면 안 돼.' },
    ],
    formula: '겸용도체: 고정설비만, 구리 10 ㎟ / 알루미늄 16 ㎟ 이상, 부하 측 시설 금지, 폭발성 분위기는 전용',
    conclusion: '겸용도체는 고정된 전기설비에서만 써.',
    steps: ['겸용도체는 끊어지면 보호 기능까지 사라져서 조건이 엄격해.', '움직이지 않는 고정 설비에서만 쓰고, 단면적도 구리 10 ㎟ 이상이어야 해.'],
    check: '"고정 · 10 · 16" 세 가지를 묶어서 기억해.',
    traps: ['일반 보호도체의 최소 굵기(2.5, 4 ㎟)와 겸용도체(10 ㎟)를 섞지 마.'],
  });
  st({
    id: 'st-cd1-pe-rule',
    concepts: ['cd-pe'],
    src: { clause: '142.3.2의 4', quote: '보호도체에는 어떠한 개폐장치를 연결해서는 안 된다' },
    text: '보호도체의 시설에 대한 설명으로 옳은 것은?',
    choices: [
      { label: '보호도체에는 개폐장치를 연결해서는 안 된다', why: '정답이야. 보호도체에는 어떠한 개폐장치도 연결하면 안 돼(시험용 분리 접속점은 가능).' },
      { label: '접속부는 납땜으로 접속하는 것이 원칙이다', why: '보호도체의 접속부는 납땜(soldering)으로 접속하면 안 돼.' },
      { label: '접지 감시장치의 코일은 보호도체 경로에 직렬로 넣는다', why: '전기적 감시 전용장치는 보호도체 경로에 직렬로 접속하면 안 돼.' },
      { label: '접속 나사는 기기 고정용과 겸해도 된다', why: '보호도체를 접속하는 나사는 다른 목적으로 겸용하면 안 돼.' },
    ],
    formula: '보호도체: 개폐장치 금지, 납땜 접속 금지, 감시장치 직렬 금지, 접속 나사 겸용 금지',
    conclusion: '보호도체에는 개폐장치를 연결하지 않아.',
    steps: ['보호도체는 언제나 끊어짐 없이 이어져 있어야 해.', '스위치가 있으면 끊길 수 있으니까 개폐장치를 달지 않아.'],
    check: '"보호의 길은 끊지 않는다"로 정리해.',
    traps: ['시험 목적으로 공구를 써서 분리하는 접속점은 만들 수 있어.'],
  });
  st({
    id: 'st-cd1-earth-lps',
    concepts: ['cd-pe'],
    src: { clause: '142.3.1의 1 나', quote: '접지도체에 피뢰시스템이 접속되는 경우, 접지도체의 단면적은 구리 16 ㎟ 또는 철 50 ㎟ 이상으로 하여야 한다' },
    text: '접지도체에 피뢰시스템이 접속될 때, 구리 접지도체의 단면적은 몇 ㎟ 이상이어야 해?',
    choices: [
      { label: '16 ㎟', why: '정답이야. 피뢰시스템이 접속되면 구리 16 ㎟ 또는 철 50 ㎟ 이상이야.' },
      { label: '6 ㎟', why: '6 ㎟는 피뢰시스템이 접속되지 않은 저압의 구리 접지도체 최소 굵기야.' },
      { label: '10 ㎟', why: '10 ㎟는 이동용 고압·중성점 접지도체 등에 나오는 값이야.' },
      { label: '50 ㎟', why: '50 ㎟는 철 도체를 쓸 때의 값이야. 구리는 16 ㎟야.' },
    ],
    formula: '피뢰시스템 접속 접지도체: 구리 16 ㎟, 철 50 ㎟ 이상',
    conclusion: '구리는 16 ㎟ 이상이야.',
    steps: ['번개 전류는 크기 때문에 저압이라도 접지도체를 굵게 해.', '구리는 16 ㎟, 철은 저항이 더 커서 50 ㎟ 이상이야.'],
    check: '구리 16 · 철 50.',
    traps: ['저압 일반(6 ㎟)과 피뢰 접속(16 ㎟)을 구분해.'],
  });
  st({
    id: 'st-cd1-ig-measure',
    concepts: ['cd-earth'],
    src: { clause: '142.5의 2', quote: '전로의 1선 지락전류는 실측값에 의한다' },
    text: '변압기 중성점 접지저항 계산에 쓰는 1선 지락전류는 어떻게 정해?',
    choices: [
      { label: '실측값을 쓰되, 실측이 곤란하면 선로정수 등으로 계산한 값을 쓴다', why: '정답이야. 1선 지락전류는 실측값이 원칙이고, 실측이 곤란할 때만 계산값을 써.' },
      { label: '항상 선로정수로 계산한 값만 쓴다', why: '원칙은 실측값이야. 계산값은 실측이 곤란할 때 써.' },
      { label: '변압기의 정격전류를 쓴다', why: '정격전류는 평상시 부하 전류이고 지락전류가 아니야.' },
      { label: '저압측 최대 부하전류를 쓴다', why: '규정은 고압·특고압측 전로의 1선 지락전류를 써.' },
    ],
    formula: '1선 지락전류: 실측 원칙, 곤란하면 선로정수 계산',
    conclusion: '실측값이 원칙이야.',
    steps: ['접지저항 = 150(300, 600) ÷ 1선 지락전류로 정해.', '이 지락전류는 직접 잰 값을 쓰고, 잴 수 없을 때 계산해.'],
    check: '"실측 먼저, 안 되면 계산".',
    traps: ['정격전류나 부하전류와 헷갈리지 마.'],
  });
  st({
    id: 'st-cd1-wind-coast',
    concepts: ['cd-wind'],
    src: { clause: '331.6의 3 다', quote: '저온계절에는 갑종 풍압하중과 을종 풍압하중 중 큰 것' },
    text: '빙설이 많은 지방 중 해안지방처럼 저온계절에 최대풍압이 생기는 지방에서, 저온계절에 적용하는 풍압하중은?',
    choices: [
      { label: '갑종과 을종 중 큰 것', why: '정답이야. 이런 지방의 저온계절에는 갑종과 을종 풍압하중 중 큰 것을 적용해.' },
      { label: '병종', why: '병종은 빙설이 많은 지방이 아닌 곳의 저온계절에 적용해.' },
      { label: '을종과 병종 중 작은 것', why: '이런 기준은 없어. 갑종과 을종 중 큰 것이야.' },
      { label: '갑종과 병종의 평균', why: '평균을 내는 규정은 없어.' },
    ],
    formula: '해안 등 다설 지방: 고온 갑종 / 저온 max(갑종, 을종)',
    conclusion: '갑종과 을종 중 큰 것이야.',
    steps: ['해안처럼 겨울에 바람이 가장 센 곳은 갑종(강풍)도, 을종(얼음 붙은 전선)도 가능성이 있어.', '그래서 둘 중 큰 쪽으로 튼튼하게 설계해.'],
    check: '안전 쪽으로 "큰 것"을 고른다고 기억해.',
    traps: ['빙설 지방 일반(저온 을종)과 해안 빙설 지방(갑·을 중 큰 것)을 구분해.'],
  });
})(globalThis.GISA);
