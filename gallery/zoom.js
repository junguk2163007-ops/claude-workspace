/* 그림 확대 보기: 작품 그림을 두 번 누르면 열리고, 끌어서 이동 · 휠/두 손가락으로 배율 · 다시 두 번 누르거나 Esc 로 닫는다 */
(() => {
  'use strict';
  const box = document.createElement('div');
  box.id = 'zoom';
  box.hidden = true;
  box.innerHTML = '<img alt="" draggable="false"><button type="button">닫기</button><p></p>';
  document.body.append(box);
  const img = box.querySelector('img');
  const note = box.querySelector('p');
  const HELP = '끌어서 이동 · 휠이나 두 손가락으로 확대·축소 · 두 번 누르면 닫기';

  let fw = 1, fh = 1, ratio = 1, max = 8, s = 1, tx = 0, ty = 0, job = 0;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function draw() {
    const mx = Math.max(0, (fw * s - box.clientWidth) / 2), my = Math.max(0, (fh * s - box.clientHeight) / 2);
    tx = clamp(tx, -mx, mx);
    ty = clamp(ty, -my, my);
    img.style.transform = `translate(-50%,-50%) translate(${tx}px,${ty}px) scale(${s})`;
  }
  // (x, y): 화면 가운데에서 잰 자리. 그 자리를 붙잡고 배율을 바꾼다
  function scaleAt(next, x, y) {
    next = clamp(next, 1, max);
    tx = x - (x - tx) * next / s;
    ty = y - (y - ty) * next / s;
    s = next;
    draw();
  }
  function size() {
    fw = Math.min(box.clientWidth, box.clientHeight * ratio);
    fh = fw / ratio;
    img.style.width = fw + 'px';
    img.style.height = fh + 'px';
  }

  // 더 큰 해상도 그림은 확대할 때에만 받는다
  async function sharper(file, shown) {
    const mine = ++job;
    note.textContent = '더 선명한 그림을 불러오는 중';
    const done = () => { if (mine === job) note.textContent = HELP; };
    try {
      if (/^https:\/\//.test(file)) { // 박물관 그림은 큰 그림 주소를 바로 받는다
        if (file === shown) return done();
        const big = new Image();
        big.onload = () => { if (mine === job) { img.src = file; done(); } };
        big.onerror = done;
        big.src = file;
        return;
      }
      const res = await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1'
        + '&prop=imageinfo&iiprop=url|size&iiurlwidth=3840&titles=' + encodeURIComponent('File:' + file));
      const ii = (await res.json()).query.pages[0].imageinfo[0];
      // 아주 긴 두루마리는 3840px 로도 세로가 흐려서, 너무 크지 않으면 원본을 쓴다
      const url = !/\.tiff?$/i.test(file) && ii.width > ii.height * 3 && ii.size < 30e6 ? ii.url : (ii.thumburl || ii.url);
      if (mine !== job || url === shown) return done();
      const next = new Image();
      next.onload = () => { if (mine === job) { img.src = url; done(); } };
      next.onerror = done;
      next.src = url;
    } catch { done(); }
  }

  // from: 지금 화면의 그림, (cx, cy): 누른 자리 — 그곳을 가운데로 확대해서 연다
  function open(from, file, cx, cy) {
    if (!from?.naturalWidth) return;
    ratio = from.naturalWidth / from.naturalHeight;
    img.src = from.currentSrc || from.src;
    img.alt = from.alt;
    box.hidden = false;
    size();
    const r = from.getBoundingClientRect();
    const style = getComputedStyle(from);
    const k = (style.objectFit === 'cover' ? Math.max : Math.min)(r.width / from.naturalWidth, r.height / from.naturalHeight);
    const [px, py] = style.objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const u = clamp((cx - r.left - (r.width - from.naturalWidth * k) * (px || 0)) / (from.naturalWidth * k), 0, 1);
    const v = clamp((cy - r.top - (r.height - from.naturalHeight * k) * (py || 0)) / (from.naturalHeight * k), 0, 1);
    const cover = Math.max(box.clientWidth / fw, box.clientHeight / fh);
    max = Math.max(8, cover * 3);
    s = clamp(Math.max(2.5, cover), 1, max);
    tx = -(u - 0.5) * fw * s;
    ty = -(v - 0.5) * fh * s;
    draw();
    sharper(file, img.src);
  }
  function close() {
    if (box.hidden) return;
    box.hidden = true;
    job++;
    points.clear();
    img.removeAttribute('src');
  }

  const points = new Map();
  let start = null, tap = null;
  const rel = (e) => ({ x: e.clientX - box.clientWidth / 2, y: e.clientY - box.clientHeight / 2 });
  box.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try { box.setPointerCapture(e.pointerId); } catch { /* 없어도 동작 */ }
    points.set(e.pointerId, rel(e));
    if (points.size === 1) start = { x: e.clientX, y: e.clientY };
    else start = null;
  });
  box.addEventListener('pointermove', (e) => {
    const old = points.get(e.pointerId);
    if (!old) return;
    const now = rel(e);
    if (points.size === 2) {
      const other = [...points].find(([id]) => id !== e.pointerId)[1];
      const before = Math.hypot(old.x - other.x, old.y - other.y) || 1;
      const after = Math.hypot(now.x - other.x, now.y - other.y);
      tx += (now.x - old.x) / 2;
      ty += (now.y - old.y) / 2;
      scaleAt(s * after / before, (now.x + other.x) / 2, (now.y + other.y) / 2);
    } else {
      tx += now.x - old.x;
      ty += now.y - old.y;
      draw();
    }
    points.set(e.pointerId, now);
  });
  function end(e) {
    if (!points.delete(e.pointerId)) return;
    if (e.type !== 'pointerup' || !start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) { tap = null; return; }
    const t = performance.now();
    if (tap && t - tap < 350) { tap = null; close(); } else tap = t;
  }
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('wheel', (e) => {
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : 1);
    const p = rel(e);
    scaleAt(s * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
  }, { passive: false });
  box.querySelector('button').addEventListener('click', close);
  addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === '+' || e.key === '=') scaleAt(s * 1.3, 0, 0);
    else if (e.key === '-') scaleAt(s / 1.3, 0, 0);
  });
  addEventListener('resize', () => { if (!box.hidden) { size(); draw(); } });

  window.Zoom = { open, close, isOpen: () => !box.hidden };
})();
