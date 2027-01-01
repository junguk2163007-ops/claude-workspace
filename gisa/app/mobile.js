// 폰·아이패드 세로(패널을 옆에 못 붙이는 폭): 계산기·질문 창을 여는 큰 버튼(오른쪽 아래)과 밀어서 여닫기.
//  - 왼쪽으로 밀면 계산기, 오른쪽으로 밀면 질문 창. 열린 창은 반대 방향으로 밀면 닫힘.
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !document.body) return;

  const NARROW = 940; // calcui·ai 의 전체 화면 기준과 같음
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
      if (el.matches && el.matches('input,textarea,select,canvas,.anim-bar,#wiki,#font-pop,[data-noswipe]')) return true;
      if (el.scrollWidth > el.clientWidth + 2) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }

  function swipe(dir) {
    if (calcOpen()) {
      if (dir === 'right') G.calcUi.setOpen(false);
    } else if (aiOpen()) {
      if (dir === 'left') G.aiTutor.closeFull();
    } else if (dir === 'left') {
      if (G.calcUi) G.calcUi.headerPress();
    } else if (hasAi()) G.aiTutor.headerPress();
  }

  let from = null;
  document.addEventListener(
    'touchstart',
    (e) => {
      from = null;
      if (e.touches.length !== 1 || window.innerWidth >= NARROW) return;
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
      swipe(dx < 0 ? 'left' : 'right');
    },
    { passive: true }
  );
  document.addEventListener('touchcancel', () => (from = null), { passive: true });

  G.mobileUi = { swipe, blocked };
})(globalThis.GISA);
