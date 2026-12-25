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

(function (G) {
  'use strict';
  const g = G.guide;
  const one = (say, expr) => () => [{ say, expr }];
  g('em1-ind-solenoid', one('L = μ₀μrN²S/l → mH', '4e-7*pi*mu*N^2*S*1e-4/(l/100)*1000'));
  g('em1-ind-scale', one('a²b/c', 'a^2*b/c'));
  g('em1-ind-turns-reverse', one('N₂ = N₁√(L₂/L₁)', 'N1*sqrt(L2/L1)'));
  g('em1-ind-coupling', one('k = M/√(L₁L₂)', 'M/sqrt(L1*L2)'));
  g('em1-ind-m-measure', one('M = (La − Lb)/4', '(La-Lb)/4'));
  g('em1-ind-parallel', (p) => [p.aid ? { say: '가동: 분모 −2M', expr: '(L1*L2-M^2)/(L1+L2-2*M)' } : { say: '차동: 분모 +2M', expr: '(L1*L2-M^2)/(L1+L2+2*M)' }]);
  g('em1-ind-mutual-emf', one('e = M·ΔI/Δt', 'M*1e-3*(I2-I1)/(t*1e-3)'));
  g('em1-ind-coax', one('L[mH] = 0.2·ln(b/a)·km', '0.2*ln(b/a)*len'));
  g('em1-ind-internal', one('L[μH] = 0.05·μr·l', '0.05*mu*len'));
  g('em1-ind-sin-emf', one('Em = 2πf·L·Im', '2*pi*f*L*1e-3*Im'));
  g('em1-ind-coupled-energy', (p) => [p.aid ? { say: '자속이 더해짐 → +MI₁I₂', expr: '0.5*L1*I1^2+0.5*L2*I2^2+M*I1*I2' } : { say: '자속 상쇄 → −MI₁I₂', expr: '0.5*L1*I1^2+0.5*L2*I2^2-M*I1*I2' }]);
  g('em1-wave-field-from-power', one('E = √(377·P/(4πr²))', 'sqrt(377*P*1000/(4*pi*(d*1000)^2))'));
  g('em1-wave-er-from-eh', one('εr = (377·H/E)²', '(377*H/E)^2'));
  g('em1-wave-displacement', one('i_d = 2πf·ε₀εr·Em', '2*pi*f*1e6*8.855e-12*er*Em'));
  g('em1-wave-critical', one('f = σ/(2πε₀εr)', 'sig/(2*pi*8.855e-12*er)'));
  g('em1-wave-skin', one('δ = 1/√(πfμ₀σ) → mm', '1/sqrt(pi*f*4e-7*pi*sig)*1000'));
  g('em1-wave-skin-scale', one('1/√(a·b·c)', '1/sqrt(a*b*c)'));
  g('em1-wave-expression', (p) => [p.ask === 'er' ? { say: 'εr = (c·β/ω)²', expr: '(3e8*b/(w*1e8))^2' } : p.ask === 'lam' ? { say: 'λ = 2π/β', expr: '2*pi/b' } : { say: 'f = ω/2π → MHz', expr: 'w*1e8/(2*pi)/1e6' }]);
})(globalThis.GISA);
