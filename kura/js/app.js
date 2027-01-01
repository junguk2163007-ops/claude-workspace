// 서재, 가져오기, 클라우드 작업, 사이트 탭
(() => {
  const VERSION = 19;   // 게시할 때마다 sw.js의 V와 함께 올린다
  const $ = id => document.getElementById(id);
  const IMG = /\.(jpe?g|png|gif|webp|avif|bmp)$/i;
  const VID = /\.(mp4|m4v|mov|webm|mkv|avi)$/i;
  const ARC = /\.(zip|cbz)$/i;
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', avi: 'video/x-msvideo', zip: 'application/zip', cbz: 'application/zip' };
  const ext = n => (n.split('.').pop() || '').toLowerCase();
  const coll = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
  const byName = (a, b) => coll.compare(a.name, b.name);
  const fmt = n => n >= 1e9 ? (n / 1e9).toFixed(2) + 'GB' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'MB' : Math.max(1, Math.round(n / 1e3)) + 'KB';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el[k] = v;
      else if (k === 'class') el.className = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.filter(x => x != null && x !== false));
    return el;
  }

  const state = { local: new Map(), cloud: [], progress: {}, path: [], filter: 'all', q: '', used: null, dirty: new Set(), locked: new Map(), autoError: '', picked: null, series: null };
  const holding = new Set();   // 바꿔치기 중이라 기존 것을 지울 때까지 올리지 않는 새 항목

  let toastTimer;
  function toast(text, ms = 3500) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }
  const hideToast = () => { $('toast').hidden = true; };
  const fail = e => toast(e?.message || '문제가 생겼어요', 6000);

  // ---------- 목록 합치기 ----------
  function items() {
    const map = new Map();
    for (const c of state.cloud) map.set(c.id, { ...c, cloud: c, local: null });
    for (const l of state.local.values()) {
      const m = map.get(l.id);
      if (m) m.local = l;
      else map.set(l.id, { ...l, local: l, cloud: null });
    }
    return [...map.values()];
  }
  const find = id => items().find(x => x.id === id);
  const inFolder = (it, path) => path.every((p, i) => it.path[i] === p);
  const passes = it => (state.filter === 'all' || (state.filter === 'device' ? it.local : it.cloud)) && (!colorOnly || colorOf(it) === true);

  // ---------- 컬러 웹툰만 보기 ----------
  let colorOnly = false, scanning = false;
  try { colorOnly = localStorage.getItem('kura:color') === '1'; } catch (_) {}
  // 손으로 고친 값이 있으면 그것이 먼저다. 아직 모르면 undefined.
  function colorOf(it) {
    if (it.kind !== 'book') return false;
    const hand = [it.local, it.cloud].find(x => x?.colorBy === 'hand');
    return hand ? hand.color : it.local?.color ?? it.cloud?.color;
  }
  async function setColor(id, color) {
    const it = find(id);
    if (!it) return;
    if (it.cloud && !it.local && !(Cloud.on && navigator.onLine)) return toast('클라우드에 있는 것은 인터넷이 연결돼야 바꿀 수 있어요', 6000);
    if (it.cloud && Cloud.on && navigator.onLine) {
      state.cloud = (await Cloud.updateIndex(list => list.map(x => x.id === id ? { ...x, color, colorBy: 'hand' } : x))).items;
      await Store.set('cloudIndex', state.cloud);
    }
    await patch(id, { color, colorBy: 'hand' });
    render();
    toast(color ? '컬러로 표시했어요' : '흑백으로 표시했어요');
  }
  // 아직 모르는 책을 확인한다. 클라우드에만 있는 것은 필터를 켰을 때만 읽는다(데이터를 쓰므로).
  async function scanColors(withCloud) {
    if (scanning) return;
    scanning = true;
    const found = new Map();
    try {
      const reach = withCloud && Cloud.on && navigator.onLine;
      for (const it of items()) {
        if (it.kind !== 'book') continue;
        const known = colorOf(it);
        if (known !== undefined) { if (it.cloud && it.cloud.color === undefined) found.set(it.id, known); continue; }
        if (!it.local && !reach) continue;
        try {
          const color = await Color.book(await pagesOf(it));
          found.set(it.id, color);
          if (it.local) await patch(it.id, { color });
          else state.cloud = state.cloud.map(x => x.id === it.id ? { ...x, color } : x);
          if (colorOnly) render();
        } catch (_) {}   // 읽지 못한 것은 다음에 다시
      }
      // 클라우드 목록에도 적어 두면 다른 기기는 다시 읽지 않는다.
      const inCloud = new Set(state.cloud.map(x => x.id));
      if (Cloud.on && navigator.onLine && [...found.keys()].some(id => inCloud.has(id))) {
        state.cloud = (await Cloud.updateIndex(list => list.map(x => found.has(x.id) && x.colorBy !== 'hand' ? { ...x, color: found.get(x.id) } : x))).items;
        await Store.set('cloudIndex', state.cloud);
      }
    } catch (_) {} finally {
      scanning = false;
      render();
    }
  }
  const unknownColors = () => items().filter(x => x.kind === 'book' && colorOf(x) === undefined).length;

  // ---------- 그리기 ----------
  function percent(it) {
    const p = state.progress[it.id];
    if (!p) return 0;
    if (it.kind === 'video') return p.dur ? Math.min(1, p.t / p.dur) : 0;
    if (p.done) return 1;
    return p.page ? Math.min(1, (p.page + 1) / (p.total || it.pages || 1)) : 0;
  }

  // 서재는 카드 또는 목록으로 본다. 고른 쪽은 이 기기에 기억한다.
  let asList = false;
  try { asList = localStorage.getItem('kura:list') === '1'; } catch (_) {}

  let sortBy = 'name';   // name | size | recent
  try { sortBy = localStorage.getItem('kura:sort') || 'name'; } catch (_) {}
  // 폴더·시리즈의 '최근'은 안에 든 것 중 가장 늦게 넣은 것.
  const newest = list => list.reduce((t, x) => Math.max(t, x.addedAt || 0), 0);
  const order = () => sortBy === 'size' ? (a, b) => b.size - a.size || byName(a, b)
    : sortBy === 'recent' ? (a, b) => (b.addedAt || 0) - (a.addedAt || 0) || byName(a, b) : byName;
  let shownIds = [];

  // 선택 중에는 누르면 고르고, 아니면 연다.
  function pick(ids) {
    const all = ids.every(id => state.picked.has(id));
    ids.forEach(id => all ? state.picked.delete(id) : state.picked.add(id));
    render();
  }

  function card(it, line, picking) {
    const where = it.local && it.cloud ? ['both', '기기+클라우드'] : state.locked.has(it.id) && Cloud.on ? ['lock', '🔒 못 올림'] : it.local ? ['dev', '기기'] : ['cld', '클라우드'];
    const pct = percent(it);
    const badge = h('span', { class: 'badge ' + where[0] }, where[1]);
    const video = it.kind === 'video';
    const facts = [line && video && '▶ 영상', it.pages ? it.pages + '쪽' : null, fmt(it.size), line && pct > 0 && (pct >= 1 ? '다 봄' : Math.max(1, Math.round(pct * 100)) + '%')];
    const on = picking && state.picked.has(it.id);
    const tap = picking ? () => pick([it.id]) : () => openItem(it.id);
    const cover = h('button', { class: 'cover', 'aria-label': it.name + (picking ? ' 선택' : ' 열기'), 'aria-pressed': picking ? String(on) : null, onclick: tap },
      it.thumb ? h('img', { src: it.thumb, alt: '', loading: 'lazy' }) : h('span', { class: 'ph' }, video ? '▶' : '📖'),
      !line && badge,
      !line && video && h('span', { class: 'kind' }, '▶ 영상'),
      pct > 0 && h('span', { class: 'bar' }, h('i', { style: `width:${Math.round(pct * 100)}%` })));
    const star = !picking && starButton(it.id, it.name);
    return h('div', { class: 'card' + (line ? ' line' : '') + (on ? ' sel' : ''), 'data-id': it.id },
      picking && h('span', { class: 'tick', 'aria-hidden': 'true' }),
      line ? cover : h('div', { class: 'frame' }, cover, star),
      h('div', { class: 'info' },
        h('div', { class: 'txt', onclick: tap },
          h('div', { class: 'name', title: it.name }, it.name),
          h('div', { class: 'meta' }, line && badge, facts.filter(Boolean).join(' · '))),
        line && star,
        line && !picking && h('button', { class: 'trash', 'aria-label': it.name + ' 삭제', onclick: () => askDelete([it.id]).catch(fail) }, '🗑'),
        !picking && h('button', { class: 'more', 'aria-label': it.name + ' 메뉴', onclick: () => itemMenu(it.id) }, '⋯')));
  }

  // 폴더의 대표 그림: 폴더 바로 안의 것 중 이름이 가장 앞선 것, 없으면 하위 폴더에서. 그림이 있는 것만 쓴다.
  const coverOf = list => list.filter(x => x.thumb).sort((a, b) => a.path.length - b.path.length || coll.compare(a.path.join('/'), b.path.join('/')) || byName(a, b))[0];

  // ---------- 시리즈 묶음 ----------
  // 보기만 묶는다. 파일과 자리는 그대로이고, 푼 것은 이 기기에 기억한다.
  const ungroup = Object.assign({ keys: [], ids: [] }, read('kura:ungroup', {}));
  const saveUngroup = () => { try { localStorage.setItem('kura:ungroup', JSON.stringify(ungroup)); } catch (_) {} };
  const seriesKey = it => { const s = Series.parse(it.name); return s ? [it.kind, it.path.join('/'), s.key].join('\n') : null; };
  const grouped = it => { const k = seriesKey(it); return k && !ungroup.keys.includes(k) && !ungroup.ids.includes(it.id) ? k : null; };
  const byVolume = (a, b) => (Series.parse(a.name)?.vol || 0) - (Series.parse(b.name)?.vol || 0) || byName(a, b);

  function groupCard({ type, name, size, ids, cover: thumb, icon, label, count, key, enter: open, menu }) {
    const picking = !!state.picked, on = picking && ids.every(id => state.picked.has(id));
    const enter = () => { open(); render(); $('library').scrollTop = 0; };
    const tap = picking ? () => pick(ids) : enter;
    const cover = h('button', { class: 'cover', 'aria-label': name + ' ' + label + (picking ? ' 선택' : ' 열기'), 'aria-pressed': picking ? String(on) : null, onclick: tap },
      thumb ? h('img', { src: thumb.thumb, alt: '', loading: 'lazy' }) : h('span', { class: 'ph' }, icon),
      thumb && !asList && h('span', { class: 'badge' }, `${icon} ${label}`));
    const star = !picking && starButton(key, name + ' ' + label);
    return h('div', { class: 'card group ' + type + (asList ? ' line' : '') + (on ? ' sel' : '') },
      picking && h('span', { class: 'tick', 'aria-hidden': 'true' }),
      asList ? cover : h('div', { class: 'frame' }, cover, star),
      h('div', { class: 'info' },
        h('div', { class: 'txt', onclick: tap }, h('div', { class: 'name', title: name }, name), h('div', { class: 'meta' }, (asList && thumb ? icon + ' ' : '') + `${count} · ${fmt(size)}`)),
        asList && star,
        asList && !picking && h('button', { class: 'trash', 'aria-label': name + ' ' + label + ' 삭제', onclick: () => askDelete(ids).catch(fail) }, '🗑'),
        !picking && h('button', { class: 'more', 'aria-label': name + ' ' + label + ' 메뉴', onclick: menu }, '⋯')));
  }

  const folderCard = (f, path = [...state.path, f.name]) => groupCard({
    type: 'folder', name: f.name, size: f.size, ids: f.ids, cover: coverOf(f.items), icon: '📁', label: '폴더', count: `${f.ids.length}개`,
    key: folderKey(path), enter: () => { state.path = [...path]; }, menu: () => folderMenu(path)
  });

  const seriesCard = g => groupCard({
    type: 'series', name: g.name, size: g.size, ids: g.members.map(x => x.id), cover: g.members.find(x => x.thumb), icon: '📚', label: '시리즈',
    count: g.members.length + (g.members[0].kind === 'video' ? '편' : '권'),
    key: seriesStar(g.key), enter: () => { state.path = [...g.members[0].path]; state.series = g.key; }, menu: () => seriesMenu(g)
  });

  // ---------- 별표 ----------
  // 항목·폴더·시리즈마다 {on, at}으로 적는다. 클라우드를 연결한 기기끼리는 나중에 바꾼 쪽을 따른다.
  const stars = read('kura:stars', {});
  const saveStars = () => { try { localStorage.setItem('kura:stars', JSON.stringify(stars)); } catch (_) {} };
  const starred = key => !!stars[key]?.on;
  const folderKey = path => 'd:' + path.join('/');
  const seriesStar = key => 's:' + key;
  const starLabel = key => starred(key) ? '★ 별표 해제' : '☆ 별표';
  const starButton = (key, name) => h('button', {
    type: 'button', class: 'star' + (starred(key) ? ' on' : ''), 'aria-pressed': String(starred(key)),
    'aria-label': name + (starred(key) ? ' 별표 해제' : ' 별표'), title: starred(key) ? '별표 해제' : '별표', onclick: () => toggleStar(key)
  }, starred(key) ? '★' : '☆');
  function toggleStar(key) {
    stars[key] = { on: !starred(key), at: Date.now() };
    saveStars();
    render();
    pushStars().catch(() => toast('별표를 클라우드에 아직 맞추지 못했어요. 다음에 읽을 때 다시 맞춰요', 6000));
  }
  async function pushStars() {
    if (!Cloud.on || !navigator.onLine) return;
    const there = await Cloud.writeStars(cur => newer(cur, stars));
    Object.assign(stars, newer(stars, there));
    saveStars();
  }

  // 별표한 것만 모은 카드들. 폴더가 먼저, 나머지는 지금 고른 정렬 순서.
  function starredCards(all) {
    const shown = all.filter(passes), folders = [], rest = [];
    for (const [key, v] of Object.entries(stars)) {
      if (!v.on) continue;
      if (key.startsWith('d:')) {
        const path = key.slice(2).split('/'), inside = shown.filter(it => it.path.length >= path.length && inFolder(it, path));
        if (!inside.length) continue;
        const f = { name: path[path.length - 1], size: inside.reduce((s, x) => s + x.size, 0), ids: inside.map(x => x.id), items: inside, addedAt: newest(inside) };
        folders.push({ ...f, draw: () => folderCard(f, path) });
      } else if (key.startsWith('s:')) {
        const members = shown.filter(it => grouped(it) === key.slice(2)).sort(byVolume);
        if (members.length < 2) continue;
        const g = { key: key.slice(2), members, name: Series.parse(members[0].name).title, size: members.reduce((s, x) => s + x.size, 0) };
        rest.push({ name: g.name, size: g.size, addedAt: newest(members), draw: () => seriesCard(g) });
      }
    }
    rest.push(...shown.filter(it => starred(it.id)).map(it => ({ name: it.name, size: it.size, addedAt: it.addedAt, draw: () => card(it, asList, false) })));
    return [...folders.sort(order()), ...rest.sort(order())].map(x => x.draw());
  }

  function seriesMenu({ key, name, members }) {
    const up = members.filter(it => it.local && !it.cloud), down = members.filter(it => it.cloud && !it.local);
    sheet(name, [
      [starLabel(seriesStar(key)), () => toggleStar(seriesStar(key))],
      ['묶음 풀기 (낱개로 보기)', () => { ungroup.keys.push(key); saveUngroup(); render(); toast('묶음을 풀었어요. 낱개의 ⋯ 메뉴에서 다시 묶을 수 있어요', 6000); }],
      Cloud.on && up.length && [`${up.length}개 클라우드에 올리기`, () => up.forEach(it => queueUpload(it.id))],
      down.length && [`${down.length}개 기기에 저장`, () => down.forEach(it => queueDownload(it.id))],
      [`${members.length}개 삭제`, () => askDelete(members.map(it => it.id)), true]
    ]);
  }

  function render() {
    const all = items();
    const q = state.q.trim().toLowerCase();
    const scope = all.filter(it => inFolder(it, state.path) && passes(it));
    let folders = [], list;
    if (q) list = scope.filter(it => (it.path.join('/') + '/' + it.name).toLowerCase().includes(q));
    else {
      list = scope.filter(it => it.path.length === state.path.length);
      const names = new Map();
      scope.filter(it => it.path.length > state.path.length).forEach(it => {
        const n = it.path[state.path.length];
        const f = names.get(n) || names.set(n, { name: n, size: 0, ids: [], items: [] }).get(n);
        f.size += it.size;
        f.ids.push(it.id);
        f.items.push(it);
      });
      folders = [...names.values()].map(f => ({ ...f, addedAt: newest(f.items) })).sort(order());
    }

    // 시리즈: 지금 자리에서 제목이 같고 번호만 다른 것이 둘 이상이면 한 장으로 묶는다.
    let groups = new Map(), inside = null;
    if (!q) {
      for (const it of list) {
        const k = grouped(it);
        if (k) (groups.get(k) || groups.set(k, []).get(k)).push(it);
      }
      if (state.series && groups.has(state.series)) inside = groups.get(state.series);
      else state.series = null;
      for (const [k, members] of groups) if (members.length < 2) groups.delete(k);
      // 폴더에 그 시리즈만 들어 있으면 폴더가 이미 묶음이라 그대로 펼쳐 둔다.
      if (state.path.length && !folders.length && groups.size === 1 && [...groups.values()][0].length === list.length) groups.clear();
    }
    if (inside) { list = inside; folders = []; groups = new Map(); list.sort(sortBy === 'name' ? byVolume : order()); }
    else { list = list.filter(it => !groups.has(grouped(it))); list.sort(order()); }

    // 지금 보이는 것(폴더·시리즈 안 포함)만 골라 둔다. 안 보이는 것이 함께 지워지지 않게.
    shownIds = (q || inside ? list : scope).map(it => it.id);
    if (state.picked && !all.length) state.picked = null;
    if (state.picked) {
      const seen = new Set(shownIds);
      for (const id of state.picked) if (!seen.has(id)) state.picked.delete(id);
    }
    const picking = !!state.picked;

    const crumbs = state.path.length || inside ? ['서재', ...state.path].flatMap((p, i) => [
      i ? h('span', {}, '›') : null,
      h('button', { onclick: () => { state.path = state.path.slice(0, i); state.series = null; render(); } }, p)
    ]).filter(Boolean) : [];
    if (inside) crumbs.push(h('span', {}, '›'), h('span', { class: 'here' }, '📚 ' + Series.parse([...inside].sort(byVolume)[0].name).title));
    $('crumbs').replaceChildren(...crumbs);

    const recent = !state.path.length && !inside && !q ? all.filter(it => passes(it) && percent(it) > 0 && percent(it) < 1)
      .sort((a, b) => state.progress[b.id].at - state.progress[a.id].at).slice(0, 6) : [];
    const favorites = !state.path.length && !inside && !q && !picking ? starredCards(all) : [];
    $('starred').hidden = !favorites.length;
    $('starred-list').classList.toggle('list', asList);
    $('starred-list').replaceChildren(...favorites);
    $('recent').hidden = picking || !recent.length;
    $('recent-list').replaceChildren(...recent.map(it => card(it)));

    $('listbar').hidden = !all.length;
    $('sort').value = sortBy;
    $('color').textContent = colorOnly && scanning ? '🎨 확인 중' : '🎨 컬러만';
    $('color').classList.toggle('on', colorOnly);
    $('color').setAttribute('aria-pressed', String(colorOnly));
    $('select').textContent = picking ? '선택 끝내기' : '선택';
    $('wipe').hidden = picking;
    $('random').disabled = picking || !shownIds.length;
    $('selbar').hidden = !picking;
    $('library').classList.toggle('picking', picking);
    if (picking) {
      const chosen = all.filter(it => state.picked.has(it.id));
      $('sel-count').textContent = `${chosen.length}개 선택` + (chosen.length ? ` · ${fmt(chosen.reduce((s, x) => s + x.size, 0))}` : '');
      $('sel-delete').disabled = !chosen.length;
      $('sel-all').textContent = shownIds.length && chosen.length === shownIds.length ? '모두 해제' : '전체 선택';
    }
    $('grid').classList.toggle('list', asList);
    $('view').textContent = asList ? '카드' : '목록';
    $('view').setAttribute('aria-label', asList ? '카드로 보기' : '목록으로 보기');
    // 시리즈 카드와 낱개를 섞어 같은 순서로 늘어놓는다. 시리즈 안에서는 권수 순서 그대로.
    const single = it => ({ name: it.name, size: it.size, addedAt: it.addedAt, draw: () => card(it, asList, picking) });
    const rest = [...list.map(single), ...[...groups].map(([key, members]) => {
      members.sort(byVolume);
      const g = { key, members, name: Series.parse(members[0].name).title, size: members.reduce((s, x) => s + x.size, 0) };
      return { name: g.name, size: g.size, addedAt: newest(members), draw: () => seriesCard(g) };
    })];
    if (!inside) rest.sort(order());
    $('grid').replaceChildren(...folders.map(f => folderCard(f)), ...rest.map(x => x.draw()));

    $('empty').hidden = !!(folders.length || rest.length);
    $('empty-text').textContent = !all.length ? 'ZIP, 폴더, 동영상을 넣어 보세요' : !colorOnly ? '여기에는 해당하는 것이 없어요'
      : scanning ? '색을 확인하고 있어요' : unknownColors() ? '아직 색을 확인하지 못한 것이 있어요. 인터넷에 연결해 다시 눌러 주세요' : '컬러 웹툰이 없어요';
    gauges();
  }

  // ---------- 자동 업로드와 용량 잠금 ----------
  const CAP = Cloud.LIMIT - 20e6;   // 목록·지문 파일 몫을 남긴다
  const GB = `${Cloud.LIMIT / 1e9}GB`;
  const ONE = 4.9e9;                // 파일 하나로 올릴 수 있는 크기
  const bucketId = () => { const c = Cloud.config; return c ? c.endpoint + '/' + c.bucket : ''; };

  // 아직 클라우드에 없고 자동으로 올릴 것. 직접 지운 것, 중복이던 것, 이미 올렸던 것은 뺀다.
  function waiting() {
    const there = new Set(state.cloud.map(x => x.id)), here = bucketId();
    return [...state.local.values()].filter(l => !there.has(l.id) && !l.noAuto && !holding.has(l.id) && l.synced !== here).sort((a, b) => a.addedAt - b.addedAt);
  }

  // 먼저 넣은 것부터 한도 안에 들어가는 만큼 올리고, 넘치는 것은 잠근다.
  function plan() {
    const queue = [], locked = new Map();
    let total = state.used || 0;
    for (const l of waiting()) {
      if (l.size > ONE) locked.set(l.id, 'big');
      else if (total + l.size > CAP) locked.set(l.id, 'full');
      else { queue.push(l); total += l.size; }
    }
    return { queue, locked, total };
  }
  const full = () => Cloud.on && state.used != null && CAP - plan().total < 10e6;

  async function patch(id, change) {
    const l = state.local.get(id);
    if (!l) return;
    const next = { ...l, ...change };
    state.local.set(id, next);
    await Store.putItem(next);
  }

  const warned = new Set();
  function warnFull(rows) {
    const d = $('full');
    if (!d.open) $('full-list').replaceChildren();
    $('full-list').append(...rows.map(([name, size, why]) => h('li', {}, h('b', {}, name), ` (${fmt(size)}) · ${why === 'big' ? '파일 하나가 4.9GB를 넘어요' : `${GB}를 넘어요`}`)));
    $('full-used').textContent = `클라우드 사용량 ${fmt(state.used || 0)} / ${GB}`;
    if (!d.open) d.showModal();
  }

  // 실패하면 알리고 1분 뒤 다시 해 본다.
  let planning = Promise.resolve(), retry;
  function autoUpload() {
    return planning = planning.then(async () => {
      clearTimeout(retry);
      if (!Cloud.on) { state.locked = new Map(); state.autoError = ''; return render(); }
      if (!navigator.onLine) return;
      await refreshUsage();
      const { queue, locked } = plan();
      state.locked = locked;
      const fresh = [...locked].filter(([id]) => !warned.has(id));
      fresh.forEach(([id]) => warned.add(id));
      if (fresh.length) warnFull(fresh.map(([id, why]) => { const l = state.local.get(id); return [l.name, l.size, why]; }));
      queue.forEach(l => queueUpload(l.id));
      state.autoError = '';
      render();
    }).catch(e => {
      if (!waiting().length) return;
      if (state.autoError !== e.message) toast(`클라우드에 자동으로 올리지 못했어요. ${e.message}`, 8000);
      state.autoError = e.message;
      retry = setTimeout(autoUpload, 60000);
      gauges();
    });
  }

  async function gauges() {
    const dev = [...state.local.values()].reduce((s, x) => s + x.size, 0);
    let free = '';
    try { const e = await navigator.storage.estimate(); if (e.quota) free = ` · 남은 공간 약 ${fmt(e.quota - e.usage)}`; } catch (_) {}
    $('g-device').textContent = `기기 ${dev ? fmt(dev) : '0'}${free}`;
    const box = $('g-cloud');
    if (!Cloud.on) { box.replaceChildren(h('button', { class: 'link', onclick: openSettings }, '클라우드 연결하기')); lockButtons(); return; }
    const used = state.used, stuck = state.locked.size;
    box.replaceChildren(
      h('span', {}, used == null ? '클라우드 사용량 확인 중' : `클라우드 ${used ? fmt(used) : '0'} / ${GB}`),
      h('span', { class: 'meter' }, h('i', { style: `width:${Math.min(100, (used || 0) / Cloud.LIMIT * 100)}%`, class: used > Cloud.LIMIT * 0.8 ? 'hot' : '' })),
      stuck ? h('button', { class: 'link', onclick: () => warnFull([...state.locked].map(([id, why]) => { const l = state.local.get(id); return [l.name, l.size, why]; })) }, `🔒 ${stuck}개 못 올림`) : '',
      state.autoError ? h('button', { class: 'link', title: state.autoError, onclick: () => { state.autoError = ''; autoUpload(); } }, '⚠ 자동 업로드 멈춤 · 다시 시도') : '');
    lockButtons();
  }

  // 남은 공간이 없으면 넣기를 잠근다.
  function lockButtons() {
    const shut = full();
    for (const id of ['add', 'empty-add']) {
      $(id).textContent = shut ? `🔒 ${GB} 가득 참` : '＋ 넣기';
      $(id).classList.toggle('locked', shut);
    }
  }
  const lockedWarning = () => toast(`클라우드 ${GB}가 가득 차서 잠겼어요. 클라우드에서 지우면 다시 넣을 수 있어요`, 6000);

  // ---------- 메뉴 ----------
  function sheet(title, actions) {
    const d = $('sheet');
    d.replaceChildren(h('h2', {}, title),
      ...actions.filter(Boolean).map(([label, fn, danger]) => h('button', { class: danger ? 'danger' : '', onclick: () => { d.close(); Promise.resolve().then(fn).catch(fail); } }, label)),
      h('button', { class: 'cancel', onclick: () => d.close() }, '닫기'));
    // 바깥을 눌러 닫기: 탭을 꾹 누르다 뜬 창이 손을 떼는 순간 닫히지 않게, 창이 뜬 뒤 바깥에서 누른 것만 받는다.
    let downOutside = false;
    d.onpointerdown = e => { downOutside = e.target === d; };
    d.onclick = e => { if (downOutside && e.target === d) d.close(); };
    d.showModal();
  }

  function itemMenu(id) {
    const it = find(id);
    if (!it) return;
    const key = seriesKey(it);
    const out = key && (ungroup.keys.includes(key) || ungroup.ids.includes(id)) && items().filter(x => seriesKey(x) === key).length > 1;
    sheet(it.name, [
      ['열기', () => openItem(id)],
      [starLabel(id), () => toggleStar(id)],
      state.progress[id] && ['처음부터 보기', () => { setProgress(id, { page: 0, t: 0, done: false }); openItem(id); }],
      Cloud.on && it.local && !it.cloud && ['클라우드에 올리기', () => queueUpload(id)],
      it.cloud && !it.local && ['기기에 저장 (오프라인 보기)', () => queueDownload(id)],
      ['이름 바꾸기', () => rename(id)],
      it.kind === 'book' && (colorOf(it) === true ? ['흑백으로 표시 바꾸기', () => setColor(id, false)] : ['컬러로 표시 바꾸기', () => setColor(id, true)]),
      key && state.series === key && ['이 시리즈에서 빼기', () => { ungroup.ids.push(id); saveUngroup(); render(); }],
      out && ['다시 시리즈로 묶기', () => { ungroup.keys = ungroup.keys.filter(k => k !== key); ungroup.ids = ungroup.ids.filter(x => x !== id); saveUngroup(); render(); }],
      ['삭제', () => askDelete([id]), true]
    ]);
  }

  function folderMenu(path) {
    const inside = items().filter(it => inFolder(it, path));
    const up = inside.filter(it => it.local && !it.cloud), down = inside.filter(it => it.cloud && !it.local);
    sheet(path[path.length - 1], [
      [starLabel(folderKey(path)), () => toggleStar(folderKey(path))],
      Cloud.on && up.length && [`폴더 안 ${up.length}개 클라우드에 올리기`, () => up.forEach(it => queueUpload(it.id))],
      down.length && [`폴더 안 ${down.length}개 기기에 저장`, () => down.forEach(it => queueDownload(it.id))],
      inside.length && [`폴더 안 ${inside.length}개 삭제`, () => askDelete(inside.map(it => it.id)), true]
    ]);
  }

  async function rename(id) {
    const it = find(id);
    const name = prompt('새 이름', it.name)?.trim();
    if (!name || name === it.name) return;
    if (it.cloud) {
      if (!Cloud.on) return toast('클라우드를 연결한 뒤에 바꿀 수 있어요');
      state.cloud = (await Cloud.updateIndex(list => list.map(x => x.id === id ? { ...x, name } : x))).items;
      await Store.set('cloudIndex', state.cloud);
    }
    if (it.local) {
      const next = { ...it.local, name };
      await Store.putItem(next);
      state.local.set(id, next);
    }
    render();
  }

  // ---------- 삭제 ----------
  const gone = new Set();   // 지운 것. 진행 중이던 올리기·내려받기가 되살리지 않게 한다.
  let deleting = false;
  const sum = (list, side) => fmt(list.reduce((s, x) => s + x[side].size, 0));

  // 지우기 전에 어디에서 지울지 고르게 한다. ids가 없으면 서재의 전부.
  async function askDelete(ids) {
    if (deleting) return;
    // 다른 기기에서 올린 것까지 세려고 목록을 새로 읽는다.
    if (Cloud.on && navigator.onLine) {
      try { state.cloud = (await Cloud.readIndex()).items; await Store.set('cloudIndex', state.cloud); render(); } catch (_) {}
    }
    const targets = ids ? items().filter(x => ids.includes(x.id)) : items();
    if (!targets.length) return toast('지울 것이 없어요');
    const online = Cloud.on && navigator.onLine;
    const local = targets.filter(x => x.local), cloud = targets.filter(x => x.cloud);
    const options = [];
    if (local.length) options.push(['device', `이 기기에서만 · ${local.length}개, ${sum(local, 'local')}`]);
    if (cloud.length && online) options.push(['cloud', `클라우드에서만 · ${cloud.length}개, ${sum(cloud, 'cloud')}`]);
    if (local.length && cloud.length && online) options.push(['both', `기기와 클라우드 모두 · ${targets.length}개`]);
    if (!options.length) return toast('클라우드의 것은 인터넷이 연결돼야 지울 수 있어요', 6000);

    const note = where => {
      if (where === 'device') {
        const only = local.filter(x => !x.cloud).length;
        return (cloud.length ? '클라우드에 있는 것은 남아요. ' : '') + (only ? (Cloud.on ? `클라우드에 없는 ${only}개는 앱에서 완전히 사라져요. ` : '앱에서 완전히 사라져요. ') : '') + 'PC에 있는 원본 파일은 건드리지 않아요.';
      }
      if (where === 'cloud') {
        const only = cloud.filter(x => !x.local).length;
        return '다른 기기에서도 클라우드에서 사라져요. ' + (only ? `이 기기에 저장하지 않은 ${only}개는 되살릴 수 없어요.` : '이 기기에 저장된 것은 남아요.');
      }
      if (where === 'both') return '앱과 클라우드에서 완전히 사라지고 되살릴 수 없어요. PC에 있는 원본 파일은 건드리지 않아요.';
      return '어디에서 지울지 골라 주세요.';
    };
    // 고를 곳이 둘 이상이면 미리 골라 두지 않는다.
    let where = options.length === 1 ? options[0][0] : null;
    const update = () => {
      $('del-note').textContent = note(where) + (cloud.length && !online ? ' 클라우드의 것은 인터넷이 연결돼야 지울 수 있어요.' : '');
      $('del-yes').disabled = !where;
    };
    const d = $('del');
    $('del-title').textContent = !ids ? `전체 삭제 · ${targets.length}개` : targets.length === 1 ? `'${targets[0].name}' 삭제` : `${targets.length}개 삭제`;
    $('del-where').replaceChildren(...options.map(([value, label]) => h('label', { class: 'check' },
      h('input', { type: 'radio', name: 'where', value, checked: value === where, onchange: () => { where = value; update(); } }), label)));
    update();
    $('del-no').onclick = () => d.close();
    $('del-yes').onclick = () => {
      d.close();
      const place = { device: '이 기기에서', cloud: '클라우드에서', both: '기기와 클라우드에서' }[where];
      if (!ids && !confirm(`정말 ${place} ${targets.length}개를 전부 지울까요?`)) return;
      erase(targets, where).catch(fail);
    };
    d.showModal();
  }

  async function erase(targets, where, quiet) {
    deleting = true;
    const cloud = where === 'device' ? [] : targets.filter(x => x.cloud);
    let local = where === 'cloud' ? [] : targets.filter(x => x.local);
    targets.filter(x => where !== 'cloud' || !x.local).forEach(x => gone.add(x.id));
    const failed = new Set(), removed = [];
    try {
      // 클라우드에서만 지울 때는 다시 자동으로 올라가지 않게 먼저 표시한다.
      if (where === 'cloud') for (const x of cloud) if (x.local) await patch(x.id, { noAuto: 'removed' });
      let next = 0, count = 0;
      await Promise.all([0, 1, 2, 3].map(async () => {
        while (next < cloud.length) {
          const x = cloud[next++];
          try {
            await Cloud.remove(x.cloud.key);
            removed.push(x.id);
            await Cloud.remove(`kura/fp/${x.id}.json`).catch(() => {});
          } catch (_) { failed.add(x.id); }
          toast(`클라우드에서 지우는 중 ${++count}/${cloud.length}`, 0);
        }
      }));
      if (removed.length) {
        const out = new Set(removed);
        state.cloud = (await Cloud.updateIndex(list => list.filter(x => !out.has(x.id)))).items;
        await Store.set('cloudIndex', state.cloud);
      }
      // 클라우드에서 못 지운 것은 기기에도 남긴다.
      local = local.filter(x => !failed.has(x.id));
      for (const x of local) {
        await Store.remove(x.id);
        state.local.delete(x.id);
        state.locked.delete(x.id);
      }
      const done = targets.length - failed.size;
      if (!quiet) {
        if (failed.size) toast((done ? `${done}개 지웠고 ${failed.size}개는` : `${failed.size}개를`) + ' 클라우드에서 지우지 못했어요. 다시 해 주세요', 8000);
        else toast(`${done}개 지웠어요`);
        state.picked = null;
      }
      return failed;
    } finally {
      deleting = false;
      for (const x of targets) if (state.local.has(x.id) || failed.has(x.id)) gone.delete(x.id);
      render();
      // 공간이 생겼으니 잠겼던 것을 다시 올려 본다.
      autoUpload();
    }
  }

  // ---------- 중복 확인 ----------
  const offlineError = e => Object.assign(e, { network: true });

  // 기기(local) 또는 클라우드(cloud)에 있는 것의 비교용 지문. 한 번 만들면 저장해 둔다.
  // 책 한 권의 쪽을 읽는 함수들. 기기에 있으면 기기에서, 아니면 클라우드에서 필요한 만큼만 읽는다.
  async function pagesOf(it) {
    if (it.local?.format === 'files') return it.local.names.map((_, n) => () => Store.blob(it.id, n));
    const src = it.local ? Zip.blobSource(await Store.blob(it.id, 0)) : Cloud.source(it.cloud.key, it.cloud.size);
    return (await zipImages(src)).map(e => () => Zip.extract(src, e, MIME[ext(e.name)]).catch(x => { throw it.local ? x : offlineError(x); }));
  }

  async function printOf(it, onProgress) {
    const cached = await Store.get('fp:' + it.id);
    if (cached) return cached;
    let print = null;
    if (!it.local) {
      if (!Cloud.on || !navigator.onLine) return null;
      print = await Cloud.readPrint(it.id);
    }
    if (!print) {
      if (it.kind === 'video') {
        if (it.local) {
          const blob = await Store.blob(it.id, 0), url = URL.createObjectURL(blob);
          try { print = await Dup.video(Zip.blobSource(blob), url); } finally { URL.revokeObjectURL(url); }
        } else print = await Dup.video(Cloud.source(it.cloud.key, it.cloud.size), await Cloud.streamUrl(it.cloud.key), true);
      } else print = await Dup.book(await pagesOf(it), onProgress);
      // 장면을 못 뽑은 영상 지문은 남기지 않고 다음에 다시 만든다.
      if (it.kind === 'video' && !print.n) return print;
      if (!it.local) await Cloud.writePrint(it.id, print).catch(() => {});
    }
    await Store.set('fp:' + it.id, print);
    return print;
  }

  // print와 겹치는 것을 others에서 찾는다. 비교하지 못한 개수도 알려준다.
  async function findDuplicate(print, kind, pages, others, say) {
    let missed = 0;
    for (const other of others) {
      if (other.kind !== kind) continue;
      if (kind === 'book' && pages && other.pages && Math.min(pages, other.pages) / Math.max(pages, other.pages) < 0.6) continue;
      let theirs = null;
      try { theirs = await printOf(other, (n, total) => say(`기존 '${other.name}' 분석 중 ${n}/${total}`)); } catch (_) {}
      if (!theirs) { missed++; continue; }
      const hit = Dup.compare(print, theirs);
      if (hit) return { other, hit, missed };
      await new Promise(r => setTimeout(r));
    }
    return { other: null, missed };
  }

  // 겹친 것을 알려주는 팝업. 열려 있으면 줄을 더한다. pending이 있으면 기존 것을 바꿀 수 있다.
  function showDuplicate(title, name, thumb, other, hit, pending) {
    const d = $('dup');
    if (!d.open) $('dup-list').replaceChildren();
    $('dup-title').textContent = title;
    const cover = (src, kind) => src ? h('img', { src, alt: '' }) : h('span', { class: 'ph' }, kind === 'video' ? '▶' : '📖');
    const place = [other.local ? '기기' : null, other.cloud ? '클라우드' : null].filter(Boolean).join('+');
    const li = h('li', {},
      h('figure', {}, cover(thumb, other.kind), h('figcaption', {}, '넣으려던 것', h('b', {}, [...(pending ? pending.rec.path : []), name].join(' / ')), pending ? h('span', {}, fmt(pending.rec.size)) : null)),
      h('figure', {}, cover(other.thumb, other.kind), h('figcaption', {}, `이미 있는 것 (${place})`, h('b', {}, [...other.path, other.name].join(' / ')), pending ? h('span', {}, fmt(other.size)) : null)),
      h('p', {}, other.kind === 'video' ? (hit.exact ? '같은 영상 파일이에요' : '장면과 길이가 같은 영상이에요') : hit.matched != null ? `비교한 ${hit.total}쪽 중 ${hit.matched}쪽이 같아요` : '이름과 크기가 같아요'));
    if (pending) li.append(swapChoice(pending, hit));
    $('dup-list').append(li);
    swapButtons();
    dupTitle();
    if (!d.open) d.showModal();
  }

  // ---------- 같은 파일은 자리만 옮기기 ----------
  // 만화는 쪽마다 크기와 CRC가 순서대로 같아야 완전히 같은 것으로 본다. ZIP인지 폴더인지는 따지지 않는다.
  const fileSums = async blobs => {
    const out = [];
    for (const b of blobs) out.push(b.size + ':' + Zip.crc32(new Uint8Array(await b.arrayBuffer())));
    return out.join();
  };
  const zipSums = async src => (await zipImages(src)).map(e => e.size + ':' + e.crc).join();

  async function sameContent(rec, blobs, other, hit) {
    if (rec.kind === 'video') return !!hit.exact;
    if (rec.pages !== other.pages) return false;
    try {
      const mine = rec.format === 'files' ? await fileSums(blobs) : await zipSums(Zip.blobSource(blobs[0]));
      if (other.local?.format === 'files') {
        const list = [];
        for (let n = 0; n < other.local.names.length; n++) list.push(await Store.blob(other.id, n));
        return mine === await fileSums(list);
      }
      return mine === await zipSums(other.local ? Zip.blobSource(await Store.blob(other.id, 0)) : Cloud.source(other.cloud.key, other.cloud.size));
    } catch (_) { return false; }
  }

  // 파일은 그대로 두고 자리만 바꾼다. 다시 올리거나 지우지 않으니 읽던 위치가 남는다.
  async function moveItem(id, path) {
    const it = find(id);
    if (!it) throw new Error('그 항목이 이미 없어요');
    if (it.cloud) {
      if (!Cloud.on || !navigator.onLine) throw new Error('클라우드에 있는 것이라 인터넷이 연결돼야 옮길 수 있어요');
      state.cloud = (await Cloud.updateIndex(list => list.map(x => x.id === id ? { ...x, path } : x))).items;
      await Store.set('cloudIndex', state.cloud);
    }
    await patch(id, { path });
    render();
  }

  const place = path => ['서재', ...path].join(' / ');
  function showMoved(item, from, to) {
    const d = $('dup');
    if (!d.open) $('dup-list').replaceChildren();
    const undo = h('button', { type: 'button', onclick: async () => {
      undo.disabled = true;
      try {
        await moveItem(item.id, from);
        undo.replaceWith(h('span', {}, '되돌렸어요'));
      } catch (e) { undo.disabled = false; li.querySelector('.note').textContent = e.message; }
    } }, '되돌리기');
    const li = h('li', { class: 'moved' },
      item.thumb ? h('img', { src: item.thumb, alt: '' }) : h('span', { class: 'ph' }, item.kind === 'video' ? '▶' : '📖'),
      h('div', {}, h('b', {}, item.name), h('span', { class: 'note' }, `${place(from)} → ${place(to)}`)),
      undo);
    $('dup-list').append(li);
    dupTitle();
    if (!d.open) d.showModal();
  }
  function dupTitle() {
    const rows = [...$('dup-list').children], moved = rows.filter(x => x.classList.contains('moved')).length;
    if (moved) $('dup-title').textContent = moved === rows.length ? '같은 파일이라 자리만 옮겼어요' : '중복 파일';
  }

  // ---------- 중복을 새로 넣은 것으로 바꾸기 ----------
  let swapping = Promise.resolve();
  const swapButtons = () => { $('dup-all').hidden = $('dup-list').querySelectorAll('.swap').length < 2; };

  function swapChoice(pending, hit) {
    const box = h('div', { class: 'choice' });
    const done = text => { box.replaceChildren(h('span', {}, text)); swapButtons(); };
    const run = () => {
      done('바꾸는 중…');
      // 팝업을 먼저 닫았으면 결과를 아래 알림으로 알려준다.
      const tell = text => { done(text); hideToast(); if (!$('dup').open) toast(`${pending.rec.name} · ${text}`, 6000); };
      swapping = swapping.then(() => swap(pending)).then(() => tell('여기에 새로 넣었어요'), e => tell(e.message || '바꾸지 못했어요'));
    };
    // 완전히 같지 않으면 지우기 전에 한 번 더 묻는다.
    const differs = pending.rec.kind === 'video' ? !hit.exact : hit.matched !== hit.total || pending.rec.pages !== pending.other.pages;
    const swapButton = h('button', { type: 'button', class: 'swap danger', onclick: () => {
      if (!box.sure && differs && !confirm(`내용이 완전히 같지는 않아요. 기존 '${pending.other.name}'을(를) 지우고 바꿀까요?`)) return;
      run();
    } }, '기존 것 지우고 여기에 넣기');
    swapButton.sure = () => { box.sure = true; };
    box.append(swapButton, h('button', { type: 'button', onclick: () => done('그대로 뒀어요') }, '그대로 두기'));
    return box;
  }

  // 새 것을 먼저 기기에 저장한 뒤에 기존 것(기기·클라우드)을 지운다. 중간에 실패해도 잃지 않는다.
  async function swap({ rec, blobs, print, other }) {
    const online = Cloud.on && navigator.onLine;
    if (online) {
      state.cloud = (await Cloud.readIndex()).items;
      await Store.set('cloudIndex', state.cloud);
      await refreshUsage();
    }
    const old = find(other.id);
    if (!old) throw new Error('기존 것이 이미 바뀌어서 그대로 뒀어요');
    if (old.cloud && !online) throw new Error('클라우드에 있는 것이라 인터넷이 연결돼야 바꿀 수 있어요');
    if (Cloud.on && state.used != null) {
      // 지워질 기존 것의 자리는 빼고 계산한다.
      const now = plan();
      const freed = old.cloud ? old.cloud.size : now.queue.some(x => x.id === old.id) ? old.size : 0;
      if (rec.size > ONE || now.total - freed + rec.size > CAP) throw new Error(`${GB}를 넘어서 바꾸지 못했어요. 기존 것은 그대로예요`);
    }
    const seen = state.progress[old.id];
    holding.add(rec.id);
    try {
      await save(rec, blobs);
      await Store.set('fp:' + rec.id, print);
      let failed;
      try { failed = await erase([old], 'both', true); }
      catch (_) { throw new Error('새 것은 넣었는데 기존 것을 다 지우지 못했어요. 목록에서 확인해 주세요'); }
      if (failed.size) {
        await Store.remove(rec.id);
        state.local.delete(rec.id);
        throw new Error('클라우드에서 지우지 못해 바꾸지 않았어요. 기존 것은 그대로예요');
      }
      // 읽던 자리를 이어 준다.
      if (seen) setProgress(rec.id, rec.pages ? { ...seen, page: Math.min(seen.page || 0, rec.pages - 1), total: rec.pages } : { ...seen });
    } finally {
      holding.delete(rec.id);
      render();
      autoUpload();
    }
  }

  // ---------- 올리기·내려받기 (한 번에 하나씩) ----------
  let queue = Promise.resolve(), active = 0, lock = null;
  const busy = new Set();

  function job(key, label, work) {
    if (busy.has(key)) return;
    busy.add(key);
    active++;
    document.querySelectorAll(`.job.bad[data-key="${key}"]`).forEach(x => x.remove());
    const text = h('span', {}, label + ' · 대기'), fill = h('i');
    const row = h('div', { class: 'job', 'data-key': key }, text, h('span', { class: 'meter' }, fill));
    $('jobs').append(row);
    queue = queue.then(async () => {
      try { lock = await navigator.wakeLock?.request('screen'); } catch (_) {}
      try {
        await work((r, stage = '') => {
          fill.style.width = Math.round(r * 100) + '%';
          text.textContent = `${label}${stage} · ${Math.round(r * 100)}%`;
        });
        row.remove();
      } catch (e) {
        row.classList.add('bad');
        text.textContent = `${label} 실패: ${e.message}`;
        row.append(h('button', { class: 'link', onclick: () => row.remove() }, '닫기'));
      }
      busy.delete(key);
      active--;
      lock?.release().catch(() => {});
      render();
    });
  }

  function queueUpload(id) {
    const name = find(id)?.name;
    job('up' + id, `'${name}' 올리기`, async progress => {
      const it = find(id);
      if (!it?.local || it.cloud || gone.has(id)) return;
      const l = it.local;
      // 다른 기기에서 올린 것까지 보려고 목록을 새로 읽는다.
      state.cloud = (await Cloud.readIndex()).items;
      await Store.set('cloudIndex', state.cloud);
      if (state.cloud.some(x => x.id === id)) return patch(id, { synced: bucketId() });
      const say = t => progress(0, ' · ' + t);
      say('중복 확인 중');
      const print = await printOf(it, (n, total) => say(`중복 확인 중 ${n}/${total}`));
      const found = await findDuplicate(print, l.kind, l.pages, items().filter(x => x.cloud && x.id !== id), say);
      if (found.other) {
        await patch(id, { noAuto: 'dup' });
        return showDuplicate('중복이라 올리지 않았어요', l.name, l.thumb, found.other, found.hit);
      }
      if (found.missed) throw new Error(`클라우드의 ${found.missed}개와 비교하지 못해 올리지 않았어요. 잠시 뒤 다시 해 주세요`);
      let blob;
      if (l.format === 'files') {
        const files = [];
        for (let n = 0; n < l.names.length; n++) files.push({ name: l.names[n], blob: await Store.blob(id, n) });
        blob = await Zip.build(files, r => progress(r, ' 묶는 중'));
      } else blob = await Store.blob(id, 0);
      const e = it.kind === 'book' ? 'zip' : l.ext;
      const key = `kura/items/${id}.${e}`;
      // 옛 화면은 옛 한도로 올릴 수 있어서, 더 새 버전이 게시돼 있으면 올리지 않는다.
      if (await newerPublished()) { $('update').hidden = false; throw new Error('새 버전이 나와서 올리지 않았어요. 새로고침해 주세요'); }
      try { await Cloud.upload(key, blob, MIME[e], progress); }
      catch (x) {
        // 다른 곳의 업로드와 겹친 것이면 잠그지 않고 잠시 뒤 다시 해 본다.
        if (x.busy) setTimeout(autoUpload, 60000 + Math.random() * 30000);
        if (!x.full) throw x;
        await refreshUsage();
        state.locked.set(id, x.full);
        warned.add(id);
        return warnFull([[l.name, blob.size, x.full]]);
      }
      // 올리는 동안 지운 것은 클라우드에 남기지 않는다.
      if (gone.has(id)) return Cloud.remove(key);
      await Cloud.writePrint(id, print).catch(() => {});
      const entry = { id, name: l.name, kind: l.kind, path: l.path, size: blob.size, pages: l.pages, thumb: l.thumb, addedAt: l.addedAt, ext: e, key };
      // 올리는 동안 옮기거나 이름을 바꿨을 수 있으니 쓰는 순간의 값을 쓴다.
      state.cloud = (await Cloud.updateIndex(list => [...list.filter(x => x.id !== id), { ...entry, name: state.local.get(id)?.name ?? entry.name, path: state.local.get(id)?.path ?? entry.path, color: state.local.get(id)?.color ?? l.color, colorBy: state.local.get(id)?.colorBy ?? l.colorBy }])).items;
      await Store.set('cloudIndex', state.cloud);
      await patch(id, { synced: bucketId(), noAuto: undefined });
      state.locked.delete(id);
      state.dirty.add(id);
      await pushProgress();
      await refreshUsage();
    });
  }

  function queueDownload(id) {
    gone.delete(id);
    const name = find(id)?.name;
    job('down' + id, `'${name}' 저장`, async progress => {
      const it = find(id);
      if (!it?.cloud || it.local) return;
      const c = it.cloud;
      const data = await Cloud.download(c.key, c.size, progress);
      if (gone.has(id)) return;
      const blob = new Blob([data], { type: MIME[c.ext] });
      const now = state.cloud.find(x => x.id === id) || c;
      const rec = { id, color: now.color, colorBy: now.colorBy, name: now.name, kind: c.kind, path: now.path, size: blob.size, pages: c.pages, thumb: c.thumb, addedAt: c.addedAt, ext: c.ext, format: c.kind === 'book' ? 'zip' : 'video', synced: bucketId() };
      await save(rec, [blob]);
    });
  }

  // ---------- 가져오기 ----------
  async function save(rec, blobs) {
    try {
      for (let n = 0; n < blobs.length; n++) await Store.putBlob(rec.id, n, blobs[n]);
      await Store.putItem(rec);
    } catch (e) {
      await Store.remove(rec.id).catch(() => {});
      throw e;
    }
    state.local.set(rec.id, rec);
  }

  async function imageThumb(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return draw(img, img.naturalWidth, img.naturalHeight);
    } catch (_) { return ''; } finally { URL.revokeObjectURL(url); }
  }
  function draw(src, w, height) {
    const c = h('canvas');
    c.width = 240; c.height = 340;
    const s = Math.max(c.width / w, c.height / height);
    c.getContext('2d').drawImage(src, (c.width - w * s) / 2, 0, w * s, height * s);
    return c.toDataURL('image/jpeg', 0.7);
  }
  function videoThumb(blob) {
    return new Promise(res => {
      const v = h('video'), url = URL.createObjectURL(blob);
      let done = false;
      const end = r => { if (done) return; done = true; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); res(r); };
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadedmetadata = () => { v.currentTime = Math.min(2, v.duration / 3 || 0); };
      v.onseeked = () => { try { end(draw(v, v.videoWidth, v.videoHeight)); } catch (_) { end(''); } };
      v.onerror = () => end('');
      setTimeout(() => end(''), 5000);
      v.src = url;
    });
  }

  const zipImages = async src => (await Zip.entries(src))
    .filter(e => !e.name.endsWith('/') && IMG.test(e.name) && !/(^|\/)(__MACOSX|\.)/.test(e.name))
    .sort(byName);

  async function importFiles(list) {
    list = list.filter(x => !/(^|\/)(__MACOSX\/|\.)/.test(x.rel));
    const tasks = [], folders = new Map(), loose = [];
    for (const x of list) {
      const dirs = x.rel.split('/').slice(0, -1);
      if (ARC.test(x.file.name)) tasks.push({ type: 'zip', file: x.file, path: dirs });
      else if (VID.test(x.file.name)) tasks.push({ type: 'video', file: x.file, path: dirs });
      else if (IMG.test(x.file.name)) {
        if (!dirs.length) loose.push(x.file);
        else {
          const k = dirs.join('/');
          if (!folders.has(k)) folders.set(k, { type: 'files', name: dirs[dirs.length - 1], path: dirs.slice(0, -1), files: [] });
          folders.get(k).files.push(x.file);
        }
      }
    }
    // 낱장 이미지와 하위 폴더(또는 ZIP·동영상)가 함께 든 폴더는 낱장 묶음도 그 폴더 안에 둔다. 밖에 두면 같은 이름의 권과 폴더가 나란히 생긴다.
    for (const f of folders.values()) {
      const dir = [...f.path, f.name];
      if ([...tasks, ...folders.values()].some(t => t !== f && dir.every((d, i) => t.path[i] === d))) f.path = dir;
    }
    tasks.push(...folders.values());
    if (loose.length) {
      const name = prompt(`이미지 ${loose.length}장을 한 권으로 묶을게요. 이름은?`, '새 만화')?.trim();
      if (name) tasks.push({ type: 'files', name, path: [], files: loose });
    }
    if (!tasks.length) return list.length && !loose.length && toast('넣을 수 있는 ZIP, 이미지, 동영상이 없어요');
    navigator.storage?.persist?.().catch(() => {});

    // 지금 보고 있는 폴더 안에 넣는다.
    const base = [...state.path];
    let added = 0, skipped = 0, unchecked = 0;
    const ids = [];
    const errors = [];
    // 클라우드 목록을 새로 읽어 다른 기기에서 올린 것과도 비교한다.
    if (Cloud.on && navigator.onLine) {
      try { state.cloud = (await Cloud.readIndex()).items; await Store.set('cloudIndex', state.cloud); } catch (_) {}
      try { await refreshUsage(); } catch (_) {}
    }
    const over = [], dups = [], moves = [], touched = new Set();   // touched: 이번에 넣었거나 옮긴 것
    for (const [i, t] of tasks.entries()) {
      const name = t.name || t.file.name.replace(/\.[^.]+$/, '');
      const path = [...base, ...t.path];
      toast(`넣는 중 ${i + 1}/${tasks.length} · ${name}`, 0);
      try {
        const size = t.files ? t.files.reduce((s, f) => s + f.size, 0) : t.file.size;
        const kind = t.type === 'video' ? 'video' : 'book';
        const twin = items().find(x => x.kind === kind && x.name === name && x.size === size && x.path.join('/') === path.join('/'));
        if (twin) { skipped++; dups.push([name, twin.thumb, twin, {}]); continue; }
        const rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name, kind, path, size, addedAt: Date.now(), format: t.type };
        let blobs, loaders;
        if (t.type === 'files') {
          t.files.sort(byName);
          rec.names = t.files.map(f => f.name);
          rec.pages = t.files.length;
          rec.thumb = await imageThumb(t.files[0]);
          blobs = t.files;
          loaders = t.files.map(f => async () => f);
        } else if (t.type === 'zip') {
          const src = Zip.blobSource(t.file);
          const pages = await zipImages(src);
          if (!pages.length) throw new Error('안에 이미지가 없어요');
          rec.pages = pages.length;
          rec.ext = 'zip';
          rec.thumb = await imageThumb(await Zip.extract(src, pages[0], MIME[ext(pages[0].name)]));
          blobs = [t.file];
          loaders = pages.map(e => () => Zip.extract(src, e, MIME[ext(e.name)]));
        } else {
          rec.ext = ext(t.file.name);
          const blob = t.file.type ? t.file : new Blob([t.file], { type: MIME[rec.ext] });
          rec.thumb = await videoThumb(blob);
          blobs = [blob];
        }
        const say = text => toast(`${i + 1}/${tasks.length} · ${name} · ${text}`, 0);
        say('중복 확인 중');
        let print;
        if (kind === 'video') {
          const url = URL.createObjectURL(blobs[0]);
          try { print = await Dup.video(Zip.blobSource(blobs[0]), url); } finally { URL.revokeObjectURL(url); }
        } else {
          print = await Dup.book(loaders, (n, total) => say(`중복 확인 중 ${n}/${total}`));
          rec.color = await Color.book(loaders).catch(() => undefined);
        }
        // 크기·이름이 같은 것부터 비교해서 똑같은 파일을 먼저 찾는다.
        const likely = x => (x.size === size ? 2 : 0) + (x.name === name ? 1 : 0);
        const found = await findDuplicate(print, kind, rec.pages, items().sort((a, b) => likely(b) - likely(a)), say);
        if (found.other) {
          const other = found.other;
          if (await sameContent(rec, blobs, other, found.hit)) {
            // 이번에 함께 넣은 것끼리 겹치면 처음 자리에 그대로 둔다.
            if (other.path.join('/') === path.join('/') || touched.has(other.id)) { skipped++; dups.push([name, rec.thumb, other, found.hit]); continue; }
            try {
              await moveItem(other.id, path);
              touched.add(other.id);
              moves.push([other, other.path, path]);
            } catch (e) { errors.push(`${name}: ${e.message}`); }
            continue;
          }
          skipped++;
          dups.push([name, rec.thumb, other, found.hit, { rec, blobs, print, other }]);
          continue;
        }
        // 클라우드 사용량 + 올라갈 차례를 기다리는 것 + 이것이 한도를 넘으면 잠근다.
        if (Cloud.on && state.used != null) {
          const why = size > ONE ? 'big' : plan().total + size > CAP ? 'full' : '';
          if (why) { over.push([name, size, why]); continue; }
        }
        unchecked = Math.max(unchecked, found.missed);
        await save(rec, blobs);
        await Store.set('fp:' + rec.id, print);
        added++;
        ids.push(rec.id);
        touched.add(rec.id);
        if (Cloud.on) autoUpload();
        render();
      } catch (e) { errors.push(`${name}: ${e.message}`); }
    }
    render();
    dups.forEach(args => showDuplicate('중복이라 넣지 않았어요', ...args));
    moves.forEach(args => showMoved(...args));
    if (over.length) warnFull(over);
    if (over.length && !added && !moves.length && !errors.length) return hideToast();
    if (errors.length) return toast(`${added}개 넣었고 ` + (moves.length ? `${moves.length}개 옮겼고 ` : '') + `${errors.length}개는 못 넣었어요. ${errors[0]}`, 8000);
    let cloud = '';
    if (Cloud.on && ids.length) {
      if (!navigator.onLine) cloud = '. 인터넷이 연결되면 클라우드에 올라가요';
      else {
        await autoUpload();
        if (state.autoError) cloud = `. 클라우드에는 아직 못 올렸어요. ${state.autoError}`;
        else if (ids.some(id => busy.has('up' + id) || state.local.get(id)?.synced)) cloud = ' · 클라우드에 올리는 중';
      }
    }
    toast((moves.length ? (added ? `${added}개 넣고 ` : '') + `${moves.length}개는 새 자리로 옮겼어요` : `${added}개 넣었어요`) + (skipped ? ` (중복 ${skipped}개는 안 넣음)` : '') + cloud + (unchecked ? `. 클라우드의 ${unchecked}개와는 비교하지 못했어요` : ''), unchecked || state.autoError ? 8000 : 3500);
  }

  // 넣기는 한 번에 하나씩. Ctrl+V를 두 번 눌러도 같은 것이 두 번 들어가지 않는다.
  let importing = Promise.resolve();
  const enqueue = list => { importing = importing.then(async () => importFiles(await list)).catch(fail); };
  const fromInput = input => [...input.files].map(f => ({ file: f, rel: f.webkitRelativePath || f.name }));

  async function fromDrop(dt) {
    const roots = [...dt.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
    if (!roots.length) return [...dt.files].map(f => ({ file: f, rel: f.name }));
    const out = [];
    async function walk(entry, prefix) {
      if (entry.isFile) {
        const file = await new Promise((res, rej) => entry.file(res, rej));
        out.push({ file, rel: prefix + entry.name });
        return;
      }
      const reader = entry.createReader();
      for (;;) {
        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        if (!batch.length) break;
        for (const child of batch) await walk(child, prefix + entry.name + '/');
      }
    }
    for (const r of roots) await walk(r, '');
    return out;
  }

  // ---------- 열기 ----------
  function neighbor(it, step) {
    const here = items().filter(x => x.kind === it.kind && x.path.join('/') === it.path.join('/'));
    const key = grouped(it), series = key ? here.filter(x => grouped(x) === key) : [];
    const same = series.length > 1 ? series.sort(byVolume) : here.sort(byName);
    return same[same.findIndex(x => x.id === it.id) + step];
  }

  let opening = 0, lastOpened = null;
  // 지금 보이는 범위(폴더 안 포함, 검색·필터 결과)에서 아무거나 하나. 방금 연 것은 연달아 안 고른다.
  function openRandom() {
    const reach = Cloud.on && navigator.onLine, seen = new Set(shownIds);
    const pool = items().filter(x => seen.has(x.id) && (x.local || reach));
    if (!pool.length) return toast('지금 열 수 있는 것이 없어요');
    const others = pool.filter(x => x.id !== lastOpened);
    const from = others.length ? others : pool;
    openItem(from[Math.floor(Math.random() * from.length)].id);
  }
  async function openItem(id) {
    const it = find(id);
    if (!it) return;
    lastOpened = id;
    const ticket = ++opening;
    try {
      if (!it.local && !Cloud.on) throw new Error('클라우드를 연결해야 볼 수 있어요');
      toast('여는 중…', 0);
      const next = neighbor(it, 1), prev = neighbor(it, -1);
      const common = {
        id, kind: it.kind, title: it.name, start: state.progress[id], hasNext: !!next, hasPrev: !!prev,
        onNext: () => next && openItem(next.id),
        onPrev: () => prev && openItem(prev.id),
        onProgress: p => setProgress(id, p),
        onClose: () => { render(); pushProgress().catch(() => {}); }
      };
      if (it.kind === 'video') {
        let url, revoke;
        if (it.local) {
          url = URL.createObjectURL(await Store.blob(id, 0));
          revoke = () => URL.revokeObjectURL(url);
        } else url = await Cloud.streamUrl(it.cloud.key);
        if (ticket !== opening) return revoke?.();
        Viewer.open({ ...common, url, revoke });
      } else {
        let pages;
        if (it.local?.format === 'files') pages = it.local.names.map((_, n) => () => Store.blob(id, n));
        else {
          const src = it.local ? Zip.blobSource(await Store.blob(id, 0)) : Cloud.source(it.cloud.key, it.cloud.size);
          pages = (await zipImages(src)).map(e => () => Zip.extract(src, e, MIME[ext(e.name)]));
        }
        if (ticket !== opening) return;
        if (!pages.length) throw new Error('볼 수 있는 이미지가 없어요');
        Viewer.open({ ...common, pages });
      }
      hideToast();
    } catch (e) { fail(e); }
  }

  // ---------- 이어보기 기록 ----------
  let saveTimer;
  function setProgress(id, p) {
    state.progress[id] = { ...state.progress[id], ...p, at: Date.now() };
    state.dirty.add(id);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => Store.set('progress', state.progress), 400);
  }
  const newer = (a, b) => {
    const out = { ...a };
    for (const [id, p] of Object.entries(b)) if (!out[id] || (p.at || 0) > (out[id].at || 0)) out[id] = p;
    return out;
  };
  async function pushProgress() {
    await Store.set('progress', state.progress);
    if (!Cloud.on || !navigator.onLine) return;
    const cloudIds = new Set(state.cloud.map(x => x.id));
    const send = [...state.dirty].filter(id => cloudIds.has(id));
    if (!send.length) return;
    const data = Object.fromEntries(send.map(id => [id, state.progress[id]]));
    send.forEach(id => state.dirty.delete(id));
    try { await Cloud.writeProgress(cur => newer(cur, data)); }
    catch (e) { send.forEach(id => state.dirty.add(id)); throw e; }
  }

  // ---------- 클라우드 동기화 ----------
  async function refreshUsage() {
    if (!Cloud.on) return;
    state.used = await Cloud.usage();
    gauges();
  }
  async function sync(loud) {
    if (!Cloud.on || deleting) return;
    try {
      const [idx, prog, star] = await Promise.all([Cloud.readIndex(), Cloud.readProgress(), Cloud.readStars()]);
      Object.assign(stars, newer(stars, star.s));
      saveStars();
      if (Object.entries(stars).some(([k, v]) => (star.s[k]?.at || 0) < v.at)) pushStars().catch(() => {});
      state.cloud = idx.items;
      state.progress = newer(state.progress, prog.p);
      await Store.set('cloudIndex', state.cloud);
      await Store.set('progress', state.progress);
      const there = new Set(state.cloud.map(x => x.id));
      for (const l of [...state.local.values()]) if (there.has(l.id) && l.synced !== bucketId()) await patch(l.id, { synced: bucketId() });
      render();
      if (colorOnly) scanColors(true);
      await autoUpload();
      if (loud) toast('클라우드를 새로 읽었어요');
    } catch (e) { if (loud) fail(e); else autoUpload(); }
  }

  // ---------- 설정 ----------
  const corsJson = () => JSON.stringify([{ AllowedOrigins: [location.origin], AllowedMethods: ['GET', 'PUT', 'DELETE', 'HEAD'], AllowedHeaders: ['content-type', 'range'], ExposeHeaders: ['ETag', 'Content-Length', 'Content-Range'], MaxAgeSeconds: 3600 }], null, 2);

  function openSettings() {
    const c = Cloud.config;
    $('s-endpoint').value = c?.endpoint || '';
    $('s-bucket').value = c?.bucket || '';
    $('s-access').value = c?.accessKey || '';
    $('s-secret').value = c?.secretKey || '';
    $('s-off').hidden = !c;
    $('s-msg').textContent = c ? '연결돼 있어요' : '';
    $('s-cors').textContent = corsJson();
    $('s-ver').textContent = `Kura 버전 ${VERSION}`;
    pairButtons();
    $('settings').showModal();
  }

  function pairButtons() {
    Pair.hide();
    $('qr-scan').hidden = $('qr-scan-hint').hidden = $('key-paste-box').hidden = Cloud.on;
    $('key-copy-box').hidden = !Cloud.on;
  }

  async function connectWith(input) {
    const msg = $('s-msg');
    msg.textContent = '확인 중…';
    try {
      state.used = await Cloud.connect(input);
      msg.textContent = '연결됐어요';
      $('s-off').hidden = false;
      pairButtons();
      await sync(false);
      render();
    } catch (err) { msg.textContent = err.message; }
    msg.scrollIntoView({ block: 'nearest' });
  }

  function connect(e) {
    e.preventDefault();
    connectWith({ endpoint: $('s-endpoint').value, bucket: $('s-bucket').value, accessKey: $('s-access').value, secretKey: $('s-secret').value });
  }

  // QR이나 붙여 넣은 글자에서 읽은 설정. 남이 만든 것에 연결되지 않게 버킷을 보여주고 묻는다.
  function paired(cfg, from) {
    const account = new URL(cfg.endpoint).host.slice(0, 6);
    if (!confirm(`버킷 '${cfg.bucket}' (계정 ${account}…)에 연결할까요? ${from === 'text' ? '내가 복사한 연결 정보' : '내 PC에서 띄운 QR'}일 때만 확인을 누르세요`)) return;
    $('s-endpoint').value = cfg.endpoint;
    $('s-bucket').value = cfg.bucket;
    $('s-access').value = cfg.accessKey;
    $('s-secret').value = cfg.secretKey;
    connectWith(cfg);
  }

  async function disconnect() {
    if (!confirm('이 기기에 저장한 클라우드 키를 지울까요? 클라우드의 파일은 그대로예요.')) return;
    Cloud.disconnect();
    state.cloud = [];
    state.used = null;
    await Store.set('cloudIndex', []);
    $('settings').close();
    render();
  }

  // ---------- 사이트 탭 ----------
  let tabs = read('kura:tabs', []).filter(t => t && /^https?:\/\//i.test(t.url)), current = 'lib', editing = null;
  const frames = new Map();
  const saveTabs = () => localStorage.setItem('kura:tabs', JSON.stringify(tabs));
  const outside = t => t.external || !t.url.startsWith('https://');
  // 번역을 켠 탭은 Google 번역으로 새 창에서 연다. 앱 안에 돌려 띄우면 앱 안 표시를 막은 사이트를 우회하게 된다.
  // 로그인 화면은 Google을 거치지 않게 번역 없이 연다.
  const loginPage = t => {
    const u = new URL(t.url);
    return /^(login|signin|auth|accounts?)\./i.test(u.hostname) || /(^|\/)(log-?in|sign-?in|sign-?up|signon|o?auth|accounts?|password)(\.\w+)?(\/|$)/i.test(u.pathname);
  };
  const translating = t => !!t.translate && !loginPage(t);
  const newWindow = t => outside(t) || translating(t);
  const openOutside = t => window.open(translating(t) ? 'https://translate.google.com/translate?sl=auto&tl=ko&hl=ko&u=' + encodeURIComponent(t.url) : t.url, '_blank', 'noopener');

  function renderTabs() {
    $('tabs').replaceChildren(
      h('button', { class: current === 'lib' ? 'on' : '', onclick: () => show('lib') }, '서재'),
      ...tabs.map(tabButton),
      h('button', { class: 'add', 'aria-label': '사이트 탭 추가', onclick: () => editTab(null) }, '＋'));
    $('tabs').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // 짧게 누르면 열린다. 꾹 누르면 탭이 들리고, 그대로 끌면 순서가 바뀌고, 안 끌고 놓으면 지우기를 묻는다(마우스 우클릭도).
  function tabButton(t) {
    let held = false, end = null;   // end: 누르고 있는 동안만 있다
    const ask = () => sheet(`'${t.name}' 탭을 지울까요? (${new URL(t.url).host})`, [['삭제', () => removeTab(t), true]]);
    const b = h('button', { class: current === t.id ? 'tab on' : 'tab', 'data-id': t.id, title: '꾹 눌러 끌면 순서 변경, 그대로 놓거나 우클릭하면 삭제' }, t.name + (newWindow(t) ? ' ↗' : ''));
    b.onpointerdown = e => {
      end?.();
      held = false;
      if (e.button !== 0 || e.ctrlKey) return;
      const nav = $('tabs'), x = e.clientX, y = e.clientY;
      let armed = false, dragged = false, at = x, from = x, grab = 0, edge = 0;
      const middle = el => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
      // 이웃의 가운데를 넘으면 그 이웃을 반대편으로 옮긴다. 잡은 탭은 문서에서 빼지 않아야 터치가 끊기지 않는다.
      const place = () => {
        b.style.transform = '';
        let n;
        while ((n = b.previousElementSibling)?.classList.contains('tab') && at < middle(n)) nav.insertBefore(n, b.nextSibling);
        while ((n = b.nextElementSibling)?.classList.contains('tab') && at > middle(n)) nav.insertBefore(n, b);
        b.style.transform = `translateX(${at - grab - b.getBoundingClientRect().left}px)`;
      };
      const move = ev => {
        if (ev.pointerId !== e.pointerId) return;
        at = ev.clientX;
        if (!armed) { if (Math.hypot(at - x, ev.clientY - y) > 10) finish(); return; }
        if (Math.abs(at - from) > 8) dragged = true;
        if (dragged) place();
      };
      const up = ev => { if (ev.pointerId === e.pointerId) finish(ev.type === 'pointerup'); };
      const finish = released => {
        clearTimeout(timer);
        clearInterval(edge);
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        end = null;
        if (!armed) return;
        b.classList.remove('lift');
        b.style.transform = '';
        if (dragged) released ? keepOrder() : renderTabs();
        else if (released) setTimeout(ask, 30);   // 손을 뗄 때 따라오는 클릭이 창에 닿지 않게 조금 뒤에 연다.
      };
      const timer = setTimeout(() => {
        armed = held = true;
        from = at;
        grab = at - b.getBoundingClientRect().left;
        b.classList.add('lift');
        // 탭이 많아 넘칠 때는 끝에 대고 있으면 목록이 따라 움직인다.
        edge = setInterval(() => {
          const r = nav.getBoundingClientRect(), step = at < r.left + 28 ? -8 : at > r.right - 28 ? 8 : 0;
          if (dragged && step) { nav.scrollLeft += step; place(); }
        }, 30);
      }, 600);
      end = finish;
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    };
    // 들린 탭을 끄는 동안에는 탭 줄이 따라 스크롤되지 않게 한다.
    b.addEventListener('touchmove', e => { if (b.classList.contains('lift')) e.preventDefault(); }, { passive: false });
    b.oncontextmenu = e => {
      e.preventDefault();
      if (!end && !held) ask();   // 터치로 꾹 누를 때 나는 것은 무시하고 손을 뗄 때 처리한다.
    };
    // 꾹 누른 뒤에 따라오는 클릭으로는 사이트를 열지 않는다(키보드는 detail 0).
    b.onclick = e => {
      const skip = held && e.detail > 0;
      held = false;
      if (skip) return;
      if (newWindow(t)) openOutside(t);
      show(t.id);
    };
    return b;
  }

  function keepOrder() {
    tabs = [...$('tabs').querySelectorAll('.tab')].map(el => tabs.find(t => t.id === el.dataset.id)).filter(Boolean);
    saveTabs();
  }

  function removeTab(t) {
    tabs = tabs.filter(x => x.id !== t.id);
    saveTabs();
    dropFrame(t.id);
    if ($('tabdlg').open) $('tabdlg').close();
    show(current);
  }

  function show(id) {
    const t = tabs.find(x => x.id === id);
    current = t ? id : 'lib';
    $('library').hidden = !!t;
    $('site').hidden = !t;
    frames.forEach((f, k) => { f.hidden = k !== current; });
    if (t) {
      $('site-url').textContent = new URL(t.url).host;
      const win = newWindow(t);
      $('site-note').hidden = !win;
      $('site-note-text').textContent = translating(t) ? '번역해서 새 창으로 열어요' : '이 탭은 새 창으로 열어요';
      $('site-hint').hidden = win;
      $('site-reload').hidden = win;
      $('site-tr').textContent = t.translate ? '번역 켬' : '번역 끔';
      $('site-tr').setAttribute('aria-pressed', !!t.translate);
      $('site-tr-note').hidden = !t.translate;
      $('site-tr-note').textContent = loginPage(t) ? '로그인 화면은 번역 없이 열어요' : '번역하면 이 주소가 Google을 거쳐요. 로그인할 때는 번역을 끄세요';
      if (win) dropFrame(id);
      else if (!frames.has(id)) {
        const f = h('iframe', { src: t.url, title: t.name, sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-presentation', allow: 'fullscreen; autoplay; picture-in-picture; encrypted-media', allowfullscreen: true });
        frames.set(id, f);
        $('frames').append(f);
      }
    }
    renderTabs();
  }

  function dropFrame(id) { frames.get(id)?.remove(); frames.delete(id); }

  function editTab(t) {
    editing = t;
    $('tab-title').textContent = t ? '탭 고치기' : '사이트 탭 추가';
    $('t-name').value = t?.name || '';
    $('t-url').value = t?.url || '';
    $('t-ext').checked = !!t?.external;
    $('t-msg').textContent = '';
    $('t-del').hidden = !t;
    $('tabdlg').showModal();
  }

  function submitTab(e) {
    e.preventDefault();
    let url = $('t-url').value.trim();
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = 'https://' + url;
    let u;
    try { u = new URL(url); } catch (_) {}
    if (!u || !/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) { $('t-msg').textContent = '사이트 주소를 확인해 주세요'; return; }
    const tab = { id: editing?.id || 't' + Date.now().toString(36), name: $('t-name').value.trim() || u.hostname.replace(/^www\./, ''), url: u.href, external: $('t-ext').checked, translate: !!editing?.translate };
    tabs = editing ? tabs.map(x => x.id === tab.id ? tab : x) : [...tabs, tab];
    saveTabs();
    dropFrame(tab.id);
    $('tabdlg').close();
    show(tab.id);
  }

  // ---------- 시작 ----------
  function wire() {
    Viewer.init();
    Pair.init(paired);
    $('full-ok').onclick = () => $('full').close();
    $('update-go').onclick = () => location.reload();
    addEventListener('online', () => sync(false));
    $('dup-ok').onclick = () => $('dup').close();
    $('dup-all').onclick = () => {
      const all = [...$('dup-list').querySelectorAll('.swap')];
      if (!confirm(`기존 것 ${all.length}개를 지우고 새로 넣은 것으로 바꿀까요?`)) return;
      all.forEach(b => { b.sure(); b.click(); });
    };
    $('add').onclick = () => full() ? lockedWarning() : sheet('넣기', [
      ['파일 고르기 (ZIP · 동영상 · 이미지)', () => $('pick-files').click()],
      'webkitdirectory' in document.createElement('input') && ['폴더 고르기', () => $('pick-folder').click()]
    ]);
    $('empty-add').onclick = $('add').onclick;
    for (const id of ['pick-files', 'pick-folder']) $(id).onchange = e => {
      const list = fromInput(e.target);
      e.target.value = '';
      enqueue(list);
    };
    let depth = 0;
    const hasFiles = e => e.dataTransfer?.types.includes('Files');
    addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; $('drop').hidden = false; } });
    addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) $('drop').hidden = true; });
    addEventListener('dragover', e => e.preventDefault());
    addEventListener('drop', e => {
      e.preventDefault();
      depth = 0;
      $('drop').hidden = true;
      if (hasFiles(e) && current === 'lib' && !Viewer.openId) enqueue(fromDrop(e.dataTransfer));
    });
    // PC에서 복사한 파일을 Ctrl+V(⌘V)로 넣는다. 서재 화면에서만, 글자를 붙여넣는 중이면 그대로 둔다.
    addEventListener('paste', e => {
      const dt = e.clipboardData;
      if (!dt || current !== 'lib' || Viewer.openId || document.querySelector('dialog[open]')) return;
      const folder = [...dt.items].some(i => i.kind === 'file' && i.webkitGetAsEntry?.()?.isDirectory);
      if (!dt.files.length && !folder) return;
      if (e.target.matches?.('input, textarea') && dt.types.includes('text/plain')) return;
      e.preventDefault();
      enqueue(folder ? fromDrop(dt) : [...dt.files].map(f => ({ file: f, rel: f.name })));
    });
    $('search').oninput = e => { state.q = e.target.value; render(); };
    for (const b of $('filters').children) b.onclick = () => {
      state.filter = b.dataset.f;
      for (const x of $('filters').children) x.classList.toggle('on', x === b);
      render();
    };
    $('refresh').onclick = () => Cloud.on ? sync(true) : openSettings();
    $('gear').onclick = openSettings;
    $('sort').onchange = e => {
      sortBy = e.target.value;
      try { localStorage.setItem('kura:sort', e.target.value); } catch (_) {}
      e.target.blur();
      render();
    };
    $('select').onclick = () => { state.picked = state.picked ? null : new Set(); render(); };
    $('sel-cancel').onclick = () => { state.picked = null; render(); };
    $('sel-all').onclick = () => {
      state.picked = new Set(state.picked.size === shownIds.length ? [] : shownIds);
      render();
    };
    $('sel-delete').onclick = () => askDelete([...state.picked]).catch(fail);
    $('wipe').onclick = () => askDelete(null).catch(fail);
    $('random').onclick = openRandom;
    $('color').onclick = () => {
      colorOnly = !colorOnly;
      try { localStorage.setItem('kura:color', colorOnly ? '1' : '0'); } catch (_) {}
      if (colorOnly) scanColors(true);
      render();
    };
    $('view').onclick = () => {
      asList = !asList;
      try { localStorage.setItem('kura:list', asList ? '1' : '0'); } catch (_) {}
      render();
    };
    $('s-form').onsubmit = connect;
    $('s-off').onclick = () => disconnect().catch(fail);
    $('s-close').onclick = () => $('settings').close();
    $('s-copy').onclick = () => navigator.clipboard.writeText(corsJson()).then(() => { $('s-copy').textContent = '복사했어요'; }, () => { $('s-copy').textContent = '길게 눌러 복사하세요'; });
    $('t-form').onsubmit = submitTab;
    $('t-cancel').onclick = () => $('tabdlg').close();
    $('t-del').onclick = () => { if (confirm(`'${editing.name}' 탭을 지울까요?`)) removeTab(editing); };
    const tab = () => tabs.find(x => x.id === current);
    $('site-open').onclick = () => openOutside(tab());
    $('site-open2').onclick = () => openOutside(tab());
    $('site-edit').onclick = () => editTab(tab());
    $('site-always').onclick = () => {
      const t = { ...tab(), external: true };
      tabs = tabs.map(x => x.id === t.id ? t : x);
      saveTabs();
      openOutside(t);
      show(t.id);
    };
    $('site-tr').onclick = () => {
      const t = tab();
      t.translate = !t.translate;
      saveTabs();
      if (translating(t)) openOutside(t);
      show(t.id);
    };
    $('site-reload').onclick = () => { const f = frames.get(current); if (f) f.src = tab().url; };
    addEventListener('beforeunload', e => { if (active) e.preventDefault(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') pushProgress().catch(() => {});
      else if (!Viewer.openId) sync(false);
    });
  }

  // 열어 둔 화면은 옛 버전 그대로라서, 게시된 버전이 더 높으면 새로고침하라고 알린다.
  async function newerPublished() {
    try {
      const found = /kura-v(\d+)/.exec(await (await fetch('sw.js', { cache: 'no-cache' })).text());
      return !!found && Number(found[1]) > VERSION;
    } catch (_) { return false; }
  }
  async function checkUpdate() {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return;
    if (await newerPublished()) $('update').hidden = false;
  }

  async function start() {
    wire();
    renderTabs();
    try {
      for (const it of await Store.items()) state.local.set(it.id, it);
      state.cloud = Cloud.on ? (await Store.get('cloudIndex')) || [] : [];
      state.progress = (await Store.get('progress')) || {};
    } catch (_) { toast('기기 저장소를 열 수 없어요. 시크릿 모드라면 일반 창에서 열어 주세요', 0); }
    render();
    if (!navigator.onLine) state.locked = plan().locked;
    sync(false).finally(() => scanColors(colorOnly));
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    document.addEventListener('visibilitychange', checkUpdate);
    setInterval(checkUpdate, 10 * 60 * 1000);
  }
  start();
})();
