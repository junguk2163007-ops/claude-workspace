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
      r.shuffle([1, 2, 3, 4, 5]).forEach((v) => add(v, '경계(교류 1 kV, 직류 1.5 kV, 공통 7 kV)에 하나씩 대 보면 이 개수가 나오지 않아.'));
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
    { key: 'mid', mult: 1.25, floor: 10.5, pool: [10, 12, 20, 24, 30, 36, 46, 60], where: '7 kV 초과 60 kV 이하의 전로(중성선 다중접지식이 아님)', quote: '최대사용전압의 1.25배의 전압(10.5 kV 미만으로 되는 경우는 10.5 kV)' },
    { key: 'unearthed', mult: 1.25, floor: 0, pool: [66, 70, 80, 100, 154], where: '60 kV를 초과하는 중성점 비접지식 전로', quote: '최대사용전압 60 kV 초과 중성점 비접지식전로' },
    { key: 'earthed', mult: 1.1, floor: 75, pool: [70, 80, 90, 100, 154, 170], where: '60 kV를 초과하는 중성점 접지식 전로(직접접지식이 아니고 전위 변성기 접지도 아님)', quote: '(75 kV 미만으로 되는 경우에는 75 kV)' },
    { key: 'direct', mult: 0.72, floor: 0, pool: [72.5, 100, 154, 170], where: '60 kV를 초과하는 중성점 직접접지식 전로', quote: '최대사용전압의 0.72배의 전압' },
    { key: 'station', mult: 0.64, floor: 0, pool: [242, 362, 550, 800], where: '170 kV를 초과하는 중성점 직접접지식 전로로서 중성점이 직접 접지된 발전소·변전소 구내의 것', quote: '최대사용전압의 0.64배의 전압' },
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
        conclusion: n(V) + ' × ' + n(row.mult) + ' = ' + kv(raw) + (floored ? ' → 하한 적용 → ' + kv(ans) : ' → ' + kv(ans)),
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
      [0.125, 0.25, 0.5, 1, 2, 4, 8].forEach((v) => dis.push({ v, why: '150·300·600 중 조건에 맞는 수를 고르고, 지락전류로 나누는 것까지 다시 계산해 봐.' }));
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
})(globalThis.GISA);
