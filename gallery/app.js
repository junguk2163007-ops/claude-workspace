(() => {
  'use strict';
  const REGIONS = { all:'전체', kr:'한국', east:'동양', west:'서양' };
  const FIELDS = { all:'전체', painting:'명화', architecture:'건축', relic:'유물·조각', design:'디자인', bible:'성경' };
  // 우주 사진은 지역이 없어서 지역·분야가 모두 '전체'일 때만 나온다
  const tag = (w) => (w.cat === 'space' ? '우주' : `${REGIONS[w.region]} · ${FIELDS[w.cat]}`);
  const $ = (s) => document.querySelector(s);
  const book = $('#book');
  // 컴퓨터(마우스·트랙패드)에서는 style.css 가 그림을 자르지 않고 통째로 보여 준다
  const desktop = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // 소장처·위치. 곳이 아닌 설명(책 삽화, 제작처 등)만 적힌 값은 비워 둔다
  const holder = (w) => (/^(『|조선 왕실$|국립중앙박물관 특별전$)|스튜디오 제작$/.test(w.where) ? '' : w.where || '');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작 */ } }
  };

  // 지역과 분야가 고루 번갈아 나오도록 섞는다
  const spread = (groups) => groups
    .flatMap((g) => g.map((w, i) => ({ w, at: (i + 0.5) / g.length })))
    .sort((x, y) => x.at - y.at)
    .map((x) => x.w);
  // 같은 화첩(series)이 잇달아 나오지 않게 다른 작품 사이에 고르게 편다
  const series = (works) => spread([...new Set(works.map((w) => w.series))].map((s) => works.filter((w) => w.series === s)));
  function mixed(works) {
    const fields = Object.keys(FIELDS).slice(1);
    const out = spread(Object.keys(REGIONS).slice(1)
      .map((r) => spread(fields.map((f) => series(works.filter((w) => w.region === r && w.cat === f))))));
    const space = works.filter((w) => w.cat === 'space');
    space.forEach((w, i) => out.splice(Math.round(out.length * (i + 1) / (space.length + 1)), 0, w));
    return out;
  }

  const ALL = mixed(window.WORKS);
  // 고른 지역과 분야. 넘기는 순서에 바로 적용되고, 다음에 열어도 유지된다
  let [region, field] = (store.get('hanjeom:cat') || '').split('/');
  if (!Object.hasOwn(REGIONS, region)) region = 'all';
  if (!Object.hasOwn(FIELDS, field)) field = 'all';
  let tallOnly = store.get('hanjeom:tall') === '1';
  const inCat = (w, r, f) => (r === 'all' || w.region === r) && (f === 'all' || (f === 'bible' ? Boolean(w.bible) : w.cat === f));
  // '성경' 분류는 창세기부터 요한계시록까지 이야기 차례로 넘긴다
  const BOOKS = ['창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기', '사무엘상', '사무엘하', '열왕기상', '열왕기하', '역대상', '역대하', '에스라', '느헤미야', '에스더', '유딧기', '욥기', '시편', '잠언', '전도서', '아가', '이사야', '예레미야', '예레미야애가', '에스겔', '다니엘', '호세아', '요엘', '아모스', '오바댜', '요나', '미가', '나훔', '하박국', '스바냐', '학개', '스가랴', '말라기',
    '마태복음', '마가복음', '누가복음', '요한복음', '사도행전', '로마서', '고린도전서', '고린도후서', '갈라디아서', '에베소서', '빌립보서', '골로새서', '데살로니가전서', '데살로니가후서', '디모데전서', '디모데후서', '디도서', '빌레몬서', '히브리서', '야고보서', '베드로전서', '베드로후서', '요한일서', '요한이서', '요한삼서', '유다서', '요한계시록'];
  // 성경 구절 표기를 권·장·절 순서의 수로. 여러 권에 걸친 작품(창세기 ~ 열왕기상 등)은 맨 뒤
  const verseAt = (v = '') => {
    if (/~ [가-힣]/.test(v)) return 1e9;
    const [, book, ch = 0, verse = 0] = v.match(/^(\S+)\s*(\d+)?(?:~\d+)?[장편]?(?:\s*(\d+))?/) || [];
    const i = BOOKS.indexOf(book);
    return i < 0 ? 1e9 : i * 1e6 + Number(ch) * 1e3 + Number(verse);
  };
  const inOrder = (works, f) => (f === 'bible' ? [...works].sort((a, b) => verseAt(a.verse) - verseAt(b.verse) || a.bible - b.bible) : works);
  const hashId = location.hash.slice(1);
  // 주소로 특정 작품을 열었는데 고른 분류 밖이면 분류를 푼다
  if (ALL.some((w) => w.id === hashId && !inCat(w, region, field))) region = field = 'all';
  let list = inOrder(ALL.filter((w) => inCat(w, region, field)), field);
  if (!list.length) { region = field = 'all'; list = ALL; }
  let index = Math.max(0, list.findIndex((w) => w.id === (hashId || store.get('hanjeom:last'))));

  /* ── 자동 넘김 간격(초). 마지막으로 작품이 바뀐 때를 기기에 저장해, 닫았다 다시 열어도 이어서 센다 ── */
  const EVERY = [[0, '끔'], [5, '5초'], [30, '30초'], [60, '1분'], [900, '15분'], [1800, '30분'], [3600, '1시간'], [7200, '2시간']];
  // 게이지 눈금. 짧은 쪽을 촘촘히 두어 손가락으로도 잘 맞게 한다
  const STEPS = [5, 10, 15, 20, 30, 45, 60, 120, 180, 300, 600, 900, 1200, 1800, 2700, 3600, 5400, 7200];
  const MIN = STEPS[0], MAX = STEPS[STEPS.length - 1];
  let every = Number(store.get('hanjeom:every') ?? Number(store.get('hanjeom:auto')) * 60); // 예전 값은 분
  every = every > 0 ? Math.min(MAX, Math.max(MIN, every)) : 0;
  let shownAt = Number(store.get('hanjeom:at')) || Date.now();
  const touch = () => { shownAt = Date.now(); store.set('hanjeom:at', String(shownAt)); };
  const due = () => every > 0 && Date.now() - shownAt >= every * 1000;
  // 다시 열었을 때 정한 시간이 지났으면 다음 작품부터 (주소로 특정 작품을 연 때는 그대로)
  if (!hashId && store.get('hanjeom:last') && due() && list.length > 1) index = (index + 1) % list.length;

  /* ── 그림 주소와 라이선스: 위키미디어 공용 API ── */
  const info = new Map();
  // 박물관이 직접 내주는 그림(w.img)은 주소와 비율을 이미 알고 있어 따로 묻지 않는다
  for (const w of window.WORKS) if (w.img) info.set(w.file, { src: w.img, ratio: w.ar || 1, page: w.ref, author: '', license: 'CC0', source: w.src });
  const fallbackUrl = (file) => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=1280';
  const filePage = (file) => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_'));
  const plain = (html) => { const d = new DOMParser().parseFromString(html || '', 'text/html'); return (d.body.textContent || '').trim().slice(0, 80); };

  async function loadInfo(works, width = 1920) {
    const wide = [];
    for (let i = 0; i < works.length; i += 50) {
      const titles = works.slice(i, i + 50).map((w) => 'File:' + w.file);
      // 한글·한자 파일 이름은 주소에 넣으면 너무 길어지므로 POST 로 보낸다
      const res = await fetch('https://commons.wikimedia.org/w/api.php?origin=*', { method: 'POST', body: new URLSearchParams({
        action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'imageinfo', iiprop: 'url|size|extmetadata',
        iiurlwidth: String(width), iiextmetadatafilter: 'LicenseShortName|Artist', titles: titles.join('|') }) });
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
  // 작품이 많으므로 그림 정보는 보이는 작품부터 받고, 전체는 필요할 때(세로 필터 등) 받는다
  const pending = new Map();
  function ensure(works) {
    if (window.PREVIEW) return Promise.resolve();
    const miss = works.filter((w) => !info.has(w.file) && !pending.has(w.file));
    if (miss.length) {
      const p = loadInfo(miss).catch(() => {}).then(() => miss.forEach((w) => pending.delete(w.file)));
      miss.forEach((w) => pending.set(w.file, p));
    }
    return Promise.all(works.map((w) => pending.get(w.file)));
  }
  const allInfo = () => ensure(ALL).then(remember);

  /* ── 묶음별 긴 해설: 그 작품을 볼 때 불러온다 ── */
  const packs = new Map();
  const packed = new Set();
  function loadPack(name) {
    if (!packs.has(name)) packs.set(name, new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = name + '-text.js?v=17';
      s.onload = () => { packed.add(name); done(); };
      s.onerror = () => { packs.delete(name); s.remove(); fail(new Error(name)); };
      document.body.append(s);
    }));
    return packs.get(name);
  }

  // 작품마다 필요한 해설 파일: 묶음 파일과, 길게 다시 쓴 파일(deep.js 목록)
  const packsOf = (w) => [w.pack, window.DEEP?.[w.id]].filter(Boolean);
  const loaded_ = (w) => packsOf(w).every((p) => packed.has(p));
  const texts = (w) => Promise.all(packsOf(w).map(loadPack));

  /* ── 지금 작품과 앞으로 세 작품, 바로 전 작품의 그림은 미리 받아 둔다 ── */
  const AHEAD = [0, 1, 2, 3, -1];
  const WAIT = 8000; // 그림이 아직이면 이만큼까지는 보던 그림을 그대로 둔다
  const shots = new Map(); // 파일 이름 -> { img, ready, done }
  function shot(w) {
    let s = shots.get(w.file);
    if (s) return s;
    s = { img: new Image(), ready: false };
    shots.set(w.file, s);
    s.done = ensure([w]).then(() => new Promise((done) => {
      if (window.PREVIEW) return done();
      let retried = false;
      s.img.onload = () => { s.ready = true; done(); };
      s.img.onerror = () => {
        const src = s.img.src;
        if (retried) { if (shots.get(w.file) === s) shots.delete(w.file); return done(); }
        retried = true;
        setTimeout(() => { s.img.removeAttribute('src'); s.img.src = src; }, 1500);
      };
      s.img.src = info.get(w.file)?.src || fallbackUrl(w.file);
    }));
    return s;
  }
  function warm() {
    if (window.PREVIEW) return;
    const near = AHEAD.map((k) => list[wrap(index + k)]);
    const keep = new Set(near.map((w) => w.file));
    for (const file of [...shots.keys()]) if (!keep.has(file)) shots.delete(file);
    ensure(near); // 그림 정보는 한 번에 묻는다
    near.forEach((w) => { shot(w); if (!loaded_(w)) texts(w).catch(() => {}); });
  }
  const within = (promise) => Promise.race([promise, new Promise((done) => setTimeout(done, WAIT))]);

  /* ── 필터: 지역 → 분야, 세로 작품만 ── */
  // 한 번 알아낸 세로 여부는 기기에 남겨, 다음에 열 때 기다리지 않는다
  let tallKnown = {};
  try { tallKnown = JSON.parse(store.get('hanjeom:tallmap')) || {}; } catch { /* 새로 받는다 */ }
  const tallOf = (w) => (info.has(w.file) ? info.get(w.file).ratio < 1 : Object.hasOwn(tallKnown, w.id) ? tallKnown[w.id] === 1 : undefined);
  const isTall = (w) => tallOf(w) === true;
  function remember() {
    for (const w of ALL) if (info.has(w.file)) tallKnown[w.id] = info.get(w.file).ratio < 1 ? 1 : 0;
    store.set('hanjeom:tallmap', JSON.stringify(tallKnown));
  }
  // 그림 정보를 못 받았으면 세로 여부를 모르니 거르지 않는다 (고른 분류가 풀리지 않게)
  const pick = (r = region, f = field) => inOrder(ALL.filter((w) => inCat(w, r, f) && (!tallOnly || tallOf(w) !== false)), f);
  const saveCat = () => store.set('hanjeom:cat', `${region}/${field}`);

  // 필터를 적용하고, 보던 작품이 빠지면 그다음 작품으로 간다. fresh 면(분류를 바꾼 때) 새 분류의 다른 작품으로 간다
  function apply(keepId, fresh) {
    if (!pick().length) field = 'all';
    if (!pick().length) region = 'all';
    saveCat();
    const next = pick();
    const nextList = next.length ? next : ALL; // 그림 정보를 못 받으면 전체를 보여 준다
    const from = Math.max(0, ALL.findIndex((w) => w.id === keepId));
    // 보던 작품이 빠지면 다음 작품부터. '성경'은 첫 장면부터 시작한다
    const other = field === 'bible' ? nextList.find((w) => w.id !== keepId) : [...ALL.slice(from + 1), ...ALL.slice(0, from)].find((w) => nextList.includes(w));
    const keep = (fresh ? undefined : nextList.find((w) => w.id === keepId))
      ?? (fresh || field === 'bible' ? other : [...ALL.slice(from), ...ALL.slice(0, from)].find((w) => nextList.includes(w)));
    const nextIndex = Math.max(0, nextList.indexOf(keep));
    const w = nextList[nextIndex];
    const mine = ++job;
    const show = () => { if (mine !== job) return; finishTurn?.(); list = nextList; index = nextIndex; render(); };
    // 처음 열 때나 같은 작품이면 바로, 아니면 새 그림을 받을 때까지 보던 그림을 둔다
    if (!window.PREVIEW && pages[0] && pages[0].dataset.id !== w.id && !shots.get(w.file)?.ready) return within(shot(w).done).then(show);
    show();
    return Promise.resolve();
  }

  /* ── 페이지 만들기 ── */
  const paras = (list) => list.map((p) => (p.startsWith('## ') ? `<h4>${esc(p.slice(3))}</h4>` : `<p>${esc(p)}</p>`)).join('');
  function body(w) {
    const deep = window.LONG?.[w.id]; // 길게 다시 쓴 해설이 있으면 먼저
    const base = window.NOTES?.[w.id]; // 없으면 notes.js 나 묶음 파일의 해설
    const long = deep?.add ? { s: [...(base?.s ?? w.story), ...deep.s] } : deep ?? base; // add: 원래 해설 뒤에 덧붙임
    const waiting = !loaded_(w);
    const story = waiting ? '<p>해설을 불러오는 중</p>' : paras(long?.s ?? w.story);
    const look = deep?.l ?? window.NOTES?.[w.id]?.l ?? w.look;
    const more = [...new Set([...(window.NOTES?.[w.id]?.r ?? []), ...(window.STORIES?.[w.id]?.r ?? []), ...(deep?.r ?? [])])].filter((u) => u !== w.ref)
      .map((u) => ` · <a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname)}</a>`).join('');
    const told = window.STORIES?.[w.id]; // 더 긴 이야기
    const tale = !deep ? told : deep.add ? { t: told?.t ?? '', p: [...(told?.p ?? []), ...deep.p] } : deep;
    const lore = deep?.k ? `<div class="lore"><h3>알아 두면 좋은 상식</h3><div class="story">${deep.k.map(([t, p]) => `<h4>${esc(t)}</h4><p>${esc(p)}</p>`).join('')}</div></div>` : '';
    const story2 = tale ? `<section class="tale"><h3>더 긴 이야기</h3><p class="tale-title">${esc(tale.t)}</p><div class="story">${paras(tale.p)}</div>${lore}</section>` : '';
    return `
        <div class="facts">
        <p class="kicker">${tag(w)} · 큐레이터 노트</p>
        <h2>${esc(w.hook)}</h2>
        <p class="orig">${esc(w.title)} · ${esc(w.en)}</p>
        <dl>
          <dt>만든 이</dt><dd>${esc(w.by)}</dd>
          <dt>때</dt><dd>${esc(w.year)}</dd>
${holder(w) ? `          <dt>있는 곳</dt><dd>${esc(holder(w))}</dd>
` : ''}          <dt>형식</dt><dd>${esc(w.spec)}</dd>${w.verse ? `
          <dt>성경</dt><dd>${esc(w.verse)}</dd>` : ''}
        </dl>
        </div>
        <div class="notes">
        <div class="story">${story}</div>
        <div class="lookbox">
        <h3>감상 포인트</h3>
        <ol class="look">${look.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
        </div>
        ${story2}
        </div>
        <p class="src">
          그림: <a class="credit" href="${esc(w.img ? w.ref : filePage(w.file))}" target="_blank" rel="noopener">${esc(w.src || 'Wikimedia Commons')}</a><br>
          해설 참고: <a href="${esc(w.ref)}" target="_blank" rel="noopener">${esc(new URL(w.ref).hostname)}</a>${more}
        </p>
        <button class="next" type="button">다음 작품 넘기기</button>`;
  }
  function credit(el, w) {
    const d = info.get(w.file), a = el.querySelector('.credit');
    if (!d || !a) return;
    a.href = d.page;
    a.textContent = [/unknown|anonymous/i.test(d.author) ? '' : d.author, d.license, d.source || 'Wikimedia Commons'].filter(Boolean).join(' · ');
  }

  function page(i) {
    const w = list[i];
    const el = document.createElement('section');
    el.className = 'page';
    el.dataset.id = w.id;
    el.innerHTML = `
      <div class="hero">
        <img alt="${esc(w.title)}, ${esc(w.by)}" draggable="false">
        <div class="placeholder"><b>${esc(w.title)}</b><span></span></div>
        <div class="caption">
          <h1>${esc(w.title)}</h1>
          <p>${esc(w.by)} · ${esc(w.year)}</p>
          ${holder(w) ? `<p class="at">${esc(holder(w))}</p>` : ''}
          <span class="down">${desktop ? '⌄ 스크롤해서 해설 보기' : '⌃ 올려서 해설 보기'}</span>
        </div>
      </div>
      <article></article>`;
    const fill = () => {
      el.querySelector('article').innerHTML = body(w);
      window.Terms?.mark(el);
      credit(el, w);
      el.querySelector('.next').addEventListener('click', () => turn(1));
    };
    fill();
    if (!loaded_(w)) texts(w).then(fill)
      .catch(() => { const p = el.querySelector('.notes > .story p'); if (p) p.textContent = '해설을 불러오지 못했어요. 새로고침해 주세요'; });

    const hero = el.querySelector('.hero');
    const img = el.querySelector('img');
    img.addEventListener('load', () => { img.classList.add('ready'); window.Motion?.sync(); });
    let retried = false;
    img.addEventListener('error', () => {
      if (!retried) { // 일시적인 실패는 한 번 더 시도
        retried = true;
        const src = img.src;
        setTimeout(() => { img.removeAttribute('src'); img.src = src; }, 1500);
      } else {
        el.querySelector('.placeholder span').textContent = '그림을 불러오지 못했어요';
        hero.classList.add('said');
      }
    });
    const ready = shots.get(w.file)?.ready && shots.get(w.file).img.src;
    if (window.PREVIEW) {
      el.querySelector('.placeholder span').textContent = '미리보기에는 그림이 뜨지 않아요. 넘김과 해설만 확인해 주세요';
      hero.classList.add('said');
    } else if (ready) { // 미리 받아 둔 그림은 옅게 나타나는 효과 없이 바로
      img.classList.add('ready');
      img.src = ready;
      credit(el, w);
    } else ensure([w]).then(() => {
      img.src = info.get(w.file)?.src || fallbackUrl(w.file);
      credit(el, w);
    });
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

  function place() {
    // 뒤에 깔리는 순서: 다음 < 현재 < 이전(왼쪽으로 접혀 있음)
    [[1, 1, 0], [0, 2, 0], [-1, 3, -100]].forEach(([k, z, deg]) => {
      pages[k].style.zIndex = z;
      pose(pages[k], deg);
      pages[k].classList.toggle('current', k === 0);
    });
    const name = [region !== 'all' && REGIONS[region], field !== 'all' && FIELDS[field]].filter(Boolean).join(' · ');
    $('#counter').textContent = `${name ? name + '  ' : ''}${index + 1} / ${list.length}`;
    shade();
    warm();
    if (store.get('hanjeom:last') !== list[index].id || !store.get('hanjeom:at')) touch();
    store.set('hanjeom:last', list[index].id);
  }

  // 컴퓨터의 넓은 화면: 해설을 좌우 단으로 나눠 한 화면에. 글자 크기는 그대로 두고, 넘치면 그 단만 스크롤
  const COLS = '.notes > .story, .notes > .tale, .notes > .lookbox';
  const cols = (el) => [...el.querySelectorAll(COLS)];
  let fitTimer;
  addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => {
    const el = pages[0];
    const a = el?.querySelector('article');
    if (desktop && a && $('#top').classList.contains('reading') && a.offsetHeight <= el.clientHeight + 1) el.scrollTop = a.offsetTop; // 창 크기를 바꿔도 해설 한 화면에 맞춤
  }, 150); });

  // 긴 해설을 읽는 동안에는 위쪽 버튼 줄 뒤를 가려 글자가 겹치지 않게 한다
  function shade() {
    const el = pages[0];
    if (el) $('#top').classList.toggle('reading', el.scrollTop > el.clientHeight * 0.6);
  }
  // 해설로 내려가는 만큼 뒤에 남은 작품을 옅게 (style.css 의 --read)
  function fade(el) {
    const p = Math.min(1, el.scrollTop / (el.clientHeight * 0.85 || 1));
    el.style.setProperty('--read', p.toFixed(3));
    el.classList.toggle('dimmed', p > 0.5);
  }
  book.addEventListener('scroll', (e) => {
    if (e.target.classList?.contains('page')) fade(e.target);
    if (e.target === pages[0]) shade();
  }, { capture: true, passive: true });

  function render() {
    job++;
    book.textContent = '';
    ensure(AHEAD.map((k) => list[wrap(index + k)]));
    const now = page(index), after = page(wrap(index + 1)); // 보이는 작품부터 받는다
    pages = { '-1': page(wrap(index - 1)), 0: now, 1: after };
    place();
    book.append(pages[1], pages[0], pages[-1]);
    window.Motion?.sync();
  }

  // 넘긴 뒤: 이미 보이던 페이지는 그대로 두고, 반대쪽 끝 한 장만 새로 만든다
  function shift(dir) {
    index = wrap(index + dir);
    pages[-dir].remove();
    pages[-dir] = pages[0];
    pages[0] = pages[dir];
    pages[dir] = page(wrap(index + dir));
    // 지나간 작품은 돌아왔을 때 그림부터 보이게
    pages[-dir].scrollTop = 0;
    fade(pages[-dir]);
    cols(pages[-dir]).forEach((c) => { c.scrollTop = 0; });
    pages[-dir].querySelector('.hero').classList.remove('fit');
    place();
    book.append(pages[dir]);
    window.Motion?.sync();
  }

  let finishTurn = null; // 넘기는 중이면 바로 끝내는 함수
  let job = 0; // 그림을 기다리는 동안 다른 곳으로 가면 앞의 넘김은 버린다
  let drag = null;
  function settle(el, deg, after) {
    busy = true;
    void el.offsetWidth; // 방금 만든 페이지도 애니메이션이 되게
    el.classList.add('anim');
    const done = () => {
      clearTimeout(timer);
      finishTurn = null;
      el.classList.remove('anim');
      pose(el, deg);
      busy = false;
      after?.();
    };
    const timer = setTimeout(done, 580);
    finishTurn = done;
    requestAnimationFrame(() => { if (finishTurn === done) pose(el, deg); });
  }

  /* ── 자동 넘김 전환: 액자·화면보호기처럼 겹쳐 바뀐다. 손으로 넘길 때는 책장 그대로 ── */
  const FX = [['mix', '섞어서'], ['dissolve', '디졸브'], ['black', '어둠 거쳐'], ['zoom', '다가오며'], ['blur', '흐림'], ['drift', '흐르며'], ['book', '책장']];
  const MIX = ['dissolve', 'zoom', 'drift', 'blur', 'black'];
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false; // '동작 줄이기'면 처음에는 디졸브만
  let fx = FX.some(([k]) => k === store.get('hanjeom:fx')) ? store.get('hanjeom:fx') : calm ? 'dissolve' : 'mix';
  let lastFx = '';
  function nextFx() { // 섞어서: 같은 효과가 연달아 나오지 않게
    if (fx !== 'mix') return fx;
    const rest = MIX.filter((k) => k !== lastFx);
    return (lastFx = rest[Math.floor(Math.random() * rest.length)]);
  }
  let blending = false;
  function blend(from, to, kind, after) {
    const ms = kind === 'black' ? 2200 : 1600;
    const anims = [];
    const run = (el, ...frames) => anims.push(el.animate(frames, { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }));
    const hero = (page) => page.querySelector('.hero');
    const text = (page) => page.querySelector('.caption');
    busy = blending = true;
    to.classList.add('entering'); // 들어오는 그림도 겹치는 동안부터 움직인다
    window.Motion?.sync();
    // 제목은 겹쳐 읽히지 않게 앞 것이 먼저 사라지고 나서 새 것이 나타난다
    run(text(from), { opacity: 1 }, { opacity: 0, offset: .35 }, { opacity: 0 });
    run(text(to), { opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 });
    if (kind === 'black') {
      run(from, { opacity: 1 }, { opacity: 0, offset: .45 }, { opacity: 0 });
      run(to, { opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 });
    } else {
      run(from, { opacity: 1 }, { opacity: 0 }); // 아래에 깔린 다음 작품이 겹쳐 보인다
      if (kind === 'zoom') {
        run(hero(from), { transform: 'scale(1)' }, { transform: 'scale(1.12)' });
        run(hero(to), { transform: 'scale(1.07)' }, { transform: 'scale(1)' });
      } else if (kind === 'drift') { // 키운 만큼만 밀어 가장자리가 비지 않게
        run(hero(from), { transform: 'translateX(0) scale(1)' }, { transform: 'translateX(-5%) scale(1.1)' });
        run(hero(to), { transform: 'translateX(5%) scale(1.1)' }, { transform: 'translateX(0) scale(1)' });
      } else if (kind === 'blur') {
        run(hero(from), { filter: 'blur(0px)', transform: 'scale(1)' }, { filter: 'blur(18px)', transform: 'scale(1.08)' });
        run(hero(to), { filter: 'blur(18px)', transform: 'scale(1.08)' }, { filter: 'blur(0px)', transform: 'scale(1)' });
      }
    }
    const done = () => {
      clearTimeout(timer);
      finishTurn = null;
      busy = blending = false;
      after(); // 먼저 자리를 바꾼 뒤 효과를 걷어야 깜빡이지 않는다
      anims.forEach((a) => a.cancel());
      to.classList.remove('entering');
    };
    const timer = setTimeout(done, ms + 30);
    finishTurn = done;
  }

  // 그 페이지의 그림이 화면에 나올 수 있는 상태인지
  const loaded = (el) => window.PREVIEW || el.querySelector('img').classList.contains('ready') || el.querySelector('.hero').classList.contains('said');
  const painted = (el) => new Promise((done) => el.querySelector('img').addEventListener('load', done, { once: true }));
  function turn(dir, kind) {
    if (busy || !pages[0]) return;
    window.Terms?.hide();
    const target = pages[dir];
    const mine = ++job;
    const go = () => {
      if (mine !== job || busy || drag?.dir || pages[dir] !== target) return;
      const done = () => shift(dir);
      if (kind && kind !== 'book' && dir > 0 && target.animate) blend(pages[0], target, kind, done);
      else if (dir > 0) settle(pages[0], -100, done);
      else settle(pages[-1], 0, done);
    };
    if (loaded(target)) go();
    else within(painted(target)).then(go); // 아직이면 보던 그림을 그대로 두었다가 받으면 넘긴다
  }

  book.addEventListener('pointerdown', (e) => {
    if (blending) finishTurn?.(); // 겹쳐 바뀌는 중에 누르면 바로 마친다
    if (busy || !pages[0] || !e.isPrimary || e.button > 0 || e.target.closest('a,button')) return;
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
    if (!loaded(pages[drag.dir])) return;
    if (drag.dir > 0) pose(pages[0], -95 * p);
    else pose(pages[-1], -95 * (1 - p));
  });
  /* ── 위쪽 목록·설정: 평소에는 숨기고, 화면을 한 번 누르거나(컴퓨터는 마우스를 움직이면) 잠깐 보여준다 ── */
  const bar = $('#top');
  let barTimer = 0;
  const barShown = () => bar.classList.contains('show');
  function showBar() {
    bar.classList.add('show');
    clearTimeout(barTimer);
    barTimer = setTimeout(() => {
      if (desktop && bar.matches(':hover')) showBar(); // 마우스를 올려 둔 동안은 그대로
      else bar.classList.remove('show');
    }, 4000);
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') showBar(); });
  bar.addEventListener('pointerdown', () => { if (barShown()) showBar(); });

  // 그림을 두 번 누르면 확대 보기. 폰에서 한 번 누르면 꽉 채움 <-> 전체 보기
  let tapped = null;
  function heroTap(hero, x, y, first) { // first: 숨어 있던 목록·설정을 꺼낸 첫 누름 — 다른 동작은 하지 않는다
    const now = performance.now();
    if (tapped && tapped.hero === hero && now - tapped.t < 320 && Math.hypot(x - tapped.x, y - tapped.y) < 30) {
      clearTimeout(tapped.timer);
      tapped = null;
      window.Zoom?.open(hero.querySelector('img'), list[index].zoom || list[index].file, x, y);
      return;
    }
    tapped = { hero, t: now, x, y, timer: desktop || first ? 0 : setTimeout(() => { hero.classList.toggle('fit'); window.Motion?.sync(); }, 320) };
  }
  function release(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.dir) {
      if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) {
        const first = !barShown();
        showBar();
        if (d.hero) heroTap(d.hero, e.clientX, e.clientY, first);
      }
      return;
    }
    const quick = performance.now() - d.t < 300 && d.p > 0.06;
    const go = e.type === 'pointerup' && (d.p > 0.28 || quick);
    if (go) turn(d.dir);
    else if (loaded(pages[d.dir])) settle(d.dir > 0 ? pages[0] : pages[-1], d.dir > 0 ? 0 : -100);
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  // 아래 키: 그림에서 해설로, 해설에서는 조금씩 더. 위 키: 반대로
  function scrollPage(dir, repeat) {
    const el = pages[0];
    if (!el) return;
    const top = el.querySelector('article').offsetTop;
    const step = repeat ? 60 : el.clientHeight * 0.6;
    const behavior = repeat ? 'auto' : 'smooth';
    if (desktop && el.scrollTop >= top - 4) { // 해설면에서 넘친 단이 있으면 그 단을 먼저 움직인다
      const can = cols(el).filter((c) => over(c) && (dir > 0 ? c.scrollTop + c.clientHeight < c.scrollHeight - 1 : c.scrollTop > 0));
      if (can.length) { can.forEach((c) => c.scrollBy({ top: dir * (repeat ? 60 : c.clientHeight * 0.8), behavior })); return; }
    }
    const to = dir > 0
      ? (el.scrollTop < top - 4 ? top : el.scrollTop + step)
      : (el.scrollTop <= top + 4 ? 0 : Math.max(top, el.scrollTop - step));
    el.scrollTo({ top: to, behavior });
  }
  // 자동 넘김. 해설을 읽거나 확대해 보거나 창이 열려 있으면 넘기지 않고, 시간을 거기서부터 다시 센다
  const busyReading = () => !$('#sheet').hidden || !$('#settings').hidden || !$('#lock').hidden
    || window.Zoom?.isOpen() || (pages[0]?.scrollTop ?? 0) > 40;
  function tick() {
    if (!every || document.hidden || !pages[0]) return;
    if (showing || busyReading()) return touch();
    if (!due() || busy || drag || list.length < 2) return;
    touch();
    turn(1, nextFx());
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', tick);
  addEventListener('pageshow', tick);

  // 컴퓨터: 휠을 한 번 내리면 해설면까지 한 번에, 해설 맨 위에서 한 번 올리면 작품으로
  let wheelLock = 0;
  if (desktop) book.addEventListener('wheel', (e) => {
    const el = pages[0];
    if (!el || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const now = performance.now();
    const hold = (ms) => { e.preventDefault(); wheelLock = Math.max(wheelLock, now + ms); };
    if (busy) return hold(0);
    if (now < wheelLock) return hold(200); // 같은 손짓에서 이어지는 휠(관성)은 버린다
    const top = el.querySelector('article').offsetTop;
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : 1);
    const col = e.target.closest?.(COLS);
    if (col && el.scrollTop >= top - 4 && over(col) && (dy > 0 || col.scrollTop > 0)) return; // 그 단 안에서 스크롤
    if (el.scrollTop < top - 4) {
      if (dy < 0 && el.scrollTop <= 0) return;
      hold(600);
      el.scrollTo({ top: dy > 0 ? top : 0, behavior: 'smooth' });
    } else if (dy < 0 && el.scrollTop <= top + 4) {
      hold(600);
      el.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (dy < 0 && el.scrollTop + dy < top) {
      hold(200);
      el.scrollTop = top;
    } // 해설이 화면보다 길면 그 안에서는 평소처럼 스크롤
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (window.Zoom?.isOpen()) { if (e.key.startsWith('Arrow')) e.preventDefault(); return; }
    if (showing) { e.preventDefault(); if (e.key === 'Escape') endFx(); return; }
    if (e.key === 'Escape') { $('#sheet').hidden = true; $('#settings').hidden = true; $('#lock').hidden = true; return; }
    if (!$('#sheet').hidden || !$('#settings').hidden || !$('#lock').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const down = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!side && !down) return;
    e.preventDefault();
    if (!e.repeat) finishTurn?.(); // 넘기는 중에 또 눌러도 바로 반응
    if (side) turn(side);
    else if (!busy) scrollPage(down, e.repeat);
  });

  /* ── 목록 ── */
  const chips = (names, on, count) => Object.entries(names).map(([k, v]) => {
    const n = count(k);
    return `<button type="button" data-key="${k}" aria-pressed="${k === on}"${n || k === 'all' ? '' : ' disabled'}>${v} <small>${n}</small></button>`;
  }).join('');
  const picked = () => [region !== 'all' && REGIONS[region], field !== 'all' && FIELDS[field]].filter(Boolean).join(' · ') || '전체';
  function renderSheet() {
    $('#pickNote').textContent = `${picked()} ${pick().length}점 · 분류는 설정에서 바꿔요`;
    $('#list').innerHTML = pick()
      .map((w) => `<li><button type="button" data-id="${w.id}"><b>${esc(w.title)}</b><span>${esc(w.by)} · ${tag(w)}</span></button></li>`).join('')
      || '<li class="empty">이 분류에는 세로 작품이 없어요</li>';
  }
  $('#menuBtn').addEventListener('click', () => { renderSheet(); $('#sheet').hidden = false; $('#sheet').scrollTop = 0; });
  $('#closeBtn').addEventListener('click', () => { $('#sheet').hidden = true; });
  function renderFilters() {
    $('#regions').innerHTML = chips(REGIONS, region, (r) => pick(r, 'all').length);
    $('#fields').innerHTML = chips(FIELDS, field, (f) => pick(region, f).length);
  }
  // 분류를 바꾸면 새 분류의 그림으로 바꾸고 설정 창을 접어 바로 보여 준다. 잠깐 뜨는 띠에서 더 고를 수 있다
  let chosen = 0;
  let pickedTimer;
  async function choose(e, set) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const before = `${region}/${field}`;
    const current = list[index].id;
    set(b.dataset.key);
    if (`${region}/${field}` === before) return;
    const mine = ++chosen;
    const done = apply(current, true);
    renderFilters();
    await done;
    if (mine !== chosen || $('#settings').hidden) return;
    $('#settings').hidden = true;
    window.Motion?.sync();
    $('#pickedName').textContent = `${picked()} · ${list.length}점`;
    $('#pickedBar').hidden = false;
    clearTimeout(pickedTimer);
    pickedTimer = setTimeout(() => { $('#pickedBar').hidden = true; }, 6000);
  }
  $('#regions').addEventListener('click', (e) => choose(e, (k) => { region = k; }));
  $('#fields').addEventListener('click', (e) => choose(e, (k) => { field = k; }));
  $('#list').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('#sheet').hidden = true;
    apply(b.dataset.id);
  });

  // lock.js(잠금화면 배경)가 지금 고른 작품을 알 수 있게 한다
  window.Gallery = { all: ALL, picked: () => ({ label: picked(), works: pick() }) };

  /* ── 색감: 그림 파일은 그대로 두고 화면에서만 채도·대비를 바꾼다 ── */
  const TONES = [['원본', 100, 100], ['선명하게', 125, 106], ['더 선명하게', 150, 112]];
  const tone = { sat: Number(store.get('hanjeom:sat')) || 100, con: Number(store.get('hanjeom:con')) || 100 };
  function applyTone() {
    const root = document.documentElement;
    root.style.setProperty('--sat', `${tone.sat}%`);
    root.style.setProperty('--con', `${tone.con}%`);
    root.classList.toggle('toned', tone.sat !== 100 || tone.con !== 100); // 원본이면 필터를 아예 걸지 않는다
  }
  function renderTone() {
    $('#tonePresets').innerHTML = TONES
      .map(([v, sat, con]) => `<button type="button" role="radio" data-sat="${sat}" data-con="${con}" aria-checked="${sat === tone.sat && con === tone.con}">${v}</button>`).join('');
    for (const key of ['sat', 'con']) {
      const input = $('#' + key);
      input.value = String(tone[key]);
      input.style.setProperty('--fill', `${(tone[key] - input.min) / (input.max - input.min) * 100}%`);
      $('#' + key + 'Value').textContent = `${tone[key]}%`;
    }
  }
  function setTone(next) {
    Object.assign(tone, next);
    store.set('hanjeom:sat', String(tone.sat));
    store.set('hanjeom:con', String(tone.con));
    applyTone();
    renderTone();
  }
  $('#tonePresets').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    setTone({ sat: Number(b.dataset.sat), con: Number(b.dataset.con) });
  });
  for (const key of ['sat', 'con']) $('#' + key).addEventListener('input', (e) => setTone({ [key]: Number(e.target.value) }));
  applyTone();

  /* ── 효과 미리보기: 효과를 누르면 설정 창을 잠깐 접고 실제 작품으로 바로 보여 준 뒤 되돌아온다 ── */
  const stage = $('#fxStage');
  let showing = 0; // 지금 미리보기 번호. 0 이면 없음
  let shows = 0;
  let settingsAt = 0;
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const fxName = (k) => FX.find(([key]) => key === k)[1];
  async function showFx(kind) {
    if (list.length < 2 || busy || !pages[0]) return;
    const mine = showing = ++shows;
    settingsAt = $('#settings').scrollTop;
    $('#settings').hidden = true;
    pages[0].scrollTop = 0;
    // '섞어서'는 세 가지를 이어서
    const kinds = kind === 'mix' ? [...MIX].sort(() => Math.random() - .5).slice(0, 3) : [kind];
    stage.hidden = false;
    for (const k of kinds) {
      $('#fxName').textContent = `${fxName(k)} · 누르면 설정으로`;
      await pause(500);
      if (showing !== mine) return;
      const from = index;
      turn(1, k);
      const since = Date.now();
      while (showing === mine && (busy || index === from) && Date.now() - since < 10000) await pause(50);
      await pause(500);
      if (showing !== mine) return;
    }
    endFx();
  }
  function endFx() {
    if (!showing) return;
    showing = 0;
    job++; // 아직 시작 못 한 넘김은 버린다
    finishTurn?.();
    stage.hidden = true;
    $('#settings').hidden = false;
    renderSettings();
    $('#settings').scrollTop = settingsAt;
    touch();
  }
  stage.addEventListener('click', endFx);

  /* ── 설정 ── */
  const tallSwitch = $('#tallSwitch');
  const tallNote = $('#tallNote');
  const moveSwitch = $('#moveSwitch');
  moveSwitch.addEventListener('click', () => { window.Motion?.set(!window.Motion.isOn()); renderSettings(); });
  const spell = (sec) => [[Math.floor(sec / 3600), '시간'], [Math.floor(sec % 3600 / 60), '분'], [sec % 60, '초']]
    .filter(([n]) => n).map(([n, u]) => n + u).join(' ');
  const nearest = (sec) => STEPS.reduce((best, s, i) => Math.abs(Math.log(s / sec)) < Math.abs(Math.log(STEPS[best] / sec)) ? i : best, 0);
  const range = $('#range');
  range.max = String(STEPS.length - 1);
  function drawGauge(sec) {
    range.style.setProperty('--fill', `${Number(range.value) / (STEPS.length - 1) * 100}%`);
    range.setAttribute('aria-valuetext', spell(Number(STEPS[range.value])));
    $('#rangeValue').textContent = sec ? `${spell(sec)}마다` : '꺼짐';
    $('#gauge').classList.toggle('off', !sec);
  }
  function renderAuto() {
    $('#every').innerHTML = EVERY
      .map(([sec, v]) => `<button type="button" role="radio" data-sec="${sec}" aria-checked="${sec === every}">${v}</button>`).join('');
    $('#fx').innerHTML = FX
      .map(([k, v]) => `<button type="button" role="radio" data-fx="${k}" aria-checked="${k === fx}">${v}</button>`).join('');
    range.value = String(nearest(every || Number(store.get('hanjeom:gauge')) || 30));
    drawGauge(every);
  }
  function setEvery(sec) {
    every = sec;
    store.set('hanjeom:every', String(every));
    if (sec) store.set('hanjeom:gauge', String(sec)); // 껐다 켤 때 게이지 자리를 기억
    touch();
    renderAuto();
  }
  $('#every').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    setEvery(Number(b.dataset.sec));
  });
  $('#fx').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    fx = b.dataset.fx;
    store.set('hanjeom:fx', fx);
    renderAuto();
    showFx(fx);
  });
  range.addEventListener('input', () => drawGauge(STEPS[range.value])); // 미는 동안 값을 바로 보여 주고
  range.addEventListener('change', () => setEvery(STEPS[range.value])); // 손을 떼면 적용
  function renderSettings() {
    renderFilters();
    renderAuto();
    renderTone();
    moveSwitch.setAttribute('aria-checked', String(window.Motion?.isOn() ?? false));
    tallSwitch.setAttribute('aria-checked', String(tallOnly));
    // 그림 정보를 다 받기 전에는 일부만 센 숫자가 되므로 숫자를 빼고 보여준다
    const n = ALL.every((w) => info.has(w.file)) ? ALL.filter(isTall).length : 0;
    tallNote.textContent = n ? `휴대폰 화면에 잘 맞는 세로 작품 ${n}점만 넘겨요 (전체 ${ALL.length}점)` : '휴대폰 화면에 잘 맞는 세로 작품만 넘겨요';
  }
  function openSettings() {
    $('#pickedBar').hidden = true;
    renderSettings();
    $('#settings').hidden = false;
    const now = pages[0]?.querySelector('.hero img');
    if (now) $('#tonePreview').src = now.currentSrc || now.src;
    allInfo().then(renderSettings);
  }
  $('#settingsBtn').addEventListener('click', openSettings);
  $('#pickedMore').addEventListener('click', () => { openSettings(); $('#settings').scrollTop = 0; });
  $('#settingsClose').addEventListener('click', () => { $('#settings').hidden = true; });
  tallSwitch.addEventListener('click', async () => {
    const want = !tallOnly;
    if (want) {
      tallNote.textContent = '세로 작품을 고르는 중';
      await allInfo();
      if (!ALL.some(isTall)) { tallNote.textContent = '그림 정보를 받지 못해 지금은 켤 수 없어요. 새로고침해 주세요'; return; }
    }
    const current = list[index].id;
    tallOnly = want;
    store.set('hanjeom:tall', want ? '1' : '0');
    apply(current);
    renderSettings();
  });

  if (tallOnly && !ALL.every((w) => tallOf(w) !== undefined)) {
    const startId = list[index].id;
    book.innerHTML = '<p class="loading">세로 작품을 고르는 중</p>';
    allInfo().then(() => apply(startId));
  } else if (tallOnly) apply(list[index].id);
  else render();
  if (desktop) $('#hint').textContent = '마우스를 움직이면 목록·설정 · ↓ 해설 · ← → 다음 작품 · 그림 두 번 누르면 확대';
  setTimeout(() => $('#hint').classList.add('gone'), 3500);
})();
