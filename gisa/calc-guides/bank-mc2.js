// 계산기 가이드: 확장 묶음 mc2
(function (G) {
  'use strict';
  const g = G.guide;

  // ── 슬립 ──
  g('mc2-slip-poles', (p) => [
    { say: '120f ÷ N 을 눌러. 동기속도는 N보다 크니까 극수는 이 값 바로 아래의 짝수야', expr: '120*f/N' },
    { say: '고른 짝수 극수가 맞는지: 120f ÷ 동기속도 = 극수', expr: '120*f/Ns', vars: { Ns: (120 * p.f) / p.P } },
  ]);
  g('mc2-slip-freq', () => [
    { say: '동기속도 Ns = N ÷ (1 − s)', expr: 'N/(1-s/100)' },
    { say: 'f = Ns × P ÷ 120', expr: 'Ans*P/120' },
  ]);
  g('mc2-slip-rotor-freq', () => [
    { say: '동기속도 Ns = 120f ÷ P', expr: '120*f/P' },
    { say: '슬립 (Ns − N)/Ns 에 f를 곱해', expr: '(Ans-N)/Ans*f' },
  ]);
  g('mc2-slip-rotor-emf', () => [
    { say: '동기속도 Ns = 120f ÷ P', expr: '120*f/P' },
    { say: '슬립 (Ns − N)/Ns 에 E₂를 곱해', expr: '(Ans-N)/Ans*E2' },
  ]);
  g('mc2-slip-rotor-current', () => [{ say: 'I₂ = sE₂ ÷ √(r₂² + (sx₂)²)', expr: 's*E2/sqrt(r2^2+(s*x2)^2)' }]);
  g('mc2-slip-plugging', () => [
    { say: '동기속도 Ns = 120f ÷ P', expr: '120*f/P' },
    { say: '역상 슬립 = (Ns + N) ÷ Ns', expr: '(Ans+N)/Ans' },
  ]);
  g('mc2-slip-change', (p) => [p.mode === 'f' ? { say: '속도는 주파수에 비례: N₁ × f₂ ÷ f₁', expr: 'N1*b/a' } : { say: '속도는 극수에 반비례: N₁ × P₁ ÷ P₂', expr: 'N1*a/b' }]);
  g('mc2-slip-cascade', (p) => [
    p.mode === 'add' ? { say: '직렬 종속: 120f ÷ (P₁ + P₂)', expr: '120*f/(P1+P2)' } : p.mode === 'sub' ? { say: '차동 종속: 120f ÷ (P₁ − P₂)', expr: '120*f/(P1-P2)' } : { say: '병렬 종속: 2 × 120f ÷ (P₁ + P₂)', expr: '240*f/(P1+P2)' },
  ]);

  // ── 동기기 ──
  g('mc2-sync-emf', () => [
    { say: '상전압 E = 4.44 × kw × f × N × Φ', expr: '4.44*kw*f*Nt*phi' },
    { say: 'Y결선 선간전압 = √3 × E', expr: 'sqrt(3)*Ans' },
  ]);
  g('mc2-sync-dist', () => [
    { say: '매극 매상 슬롯 수 q = 슬롯 ÷ (극수 × 3)', expr: 'slots/(3*P)' },
    { say: 'kd = sin30° ÷ (q × sin(30°/q)) — q는 방금 값(Ans)', expr: 'sin(30)/(Ans*sin(30/Ans))' },
  ]);
  g('mc2-sync-pitch', () => [{ say: 'kp = sin(β × 90°), β = 코일 간격/극 간격', expr: 'sin(y/tau*90)' }]);
  g('mc2-sync-harmonic', () => [{ say: '코일 간격 = 극 간격 × (h − 1)/h', expr: 'tau*(h-1)/h' }]);
  g('mc2-sync-circ', () => [{ say: '순환전류 = 기전력 차 ÷ 2Xs', expr: '(E1-E2)/(2*Xs)' }]);
  g('mc2-sync-phase-diff', (p) => [p.mode === 'I' ? { say: 'Is = E × sin(δ/2) ÷ Xs', expr: 'E*sin(d/2)/Xs' } : { say: 'Ps = E² sinδ ÷ 2Xs, W를 kW로 ÷1000', expr: 'E^2*sin(d)/(2*Xs)/1000' }]);
  g('mc2-sync-torque', () => [
    { say: '동기속도 Ns = 120f ÷ P', expr: '120*f/P' },
    { say: 'T = 60 × 출력(W) ÷ (2π × Ns)', expr: 'PkW*1000*60/(2*pi*Ans)' },
  ]);
  g('mc2-sync-torque-v', () => [{ say: '최대 토크는 V × E에 비례: 두 배수를 곱해', expr: 'k*m' }]);
  g('mc2-sync-peripheral', () => [
    { say: '동기속도 Ns = 120f ÷ P', expr: '120*f/P' },
    { say: '주변속도 = π × D × Ns ÷ 60', expr: 'pi*D*Ans/60' },
  ]);
  g('mc2-sync-mg', () => [{ say: 'P₂ = P₁ × f₂ ÷ f₁', expr: 'P1*f2/f1' }]);

  // ── 정류 ──
  g('mc2-rect-current', (p) => [p.type === 'h1' ? { say: '반파: Ed = (√2/π)E, 저항으로 나눠', expr: 'sqrt(2)/pi*E/R' } : { say: '전파: Ed = (2√2/π)E, 저항으로 나눠', expr: '2*sqrt(2)/pi*E/R' }]);
  const REV = {
    h1: ['반파: E = (Ed + e) × π/√2', '(Ed+e)*pi/sqrt(2)'],
    f1: ['단상 전파: E = Ed × π/(2√2)', 'Ed*pi/(2*sqrt(2))'],
    h3: ['3상 반파: E = Ed × 2π/(3√6)', 'Ed*2*pi/(3*sqrt(6))'],
    f3: ['3상 전파: E = Ed × π/(3√2)', 'Ed*pi/(3*sqrt(2))'],
  };
  g('mc2-rect-reverse', (p) => [{ say: REV[p.type][0], expr: REV[p.type][1] }]);
  g('mc2-rect-piv', (p) => [p.type === 'ct' ? { say: '중간탭: PIV = 2√2 × E', expr: '2*sqrt(2)*E' } : { say: 'PIV = √2 × E', expr: 'sqrt(2)*E' }]);
  g('mc2-rect-piv-dc', (p) => [p.type === 'br' ? { say: '브리지: PIV = (π/2) × Ed', expr: 'pi/2*Ed' } : { say: 'PIV = π × Ed', expr: 'pi*Ed' }]);
  g('mc2-rect-ripple-freq', (p) => [{ say: '펄스 수 × 전원 주파수', expr: 'k*f', vars: { k: { h1: 1, f1: 2, h3: 3, f3: 6 }[p.type] } }]);
  g('mc2-rect-ripple', (p) => [p.mode === 'ac' ? { say: '맥동률 = 교류분 ÷ 직류분 × 100', expr: 'b/a*100' } : { say: '교류분 √(Vrms² − Vd²)를 직류분으로 나눠 ×100', expr: 'sqrt(b^2-a^2)/a*100' }]);
  g('mc2-rect-rotary', () => [{ say: 'Ea = Ed × sin(180°/m) ÷ √2', expr: 'Ed*sin(180/m)/sqrt(2)' }]);
})(globalThis.GISA);
