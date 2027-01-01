// 켤 때와 다른 데 다녀올 때, 그리고 한동안 아무것도 안 누르면 화면을 가린다. 누르면 다시 보여 준다.
// 다녀올 때: 휴대폰은 벗어나는 순간 가리고, PC는 떠난 지 5분이 넘었을 때만 가린다.
// 첫 화면에 자료가 비치지 않게 다른 스크립트보다 먼저 불러온다.
(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'kura:hide', CHOICES = [0, 3, 5, 7, 10];
  const saved = Number(localStorage.getItem(KEY) ?? 7);
  let minutes = CHOICES.includes(saved) ? saved : 7, last = Date.now();
  const cover = $('cover'), pick = $('s-hide'), toggle = $('s-lock');
  // 켤 때·돌아올 때 가리기. 파일 고르기처럼 Kura 안의 일로 잠깐 벗어난 것은 3분까지 가리지 않는다.
  const LOCK = 'kura:lock', ERRAND = 3 * 60000;
  let lock = localStorage.getItem(LOCK) !== '0', errand = false, away = 0;
  const phone = matchMedia('(pointer: coarse) and (max-width: 500px), (pointer: coarse) and (max-height: 500px)').matches;
  const GRACE = 5 * 60000;
  let left = 0;   // PC에서 다른 창으로 간 때
  const covered = () => cover.open;
  const playing = () => { const v = $('v-video'); return !$('viewer').hidden && !v.paused && !v.ended; };
  // 사이트 탭 안(다른 사이트의 화면)에서 누르는 것은 앱이 알 수 없어서, 보고 있는 동안에는 가리지 않는다.
  const inSite = () => !$('site').hidden && $('site-note').hidden && $('viewer').hidden;

  function hide(instant) {
    cover.classList.remove('gone');
    cover.classList.toggle('now', instant === true);
    if (!cover.open) cover.showModal();
  }
  function reveal() {
    if (!covered() || cover.classList.contains('gone')) return;
    last = Date.now();
    cover.classList.add('gone');
    setTimeout(() => { if (cover.classList.contains('gone')) cover.close(); }, 250);
  }
  // 영상이나 사이트를 옆에 띄워 놓고 보는 것은 떠난 것으로 치지 않는다.
  const here = () => document.visibilityState === 'visible' && (document.hasFocus() || playing() || inSite());
  // PC: 5분 안에 돌아오면 안 눌러도 그대로 보여 주고, 넘으면 가린다.
  function look() {
    if (phone || !lock) { left = 0; return; }
    const long = left > 0 && Date.now() - left > GRACE;
    if (long && !covered()) hide(true);
    if (!here()) { left ||= Date.now(); return; }
    if (!left) return;
    left = 0;
    errand = false;
    if (!covered()) last = Date.now();
  }
  function check() {
    look();
    if (!minutes || covered() || left) return;
    if (playing()) last = Date.now();
    else if (Date.now() - last >= minutes * 60000) hide();
    else if (inSite() && document.visibilityState === 'visible') last = Date.now();
  }
  setInterval(check, 1000);
  // 화면을 벗어나는 순간 바로 가려 두면, 돌아왔을 때나 앱 전환 화면에 자료가 비치지 않는다.
  document.addEventListener('visibilitychange', () => {
    if (!phone) return check();
    const busy = errand || $('scan').open;
    if (document.visibilityState === 'hidden') {
      away = Date.now();
      if (lock && !busy) hide(true);
    } else {
      if (lock && away && Date.now() - away >= ERRAND) hide(true);
      away = 0;
      errand = false;
    }
    check();
  });
  // PC에서 창을 바꾸는 것은 화면이 안 가려져도 센다. 앱 안의 다른 칸으로 옮긴 것인지는 잠깐 뒤에 본다.
  addEventListener('blur', () => setTimeout(look, 0));
  addEventListener('focus', () => look());
  const picker = e => e.target?.type === 'file';
  addEventListener('click', e => { if (picker(e)) errand = true; }, true);
  for (const type of ['change', 'cancel']) addEventListener(type, e => { if (picker(e)) errand = false; }, true);

  // 마우스 움직임은 세지 않는다. 누르기·키·휠·스크롤·터치만 사용 중으로 본다.
  const used = () => { errand = false; if (!covered()) last = Date.now(); };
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
  if (!phone) $('s-lock-text').textContent = '켜거나 다른 창에 5분 넘게 다녀오면 가리기';
  toggle.checked = lock;
  toggle.onchange = () => {
    lock = toggle.checked;
    localStorage.setItem(LOCK, lock ? '1' : '0');
  };
  if (lock) hide(true);
})();
