// 폰·아이패드: 계산기·질문 창을 손가락으로 밀어서 넣고 빼기. 폰·아이패드 세로에는 큰 버튼(오른쪽 아래)도.
//  - 폰(<700px): 왼쪽으로 밀면 계산기, 오른쪽으로 밀면 질문 창. 열린 창은 반대 방향으로 밀면 닫힘.
//  - 아이패드: 계산기는 왼쪽 서랍, 질문 창은 오른쪽 서랍. 안쪽으로 당기면 나오고 바깥으로 밀면 들어감.
//    세 칸으로 붙어 있을 땐 화면 왼쪽 절반이 계산기, 오른쪽 절반이 질문 창 담당.
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !document.body) return;

  const NARROW = 940; // calcui·ai 의 전체 화면 기준과 같음
  const TABLET = 700; // 이 폭부터는 왼쪽 계산기 · 오른쪽 질문 창 방향으로
  const MIN_DX = 70; // 이만큼 옆으로 밀어야 함
  const MAX_MS = 700; // 천천히 끄는 동작은 무시
  const EDGE = 24; // 화면 가장자리는 아이폰 "뒤로" 제스처가 쓰므로 비워 둠

  const ICONS = {
    calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="3.5" rx="0.8"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/></svg>',
    ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5h16v11H12l-4.5 3.5v-3.5H4z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg>',
  };

  const calcOpen = () => document.body.classList.contains('calc-full') && document.body.classList.contains('calc-open');
  const aiOpen = () => document.body.classList.contains('ai-full-open');
  const hasAi = () => !!(G.aiTutor && G.aiTutor.supported && G.aiTutor.supported());

  const bar = document.createElement('div');
  bar.className = 'fabs';
  bar.id = 'fabs';
  function fab(name, label, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fab';
    b.id = 'fab-' + name;
    b.innerHTML = ICONS[name] + '<span>' + label + '</span>';
    b.setAttribute('aria-label', label + ' 열기');
    b.onclick = fn;
    bar.appendChild(b);
    return b;
  }
  const calcBtn = G.calcUi ? fab('calc', '계산기', () => G.calcUi.headerPress()) : null;
  const aiBtn = G.aiTutor ? fab('ai', '질문', () => G.aiTutor.headerPress()) : null;
  function paint() {
    if (calcBtn) calcBtn.classList.toggle('off', !!G.tools && !G.tools.on('calc'));
    if (aiBtn) {
      aiBtn.hidden = !hasAi();
      aiBtn.classList.toggle('off', !!G.tools && !G.tools.on('ai'));
    }
  }
  paint();
  if (G.tools) G.tools.onChange(paint);
  if (G.aiTutor && G.aiTutor.onReady) G.aiTutor.onReady(paint);
  document.body.appendChild(bar);

  // 옆으로 밀 수 있는 것(탭 줄, 표, 메모판, 입력칸 등)에서 시작한 손가락은 건드리지 않음
  function blocked(target) {
    for (let el = target; el && el !== document.body; el = el.parentElement) {
      if (el.matches && el.matches('input,textarea,select,canvas,.anim-bar,#wiki,#font-pop,#side-resize,[data-noswipe]')) return true;
      if (el.scrollWidth > el.clientWidth + 2) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }

  const cls = (c) => document.body.classList.contains(c);
  // 옆에 붙어(떠) 있는 패널을 화면 밖으로 밀어 낸 뒤에 치움
  function slideOut(id, toX, done) {
    const el = document.getElementById(id);
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || !el.animate || still) return done();
    const a = el.animate([{ transform: 'none' }, { transform: 'translateX(' + toX + ')' }], { duration: 180, easing: 'ease-in' });
    a.onfinish = done;
    a.oncancel = done;
  }
  const calcShown = () => !!G.tools && G.tools.on('calc') && (cls('calc-dock') || cls('calc-open'));

  // 폰: 왼쪽으로 밀면 계산기, 오른쪽으로 밀면 질문 창
  function swipePhone(dir) {
    if (calcOpen()) {
      if (dir === 'right') G.calcUi.setOpen(false);
    } else if (aiOpen()) {
      if (dir === 'left') G.aiTutor.closeFull();
    } else if (dir === 'left') {
      if (G.calcUi) G.calcUi.headerPress();
    } else if (hasAi()) G.aiTutor.headerPress();
  }
  // 아이패드 세로: 왼쪽에서 계산기를, 오른쪽에서 질문 창을 당겨 옴
  function swipeDrawer(dir) {
    if (calcOpen()) {
      if (dir === 'left') G.calcUi.setOpen(false);
    } else if (aiOpen()) {
      if (dir === 'right') G.aiTutor.closeFull();
    } else if (dir === 'right') {
      if (G.calcUi) G.calcUi.headerPress();
    } else if (hasAi()) G.aiTutor.headerPress();
  }
  // 아이패드 가로(옆에 붙은 패널): 손가락을 댄 쪽의 패널을 당기거나 밀어 넣음
  function swipeDocked(dir, x) {
    if (x < window.innerWidth / 2) {
      if (!G.calcUi || !G.tools) return;
      if (dir === 'right' && !calcShown()) {
        if (G.calcUi.overlay()) G.calcUi.headerPress();
        else G.tools.set('calc', true);
      } else if (dir === 'left' && calcShown()) {
        slideOut('calc', '-100%', () => (cls('calc-dock') ? G.tools.set('calc', false) : G.calcUi.setOpen(false)));
      }
    } else {
      if (!hasAi() || !G.tools) return;
      if (dir === 'left' && !cls('has-side')) G.tools.set('ai', true);
      else if (dir === 'right' && cls('has-side')) slideOut('side', '100%', () => G.tools.set('ai', false));
    }
  }
  function swipe(dir, x) {
    const w = window.innerWidth;
    if (w < TABLET) swipePhone(dir);
    else if (w < NARROW) swipeDrawer(dir);
    else swipeDocked(dir, x == null ? (dir === 'right' ? 0 : w) : x);
  }

  let from = null;
  document.addEventListener(
    'touchstart',
    (e) => {
      from = null;
      if (e.touches.length !== 1) return; // 두 손가락(확대 등)은 무시
      const t = e.touches[0];
      if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE || blocked(e.target)) return;
      from = { x: t.clientX, y: t.clientY, at: Date.now() };
    },
    { passive: true }
  );
  document.addEventListener(
    'touchend',
    (e) => {
      const s = from;
      from = null;
      if (!s || Date.now() - s.at > MAX_MS) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      if (Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(t.clientY - s.y) * 2) return;
      if (window.getSelection && String(window.getSelection())) return; // 글자를 골라 끄는 중
      swipe(dx < 0 ? 'left' : 'right', s.x);
    },
    { passive: true }
  );
  document.addEventListener('touchcancel', () => (from = null), { passive: true });

  G.mobileUi = { swipe, blocked };
})(globalThis.GISA);
