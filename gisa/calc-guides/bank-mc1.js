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
})(globalThis.GISA);
