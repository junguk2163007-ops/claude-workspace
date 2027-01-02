// 앱이 켜져 있다는 알림: 정해 둔 간격마다 제목의 번개가 반짝이고 화면 테두리가 금빛으로 번짐(소리 없음, 글을 가리지 않음).
// 화면에 보이는 동안의 시간만 센다(화면을 끄거나 다른 앱에 있는 시간은 안 셈).
// 설정한 시간(기본 1시간) 넘게 아무 동작이 없으면 길게 깜빡이고, 만지면 바로 멈춘다.
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !document.body) return;

  const OPTIONS = [0, 1, 3, 5, 10, 15, 30, 60]; // 분. 0 = 끔
  const DEFAULT_MIN = 1;
  const SHOW_MS = 2600;
  const LONG_MS = 12300; // 오래 가만히 있었을 때(번개·테두리를 여러 번)
  const IDLE_OPTIONS = [0, 15, 30, 60, 90, 120]; // 분. 0 = 길게 안 함
  const DEFAULT_IDLE = 60;
  let getIdle = () => DEFAULT_IDLE;
  let lastAct = Date.now();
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
    const idle = getIdle();
    const long = idle > 0 && Date.now() - lastAct >= idle * 60000;
    stop();
    void root.offsetWidth; // 같은 움직임을 처음부터 다시
    root.classList.add('pulsing');
    if (long) root.classList.add('pulsing-long');
    off = setTimeout(stop, long ? LONG_MS : SHOW_MS);
  }
  function stop() {
    clearTimeout(off);
    document.documentElement.classList.remove('pulsing', 'pulsing-long');
  }
  // 만지거나 치거나 굴리면 "동작이 있음". 길게 깜빡이던 건 바로 끔
  function act() {
    lastAct = Date.now();
    if (document.documentElement.classList.contains('pulsing-long')) stop();
  }
  ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel'].forEach((t) => document.addEventListener(t, act, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && act()); // 다시 돌아온 것도 동작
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
  function start(fn, idleFn) {
    if (fn) getMin = fn;
    if (idleFn) getIdle = idleFn;
    prev = Date.now();
    if (!timer) timer = setInterval(tick, 1000);
  }
  const reset = () => (seen = 0);

  G.pulse = { OPTIONS, DEFAULT_MIN, IDLE_OPTIONS, DEFAULT_IDLE, start, reset, fire, idleMs: () => Date.now() - lastAct, _add: add, _idle: (ms) => (lastAct = Date.now() - ms) };
})(globalThis.GISA);
