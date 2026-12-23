// 작은 ZIP 읽기·쓰기. 기기의 Blob과 클라우드(Range 요청)를 같은 방식으로 읽는다.
const Zip = (() => {
  const u16 = (b, o) => b[o] | (b[o + 1] << 8);
  const u32 = (b, o) => (u16(b, o) | (u16(b, o + 2) << 16)) >>> 0;
  const u64 = (b, o) => u32(b, o) + u32(b, o + 4) * 4294967296;

  const blobSource = blob => ({
    size: blob.size,
    read: async (s, e) => new Uint8Array(await blob.slice(s, e).arrayBuffer())
  });

  function decodeNames(list) {
    const strict = enc => new TextDecoder(enc, { fatal: true });
    const legacy = list.filter(e => !(e.flags & 0x800));
    let enc = 'utf-8';
    for (const c of ['utf-8', 'euc-kr', 'shift_jis']) {
      try { const d = strict(c); legacy.forEach(e => d.decode(e.raw)); enc = c; break; } catch (_) {}
    }
    const utf = new TextDecoder('utf-8'), old = new TextDecoder(enc);
    list.forEach(e => { e.name = ((e.flags & 0x800) ? utf : old).decode(e.raw); });
  }

  async function entries(src) {
    const tailLen = Math.min(src.size, 65557 + 20);
    const tailStart = src.size - tailLen;
    const tail = await src.read(tailStart, src.size);
    let p = tail.length - 22;
    while (p >= 0 && u32(tail, p) !== 0x06054b50) p--;
    if (p < 0) throw new Error('ZIP 파일이 아니거나 손상됐어요');
    let count = u16(tail, p + 10), cdSize = u32(tail, p + 12), cdOff = u32(tail, p + 16);
    if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) {
      if (p < 20 || u32(tail, p - 20) !== 0x07064b50) throw new Error('ZIP 파일이 손상됐어요');
      const at = u64(tail, p - 20 + 8);
      const z = await src.read(at, at + 56);
      count = u64(z, 32); cdSize = u64(z, 40); cdOff = u64(z, 48);
    }
    const cd = await src.read(cdOff, cdOff + cdSize);
    const list = [];
    let o = 0;
    for (let i = 0; i < count && o + 46 <= cd.length; i++) {
      if (u32(cd, o) !== 0x02014b50) break;
      const e = { flags: u16(cd, o + 8), method: u16(cd, o + 10), crc: u32(cd, o + 16), csize: u32(cd, o + 20), size: u32(cd, o + 24), offset: u32(cd, o + 42) };
      const nl = u16(cd, o + 28), xl = u16(cd, o + 30), cl = u16(cd, o + 32);
      e.raw = cd.slice(o + 46, o + 46 + nl);
      let x = o + 46 + nl;
      const xEnd = x + xl;
      while (x + 4 <= xEnd) {
        const id = u16(cd, x), len = u16(cd, x + 2);
        if (id === 1) {
          let q = x + 4;
          if (e.size === 0xffffffff) { e.size = u64(cd, q); q += 8; }
          if (e.csize === 0xffffffff) { e.csize = u64(cd, q); q += 8; }
          if (e.offset === 0xffffffff) { e.offset = u64(cd, q); }
        }
        x += 4 + len;
      }
      list.push(e);
      o += 46 + nl + xl + cl;
    }
    decodeNames(list);
    return list;
  }

  async function extract(src, e, type) {
    if (e.flags & 1) throw new Error('암호가 걸린 ZIP은 열 수 없어요');
    if (e.method !== 0 && e.method !== 8) throw new Error('지원하지 않는 압축 방식이에요');
    // 헤더와 본문을 한 번에 읽어 요청 수를 줄인다.
    const guess = 30 + e.raw.length + 256 + e.csize;
    let buf = await src.read(e.offset, Math.min(src.size, e.offset + guess));
    if (u32(buf, 0) !== 0x04034b50) throw new Error('ZIP 파일이 손상됐어요');
    const start = 30 + u16(buf, 26) + u16(buf, 28);
    let data = start + e.csize <= buf.length
      ? buf.subarray(start, start + e.csize)
      : await src.read(e.offset + start, e.offset + start + e.csize);
    if (e.method === 0) return new Blob([data], { type });
    if (typeof DecompressionStream === 'undefined') throw new Error('이 브라우저는 압축 해제를 지원하지 않아요. 업데이트해 주세요');
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Blob([await new Response(stream).arrayBuffer()], { type });
  }

  const table = new Uint32Array(256).map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function crc32(b) {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  // 압축 없이 묶는다(만화 이미지는 이미 압축돼 있다). Blob을 이어 붙여 메모리를 아낀다.
  async function build(files, onProgress) {
    if (files.length > 65000) throw new Error('파일이 너무 많아요');
    const parts = [], central = [], enc = new TextEncoder();
    let offset = 0;
    for (let i = 0; i < files.length; i++) {
      const { name, blob } = files[i];
      const nb = enc.encode(name);
      const crc = crc32(new Uint8Array(await blob.arrayBuffer()));
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x800, true);
      lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, blob.size, true);
      lh.setUint32(22, blob.size, true); lh.setUint16(26, nb.length, true);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x800, true);
      ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, blob.size, true);
      ch.setUint32(24, blob.size, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, offset, true);
      parts.push(lh.buffer, nb, blob);
      central.push(ch.buffer, nb);
      offset += 30 + nb.length + blob.size;
      if (offset > 4e9) throw new Error('한 권이 4GB를 넘어요');
      if (onProgress) onProgress((i + 1) / files.length);
    }
    const cdSize = central.reduce((s, x) => s + x.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
  }

  return { blobSource, entries, extract, build, crc32 };
})();
if (typeof module !== 'undefined') module.exports = Zip;
