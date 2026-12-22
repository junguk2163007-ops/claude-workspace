// Cloudflare R2 (S3 호환) 연결. 키는 이 기기에만 저장하고, 요청마다 서명한 주소를 만든다.
const Cloud = (() => {
  const LIMIT = 10e9;          // 무료 보관 한도 10GB
  const MARGIN = 20e6;         // 목록 파일 몫
  const KEY = 'kura:r2';
  const enc = new TextEncoder();

  let cfg = null;
  if (typeof localStorage !== 'undefined') { try { cfg = JSON.parse(localStorage.getItem(KEY)); } catch (_) {} }

  // 계정 ID만 넣거나, 대시보드의 S3 주소(https://….r2.cloudflarestorage.com/버킷)를 그대로 붙여도 된다.
  function normalize(input) {
    let ep = String(input.endpoint || '').trim(), bucket = String(input.bucket || '').trim();
    if (/^[0-9a-f]{32}$/i.test(ep)) ep = 'https://' + ep + '.r2.cloudflarestorage.com';
    let u;
    try { u = new URL(/^https?:\/\//.test(ep) ? ep : 'https://' + ep); } catch (_) { throw new Error('계정 ID 또는 S3 주소를 확인해 주세요'); }
    if (!u.hostname.endsWith('.r2.cloudflarestorage.com')) throw new Error('R2 주소(….r2.cloudflarestorage.com)가 아니에요');
    const seg = u.pathname.replace(/^\/+|\/+$/g, '');
    if (!bucket) bucket = seg;
    const accessKey = String(input.accessKey || '').trim(), secretKey = String(input.secretKey || '').trim();
    if (!bucket || !accessKey || !secretKey) throw new Error('빈 칸을 모두 채워 주세요');
    return { endpoint: 'https://' + u.host, bucket, accessKey, secretKey };
  }

  const esc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  async function hmac(key, data) {
    const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
  }

  async function presign(c, method, key, query = {}, expires = 3600, now = new Date()) {
    const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const day = stamp.slice(0, 8), scope = `${day}/auto/s3/aws4_request`;
    const host = new URL(c.endpoint).host;
    const path = '/' + esc(c.bucket) + (key ? '/' + key.split('/').map(esc).join('/') : '');
    const q = {
      ...query,
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${c.accessKey}/${scope}`,
      'X-Amz-Date': stamp, 'X-Amz-Expires': String(expires), 'X-Amz-SignedHeaders': 'host'
    };
    const qs = Object.keys(q).sort().map(k => esc(k) + '=' + esc(q[k])).join('&');
    const canonical = [method, path, qs, 'host:' + host + '\n', 'host', 'UNSIGNED-PAYLOAD'].join('\n');
    const hash = hex(await crypto.subtle.digest('SHA-256', enc.encode(canonical)));
    let k = await hmac(enc.encode('AWS4' + c.secretKey), day);
    for (const part of ['auto', 's3', 'aws4_request']) k = await hmac(k, part);
    const sig = hex(await hmac(k, ['AWS4-HMAC-SHA256', stamp, scope, hash].join('\n')));
    return `${c.endpoint}${path}?${qs}&X-Amz-Signature=${sig}`;
  }

  function explain(status) {
    if (status === 403) return '접근이 거절됐어요. 키와 권한(Object Read & Write)을 확인해 주세요';
    if (status === 404) return '버킷이나 파일을 찾지 못했어요';
    return '클라우드 오류(' + status + ')';
  }
  async function send(method, key, { query, headers, body, ok = [200, 204, 206], wait } = {}) {
    if (!cfg) throw new Error('클라우드가 연결돼 있지 않아요');
    const url = await presign(cfg, method, key, query);
    let res;
    // 목록을 읽는 요청이 멈춰 있으면 뒤의 자동 업로드가 다 밀리므로 시간 제한을 둔다.
    try { res = await fetch(url, { method, headers, body, cache: 'no-store', signal: wait ? AbortSignal.timeout?.(wait) : undefined }); }
    catch (_) { throw new Error(navigator.onLine ? '클라우드에 닿지 않아요. 주소와 CORS 설정을 확인해 주세요' : '인터넷에 연결돼 있지 않아요'); }
    if (!ok.includes(res.status)) throw new Error(explain(res.status));
    return res;
  }

  async function getJSON(key, empty) {
    const res = await send('GET', key, { ok: [200, 404], wait: 60000 });
    if (res.status === 404) {
      const text = await res.text();
      if (/NoSuchBucket/.test(text)) throw new Error('버킷 이름을 확인해 주세요');
      return empty;
    }
    return res.json();
  }
  const putJSON = (key, data) => send('PUT', key, { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });

  // 같은 창에서의 목록 수정은 한 줄로 세워, 항상 최신 목록을 읽고 고친다.
  let chain = Promise.resolve();
  function locked(fn) { const p = chain.then(fn); chain = p.catch(() => {}); return p; }
  const readIndex = () => getJSON('kura/index.json', { v: 1, items: [] });
  const updateIndex = fn => locked(async () => {
    const idx = await readIndex();
    idx.items = fn(idx.items);
    await putJSON('kura/index.json', idx);
    return idx;
  });

  async function usage() {
    let total = 0, token = null;
    do {
      const query = { 'list-type': '2' };
      if (token) query['continuation-token'] = token;
      const xml = new DOMParser().parseFromString(await (await send('GET', '', { query, wait: 60000 })).text(), 'application/xml');
      xml.querySelectorAll('Contents > Size').forEach(n => { total += Number(n.textContent); });
      token = xml.querySelector('IsTruncated')?.textContent === 'true' ? xml.querySelector('NextContinuationToken')?.textContent : null;
    } while (token);
    return total;
  }

  async function upload(key, blob, type, onProgress) {
    const used = await usage();
    if (used + blob.size > LIMIT - MARGIN) {
      throw Object.assign(new Error(`올리면 10GB를 넘어서 막았어요 (사용 ${(used / 1e9).toFixed(2)}GB + 파일 ${(blob.size / 1e9).toFixed(2)}GB)`), { full: 'full' });
    }
    if (blob.size > 4.9e9) throw Object.assign(new Error('파일 하나는 4.9GB까지 올릴 수 있어요'), { full: 'big' });
    const url = await presign(cfg, 'PUT', key, {}, 6 * 3600);
    await new Promise((res, rej) => {
      const x = new XMLHttpRequest();
      x.open('PUT', url);
      x.setRequestHeader('content-type', type || 'application/octet-stream');
      x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => (x.status === 200 ? res() : rej(new Error(explain(x.status))));
      x.onerror = () => rej(new Error('업로드가 끊겼어요. 인터넷과 CORS 설정을 확인해 주세요'));
      x.send(blob);
    });
  }

  async function download(key, size, onProgress) {
    const res = await send('GET', key);
    if (!res.body) return res.blob();
    const reader = res.body.getReader(), chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      // 조각을 바로 Blob으로 바꿔 큰 파일에서도 메모리를 덜 쓴다.
      chunks.push(new Blob([value]));
      got += value.length;
      if (onProgress && size) onProgress(Math.min(1, got / size));
    }
    if (size && got !== size) throw new Error('내려받기가 중간에 끊겼어요');
    return new Blob(chunks);
  }

  // 클라우드의 ZIP을 통째로 받지 않고 필요한 부분만 읽는다.
  const source = (key, size) => ({
    size,
    read: async (s, e) => {
      const res = await send('GET', key, { headers: { range: `bytes=${s}-${e - 1}` }, ok: [206] });
      return new Uint8Array(await res.arrayBuffer());
    }
  });

  return {
    LIMIT,
    get on() { return !!cfg; },
    get config() { return cfg ? { ...cfg } : null; },
    normalize, presign,
    async connect(input) {
      const next = normalize(input), prev = cfg;
      cfg = next;
      try { const used = await usage(); await readIndex(); localStorage.setItem(KEY, JSON.stringify(next)); return used; }
      catch (e) { cfg = prev; throw e; }
    },
    disconnect() { cfg = null; localStorage.removeItem(KEY); },
    readIndex, updateIndex, usage, upload, download, source,
    remove: key => send('DELETE', key),
    readPrint: id => getJSON(`kura/fp/${id}.json`, null),
    writePrint: (id, print) => putJSON(`kura/fp/${id}.json`, print),
    readProgress: () => getJSON('kura/progress.json', { v: 1, p: {} }),
    writeProgress: merge => locked(async () => {
      const cur = await getJSON('kura/progress.json', { v: 1, p: {} });
      cur.p = merge(cur.p);
      await putJSON('kura/progress.json', cur);
      return cur;
    }),
    streamUrl: key => presign(cfg, 'GET', key, {}, 12 * 3600)
  };
})();
if (typeof module !== 'undefined') module.exports = Cloud;
