(() => {
  const RESERVE = 200e6;     // 올리기는 한도보다 0.2GB 앞에서 멈춘다 (5GB면 4.8GB). 10GB 저장소는 한도 자체가 9.5GB라 여유를 더 두지 않는다.
  const HARD = 20e6;         // 옮기기처럼 잠깐 두 벌이 되는 작업도 여기는 넘지 않는다
  const MAXFILE = 4.9e9;
  const CACHE = 'poolbox:list';
  const HIDDEN = new Set(['.keep', '.bzEmpty']);
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
    return n;
  };

  let byKey = new Map(), files = new Map(), used = {}, oldBytes = 0, raw = {}, down = new Set();
  let view = 'files', cwd = '', query = '', sort = 'name', shown = [];
  const selected = new Set();
  const store = id => S3.stores.find(s => s.provider === id);
  const shortOf = id => S3.info({ provider: id }).short;

  // ---------- 목록 (여러 저장소를 한 화면에) ----------
  function index() {
    byKey = new Map(); files = new Map(); used = {}; oldBytes = 0;
    for (const { provider } of S3.stores) {
      used[provider] = 0;
      for (const v of raw[provider] || []) {
        const id = provider + '\n' + v.key;
        let e = byKey.get(id);
        if (!e) byKey.set(id, e = { s: provider, key: v.key, vers: [], cur: null });
        e.vers.push(v);
        used[provider] += v.size;
        if (v.latest && !v.marker) e.cur = v; else oldBytes += v.size;
      }
    }
    for (const [id, e] of byKey) if (e.cur && e.key.startsWith('files/')) files.set(id, { id, s: e.s, key: e.key, path: e.key.slice(6), size: e.cur.size, time: e.cur.time });
  }
  async function load() {
    $('sync').classList.add('spin');
    try {
      const list = S3.stores, results = await Promise.allSettled(list.map(s => S3.list(s)));
      down = new Set();
      let error = null;
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') raw[list[i].provider] = r.value;
        else { down.add(list[i].provider); error = r.reason; } // 안 닿는 곳은 마지막 목록을 그대로 보여 준다
      });
      index(); save(); listed = Date.now();
      if (error) throw error;
    } finally { $('sync').classList.remove('spin'); render(); }
  }
  // 부른 시점 이후의 목록을 돌려준다. 읽는 중이면 끝난 뒤 한 번 더 읽는다.
  let running = null, queued = null, listed = 0;
  // 같은 브라우저의 다른 탭과는 저장 작업을 한 줄로 세운다.
  const locked = fn => navigator.locks ? navigator.locks.request('poolbox-write', fn) : fn();
  const wrote = () => { try { localStorage.setItem('poolbox:wrote', Date.now()); } catch (_) {} };
  const stale = () => Date.now() - listed > 30000 || Number(localStorage.getItem('poolbox:wrote') || 0) > listed;
  function refresh() {
    if (!running) return (running = load().finally(() => { running = null; }));
    return queued || (queued = running.catch(() => {}).then(() => { queued = null; return refresh(); }));
  }
  // 한 곳이 안 닿아도 나머지는 계속 쓴다. 전부 안 닿을 때만 멈춘다.
  const sync = () => refresh().catch(e => { if (down.size === S3.stores.length) throw e; });
  const save = () => { try { localStorage.setItem(CACHE, JSON.stringify(raw)); } catch (_) {} };

  const parentOf = p => p.replace(/[^/]+\/?$/, '');
  const nameOf = p => p.replace(/\/$/, '').split('/').pop();

  function childrenOf(dir) {
    const dirs = new Map(), list = [];
    for (const f of files.values()) {
      const path = f.path;
      if (!path.startsWith(dir)) continue;
      const rest = path.slice(dir.length), cut = rest.indexOf('/');
      if (cut < 0) { if (!HIDDEN.has(rest)) list.push({ type: 'file', name: rest, ...f }); continue; }
      const name = rest.slice(0, cut);
      let d = dirs.get(name);
      if (!d) dirs.set(name, d = { type: 'dir', name, id: 'dir:' + dir + name + '/', path: dir + name + '/', size: 0, time: 0 });
      d.size += f.size; d.time = Math.max(d.time, f.time);
    }
    return [...dirs.values(), ...list];
  }
  function allDirs() {
    const set = new Set();
    for (const { path } of files.values()) for (let p = parentOf(path); p; p = parentOf(p)) set.add(p);
    return [...set].sort((a, b) => a.localeCompare(b, 'ko'));
  }
  function search(q) {
    const hit = s => s.toLowerCase().includes(q);
    const out = [];
    for (const d of allDirs()) if (hit(nameOf(d))) out.push({ type: 'dir', name: nameOf(d), id: 'dir:' + d, path: d, size: 0, time: 0 });
    for (const f of files.values()) { const name = nameOf(f.path); if (!HIDDEN.has(name) && hit(name)) out.push({ type: 'file', name, ...f }); }
    return out.slice(0, 500);
  }

  const b64u = s => s ? btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '-';
  const unb64u = s => s === '-' ? '' : new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

  function trashItems() {
    const map = new Map();
    for (const e of byKey.values()) {
      const key = e.key, m = e.cur && key.match(/^trash\/(\d+)\/([^/]+)\/(.+)$/);
      if (!m) continue;
      const [, ts, p, rest] = m, top = rest.split('/')[0], id = `trash/${ts}/${p}/${top}`;
      let it = map.get(id);
      if (!it) {
        let parent = '';
        try { parent = unb64u(p); } catch (_) {}
        map.set(id, it = { type: rest.includes('/') ? 'dir' : 'file', name: top, path: id, id, parent, size: 0, time: Number(ts), keys: [] });
      }
      it.size += e.cur.size; it.keys.push({ s: e.s, key });
    }
    return [...map.values()].sort((a, b) => b.time - a.time);
  }

  // ---------- 표시 ----------
  const fmtSize = n => n >= 1e9 ? (n / 1e9).toFixed(2) + 'GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'MB' : n >= 1e3 ? Math.round(n / 1e3) + 'KB' : n + 'B';
  const fmtDate = t => t ? new Date(t).toLocaleDateString('ko-KR', { year: '2-digit', month: 'numeric', day: 'numeric' }) : '';
  const EXT = {
    image: 'jpg jpeg png gif webp bmp svg heic heif avif', video: 'mp4 m4v mov webm', audio: 'mp3 m4a wav aac flac ogg',
    pdf: 'pdf', text: 'txt md csv json log js ts py html css xml yml yaml ini srt ps1', zip: 'zip 7z rar cbz', doc: 'doc docx xls xlsx ppt pptx hwp hwpx'
  };
  const extOf = n => n.includes('.') ? n.split('.').pop().toLowerCase() : '';
  const kindOf = n => Object.keys(EXT).find(k => EXT[k].split(' ').includes(extOf(n))) || 'file';
  const MIME = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', heic: 'image/heic', avif: 'image/avif', bmp: 'image/bmp',
    mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', aac: 'audio/aac', flac: 'audio/flac', ogg: 'audio/ogg',
    pdf: 'application/pdf', zip: 'application/zip'
  };
  const mimeOf = n => MIME[extOf(n)] || (kindOf(n) === 'text' ? 'text/plain; charset=utf-8' : 'application/octet-stream');

  const SVG = {
    dir: '<path d="M2.500 6.500A2 2 0 0 1 4.500 4.500h4.600c.5 0 1 .2 1.400.6L12 6.500h7.500a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#7aa7f7" stroke="none"/><path d="M2.500 9.500h19V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#4f86ee" stroke="none"/>',
    page: '<path d="M6 2.500h8.500L20 8v12a1.500 1.500 0 0 1-1.500 1.500h-12A1.500 1.500 0 0 1 5 20V3.500a1 1 0 0 1 1-1z" fill="var(--card)" stroke="currentColor" stroke-width="1.400"/><path d="M14.500 2.500V8H20" fill="none" stroke="currentColor" stroke-width="1.400"/>',
    down: '<path d="M12 4v11m-5-4 5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>',
    more: '<circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/>'
  };
  const svg = name => { const s = el('span', { className: 'svg' }); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[name]}</svg>`; return s; };
  // 사진 미리보기: 내려받기가 무료인 저장소만. B2는 내려받기 한도가 있어 아이콘으로 둔다.
  const thumbs = new Map();
  const thumbOk = it => it.type === 'file' && it.s && !['b2'].includes(it.s) && !down.has(it.s) && it.size <= 4e6 && kindOf(it.name) === 'image';
  const thumbKey = (s, key, size) => `2|${s}|${store(s)?.bucket}|${key}|${size}`;
  function icon(it) {
    const kind = it.type === 'dir' ? 'dir' : kindOf(it.name);
    const box = el('span', { className: 'ico k-' + kind });
    box.append(svg(kind === 'dir' ? 'dir' : 'page'));
    if (kind !== 'dir' && kind !== 'file') box.append(el('em', { textContent: extOf(it.name).slice(0, 4).toUpperCase() }));
    if (view !== 'trash' && thumbOk(it)) {
      const key = it.id + '|' + it.time;
      const img = el('img', { alt: '', loading: 'lazy', draggable: false, onerror: () => img.remove() });
      if (thumbs.has(key)) img.src = thumbs.get(key);
      else {
        // 6시간 단위로 같은 주소를 만들어 브라우저가 다시 받지 않게 한다.
        const now = new Date(Math.floor(Date.now() / 216e5) * 216e5);
        S3.url(store(it.s), it.key, { type: mimeOf(it.name), now }).then(u => { thumbs.set(key, u); img.src = u; }).catch(() => {});
      }
      box.append(img);
    }
    if (view !== 'trash' && it.type === 'file' && it.s && kind === 'video') {
      box.classList.add('vid');
      Thumbs.attach(box, thumbKey(it.s, it.key, it.size), down.has(it.s) ? null : () => S3.url(store(it.s), it.key, { type: mimeOf(it.name), expires: 3600 }));
    }
    return box;
  }

  const gb = n => fmtSize(n).replace(/(\.\d*?)0+(?=[A-Z])/, '$1').replace(/\.(?=[A-Z])/, '');
  const capOf = s => s.limit - (S3.info(s).reserve ?? RESERVE);
  function renderUsage() {
    const list = S3.stores;
    const meter = (label, n, limit, cap, note) => {
      const ratio = Math.min(1, n / limit);
      const fill = el('i', { className: n >= cap ? 'full' : ratio > .8 ? 'warn' : '' });
      fill.style.width = (ratio * 100).toFixed(1) + '%';
      return el('div', { className: 'meter' }, el('small', { textContent: `${label}${fmtSize(n)} / ${gb(limit)}` }), el('div', { className: 'bar' }, fill), ...(note ? [el('small', { className: 'cap', textContent: note })] : []));
    };
    const sum = f => list.reduce((a, s) => a + f(s), 0);
    const room = sum(s => Math.max(0, free(s)));
    const total = meter('', sum(s => used[s.provider] || 0), sum(s => s.limit) || 1, room ? Infinity : 0,
      room ? `${gb(sum(capOf))}에서 자동 차단 · ${gb(room)} 남음` : '가득 참 · 업로드 차단됨');
    total.classList.add('total');
    $('usage').replaceChildren(total, ...(list.length > 1 ? list.map(s => meter(shortOf(s.provider) + (down.has(s.provider) ? ' (연결 안 됨) ' : ' '), used[s.provider] || 0, s.limit, capOf(s))) : []));
  }
  const allFull = () => S3.stores.length > 0 && S3.stores.every(isFull);
  function renderBanner() {
    const list = S3.stores, full = list.filter(isFull), box = $('banner');
    const cap = list.reduce((a, s) => a + capOf(s), 0), sum = list.reduce((a, s) => a + (used[s.provider] || 0), 0);
    let kind = '', text = '';
    if (allFull()) { kind = 'full'; text = '저장 공간이 가득 찼어요. 추가 요금이 나오지 않게 새 업로드를 막았어요.'; }
    else if (full.length) { kind = 'warn'; text = `${full.map(s => shortOf(s.provider)).join(', ')}가 가득 찼어요. 새 파일은 다른 저장소에 담겨요.`; }
    else if (cap && sum / cap > .85) { kind = 'warn'; text = `저장 공간이 얼마 남지 않았어요 (${fmtSize(cap - sum)} 남음).`; }
    box.hidden = !text;
    box.className = kind;
    const trashed = text && view !== 'trash' && trashItems().length;
    box.replaceChildren(el('span', { textContent: text }), ...(trashed ? [el('button', { type: 'button', textContent: '휴지통 비우기', onclick: () => purge(trashItems()) })] : []));
    for (const id of ['add', 'add-dir', 'tab-add']) $(id).classList.toggle('blocked', allFull());
  }
  const refuseFull = () => blocked('저장 공간이 가득 찼어요. 무료 한도를 넘지 않게 업로드를 막았어요. 파일을 지우고 휴지통을 비우면 다시 올릴 수 있어요.');

  const VIEWS = { files: '내 파일', recent: '최근 항목', media: '사진·동영상', trash: '휴지통' };
  const flat = () => [...files.values()].filter(f => !HIDDEN.has(nameOf(f.path))).map(f => ({ type: 'file', name: nameOf(f.path), ...f })).sort((a, b) => b.time - a.time);
  let reverse = false, layout = { files: 'list', recent: 'list', media: 'grid', trash: 'list' };
  try { Object.assign(layout, JSON.parse(localStorage.getItem('poolbox:layout'))); } catch (_) {}
  function setLayout(v) { layout[view] = v; try { localStorage.setItem('poolbox:layout', JSON.stringify(layout)); } catch (_) {} render(); }

  function render() {
    renderUsage();
    renderBanner();
    $('title').textContent = query && view === 'files' ? '검색' : view === 'files' && cwd ? nameOf(cwd) : VIEWS[view];
    $('back').hidden = view !== 'files' || (!cwd && !query);
    $('app').classList.toggle('selecting', picking || selected.size > 0);
    $('select-mode').textContent = picking || selected.size ? '완료' : '선택';
    $('select-mode').hidden = view === 'trash';
    const trash = view === 'trash', browsing = view === 'files' && !query;
    let list = trash ? trashItems() : view === 'recent' ? flat().slice(0, 100) : view === 'media' ? flat().filter(i => ['image', 'video'].includes(kindOf(i.name))) : query ? search(query) : childrenOf(cwd);
    if (view === 'files') {
      const cmp = { name: (a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }), date: (a, b) => b.time - a.time, size: (a, b) => b.size - a.size }[sort];
      list.sort((a, b) => (a.type === b.type ? cmp(a, b) * (reverse ? -1 : 1) : a.type === 'dir' ? -1 : 1));
    }
    shown = list;
    for (const p of selected) if (!list.some(i => i.id === p)) selected.delete(p);

    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    const crumbs = $('crumbs');
    crumbs.replaceChildren();
    if (!browsing) crumbs.append(el('b', { textContent: query && view === 'files' ? `'${query}' 검색 결과 ${list.length}개` : VIEWS[view] }));
    else {
      const parts = cwd.split('/').filter(Boolean);
      ['', ...parts].forEach((name, i) => {
        const target = i ? parts.slice(0, i).join('/') + '/' : '';
        const b = el('button', { type: 'button', textContent: i ? name : '내 파일', className: i === parts.length ? 'here' : '', onclick: () => go(target) });
        dropTarget(b, target);
        if (i) crumbs.append(el('span', { textContent: '›' }));
        crumbs.append(b);
      });
    }
    $('tools').hidden = view !== 'files';
    $('empty-trash').hidden = !trash || !list.length;
    $('selbar').hidden = !selected.size;
    $('sel-count').textContent = `${selected.size}개 선택`;

    const grid = !trash && layout[view] === 'grid';
    $('as-list').classList.toggle('on', !grid);
    $('as-grid').classList.toggle('on', grid);
    $('as-list').parentElement.hidden = trash;
    $('list').className = grid ? 'grid' : '';
    $('cols').hidden = grid || !list.length;
    $('col-where').textContent = trash ? '원래 위치' : browsing ? '저장 위치' : '폴더';
    $('col-date').textContent = trash ? '삭제한 날짜' : '수정한 날짜';
    $('check-all').hidden = trash;
    $('check-all').checked = list.length > 0 && selected.size === list.length;
    document.querySelectorAll('[data-sort]').forEach(b => { b.dataset.dir = view === 'files' && b.dataset.sort === sort ? (reverse ? 'up' : 'down') : ''; });
    $('list').replaceChildren(...list.map(row));
    $('empty').hidden = !!list.length;
    const [head, sub] = trash ? ['휴지통이 비어 있어요', '삭제한 파일은 여기에서 되살릴 수 있어요'] : query ? ['찾는 파일이 없어요', '다른 이름으로 검색해 보세요']
      : view === 'media' ? ['사진·동영상이 없어요', '사진이나 동영상을 올리면 여기에 모여요'] : view === 'recent' ? ['최근 항목이 없어요', '파일을 올리면 여기에 보여요']
      : ['여기에 파일을 끌어다 놓으세요', '또는 업로드 버튼을 눌러 올려 주세요'];
    $('empty-head').textContent = head;
    $('empty-sub').textContent = sub;
  }

  function row(it) {
    const trash = view === 'trash', browsing = view === 'files' && !query;
    const folder = trash ? (it.parent ? it.parent.slice(0, -1) : '내 파일') : (parentOf(it.path).slice(0, -1) || '내 파일');
    const where = !browsing ? folder : it.s ? shortOf(it.s) : '';
    const size = it.type === 'file' || it.size ? fmtSize(it.size) : '빈 폴더';
    const sub = trash ? `${folder} · ${fmtDate(it.time)} 삭제 · ${fmtSize(it.size)}`
      : [browsing ? null : folder, size, fmtDate(it.time), browsing && it.s && S3.stores.length > 1 ? shortOf(it.s) : null].filter(Boolean).join(' · ');
    const check = el('input', { type: 'checkbox', checked: selected.has(it.id), onclick: e => e.stopPropagation(), onchange: e => { e.target.checked ? selected.add(it.id) : selected.delete(it.id); render(); } });
    check.setAttribute('aria-label', it.name + ' 선택');
    const button = (cls, title, name, fn) => { const b = el('button', { type: 'button', className: cls, title, onclick: e => { e.stopPropagation(); fn(e); } }, svg(name)); b.setAttribute('aria-label', title); return b; };
    const li = el('li', { tabIndex: 0, title: it.name, className: selected.has(it.id) ? 'sel' : '' },
      trash ? el('span') : check, icon(it),
      el('div', { className: 'who' }, el('strong', { textContent: it.name }), el('small', { textContent: !trash && layout[view] === 'grid' && desktop.matches ? size : sub })),
      el('span', { className: 'col', textContent: fmtDate(it.time) }), el('span', { className: 'col', textContent: it.type === 'dir' && !it.size ? '—' : fmtSize(it.size) }), el('span', { className: 'col', textContent: where || '—' }),
      el('span', { className: 'acts' },
        trash ? null : button('get', '내려받기', 'down', () => download([it])),
        button('more', '더 보기', 'more', e => menu(it, desktop.matches ? { x: e.clientX, y: e.clientY } : undefined))));
    const tap = () => {
      if (trash) return menu(it);
      if (picking) { selected.has(it.id) ? selected.delete(it.id) : selected.add(it.id); return render(); }
      it.type === 'dir' ? go(it.path) : Preview.open(it);
    };
    // 길게 누르기(터치)와 오른쪽 클릭(PC)으로 메뉴
    let press = null, held = false, touch = false;
    const release = () => { clearTimeout(press); li.classList.remove('press'); };
    li.onpointerdown = e => {
      held = false; touch = e.pointerType === 'touch';
      if (!trash && it.type === 'file' && isMedia(it)) Preview.sign(it).catch(() => {});
      if (!touch || e.target.closest('input,button')) return;
      const x = e.clientX, y = e.clientY;
      li.classList.add('press');
      press = setTimeout(() => { held = true; release(); navigator.vibrate?.(10); menu(it); }, 450);
      li.onpointermove = m => { if (Math.hypot(m.clientX - x, m.clientY - y) > 10) release(); };
    };
    li.onpointerup = li.onpointercancel = release;
    li.oncontextmenu = e => { e.preventDefault(); if (!touch) menu(it, { x: e.clientX, y: e.clientY }); };
    li.onclick = () => { if (held) { held = false; return; } tap(); };
    li.onkeydown = e => { if (e.key === 'Enter' && e.target === li) li.onclick(); };
    if (browsing && desktop.matches) {
      li.draggable = true;
      li.ondragstart = e => { dragging = selected.has(it.id) ? pick() : [it]; e.dataTransfer.setData('text/x-poolbox', '1'); e.dataTransfer.effectAllowed = 'move'; };
      li.ondragend = () => { dragging = null; };
      if (it.type === 'dir') dropTarget(li, it.path);
    }
    return li;
  }
  let dragging = null;
  function dropTarget(node, dir) {
    node.ondragover = e => { if (dragging) { e.preventDefault(); e.stopPropagation(); node.classList.add('over'); } };
    node.ondragleave = () => node.classList.remove('over');
    node.ondrop = e => { if (!dragging) return; e.preventDefault(); e.stopPropagation(); node.classList.remove('over'); const items = dragging; dragging = null; move(items, dir); };
  }
  const pick = () => shown.filter(i => selected.has(i.id));

  let picking = false;
  const desktop = matchMedia('(hover: hover) and (pointer: fine)');
  function slide(from) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('list').animate([{ transform: `translateX(${from}px)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 230, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function go(dir) {
    const deeper = dir.length > cwd.length;
    cwd = dir; view = 'files'; query = ''; $('search').value = ''; selected.clear(); picking = false;
    history.replaceState(null, '', '#' + encodeURIComponent(dir));
    render();
    $('main').scrollTop = 0;
    slide(deeper ? 48 : -48);
  }
  const up = () => { if (query) return go(cwd); if (view === 'files' && cwd) go(parentOf(cwd)); };

  // ---------- 알림·물음 ----------
  let toastTimer;
  function toast(msg, sticky) {
    const t = $('toast');
    clearTimeout(toastTimer);
    t.textContent = msg;
    t.hidden = !msg;
    if (msg && !sticky) toastTimer = setTimeout(() => { t.hidden = true; }, 4500);
  }
  // at이 있으면 PC에서는 마우스 옆에 작은 메뉴로 띄운다.
  function sheet({ title, text, input, options, at }) {
    const d = $('sheet');
    if (d.open) d.close();
    d.classList.toggle('popup', !!at);
    d.style.left = d.style.top = '';
    return new Promise(resolve => {
      const field = input === undefined ? null : el('input', { type: 'text', value: input, autocomplete: 'off' });
      let result = null;
      const buttons = options.map(o => el('button', {
        type: o.primary ? 'submit' : 'button', className: [o.primary && 'primary', o.danger && 'danger'].filter(Boolean).join(' '), textContent: o.label,
        onclick: e => { e.preventDefault(); result = field && o.primary ? field.value : o.value; o.run?.(); d.close(); }
      }));
      $('sheet-body').replaceChildren(
        el('h2', { textContent: title }), text ? el('p', { textContent: text }) : '',
        field || '', el('div', { className: 'choices' + (options.length > 3 ? ' tall' : '') }, ...buttons));
      d.addEventListener('close', () => resolve(result), { once: true });
      d.showModal();
      if (at) { d.style.left = Math.max(8, Math.min(at.x, innerWidth - d.offsetWidth - 8)) + 'px'; d.style.top = Math.max(8, Math.min(at.y, innerHeight - d.offsetHeight - 8)) + 'px'; }
      // 바깥을 '눌렀다 뗀' 경우만 닫는다. 길게 누른 손을 떼는 순간 닫히면 안 된다.
      const outside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right); };
      let began = false;
      d.onpointerdown = e => { began = outside(e); };
      d.onclick = e => { if (began && outside(e)) d.close(); };
      if (field) { field.focus(); const dot = input.lastIndexOf('.'); field.setSelectionRange(0, dot > 0 ? dot : input.length); }
    });
  }
  const CANCEL = { label: '취소', value: null };

  async function menu(it, at) {
    const options = view === 'trash'
      ? [{ label: '복원', value: 'restore' }, { label: '완전히 삭제', value: 'purge', danger: true }]
      : [{ label: it.type === 'dir' ? '열기' : '미리보기', value: 'open' }, ...(view !== 'files' || query ? [{ label: '위치 열기', value: 'at' }] : []), { label: it.type === 'dir' ? 'ZIP으로 내려받기' : '내려받기', value: 'down' }, { label: '이름 바꾸기', value: 'rename' }, { label: '이동', value: 'move' }, { label: '삭제', value: 'del', danger: true }];
    const act = await sheet({ title: it.name, options: at ? options : [...options, CANCEL], at });
    if (act === 'open') it.type === 'dir' ? go(it.path) : Preview.open(it);
    if (act === 'down') download([it]);
    if (act === 'at') go(parentOf(it.path));
    if (act === 'rename') rename(it);
    if (act === 'move') pickDir([it]);
    if (act === 'del') remove([it]);
    if (act === 'restore') restore(it);
    if (act === 'purge') purge([it]);
  }

  // ---------- 파일 작업 ----------
  function clean(name) {
    const s = String(name).normalize('NFC').replace(/[\u0000-\u001f\u007f\\/]/g, '_').trim();
    if (!s || s === '.' || s === '..' || HIDDEN.has(s)) throw new Error('쓸 수 없는 이름이에요');
    if (new TextEncoder().encode(s).length > 240) throw new Error('이름이 너무 길어요');
    return s;
  }
  function unique(dir, name, taken = new Set(childrenOf(dir).map(i => i.name.toLowerCase()))) {
    const dot = name.lastIndexOf('.'), base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
    let out = name;
    for (let n = 2; taken.has(out.toLowerCase()); n++) out = `${base} (${n})${ext}`;
    taken.add(out.toLowerCase());
    return out;
  }
  // 파일 하나 = { s: 저장소, key }
  const keysOf = it => it.type === 'file' ? [{ s: it.s, key: it.key }] : [...files.values()].filter(f => f.path.startsWith(it.path)).map(f => ({ s: f.s, key: f.key }));
  function need(id) {
    const s = store(id);
    if (!s || down.has(id)) throw new Error(`${shortOf(id)}에 연결이 안 돼서 지금은 바꿀 수 없어요`);
    return s;
  }
  async function erase({ s, key }) {
    if (kindOf(key) === 'video') Thumbs.drop(thumbKey(s, key, sizeOf({ s, key })));
    for (const v of byKey.get(s + '\n' + key)?.vers || []) await S3.del(need(s), key, v.vid);
  }
  async function pool(list, fn, label) {
    let next = 0, done = 0, failed = null;
    await Promise.all(Array.from({ length: Math.min(4, list.length) }, async () => {
      while (next < list.length && !failed) {
        const item = list[next++];
        try { await fn(item); } catch (e) { failed = e; }
        if (label) toast(`${label} ${++done}/${list.length}`, true);
      }
    }));
    if (failed) throw failed;
  }
  // 저장소 안 복사는 원본을 지우기 전까지 두 벌이 된다. 그 순간에도 한도를 넘지 않게 한다.
  const sizeOf = p => byKey.get(p.s + '\n' + p.key)?.cur?.size || 0;
  const copyRoom = id => { const s = store(id); return s ? s.limit - (S3.info(s).reserve === 0 ? 0 : HARD) - (used[id] || 0) : 0; };
  const canCopy = list => list.every(p => sizeOf(p) <= copyRoom(p.s));
  async function relocate(pairs, label) {
    if (!canCopy(pairs)) throw new FullError('공간이 모자라서 멈췄어요. 옮기는 동안 파일이 잠깐 두 벌이 되는데 그만큼 자리가 없어요. 휴지통을 비우거나 파일을 지워 주세요');
    const total = {};
    for (const p of pairs) total[p.s] = (total[p.s] || 0) + sizeOf(p);
    const tight = Object.keys(total).some(id => total[id] > copyRoom(id));
    const one = async p => {
      await S3.copy(need(p.s), p.key, p.to); wrote();
      if (kindOf(p.key) === 'video') await Thumbs.move(thumbKey(p.s, p.key, sizeOf(p)), thumbKey(p.s, p.to, sizeOf(p)));
      await erase(p);
    };
    if (!tight) return pool(pairs, one, label);
    // 자리가 빠듯하면 하나씩: 복사 → 원본 삭제 → 다음
    let n = 0;
    for (const p of pairs) { await one(p); toast(`${label} ${++n}/${pairs.length}`, true); }
  }
  // 새로 담을 수 있는 남은 공간
  const free = s => capOf(s) - (used[s.provider] || 0);
  const isFull = s => free(s) <= 0;
  const roomiest = () => S3.stores.filter(s => !down.has(s.provider)).sort((a, b) => free(b) - free(a))[0];
  const marker = dir => { const s = roomiest(); if (!s) throw new Error('연결된 저장소가 없어요'); return S3.put(s, `files/${dir}.keep`, new Blob([]), 'application/octet-stream'); };
  async function keepDirs(dirs) {
    for (const dir of new Set(dirs)) if (dir && ![...files.values()].some(f => f.path.startsWith(dir))) await marker(dir);
  }
  class FullError extends Error {}
  const blocked = text => sheet({ title: '저장 공간이 모자라요', text, options: [{ label: '확인', value: null, primary: true }] });

  let working = false;
  async function job(label, fn, keep = []) {
    if (working) return toast('다른 작업이 끝난 뒤에 해 주세요');
    working = true;
    toast(label + '…', true);
    try {
      await locked(async () => { await sync(); await fn(); wrote(); });
      await sync();
      if (keep.length) { await keepDirs(keep); await sync(); }
      selected.clear();
      toast(label + ' 완료');
    } catch (e) {
      await refresh().catch(() => {});
      if (e instanceof FullError) { toast(''); blocked(e.message); } else toast(e.message);
    } finally { working = false; render(); }
  }

  async function newFolder() {
    const name = await sheet({ title: '새 폴더', input: '새 폴더', options: [{ label: '만들기', primary: true }, CANCEL] });
    if (name === null) return;
    const dir = cwd;
    job('폴더 만들기', () => marker(`${dir}${unique(dir, clean(name))}/`));
  }
  async function rename(it) {
    const input = await sheet({ title: '이름 바꾸기', input: it.name, options: [{ label: '바꾸기', primary: true }, CANCEL] });
    if (input === null || input === it.name) return;
    job('이름 바꾸기', async () => {
      const dir = parentOf(it.path);
      const taken = new Set(childrenOf(dir).filter(i => i.path !== it.path).map(i => i.name.toLowerCase()));
      const name = clean(input);
      if (taken.has(name.toLowerCase())) throw new Error('같은 이름이 이미 있어요');
      const base = `files/${it.path}`, to = `files/${dir}${name}${it.type === 'dir' ? '/' : ''}`;
      await relocate(keysOf(it).map(k => ({ ...k, to: to + k.key.slice(base.length) })), '이름 바꾸는 중');
    });
  }
  async function pickDir(items) {
    const bad = d => items.some(i => (i.type === 'dir' && d.startsWith(i.path)) || parentOf(i.path) === d);
    const options = ['', ...allDirs()].filter(d => !bad(d)).map(d => ({ label: d ? '내 파일 / ' + d.slice(0, -1).split('/').join(' / ') : '내 파일', value: 'd:' + d }));
    if (!options.length) return toast('옮길 다른 폴더가 없어요. 새 폴더를 먼저 만들어 주세요');
    const v = await sheet({ title: '어디로 옮길까요?', options: [...options, CANCEL] });
    if (v !== null) move(items, v.slice(2));
  }
  function move(items, dest) {
    items = items.filter(i => parentOf(i.path) !== dest && !(i.type === 'dir' && dest.startsWith(i.path)));
    if (!items.length) return;
    job('이동', async () => {
      const taken = new Set(childrenOf(dest).map(i => i.name.toLowerCase())), pairs = [];
      for (const it of items) {
        const base = `files/${it.path}`, to = `files/${dest}${unique(dest, it.name, taken)}${it.type === 'dir' ? '/' : ''}`;
        pairs.push(...keysOf(it).map(k => ({ ...k, to: to + k.key.slice(base.length) })));
      }
      await relocate(pairs, '옮기는 중');
    }, items.map(i => parentOf(i.path)));
  }
  async function remove(items) {
    const what = items.length === 1 ? `'${items[0].name}'` : `${items.length}개 항목`;
    const room = canCopy(items.flatMap(keysOf));
    const v = await sheet({ title: what + ' 삭제할까요?',
      text: room ? '휴지통으로 옮겨요. 휴지통을 비우기 전까지는 용량을 계속 차지해요.' : '저장소가 가득 차서 휴지통으로 옮길 자리가 없어요. 완전 삭제만 할 수 있고 되돌릴 수 없어요.',
      options: [room && { label: '휴지통으로', value: 'trash', primary: true }, { label: room ? '바로 완전 삭제' : '완전 삭제', value: 'gone', danger: true }, CANCEL].filter(Boolean) });
    if (!v) return;
    const parents = items.map(i => parentOf(i.path));
    job('삭제', async () => {
      if (v === 'gone') return pool(items.flatMap(keysOf), erase, '지우는 중');
      const ts = Date.now(), pairs = [];
      for (const it of items) {
        const parent = parentOf(it.path), base = `files/${parent}`, to = `trash/${ts}/${b64u(parent)}/`;
        pairs.push(...keysOf(it).map(k => ({ ...k, to: to + k.key.slice(base.length) })));
      }
      await relocate(pairs, '휴지통으로');
    }, parents);
  }
  function restore(it) {
    job('복원', async () => {
      const name = unique(it.parent, it.name);
      const base = it.path, to = `files/${it.parent}${name}`;
      await relocate(it.keys.map(k => ({ ...k, to: to + k.key.slice(base.length) })), '복원하는 중');
    });
  }
  async function purge(items) {
    const what = items.length === 1 ? `'${items[0].name}'` : `휴지통의 ${items.length}개 항목`;
    const v = await sheet({ title: what + ' 완전히 지울까요?', text: '되돌릴 수 없어요.', options: [{ label: '완전히 삭제', value: true, danger: true }, CANCEL] });
    if (v) job('완전 삭제', () => pool(items.flatMap(i => i.keys), erase, '지우는 중'));
  }

  // ---------- 올리기 ----------
  let queue = [], uploading = false, stopping = false;
  async function addUploads(list) { // [{ file, rel }] rel은 지금 폴더 기준 경로
    if (!list.length) return;
    try {
      await sync();
      const dir = cwd, taken = new Set(childrenOf(dir).map(i => i.name.toLowerCase())), tops = new Map();
      const big = list.find(x => x.file.size > MAXFILE);
      if (big) throw new Error(`'${big.file.name}'은 4.9GB가 넘어서 올릴 수 없어요`);
      // 파일마다 남은 공간이 가장 큰 곳을 고른다. 쪼개 담지는 않는다.
      const room = S3.stores.filter(s => !down.has(s.provider)).map(s => ({ s: s.provider, left: free(s) - queue.filter(q => q.s === s.provider).reduce((a, q) => a + q.file.size, 0) }));
      const home = new Map();
      for (const x of [...list].sort((a, b) => b.file.size - a.file.size)) {
        const best = room.sort((a, b) => b.left - a.left)[0];
        if (!best || best.left < x.file.size) throw new FullError(`'${x.file.name}'(${fmtSize(x.file.size)})을 담을 자리가 없어서 올리지 않았어요. 남은 공간: ${room.map(r => `${shortOf(r.s)} ${fmtSize(Math.max(0, r.left))}`).join(', ') || '없음'}. 무료 한도 0.2GB 앞에서 자동으로 막아요.`);
        best.left -= x.file.size;
        home.set(x, best.s);
      }
      for (const x of list) {
        const { file, rel } = x;
        const parts = rel.split('/').filter(Boolean).map(clean);
        if (!parts.length || HIDDEN.has(parts.at(-1)) || parts.at(-1) === '.DS_Store') continue;
        const top = parts[0];
        if (parts.length > 1) { if (!tops.has(top)) tops.set(top, unique(dir, top, taken)); parts[0] = tops.get(top); }
        else parts[0] = unique(dir, top, taken);
        queue.push({ file, path: dir + parts.join('/'), s: home.get(x) });
      }
      run();
    } catch (e) { if (e instanceof FullError) blocked(e.message); else toast(e.message); }
  }
  let history_ = []; // 이번 올리기의 결과 (목록 창에 보여 준다)
  function upPanel(current, ratio) {
    const done = history_.filter(h => h.ok).length, failed = history_.length - done, waiting = queue.length - (current ? 1 : 0);
    const total = history_.length + queue.length;
    $('up-name').textContent = queue.length ? `${total}개 중 ${history_.length + 1}번째 올리는 중` : failed ? `${done}개 완료, ${failed}개 실패` : `${done}개 업로드 완료`;
    $('up-pct').textContent = queue.length ? Math.round(ratio * 100) + '%' : '';
    $('up-fill').style.width = total ? ((history_.length + (current ? ratio : 0)) / total * 100) + '%' : '0';
    const line = (name, state, cls) => el('li', { className: cls }, el('span', { textContent: name }), el('small', { textContent: state }));
    $('up-list').replaceChildren(
      ...(current ? [line(nameOf(current.path), Math.round(ratio * 100) + '%', 'now')] : []),
      ...[...history_].reverse().slice(0, 30).map(h => line(h.name, h.ok ? '완료' : h.why, h.ok ? 'ok' : 'bad')),
      ...(waiting > 0 ? [line(`대기 ${waiting}개`, '', 'wait')] : []));
    $('up-stop').textContent = queue.length ? '중지' : '닫기';
  }
  let upHide;
  async function run() {
    if (uploading) return;
    uploading = true; stopping = false; history_ = [];
    clearTimeout(upHide);
    let lock = null;
    try { lock = await navigator.wakeLock?.request('screen'); } catch (_) {}
    $('up').hidden = false;
    while (queue.length && !stopping) {
      const q = queue[0], name = nameOf(q.path);
      upPanel(q, 0);
      try {
        await locked(async () => {
          // 올리기 직전에 다시 확인한다. 그사이 다른 기기·탭이 채웠을 수 있다.
          if (stale() || q.file.size > 100e6) await sync();
          let s = need(q.s);
          if (q.file.size > free(s)) {
            s = roomiest();
            if (!s || q.file.size > free(s)) throw new FullError('가득 차서 막았어요');
          }
          const key = 'files/' + q.path, id = s.provider + '\n' + key;
          await S3.put(s, key, q.file, q.file.type || mimeOf(name), r => upPanel(q, r));
          if (kindOf(name) === 'video') Thumbs.fromFile(thumbKey(s.provider, key, q.file.size), q.file);
          wrote(); listed = Date.now();
          used[s.provider] += q.file.size; files.set(id, { id, s: s.provider, key, path: q.path, size: q.file.size, time: Date.now() });
        });
        history_.push({ name, ok: true });
        render();
      } catch (e) { history_.push({ name, ok: false, why: e.message }); }
      queue.shift();
    }
    queue = []; uploading = false;
    const done = history_.filter(h => h.ok).length, failed = history_.filter(h => !h.ok);
    upPanel(null, 0);
    lock?.release().catch(() => {});
    await refresh().catch(() => {});
    toast(failed.length ? `${done}개 올림, ${failed.length}개 실패: ${failed.at(-1).why}` : `${done}개 올렸어요`);
    if (!failed.length) upHide = setTimeout(() => { if (!uploading) $('up').hidden = true; }, 4000);
  }
  async function walk(entry, prefix, out) {
    if (entry.isFile) { out.push({ file: await new Promise((res, rej) => entry.file(res, rej)), rel: prefix + entry.name }); return; }
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
      if (!batch.length) break;
      for (const child of batch) await walk(child, prefix + entry.name + '/', out);
    }
  }

  // ---------- 내려받기 ----------
  function saveAs(href, name) {
    const a = el('a', { href, download: name, rel: 'noopener' });
    document.body.append(a); a.click(); a.remove();
  }
  async function download(items) {
    try {
      if (items.length === 1 && items[0].type === 'file') return saveAs(await S3.url(need(items[0].s), items[0].key, { download: items[0].name }), items[0].name);
      const list = [], names = new Set();
      for (const it of items) for (const k of keysOf(it)) {
        if (HIDDEN.has(nameOf(k.key))) continue;
        let name = k.key.slice(('files/' + parentOf(it.path)).length);
        if (names.has(name)) name = `${shortOf(k.s)}/${name}`;
        names.add(name);
        list.push({ ...k, name });
      }
      const total = list.reduce((a, x) => a + (byKey.get(x.s + '\n' + x.key)?.cur?.size || 0), 0);
      if (!list.length) throw new Error('내려받을 파일이 없어요');
      if (total > 1e9) throw new Error('묶음이 1GB를 넘어요. 나눠서 받아 주세요');
      let i = 0;
      for (const x of list) { toast(`ZIP 묶는 중 ${++i}/${list.length}`, true); x.blob = await (await S3.get(need(x.s), x.key)).blob(); }
      const zipName = (items.length === 1 ? items[0].name : 'Poolbox') + '.zip';
      const href = URL.createObjectURL(await Zip.build(list));
      saveAs(href, zipName);
      setTimeout(() => URL.revokeObjectURL(href), 60000);
      toast('ZIP을 받았어요');
    } catch (e) { toast(e.message); }
  }

  // ---------- 미리보기 ----------
  const isMedia = it => ['image', 'video'].includes(kindOf(it.name));
  const Preview = (() => {
    let item = null, turn = 0;
    // 영상은 앱을 새로 켤 때마다 음소거로 시작한다. 소리를 켠 선택은 기기에 저장하지 않는다.
    let muted = true;
    const box = () => $('pv-body'), dlg = $('preview'), stage = $('pv-stage');
    // 누르는 순간 바로 재생되게 사진·영상 주소는 미리 서명해 둔다.
    const ready = new Map(), keyOf = it => it.id + '|' + it.time;
    async function sign(it) {
      const url = await S3.url(need(it.s), it.key, { type: mimeOf(it.name) });
      ready.set(keyOf(it), { url, at: Date.now() });
      return url;
    }
    const signed = it => { const c = ready.get(keyOf(it)); return c && Date.now() - c.at < 6 * 3600e3 ? c.url : null; };
    // 사진·영상을 보는 중이면 사진·영상끼리만 넘긴다.
    const siblings = () => shown.filter(i => i.type === 'file' && (!isMedia(item) || isMedia(i)));
    const say = text => box().replaceChildren(el('p', { textContent: text }));
    function media(it, src) {
      const video = kindOf(it.name) === 'video';
      // playsInline: 아이폰에서 재생하자마자 전체화면으로 넘어가지 않고 이 화면 안에서 재생한다.
      // 작은 썸네일을 늘려 보여 주지 않고, 원본의 첫 장면을 그대로 띄운다(#t는 아이폰이 첫 장면을 그리게 한다).
      const node = video ? el('video', { src: src + '#t=0.001', preload: 'auto', controls: true, autoplay: true, muted, playsInline: true }) : el('img', { src, alt: it.name });
      const size = (w, h) => { if (item === it && w) $('pv-res').textContent = `${w}×${h} · ${fmtSize(it.size)}`; };
      if (video) node.onvolumechange = () => { muted = node.muted; };
      if (video) node.onloadedmetadata = () => size(node.videoWidth, node.videoHeight);
      else node.onload = () => size(node.naturalWidth, node.naturalHeight);
      node.onerror = () => say('이 기기에서는 열 수 없는 형식이에요. 내려받아서 열어 주세요');
      box().replaceChildren(node);
      if (video) node.play().catch(() => {});
      const list = siblings(), i = list.findIndex(x => x.id === it.id);
      if (i >= 0) for (const d of [1, -1]) { const x = list[(i + d + list.length) % list.length]; if (isMedia(x) && !signed(x)) sign(x).catch(() => {}); }
    }
    async function open(it) {
      item = it;
      const mine = ++turn, kind = kindOf(it.name), big = isMedia(it);
      if (!dlg.open) { dlg.showModal(); history.pushState({ pv: 1 }, ''); }
      dlg.classList.toggle('media', big); dlg.classList.remove('bare');
      if (!big) dlg.classList.remove('full');
      $('pv-full').hidden = !big; fullLabel();
      $('pv-name').textContent = it.name; $('pv-res').textContent = '';
      $('pv-share').hidden = !navigator.canShare || it.size > 300e6;
      $('pv-share').textContent = '공유';
      $('pv-share').onclick = () => prepare(it);
      if (big && signed(it)) return media(it, signed(it));
      say('불러오는 중…');
      try {
        let node;
        const src = await sign(it);
        if (mine !== turn) return;
        if (big) return media(it, src);
        if (kind === 'audio') node = el('audio', { src, controls: true }); // 갑자기 소리가 나지 않게 재생은 직접 누른다
        else if (kind === 'pdf') node = el('div', { className: 'pdf' }, el('a', { href: src, target: '_blank', rel: 'noopener', textContent: '새 창에서 열기' }), el('iframe', { src, title: it.name }));
        else if (kind === 'text' && it.size <= 1e6) node = el('pre', { textContent: await (await S3.get(need(it.s), it.key)).text() });
        else node = el('p', { textContent: `이 형식은 미리보기가 안 돼요 (${fmtSize(it.size)}). 내려받아서 열어 주세요` });
        if (mine !== turn) return;
        box().replaceChildren(node);
      } catch (e) { if (mine === turn) say(e.message); }
    }
    // 아이폰은 누른 직후에만 공유창이 열려서, 받아 두고 한 번 더 누르게 한다.
    async function prepare(it) {
      const b = $('pv-share'), mine = turn;
      b.textContent = '준비 중…'; b.onclick = null;
      try {
        const file = new File([await (await S3.get(need(it.s), it.key)).blob()], it.name, { type: mimeOf(it.name) });
        if (mine !== turn) return;
        if (!navigator.canShare({ files: [file] })) throw new Error('이 형식은 공유가 안 돼요');
        b.textContent = '보내기';
        b.onclick = () => navigator.share({ files: [file] }).catch(() => {});
      } catch (e) { b.textContent = '공유'; b.onclick = () => prepare(it); toast(e.message); }
    }
    // 전체화면은 이 단추를 눌렀을 때만. 처음에는 큰 창으로 연다.
    const fullLabel = () => { $('pv-full').textContent = document.fullscreenElement || dlg.classList.contains('full') ? '작게' : '전체화면'; };
    $('pv-full').onclick = () => {
      const v = box().querySelector('video');
      if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
      if (stage.requestFullscreen) return stage.requestFullscreen().catch(() => {});
      // 아이폰: 영상은 기본 재생기로, 사진은 화면에 꽉 채운다.
      if (v?.webkitEnterFullscreen) { try { return v.webkitEnterFullscreen(); } catch (_) {} }
      dlg.classList.toggle('full'); fullLabel();
    };
    function step(d) {
      const list = siblings(), i = list.findIndex(x => x.id === item?.id);
      if (i >= 0 && list.length > 1) open(list[(i + d + list.length) % list.length]);
    }
    $('pv-close').onclick = () => dlg.close();
    dlg.addEventListener('close', () => {
      turn++; box().replaceChildren(); dlg.classList.remove('full', 'bare');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (history.state?.pv) history.back();
    });
    // 브라우저 뒤로 가기는 앱을 벗어나지 않고 미리보기만 닫는다.
    addEventListener('popstate', () => { if (dlg.open) dlg.close(); });
    // 전체화면에서 빠져나오면 큰 창으로 돌아온다.
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement === stage && !dlg.open) document.exitFullscreen().catch(() => {});
      fullLabel();
    });
    // 큰 창 바깥의 어두운 곳을 누르면 닫는다.
    let outside = false;
    dlg.addEventListener('pointerdown', e => { outside = e.target === dlg; });
    dlg.addEventListener('click', e => { if (outside && e.target === dlg) dlg.close(); });
    box().addEventListener('click', e => { if (e.target.tagName === 'IMG') dlg.classList.toggle('bare'); });
    $('pv-prev').onclick = () => step(-1);
    $('pv-next').onclick = () => step(1);
    $('pv-down').onclick = () => download([item]);
    dlg.addEventListener('keydown', e => { if (e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    // 휴대폰에서 앱을 벗어났다 돌아오면 새로 켠 것처럼 다시 음소거한다.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden' || !matchMedia('(pointer: coarse)').matches) return;
      muted = true;
      const v = box().querySelector('video');
      if (v) v.muted = true;
    });
    return { open, sign };
  })();

  // ---------- 연결 ----------
  function screen(adding) {
    const show = adding || !S3.on;
    $('app').hidden = show;
    $('connect').hidden = !show;
    $('connect-back').hidden = !S3.on;
  }
  async function connect(make) {
    const msg = $('connect-msg');
    msg.textContent = '연결하는 중…';
    try {
      const list = [].concat(make());
      const names = list.filter(n => store(n.provider) && store(n.provider).bucket !== n.bucket).map(n => S3.info(n).name);
      if (names.length && !await sheet({ title: `${names.join(', ')}를 바꿀까요?`, text: '같은 회사는 하나만 붙일 수 있어요. 지금 버킷의 파일은 지워지지 않지만 목록에서 빠져요.', options: [{ label: '바꾸기', value: true, primary: true }, CANCEL] })) { msg.textContent = ''; return; }
      for (const s of list) await S3.add(s);
      msg.textContent = '';
      $('code').value = ''; $('manual').reset();
      screen(); go('');
      await refresh();
      navigator.storage?.persist?.();
    } catch (e) { msg.textContent = e.message; }
  }
  const fromForm = () => S3.normalize(Object.fromEntries(new FormData($('manual'))));

  function settings() {
    $('set-stores').replaceChildren(...S3.stores.map(s => el('li', {},
      el('div', { className: 'who' }, el('strong', { textContent: S3.info(s).name }), el('small', { textContent: `${s.bucket} · ${fmtSize(used[s.provider] || 0)} / ${gb(s.limit)} · ${gb(capOf(s))}에서 차단` })),
      el('button', { type: 'button', textContent: '한도', onclick: () => editLimit(s) }),
      el('button', { type: 'button', className: 'danger', textContent: '연결 끊기', onclick: () => disconnect(s) }))));
    $('set-old').hidden = !oldBytes;
    $('set-old').textContent = `숨은 옛 버전 지우기 (${fmtSize(oldBytes)})`;
    $('settings').showModal();
  }
  async function editLimit(s) {
    $('settings').close();
    const max = S3.info(s).limit / 1e9;
    const v = await sheet({ title: `${S3.info(s).name} 한도 (GB)`, text: `최대 ${max}GB. 지금은 ${gb(capOf(s))}에서 업로드·복사를 막아요. 같은 계정을 다른 곳에서도 쓰면 낮춰 주세요.`, input: String(s.limit / 1e9), options: [{ label: '저장', primary: true }, CANCEL] });
    if (v === null) return;
    if (!(Number(v) >= 0.3)) return toast('0.3 이상의 숫자를 넣어 주세요');
    S3.setLimit(s.provider, Number(v)); render(); toast(Number(v) > max ? `최대 ${max}GB까지만 돼요` : '한도를 바꿨어요');
  }
  async function disconnect(s) {
    $('settings').close();
    const ok = await sheet({ title: `이 기기에서 ${S3.info(s).name} 연결을 끊을까요?`, text: '저장소의 파일은 그대로 남아요. 다시 쓰려면 연결 코드가 필요해요.', options: [{ label: '연결 끊기', value: true, danger: true }, CANCEL] });
    if (!ok) return;
    S3.remove(s.provider); delete raw[s.provider]; down.delete(s.provider); index(); save();
    screen(); if (S3.on) render(); else loadScript();
  }

  let script = '';
  async function loadScript() {
    try { script = (await (await fetch('setup-b2.ps1')).text()).replace('__ORIGIN__', location.origin); } catch (_) {}
  }
  async function copyText(button, text, done) {
    try { await navigator.clipboard.writeText(text); button.textContent = done; }
    catch (_) { $('ps-text').value = text; $('ps-text').hidden = false; $('ps-text').scrollIntoView(); $('ps-text').select(); }
  }
  const corsJson = () => JSON.stringify([{ AllowedOrigins: [location.origin], AllowedMethods: ['GET', 'PUT', 'HEAD', 'DELETE'], AllowedHeaders: ['content-type', 'range', 'x-amz-copy-source'], ExposeHeaders: ['ETag'], MaxAgeSeconds: 3600 }], null, 2);

  function init() {
    $('code-go').onclick = () => connect(() => S3.decodeCode($('code').value));
    $('manual').onsubmit = e => { e.preventDefault(); connect(fromForm); };
    $('qr-scan').onclick = () => Pair.scan(code => connect(() => S3.decodeCode(code)));
    $('scan-close').onclick = Pair.stop;
    $('scan').addEventListener('close', Pair.stop);
    $('connect-back').onclick = () => { screen(); render(); };
    $('copy-ps').onclick = async e => {
      const b = e.target;
      if (!script) await loadScript();
      copyText(b, script, '복사했어요. PowerShell에 붙여넣고 Enter');
    };
    $('copy-cors').onclick = e => copyText(e.target, corsJson(), '복사했어요. R2 CORS 칸에 붙여넣기');
    $('copy-cmd').onclick = async e => {
      const b = e.target;
      try { await copyText(b, await S3.corsCommand(fromForm(), location.origin), '복사했어요. PowerShell에 붙여넣고 Enter'); $('connect-msg').textContent = ''; }
      catch (err) { $('connect-msg').textContent = err.message; }
    };

    document.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => {
      if (b.dataset.view === 'files' && view === 'files') return go('');
      view = b.dataset.view; query = ''; $('search').value = ''; selected.clear(); picking = false; render(); $('main').scrollTop = 0;
    }; });
    $('back').onclick = up;
    $('select-mode').onclick = () => { if (picking || selected.size) { picking = false; selected.clear(); } else picking = true; render(); };
    $('tab-gear').onclick = () => settings();
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    $('tab-add').onclick = () => sheet({ title: cwd ? nameOf(cwd) + '에 추가' : '내 파일에 추가', text: ios ? "영상 원본을 지키려면 사진 앱에서 '파일에 저장'한 뒤 '파일 선택'으로 올려 주세요. 사진 보관함에서 바로 고르면 아이폰이 압축할 수 있어요." : undefined, options: [
      { label: '사진·파일 올리기', run: () => { if (view !== 'files') go(cwd); allFull() ? setTimeout(refuseFull) : $('pick').click(); } },
      { label: '새 폴더', value: 'dir' }, CANCEL] }).then(v => { if (v === 'dir') { if (view !== 'files') go(cwd); newFolder(); } });

    // 왼쪽 끝에서 밀면 뒤로, 맨 위에서 당기면 새로 고침
    const main = $('main'), ptr = $('ptr');
    let start = null;
    main.addEventListener('touchstart', e => { const t = e.touches[0]; start = { x: t.clientX, y: t.clientY, top: main.scrollTop <= 0, edge: t.clientX < 32, pull: 0 }; }, { passive: true });
    main.addEventListener('touchmove', e => {
      if (!start?.top) return;
      const t = e.touches[0], dy = t.clientY - start.y;
      start.pull = Math.abs(t.clientX - start.x) < dy ? Math.min(110, dy * .6) : 0;
      ptr.style.height = start.pull + 'px'; ptr.style.opacity = start.pull / 60;
    }, { passive: true });
    main.addEventListener('touchend', e => {
      if (!start) return;
      const t = e.changedTouches[0], dx = t.clientX - start.x, dy = Math.abs(t.clientY - start.y);
      if (start.edge && dx > 70 && dy < 60) up();
      if (start.pull > 55) refresh().then(() => toast('새로 고쳤어요')).catch(err => toast(err.message));
      ptr.style.height = '0px'; ptr.style.opacity = 0; start = null;
    }, { passive: true });
    let sx = null, sy = 0;
    $('pv-body').addEventListener('touchstart', e => {
      const t = e.touches[0], zoomed = (window.visualViewport?.scale || 1) > 1.05;
      const bar = e.target.tagName === 'VIDEO' && t.clientY > e.target.getBoundingClientRect().bottom - 80; // 재생 막대
      sx = e.touches.length === 1 && !zoomed && !bar ? t.clientX : null; sy = t.clientY;
    }, { passive: true });
    // 좌우로 밀면 다음·이전, 사진·영상은 아래로 밀거나 왼쪽 끝에서 밀면 닫힌다.
    $('pv-body').addEventListener('touchend', e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, big = $('preview').classList.contains('media');
      if (big && ((dy > 90 && dy > Math.abs(dx) * 1.5) || (sx < 28 && dx > 70 && Math.abs(dy) < 60))) $('pv-close').click();
      else if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) $(dx < 0 ? 'pv-next' : 'pv-prev').click();
      sx = null;
    }, { passive: true });

    // PC 단축키
    addEventListener('keydown', e => {
      if ($('app').hidden || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && view !== 'trash') { e.preventDefault(); shown.forEach(i => selected.add(i.id)); render(); }
      else if (e.key === 'Escape') { selected.clear(); picking = false; render(); }
      else if (e.key === 'Backspace') { e.preventDefault(); up(); }
      else if (e.key === 'Delete' && view !== 'trash' && selected.size) remove(pick());
      else if (e.key === 'F2' && view === 'files' && selected.size === 1) rename(pick()[0]);
    });
    $('search').oninput = e => { query = e.target.value.trim().normalize('NFC').toLowerCase(); view = 'files'; selected.clear(); render(); };
    $('sort').onchange = e => { sort = e.target.value; reverse = false; render(); };
    $('sync').onclick = () => refresh().then(() => toast('새로 고쳤어요')).catch(e => toast(e.message));
    $('mkdir').onclick = newFolder;
    $('add').onclick = () => allFull() ? refuseFull() : $('pick').click();
    $('add-dir').onclick = () => allFull() ? refuseFull() : $('pick-dir').click();
    $('manage').onclick = () => settings();
    $('as-list').onclick = () => setLayout('list');
    $('as-grid').onclick = () => setLayout('grid');
    document.querySelectorAll('[data-sort]').forEach(b => { b.onclick = () => {
      if (view !== 'files') return;
      reverse = sort === b.dataset.sort && !reverse; sort = b.dataset.sort; $('sort').value = sort; render();
    }; });
    $('check-all').onchange = e => { shown.forEach(i => e.target.checked ? selected.add(i.id) : selected.delete(i.id)); render(); };
    if (!('webkitdirectory' in $('pick-dir')) || matchMedia('(pointer: coarse)').matches) $('add-dir').hidden = true;
    for (const id of ['pick', 'pick-dir']) $(id).onchange = e => {
      const list = [...e.target.files].map(file => ({ file, rel: file.webkitRelativePath || file.name }));
      e.target.value = '';
      addUploads(list);
    };
    $('up-stop').onclick = () => { if (!uploading) return ($('up').hidden = true); stopping = true; toast('지금 파일까지만 올리고 멈출게요', true); };
    $('sel-down').onclick = () => download(pick());
    $('sel-move').onclick = () => pickDir(pick());
    $('sel-del').onclick = () => remove(pick());
    $('sel-none').onclick = () => { selected.clear(); render(); };
    $('empty-trash').onclick = () => purge(trashItems());

    let depth = 0;
    const fromOutside = e => S3.on && !$('app').hidden && !dragging && e.dataTransfer?.types.includes('Files');
    addEventListener('dragenter', e => { if (fromOutside(e)) { depth++; $('drop').hidden = false; } });
    addEventListener('dragleave', e => { if (fromOutside(e) && --depth <= 0) $('drop').hidden = true; });
    addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
    addEventListener('drop', async e => {
      if (!fromOutside(e)) return;
      e.preventDefault(); depth = 0; $('drop').hidden = true;
      if (view !== 'files' || query) go(cwd);
      const entries = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
      const files_ = [...e.dataTransfer.files], out = [];
      try {
        if (entries.length) for (const entry of entries) await walk(entry, '', out);
        else out.push(...files_.map(file => ({ file, rel: file.name })));
      } catch (_) { return toast('폴더를 읽지 못했어요'); }
      addUploads(out);
    });

    $('gear').onclick = settings;
    $('set-add').onclick = () => { $('settings').close(); $('connect-msg').textContent = ''; loadScript(); screen(true); };
    $('set-close').onclick = () => $('settings').close();
    $('settings').addEventListener('close', Pair.hide);
    $('qr-show').onclick = Pair.show;
    $('code-copy').onclick = () => navigator.clipboard.writeText(S3.encodeCode(S3.stores)).then(() => toast('연결 코드를 복사했어요. 남에게 보내지 마세요'), () => toast('복사하지 못했어요'));
    $('set-old').onclick = async () => {
      $('settings').close();
      const ok = await sheet({ title: '옛 버전을 지울까요?', text: '지금 보이는 파일과 휴지통은 그대로 두고, 화면에 안 보이는 이전 버전만 지워요. 되돌릴 수 없어요.', options: [{ label: '지우기', value: true, danger: true }, CANCEL] });
      if (ok) job('옛 버전 정리', async () => {
        const old = [...byKey.values()].flatMap(e => e.vers.filter(v => v !== e.cur).map(v => ({ s: e.s, key: e.key, vid: v.vid })));
        await pool(old, o => S3.del(need(o.s), o.key, o.vid), '지우는 중');
      });
    };

    addEventListener('beforeunload', e => { if (uploading || working) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') Pair.stop();
      else if (S3.on && !uploading && !working) refresh().catch(() => {});
    });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

    screen();
    if (S3.on) {
      try { raw = JSON.parse(localStorage.getItem(CACHE)) || {}; index(); } catch (_) { raw = {}; }
      try { cwd = decodeURIComponent(location.hash.slice(1)); } catch (_) {}
      render();
      refresh().catch(e => toast(e.message));
    } else loadScript();
  }
  init();
})();
