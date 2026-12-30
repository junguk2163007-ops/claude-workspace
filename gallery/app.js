(() => {
  'use strict';
  const CATS = { all:'전체', painting:'서양 회화', asia:'한국·동아시아', sculpture:'조각·유물', architecture:'건축', space:'우주' };
  const $ = (s) => document.querySelector(s);
  const book = $('#book');
  // 컴퓨터(마우스·트랙패드)에서는 style.css 가 그림을 자르지 않고 통째로 보여 준다
  const desktop = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작 */ } }
  };

  // 분야가 번갈아 나오도록 섞는다
  function mixed(works) {
    const queues = {};
    for (const w of works) (queues[w.cat] ||= []).push(w);
    const order = ['painting','asia','painting','sculpture','painting','architecture'];
    const out = [];
    for (let i = 0; out.length < works.length; i++) {
      const q = queues[order[i % order.length]];
      if (q && q.length) out.push(q.shift());
      if (queues.space?.length && (out.length === 12 || out.length === 32)) out.push(queues.space.shift());
      if (i > works.length * order.length) break;
    }
    return out.concat(Object.values(queues).flat());
  }

  const ALL = mixed(window.WORKS);
  let cat = 'all';      // 목록에서 보고 있는 분야
  let listCat = 'all';  // 실제로 넘기고 있는 분야
  let tallOnly = store.get('hanjeom:tall') === '1';
  let list = ALL;
  let index = Math.max(0, list.findIndex((w) => w.id === (location.hash.slice(1) || store.get('hanjeom:last'))));

  /* ── 그림 주소와 라이선스: 위키미디어 공용 API ── */
  const info = new Map();
  const fallbackUrl = (file) => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=1280';
  const filePage = (file) => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_'));
  const plain = (html) => { const d = new DOMParser().parseFromString(html || '', 'text/html'); return (d.body.textContent || '').trim().slice(0, 80); };

  async function loadInfo(works, width = 1920) {
    const wide = [];
    for (let i = 0; i < works.length; i += 50) {
      const titles = works.slice(i, i + 50).map((w) => 'File:' + w.file);
      const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1'
        + '&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=' + width + '&iiextmetadatafilter=LicenseShortName|Artist'
        + '&titles=' + encodeURIComponent(titles.join('|'));
      const res = await fetch(url);
      if (!res.ok) throw new Error('commons ' + res.status);
      const { query } = await res.json();
      const alias = new Map();
      for (const r of [...(query.normalized || []), ...(query.redirects || [])]) alias.set(r.from, r.to);
      const pages = new Map(query.pages.map((p) => [p.title, p]));
      for (const t of titles) {
        let k = t;
        while (alias.has(k)) k = alias.get(k);
        const ii = pages.get(k)?.imageinfo?.[0];
        if (!ii) continue;
        // 화면을 꽉 채우면 가로 그림은 1920px로는 흐려진다
        if (width < 3840 && ii.width > width && ii.width > ii.height * 1.2) wide.push(works[i + titles.indexOf(t)]);
        info.set(t.slice(5), {
          src: ii.thumburl || ii.url,
          ratio: ii.width / ii.height,
          page: ii.descriptionurl,
          license: plain(ii.extmetadata?.LicenseShortName?.value),
          author: plain(ii.extmetadata?.Artist?.value)
        });
      }
    }
    if (wide.length) await loadInfo(wide, 3840).catch(() => {});
  }
  const infoReady = window.PREVIEW ? Promise.resolve() : loadInfo(ALL).catch(() => {});

  /* ── 필터: 분야 + 세로 작품만 ── */
  const isTall = (w) => info.get(w.file)?.ratio < 1;
  const pick = (c) => ALL.filter((w) => (c === 'all' || w.cat === c) && (!tallOnly || isTall(w)));

  // 필터를 적용하고, 보던 작품이 빠지면 그다음 작품으로 간다
  function apply(keepId) {
    let next = pick(listCat);
    if (!next.length) { cat = listCat = 'all'; next = pick(listCat); }
    list = next.length ? next : ALL; // 그림 정보를 못 받으면 전체를 보여 준다
    const from = Math.max(0, ALL.findIndex((w) => w.id === keepId));
    const keep = [...ALL.slice(from), ...ALL.slice(0, from)].find((w) => list.includes(w));
    index = Math.max(0, list.indexOf(keep));
    render();
  }

  /* ── 페이지 만들기 ── */
  function page(i) {
    const w = list[i];
    const el = document.createElement('section');
    el.className = 'page';
    el.dataset.i = i;
    el.innerHTML = `
      <div class="hero">
        <img alt="${esc(w.title)}, ${esc(w.by)}" draggable="false">
        <div class="placeholder"><b>${esc(w.title)}</b><span>그림을 불러오는 중</span></div>
        <div class="caption">
          <h1>${esc(w.title)}</h1>
          <p>${esc(w.by)} · ${esc(w.year)}</p>
          <span class="down">${desktop ? '⌄ 스크롤해서 해설 보기' : '⌃ 올려서 해설 보기'}</span>
        </div>
      </div>
      <article>
        <p class="kicker">${CATS[w.cat]} · 큐레이터 노트</p>
        <h2>${esc(w.hook)}</h2>
        <p class="orig">${esc(w.title)} · ${esc(w.en)}</p>
        <dl>
          <dt>만든 이</dt><dd>${esc(w.by)}</dd>
          <dt>때</dt><dd>${esc(w.year)}</dd>
          <dt>있는 곳</dt><dd>${esc(w.where)}</dd>
          <dt>형식</dt><dd>${esc(w.spec)}</dd>
        </dl>
        <div class="story">${w.story.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        <h3>감상 포인트</h3>
        <ol class="look">${w.look.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
        <p class="src">
          그림: <a class="credit" href="${esc(filePage(w.file))}" target="_blank" rel="noopener">Wikimedia Commons</a><br>
          해설 참고: <a href="${esc(w.ref)}" target="_blank" rel="noopener">${esc(new URL(w.ref).hostname)}</a>
        </p>
        <button class="next" type="button">다음 작품 넘기기</button>
      </article>`;

    const hero = el.querySelector('.hero');
    const img = el.querySelector('img');
    img.addEventListener('load', () => {
      img.classList.add('ready');
      const screen = hero.clientWidth / hero.clientHeight || 0.46;
      if (img.naturalWidth / img.naturalHeight > screen * 2) hero.classList.add('wide');
    });
    let retried = false;
    img.addEventListener('error', () => {
      if (!retried) { // 일시적인 실패는 한 번 더 시도
        retried = true;
        const src = img.src;
        setTimeout(() => { img.removeAttribute('src'); img.src = src; }, 1500);
      } else el.querySelector('.placeholder span').textContent = '그림을 불러오지 못했어요';
    });
    if (window.PREVIEW) el.querySelector('.placeholder span').textContent = '미리보기에는 그림이 뜨지 않아요. 넘김과 해설만 확인해 주세요';
    else infoReady.then(() => {
      const d = info.get(w.file);
      img.src = d?.src || fallbackUrl(w.file);
      if (d) {
        const a = el.querySelector('.credit');
        a.href = d.page;
        a.textContent = [d.author, d.license, 'Wikimedia Commons'].filter(Boolean).join(' · ');
      }
    });
    el.querySelector('.next').addEventListener('click', () => turn(1));
    return el;
  }

  /* ── 책장 넘김 ── */
  let pages = {};   // -1, 0, 1
  let busy = false;
  const wrap = (i) => (i + list.length) % list.length;
  const pose = (el, deg) => {
    el.style.transform = `rotateY(${deg}deg)`;
    el.style.filter = `brightness(${1 - Math.min(Math.abs(deg), 90) / 160})`;
    el.style.visibility = deg <= -90 ? 'hidden' : '';
    el.classList.toggle('turning', deg < 0 && deg > -90);
  };

  function render() {
    book.textContent = '';
    pages = { '-1': page(wrap(index - 1)), 0: page(index), 1: page(wrap(index + 1)) };
    // 뒤에 깔리는 순서: 다음 < 현재 < 이전(왼쪽으로 접혀 있음)
    pages[1].style.zIndex = 1; pages[0].style.zIndex = 2; pages[-1].style.zIndex = 3;
    pose(pages[-1], -100);
    book.append(pages[1], pages[0], pages[-1]);
    $('#counter').textContent = `${index + 1} / ${list.length}`;
    store.set('hanjeom:last', list[index].id);
  }

  function settle(el, deg, after) {
    busy = true;
    el.classList.add('anim');
    requestAnimationFrame(() => pose(el, deg));
    setTimeout(() => { el.classList.remove('anim'); busy = false; after?.(); }, 580);
  }

  function turn(dir) {
    if (busy || !pages[0]) return;
    const done = () => { index = wrap(index + dir); render(); };
    if (dir > 0) settle(pages[0], -100, done);
    else settle(pages[-1], 0, done);
  }

  let drag = null;
  book.addEventListener('pointerdown', (e) => {
    if (busy || !pages[0] || !e.isPrimary || e.target.closest('a,button')) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), dir: 0, deg: 0, hero: e.target.closest('.hero') };
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.dir) {
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      drag.dir = dx < 0 ? 1 : -1;
    }
    const p = Math.max(0, Math.min(1, (-dx * drag.dir) / innerWidth));
    drag.p = p;
    if (drag.dir > 0) pose(pages[0], -95 * p);
    else pose(pages[-1], -95 * (1 - p));
  });
  function release(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.dir) {
      // 그림을 살짝 누르면 꽉 채움 <-> 전체 보기
      if (!desktop && e.type === 'pointerup' && d.hero && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) d.hero.classList.toggle('fit');
      return;
    }
    const quick = performance.now() - d.t < 300 && d.p > 0.06;
    const go = e.type === 'pointerup' && (d.p > 0.28 || quick);
    if (go) turn(d.dir);
    else settle(d.dir > 0 ? pages[0] : pages[-1], d.dir > 0 ? 0 : -100);
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') turn(1);
    else if (e.key === 'ArrowLeft') turn(-1);
    else if (e.key === 'Escape') { $('#sheet').hidden = true; $('#settings').hidden = true; }
  });

  /* ── 목록 ── */
  function renderSheet() {
    $('#filters').innerHTML = Object.entries(CATS)
      .map(([k, v]) => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${v}</button>`).join('');
    $('#list').innerHTML = pick(cat)
      .map((w) => `<li><button type="button" data-id="${w.id}"><b>${esc(w.title)}</b><span>${esc(w.by)} · ${CATS[w.cat]}</span></button></li>`).join('')
      || '<li class="empty">이 분야에는 세로 작품이 없어요</li>';
  }
  $('#menuBtn').addEventListener('click', () => { renderSheet(); $('#sheet').hidden = false; $('#sheet').scrollTop = 0; });
  $('#closeBtn').addEventListener('click', () => { $('#sheet').hidden = true; });
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    cat = b.dataset.cat; renderSheet();
  });
  $('#list').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('#sheet').hidden = true;
    listCat = cat;
    apply(b.dataset.id);
  });

  /* ── 설정 ── */
  const tallSwitch = $('#tallSwitch');
  const tallNote = $('#tallNote');
  function renderSettings() {
    tallSwitch.setAttribute('aria-checked', String(tallOnly));
    const n = ALL.filter(isTall).length;
    tallNote.textContent = n ? `휴대폰 화면에 잘 맞는 세로 작품 ${n}점만 넘겨요 (전체 ${ALL.length}점)` : '휴대폰 화면에 잘 맞는 세로 작품만 넘겨요';
  }
  $('#settingsBtn').addEventListener('click', () => { renderSettings(); $('#settings').hidden = false; infoReady.then(renderSettings); });
  $('#settingsClose').addEventListener('click', () => { $('#settings').hidden = true; });
  tallSwitch.addEventListener('click', async () => {
    const want = !tallOnly;
    if (want) {
      tallNote.textContent = '세로 작품을 고르는 중';
      await infoReady;
      if (!ALL.some(isTall)) { tallNote.textContent = '그림 정보를 받지 못해 지금은 켤 수 없어요. 새로고침해 주세요'; return; }
    }
    const current = list[index].id;
    tallOnly = want;
    store.set('hanjeom:tall', want ? '1' : '0');
    apply(current);
    renderSettings();
  });

  if (tallOnly) {
    const startId = list[index].id;
    book.innerHTML = '<p class="loading">세로 작품을 고르는 중</p>';
    infoReady.then(() => apply(startId));
  } else render();
  if (desktop) $('#hint').textContent = '스크롤하면 해설 · ← → 키로 작품 넘기기';
  setTimeout(() => $('#hint').classList.add('gone'), 3500);
})();
