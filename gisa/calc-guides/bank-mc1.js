// 계산기 가이드: 확장 묶음 mc1
(function (G) {
  'use strict';
  const g = G.guide;

  g('mc1-emf-change', () => [{ say: 'E는 ΦN에 비례: 처음 E × 자속 배율 × 회전수 배율', expr: 'E1*kPhi*kN' }]);
  g('mc1-emf-rpm-reverse', () => [{ say: 'N = 60aE ÷ (pZΦ)', expr: '60*a*E/(p*Z*phi)' }]);
  g('mc1-emf-winding-swap', (p) => (p.toWave ? [{ say: '중권 → 파권: × p ÷ 2', expr: 'E1*p/2' }] : [{ say: '파권 → 중권: × 2 ÷ p', expr: 'E1*2/p' }]));
  g('mc1-shunt-gen-emf', () => [
    { say: '전기자 전류 = 부하전류(P÷V) + 계자전류(V÷Rf)', expr: 'PkW*1000/V+V/Rf' },
    { say: 'E = V + Ia × Ra', expr: 'V+Ans*Ra' },
  ]);
  g('mc1-series-gen-emf', () => [{ say: 'E = V + I(Ra + Rs) + 브러시 강하', expr: 'V+I*(Ra+Rs)+eb' }]);
  g('mc1-gen-regulation', () => [{ say: 'ε = InRa ÷ Vn × 100', expr: 'In*Ra/Vn*100' }]);
  g('mc1-gen-noload-reverse', (p) => (p.askNoload ? [{ say: 'V₀ = Vn × (1 + ε ÷ 100)', expr: 'x*(1+eps/100)' }] : [{ say: 'Vn = V₀ ÷ (1 + ε ÷ 100)', expr: 'x/(1+eps/100)' }]));
  g('mc1-emf-per-conductor', () => [
    { say: '표면 속도 v = πDN ÷ 60', expr: 'pi*D*N/60' },
    { say: 'e = B l v', expr: 'B*l*Ans' },
  ]);
  g('mc1-commutator-voltage', () => [{ say: '편간 평균전압 = pE ÷ K', expr: 'p*E/K' }]);
  g('mc1-armature-at', (p) => [
    { say: '극당 전기자 기자력 = (Z ÷ 2p) × (Ia ÷ a)', expr: 'Z/(2*p)*(Ia/a)' },
    p.demag ? { say: '감자분 = × 2α ÷ 180', expr: 'Ans*2*alpha/180' } : { say: '교차분 = × (180 − 2α) ÷ 180', expr: 'Ans*(180-2*alpha)/180' },
  ]);
  g('mc1-motor-torque-z', () => [{ say: 'T = pZΦIa ÷ (2πa)', expr: 'p*Z*phi*Ia/(2*pi*a)' }]);
  g('mc1-motor-torque-emf', () => [
    { say: '역기전력 E = V − IaRa', expr: 'V-Ia*Ra' },
    { say: 'T = 60 × E Ia ÷ (2πN)', expr: '60*Ans*Ia/(2*pi*N)' },
  ]);
  g('mc1-motor-torque-change', (p) => {
    if (!p.series) return [{ say: '분권은 자속 일정: 토크와 전류는 같은 배율', expr: 'k' }];
    return p.askT ? [{ say: '직권: T ∝ I² → 전류 배율의 제곱', expr: 'k^2' }] : [{ say: '직권: I ∝ √T → 토크 배율의 제곱근', expr: 'sqrt(k)' }];
  });
  g('mc1-motor-series-speed', () => [
    { say: '처음 역기전력 E₁ = V − I₁R — A에 저장', expr: 'V-I1*R', store: 'A' },
    { say: '나중 역기전력 E₂ = V − I₂R', expr: 'V-I2*R' },
    { say: 'N₂ = N₁ × (E₂ ÷ E₁) × (I₁ ÷ I₂)', expr: 'N1*(Ans/$A)*(I1/I2)' },
  ]);
  g('mc1-motor-speed-reg', () => [{ say: 'δ = IaRa ÷ (V − IaRa) × 100', expr: 'Ia*Ra/(V-Ia*Ra)*100' }]);
  g('mc1-motor-start-res', () => [{ say: '기동저항 = V ÷ (배율 × 정격전류) − Ra', expr: 'V/(k*In)-Ra' }]);
  g('mc1-motor-speed-ratio', () => [{ say: 'N ∝ V ÷ Φ → 전압 배율 ÷ 자속 배율', expr: 'a/b' }]);
  g('mc1-motor-power-torque', (p) => [{ say: p.kg ? 'P = 2πN ÷ 60 × (T × 9.8) ÷ 1000 [kW]' : 'P = 2πN ÷ 60 × T ÷ 1000 [kW]', expr: p.kg ? '2*pi*N/60*Tq*9.8/1000' : '2*pi*N/60*Tq/1000' }]);
  g('mc1-dc-efficiency', (p) => (p.motor ? [{ say: '전동기: (입력 − 손실) ÷ 입력 × 100', expr: '(P-L)/P*100' }] : [{ say: '발전기: 출력 ÷ (출력 + 손실) × 100', expr: 'P/(P+L)*100' }]));

  g('mc1-reg-leadlag', (p) => [{ say: p.lead ? '진상: ε = p cosθ − q sinθ' : '지상: ε = p cosθ + q sinθ', expr: p.lead ? 'p*pf-q*sqrt(1-pf^2)' : 'p*pf+q*sqrt(1-pf^2)' }]);
  g('mc1-reg-max', (p) => (p.askPf ? [{ say: 'cosθ = p ÷ √(p² + q²)', expr: 'p/sqrt(p^2+q^2)' }] : [{ say: '최대 변동률 = √(p² + q²)', expr: 'sqrt(p^2+q^2)' }]));
  g('mc1-reg-q-from-z', () => [
    { say: 'p = Ws ÷ 용량[VA] × 100', expr: 'Ws/(Pn*1000)*100' },
    { say: 'q = √(z² − p²)', expr: 'sqrt(z^2-Ans^2)' },
  ]);
  g('mc1-reg-short-test', () => [
    { say: 'p = Ws ÷ 용량[VA] × 100', expr: 'Ws/(Pn*1000)*100' },
    { say: 'ε = p cosθ + q sinθ', expr: 'Ans*pf+q*sqrt(1-pf^2)' },
  ]);
  g('mc1-reg-primary-voltage', () => [{ say: 'V₁ = a × V₂n × (1 + ε ÷ 100)', expr: 'a*V2*(1+eps/100)' }]);
  g('mc1-reg-impedance-volt', (p) => (p.askZ ? [{ say: '%Z = Vs ÷ V1n × 100', expr: 'x/V1*100' }] : [{ say: 'Vs = V1n × %Z ÷ 100', expr: 'V1*x/100' }]));
  g('mc1-reg-short-current', () => [
    { say: '1차 정격전류 = P ÷ V', expr: 'P*1000/V1' },
    { say: '단락전류 = 100 ÷ %Z × 정격전류', expr: '100/z*Ans' },
  ]);
  g('mc1-ratio-matching', () => [{ say: 'a = √(Z₁ ÷ Z₂)', expr: 'sqrt(Z1/Z2)' }]);
  g('mc1-ratio-equiv-r', (p) => (p.to1 ? [{ say: '1차 환산: r₁ + a² r₂', expr: 'r1+a^2*r2' }] : [{ say: '2차 환산: r₂ + r₁ ÷ a²', expr: 'r2+r1/a^2' }]));
  g('mc1-tr-emf', () => [
    { say: 'Φm = Bm × A (cm²는 ×10⁻⁴)', expr: 'Bm*A*1e-4' },
    { say: 'E = 4.44 f N Φm', expr: '4.44*f*N*Ans' },
  ]);
  g('mc1-tr-flux-reverse', () => [{ say: 'Φm = E ÷ (4.44 f N), mWb는 ×1000', expr: 'E/(4.44*f*N)*1000' }]);
  g('mc1-tr-tap', (p) => (p.askTap ? [{ say: '새 탭 = 처음 탭 × 처음 V₂ ÷ 목표 V₂', expr: 'T1*V2a/V2b' }] : [{ say: 'V₂ = 처음 V₂ × 처음 탭 ÷ 나중 탭', expr: 'V2a*T1/T2' }]));
  g('mc1-eff-max-value', () => [
    { say: '최대 효율 때 출력 = √(Pi÷Pc) × S × 역률 — A에 저장', expr: 'sqrt(Pi/Pc)*Sn*pf', store: 'A' },
    { say: '효율 = 출력 ÷ (출력 + 2Pi) × 100', expr: '$A/($A+2*Pi)*100' },
  ]);
  g('mc1-eff-allday', () => [
    { say: '하루 출력량 = m S h — A에 저장', expr: 'm*Sn*h', store: 'A' },
    { say: '하루 손실량 = 24Pi + m² Pc h', expr: '24*Pi+m^2*Pc*h' },
    { say: '전일효율 = 출력량 ÷ (출력량 + 손실량) × 100', expr: '$A/($A+Ans)*100' },
  ]);
  g('mc1-eff-two-loads', (p) =>
    p.askIron
      ? [
          { say: '전부하 동손 = 4 × (L1 − L2) ÷ 3', expr: '4*(L1-L2)/3' },
          { say: '철손 = 전부하 손실 − 동손', expr: 'L1-Ans' },
        ]
      : [{ say: '전부하 동손 = 4 × (L1 − L2) ÷ 3', expr: '4*(L1-L2)/3' }]
  );
  g('mc1-eff-loss-ratio', (p) => [{ say: p.askInv ? 'Pi/Pc = m²' : 'Pc/Pi = 1 ÷ m²', expr: p.askInv ? '(num/den)^2' : '(den/num)^2' }]);
  g('mc1-par-max-load', (p) => [{ say: '%Z 작은 쪽이 100%: 각 용량 × (최소 %Z ÷ 자기 %Z)의 합', expr: p.za < p.zb ? 'Sa+Sb*za/zb' : 'Sa*zb/za+Sb' }]);
  g('mc1-par-circulating', () => [{ say: 'Ic = 전압차 ÷ 임피던스 합', expr: '(EA-EB)/(ZA+ZB)' }]);
  g('mc1-par-share-ratio', () => [{ say: '(SA ÷ %ZA) ÷ (SB ÷ %ZB)', expr: '(Sa/za)/(Sb/zb)' }]);
  g('mc1-par-z-reverse', () => [{ say: '%ZB = %ZA × (PA ÷ SA) × (SB ÷ PB)', expr: 'za*(Pa/Sa)*(Sb/Pb)' }]);
  g('mc1-core-split', (p) => [
    { say: 'B = (L2÷f2 − L1÷f1) ÷ (f2 − f1)', expr: '(L2/f2-L1/f1)/(f2-f1)' },
    p.askH ? { say: '히스테리시스손 = L1 − B f1²', expr: 'L1-Ans*f1^2' } : { say: '와류손 = B f1²', expr: 'Ans*f1^2' },
  ]);
  g('mc1-core-freq-bconst', () => [{ say: 'Ph k + Pe k²', expr: 'Ph*k+Pe*k^2' }]);
  g('mc1-core-flux-change', () => [{ say: 'Bm ∝ V/f: 전압 배율 × f1 ÷ f2', expr: 'kv*f1/f2' }]);
  g('mc1-core-thickness', () => [{ say: '(두께 배율 × 자속밀도 배율)²', expr: '(kt*kb)^2' }]);
  g('mc1-auto-load-reverse', () => [{ say: '부하용량 = 자기용량 × Vh ÷ (Vh − Vl)', expr: 'Sw*Vh/(Vh-Vl)' }]);
  g('mc1-auto-booster', () => [{ say: '(E1 + E2) × (자기용량 ÷ E2)', expr: '(E1+E2)*Sw/E2' }]);
  g('mc1-auto-connection', (p) => [
    {
      say: p.conn === 'Y' ? '(Vh − Vl) ÷ Vh' : p.conn === 'V' ? '(2 ÷ √3) × (Vh − Vl) ÷ Vh' : '(Vh² − Vl²) ÷ (√3 Vh Vl)',
      expr: p.conn === 'Y' ? '(Vh-Vl)/Vh' : p.conn === 'V' ? '2/sqrt(3)*(Vh-Vl)/Vh' : '(Vh^2-Vl^2)/(sqrt(3)*Vh*Vl)',
    },
  ]);
  g('mc1-auto-common-current', () => [{ say: '낮은 쪽 전류 − 높은 쪽 전류', expr: 'S*1000/Vl-S*1000/Vh' }]);
})(globalThis.GISA);
