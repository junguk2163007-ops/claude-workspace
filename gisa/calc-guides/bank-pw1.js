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

  // 발전
  g('pw1-gen-total-head', () => [{ say: 'H = z + p[Pa]/(1000×9.8) + v²/(2×9.8)', expr: 'z+p*1000/9800+v^2/19.6' }]);
  g('pw1-gen-jet', (p) => (p.mode === 'v' ? [{ say: 'v = Cv √(2×9.8×H)', expr: 'Cv*sqrt(19.6*H)' }] : [{ say: 'H = (v ÷ Cv)² ÷ (2×9.8)', expr: '(v/Cv)^2/19.6' }]));
  g('pw1-gen-inflow', () => [{ say: 'Q = 면적[m²]×강수량[m]×유출계수 ÷ (365×24×3600)', expr: 'A*1e6*(R/1000)*k/(365*24*3600)' }]);
  g('pw1-gen-pump-energy', () => [{ say: 'W = 9.8 V H ÷ (3600 η)', expr: '9.8*V*H/(3600*eta)' }]);
  g('pw1-gen-pumped-cycle', () => [{ say: '(H−h)/(H+h) × 효율 두 개. %로 답하니 100 한 번만 나눠', expr: '(H-h)/(H+h)*ep*eg/100' }]);
  g('pw1-gen-flow-reverse', () => [{ say: 'Q = P ÷ (9.8 H η_t η_g)', expr: 'P/(9.8*H*et*eg)' }]);
  g('pw1-gen-annual-energy', () => [{ say: 'W[MWh] = 9.8QHη × 8760 × 이용률 ÷ 1000', expr: '9.8*Qv*H*eta*8760*(cf/100)/1000' }]);
  g('pw1-gen-fuel', () => [{ say: 'm[t] = 860×P[MW]×t ÷ (H η) (MW×1000과 kg→t의 ÷1000이 지워져)', expr: '860*P*t/(Hf*(eta/100))' }]);
  g('pw1-gen-unit-fuel', () => [{ say: '연료소비율 = 860 ÷ (H × η_b η_t η_g)', expr: '860/(Hf*(eb/100)*(et/100)*(eg/100))' }]);
  g('pw1-gen-nuclear', () => [{ say: 'W = m×10⁻³×c² ÷ 3.6×10⁶ × 효율', expr: 'm*1e-3*(3e8)^2/3.6e6*(eta/100)' }]);
  g('pw1-gen-specific-speed', () => [{ say: 'Ns = N √P ÷ H^1.25', expr: 'N*sqrt(P)/H^1.25' }]);
  g('pw1-gen-head-change', (p) => (p.what === 'P' ? [{ say: '출력 ∝ H^1.5', expr: 'a*(H2/H1)^1.5' }] : [{ say: '유량·회전수 ∝ √H', expr: 'a*sqrt(H2/H1)' }]));

  // 중성점 접지
  g('pw1-neutral-residual', () => [{ say: '√(Ca(Ca−Cb)+Cb(Cb−Cc)+Cc(Cc−Ca)) ÷ (합) × V/√3', expr: 'sqrt(Ca*(Ca-Cb)+Cb*(Cb-Cc)+Cc*(Cc-Ca))/(Ca+Cb+Cc)*(Vk*1000/sqrt(3))' }]);
  g('pw1-neutral-petersen-tr', () => [{ say: 'ωL = 1/(3×2πfC) − x_t/3', expr: '1/(3*2*pi*f*C*1e-6)-Xt/3' }]);
  g('pw1-neutral-compensation', () => [
    { say: '전대지 충전전류 I_C = i × 길이', expr: 'i*L', store: 'A' },
    { say: '합조도 = (I_L − I_C) ÷ I_C × 100', expr: '(IL-$A)/$A*100' },
  ]);
  g('pw1-neutral-overcomp-l', () => [{ say: 'L = 1 ÷ (3 ω² C (1+P))', expr: '1/(3*(2*pi*f)^2*C*1e-6*(1+Pc/100))' }]);
  g('pw1-neutral-resistance', (p) => (p.mode === 'R' ? [{ say: 'R = V ÷ √3 ÷ Ig', expr: 'Vk*1000/sqrt(3)/I' }] : [{ say: 'Ig = V ÷ √3 ÷ R', expr: 'Vk*1000/sqrt(3)/Rn' }]));
  g('pw1-neutral-c-reverse', () => [{ say: 'C[μF] = Ig ÷ (√3 ω V) × 10⁶', expr: 'Ig/(sqrt(3)*2*pi*f*Vk*1000)*1e6' }]);
  g('pw1-neutral-ig-times', () => [{ say: '배수 = 길이배수 × 전압배수 × f₂/f₁', expr: 'a*b*f2/f1' }]);

  // 보호계전기
  g('pw1-relay-distance-z', () => [{ say: 'Z₂ = Z₁ × CT비 ÷ PT비', expr: 'Z1*(I1/5)/(V1/110)' }]);
  g('pw1-relay-ct-select', (p) => [
    { say: '정격전류 × 여유배수. 결과 이상인 첫 표준값을 골라', expr: 'kVA/(sqrt(3)*Vk)*k' },
    { say: '위 값 이상인 첫 CT 1차 표준값', expr: String(p.STD.find((s) => s >= (p.kVA / (Math.sqrt(3) * p.Vk)) * p.k)) },
  ]);
  g('pw1-relay-ocr-reverse', () => [{ say: 'P = √3 × V × (탭×CT비) × cosθ', expr: 'sqrt(3)*Vk*(tap*I1/5)*pf' }]);
  g('pw1-relay-diff', () => [{ say: '차전류 = |I₁/CT비 − I₂/CT비|', expr: 'abs(I1/(a/5)-I2/(b/5))' }]);
  g('pw1-relay-ct-delta', () => [{ say: '√3 × 정격전류 ÷ CT비', expr: 'sqrt(3)*(MVA*1000/(sqrt(3)*Vk))/(a/5)' }]);
  g('pw1-relay-ct-cross', (p) => (p.conn === 'cross' ? [{ say: '1차 = 전류계 ÷ √3 × CT비', expr: 'Am/sqrt(3)*(a/5)' }] : [{ say: '1차 = 전류계 × CT비', expr: 'Am*(a/5)' }]));
  g('pw1-relay-metering', () => [{ say: 'P₁[kW] = P₂ × PT비 × CT비 ÷ 1000', expr: 'W*(V1/110)*(I1/5)/1000' }]);
  g('pw1-neutral-induced', () => [{ say: 'Em = 2πf × M[H/km] × 길이 × 3I₀', expr: '2*pi*f*M*1e-3*l*3*I0' }]);
})(globalThis.GISA);
