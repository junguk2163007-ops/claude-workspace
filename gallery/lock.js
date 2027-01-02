/* 아이폰 잠금화면 배경 만들기: 작품 전체가 보이게 화면 크기로 그려서 사진 앱(또는 zip)으로 받는다 */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const panel = $('#lock');
  const iphone = /iPhone/.test(navigator.userAgent);
  const dpr = window.devicePixelRatio || 1;
  // 아이폰이면 그 화면 크기로, 아니면 아이폰 16 Pro 크기로 만든다
  const W = iphone ? Math.round(Math.min(screen.width, screen.height) * dpr) : 1206;
  const H = iphone ? Math.round(Math.max(screen.width, screen.height) * dpr) : 2622;
  const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const TOP = 0.27, BOTTOM = 0.165; // 시계 자리, 손전등·카메라 단추 자리
  const BATCH = 25;
  const SET = 100; // 한 번에 만드는 최대 장수 (아이폰은 메모리가 적다)

  let scope = 'picked';
  let set = 0; // 작품이 많을 때 몇 번째 100점인지
  let made = null; // { key, files, thumbs, failed }
  let busy = false;

  const picked = () => window.Gallery.picked();
  // 다른 사이트에서 받아 그릴 수 없는 박물관 그림(nocors)은 잠금화면 묶음에서 뺀다
  const pool = () => (scope === 'all' ? window.Gallery.all : picked().works).filter((w) => !w.nocors);
  const sets = () => Math.max(1, Math.ceil(pool().length / SET));
  const works = () => { set = Math.min(set, sets() - 1); return pool().slice(set * SET, (set + 1) * SET); };
  const keyOf = (list) => list.map((w) => w.id).join(',');

  /* ── 그림 받기 ── */
  async function sources(list) {
    const out = new Map();
    for (let i = 0; i < list.length; i += 50) {
      for (const w of list.slice(i, i + 50)) if (w.img) out.set(w.file, w.img);
      const titles = list.slice(i, i + 50).filter((w) => !w.img).map((w) => 'File:' + w.file);
      if (!titles.length) continue;
      const res = await fetch('https://commons.wikimedia.org/w/api.php?origin=*', { method: 'POST', body: new URLSearchParams({
        action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'imageinfo', iiprop: 'url',
        iiurlwidth: '1280', titles: titles.join('|') }) });
      if (!res.ok) throw new Error('commons ' + res.status);
      const { query } = await res.json();
      const alias = new Map();
      for (const r of [...(query.normalized || []), ...(query.redirects || [])]) alias.set(r.from, r.to);
      const pages = new Map(query.pages.map((p) => [p.title, p]));
      for (const t of titles) {
        let k = t;
        while (alias.has(k)) k = alias.get(k);
        const ii = pages.get(k)?.imageinfo?.[0];
        if (ii) out.set(t.slice(5), ii.thumburl || ii.url);
      }
    }
    return out;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function loadImage(url) {
    // 한꺼번에 많이 받으면 잠깐 거절당할 수 있어 쉬었다 다시 받는다
    for (const pause of [0, 1500, 5000]) {
      if (pause) await wait(pause);
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const local = URL.createObjectURL(await res.blob());
        try {
          const img = new Image();
          img.src = local;
          await img.decode();
          return img;
        } finally { URL.revokeObjectURL(local); }
      } catch { /* 다시 */ }
    }
    throw new Error('image');
  }

  /* ── 그리기 ── */
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  // 사파리는 ctx.filter 를 못 써서, 작게 줄인 그림을 직접 흐리게 만든다
  function boxBlur(data, w, h, r) {
    const src = new Uint8ClampedArray(data);
    const pass = (from, to, count, len, step, jump) => {
      for (let i = 0; i < count; i++) {
        const base = i * jump;
        for (let c = 0; c < 3; c++) {
          const at = (j) => from[base + Math.min(len - 1, Math.max(0, j)) * step + c];
          let sum = 0;
          for (let j = -r; j <= r; j++) sum += at(j);
          for (let j = 0; j < len; j++) {
            to[base + j * step + c] = sum / (2 * r + 1);
            sum += at(j + r + 1) - at(j - r);
          }
        }
      }
    };
    for (let n = 0; n < 3; n++) {
      pass(data, src, h, w, 4, w * 4);
      pass(src, data, w, h, w * 4, 4);
    }
  }

  function draw(img) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const out = canvas(W, H);
    const ctx = out.getContext('2d');

    const small = canvas(Math.round(W / 10), Math.round(H / 10));
    const sctx = small.getContext('2d', { willReadFrequently: true });
    const cover = Math.max(small.width / iw, small.height / ih) * 1.08;
    sctx.drawImage(img, (small.width - iw * cover) / 2, (small.height - ih * cover) / 2, iw * cover, ih * cover);
    const px = sctx.getImageData(0, 0, small.width, small.height);
    boxBlur(px.data, small.width, small.height, 5);
    sctx.putImageData(px, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, W, H);
    ctx.fillStyle = 'rgba(11,10,9,.55)';
    ctx.fillRect(0, 0, W, H);

    const boxW = W * 0.91, boxH = H * (1 - TOP - BOTTOM);
    const s = Math.min(boxW / iw, boxH / ih);
    const w = Math.round(iw * s), h = Math.round(ih * s);
    const x = Math.round((W - w) / 2), y = Math.round(H * TOP + (boxH - h) / 2);
    ctx.shadowColor = 'rgba(0,0,0,.65)';
    ctx.shadowBlur = W * 0.05;
    ctx.shadowOffsetY = W * 0.018;
    ctx.drawImage(img, x, y, w, h);
    small.width = 0;
    return out;
  }

  async function render(img, name) {
    const full = draw(img);
    const blob = await new Promise((r) => full.toBlob(r, 'image/jpeg', 0.9));
    const mini = canvas(144, Math.round(144 * H / W));
    mini.getContext('2d').drawImage(full, 0, 0, mini.width, mini.height);
    const thumb = mini.toDataURL('image/jpeg', 0.75);
    full.width = 0; // 아이폰은 캔버스 메모리가 적다
    if (!blob) throw new Error('blob');
    return { file: new File([blob], name, { type: 'image/jpeg' }), thumb };
  }

  async function make() {
    if (busy) return;
    busy = true;
    const list = works();
    const result = { key: keyOf(list), files: [], thumbs: [], failed: 0 };
    made = null;
    update();
    const status = $('#lockStatus');
    status.textContent = '그림 주소를 받는 중';
    try {
      const src = await sources(list);
      const done = new Array(list.length);
      let next = 0, count = 0;
      const worker = async () => {
        while (next < list.length) {
          const i = next++;
          const w = list[i];
          try {
            const img = await loadImage(src.get(w.file));
            const title = w.title.replace(/[\\/:*?"<>|]/g, ' ');
            done[i] = await render(img, `한점 ${String(set * SET + i + 1).padStart(2, '0')} ${title}.jpg`);
          } catch { result.failed++; }
          status.textContent = `${++count} / ${list.length} 만드는 중`;
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      for (const d of done) if (d) { result.files.push(d.file); result.thumbs.push(d.thumb); }
      made = result;
    } catch {
      status.textContent = '그림을 받지 못했어요. 인터넷을 확인하고 다시 눌러 주세요';
      busy = false;
      update(true);
      return;
    }
    busy = false;
    update();
  }

  /* ── 저장 ── */
  async function share(files) {
    try { await navigator.share({ files }); } catch (e) {
      if (e.name !== 'AbortError') $('#lockStatus').textContent = '저장 창이 열리지 않았어요. 한 번 더 눌러 주세요';
    }
  }

  const CRC = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  // 압축 없는 zip (JPEG 는 더 줄지 않는다)
  async function zip(files) {
    const parts = [], central = [];
    let offset = 0;
    const record = (size, fields) => {
      const v = new DataView(new ArrayBuffer(size));
      for (const [at, value, bytes] of fields) v[bytes === 4 ? 'setUint32' : 'setUint16'](at, value, true);
      return new Uint8Array(v.buffer);
    };
    for (const f of files) {
      const data = new Uint8Array(await f.arrayBuffer());
      const name = new TextEncoder().encode(f.name);
      const crc = crc32(data);
      parts.push(record(30, [[0, 0x04034b50, 4], [4, 20], [6, 0x0800], [12, 0x21], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length]]), name, data);
      central.push(record(46, [[0, 0x02014b50, 4], [4, 20], [6, 20], [8, 0x0800], [14, 0x21], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length], [42, offset, 4]]), name);
      offset += 30 + name.length + data.length;
    }
    const size = central.reduce((sum, p) => sum + p.length, 0);
    const end = record(22, [[0, 0x06054b50, 4], [8, files.length], [10, files.length], [12, size, 4], [16, offset, 4]]);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }
  async function download(files) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await zip(files));
    a.download = '한점-잠금화면.zip';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  /* ── 화면 ── */
  function button(label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'primary';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function update(keepStatus) {
    const { label, works: mine } = picked();
    const all = window.Gallery.all.length;
    if (mine.length === all) scope = 'all';
    const chip = (key, text) => `<button type="button" data-key="${key}" aria-pressed="${scope === key}"${busy ? ' disabled' : ''}>${text}</button>`;
    $('#lockScope').innerHTML = (mine.length === all ? '' : chip('picked', `${label} ${mine.length}점`)) + chip('all', `전체 ${all}점`);
    const total = pool().length;
    $('#lockSets').innerHTML = total > SET ? Array.from({ length: sets() }, (_, i) =>
      `<button type="button" data-set="${i}" aria-pressed="${i === Math.min(set, sets() - 1)}"${busy ? ' disabled' : ''}>${i * SET + 1}~${Math.min(total, (i + 1) * SET)}번</button>`).join('') : '';

    const fresh = made && made.key === keyOf(works()) && !made.failed;
    const mk = $('#lockMake');
    mk.disabled = busy;
    mk.hidden = Boolean(fresh);
    mk.textContent = busy ? '만드는 중' : `${works().length}점 만들기`;

    const save = $('#lockSave');
    save.textContent = '';
    $('#lockThumbs').innerHTML = made ? made.thumbs.map((t) => `<li><img src="${t}" alt=""></li>`).join('') : '';
    if (busy || !made || !made.files.length) {
      if (!busy && !keepStatus) $('#lockStatus').textContent = '';
      return;
    }
    const files = made.files;
    $('#lockStatus').textContent = `${files.length}점을 만들었어요`
      + (made.failed ? `. ${made.failed}점은 받지 못했어요. 다시 만들기를 눌러 주세요` : '');
    if (touch && navigator.canShare?.({ files: files.slice(0, 1) })) {
      const groups = Math.ceil(files.length / BATCH);
      for (let i = 0; i < groups; i++) {
        const part = files.slice(i * BATCH, (i + 1) * BATCH);
        save.append(button(groups > 1 ? `사진에 저장 ${i + 1}/${groups} (${part.length}장)` : `사진에 저장 (${part.length}장)`, () => share(part)));
      }
    } else {
      save.append(button(`zip 파일로 받기 (${files.length}장)`, () => download(files)));
    }
  }

  $('#lockOpen').addEventListener('click', () => { panel.hidden = false; panel.scrollTop = 0; if (!busy) update(); });
  $('#lockClose').addEventListener('click', () => { panel.hidden = true; });
  $('#lockMake').addEventListener('click', make);
  $('#lockSets').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || busy) return;
    set = Number(b.dataset.set);
    if (made && made.key !== keyOf(works())) made = null;
    update();
  });
  $('#lockScope').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || busy) return;
    scope = b.dataset.key;
    set = 0;
    if (made && made.key !== keyOf(works())) made = null;
    update();
  });
})();
