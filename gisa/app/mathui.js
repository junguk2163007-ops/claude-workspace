// 수식 화면: 글 속의 한 줄 수식(1/√(LC), V × R₂ / (R₁ + R₂) …)을 기출 문제집처럼
// 분자 위·분모 아래 분수, 윗줄 있는 제곱근, 위첨자로 바꿔 그린다. 바꾸는 규칙은 engine/typeset.js.
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !G.typeset) return;

  // 건드리지 않는 자리: 입력칸, 그림, 계산기·AI 패널(자기 글자를 따로 그림), 이미 바꾼 수식
  // (진행 표시 "16/44", "연속 2/3", "열린 개념 17/42" 같은 화면 장식 글자도 건드리지 않는다)
  const SKIP =
    'script,style,svg,input,textarea,select,option,#calc,#side,.ai-msg,.mxo,.mf,.mf-r,.mf-sup,.cele,.toast,.qid,code.expr,' +
    '#update-log,.today-news,.today-tools,.today-meta,.eyebrow,.stat-line,.state,.banner,.lockbar,.tabs,.tag,.chip,.streak,.lesson-no,.bar,.progress-tile,.field,.switch,.msg,.stat-sub,.nowrap,button.row,.row-head,.ex-head,.ex-result,.ex-sec,.exam-entry,.ex-confirm,#bookmark-panel,#weak-panel,#exam-history,.bm-btn,.cfig';

  const plain = (nodes) =>
    nodes
      .map((n) => {
        if (n.t === 'tx' || n.t === 'v') return n.s;
        if (n.t === 'math') return plain(n.b);
        if (n.t === 'frac') return plain(n.n) + ' 나누기 ' + plain(n.d);
        if (n.t === 'sqrt') return (n.i ? '세제곱근 ' : '루트 ') + plain(n.b);
        return ' 제곱 ' + plain(n.b);
      })
      .join('');

  function build(nodes) {
    const f = document.createDocumentFragment();
    nodes.forEach((n) => f.appendChild(one(n)));
    return f;
  }
  function el(tag, cls) {
    const e = document.createElement(tag);
    e.className = cls;
    return e;
  }
  function one(n) {
    if (n.t === 'tx') return document.createTextNode(n.s);
    if (n.t === 'v') {
      const i = el('i', 'mv');
      i.textContent = n.s;
      return i;
    }
    if (n.t === 'math') {
      const m = el('span', 'mx');
      m.appendChild(build(n.b));
      return m;
    }
    if (n.t === 'frac') {
      const s = el('span', 'mf');
      s.setAttribute('role', 'math');
      s.setAttribute('aria-label', plain([n]));
      const a = el('span', 'mf-n');
      a.appendChild(build(n.n));
      const b = el('span', 'mf-d');
      b.appendChild(build(n.d));
      s.append(a, b);
      return s;
    }
    if (n.t === 'sqrt') {
      const s = el('span', 'mf-r' + (n.b.some((x) => x.t === 'frac') ? ' tall' : ''));
      s.setAttribute('role', 'math');
      s.setAttribute('aria-label', plain([n]));
      if (n.i) {
        const i = el('span', 'mf-ri');
        i.appendChild(build(n.i));
        s.appendChild(i);
      }
      const sign = el('span', 'mf-rs');
      sign.textContent = '√';
      const body = el('span', 'mf-rb');
      body.appendChild(build(n.b));
      s.append(sign, body);
      return s;
    }
    const sup = el('sup', 'mf-sup');
    sup.appendChild(build(n.b));
    return sup;
  }

  // opts.force: root 자신이나 그 바깥이 건너뛰는 자리(.ai-msg 말풍선 등)여도 root 안의 글은 바꾼다
  function typeset(root, opts) {
    if (!root) return;
    const force = !!(opts && opts.force);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const targets = [];
    let n;
    while ((n = walker.nextNode())) {
      const v = n.nodeValue;
      if (!v || !/[/√∛^=≈∝]/.test(v)) continue;
      if (/\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}/.test(v)) continue; // "11/16 16:15" 같은 날짜·시각은 분수가 아님
      const p = n.parentElement;
      if (!p) continue;
      const hit = p.closest(SKIP);
      if (hit && !(force && (hit === root || hit.contains(root)))) continue;
      targets.push(n);
    }
    targets.forEach((tn) => {
      const nodes = G.typeset(tn.nodeValue);
      if (!nodes) return;
      // 복사할 때 원문 그대로 나오게 원래 글을 data-src 에 같이 둔다
      const w = document.createElement('span');
      w.className = 'mxo';
      w.dataset.src = tn.nodeValue;
      w.appendChild(build(nodes));
      tn.parentNode.replaceChild(w, tn);
    });
  }

  // 분수·제곱근으로 바꿔 그린 글을 드래그해 복사하면 조각마다 줄이 바뀌어 붙던 문제:
  // 원문(data-src)으로 되돌리고, 줄바꿈은 원래 문단 단위로만 남긴다
  const wrapText = (e) => {
    const t = e.textContent;
    return t.length > 1 && !/^\(.*\)$/.test(t) ? '(' + t + ')' : t;
  };
  function plainOfMath(box) {
    const q = (sel) => Array.prototype.slice.call(box.querySelectorAll(sel));
    q('.mf').forEach((e) => {
      const nn = e.querySelector('.mf-n');
      const dd = e.querySelector('.mf-d');
      e.replaceWith(document.createTextNode(wrapText(nn || { textContent: '' }) + '/' + wrapText(dd || { textContent: '' })));
    });
    q('.mf-r').forEach((e) => {
      const b = e.querySelector('.mf-rb');
      e.replaceWith(document.createTextNode('√(' + (b ? b.textContent : '') + ')'));
    });
    q('.mf-sup').forEach((e) => e.replaceWith(document.createTextNode('^' + wrapText(e))));
  }
  document.addEventListener('copy', (ev) => {
    if (ev.defaultPrevented || !ev.clipboardData) return;
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const box = document.createElement('div');
    box.appendChild(range.cloneContents());
    if (!box.querySelector('.mxo, .mf, .mf-r, .mf-sup, .mx')) {
      // 한 수식 글 안쪽만 골랐을 때는 조각에 .mxo 가 없을 수 있어 부모를 본다
      const anc = range.commonAncestorContainer;
      const host = anc && (anc.nodeType === 1 ? anc : anc.parentElement);
      if (!host || !host.closest || !host.closest('.mxo')) return;
    }
    box.querySelectorAll('.mxo').forEach((w) => w.replaceWith(document.createTextNode(w.getAttribute('data-src') || w.textContent)));
    plainOfMath(box);
    box.style.cssText = 'position:fixed;left:-99999px;top:0;width:640px;white-space:pre-wrap';
    document.body.appendChild(box);
    const text = box.innerText.replace(/\n{3,}/g, '\n\n').trim();
    box.remove();
    if (!text) return;
    ev.clipboardData.setData('text/plain', text);
    ev.preventDefault();
  });

  // 글이 한 글자씩 써지는 중에도 수식을 바로 분수로 보여 주려고, 글을 넣을 때마다 다시 바꿔 그린다(0.08초에 한 번만).
  // 쓰다 만 수식(E/(ω …)은 글 그대로 두었다가 다 써지는 순간 분수로 바뀐다. now:true 는 끝난 글을 즉시 그린다.
  const pending = new WeakMap();
  // 답이 써지는 동안 화면(또는 옆 창·팝업)이 글을 따라 천천히 내려간다. 도중에 직접 스크롤하거나 누르면 그 답은 더 따라가지 않는다.
  let userAt = 0;
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => (userAt = Date.now()), { passive: true, capture: true }));
  const FOLLOW_MARGIN = 28; // 마지막 줄 아래에 남겨 두는 여백
  const FOLLOW_STEP = 48; // 한 번에 내려가는 최대 px(0.08초마다)
  const followStart = new WeakMap();
  function scroller(el) {
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p;
    }
    return null;
  }
  // 한 번 따라가기를 시작하면 글이 다 써진 뒤에도 마지막 줄이 보일 때까지 0.08초마다 조금씩 더 내려간다
  const following = new WeakMap(); // el → 타이머
  function followStep(el) {
    if (!el.isConnected || userAt > followStart.get(el)) return false;
    const box = scroller(el);
    const bottom = box ? Math.min(box.getBoundingClientRect().bottom, window.innerHeight) : window.innerHeight;
    const r = el.getBoundingClientRect();
    const over = r.bottom - (bottom - FOLLOW_MARGIN);
    if (over <= 1 || r.top > bottom + 120) return false; // 다 보이거나, 한참 아래에 있으면(다른 곳을 보는 중) 그만
    const step = Math.min(over, FOLLOW_STEP);
    const was = box ? box.scrollTop : window.scrollY;
    if (box) box.scrollTop += step;
    else window.scrollBy(0, step);
    return (box ? box.scrollTop : window.scrollY) > was; // 더 못 내려가면 그만
  }
  function follow(el) {
    if (!el.isConnected) return;
    if (!followStart.has(el)) followStart.set(el, Date.now());
    if (following.has(el) || userAt > followStart.get(el)) return;
    const tick = () => {
      if (followStep(el)) return;
      clearInterval(following.get(el));
      following.delete(el);
    };
    following.set(el, setInterval(tick, 80));
    tick();
  }
  function setText(el, text, opts) {
    if (!el) return;
    const o = opts || {};
    const st = pending.get(el) || { t: 0, timer: 0, text: '', follow: false };
    pending.set(el, st);
    st.text = String(text);
    st.follow = !!o.follow;
    const paint = () => {
      st.timer = 0;
      st.t = Date.now();
      el.textContent = st.text;
      typeset(el, { force: true });
      if (st.follow) follow(el);
    };
    if (o.now) {
      clearTimeout(st.timer);
      st.timer = 0;
      paint();
      return;
    }
    const wait = 80 - (Date.now() - st.t);
    if (wait <= 0) {
      clearTimeout(st.timer);
      paint();
    } else if (!st.timer) st.timer = setTimeout(paint, wait);
  }
  const putText = (el, text, opts) => (G.mathUi ? G.mathUi.setText(el, text, opts) : el && (el.textContent = text));

  G.mathUi = { typeset, setText, putText };
})(globalThis.GISA);
