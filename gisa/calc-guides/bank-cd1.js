// 계산기 가이드: 확장 묶음 cd1
(function (G) {
  'use strict';
  const g = G.guide;
  const LINE = { le7: [1.5, 0], multi: [0.92, 0], mid: [1.25, 10.5], unearthed: [1.25, 0], earthed: [1.1, 75], direct: [0.72, 0], station: [0.64, 0] };
  const TR = { 'lv-multi': [0.92, 0.5], 'mid-multi': [0.92, 0], mid: [1.25, 10.5], unearthed: [1.25, 0], earthed: [1.1, 75], direct: [0.72, 0], 'direct-arr': [0.72, 0], 'direct-solid': [0.64, 0] };
  const NUM = { none: 150, mid: 300, fast: 600 };

  g('cd1-insul-rev', (p) => [{ say: '최대사용전압 = 시험전압 ÷ 배수 ' + LINE[p.key][0], expr: 'test/mult', vars: { mult: LINE[p.key][0] } }]);
  g('cd1-insul-dc', (p) => {
    const [mult, floor] = LINE[p.key];
    const floored = floor > 0 && p.V * mult < floor;
    return [
      { say: '교류 시험전압 = 최대사용전압 × ' + mult + (floored ? ' (하한 ' + floor + ' kV보다 작으니까 다음 단계에서는 ' + floor + '를 써)' : ''), expr: 'V*mult', vars: { mult } },
      { say: '직류 시험전압 = 교류 시험전압 × 2', expr: floored ? 'floor*2' : 'Ans*2', vars: { floor } },
    ];
  });
  g('cd1-tr-test', (p) => {
    const [mult, floor] = TR[p.key];
    const steps = [{ say: '최대사용전압 × ' + mult + '배 (표 135-1)', expr: 'V*mult', vars: { mult } }];
    if (floor > 0 && p.V * mult < floor) steps.push({ say: '하한 ' + floor + ' kV보다 작으니까 하한값이 시험전압이야', expr: 'floor', vars: { floor } });
    return steps;
  });
  g('cd1-rot-dc', (p) => {
    const mult = p.V <= 7 ? 1.5 : 1.25;
    const floor = p.V <= 7 ? 0.5 : 10.5;
    const floored = p.V * mult < floor;
    return [
      { say: '교류 시험전압 = 최대사용전압 × ' + mult + (floored ? ' (하한 ' + floor + ' kV보다 작으니까 다음 단계에서는 ' + floor + '를 써)' : ''), expr: 'V*mult', vars: { mult } },
      { say: '직류 시험전압 = 교류 시험전압 × 1.6', expr: floored ? 'floor*1.6' : 'Ans*1.6', vars: { floor } },
    ];
  });
  g('cd1-neutral-r', (p) => {
    const N = NUM[p.key];
    const exact = Number.isInteger((N * 100) / p.Ig);
    const steps = [{ say: '접지저항 상한 = ' + N + ' ÷ 1선 지락전류' + (exact ? '' : ' (소수 둘째 자리까지 반올림)'), expr: 'N/Ig', vars: { N } }];
    if (!exact) steps.push({ say: '반올림한 값', expr: 'R2', vars: { R2: Math.round((N / p.Ig) * 100) / 100 } });
    return steps;
  });
  g('cd1-neutral-ig', (p) => {
    const N = NUM[p.key];
    const exact = Number.isInteger((N * 100) / p.R);
    const steps = [{ say: '1선 지락전류 = ' + N + ' ÷ 접지저항' + (exact ? '' : ' (소수 둘째 자리까지 반올림)'), expr: 'N/R', vars: { N } }];
    if (!exact) steps.push({ say: '반올림한 값', expr: 'I2', vars: { I2: Math.round((N / p.R) * 100) / 100 } });
    return steps;
  });
  g('cd1-neutral-ratio', (p) => [{ say: '(바뀐 뒤의 수 ÷ 처음 수) ÷ 지락전류 배수', expr: '(b/a)/k', vars: { a: NUM[p.from], b: NUM[p.to] } }]);
  g('cd1-tov', (p) => [{ say: 'U0 + ' + (p.t <= 5 ? '1,200 V (5초 이하)' : '250 V (5초 초과)'), expr: 'U0+add', vars: { add: p.t <= 5 ? 1200 : 250 } }]);
})(globalThis.GISA);
