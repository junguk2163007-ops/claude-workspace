// 컬러인지 흑백인지 가린다. 전부 이 기기에서 하고, 표지를 뺀 본문 몇 장만 본다.
const Color = (() => {
  const W = 64, MAX_H = 1024;

  // 볼 쪽 번호: 표지(첫 장)는 빼고 본문에서 고르게 여섯 장. 두 장 이하면 전부 본다.
  function samples(n) {
    if (n <= 2) return [...Array(n).keys()];
    return [...new Set([0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(f => Math.max(1, Math.min(n - 1, Math.floor(n * f)))))];
  }

  // 한 장에서 색이 있는 점의 비율. 누렇게 바랜 종이는 종이색을 흰색으로 맞춘 뒤에 센다.
  // 그림이 거의 없는 여백 장이면 null.
  function page(d) {
    const sum = [0, 0, 0];
    let bright = 0;
    const total = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 > 170) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; bright++; }
    }
    let gain = [1, 1, 1];
    if (bright > total * 0.2) {
      const paper = sum.map(x => x / bright), [r, g, b] = paper;
      // 누런 종이 모양(빨강 ≥ 초록 ≥ 파랑, 차이가 너무 크지 않음)일 때만 맞춘다.
      if (r >= g && g >= b && r - b < 70) gain = paper.map(x => r / x);
    }
    let colored = 0, drawn = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] * gain[0], g = d[i + 1] * gain[1], b = d[i + 2] * gain[2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      if (max - min > 40) colored++;
      if (min < 225) drawn++;
    }
    return drawn < total * 0.04 ? null : colored / total;
  }

  async function read(blob, canvas) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      canvas.width = W;
      canvas.height = Math.max(1, Math.min(MAX_H, Math.round(W * img.naturalHeight / img.naturalWidth)));
      const g = canvas.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#fff';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      return page(g.getImageData(0, 0, canvas.width, canvas.height).data);
    } finally { URL.revokeObjectURL(url); }
  }

  // loaders: 쪽마다 Blob을 돌려주는 함수. 그림이 있는 장의 절반 이상에 색이 있으면 컬러.
  async function book(loaders) {
    const canvas = document.createElement('canvas');
    let seen = 0, hits = 0, failed = 0;
    for (const i of samples(loaders.length)) {
      let ratio;
      try { ratio = await read(await loaders[i](), canvas); } catch (e) { if (e.network) throw e; failed++; continue; }
      if (ratio === null) continue;
      seen++;
      if (ratio > 0.05) hits++;
    }
    if (!seen && failed) throw new Error('색을 확인할 이미지를 읽지 못했어요');
    return seen > 0 && hits * 2 >= seen;
  }

  return { book, samples };
})();
