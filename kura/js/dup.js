// 중복 찾기. 쪽(영상은 장면)을 24×32 흑백으로 줄여 서로 비교한다. 전부 이 기기에서 한다.
// 크기·압축·파일 이름이 달라도 같은 그림이면 찾고, 글자만 다른 쪽은 다르게 본다.
const Dup = (() => {
  const W = 24, H = 32, N = W * H;
  const MEAN = 4;    // 한 칸 평균 밝기 차이가 이 이하이고
  const WILD = 8;    // 크게 다른 칸이 이만큼 이하면 같은 그림
  const RATIO = 0.7; // 적은 쪽의 70% 이상이 겹치면 중복

  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  // iPhone은 캔버스 메모리를 바로 돌려주지 않아서 몇 개를 돌려 쓴다.
  const pool = [];
  function canvas(level, w, h) {
    const c = pool[level] || (pool[level] = document.createElement('canvas'));
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    return [c, g];
  }

  // 절반씩 줄여야 어느 브라우저에서나 비슷한 값이 나온다.
  function shrink(source, w, h) {
    let cur = source, level = 1;
    while (w >= W * 16 && h >= H * 16) {
      w >>= 1; h >>= 1;
      const [c, g] = canvas(level++, w, h);
      g.drawImage(cur, 0, 0, w, h);
      cur = c;
    }
    const [, g] = canvas(0, W * 4, H * 4);
    g.drawImage(cur, 0, 0, W * 4, H * 4);
    const d = g.getImageData(0, 0, W * 4, H * 4).data, out = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const p = ((y * 4 + j) * W * 4 + x * 4 + i) * 4;
        sum += d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114;
      }
      out[y * W + x] = Math.round(sum / 16);
    }
    return out;
  }

  async function image(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return shrink(img, img.naturalWidth, img.naturalHeight);
    } finally { URL.revokeObjectURL(url); }
  }

  async function book(loaders, onProgress) {
    const p = new Uint8Array(loaders.length * N);
    let n = 0;
    for (let i = 0; i < loaders.length; i++) {
      try { p.set(await image(await loaders[i]()), n * N); n++; } catch (e) { if (e.network) throw e; }
      if (onProgress) onProgress(i + 1, loaders.length);
    }
    if (!n) throw new Error('비교할 이미지를 읽지 못했어요');
    return { k: 'b', n, p: b64(p.subarray(0, n * N)) };
  }

  function frames(url, cross) {
    return new Promise(res => {
      const v = document.createElement('video'), out = [];
      let done = false, timer, at = 0;
      const end = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        const d = Number.isFinite(v.duration) ? v.duration : 0;
        v.removeAttribute('src'); v.load();
        res({ d, list: out.length === 3 ? out : [] });
      };
      const wait = () => { clearTimeout(timer); timer = setTimeout(end, 8000); };
      const seek = () => { wait(); v.currentTime = v.duration * [0.2, 0.5, 0.8][at]; };
      if (cross) v.crossOrigin = 'anonymous';
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadedmetadata = () => { if (Number.isFinite(v.duration) && v.duration > 0) seek(); else end(); };
      v.onseeked = () => {
        try { out.push(shrink(v, v.videoWidth, v.videoHeight)); } catch (_) { return end(); }
        if (++at < 3) seek(); else end();
      };
      v.onerror = end;
      wait();
      v.src = url;
    });
  }

  // source: { size, read(start, end) }. 파일이 완전히 같은지는 앞뒤 조각으로 본다.
  async function video(source, url, cross) {
    const cut = 65536;
    const head = await source.read(0, Math.min(cut, source.size));
    const tail = await source.read(Math.max(0, source.size - cut), source.size);
    const both = new Uint8Array(head.length + tail.length);
    both.set(head); both.set(tail, head.length);
    const x = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', both)));
    const f = await frames(url, cross);
    const p = new Uint8Array(f.list.length * N);
    f.list.forEach((g, i) => p.set(g, i * N));
    return { k: 'v', s: source.size, x, d: f.d, n: f.list.length, p: b64(p) };
  }

  function same(a, i, b, j) {
    let sum = 0, wild = 0;
    for (let k = 0, p = i * N, q = j * N; k < N; k++) {
      const d = Math.abs(a[p + k] - b[q + k]);
      sum += d;
      if (d > 40 && ++wild > WILD) return false;
      if (sum > MEAN * N) return false;
    }
    return true;
  }

  // 거의 한 색인 쪽(빈 페이지 등)은 어느 책에나 있으니 세지 않는다.
  function useful(p, n) {
    const all = [...Array(n).keys()];
    const busy = all.filter(i => {
      let lo = 255, hi = 0;
      for (let k = i * N; k < (i + 1) * N; k++) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; }
      return hi - lo >= 24;
    });
    return busy.length >= Math.min(3, n) ? busy : all;
  }

  // 겹치면 { matched, total } 아니면 null
  function compare(a, b) {
    if (!a || !b || a.k !== b.k) return null;
    if (a.k === 'v') {
      if (a.s === b.s && a.x === b.x) return { exact: true };
      if (!a.n || !b.n || Math.abs(a.d - b.d) > Math.max(1.5, a.d * 0.01)) return null;
      const p = un64(a.p), q = un64(b.p);
      return [0, 1, 2].every(i => same(p, i, q, i)) && useful(p, 3).length ? { exact: false } : null;
    }
    const p = un64(a.p), q = un64(b.p), A = useful(p, a.n), B = useful(q, b.n);
    const small = Math.min(A.length, B.length), large = Math.max(A.length, B.length);
    if (!small || small / large < 0.6) return null;
    const free = new Set(B);
    // 같은 위치부터 가까운 순서로 찾는다.
    const match = (i, at) => {
      for (let off = 0; off < B.length; off++) {
        for (const k of off ? [at - off, at + off] : [at]) {
          const j = B[k];
          if (j !== undefined && free.has(j) && same(p, i, q, j)) { free.delete(j); return true; }
        }
      }
      return false;
    };
    const step = Math.max(1, Math.floor(A.length / 8));
    let probe = 0, tried = 0;
    for (let k = 0; k < A.length && tried < 8; k += step, tried++) if (match(A[k], Math.min(k, B.length - 1))) probe++;
    if (probe < Math.ceil(tried * 0.4)) return null;
    free.clear(); B.forEach(j => free.add(j));
    let matched = 0;
    A.forEach((i, k) => { if (match(i, Math.min(k, B.length - 1))) matched++; });
    return matched >= Math.ceil(small * RATIO) ? { matched, total: A.length } : null;
  }

  return { book, video, compare };
})();
