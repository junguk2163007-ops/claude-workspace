// 계산기 가이드: 확장 묶음 pw2
(function (G) {
  'use strict';
  const g = G.guide;
  const one = (say, expr) => () => [{ say, expr }];

  // 서지
  g('pw2-surge-z', one('Z = √(L/C). mH ÷ μF 는 1000을 곱해야 Ω²이 돼', 'sqrt(L/C*1000)'));
  g('pw2-surge-z2', one('Z₂ = Z₁·e_t ÷ (2e − e_t)', 'Z1*et/(2*e-et)'));
  g('pw2-surge-current', one('i = 2e ÷ (Z₁+Z₂), kA를 A로 ×1000', '2*e/(Z1+Z2)*1000'));
  g('pw2-surge-branch', one('분기선 병렬 Z₂ = Z/n 을 넣고 2Z₂e ÷ (Z₁+Z₂)', '2*(Z/k)/(Z1+Z/k)*e'));
  g('pw2-surge-arrester', one('i = (2e − Vₐ) ÷ Z [kA]', '(2*e-Va)/Z'));
  g('pw2-surge-margin', one('여유도 = (BIL − Vₐ) ÷ Vₐ × 100', '(B-Va)/Va*100'));

  // 손실
  g('pw2-loss-rate', one('손실률 = PR ÷ (V²cos²θ) × 100 (W, V 단위)', 'P*1000*R/((V*1000)^2*pf^2)*100'));
  g('pw2-loss-maxp', one('P = kV²cos²θ ÷ R, 마지막에 kW로 ÷1000', 'k/100*(V*1000)^2*pf^2/R/1000'));
  g('pw2-loss-cap', one('P₂ = P₁ × (V₂/V₁)²', 'P1*(V2/V1)^2'));
  g('pw2-loss-area', one('단면적 비 = (cosθ₁ ÷ (k·cosθ₂))²', '(a/(k*b))^2'));
  g('pw2-loss-pfc', one('감소량 = Pℓ × {1 − (a/b)²}', 'Pl*(1-(a/b)^2)'));
  g('pw2-loss-wire', () => [
    { say: '한 선 저항 R = (1/55) × 길이[m] ÷ 단면적', expr: 'len*1000/(55*A)' },
    { say: '손실 3I²R, kW로 ÷1000', expr: '3*I^2*Ans/1000' },
  ]);
  g('pw2-loss-factor', () => [
    { say: '손실계수 H = αF + (1−α)F²', expr: 'al*Fl+(1-al)*Fl^2' },
    { say: '하루 손실량 = H × 최대손실 × 24', expr: 'Ans*Pm*24' },
  ]);
  g('pw2-loss-uniform', (p) => (p.toU ? [{ say: '균등분포 손실 = 말단 집중 ÷ 3', expr: 'X/3' }] : [{ say: '말단 집중 손실 = 균등분포 × 3', expr: 'X*3' }]));

  // 이도
  g('pw2-sag-safety', () => [
    { say: '수평장력 T = 인장하중 ÷ 안전율', expr: 'Tb/sf' },
    { say: 'D = WS² ÷ (8T)', expr: 'W*S^2/(8*Ans)' },
  ]);
  g('pw2-sag-wind', () => [
    { say: '합성하중 √((전선+빙설)² + 풍압²)', expr: 'sqrt((Wc+Wi)^2+Ww^2)' },
    { say: 'D = WS² ÷ (8T)', expr: 'Ans*S^2/(8*T)' },
  ]);
  g('pw2-sag-height', () => [
    { say: '이도 D = WS² ÷ (8T)', expr: 'W*S^2/(8*T)' },
    { say: '평균 높이 = H − 2D/3', expr: 'H-2*Ans/3' },
  ]);
  g('pw2-sag-ratio', (p) => (p.askT ? [{ say: '장력 배수 = 무게 배수 × 경간 배수²', expr: 'c*a^2' }] : [{ say: '이도 배수 = 무게 배수 × 경간 배수² ÷ 장력 배수', expr: 'c*a^2/b' }]));
  g('pw2-sag-drop', one('D′ = 경간 수 × D', 'k*D'));
  g('pw2-sag-from-len', one('D = √(3S·ΔL ÷ 8)', 'sqrt(3*S*dL/8)'));
})(globalThis.GISA);
