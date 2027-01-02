// 폰·아이패드: 계산기·질문 창을 손가락으로 밀어서 열고 닫기(머리글 버튼도 그대로 씀).
//  - 폰(<700px): 왼쪽으로 밀면 계산기, 오른쪽으로 밀면 질문 창. 반대로 밀거나 아래로 내리면 닫힘.
//  - 아이패드: 계산기는 왼쪽 서랍, 질문 창은 오른쪽 서랍. 안쪽으로 당기면 나오고 바깥으로 밀면 들어감.
//    세 칸으로 붙어 있을 땐 화면 왼쪽 절반이 계산기, 오른쪽 절반이 질문 창 담당. 넣어 둔 동안엔 끝에 손잡이.
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !document.body) return;

  const NARROW = 940; // calcui·ai 의 전체 화면 기준과 같음
  const TABLET = 700; // 이 폭부터는 왼쪽 계산기 · 오른쪽 질문 창 방향으로
  const MIN_DX = 70; // 이만큼 옆으로 밀어야 함
  const MAX_MS = 700; // 천천히 끄는 동작은 무시
  const MIN_DY = 90; // 아래로 내려 닫기

  const calcOpen = () => document.body.classList.contains('calc-full') && document.body.classList.contains('calc-open');
  const aiOpen = () => document.body.classList.contains('ai-full-open');
  const hasAi = () => !!(G.aiTutor && G.aiTutor.supported && G.aiTutor.supported());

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

  // 옆에 붙는 패널을 넣어 둔 동안, 화면 끝에 손잡이(눌러도 나오고 당겨도 나옴)
  function edgeTab(name, label, open) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'edge-tab edge-' + name;
    b.id = 'edge-' + name;
    b.textContent = label;
    b.setAttribute('aria-label', label + ' 꺼내기');
    b.hidden = true;
    b.onclick = open;
    document.body.appendChild(b);
    return b;
  }
  const calcTab = G.calcUi && G.tools ? edgeTab('calc', '계산기', () => swipe('right', 0)) : null;
  const aiTab = G.aiTutor && G.tools ? edgeTab('ai', '질문', () => swipe('left', window.innerWidth)) : null;
  // 전체 화면 폭(<940)에서는 "열려 있는지", 옆에 붙는 폭에서는 "그 패널이 보이는지"로 숨김
  function paintTabs() {
    const full = window.innerWidth < NARROW;
    const covered = full && (calcOpen() || aiOpen());
    if (calcTab) calcTab.hidden = full ? covered : calcShown();
    if (aiTab) aiTab.hidden = !hasAi() || (full ? covered : cls('has-side'));
  }
  paintTabs();
  window.addEventListener('resize', () => setTimeout(paintTabs, 0));
  new MutationObserver(paintTabs).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  G.tools && G.tools.onChange(paintTabs);
  if (G.aiTutor && G.aiTutor.onReady) G.aiTutor.onReady(paintTabs);

  function closeFull() {
    if (calcOpen()) G.calcUi.setOpen(false);
    else if (aiOpen()) G.aiTutor.closeFull();
  }
  // 아래로 내려 닫을 수 있는 자리: 계산기는 맨 위까지 올라와 있을 때, 질문 창은 윗부분(대화를 넘기는 것과 겹치지 않게)
  function canPullDown(target) {
    if (aiOpen()) return !!(target.closest && target.closest('.side-head, .side-ctx'));
    if (!calcOpen()) return false;
    for (let el = target; el && el !== document.body; el = el.parentElement) if (el.scrollTop > 0) return false;
    return true;
  }

  let from = null;
  document.addEventListener(
    'touchstart',
    (e) => {
      from = null;
      if (e.touches.length !== 1) return; // 두 손가락(확대 등)은 무시
      const t = e.touches[0];
      if (blocked(e.target)) return;
      from = { x: t.clientX, y: t.clientY, at: Date.now(), down: canPullDown(e.target) };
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
      const dy = t.clientY - s.y;
      if (window.getSelection && String(window.getSelection())) return; // 글자를 골라 끄는 중
      if (s.down && dy > MIN_DY && dy > Math.abs(dx) * 2) return closeFull();
      if (Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * 2) return;
      swipe(dx < 0 ? 'left' : 'right', s.x);
    },
    { passive: true }
  );
  document.addEventListener('touchcancel', () => (from = null), { passive: true });

  G.mobileUi = { swipe, blocked };
})(globalThis.GISA);
