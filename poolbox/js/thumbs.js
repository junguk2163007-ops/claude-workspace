// 영상의 장면 한 컷(썸네일). 저장소에는 아무것도 올리지 않고 이 기기에만 담아 둔다.
// 그래서 저장 용량을 쓰지 않고, 이미 올린 영상은 기기마다 처음 볼 때 한 번만 읽는다.
const Thumbs = (() => {
  const SIZE = 640, WAIT = 25000, RETRY = 24 * 3600e3;
  const mem = new Map();      // key → 그림 주소(data:) 또는 '' (못 만듦)
  const boxes = new Map();    // key → 그림을 기다리는 칸들
  const queue = [], busy = new Set();
  let db, running = false;

  const open = () => db || (db = new Promise((res, rej) => {
    const r = indexedDB.open('poolbox-thumbs', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('t');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction('t', mode), r = fn(t.objectStore('t'));
      t.oncomplete = () => res(r && r.result);
      t.onerror = t.onabort = () => rej(t.error);
    });
  };
  async function read(key) {
    if (mem.has(key)) return mem.get(key);
    const v = await tx('readonly', s => s.get(key)).catch(() => null);
    if (!v || (!v.url && Date.now() - v.at > RETRY)) return null;
    mem.set(key, v.url);
    return v.url;
  }
  function write(key, url) {
    mem.set(key, url);
    return tx('readwrite', s => s.put({ url, at: Date.now() }, key)).catch(() => {});
  }

  function capture(src) {
    return new Promise(res => {
      const v = document.createElement('video');
      let done = false;
      const end = out => {
        if (done) return;
        done = true; clearTimeout(timer);
        v.onerror = v.onseeked = v.onloadedmetadata = null;
        v.removeAttribute('src'); v.load(); v.remove();
        res(out);
      };
      const timer = setTimeout(() => end(''), WAIT);
      const grab = tries => {
        if (done) return;
        if (!v.videoWidth) return end('');
        const k = Math.min(1, SIZE / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
        const g = c.getContext('2d');
        try {
          g.drawImage(v, 0, 0, c.width, c.height);
          // 아직 장면이 안 그려졌으면(투명) 조금 뒤에 다시 본다.
          if (g.getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] === 0) return tries < 10 ? void setTimeout(() => grab(tries + 1), 200) : end('');
          end(c.toDataURL('image/jpeg', .7));
        } catch (_) { end(''); }
      };
      v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.className = 'thumb-work';
      if (!src.startsWith('blob:')) v.crossOrigin = 'anonymous';
      v.onerror = () => end('');
      v.onloadedmetadata = async () => {
        // 아이폰은 한 번 재생해 봐야 장면을 읽을 수 있다. 소리 없이 잠깐만.
        try { await v.play(); v.pause(); } catch (_) {}
        if (done) return;
        v.onseeked = () => setTimeout(() => grab(0), 80);
        v.currentTime = Math.min(1, (v.duration || 0) / 10) || .01;
      };
      document.body.append(v);
      v.src = src;
    });
  }

  function paint(key) {
    const url = mem.get(key), set = boxes.get(key);
    if (url === undefined || !set) return;
    boxes.delete(key);
    if (url) set.forEach(b => put(b, url));
  }
  function put(box, url) {
    if (box.querySelector('img')) return;
    const img = document.createElement('img');
    img.alt = ''; img.draggable = false; img.src = url;
    box.append(img); box.classList.add('has');
  }
  // 한 번에 하나씩. 화면에서 사라진 것은 읽지 않는다.
  async function work() {
    if (running) return;
    running = true;
    while (queue.length) {
      const job = queue.shift();
      try {
        if (!job.local && ![...(boxes.get(job.key) || [])].some(b => b.isConnected)) continue;
        const src = await job.src();
        const url = await capture(src);
        if (job.local) URL.revokeObjectURL(src);
        await write(job.key, url);
        paint(job.key);
      } catch (_) {
      } finally { busy.delete(job.key); }
    }
    running = false;
  }
  function add(job, first) {
    if (busy.has(job.key)) return;
    busy.add(job.key);
    first ? queue.unshift(job) : queue.push(job);
    work();
  }

  const seen = new IntersectionObserver(list => {
    for (const e of list) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      const { key, src } = e.target.thumb;
      add({ key, src });
    }
  }, { rootMargin: '150px' });

  return {
    // 칸에 썸네일을 넣는다. 없으면 칸이 화면에 보일 때 만든다. src가 null이면 담아 둔 것만 쓴다.
    attach(box, key, src) {
      if (mem.get(key)) return put(box, mem.get(key));
      if (mem.get(key) === '') return;
      if (!boxes.has(key)) boxes.set(key, new Set());
      const set = boxes.get(key);
      set.forEach(b => { if (!b.isConnected && b !== box) set.delete(b); });
      set.add(box);
      if (busy.has(key)) return;
      read(key).then(url => {
        if (url !== null) return paint(key);
        if (src) { box.thumb = { key, src }; seen.observe(box); }
      });
    },
    // 새로 올리는 파일은 기기에 있는 원본에서 바로 만든다. 저장소를 읽지 않는다.
    fromFile(key, file) { mem.delete(key); add({ key, local: true, src: () => URL.createObjectURL(file) }, true); },
    get: key => mem.get(key) || '',
    async move(from, to) { const url = await read(from); if (url) await write(to, url); },
    drop(key) { mem.delete(key); tx('readwrite', s => s.delete(key)).catch(() => {}); }
  };
})();
