// QR로 다른 기기에 연결 코드 옮기기. QR은 이 기기에서 만들고 읽으며, 어디에도 보내지 않는다.
const Pair = (() => {
  const $ = id => document.getElementById(id);
  let timer, session = null;

  function hide() {
    clearTimeout(timer);
    const c = $('qr-canvas');
    c.width = c.height = 0;
    $('qr-box').hidden = true;
  }
  function show() {
    if (!S3.on) return;
    const qr = qrcode(0, 'M');
    qr.addData(S3.encodeCode(S3.stores));
    qr.make();
    const n = qr.getModuleCount(), cell = 5, quiet = 4;
    const c = $('qr-canvas');
    c.width = c.height = (n + quiet * 2) * cell;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#000';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + quiet) * cell, (y + quiet) * cell, cell, cell);
    $('qr-box').hidden = false;
    timer = setTimeout(hide, 120000);
  }

  const loadDecoder = () => window.jsQR ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/jsQR.js';
    s.onload = res;
    s.onerror = () => { s.remove(); rej(new Error('QR 읽기 도구를 불러오지 못했어요')); };
    document.head.append(s);
  });

  function stop() {
    const s = session;
    session = null;
    if (!s) return;
    clearTimeout(s.timer);
    s.stream?.getTracks().forEach(t => t.stop());
    $('scan-video').srcObject = null;
    if ($('scan').open) $('scan').close();
  }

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
      msg.textContent = 'PC 화면의 QR을 화면에 맞춰 주세요';
      const canvas = document.createElement('canvas');
      const g = canvas.getContext('2d', { willReadFrequently: true });
      const tick = () => {
        if (s !== session) return;
        const w = video.videoWidth, h = video.videoHeight;
        if (w && h) {
          const k = Math.min(1, 900 / Math.max(w, h));
          canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
          g.drawImage(video, 0, 0, canvas.width, canvas.height);
          const data = g.getImageData(0, 0, canvas.width, canvas.height);
          const hit = jsQR(data.data, data.width, data.height);
          if (hit?.data.startsWith('PB1:')) { stop(); onFound(hit.data); return; }
          if (hit) msg.textContent = 'Poolbox에서 만든 QR이 아니에요';
        }
        s.timer = setTimeout(tick, 150);
      };
      tick();
    } catch (e) {
      if (s !== session) return;
      s.stream?.getTracks().forEach(t => t.stop());
      msg.textContent = e.name === 'NotAllowedError' ? '카메라 권한이 거절됐어요. 설정에서 허용하거나 연결 코드를 붙여 주세요' : e.message || '카메라를 켜지 못했어요';
    }
  }

  return { show, hide, scan, stop };
})();
