// 계산기 가이드: 확장 묶음 em1
(function (G) {
  'use strict';
  const g = G.guide;
  const one = (say, expr) => () => [{ say, expr }];

  g('em1-mag-finite', one('H = I·sinθ/(2πr), sinθ = (l/2)/√((l/2)² + r²)', 'I*((l/2)/sqrt((l/2)^2+r^2))/(2*pi*r)'));
  g('em1-mag-square', one('H = 2√2·NI/(πa)', '2*sqrt(2)*N*I/(pi*a)'));
  g('em1-mag-polygon', (p) => [p.shape === 3 ? { say: 'H = 9I/(2πa)', expr: '9*I/(2*pi*a)' } : { say: 'H = √3·I/(πa)', expr: 'sqrt(3)*I/(pi*a)' }]);
  g('em1-mag-arc', one('H = I/(2a) × θ/360', 'I/(2*a)*th/360'));
  g('em1-mag-axis', one('H = NIa²/(2(a² + x²)^1.5)', 'N*I*a^2/(2*sqrt(a^2+x^2)^3)'));
  g('em1-mag-cylinder', one('H = rI/(2πa²) (cm → ÷100)', '(rr/100)*I/(2*pi*(a/100)^2)'));
  g('em1-mag-two-wires', (p) => [p.same ? { say: '같은 방향 → 빼기', expr: 'abs(I1-I2)/(pi*d)' } : { say: '반대 방향 → 더하기', expr: '(I1+I2)/(pi*d)' }]);
  g('em1-mag-inverse', (p) => [p.mode === 'n' ? { say: 'n = H/I', expr: 'H/I' } : p.mode === 'I' ? { say: 'I = 2aH/N', expr: '2*a*H/N' } : { say: 'N = 2aH/I', expr: '2*a*H/I' }]);
  g('em1-mag-rewind', one('배수 = (나중 감은 수 ÷ 처음 감은 수)²', '(n2/n1)^2'));
  g('em1-mag-pole', (p) => [p.mode === 'F' ? { say: 'F = 6.33×10⁴·m₁m₂/r²', expr: '6.33e4*m1*1e-4*m2*1e-4/d^2' } : { say: 'H = 6.33×10⁴·m/r²', expr: '6.33e4*m1*1e-4/d^2' }]);
  g('em1-mag-biot', one('ΔH = IΔl sinθ/(4πr²) (cm → ÷100)', 'I*(dl/100)*sin(th)/(4*pi*rr^2)'));
  g('em1-mag-rect-flux', one('Φ = 2×10⁻⁷·I·l·ln((a+w)/a), Wb → μWb ×10⁶', '2e-7*I*l*ln((a+w)/a)*1e6'));
})(globalThis.GISA);

(function (G) {
  'use strict';
  const g = G.guide;
  const one = (say, expr) => () => [{ say, expr }];
  g('em1-ef-midpoint', (p) => [p.same ? { say: '같은 부호 → 빼기', expr: '9*abs(Q1-Q2)/(d/2)^2' } : { say: '다른 부호 → 더하기', expr: '9*(Q1+Q2)/(d/2)^2' }]);
  g('em1-ef-zero', one('x = d·√Q₁/(√Q₁ + √Q₂)', 'd*sqrt(Q1)/(sqrt(Q1)+sqrt(Q2))'));
  g('em1-ef-ball', one('E = 9×10⁹·Q·r/a³', '9e9*Q*1e-9*x/a^3'));
  g('em1-ef-flux-cube', (p) => [p.mode === 'face-psi' ? { say: '한 면 = Q/6', expr: 'Q/6' } : p.mode === 'corner' ? { say: '꼭짓점 → Q/8', expr: 'Q/8' } : { say: 'Q/(6ε₀)', expr: 'Q*1e-9/(6*8.855e-12)' }]);
  g('em1-ef-gradient', one('|E| = √((2ax)² + (2by)²)', 'sqrt((2*a*x)^2+(2*b*y)^2)'));
  g('em1-ef-move-work', one('W = 9×10⁹·Q·q·(1/r₂ − 1/r₁), J → mJ', '9e9*Q*1e-6*qq*1e-6*(1/r2-1/r1)*1000'));
  g('em1-ef-electron', one('v = √(2eV/m) → ×10⁶ 단위', 'sqrt(2*1.602e-19*V/9.11e-31)/1e6'));
  g('em1-ef-breakdown', (p) => [p.mode === 'V' ? { say: 'V = E·a, V → kV', expr: 'Eb*1e6*(a/100)/1000' } : { say: 'Q = E·a²/(9×10⁹), C → μC', expr: 'Eb*1e6*(a/100)^2/9e9*1e6' }]);
  g('em1-ef-ring', (p) => [p.mode === 'V' ? { say: 'V = 9Q/√(a² + x²)', expr: '9*Q/sqrt(a^2+x^2)' } : { say: 'E = 9Qx/(a² + x²)^1.5', expr: '9*Q*x/sqrt(a^2+x^2)^3' }]);
  g('em1-ef-shell', (p) => [p.grounded ? { say: '접지: V = 9Q(1/a − 1/b)', expr: '9*Q*(1/a-1/b)' } : { say: '절연: V = 9Q(1/a − 1/b + 1/c)', expr: '9*Q*(1/a-1/b+1/c)' }]);
  g('em1-ef-levitate', one('V = mgd/q', 'm*1e-6*9.8*(d/100)/(qq*1e-9)'));
})(globalThis.GISA);
