// S3 호환 저장소 연결. 회사마다 하나씩 붙인다. 키는 이 기기에만 저장한다.
const S3 = (() => {
  const KEY = 'poolbox:stores';
  const TAG = 'PB1:';
  const enc = new TextEncoder();
  // limit: 이 앱에서 쓰는 최대 공간. reserve: 그 앞에서 올리기를 멈출 여유(없으면 0.2GB). virtual: 버킷 이름이 주소 앞에 붙는 방식.
  const PROVIDERS = {
    b2: { name: 'Backblaze B2', short: 'B2', re: /^s3\.([a-z0-9-]+)\.backblazeb2\.com$/, region: m => m[1], limit: 9.5e9, reserve: 0, versioned: true },
    r2: { name: 'Cloudflare R2', short: 'R2', re: /^[0-9a-f]{32}(\.eu|\.fedramp)?\.r2\.cloudflarestorage\.com$/, region: () => 'auto', limit: 9.5e9, reserve: 0 },  // 결제가 절대 나오면 안 된다. 무료 10GB 중 9.5GB까지만 쓴다.
    tigris: { name: 'Tigris', short: 'Tigris', re: /^(t3\.storage\.dev|fly\.storage\.tigris\.dev)$/, region: () => 'auto', limit: 5e9, virtual: true },
    filebase: { name: 'Filebase', short: 'Filebase', re: /^s3\.filebase\.(io|com)$/, region: () => 'us-east-1', limit: 5e9 },
    local: { name: '시험 저장소 1', short: '시험1', re: /^127\.0\.0\.1$/, region: () => 'us-east-1', limit: 9.5e9, reserve: 0, versioned: true },
    local2: { name: '시험 저장소 2', short: '시험2', re: /^localhost$/, region: () => 'us-east-1', limit: 5e9 }
  };

  // input: { endpoint, bucket, keyId, appKey, limitGB? }
  function normalize(input) {
    let ep = String(input.endpoint || '').trim();
    let bucket = String(input.bucket || '').trim();
    const keyId = String(input.keyId || '').trim(), appKey = String(input.appKey || '').trim();
    if (/^[0-9a-f]{32}$/i.test(ep)) ep = ep + '.r2.cloudflarestorage.com';
    if (!ep) throw new Error('Endpoint 칸을 채워 주세요');
    if (!/^https?:\/\//.test(ep)) ep = 'https://' + ep;
    let u;
    try { u = new URL(ep); } catch (_) { throw new Error('Endpoint 주소를 확인해 주세요'); }
    const provider = Object.keys(PROVIDERS).find(id => PROVIDERS[id].re.test(u.hostname));
    if (!provider) throw new Error('지원하는 곳은 Backblaze B2, Cloudflare R2, Tigris, Filebase예요');
    if (u.protocol !== 'https:' && !provider.startsWith('local')) throw new Error('https 주소만 쓸 수 있어요');
    const p = PROVIDERS[provider];
    if (!bucket) bucket = u.pathname.replace(/^\/+|\/+$/g, '');
    if (!bucket || !keyId || !appKey) throw new Error('빈 칸을 모두 채워 주세요');
    const gb = Number(input.limitGB);
    return { provider, endpoint: u.origin, region: p.region(u.hostname.match(p.re)), bucket, keyId, appKey, limit: gb > 0 ? Math.min(gb * 1e9, p.limit) : p.limit }; // 무료 용량보다 크게는 못 잡는다
  }
  const info = s => PROVIDERS[s.provider];

  let stores = [];
  try { stores = (JSON.parse(localStorage.getItem(KEY)) || []).filter(s => PROVIDERS[s.provider]).map(s => ({ ...s, limit: Math.min(s.limit || Infinity, PROVIDERS[s.provider].limit) })); } catch (_) {}
  const persist = () => localStorage.setItem(KEY, JSON.stringify(stores));

  const b64 = s => btoa(String.fromCharCode(...enc.encode(s)));
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
  const encodeCode = list => TAG + b64(JSON.stringify(list.map(s => [s.endpoint, s.bucket, s.keyId, s.appKey, s.limit / 1e9])));
  function decodeCode(text) {
    const t = String(text || '').replace(/\s+/g, '');
    if (!t.startsWith(TAG)) throw new Error('PB1: 으로 시작하는 연결 코드를 붙여 주세요');
    let a;
    try { a = JSON.parse(unb64(t.slice(TAG.length))); } catch (_) { throw new Error('연결 코드가 잘렸어요. 다시 복사해 주세요'); }
    if (typeof a[0] === 'string') a = [a]; // 설정 명령이 만든 코드는 저장소 하나
    return a.map(([endpoint, bucket, keyId, appKey, limitGB]) => normalize({ endpoint, bucket, keyId, appKey, limitGB }));
  }

  const esc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  const path = key => key.split('/').map(esc).join('/');
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  async function hmac(key, data) {
    const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
  }

  // 서명이 붙은 주소를 만든다. headers에 준 값은 요청 때 똑같이 보내야 한다.
  async function presign(c, method, key, { query = {}, headers = {}, expires = 3600, now = new Date() } = {}) {
    const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const day = stamp.slice(0, 8), scope = `${day}/${c.region}/s3/aws4_request`;
    const base = new URL(c.endpoint), virtual = info(c).virtual;
    const host = virtual ? `${c.bucket}.${base.host}` : base.host;
    const uri = virtual ? '/' + path(key) : '/' + esc(c.bucket) + (key ? '/' + path(key) : '');
    const all = { host };
    for (const [k, v] of Object.entries(headers)) all[k.toLowerCase()] = String(v).trim();
    const names = Object.keys(all).sort();
    const q = {
      ...query,
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${c.keyId}/${scope}`,
      'X-Amz-Date': stamp, 'X-Amz-Expires': String(expires), 'X-Amz-SignedHeaders': names.join(';')
    };
    const qs = Object.keys(q).sort().map(k => esc(k) + '=' + esc(q[k])).join('&');
    const canonical = [method, uri, qs, names.map(n => n + ':' + all[n] + '\n').join(''), names.join(';'), 'UNSIGNED-PAYLOAD'].join('\n');
    const hash = hex(await crypto.subtle.digest('SHA-256', enc.encode(canonical)));
    let k = await hmac(enc.encode('AWS4' + c.appKey), day);
    for (const part of [c.region, 's3', 'aws4_request']) k = await hmac(k, part);
    const sig = hex(await hmac(k, ['AWS4-HMAC-SHA256', stamp, scope, hash].join('\n')));
    return `${base.protocol}//${host}${uri}?${qs}&X-Amz-Signature=${sig}`;
  }

  function explain(s, status, body = '') {
    const who = info(s).short + ': ';
    if (/cap_exceeded|CapExceeded|storage cap/i.test(body)) return who + '무료 한도를 넘어서 거절됐어요';
    if (status === 403) return who + '접근이 거절됐어요. 키를 확인해 주세요';
    if (status === 404) return who + '버킷이나 파일을 찾지 못했어요';
    return who + '저장소 오류(' + status + ')';
  }
  async function send(s, method, key, { query, headers } = {}) {
    const url = await presign(s, method, key, { query, headers });
    let res;
    try { res = await fetch(url, { method, headers, cache: 'no-store' }); }
    catch (_) { throw new Error(navigator.onLine ? `${info(s).short}에 닿지 않아요. 접속 허용(CORS) 설정을 확인해 주세요` : '인터넷에 연결돼 있지 않아요'); }
    if (!res.ok) throw new Error(explain(s, res.status, await res.text().catch(() => '')));
    return res;
  }

  const txt = (n, tag) => n.getElementsByTagName(tag)[0]?.textContent || '';
  // B2는 옛 버전도 용량을 차지해서 버전까지 전부 읽는다.
  async function list(s) {
    const out = [], versioned = info(s).versioned;
    let next = {};
    while (next) {
      const query = versioned ? { versions: '', ...next } : { 'list-type': '2', ...next };
      const xml = new DOMParser().parseFromString(await (await send(s, 'GET', '', { query })).text(), 'application/xml');
      const tags = versioned ? [['Version', false], ['DeleteMarker', true]] : [['Contents', false]];
      for (const [tag, marker] of tags) {
        for (const n of xml.getElementsByTagName(tag)) {
          out.push({ key: txt(n, 'Key'), vid: versioned ? txt(n, 'VersionId') : null, latest: versioned ? txt(n, 'IsLatest') === 'true' : true, size: marker ? 0 : Number(txt(n, 'Size')), time: Date.parse(txt(n, 'LastModified')), marker });
        }
      }
      const root = xml.documentElement;
      if (txt(root, 'IsTruncated') !== 'true') next = null;
      else next = versioned ? { 'key-marker': txt(root, 'NextKeyMarker'), 'version-id-marker': txt(root, 'NextVersionIdMarker') } : { 'continuation-token': txt(root, 'NextContinuationToken') };
    }
    return out;
  }

  async function put(s, key, blob, type, onProgress) {
    const url = await presign(s, 'PUT', key, { expires: 6 * 3600 });
    await new Promise((res, rej) => {
      const x = new XMLHttpRequest();
      x.open('PUT', url);
      x.setRequestHeader('content-type', type || 'application/octet-stream');
      x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => (x.status === 200 ? res() : rej(new Error(explain(s, x.status, x.responseText))));
      x.onerror = () => rej(new Error(`${info(s).short}: 업로드가 끊겼어요. 인터넷을 확인해 주세요`));
      x.send(blob);
    });
  }

  // 저장소 안에서 복사(내려받았다 다시 올리지 않는다).
  async function copy(s, from, to) {
    const res = await send(s, 'PUT', to, { headers: { 'x-amz-copy-source': '/' + esc(s.bucket) + '/' + path(from) } });
    if ((await res.text()).includes('<Error>')) throw new Error(`${info(s).short}: 복사에 실패했어요`);
  }

  const url = (s, key, { download, type, expires = 12 * 3600, now } = {}) => {
    const query = {};
    if (download) query['response-content-disposition'] = `attachment; filename*=UTF-8''${esc(download)}`;
    if (type) query['response-content-type'] = type;
    return presign(s, 'GET', key, { query, expires, now });
  };

  // 화면 없이(PowerShell) 접속 허용을 거는 명령. 키는 들어가지 않고 1시간 뒤 못 쓴다.
  async function corsCommand(s, origin) {
    const signed = await presign(s, 'PUT', '', { query: { cors: '' } });
    const methods = ['GET', 'PUT', 'HEAD', 'DELETE'].map(m => `<AllowedMethod>${m}</AllowedMethod>`).join('');
    return `$b = [Text.Encoding]::UTF8.GetBytes('<CORSConfiguration><CORSRule><AllowedOrigin>${origin}</AllowedOrigin>${methods}<AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule></CORSConfiguration>')
$md5 = [Convert]::ToBase64String([Security.Cryptography.MD5]::Create().ComputeHash($b))
Invoke-WebRequest -UseBasicParsing -Method Put -Uri '${signed}' -ContentType 'application/xml' -Headers @{ 'Content-MD5' = $md5 } -Body $b
`;
  }

  return {
    get stores() { return stores.map(s => ({ ...s })); },
    get on() { return stores.length > 0; },
    info, normalize, presign, encodeCode, decodeCode, corsCommand,
    // 연결을 확인한 뒤 저장한다. 같은 회사는 하나만 남는다.
    async add(s) {
      await list(s);
      const i = stores.findIndex(x => x.provider === s.provider);
      if (i < 0) stores.push(s); else stores[i] = s;
      persist();
    },
    setLimit(provider, gb) {
      const s = stores.find(x => x.provider === provider);
      if (!s) return;
      s.limit = gb > 0 ? Math.min(gb * 1e9, PROVIDERS[provider].limit) : PROVIDERS[provider].limit;
      persist();
    },
    remove(provider) { stores = stores.filter(s => s.provider !== provider); persist(); },
    list, put, copy, url,
    get: (s, key) => send(s, 'GET', key),
    del: (s, key, vid) => send(s, 'DELETE', key, { query: vid && vid !== 'null' ? { versionId: vid } : {} })
  };
})();
