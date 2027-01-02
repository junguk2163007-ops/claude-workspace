/* 움직이는 배경화면: 그림이 가운데에서 시작해 아주 천천히 커지고 흐른다.
   휴대폰(화면 채우기)은 잘린 가장자리까지 훑고, 컴퓨터(전체 보기)는 작품이 잘리지 않는 범위에서만 움직인다.
   설정에서 끌 수 있고, 해설을 읽거나 확대해 보거나 창이 열려 있으면 멈춘다. */
(() => {
  'use strict';
  const media = (q) => window.matchMedia?.(q).matches ?? false;
  const desktop = media('(hover: hover) and (pointer: fine)');
  const KEY = 'hanjeom:move';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* 저장이 안 되면 기본값 */ }
  // 처음에는 켬. 기기에서 '동작 줄이기'를 켠 사람에게는 끈 채로 시작한다
  let on = saved ? saved === '1' : !media('(prefers-reduced-motion: reduce)');
  const running = new WeakMap(); // 그림 -> { anim, sig }

  const FILL_ZOOM = 1.1;   // 화면 채우기에서 커지는 정도
  const WHOLE_SMALL = 0.92; // 전체 보기에서 작아지는 정도 (제자리보다 커지면 잘리므로 줄였다 돌아온다)
  const SPEED = 16;        // 흐르는 속도(px/초)
  const LONGEST = 4000;    // 아주 긴 두루마리는 가운데 쪽만 움직인다 (휴대폰 메모리)

  const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 0);
  const at = (x, y, s) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s})`;

  function clear(img) {
    running.get(img)?.anim.cancel();
    running.delete(img);
    for (const k of ['width', 'height', 'left', 'top', 'willChange']) img.style[k] = '';
  }

  function setup(page) {
    const hero = page.querySelector('.hero');
    const img = hero.querySelector('img');
    const W = hero.clientWidth, H = hero.clientHeight;
    if (!on || !img.animate || !img.classList.contains('ready') || !img.naturalWidth || !W) { clear(img); return null; }
    const whole = desktop || hero.classList.contains('fit');
    const sig = `${img.src}|${W}x${H}|${whole}`;
    const now = running.get(img);
    if (now?.sig === sig) return now.anim;
    clear(img);

    // 작품마다 흐르는 방향이 다르게
    const seed = hash(page.dataset.id);
    const sx = seed & 1 ? 1 : -1, sy = seed & 2 ? 1 : -1;
    let x, y, far;
    if (whole) {
      far = WHOLE_SMALL;
      x = (img.offsetWidth * (1 - far)) / 2;
      y = (img.offsetHeight * (1 - far)) / 2;
    } else {
      const k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const w = Math.min(img.naturalWidth * k, Math.max(W, LONGEST));
      const h = Math.min(img.naturalHeight * k, Math.max(H, LONGEST));
      Object.assign(img.style, { width: `${w}px`, height: `${h}px`, left: `${(W - w) / 2}px`, top: `${(H - h) / 2}px` });
      far = FILL_ZOOM;
      // 커진 만큼의 여유까지, 바탕이 드러나지 않는 끝까지
      x = (w * far - W) / 2;
      y = (h * far - H) / 2;
    }
    const duration = Math.min(240000, Math.max(44000, (4 * Math.max(x, y) / SPEED) * 1000));
    const anim = img.animate([
      { transform: at(0, 0, 1), easing: 'ease-in-out', offset: 0 },
      { transform: at(sx * x, sy * y, far), easing: 'ease-in-out', offset: 0.25 },
      // 가운데를 지날 때 다시 커져서, 흐르는 내내 크기도 함께 변한다
      { transform: at(0, 0, whole ? 1 : 1.03), easing: 'ease-in-out', offset: 0.5 },
      { transform: at(-sx * x, -sy * y, far), easing: 'ease-in-out', offset: 0.75 },
      { transform: at(0, 0, 1), offset: 1 }
    ], { duration, iterations: Infinity });
    anim.pause();
    running.set(img, { anim, sig });
    return anim;
  }

  const open = (id) => document.getElementById(id)?.hidden === false;
  function sync() {
    const stop = open('sheet') || open('settings') || open('lock') || window.Zoom?.isOpen();
    for (const page of document.querySelectorAll('#book .page')) {
      const anim = setup(page);
      if (!anim) continue;
      const img = page.querySelector('.hero img');
      // 'entering'은 겹쳐 들어오는 중인 다음 작품
      const play = !stop && (page.classList.contains('current') ? page.scrollTop <= 40 : page.classList.contains('entering'));
      img.style.willChange = play ? 'transform' : '';
      if (play) anim.play();
      else anim.pause();
    }
  }
  function set(value) {
    on = value;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 저장 못 해도 동작 */ }
    sync();
  }
  setInterval(sync, 400); // 해설로 내려가거나 창을 여닫는 것을 따라간다
  addEventListener('resize', sync);

  window.Motion = { sync, set, isOn: () => on };
})();
