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
  g('cd1-pe-calc', () => [{ say: 'S = √(I² × t) ÷ k', expr: 'sqrt(I^2*t)/k' }]);
  g('cd1-pe-diff', (p) => {
    const base = p.S <= 16 ? p.S : p.S <= 35 ? 16 : p.S / 2;
    return [{ say: '(k₁ ÷ k₂) × ' + base + ' ㎟ (구간에 맞는 값)', expr: 'k1/k2*base', vars: { base } }];
  });
  g('cd1-wire-tension', (p) => {
    const sf = p.key === 'cu' || p.key === 'cu-alloy' ? 2.2 : 2.5;
    return [{ say: '최대 장력 = 인장강도 ÷ 안전율 ' + sf, expr: 'B/sf', vars: { sf } }];
  });
  g('cd1-wire-load', (p) => {
    const Pw = p.temp === 'avg' ? 745 : 372;
    return [
      { say: '1 m당 풍압하중 = ' + Pw + ' Pa × 지름(mm ÷ 1000)', expr: 'Pw*d/1000', vars: { Pw } },
      { say: '합성하중 = √(무게² + 풍압하중²)', expr: 'sqrt(w^2+Ans^2)' },
    ];
  });
  g('cd1-wind-span', (p) => {
    if (p.key === 'snow-cold') return [{ say: '을종: 372 × (지름 + 12)/1000 × 경간', expr: '372*(d+12)/1000*S' }];
    if (p.key === 'plain-cold') return [{ say: '병종: 745 ÷ 2 × 지름/1000 × 경간', expr: '745/2*d/1000*S' }];
    return [{ say: '갑종: 745 × 지름/1000 × 경간', expr: '745*d/1000*S' }];
  });
  g('cd1-span-count', (p) => {
    const max = { a: [150, 100], b: [250, 150], t: [600, 400] }[p.kind][p.sec ? 1 : 0];
    const N = Math.ceil(p.L / max - 1e-9);
    return [
      { say: '전체 길이 ÷ 최대 경간 ' + max + ' m (결과를 올림해서 ' + N + '구간)', expr: 'L/max', vars: { max } },
      { say: '지지물 수 = 구간 수 + 1', expr: 'N+1', vars: { N } },
    ];
  });
  g('cd1-span-cut', (p) => [{ say: '지금 경간 − 보안공사 상한', expr: 'L-lim', vars: { lim: { a: 100, b: 150, t: 400 }[p.kind] } }]);
  g('cd1-guy-strands', (p) => {
    const Tg = (p.P * Math.sqrt(p.a * p.a + p.h * p.h)) / p.a;
    const N = Math.max(3, Math.ceil((2.5 * Tg) / p.B - 1e-9));
    return [
      { say: '지지선 장력 = 수평장력 × √(a² + h²) ÷ a', expr: 'P*sqrt(a^2+h^2)/a' },
      { say: '2.5 × 장력 ÷ 소선 1가닥 인장하중 (올림, 최소 3가닥)', expr: '2.5*Ans/B' },
      { say: '올림한 가닥 수 ' + N, expr: 'N', vars: { N } },
    ];
  });
})(globalThis.GISA);
