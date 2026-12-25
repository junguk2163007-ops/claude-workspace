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

  // 선로정수
  g('pw2-line-bundle-r', (p) => (p.m === 2 ? [{ say: 'rₑ = √(r·s)', expr: 'sqrt(r*s)' }] : [{ say: 'rₑ = ∛(r·s²)', expr: 'cbrt(r*s^2)' }]));
  g('pw2-line-bundle-l', () => [
    { say: '등가 반지름 rₑ = √(r·s) [cm]', expr: 'sqrt(r*s)' },
    { say: 'L = 0.05/2 + 0.4605 log₁₀(D/rₑ), D는 ×100 해서 cm', expr: '0.05/2+0.4605*log(Dm*100/Ans)' },
  ]);
  g('pw2-line-gmd-arr', (p) => (p.sq ? [{ say: '정사각형: D = ⁶√2 × d', expr: 'd*2^(1/6)' }] : [{ say: '일직선: D = ∛2 × d', expr: 'd*cbrt(2)' }]));
  g('pw2-line-cw', one('Cw = (Cs + k·Cm) × 길이', '(Cs+k*Cm)*len'));
  g('pw2-line-cm', one('Cm = (Cw − Cs) ÷ 3', '(Cw-Cs)/3'));
  g('pw2-line-z0', one('Z₀ = √(Z단락 × Z개방)', 'sqrt(Zs*Zo)'));
  g('pw2-line-d', one('D = r × 10^((L−0.05)/0.4605), cm를 m로 ÷100', 'r*10^((L-0.05)/0.4605)/100'));

  // 송전 전력
  g('pw2-stab-angle', one('δ = sin⁻¹(PX ÷ VsVr)', 'asin(P*X/(Vs*Vr))'));
  g('pw2-stab-2line', one('Pmax = V² ÷ (Xa + XL/회선수 + Xb)', 'V^2/(Xa+XL/m+Xb)'));
  g('pw2-stab-coef', one('P = k·Vr² ÷ l', 'k*Vr^2/len'));
  g('pw2-stab-still', one('V = 5.5 √(0.6l + P/100)', '5.5*sqrt(0.6*len+P/100)'));
  g('pw2-stab-sil', one('P = V² ÷ Z₀', 'V^2/Z0'));

  // 배전
  g('pw2-wires-neutral', (p) => [{ say: '큰 전류에서 작은 전류를 빼', expr: p.P1 > p.P2 ? '(P1-P2)/110' : '(P2-P1)/110' }]);
  g('pw2-wires-broken', () => [
    { say: 'A쪽 저항 R_A = 100² ÷ P', expr: '100^2/Pa' },
    { say: 'V_A = 200 × R_A ÷ (R_A + R_B)', expr: '200*Ans/(Ans+100^2/Pb)' },
  ]);
  g('pw2-wires-perline', (p) => [{ say: '단상 2선 값 × 방식별 배수', expr: ['base*4/3', 'base*2/sqrt(3)', 'base*3/2'][p.m] }]);
  g('pw2-wires-loss', (p) => [{ say: p.same ? '굵기가 같으면 1/2배' : '총 중량이 같으면 3/4배', expr: p.same ? 'Pl/2' : 'Pl*3/4' }]);
  g('pw2-wires-convert', (p) => {
    const f = ['(3/8)', '(3/4)', '(1/3)'];
    return [
      { say: '단상 2선식 중량으로 되돌리기', expr: 'Wf/' + f[p.i] },
      { say: '새 방식의 비율 곱하기', expr: 'Ans*' + f[p.j] },
    ];
  });

  // %임피던스·차단기
  g('pw2-pctz-base', one('%Z × 기준용량 ÷ 자기용량', 'z*Pb/Pn'));
  g('pw2-pctz-series', () => [
    { say: '100 MVA 기준으로 환산해 전부 더해', expr: 'zg*100/Pg+zt*100/Pt+zl' },
    { say: '단락용량 = 100 ÷ %Z합 × 100 MVA', expr: '100/Ans*100' },
  ]);
  g('pw2-pctz-limit', one('%Z = 100 × Pn ÷ Ps', '100*Pn/Ps'));
  g('pw2-pctz-parallel', one('각 변압기의 100P/%Z를 더해', '100*P1/z1+100*P2/z2'));
  g('pw2-breaker-isc', () => [
    { say: '정격전류 In = Pn ÷ (√3·V) [kA]', expr: 'Pn/(sqrt(3)*V)' },
    { say: '단락전류 = 100 ÷ %Z × In', expr: '100/z*Ans' },
  ]);
  g('pw2-breaker-time', one('(개극 + 아크) ms → 초 × f', '(to+ta)/1000*f'));
})(globalThis.GISA);
