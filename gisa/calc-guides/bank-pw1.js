// 계산기 가이드: 확장 묶음 pw1
(function (G) {
  'use strict';
  const g = G.guide;
  const sumExpr = (loads) => loads.map(([p, d]) => p + '*' + d + '/100').join('+');

  // 수용률·부등률·부하율
  g('pw1-demand-diversity', (p) => [{ say: '부등률 = Σ(설비×수용률) ÷ 합성 최대전력', expr: '(' + sumExpr(p.loads) + ')/M' }]);
  g('pw1-demand-cap-reverse', () => [{ say: '설비합 = kVA × 역률 × 부등률 ÷ 수용률', expr: 'Sn*pf*k/(d/100)' }]);
  g('pw1-demand-curve-lf', (p) => [{ say: '부하율 = (Σ전력×시간 ÷ 24) ÷ 최대전력 × 100', expr: '(' + p.P.map((x, i) => x + '*' + p.hs[i]).join('+') + ')/24/' + Math.max(...p.P) + '*100' }]);
  g('pw1-demand-energy', () => [{ say: '전력량 = 설비×수용률÷부등률×부하율×720', expr: 'Pi*(d/100)/k*(f/100)*720' }]);
  g('pw1-demand-loss-factor', () => [{ say: 'H = αF + (1 − α)F²', expr: 'a*(Fl/100)+(1-a)*(Fl/100)^2' }]);
  g('pw1-demand-loss-profile', () => [{ say: '손실계수 = (I²의 시간 평균) ÷ 최대 I²', expr: '(t*I1^2+(24-t)*I2^2)/(24*I1^2)' }]);
  g('pw1-demand-peak-cut', () => [{ say: '줄어든 최대 = P1 − P1×F1÷F2', expr: 'P1-P1*a/b' }]);
  g('pw1-demand-tr-select', (p) => [{ say: '필요 kVA = Σ(설비×수용률) ÷ (부등률×역률). 결과 이상인 가장 작은 표준 용량을 골라', expr: '(' + sumExpr(p.loads) + ')/(k*pf)' }, { say: '위 값 이상인 첫 표준 용량', expr: String(p.STD.find((s) => s >= p.loads.reduce((a, l) => a + (l[0] * l[1]) / 100, 0) / (p.k * p.pf))) }]);

  // 전압강하
  g('pw1-vdrop-multi', (p) =>
    p.ask === 'V'
      ? [{ say: '전압강하 = 2 × (구간 전류 × 구간 저항의 합)', expr: '2*((Ia+Ib)*r1+Ib*r2)' }, { say: 'B점 전압 = 급전점 전압 − 강하', expr: 'Vs-Ans' }]
      : [{ say: '전압강하 = 2 × (구간 전류 × 구간 저항의 합)', expr: '2*((Ia+Ib)*r1+Ib*r2)' }]
  );
  g('pw1-vdrop-two-end', () => [{ say: 'I_A = Σ(전류 × B까지 거리) ÷ 전체 길이', expr: '(I1*(L-d1)+I2*(L-d2))/L' }]);
  g('pw1-vdrop-uniform', (p) =>
    p.ask === 'V' ? [{ say: '균등 분포 강하 = 2IR ÷ 2', expr: '2*I*R/2' }, { say: '끝 전압 = 급전점 전압 − 강하', expr: 'Vs-Ans' }] : [{ say: '균등 분포 강하 = 2IR ÷ 2', expr: '2*I*R/2' }]
  );
  g('pw1-vdrop-power', () => [{ say: 'e = P(R + X tanθ) ÷ V (kW ÷ kV = V)', expr: 'P*(R+X*tan(acos(pf)))/Vk' }]);
  g('pw1-vdrop-max-power', () => [{ say: 'P = ε × Vr[V] × Vr[kV] ÷ (R + X tanθ)', expr: '(eps/100*Vk*1000)*Vk/(R+X*tan(acos(pf)))' }]);
  g('pw1-vdrop-times', (p) => (p.mode === 'V' ? [{ say: '전압강하는 1 ÷ k 배', expr: '1/k' }] : [{ say: '전압강하율은 1 ÷ k² 배', expr: '1/k^2' }]));
  g('pw1-vdrop-regulation', () => [
    { say: '전부하 수전단 Vr = Vs ÷ (1 + ε)', expr: 'Vs/(1+eps/100)', store: 'A' },
    { say: '전압변동률 = (V0 − Vr) ÷ Vr × 100', expr: '(V0-$A)/$A*100' },
  ]);

  // 역률 개선
  g('pw1-pfc-after', () => [
    { say: '남은 무효전력 = P tanθ₁ − Qc', expr: 'P*tan(acos(a))-Qc', store: 'A' },
    { say: '역률[%] = P ÷ √(P² + Q²) × 100', expr: 'P/sqrt(P^2+$A^2)*100' },
  ]);
  g('pw1-pfc-spare', () => [{ say: 'ΔP = S × (cosθ₂ − cosθ₁)', expr: 'Sn*(b-a)' }]);
  g('pw1-pfc-cap-uf', (p) => [
    p.conn === 'D' ? { say: 'Δ: C = Q ÷ (3 × 2πf × V²), μF로 ×10⁶', expr: 'Qk*1000/(3*2*pi*f*V^2)*1e6' } : { say: 'Y: C = Q ÷ (2πf × V²), μF로 ×10⁶', expr: 'Qk*1000/(2*pi*f*V^2)*1e6' },
  ]);
  g('pw1-pfc-reactor', () => [{ say: '리액터 용량 = 콘덴서 용량 ÷ n²', expr: 'Qc/h^2' }]);
  g('pw1-pfc-volt-freq', () => [{ say: 'Q₂ = Q₁ × (V₂/V₁)² × (f₂/f₁)', expr: 'Q1*(V2/V1)^2*(f2/f1)' }]);
  g('pw1-pfc-combined', () => [
    { say: '무효전력 합 Q = P1 tanθ1 + P2 tanθ2', expr: 'P1*tan(acos(a))+P2*tan(acos(b))', store: 'A' },
    { say: '종합 역률[%] = P ÷ √(P² + Q²) × 100', expr: '(P1+P2)/sqrt((P1+P2)^2+$A^2)*100' },
  ]);
})(globalThis.GISA);
