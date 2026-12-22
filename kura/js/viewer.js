// 만화·동영상 뷰어
const Viewer = (() => {
  const KEY = 'kura:view';
  const opt = Object.assign({ mode: 'paged', rtl: true, two: true, cover: true, fit: 'screen' },
    (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })());
  const save = () => localStorage.setItem(KEY, JSON.stringify(opt));
  let S = null; // 열려 있는 화면의 상태
  const $ = id => document.getElementById(id);

  function open(args) {
    close(true);
    const root = $('viewer');
    root.hidden = false;
    root.className = args.kind === 'video' ? 'video' : 'book';
    document.body.classList.add('viewing');
    S = { ...args, cache: new Map(), alive: true, token: 0 };
    $('v-title').textContent = args.title;
    $('v-end').hidden = true;
    if (args.kind === 'video') openVideo(); else openBook();
  }

  function close(silent) {
    if (!S) return;
    const s = S;
    S = null;
    s.alive = false;
    s.observer?.disconnect();
    const v = $('v-video');
    if (s.kind === 'video') {
      if (v.currentTime > 0) s.onProgress({ t: v.currentTime, dur: v.duration || 0 });
      v.pause(); v.removeAttribute('src'); v.load();
      clearInterval(s.timer);
    }
    s.cache.forEach(c => c.url && URL.revokeObjectURL(c.url));
    s.revoke?.();
    $('v-stage').replaceChildren();
    $('viewer').hidden = true;
    document.body.classList.remove('viewing');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (!silent) s.onClose();
  }

  // ---------- 동영상 ----------
  function openVideo() {
    const s = S, v = $('v-video');
    $('v-end').hidden = true;
    v.onloadedmetadata = () => {
      if (s.start?.t && s.start.t < v.duration - 10) v.currentTime = s.start.t;
      v.playbackRate = Number($('v-speed').value);
    };
    v.onerror = () => { if (s.alive) message('이 영상은 재생할 수 없어요. MP4(H.264) 파일이면 가장 잘 돼요'); };
    v.onpause = () => { if (s.alive && v.currentTime > 0) s.onProgress({ t: v.currentTime, dur: v.duration || 0 }); };
    v.onended = () => { if (s.alive) showEnd(); };
    s.timer = setInterval(() => { if (!v.paused) s.onProgress({ t: v.currentTime, dur: v.duration || 0 }); }, 5000);
    v.src = s.url;
    v.play().catch(() => {});
  }

  function message(text) {
    const p = document.createElement('p');
    p.className = 'v-msg';
    p.textContent = text;
    $('v-stage').replaceChildren(p);
  }

  // ---------- 만화 ----------
  const total = () => S.pages.length;

  function page(i) {
    let c = S.cache.get(i);
    if (c) return c.promise;
    const s = S;
    c = {};
    c.promise = s.pages[i]().then(async blob => {
      if (!s.alive) throw new Error('closed');
      c.url = URL.createObjectURL(blob);
      const img = new Image();
      img.src = c.url;
      img.alt = (i + 1) + '쪽';
      img.draggable = false;
      await img.decode().catch(() => {});
      c.wide = img.naturalWidth > img.naturalHeight;
      c.ratio = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1.4;
      c.img = img;
      return c;
    });
    c.promise.catch(() => { s.cache.delete(i); });
    s.cache.set(i, c);
    return c.promise;
  }

  function trim(center, span) {
    S.cache.forEach((c, i) => {
      if (Math.abs(i - center) > span && c.url) { URL.revokeObjectURL(c.url); S.cache.delete(i); }
    });
  }

  async function openBook() {
    const s = S;
    $('v-video').removeAttribute('src');
    s.i = Math.min(Math.max(s.start?.page || 0, 0), total() - 1);
    $('v-slider').max = total();
    sync();
    render();
  }

  const spreadOn = () => opt.mode === 'paged' && opt.two && innerWidth > innerHeight && innerWidth >= 800;

  function sync() {
    $('o-mode').value = opt.mode;
    $('o-fit').value = opt.fit;
    $('o-rtl').checked = opt.rtl;
    $('o-two').checked = opt.two;
    $('o-cover').checked = opt.cover;
    $('v-slider').style.direction = opt.mode === 'paged' && opt.rtl ? 'rtl' : 'ltr';
  }

  function label() {
    const last = S.i + (S.shown || 1);
    $('v-count').textContent = (S.shown === 2 ? `${S.i + 1}-${last}` : `${S.i + 1}`) + ` / ${total()}`;
    $('v-slider').value = S.i + 1;
  }

  function report() {
    const last = S.i + (S.shown || 1) - 1;
    S.onProgress({ page: S.i, total: total(), done: last >= total() - 1 });
  }

  async function render() {
    const s = S, stage = $('v-stage');
    s.observer?.disconnect();
    s.observer = null;
    $('v-end').hidden = true;
    if (opt.mode === 'scroll') return renderScroll();
    const token = ++s.token;
    stage.className = 'paged ' + (opt.fit === 'width' ? 'fitw' : 'fits');
    let wait = setTimeout(() => { if (s.alive && token === s.token) message('불러오는 중…'); }, 250);
    try {
      let list = [await page(s.i)];
      const pairable = spreadOn() && !(opt.cover && s.i === 0) && !list[0].wide && s.i + 1 < total();
      if (pairable) {
        const next = await page(s.i + 1);
        if (!next.wide) list.push(next);
      }
      if (!s.alive || token !== s.token || opt.mode !== 'paged') return;
      s.shown = list.length;
      const box = document.createElement('div');
      box.className = 'spread n' + list.length + (opt.rtl ? ' rtl' : '');
      list.forEach(c => box.append(c.img));
      stage.replaceChildren(box);
      stage.scrollTop = 0;
      label(); report();
      trim(s.i, 5);
      for (const n of [s.i + list.length, s.i + list.length + 1, s.i - 1]) if (n >= 0 && n < total()) page(n).catch(() => {});
    } catch (e) {
      if (s.alive && token === s.token) { message(e.message); s.shown = 1; label(); }
    } finally { clearTimeout(wait); }
  }

  function renderScroll() {
    const s = S, stage = $('v-stage');
    const token = ++s.token;
    stage.className = 'scroll';
    s.shown = 1;
    const slots = s.pages.map((_, i) => {
      const d = document.createElement('div');
      d.className = 'slot';
      d.dataset.i = i;
      return d;
    });
    stage.replaceChildren(...slots);
    s.slots = slots;
    // 위쪽 페이지의 높이가 바뀌어도 보던 자리가 밀리지 않게 직접 보정한다.
    const resize = (slot, fn) => {
      const before = slot.offsetHeight, above = slot.offsetTop < stage.scrollTop;
      fn();
      if (above) stage.scrollTop += slot.offsetHeight - before;
    };
    s.observer = new IntersectionObserver(list => list.forEach(en => {
      const slot = en.target, i = Number(slot.dataset.i);
      slot.wanted = en.isIntersecting;
      if (en.isIntersecting) {
        if (slot.firstChild) return;
        page(i).then(c => {
          if (!s.alive || token !== s.token || !slot.wanted || slot.firstChild) return;
          resize(slot, () => { slot.style.minHeight = '0'; slot.style.height = ''; slot.append(c.img); });
        }).catch(e => { if (s.alive && token === s.token) slot.textContent = e.message === 'closed' ? '' : e.message; });
      } else if (slot.firstElementChild) {
        slot.style.height = slot.offsetHeight + 'px';
        slot.replaceChildren();
        const c = s.cache.get(i);
        if (c?.url) { URL.revokeObjectURL(c.url); s.cache.delete(i); }
      }
    }), { root: stage, rootMargin: '1500px 0px' });
    stage.scrollTop = slots[s.i].offsetTop;
    slots.forEach(el => s.observer.observe(el));
    label();
  }

  let raf = 0;
  function onScroll() {
    if (!S || S.kind !== 'book' || opt.mode !== 'scroll' || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!S || !S.slots) return;
      const stage = $('v-stage'), mid = stage.scrollTop + stage.clientHeight / 2;
      let lo = 0, hi = S.slots.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S.slots[m].offsetTop <= mid) lo = m; else hi = m - 1; }
      const end = stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 4 && S.slots[S.slots.length - 1].firstElementChild;
      if (end) lo = S.slots.length - 1;
      if (lo !== S.i) { S.i = lo; label(); report(); }
      $('v-end').hidden = !(end && S.hasNext);
    });
  }

  function showEnd() {
    $('v-end').hidden = false;
    $('v-next').hidden = !S.hasNext;
    $('v-end-text').textContent = S.hasNext ? '마지막이에요' : '마지막이에요. 같은 폴더에 다음 것이 없어요';
  }

  function go(i) {
    if (!S || S.kind !== 'book') return;
    S.i = Math.min(Math.max(i, 0), total() - 1);
    if (opt.mode === 'scroll') { $('v-stage').scrollTop = S.slots[S.i].offsetTop; label(); report(); }
    else render();
  }

  async function step(dir) {
    if (!S || S.kind !== 'book') return;
    if (opt.mode === 'scroll') { $('v-stage').scrollBy({ top: dir * $('v-stage').clientHeight * 0.85, behavior: 'smooth' }); return; }
    if (dir > 0) {
      if (S.i + (S.shown || 1) >= total()) return showEnd();
      return go(S.i + (S.shown || 1));
    }
    if (!$('v-end').hidden) { $('v-end').hidden = true; return; }
    let back = 1;
    if (spreadOn() && S.i >= 2 && !(opt.cover && S.i === 2)) {
      const s = S, i = S.i;
      try {
        const [a, b] = await Promise.all([page(i - 2), page(i - 1)]);
        if (s !== S || s.i !== i) return;
        if (!a.wide && !b.wide) back = 2;
      } catch (_) {}
    }
    go(S.i - back);
  }

  const forward = side => (opt.rtl ? side === 'left' : side === 'right') ? 1 : -1;
  const zoomed = () => (window.visualViewport?.scale || 1) > 1.05;
  const toggleBars = () => $('viewer').classList.toggle('bare');

  function init() {
    const stage = $('v-stage');
    let down = null;
    stage.addEventListener('pointerdown', e => { down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: Date.now() } : null; });
    stage.addEventListener('pointercancel', () => { down = null; });
    stage.addEventListener('pointerup', e => {
      if (!S || S.kind !== 'book' || !down || !e.isPrimary) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y, dt = Date.now() - down.t;
      down = null;
      if (zoomed() || e.button > 0) return;
      const moved = Math.hypot(dx, dy);
      if (opt.mode === 'paged' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < 600) {
        // 손가락을 오른쪽으로 밀면 왼쪽 가장자리의 페이지를 넘기는 것과 같다.
        step(forward(dx > 0 ? 'left' : 'right'));
      } else if (moved < 12 && dt < 500) {
        const r = e.clientX / innerWidth;
        if (opt.mode === 'paged' && r < 0.32) step(forward('left'));
        else if (opt.mode === 'paged' && r > 0.68) step(forward('right'));
        else toggleBars();
      }
    });
    stage.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', e => {
      if (!S) return;
      if (e.key === 'Escape') { if (!document.fullscreenElement) close(); return; }
      if (e.target.closest('select, input[type=range]') || S.kind !== 'book') return;
      const paged = opt.mode === 'paged';
      if (e.key === 'ArrowLeft' && paged) step(forward('left'));
      else if (e.key === 'ArrowRight' && paged) step(forward('right'));
      else if (e.key === 'PageDown' || e.key === ' ' || (e.key === 'ArrowDown' && paged)) step(1);
      else if (e.key === 'PageUp' || (e.key === 'ArrowUp' && paged)) step(-1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(total() - 1);
      else if (e.key === 'f') full();
      else return;
      e.preventDefault();
    });
    const full = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else $('viewer').requestFullscreen?.().catch(() => {});
    };
    $('v-full').onclick = full;
    $('v-full').hidden = !document.documentElement.requestFullscreen;
    $('v-close').onclick = () => close();
    $('v-gear').onclick = () => { $('v-options').hidden = !$('v-options').hidden; };
    $('v-slider').oninput = e => { $('v-count').textContent = `${e.target.value} / ${total()}`; };
    $('v-slider').onchange = e => go(Number(e.target.value) - 1);
    $('v-next').onclick = () => S?.onNext();
    $('v-speed').onchange = e => { $('v-video').playbackRate = Number(e.target.value); };
    for (const [id, key] of [['o-mode', 'mode'], ['o-fit', 'fit'], ['o-rtl', 'rtl'], ['o-two', 'two'], ['o-cover', 'cover']]) {
      $(id).onchange = e => {
        opt[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        save(); sync(); e.target.blur();
        if (S?.kind === 'book') render();
      };
    }
    let timer;
    addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (S?.kind === 'book' && opt.mode === 'paged' && !zoomed()) render(); }, 200);
    });
  }

  return { init, open, close, get openId() { return S?.id; } };
})();
