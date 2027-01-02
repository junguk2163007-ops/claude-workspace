// 앱이 켜져 있다는 알림: 정해 둔 간격마다 제목의 번개가 반짝이고 화면 테두리가 금빛으로 번짐(소리 없음, 글을 가리지 않음).
// 화면에 보이는 동안의 시간만 센다(화면을 끄거나 다른 앱에 있는 시간은 안 셈).
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !document.body) return;

  const OPTIONS = [0, 1, 3, 5, 10, 15, 30, 60]; // 분. 0 = 끔
  const DEFAULT_MIN = 1;
  const SHOW_MS = 2600;
  let getMin = () => DEFAULT_MIN;
  let seen = 0; // 마지막 알림 뒤로 화면에 보인 시간(ms)
  let prev = Date.now();
  let timer = null;
  let off = null;

  function fire() {
    let glow = document.getElementById('pulse-glow');
    if (!glow) {
      glow = document.createElement('div');
      glow.id = 'pulse-glow';
      glow.setAttribute('aria-hidden', 'true');
      document.body.appendChild(glow);
    }
    const root = document.documentElement;
    root.classList.remove('pulsing');
    void root.offsetWidth; // 같은 움직임을 처음부터 다시
    root.classList.add('pulsing');
    clearTimeout(off);
    off = setTimeout(() => root.classList.remove('pulsing'), SHOW_MS);
  }
  function add(ms) {
    const min = getMin();
    if (!(min > 0)) {
      seen = 0;
      return;
    }
    seen += ms;
    if (seen >= min * 60000) {
      seen = 0;
      fire();
    }
  }
  function tick() {
    const now = Date.now();
    const gap = now - prev;
    prev = now;
    if (document.visibilityState !== 'hidden') add(Math.min(gap, 2000)); // 잠들었다 깬 긴 틈은 세지 않음
  }
  function start(fn) {
    if (fn) getMin = fn;
    prev = Date.now();
    if (!timer) timer = setInterval(tick, 1000);
  }
  const reset = () => (seen = 0);

  G.pulse = { OPTIONS, DEFAULT_MIN, start, reset, fire, _add: add };
})(globalThis.GISA);
