// 한동안 아무것도 안 누르면 화면을 가리고, 누르면 다시 보여 준다.
(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'kura:hide', CHOICES = [0, 3, 5, 7, 10];
  const saved = Number(localStorage.getItem(KEY) ?? 7);
  let minutes = CHOICES.includes(saved) ? saved : 7, last = Date.now();
  const cover = $('cover'), pick = $('s-hide');
  const covered = () => cover.open;
  const playing = () => { const v = $('v-video'); return !$('viewer').hidden && !v.paused && !v.ended; };
  // 사이트 탭 안(다른 사이트의 화면)에서 누르는 것은 앱이 알 수 없어서, 보고 있는 동안에는 가리지 않는다.
  const inSite = () => !$('site').hidden && $('site-note').hidden && $('viewer').hidden;

  function hide() {
    cover.classList.remove('gone', 'now');
    cover.showModal();
  }
  function reveal() {
    if (!covered() || cover.classList.contains('gone')) return;
    last = Date.now();
    cover.classList.add('gone');
    setTimeout(() => cover.close(), 250);
  }
  function check() {
    if (!minutes || covered()) return;
    if (playing()) last = Date.now();
    else if (Date.now() - last >= minutes * 60000) hide();
    else if (inSite() && document.visibilityState === 'visible') last = Date.now();
  }
  setInterval(check, 1000);
  document.addEventListener('visibilitychange', check);

  // 마우스 움직임은 세지 않는다. 누르기·키·휠·스크롤·터치만 사용 중으로 본다.
  const used = () => { if (!covered()) last = Date.now(); };
  for (const type of ['pointerdown', 'touchstart', 'wheel', 'scroll']) addEventListener(type, used, { capture: true, passive: true });

  // 가려진 동안의 키·붙여넣기·끌어다 놓기는 뒤의 화면에 닿지 않는다.
  addEventListener('keydown', e => {
    if (!covered()) return used();
    e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey) return;   // 새로고침 같은 브라우저 단축키는 그대로
    e.preventDefault();
    if (!e.repeat) reveal();
  }, true);
  for (const type of ['paste', 'drop', 'dragover']) addEventListener(type, e => {
    if (covered()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // 다시 보여 주는 누름은 다른 일을 하지 않는다: 손을 뗀 뒤(click)에 걷는다.
  cover.addEventListener('click', reveal);
  cover.addEventListener('contextmenu', e => { e.preventDefault(); reveal(); });
  cover.addEventListener('cancel', e => { e.preventDefault(); reveal(); });

  // 가린 뒤에 알림 창이 새로 뜨면 그 창이 위에 보이므로, 가림막을 다시 맨 위에 올린다.
  new MutationObserver(changes => {
    if (!covered() || !changes.some(c => c.target !== cover && c.target.tagName === 'DIALOG' && c.target.open)) return;
    cover.classList.add('now');
    cover.close();
    cover.showModal();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  pick.value = String(minutes);
  pick.onchange = () => {
    minutes = Number(pick.value);
    last = Date.now();
    localStorage.setItem(KEY, pick.value);
  };
})();
