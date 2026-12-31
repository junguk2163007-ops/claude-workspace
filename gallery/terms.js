/* 낱말 뜻 팝업: 뜻풀이가 있는 낱말은 점선 밑줄, 누르면 뜻. 없는 낱말은 두 번 눌러 사전에서 찾기. AI 호출 없이 동작한다 */
(() => {
  'use strict';
  const G = window.GLOSSARY || {};
  const NOT = window.GLOSSARY_NOT || {}; // 뒤에 이 글자가 붙으면 다른 낱말 (모스크 + 바)
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keys = Object.keys(G).sort((a, b) => b.length - a.length);
  // 낱말 앞에 한글이 없을 때만 (뒤에는 조사가 붙는다)
  const re = keys.length ? new RegExp(keys.map((k) => esc(k) + (NOT[k] ? '(?!' + NOT[k] + ')' : '')).join('|'), 'g') : null;

  // 해설·감상 포인트·더 긴 이야기 각각에서 처음 나온 곳에만 밑줄
  function mark(root) {
    if (!re) return;
    for (const block of root.querySelectorAll('.notes > .story, .notes > .lookbox, .notes > .tale')) {
      const seen = new Set();
      for (const el of block.querySelectorAll('p:not(.tale-title), li')) {
        let node = el.firstChild;
        if (!node || node.nodeType !== 3) continue;
        const found = [];
        re.lastIndex = 0;
        for (let m; (m = re.exec(node.data));) {
          if (seen.has(m[0]) || /[가-힣]/.test(node.data[m.index - 1] || '')) continue;
          seen.add(m[0]);
          found.push({ at: m.index, word: m[0] });
        }
        for (const { at, word } of found.reverse()) { // 뒤에서부터 잘라야 앞쪽 자리가 그대로다
          const hit = node.splitText(at);
          hit.splitText(word.length);
          const span = document.createElement('span');
          span.className = 'term';
          span.tabIndex = 0;
          span.setAttribute('role', 'button');
          span.textContent = word;
          hit.replaceWith(span);
        }
      }
    }
  }

  const pop = document.createElement('div');
  pop.id = 'pop';
  pop.hidden = true;
  pop.setAttribute('role', 'dialog');
  document.body.append(pop);
  const hide = () => { pop.hidden = true; };
  const dict = (word) => 'https://ko.dict.naver.com/#/search?query=' + encodeURIComponent(word);

  function show(word, rect) {
    pop.textContent = '';
    const b = document.createElement('b');
    b.textContent = word;
    const p = document.createElement('p');
    p.textContent = G[word] || '여기에는 뜻풀이가 없는 낱말이에요.';
    const a = document.createElement('a');
    a.href = dict(word);
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = G[word] ? '국어사전에서 더 보기' : '네이버 국어사전에서 찾기';
    pop.append(b, p, a);
    pop.hidden = false;
    const w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(10, Math.min(innerWidth - w - 10, rect.left + rect.width / 2 - w / 2)) + 'px';
    pop.style.top = (rect.bottom + 8 + h < innerHeight - 8 ? rect.bottom + 8 : Math.max(8, rect.top - h - 8)) + 'px';
  }

  // 누른 자리의 낱말 (띄어쓰기·문장부호까지). 흔한 조사는 떼고 찾는다
  const TAIL = /(으로써|으로서|에게서|에서는|에서도|이라는|이라고|입니다|했습니다|였습니다|이었습니다|에서|에게|으로|까지|부터|처럼|보다|에는|라는|라고|은|는|이|가|을|를|의|에|와|과|로|도|만)$/;
  function wordAt(x, y) {
    let node, offset;
    if (document.caretPositionFromPoint) {
      const c = document.caretPositionFromPoint(x, y);
      if (c) { node = c.offsetNode; offset = c.offset; }
    } else if (document.caretRangeFromPoint) {
      const c = document.caretRangeFromPoint(x, y);
      if (c) { node = c.startContainer; offset = c.startOffset; }
    }
    if (!node || node.nodeType !== 3) return null;
    const s = node.data, ch = /[0-9A-Za-z가-힣一-龥]/;
    let a = Math.min(offset, s.length), z = a;
    while (a > 0 && ch.test(s[a - 1])) a--;
    while (z < s.length && ch.test(s[z])) z++;
    if (z <= a) return null;
    const range = document.createRange();
    range.setStart(node, a);
    range.setEnd(node, z);
    const rect = range.getBoundingClientRect();
    if (y < rect.top - 6 || y > rect.bottom + 6 || x < rect.left - 6 || x > rect.right + 6) return null;
    let word = s.slice(a, z);
    const known = keys.find((k) => word.startsWith(k) && !(NOT[k] && word.slice(k.length).startsWith(NOT[k])) && word.length - k.length <= 2);
    if (known) word = known;
    else {
      const cut = word.replace(TAIL, '');
      if (cut.length >= 2) word = cut;
    }
    return { word, rect };
  }

  let last = null;
  document.addEventListener('click', (e) => {
    if (pop.contains(e.target)) return;
    const term = e.target.closest?.('.term');
    if (term) { last = null; show(term.textContent, term.getBoundingClientRect()); return; }
    hide();
    // 뜻풀이가 없는 낱말: 해설 글을 두 번 누르면 (폰은 두 번 탭)
    const inText = e.target.closest?.('article p, article li, article h2, article h4, article dd');
    if (!inText || e.target.closest('a, button')) { last = null; return; }
    const now = performance.now();
    if (last && now - last.t < 400 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24) {
      last = null;
      const found = wordAt(e.clientX, e.clientY);
      if (found) show(found.word, found.rect);
    } else last = { t: now, x: e.clientX, y: e.clientY };
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('term')) { e.preventDefault(); e.target.click(); }
    else if (e.key.startsWith('Arrow')) hide();
  });
  document.addEventListener('scroll', hide, { capture: true, passive: true });
  addEventListener('resize', hide);

  window.Terms = { mark, hide };
})();
