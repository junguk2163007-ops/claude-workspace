// 만화·동영상 뷰어. 조작은 꿀뷰·Komga·Kavita(만화), YouTube(영상)의 익숙한 방식을 따른다.
const Viewer = (() => {
  const KEY = 'kura:view';
  const opt = Object.assign({ mode: 'paged', rtl: true, two: true, cover: true, fit: 'screen', phoneFit: 'fill', bg: 'black', anim: true },
    (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } })());
  const save = () => localStorage.setItem(KEY, JSON.stringify(opt));
  let S = null; // 열려 있는 화면의 상태
  const $ = id => document.getElementById(id);
  const stage = () => $('v-stage');
  // 손에 든 휴대폰(세로·가로 모두). 데스크톱과 태블릿 화면은 그대로 둔다.
  const phoneQuery = matchMedia('(pointer: coarse) and (max-width: 500px), (pointer: coarse) and (max-height: 500px)');
  const phone = () => phoneQuery.matches;
  const fitKey = () => phone() ? 'phoneFit' : 'fit';
  const fit = () => opt[fitKey()];

  function open(args) {
    close(true);
    document.activeElement?.blur?.();
    const root = $('viewer');
    root.hidden = false;
    root.className = args.kind === 'video' ? 'video' : 'book';
    root.classList.add('bg-' + opt.bg);
    document.body.classList.add('viewing');
    root.classList.toggle('phone', phone());
    S = { ...args, cache: new Map(), thumbs: new Map(), alive: true, token: 0, zoom: 1, videoFill: null };
    $('v-title').textContent = args.title;
    hideOverlays();
    if (args.kind === 'video') openVideo(); else openBook();
    // 휴대폰에서는 그림이 화면을 다 쓰도록 메뉴를 숨긴 채 연다.
    if (args.kind !== 'video' && phone()) {
      root.classList.add('bare');
      flash('가운데를 누르면 메뉴가 나와요', 1800);
    }
  }

  function close(silent) {
    stopHold();
    clearTimeout(quietTimer);
    if (!S) return;
    const s = S;
    S = null;
    s.alive = false;
    s.observer?.disconnect();
    s.thumbObserver?.disconnect();
    const v = $('v-video');
    if (s.kind === 'video') {
      if (v.currentTime > 0) s.onProgress({ t: v.currentTime, dur: v.duration || 0 });
      v.pause(); v.removeAttribute('src'); v.load();
      clearInterval(s.timer);
    }
    s.cache.forEach(c => c.url && URL.revokeObjectURL(c.url));
    s.revoke?.();
    stage().replaceChildren();
    $('v-thumbs').replaceChildren();
    hideOverlays();
    $('viewer').hidden = true;
    document.body.classList.remove('viewing');
    // 다음 권으로 넘어갈 때는 전체 화면을 유지한다.
    if (!silent && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (!silent) s.onClose();
  }

  // 마우스를 화면 양옆에 대면 넘기는 방향 화살표를 보여준다.
  function hint(side) {
    // SVG는 .hidden 속성이 없어서 속성을 직접 켜고 끈다.
    $('v-left').toggleAttribute('hidden', side !== 'left');
    $('v-right').toggleAttribute('hidden', side !== 'right');
    stage().style.cursor = side ? 'pointer' : '';
  }

  function hideOverlays() {
    hint('');
    for (const id of ['v-end', 'v-thumbs', 'v-help', 'v-options', 'v-flash']) $(id).hidden = true;
  }

  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else $('viewer').requestFullscreen?.().catch(() => {});
  }

  let flashTimer;
  function flash(text, ms = 900) {
    const f = $('v-flash');
    f.textContent = text;
    f.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { f.hidden = true; }, ms);
  }

  // ---------- 동영상 ----------
  // 영상은 화면과 같은 방향(세로·가로)일 때 채워서 시작한다. 비율은 바꾸지 않는다.
  function videoFit() {
    const v = $('v-video');
    const same = v.videoWidth > 0 && (v.videoWidth > v.videoHeight) === (innerWidth > innerHeight);
    const on = phone() && (S.videoFill ?? same);
    v.classList.toggle('fill', on);
    if (!on) v.style.objectPosition = '';
    fitButton();
  }

  function fitButton() {
    const b = $('v-fit'), video = S.kind === 'video';
    b.hidden = !phone() || (!video && !paged());
    b.textContent = (video ? $('v-video').classList.contains('fill') : fit() === 'fill') ? '전체 보기' : '꽉 채우기';
  }

  // 휴대폰에서 영상이 돌아가는 동안에는 위 메뉴를 잠시 뒤에 치운다. 누르면 다시 나온다.
  let quietTimer;
  function quiet(on) {
    clearTimeout(quietTimer);
    $('viewer').classList.remove('quiet');
    if (on) quietTimer = setTimeout(() => { if (S?.kind === 'video' && !$('v-video').paused) $('viewer').classList.add('quiet'); }, 2500);
  }

  function openVideo() {
    const s = S, v = $('v-video');
    stage().replaceChildren();
    stage().className = '';
    v.classList.remove('fill');
    v.style.objectPosition = '';
    fitButton();
    v.onloadedmetadata = () => {
      videoFit();
      if (s.start?.t && s.start.t < v.duration - 10) v.currentTime = s.start.t;
      v.playbackRate = Number($('v-speed').value);
    };
    v.onerror = () => { if (s.alive) message('이 영상은 재생할 수 없어요. MP4(H.264) 파일이면 가장 잘 돼요'); };
    v.onpause = () => { quiet(false); if (s.alive && v.currentTime > 0) s.onProgress({ t: v.currentTime, dur: v.duration || 0 }); };
    v.onended = () => { if (s.alive) showEdge('end'); };
    v.onplay = () => { $('v-end').hidden = true; quiet(true); };
    s.timer = setInterval(() => { if (!v.paused) s.onProgress({ t: v.currentTime, dur: v.duration || 0 }); }, 5000);
    v.src = s.url;
    v.play().catch(() => {});
  }

  function videoKey(e) {
    const v = $('v-video');
    const seek = sec => { v.currentTime = Math.min(Math.max(v.currentTime + sec, 0), v.duration || Infinity); flash((sec > 0 ? '+' : '') + sec + '초'); };
    const volume = d => { v.muted = false; v.volume = Math.min(1, Math.max(0, Math.round((v.volume + d) * 10) / 10)); flash('소리 ' + Math.round(v.volume * 100) + '%'); };
    if (e.code === 'Space' || e.code === 'KeyK') { if (v.paused) v.play().catch(() => {}); else v.pause(); }
    else if (e.key === 'ArrowLeft') seek(e.shiftKey ? -30 : -5);
    else if (e.key === 'ArrowRight') seek(e.shiftKey ? 30 : 5);
    else if (e.code === 'KeyJ') seek(-10);
    else if (e.code === 'KeyL') seek(10);
    else if (e.key === 'ArrowUp') volume(0.1);
    else if (e.key === 'ArrowDown') volume(-0.1);
    else if (e.code === 'KeyM') { v.muted = !v.muted; flash(v.muted ? '음소거' : '소리 켬'); }
    else return false;
    return true;
  }

  function message(text) {
    const p = document.createElement('p');
    p.className = 'v-msg';
    p.textContent = text;
    stage().replaceChildren(p);
  }

  // ---------- 만화: 공통 ----------
  const total = () => S.pages.length;
  const spreadOn = () => opt.mode === 'paged' && opt.two && innerWidth > innerHeight && innerWidth >= 800;
  const paged = () => opt.mode === 'paged';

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
      img.style.setProperty('--nw', img.naturalWidth);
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

  function openBook() {
    const s = S;
    $('v-video').removeAttribute('src');
    s.i = Math.min(Math.max(s.start?.page || 0, 0), total() - 1);
    $('v-slider').max = total();
    sync();
    render();
  }

  function sync() {
    for (const [id, key] of OPTIONS) {
      const el = $(id);
      if (el.type === 'checkbox') el.checked = opt[key]; else el.value = opt[key];
    }
    $('o-fit').value = fit();
    $('o-fit-fill').hidden = !phone();
    fitButton();
    $('v-slider').style.direction = opt.mode !== 'scroll' && opt.rtl ? 'rtl' : 'ltr';
    for (const b of ['black', 'gray', 'white']) $('viewer').classList.toggle('bg-' + b, b === opt.bg);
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

  function render(dir = 0) {
    const s = S;
    s.observer?.disconnect();
    s.observer = null;
    s.slots = null;
    $('v-end').hidden = true;
    stage().style.setProperty('--z', s.zoom);
    if (opt.mode === 'scroll') hint('');
    return paged() ? renderPaged(dir) : renderStrip();
  }

  // ---------- 한 장씩(두 쪽) 넘김 ----------
  // 원래 가로세로 비율 그대로 화면을 다 덮는 크기로 키운다. 넘치는 부분은 끌어서 본다.
  function cover(el, list) {
    const ratios = list.map(c => (c.img.naturalWidth / c.img.naturalHeight) || 0.7);
    const h = Math.max(el.clientHeight, el.clientWidth / ratios.reduce((a, b) => a + b, 0)) * S.zoom;
    list.forEach((c, i) => { c.img.style.height = h + 'px'; c.img.style.width = h * ratios[i] + 'px'; });
  }

  async function renderPaged(dir) {
    const s = S, el = stage();
    const token = ++s.token;
    const current = () => s.alive && token === s.token && paged();
    let wait = setTimeout(() => { if (current()) message('불러오는 중…'); }, 250);
    try {
      const list = [await page(s.i)];
      const pairable = spreadOn() && !(opt.cover && s.i === 0) && !list[0].wide && s.i + 1 < total();
      if (pairable) {
        const next = await page(s.i + 1);
        if (!next.wide) list.push(next);
      }
      if (!current()) return;
      s.shown = list.length;
      const box = document.createElement('div');
      box.className = 'spread n' + list.length + (opt.rtl ? ' rtl' : '');
      list.forEach(c => { c.img.style.width = c.img.style.height = ''; box.append(c.img); });
      el.className = 'paged fit-' + fit();
      el.replaceChildren(box);
      if (fit() === 'fill') cover(el, list);
      const over = el.scrollWidth > el.clientWidth + 1;
      el.classList.toggle('ovx', over);
      el.classList.toggle('ovy', el.scrollHeight > el.clientHeight + 1);
      // 읽기 시작하는 쪽 모서리부터 보여준다. 뒤로 갈 때는 끝에서 시작한다.
      el.scrollTop = dir < 0 ? el.scrollHeight : 0;
      el.scrollLeft = (opt.rtl !== dir < 0) ? el.scrollWidth : 0;
      if (dir && opt.anim && box.animate && !hold) {
        const from = (dir > 0) === opt.rtl ? -18 : 18;
        box.animate([{ transform: `translateX(${from}%)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'ease-out' });
      }
      label(); report();
      trim(s.i, 5);
      for (const n of [s.i + list.length, s.i + list.length + 1, s.i - 1]) if (n >= 0 && n < total()) page(n).catch(() => {});
    } catch (e) {
      if (current()) { message(e.message); s.shown = 1; label(); }
    } finally { clearTimeout(wait); }
  }

  // ---------- 가로·세로 이어보기 ----------
  const sideways = () => opt.mode === 'strip';
  // 이어보기에서 i쪽의 앞 모서리를 화면의 앞 모서리에 맞춘다.
  function align(i) {
    const el = stage(), a = S.slots[i].getBoundingClientRect(), b = el.getBoundingClientRect();
    if (sideways()) el.scrollBy(opt.rtl ? a.right - b.right : a.left - b.left, 0);
    else el.scrollBy(0, a.top - b.top);
  }

  function renderStrip() {
    const s = S, el = stage();
    const token = ++s.token;
    el.className = sideways() ? 'strip' + (opt.rtl ? ' rtl' : '') : 'scroll';
    s.shown = 1;
    const slots = s.pages.map((_, i) => {
      const d = document.createElement('div');
      d.className = 'slot';
      d.dataset.i = i;
      return d;
    });
    el.replaceChildren(...slots);
    s.slots = slots;
    // 앞 페이지의 크기가 바뀌어도 보던 자리가 밀리지 않게 직접 보정한다.
    const keep = fn => {
      const anchor = slots[s.i], a = anchor.getBoundingClientRect();
      fn();
      const b = anchor.getBoundingClientRect();
      const dx = sideways() ? (opt.rtl ? b.right - a.right : b.left - a.left) : 0, dy = sideways() ? 0 : b.top - a.top;
      if (dx || dy) el.scrollBy(dx, dy);
    };
    s.observer = new IntersectionObserver(list => list.forEach(en => {
      const slot = en.target, i = Number(slot.dataset.i);
      slot.wanted = en.isIntersecting;
      if (en.isIntersecting) {
        if (slot.firstChild) return;
        page(i).then(c => {
          if (!s.alive || token !== s.token || !slot.wanted || slot.firstChild) return;
          keep(() => { slot.classList.add('loaded'); slot.style.height = slot.style.width = ''; slot.append(c.img); });
        }).catch(e => { if (s.alive && token === s.token) slot.textContent = e.message === 'closed' ? '' : e.message; });
      } else if (slot.firstElementChild) {
        if (sideways()) slot.style.width = slot.offsetWidth + 'px'; else slot.style.height = slot.offsetHeight + 'px';
        slot.replaceChildren();
        const c = s.cache.get(i);
        if (c?.url) { URL.revokeObjectURL(c.url); s.cache.delete(i); }
      }
    }), { root: el, rootMargin: '1500px' });
    align(s.i);
    slots.forEach(x => s.observer.observe(x));
    label(); report();
  }

  let raf = 0;
  function onScroll() {
    if (!S || S.kind !== 'book' || paged() || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!S || !S.slots) return;
      const el = stage(), box = el.getBoundingClientRect();
      // 세로는 화면 가운데, 가로는 읽기 시작하는 쪽에서 1/4 지점에 걸친 쪽이 지금 쪽이다.
      const mid = !sideways() ? box.top + box.height / 2 : opt.rtl ? box.right - box.width / 4 : box.left + box.width / 4;
      const passed = x => {
        const r = x.getBoundingClientRect();
        return !sideways() ? r.top <= mid : opt.rtl ? r.right >= mid : r.left <= mid;
      };
      let lo = 0, hi = S.slots.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (passed(S.slots[m])) lo = m; else hi = m - 1; }
      const end = atEnd() && S.slots[S.slots.length - 1].firstElementChild;
      if (end) lo = S.slots.length - 1;
      if (lo !== S.i) { S.i = lo; label(); report(); }
      $('v-end').hidden = true;
      if (end && S.hasNext) showEdge('end');
    });
  }

  const atEnd = () => {
    const el = stage();
    if (!sideways()) return el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
    return Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 4;
  };

  // ---------- 이동 ----------
  function showEdge(where) {
    const next = where === 'end';
    const has = next ? S.hasNext : S.hasPrev;
    S.edge = where;
    $('v-end').hidden = false;
    $('v-next').hidden = !has;
    $('v-next').textContent = next ? '다음 것 보기' : '이전 것 보기';
    $('v-end-text').textContent = (next ? '마지막이에요' : '처음이에요') + (has ? '' : '. 같은 폴더에 ' + (next ? '다음' : '이전') + ' 것이 없어요');
  }
  const goNeighbor = where => {
    if (!S) return;
    if (where === 'end' && S.hasNext) S.onNext();
    else if (where === 'start' && S.hasPrev) S.onPrev();
    else flash(where === 'end' ? '다음 것이 없어요' : '이전 것이 없어요');
  };

  function go(i, dir = 0) {
    if (!S || S.kind !== 'book') return;
    S.i = Math.min(Math.max(i, 0), total() - 1);
    $('v-end').hidden = true;
    if (paged()) return render(dir);
    align(S.i); label(); report();
  }

  // 한 번 더 넘기면 다음(이전) 것으로 간다.
  function edge(where) {
    if (!$('v-end').hidden && S.edge === where) goNeighbor(where);
    else showEdge(where);
  }

  async function step(dir, one = false) {
    if (!S || S.kind !== 'book') return;
    if (!paged()) {
      if (dir > 0 && S.i >= total() - 1) return edge('end');
      if (dir < 0 && S.i <= 0) return edge('start');
      return go(S.i + dir);
    }
    if (dir > 0) {
      const n = one ? 1 : S.shown || 1;
      if (S.i + n >= total()) return edge('end');
      return go(S.i + n, 1);
    }
    if (!$('v-end').hidden && S.edge === 'end') { $('v-end').hidden = true; return; }
    if (S.i <= 0) return edge('start');
    let back = 1;
    if (!one && spreadOn() && S.i >= 2 && !(opt.cover && S.i === 2)) {
      const s = S, i = S.i;
      try {
        const [a, b] = await Promise.all([page(i - 2), page(i - 1)]);
        if (s !== S || s.i !== i) return;
        if (!a.wide && !b.wide) back = 2;
      } catch (_) {}
    }
    return go(S.i - back, -1);
  }

  // 화면의 왼쪽·오른쪽이 '다음'인지 '이전'인지. 세로 스크롤은 항상 오른쪽이 다음.
  const forward = side => (opt.rtl && opt.mode !== 'scroll' ? side === 'left' : side === 'right') ? 1 : -1;

  // ---------- 길게 누르기 ----------
  // 터치로 화면 양옆을 누르고 있으면 손을 뗄 때까지 계속 넘긴다. 기본(오른쪽에서 왼쪽)은 왼쪽이 다음.
  let hold = null, holdTimer;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const sideAt = x => x < innerWidth * 0.32 ? 'left' : x > innerWidth * 0.68 ? 'right' : '';

  function stopHold() {
    clearTimeout(holdTimer);
    hold = null;
  }

  async function startHold(side) {
    if (!S || S.kind !== 'book' || zoomed()) return;
    const s = S, me = hold = {};
    const dir = (opt.rtl ? side === 'left' : side === 'right') ? 1 : -1;
    const on = () => S === s && hold === me;
    $('v-end').hidden = true;
    if (!paged()) return glide(dir, on);
    // 갈수록 빨라진다. 끝에서는 다음 권으로 넘어가지 않고 멈춘다.
    for (let wait = 170; on(); wait = Math.max(90, wait - 10)) {
      if (dir > 0 && s.i + (s.shown || 1) >= total()) return showEdge('end');
      if (dir < 0 && s.i <= 0) return showEdge('start');
      await step(dir);
      if (S !== s) return;
      flash(`${s.i + 1} / ${total()}`);
      await sleep(wait);
    }
  }

  // 이어보기에서는 누르는 동안 부드럽게 흘러간다.
  function glide(dir, on) {
    const el = stage();
    let last = performance.now(), from = last, carry = 0;
    const tick = now => {
      if (!on()) return;
      const gap = Math.max(0, Math.min(now - last, 50)) / 1000;
      last = now;
      const size = sideways() ? el.clientWidth : el.clientHeight;
      carry += size * Math.min(3.5, 1.4 + Math.max(0, now - from) / 1500) * gap;
      const px = Math.floor(carry);
      carry -= px;
      if (sideways()) el.scrollLeft += px * dir * (opt.rtl ? -1 : 1);
      else el.scrollTop += px * dir;
      if (dir > 0 && atEnd() && S.slots[S.slots.length - 1].firstElementChild) return showEdge('end');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // 화면보다 큰 페이지는 먼저 그 안에서 움직이고, 끝에 닿으면 넘긴다.
  function pan(axis, sign) {
    const el = stage();
    const pos = axis === 'x' ? el.scrollLeft : el.scrollTop;
    const size = axis === 'x' ? el.clientWidth : el.clientHeight;
    const max = (axis === 'x' ? el.scrollWidth : el.scrollHeight) - size;
    if (max <= 1 || (sign > 0 ? pos >= max - 2 : pos <= 2)) return false;
    el.scrollBy({ [axis === 'x' ? 'left' : 'top']: sign * size * 0.8, behavior: 'smooth' });
    return true;
  }

  function scrollStrip(amount, repeat) {
    stage().scrollBy({ [sideways() ? 'left' : 'top']: amount, behavior: repeat ? 'auto' : 'smooth' });
  }

  function arrow(e, side) {
    const sign = side === 'right' ? 1 : -1;
    if (sideways()) return scrollStrip(sign * stage().clientWidth * (e.repeat ? 0.12 : 0.45), e.repeat);
    if (paged() && !e.shiftKey && pan('x', sign)) return;
    step(forward(side), e.shiftKey);
  }

  // 위아래·스페이스: 읽는 방향으로 앞/뒤.
  function vertical(e, dir, big) {
    if (paged()) { if (!pan('y', dir)) step(dir); return; }
    const size = sideways() ? stage().clientWidth : stage().clientHeight;
    const sign = sideways() && opt.rtl ? -dir : dir;
    scrollStrip(sign * size * (big ? 0.9 : e.repeat ? 0.1 : 0.25), e.repeat);
    if (atEnd() && dir > 0) edge('end');
  }

  function zoom(z) {
    S.zoom = Math.min(4, Math.max(0.5, Math.round(z * 4) / 4));
    flash(Math.round(S.zoom * 100) + '%');
    render();
  }

  // ---------- 쪽 목록 ----------
  function toggleThumbs() {
    const s = S, grid = $('v-thumbs');
    if (!grid.hidden) { grid.hidden = true; return; }
    s.thumbObserver?.disconnect();
    grid.classList.toggle('rtl', opt.rtl && opt.mode !== 'scroll');
    let chain = Promise.resolve();
    s.thumbObserver = new IntersectionObserver(list => list.forEach(en => {
      const cell = en.target, i = Number(cell.dataset.i);
      cell.wanted = en.isIntersecting;
      if (!en.isIntersecting || cell.querySelector('canvas')) return;
      chain = chain.then(async () => {
        if (!s.alive || !cell.wanted || cell.querySelector('canvas')) return;
        let c = s.thumbs.get(i);
        if (!c) {
          const bmp = await createImageBitmap(await s.pages[i]());
          c = document.createElement('canvas');
          c.width = 160;
          c.height = Math.round(160 * bmp.height / bmp.width);
          c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
          bmp.close();
          s.thumbs.set(i, c);
        }
        cell.prepend(c);
      }).catch(() => {});
    }), { root: grid, rootMargin: '200px' });
    grid.replaceChildren(...s.pages.map((_, i) => {
      const b = document.createElement('button');
      b.dataset.i = i;
      b.className = i === s.i ? 'on' : '';
      const n = document.createElement('span');
      n.textContent = i + 1;
      b.append(n);
      b.onclick = () => { grid.hidden = true; go(i); };
      return b;
    }));
    grid.hidden = false;
    grid.querySelector('.on')?.scrollIntoView({ block: 'center' });
    [...grid.children].forEach(c => s.thumbObserver.observe(c));
  }

  const toggle = id => { $(id).hidden = !$(id).hidden; };

  function onKey(e) {
    if (!S || e.ctrlKey || e.metaKey || e.altKey) return;
    const handled = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Escape') {
      const open = ['v-thumbs', 'v-help', 'v-options'].find(id => !$(id).hidden);
      if (open) $(open).hidden = true;
      else if (!document.fullscreenElement) close();
      return handled();
    }
    if (e.target.tagName === 'SELECT') return;
    // 한글 입력 상태에서도 되도록 글자 단축키는 자판 위치(code)로 본다.
    if (e.code === 'KeyF' || e.key === 'Enter') { if (!e.repeat) full(); return handled(); }
    if (e.key === '?' || e.code === 'KeyH') { toggle('v-help'); return handled(); }
    if (e.key === '[') { goNeighbor('start'); return handled(); }
    if (e.key === ']') { goNeighbor('end'); return handled(); }
    if (S.kind === 'video') { if (videoKey(e)) handled(); return; }
    if (e.code === 'KeyT') { toggleThumbs(); return handled(); }
    if (!$('v-thumbs').hidden) return;
    if (e.key === 'ArrowLeft') arrow(e, 'left');
    else if (e.key === 'ArrowRight') arrow(e, 'right');
    else if (e.key === 'ArrowDown') vertical(e, 1);
    else if (e.key === 'ArrowUp') vertical(e, -1);
    else if (e.code === 'Space') vertical(e, e.shiftKey ? -1 : 1, true);
    else if (e.key === 'PageDown') vertical(e, 1, true);
    else if (e.key === 'PageUp') vertical(e, -1, true);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(total() - 1);
    else if (e.code === 'KeyG') {
      const n = parseInt(prompt(`몇 쪽으로 갈까요? (1-${total()})`), 10);
      if (n) go(n - 1);
    }
    else if (e.code === 'KeyD') setOption('two', !opt.two, opt.two ? '한 쪽 보기' : '두 쪽 보기');
    else if (e.code === 'KeyR') setOption('rtl', !opt.rtl, opt.rtl ? '왼쪽에서 오른쪽' : '오른쪽에서 왼쪽');
    else if (e.key === '+' || e.key === '=') zoom(S.zoom + 0.25);
    else if (e.key === '-') zoom(S.zoom - 0.25);
    else if (e.key === '0') zoom(1);
    else return;
    handled();
  }

  // 영상을 채워서 볼 때는 끌어서 잘린 쪽을 본다.
  function videoTouch() {
    const v = $('v-video');
    let from = null;
    v.addEventListener('pointerdown', e => {
      if (!S || S.kind !== 'video') return;
      quiet(!v.paused);
      const r = v.getBoundingClientRect();
      // 아래쪽 재생 막대를 잡을 때는 움직이지 않는다.
      if (!v.classList.contains('fill') || e.clientY > r.bottom - 70) return;
      const [px = 50, py = 50] = v.style.objectPosition.split(' ').map(parseFloat).filter(n => !isNaN(n));
      const scale = Math.max(r.width / v.videoWidth, r.height / v.videoHeight);
      from = { x: e.clientX, y: e.clientY, px, py, overX: v.videoWidth * scale - r.width, overY: v.videoHeight * scale - r.height };
    });
    v.addEventListener('pointermove', e => {
      if (!from) return;
      const move = (start, delta, over) => over > 1 ? Math.min(100, Math.max(0, start - delta / over * 100)) : 50;
      v.style.objectPosition = `${move(from.px, e.clientX - from.x, from.overX)}% ${move(from.py, e.clientY - from.y, from.overY)}%`;
    });
    for (const type of ['pointerup', 'pointercancel']) v.addEventListener(type, () => { from = null; });
  }

  // 화면보다 넓게 채운 쪽은 끝까지 끈 상태에서 한 번 더 밀면 넘긴다.
  function edgeSwipe(el) {
    let from = null;
    el.addEventListener('touchstart', e => {
      from = null;
      if (!S || S.kind !== 'book' || !paged() || e.touches.length !== 1 || !el.classList.contains('ovx') || zoomed()) return;
      const t = e.touches[0];
      from = { x: t.clientX, y: t.clientY, at: Date.now(), token: S.token, left: el.scrollLeft <= 2, right: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 };
    }, { passive: true });
    el.addEventListener('touchcancel', () => { from = null; }, { passive: true });
    el.addEventListener('touchend', e => {
      const f = from;
      from = null;
      if (!f || !S || S.token !== f.token || e.touches.length || zoomed()) return;
      const t = e.changedTouches[0], dx = t.clientX - f.x, dy = t.clientY - f.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - f.at < 600 && (dx > 0 ? f.left : f.right)) step(forward(dx > 0 ? 'left' : 'right'));
    }, { passive: true });
  }

  function setOption(key, value, say) {
    opt[key] = value;
    save(); sync();
    if (say) flash(say);
    if (S?.kind === 'book') render();
  }

  const zoomed = () => (window.visualViewport?.scale || 1) > 1.05;
  const OPTIONS = [['o-mode', 'mode'], ['o-fit', 'fit'], ['o-rtl', 'rtl'], ['o-two', 'two'], ['o-cover', 'cover'], ['o-anim', 'anim'], ['o-bg', 'bg']];

  function init() {
    const el = stage();
    let down = null, touched = false;
    el.addEventListener('pointerdown', e => {
      stopHold();
      touched = e.pointerType !== 'mouse';
      if (touched) hint('');
      down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop, at: Date.now(), mouse: e.pointerType === 'mouse' } : null;
      const side = down && !down.mouse && sideAt(e.clientX);
      if (side) holdTimer = setTimeout(() => startHold(side), 400);
    });
    // 마우스로는 끌어서 큰 페이지를 움직인다.
    el.addEventListener('pointermove', e => {
      if (down && !down.mouse && !hold && Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 12) clearTimeout(holdTimer);
      const dragging = down && down.mouse && (e.buttons & 1) && Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 6;
      if (e.pointerType === 'mouse') hint(S?.kind === 'book' && opt.mode !== 'scroll' && !dragging ? sideAt(e.clientX) : '');
      if (!dragging) return;
      el.scrollLeft = down.l - (e.clientX - down.x);
      el.scrollTop = down.t - (e.clientY - down.y);
    });
    el.addEventListener('pointercancel', () => { down = null; stopHold(); });
    el.addEventListener('pointerleave', () => hint(''));
    // 길게 눌러도 이미지 메뉴가 뜨지 않게 한다.
    el.addEventListener('contextmenu', e => { if (touched) e.preventDefault(); });
    addEventListener('blur', stopHold);
    document.addEventListener('visibilitychange', stopHold);
    el.addEventListener('pointerup', e => {
      const held = !!hold;
      stopHold();
      if (held) down = null;
      if (!S || S.kind !== 'book' || !down || !e.isPrimary) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y, dt = Date.now() - down.at, mouse = down.mouse;
      down = null;
      if (zoomed()) return;
      const moved = Math.hypot(dx, dy);
      if (paged() && !mouse && !el.classList.contains('ovx') && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < 600) {
        // 손가락을 오른쪽으로 밀면 왼쪽 가장자리의 페이지를 넘기는 것과 같다.
        step(forward(dx > 0 ? 'left' : 'right'));
      } else if (moved < 12 && dt < 500) {
        // 가로 스크롤에서는 마우스 클릭만 넘긴다(터치 탭은 메뉴 숨기기).
        const side = paged() || (sideways() && mouse) ? sideAt(e.clientX) : '';
        if (!side) $('viewer').classList.toggle('bare');
        // 휴대폰에서 채워 볼 때는 잘린 부분을 먼저 보여 주고, 다 본 다음에 넘긴다.
        else if (!(paged() && phone() && fit() === 'fill' && (pan('x', side === 'right' ? 1 : -1) || pan('y', forward(side))))) step(forward(side));
      }
    });
    let sum = 0, rest = 0;
    el.addEventListener('wheel', e => {
      if (!S || S.kind !== 'book' || e.ctrlKey) return;
      const main = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const unit = e.deltaMode === 1 ? 40 : 1;
      if (sideways()) { // 세로 휠로도 가로 이동
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); el.scrollLeft += e.deltaY * unit * (opt.rtl ? -1 : 1); }
        return;
      }
      if (!paged()) return;
      const room = main > 0 ? el.scrollTop < el.scrollHeight - el.clientHeight - 2 : el.scrollTop > 2;
      if (room) return;
      e.preventDefault();
      const now = Date.now();
      if (now < rest) return;
      sum += main * unit;
      if (Math.abs(sum) < 40) return;
      step(sum > 0 ? 1 : -1);
      sum = 0;
      rest = now + 220;
    }, { passive: false });
    el.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onKey, true);
    edgeSwipe(el);
    videoTouch();
    $('v-fit').onclick = () => {
      if (!S) return;
      if (S.kind === 'video') { S.videoFill = !$('v-video').classList.contains('fill'); videoFit(); }
      else setOption('phoneFit', fit() === 'fill' ? 'screen' : 'fill');
    };
    $('v-full').onclick = full;
    $('v-full').hidden = !document.documentElement.requestFullscreen;
    $('v-close').onclick = () => close();
    $('v-gear').onclick = () => toggle('v-options');
    $('v-list').onclick = toggleThumbs;
    $('v-keys').onclick = () => { $('v-options').hidden = true; toggle('v-help'); };
    $('v-help').onclick = () => { $('v-help').hidden = true; };
    $('v-slider').oninput = e => { $('v-count').textContent = `${e.target.value} / ${total()}`; };
    // 놓은 뒤에는 방향키가 다시 페이지를 넘기도록 초점을 뺀다.
    $('v-slider').onchange = e => { go(Number(e.target.value) - 1); e.target.blur(); };
    $('v-next').onclick = () => S && goNeighbor(S.kind === 'video' ? 'end' : S.edge);
    $('v-speed').onchange = e => { $('v-video').playbackRate = Number(e.target.value); e.target.blur(); };
    for (const [id, key] of OPTIONS) {
      $(id).onchange = e => {
        e.target.blur();
        setOption(key === 'fit' ? fitKey() : key, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
      };
    }
    let timer;
    addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (S?.kind === 'video') videoFit();
        else if (S && !zoomed()) { if (paged()) render(); else align(S.i); }
      }, 200);
    });
  }

  return { init, open, close, get openId() { return S?.id; } };
})();
