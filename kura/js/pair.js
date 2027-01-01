// QR이나 복사한 글자로 다른 기기에 클라우드 설정 옮기기. 모두 이 기기 안에서 만들고 읽으며, 어디에도 보내지 않는다.
// 내용은 주소(URL)가 아닌 글자라서 카메라 앱으로 찍어도 어느 서버로도 가지 않는다.
const Pair = (() => {
  const TAG = 'KURA1:';
  const $ = id => document.getElementById(id);

  const encode = c => TAG + JSON.stringify([new URL(c.endpoint).host.replace('.r2.cloudflarestorage.com', ''), c.bucket, c.accessKey, c.secretKey]);
  function decode(text) {
    if (!text || !text.startsWith(TAG)) return null;
    try {
      const [host, bucket, accessKey, secretKey] = JSON.parse(text.slice(TAG.length));
      return Cloud.normalize({ endpoint: 'https://' + host + '.r2.cloudflarestorage.com', bucket, accessKey, secretKey });
    } catch (_) { return null; }
  }

  // ---------- 글자로 옮기기 ----------
  // 메신저·메모를 거치며 생긴 줄바꿈·빈칸·둥근 따옴표는 되돌린다(값에는 원래 빈칸이 없다).
  const fromText = text => decode(String(text).replace(/\s+/g, '').replace(/[“”]/g, '"'));
  let copyTimer;
  function resetCopy() {
    clearTimeout(copyTimer);
    $('key-copy').textContent = '연결 정보 복사';
  }
  async function copy() {
    const cfg = Cloud.config;
    if (!cfg) return;
    resetCopy();
    try {
      await navigator.clipboard.writeText(encode(cfg));
      $('key-copy').textContent = '복사했어요';
    } catch (_) { $('key-copy').textContent = '복사하지 못했어요. 다시 눌러 주세요'; }
    copyTimer = setTimeout(resetCopy, 4000);
  }

  function pasteError(text) {
    $('key-msg').textContent = text;
    $('key-msg').hidden = !text;
  }

  // ---------- 보여주기 ----------
  let hideTimer;
  function hide() {
    clearTimeout(hideTimer);
    const c = $('qr-canvas');
    c.width = c.height = 0;
    $('qr-box').hidden = true;
    $('qr-show').hidden = !Cloud.on;
  }
  function show() {
    const cfg = Cloud.config;
    if (!cfg) return;
    const qr = qrcode(0, 'M');
    qr.addData(encode(cfg));
    qr.make();
    const n = qr.getModuleCount(), cell = 6, quiet = 4;
    const c = $('qr-canvas');
    c.width = c.height = (n + quiet * 2) * cell;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#000';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + quiet) * cell, (y + quiet) * cell, cell, cell);
    $('qr-box').hidden = false;
    $('qr-show').hidden = true;
    $('qr-box').scrollIntoView({ block: 'nearest' });
    hideTimer = setTimeout(hide, 120000);
  }

  // ---------- 읽기 ----------
  let session = null, loading = null;
  const loadDecoder = () => loading || (loading = new Promise((res, rej) => {
    if (window.jsQR) return res();
    const s = document.createElement('script');
    s.src = 'vendor/jsQR.js';
    s.onload = res;
    s.onerror = () => { loading = null; s.remove(); rej(new Error('QR 읽기 도구를 불러오지 못했어요. 인터넷을 확인해 주세요')); };
    document.head.append(s);
  }));

  function stop() {
    const s = session;
    session = null;
    if (!s) return;
    clearTimeout(s.timer);
    s.stream?.getTracks().forEach(t => t.stop());
    $('scan-video').srcObject = null;
    if ($('scan').open) $('scan').close();
  }

  // 카메라를 켜고, Kura QR을 읽으면 설정을 돌려준다.
  async function scan(onFound) {
    stop();
    const s = session = {};
    const msg = $('scan-msg'), video = $('scan-video');
    msg.textContent = '카메라를 켜는 중…';
    $('scan').showModal();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('이 브라우저에서는 카메라를 쓸 수 없어요');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (s !== session) return stream.getTracks().forEach(t => t.stop());
      s.stream = stream;
      video.srcObject = stream;
      await video.play();
      await loadDecoder();
      if (s !== session) return;
      msg.textContent = 'PC 화면의 QR을 네모 안에 맞춰 주세요';
      const canvas = document.createElement('canvas');
      const g = canvas.getContext('2d', { willReadFrequently: true });
      const tick = () => {
        if (s !== session) return;
        const w = video.videoWidth, h = video.videoHeight;
        if (w && h) {
          const k = Math.min(1, 800 / Math.max(w, h));
          canvas.width = Math.round(w * k);
          canvas.height = Math.round(h * k);
          g.drawImage(video, 0, 0, canvas.width, canvas.height);
          const data = g.getImageData(0, 0, canvas.width, canvas.height);
          const hit = jsQR(data.data, data.width, data.height);
          if (hit) {
            const cfg = decode(hit.data);
            if (cfg) { stop(); onFound(cfg); return; }
            msg.textContent = 'Kura에서 만든 QR이 아니에요';
          }
        }
        s.timer = setTimeout(tick, 150);
      };
      tick();
    } catch (e) {
      if (s !== session) return;
      s.stream?.getTracks().forEach(t => t.stop());
      msg.textContent = e.name === 'NotAllowedError' ? '카메라 권한이 거절됐어요. iPhone 설정에서 카메라를 허용하거나 직접 입력해 주세요'
        : e.name === 'NotFoundError' ? '카메라를 찾지 못했어요' : e.message || '카메라를 켜지 못했어요';
    }
  }

  function init(onFound) {
    $('key-copy').onclick = copy;
    $('key-paste').oninput = e => {
      const text = e.target.value.trim(), cfg = text && fromText(text);
      pasteError(text && !cfg ? 'Kura에서 복사한 연결 정보가 아니에요. 전체를 다시 붙여 넣어 주세요' : '');
      if (!cfg) return;
      e.target.value = '';
      onFound(cfg, 'text');
    };
    $('qr-show').onclick = show;
    $('qr-hide').onclick = hide;
    $('qr-scan').onclick = () => scan(onFound);
    $('scan-close').onclick = stop;
    $('scan').addEventListener('close', stop);
    $('settings').addEventListener('close', () => { hide(); stop(); resetCopy(); pasteError(''); $('key-paste').value = ''; });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { hide(); stop(); } });
  }

  return { init, hide, encode, decode };
})();
