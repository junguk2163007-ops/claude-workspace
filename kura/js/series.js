// 이름에서 '제목'과 '권수'를 나눈다. 번호가 없거나 제목이 없으면 null.
// 알아보는 표기: 1권 · 제1권 · 1화 · 1부 · 1편 · 1巻 · vol.1 · v01 · ch.1 · ep1 · #1 · (1) · [1] · 01 · -1 · _1 · 상/중/하
const Series = (() => {
  const NUM = '(\\d{1,3}(?:\\.\\d)?)';
  const GAP = '[\\s_\\-.~·]';
  const PATTERNS = [
    new RegExp(`^(.*?)${GAP}*(?:제\\s*)?${NUM}\\s*(?:권|화|부|편|巻|卷|話)$`),
    new RegExp(`^(.*?)${GAP}*(?:제\\s*)?${NUM}\\s*권(?=${GAP}|:).*$`),               // 1권 - 부제목
    new RegExp(`^(.*?(?:^|[^a-z]))(?:volume|vol|v|chapter|ch|episode|ep)\\s*[._\\-]?\\s*${NUM}$`, 'i'),
    new RegExp(`^(.*?)\\s*#\\s*${NUM}$`),
    new RegExp(`^(.*?)\\s*[\\[(（【]\\s*${NUM}\\s*[\\])）】]$`),
    new RegExp(`^(.*?)${GAP}+${NUM}$`),
    /^(.*?[^\d\s_\-.~·])(\d{1,3})$/,
    /^(.*?)(?:[\s_\-.~·]+|\s*[[(（【]\s*)(상|중|하|上|中|下)(?:\s*[\])）】])?(?:\s*권)?$/
  ];
  const TAG = /\s*[[(（【「{]([^[\]()（）【】「」{}]*)[\])）】」}]\s*$/;
  const DONE = /[\s_\-.~]+(?:완|완결|完|end|fin)$/i;
  const VOLUME_TAG = /^\s*(?:\d{1,3}(?:\.\d)?|상|중|하|上|中|下)\s*$/;
  const PART = { 상: 1, 上: 1, 중: 2, 中: 2, 하: 3, 下: 3 };
  // 카메라·메신저가 붙이는 이름은 시리즈가 아니다.
  const PLAIN = new Set(['img', 'dsc', 'dscn', 'vid', 'mov', 'pxl', 'video', '동영상', '영상', 'kakaotalk', 'screenshot', '스크린샷', '사진']);

  // 뒤에 붙은 '(완)', '[고화질]', '완결' 같은 꼬리표는 떼고 본다.
  function trim(name) {
    let s = name.normalize('NFC').trim();
    for (;;) {
      const tag = TAG.exec(s);
      const next = tag && !VOLUME_TAG.test(tag[1]) ? s.slice(0, tag.index).trim() : s.replace(DONE, '').trim();
      if (next === s || !next) return s;
      s = next;
    }
  }

  function parse(name) {
    const s = trim(name);
    for (const re of PATTERNS) {
      const m = re.exec(s);
      if (!m) continue;
      const title = m[1].replace(/[\s_\-.~·,:([{（【]+$/, '').trim();
      const key = title.toLowerCase().replace(/[\s_\-.~·,:]+/g, '');
      if (!key || /^\d+$/.test(key) || PLAIN.has(key)) return null;
      return { key, title, vol: PART[m[2]] || Number(m[2]) };
    }
    return null;
  }

  return { parse };
})();
if (typeof module !== 'undefined') module.exports = Series;
