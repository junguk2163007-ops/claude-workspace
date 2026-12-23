(() => {
  const MARGIN = 20e6;       // 한도 앞에서 남겨 두는 여유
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
      index(); save();
      if (error) throw error;
    } finally { $('sync').classList.remove('spin'); render(); }
  }
  // 부른 시점 이후의 목록을 돌려준다. 읽는 중이면 끝난 뒤 한 번 더 읽는다.
  let running = null, queued = null;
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

  const ICON = {
    dir: '<path d="M3 6.5A1.5 1.5 0 0 1 4.500 5h5l2 2.500h8A1.500 1.500 0 0 1 21 9v9a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18z" fill="currentColor"/>',
    page: '<path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.600"/><path d="M14 3v4h4" fill="none" stroke="currentColor" stroke-width="1.600"/>'
  };
  function icon(it) {
    const kind = it.type === 'dir' ? 'dir' : kindOf(it.name);
    const s = el('span', { className: 'ico k-' + kind });
    s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${kind === 'dir' ? ICON.dir : ICON.page}</svg>`;
    if (kind !== 'dir' && kind !== 'file') s.append(el('em', { textContent: extOf(it.name).slice(0, 4).toUpperCase() }));
    return s;
  }

  function renderUsage() {
    const list = S3.stores;
    const bar = (label, n, limit) => {
      const ratio = Math.min(1, n / limit);
      const fill = el('i', { className: ratio > .95 ? 'full' : ratio > .8 ? 'warn' : '' });
      fill.style.width = (ratio * 100).toFixed(1) + '%';
      return el('div', { className: 'meter' }, el('small', { textContent: `${label} ${fmtSize(n)} / ${fmtSize(limit).replace('.00', '')}` }), el('div', { className: 'bar' }, fill));
    };
    const total = bar(list.length > 1 ? '합계' : '', list.reduce((a, s) => a + (used[s.provider] || 0), 0), list.reduce((a, s) => a + s.limit, 0) || 1);
    total.classList.add('total');
    $('usage').replaceChildren(total, ...(list.length > 1 ? list.map(s => bar(shortOf(s.provider) + (down.has(s.provider) ? ' (연결 안 됨)' : ''), used[s.provider] || 0, s.limit)) : []));
  }

  function render() {
    renderUsage();
    $('title').textContent = view === 'trash' ? '휴지통' : query ? '검색' : cwd ? nameOf(cwd) : '내 파일';
    $('back').hidden = view !== 'files' || (!cwd && !query);
    $('app').classList.toggle('selecting', picking || selected.size > 0);
    $('select-mode').textContent = picking || selected.size ? '완료' : '선택';
    $('select-mode').hidden = view === 'trash';
    const trash = view === 'trash';
    let list = trash ? trashItems() : query ? search(query) : childrenOf(cwd);
    if (!trash) {
      const cmp = { name: (a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }), date: (a, b) => b.time - a.time, size: (a, b) => b.size - a.size }[sort];
      list.sort((a, b) => (a.type === b.type ? cmp(a, b) : a.type === 'dir' ? -1 : 1));
    }
    shown = list;
    for (const p of selected) if (!list.some(i => i.id === p)) selected.delete(p);

    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    const crumbs = $('crumbs');
    crumbs.replaceChildren();
    if (trash) crumbs.append(el('b', { textContent: '휴지통' }));
    else if (query) crumbs.append(el('b', { textContent: `'${query}' 검색 결과 ${list.length}개` }));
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
    $('tools').hidden = trash;
    $('empty-trash').hidden = !trash || !list.length;
    $('selbar').hidden = !selected.size;
    $('sel-count').textContent = `${selected.size}개 선택`;

    $('list').replaceChildren(...list.map(row));
    const empty = $('empty');
    empty.hidden = !!list.length;
    empty.textContent = trash ? '휴지통이 비어 있어요' : query ? '찾는 파일이 없어요' : '비어 있어요. 파일을 끌어다 놓거나 + 버튼으로 올려 주세요';
  }

  function row(it) {
    const trash = view === 'trash';
    const sub = trash ? `${it.parent ? it.parent.slice(0, -1) : '내 파일'} · ${fmtDate(it.time)} 삭제 · ${fmtSize(it.size)}`
      : [query ? (parentOf(it.path).slice(0, -1) || '내 파일') : null, it.type === 'file' || it.size ? fmtSize(it.size) : '빈 폴더', fmtDate(it.time), it.s && S3.stores.length > 1 ? shortOf(it.s) : null].filter(Boolean).join(' · ');
    const check = el('input', { type: 'checkbox', checked: selected.has(it.id), onclick: e => e.stopPropagation(), onchange: e => { e.target.checked ? selected.add(it.id) : selected.delete(it.id); render(); } });
    check.setAttribute('aria-label', it.name + ' 선택');
    const li = el('li', { tabIndex: 0 },
      trash ? el('span') : check, icon(it),
      el('div', { className: 'who' }, el('strong', { textContent: it.name }), el('small', { textContent: sub })),
      el('button', { type: 'button', className: 'more', textContent: '⋯', title: '더 보기', onclick: e => { e.stopPropagation(); menu(it); } }));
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
    if (!trash && desktop.matches) {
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
      : [{ label: it.type === 'dir' ? '열기' : '미리보기', value: 'open' }, { label: it.type === 'dir' ? 'ZIP으로 내려받기' : '내려받기', value: 'down' }, { label: '이름 바꾸기', value: 'rename' }, { label: '이동', value: 'move' }, { label: '삭제', value: 'del', danger: true }];
    const act = await sheet({ title: it.name, options: at ? options : [...options, CANCEL], at });
    if (act === 'open') it.type === 'dir' ? go(it.path) : Preview.open(it);
    if (act === 'down') download([it]);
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
  async function erase({ s, key }) { for (const v of byKey.get(s + '\n' + key)?.vers || []) await S3.del(need(s), key, v.vid); }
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
  // 복사가 끝난 것만 원본을 지우므로, 중간에 끊겨도 파일은 남는다.
  const relocate = (pairs, label) => pool(pairs, async p => { await S3.copy(need(p.s), p.key, p.to); await erase(p); }, label);
  // 남은 공간이 가장 큰 저장소
  const free = s => s.limit - MARGIN - (used[s.provider] || 0);
  const roomiest = () => S3.stores.filter(s => !down.has(s.provider)).sort((a, b) => free(b) - free(a))[0];
  const marker = dir => { const s = roomiest(); if (!s) throw new Error('연결된 저장소가 없어요'); return S3.put(s, `files/${dir}.keep`, new Blob([]), 'application/octet-stream'); };
  async function keepDirs(dirs) {
    for (const dir of new Set(dirs)) if (dir && ![...files.values()].some(f => f.path.startsWith(dir))) await marker(dir);
  }

  let working = false;
  async function job(label, fn, keep = []) {
    if (working) return toast('다른 작업이 끝난 뒤에 해 주세요');
    working = true;
    toast(label + '…', true);
    try {
      await sync();
      await fn();
      await sync();
      if (keep.length) { await keepDirs(keep); await sync(); }
      selected.clear();
      toast(label + ' 완료');
    } catch (e) {
      await refresh().catch(() => {});
      toast(e.message);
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
    const v = await sheet({ title: what + ' 삭제할까요?', text: '휴지통으로 옮겨요. 휴지통을 비우기 전까지는 용량을 계속 차지해요.', options: [{ label: '휴지통으로', value: 'trash', primary: true }, { label: '바로 완전 삭제', value: 'gone', danger: true }, CANCEL] });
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
        if (!best || best.left < x.file.size) throw new Error(`공간이 모자라서 올리지 않았어요 ('${x.file.name}' ${fmtSize(x.file.size)}, 남은 공간 ${room.map(r => `${shortOf(r.s)} ${fmtSize(Math.max(0, r.left))}`).join(', ') || '없음'})`);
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
    } catch (e) { toast(e.message); }
  }
  async function run() {
    if (uploading) return;
    uploading = true; stopping = false;
    let lock = null, done = 0, failed = 0, last = '';
    try { lock = await navigator.wakeLock?.request('screen'); } catch (_) {}
    $('up').hidden = false;
    while (queue.length && !stopping) {
      const q = queue[0], name = nameOf(q.path);
      const show = r => { $('up-name').textContent = `${done + 1}/${done + queue.length + failed} ${name}`; $('up-pct').textContent = Math.round(r * 100) + '%'; $('up-fill').style.width = (r * 100) + '%'; };
      show(0);
      try {
        const key = 'files/' + q.path, id = q.s + '\n' + key;
        await S3.put(need(q.s), key, q.file, q.file.type || mimeOf(name), show);
        done++;
        used[q.s] += q.file.size; files.set(id, { id, s: q.s, key, path: q.path, size: q.file.size, time: Date.now() });
        render();
      } catch (e) { failed++; last = e.message; }
      queue.shift();
    }
    queue = []; uploading = false;
    $('up').hidden = true;
    lock?.release().catch(() => {});
    await refresh().catch(() => {});
    toast(failed ? `${done}개 올림, ${failed}개 실패: ${last}` : `${done}개 올렸어요`);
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
  const Preview = (() => {
    let item = null, turn = 0;
    const box = () => $('pv-body');
    async function open(it) {
      item = it;
      const mine = ++turn, kind = kindOf(it.name);
      if (!$('preview').open) $('preview').showModal();
      $('pv-name').textContent = it.name;
      $('pv-share').hidden = !navigator.canShare || it.size > 300e6;
      $('pv-share').textContent = '공유';
      $('pv-share').onclick = () => prepare(it);
      box().replaceChildren(el('p', { textContent: '불러오는 중…' }));
      try {
        let node;
        const src = await S3.url(need(it.s), it.key, { type: mimeOf(it.name) });
        if (kind === 'image') node = el('img', { src, alt: it.name });
        else if (kind === 'video') node = el('video', { src, controls: true, playsInline: true, autoplay: true });
        else if (kind === 'audio') node = el('audio', { src, controls: true, autoplay: true });
        else if (kind === 'pdf') node = el('div', { className: 'pdf' }, el('a', { href: src, target: '_blank', rel: 'noopener', textContent: '새 창에서 열기' }), el('iframe', { src, title: it.name }));
        else if (kind === 'text' && it.size <= 1e6) node = el('pre', { textContent: await (await S3.get(need(it.s), it.key)).text() });
        else node = el('p', { textContent: `이 형식은 미리보기가 안 돼요 (${fmtSize(it.size)}). 내려받아서 열어 주세요` });
        if (mine !== turn) return;
        if (node.tagName === 'IMG' || node.tagName === 'VIDEO') node.onerror = () => box().replaceChildren(el('p', { textContent: '이 기기에서는 열 수 없는 형식이에요. 내려받아서 열어 주세요' }));
        box().replaceChildren(node);
      } catch (e) { if (mine === turn) box().replaceChildren(el('p', { textContent: e.message })); }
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
    function step(d) {
      const list = shown.filter(i => i.type === 'file'), i = list.findIndex(x => x.id === item?.id);
      if (i >= 0 && list.length > 1) open(list[(i + d + list.length) % list.length]);
    }
    $('pv-close').onclick = () => $('preview').close();
    $('preview').addEventListener('close', () => { turn++; box().replaceChildren(); });
    $('pv-prev').onclick = () => step(-1);
    $('pv-next').onclick = () => step(1);
    $('pv-down').onclick = () => download([item]);
    $('preview').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    return { open };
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
      el('div', { className: 'who' }, el('strong', { textContent: S3.info(s).name }), el('small', { textContent: `${s.bucket} · ${fmtSize(used[s.provider] || 0)} / ${fmtSize(s.limit).replace('.00', '')}` })),
      el('button', { type: 'button', className: 'danger', textContent: '연결 끊기', onclick: () => disconnect(s) }))));
    $('set-old').hidden = !oldBytes;
    $('set-old').textContent = `숨은 옛 버전 지우기 (${fmtSize(oldBytes)})`;
    $('settings').showModal();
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
    $('tab-add').onclick = () => sheet({ title: cwd ? nameOf(cwd) + '에 추가' : '내 파일에 추가', options: [
      { label: '사진·파일 올리기', run: () => { if (view === 'trash') go(cwd); $('pick').click(); } },
      { label: '새 폴더', value: 'dir' }, CANCEL] }).then(v => { if (v === 'dir') { if (view === 'trash') go(cwd); newFolder(); } });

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
    let sx = null;
    $('pv-body').addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    $('pv-body').addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 70) $(dx < 0 ? 'pv-next' : 'pv-prev').click(); sx = null; }, { passive: true });

    // PC 단축키
    addEventListener('keydown', e => {
      if ($('app').hidden || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && view === 'files') { e.preventDefault(); shown.forEach(i => selected.add(i.id)); render(); }
      else if (e.key === 'Escape') { selected.clear(); picking = false; render(); }
      else if (e.key === 'Backspace') { e.preventDefault(); up(); }
      else if (e.key === 'Delete' && view === 'files' && selected.size) remove(pick());
      else if (e.key === 'F2' && view === 'files' && selected.size === 1) rename(pick()[0]);
    });
    $('search').oninput = e => { query = e.target.value.trim().normalize('NFC').toLowerCase(); view = 'files'; selected.clear(); render(); };
    $('sort').onchange = e => { sort = e.target.value; render(); };
    $('sync').onclick = () => refresh().then(() => toast('새로 고쳤어요')).catch(e => toast(e.message));
    $('mkdir').onclick = newFolder;
    $('add').onclick = () => $('pick').click();
    $('add-dir').onclick = () => $('pick-dir').click();
    if (!('webkitdirectory' in $('pick-dir')) || matchMedia('(pointer: coarse)').matches) $('add-dir').hidden = true;
    for (const id of ['pick', 'pick-dir']) $(id).onchange = e => {
      const list = [...e.target.files].map(file => ({ file, rel: file.webkitRelativePath || file.name }));
      e.target.value = '';
      addUploads(list);
    };
    $('up-stop').onclick = () => { stopping = true; toast('지금 파일까지만 올리고 멈출게요', true); };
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
      if (view === 'trash' || query) go(cwd);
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
