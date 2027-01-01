// 계산기 화면: 카시오 fx-350ES PLUS 모양의 키패드와 액정을 그린다.
// 계산은 전부 G.Calc(engine/calc.js)가 하고, 여기서는 키 입력을 넘기고 화면(view)을 그리기만 한다.
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !G.Calc) return;

  const SAVE_KEY = 'gisa-calc-v1';
  const DOCK_NARROW = 1000; // 오른쪽 AI 패널이 없을 때 왼쪽에 붙이는 최소 폭
  const DOCK_WIDE = 1000; // AI 패널이 있을 때(양쪽 패널) 최소 폭(아이패드 가로 포함)
  const ROOMY = 1280; // 이보다 좁으면 양쪽 패널을 화면 폭에 비례해 좁힘
  const SHARE = 0.27; // 좁을 때 한쪽 패널이 차지하는 비율
  const NARROW_W = 270;
  const FLOAT_MIN = 940; // 이보다 좁으면(폰·아이패드 세로) 전체 화면으로 열기
  const FULL_MAX = 1.6; // 전체 화면에서 최대 배율
  const FULL_KEYS_H = 556; // 전체 화면의 머리글·액정·키패드 높이(배율 1)
  const FULL_GAPS = 64; // 그 사이 여백
  const BASE_W = 340; // 계산기 칸 폭(배율 1)
  const BASE_H = 590; // 머리글·액정·키패드가 한 화면에 들어오는 데 필요한 높이(배율 1)
  const SOLO_MAX = 1.35; // 계산기만 켰을 때 최대 배율
  const CENTER_MIN = 720; // 붙여 놓을 때 가운데 본문에 남길 폭(머리글 버튼 줄이 안 넘치는 폭)

  const calc = new G.Calc();
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved) calc.restore(saved);
  } catch (e) {
    /* 저장본이 없거나 깨져도 기본값 */
  }
  const persist = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(calc.serialize()));
    } catch (e) {
      /* 저장 못 해도 계산은 됨 */
    }
  };

  // ───────── 키 배열 (실물 사진 기준) ─────────
  // [id, 본 글자, SHIFT 글자, ALPHA 글자, 종류]
  const K = (id, main, sh, al, cls) => ({ id, main, sh: sh || '', al: al || '', cls: cls || 'fn' });
  const TOP = [
    K('SHIFT', 'SHIFT', '', '', 'shift'),
    K('ALPHA', 'ALPHA', '', '', 'alpha'),
    'PAD',
    K('MODE', 'MODE', 'SETUP'),
    K('ON', 'ON'),
    K('Abs', 'Abs'),
    K('x3', 'x³', '', ':'),
    K('x-1', 'x⁻¹', 'x!'),
    K('LOGAB', 'log▪▯'),
  ];
  const FUN = [
    K('FRAC', '▯⁄▯', '▯▯⁄▯'),
    K('SQRT', '√▪', '³√▪'),
    K('x2', 'x²'),
    K('x^', 'x▪', '▪√▯'),
    K('log', 'log', '10▪'),
    K('ln', 'ln', 'e▪'),
    K('(-)', '(−)', '', 'A'),
    K('DMS', '°′″', 'FACT', 'B'),
    K('hyp', 'hyp', '', 'C'),
    K('sin', 'sin', 'sin⁻¹', 'D'),
    K('cos', 'cos', 'cos⁻¹', 'E'),
    K('tan', 'tan', 'tan⁻¹', 'F'),
    K('RCL', 'RCL', 'STO'),
    K('ENG', 'ENG', '←'),
    K('(', '(', '%'),
    K(')', ')', ',', 'X'),
    K('S<>D', 'S⇔D', 'ab/c⇔d/c', 'Y'),
    K('M+', 'M+', 'M−', 'M'),
  ];
  const NUM = [
    K('7', '7', '', '', 'num'),
    K('8', '8', '', '', 'num'),
    K('9', '9', 'CLR', '', 'num'),
    K('DEL', 'DEL', 'INS', '', 'del'),
    K('AC', 'AC', 'OFF', '', 'del'),
    K('4', '4', '', '', 'num'),
    K('5', '5', '', '', 'num'),
    K('6', '6', '', '', 'num'),
    K('*', '×', 'nPr', '', 'num'),
    K('/', '÷', 'nCr', '', 'num'),
    K('1', '1', 'STAT', '', 'num'),
    K('2', '2', '', '', 'num'),
    K('3', '3', '', '', 'num'),
    K('+', '+', 'Pol', '', 'num'),
    K('-', '−', 'Rec', '', 'num'),
    K('0', '0', 'Rnd', '', 'num'),
    K('.', '•', 'Ran#', 'RanInt', 'num'),
    K('x10^x', '×10ˣ', 'π', 'e', 'num'),
    K('Ans', 'Ans', 'DRG▶', '', 'num'),
    K('=', '=', '', '', 'num'),
  ];

  // 물리 키보드 → 계산기 키
  const KEYMAP = {
    Enter: '=', '=': '=', Backspace: 'DEL', Delete: 'DEL', Escape: 'AC',
    '+': '+', '-': '-', '*': '*', '/': '/', x: '*', X: '*', '.': '.', ',': '.',
    '(': '(', ')': ')', ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
    s: 'sin', c: 'cos', t: 'tan', l: 'log', n: 'ln', r: 'SQRT', '^': 'x^', '!': ['SHIFT', 'x-1'], '%': ['SHIFT', '('],
    p: ['SHIFT', 'x10^x'], a: 'Ans', d: 'S<>D',
  };

  let root = null;
  let lcd = null;
  let qbox = null;
  let toggle = null;
  let open = false;

  const h = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  // ───────── 액정 그리기 ─────────
  function nodesToDom(nodes) {
    const f = document.createDocumentFragment();
    nodes.forEach((n) => f.appendChild(nodeToDom(n)));
    return f;
  }
  function nodeToDom(n) {
    switch (n.t) {
      case 'tx':
        return h('span', 't', n.s);
      case 'cur':
        return h('span', 'cur');
      case 'box':
        return h('span', 'bx');
      case 'frac': {
        const s = h('span', 'fr');
        const a = h('span', 'fn');
        a.appendChild(nodesToDom(n.n));
        const b = h('span', 'fd');
        b.appendChild(nodesToDom(n.d));
        s.append(a, b);
        return s;
      }
      case 'mix': {
        const s = h('span', 'mx');
        const w = h('span', 'mw');
        w.appendChild(nodesToDom(n.w));
        s.append(w, nodeToDom({ t: 'frac', n: n.n, d: n.d }));
        return s;
      }
      case 'sqrt': {
        const s = h('span', 'rad');
        if (n.idx) {
          const i = h('span', 'ri');
          i.appendChild(nodesToDom(n.idx));
          s.appendChild(i);
        }
        s.appendChild(h('span', 'rs', '√'));
        const b = h('span', 'rb');
        b.appendChild(nodesToDom(n.b));
        s.appendChild(b);
        return s;
      }
      case 'sup': {
        const s = h('span', 'sp');
        s.appendChild(nodesToDom(n.b));
        return s;
      }
      case 'sub': {
        const s = h('span', 'sb');
        s.appendChild(nodesToDom(n.b));
        return s;
      }
      case 'abs': {
        const s = h('span', 'ab');
        s.appendChild(nodesToDom(n.b));
        return s;
      }
      default:
        return h('span');
    }
  }

  const IND = [
    ['shift', 'S', 'shift'],
    ['alpha', 'A', 'alpha'],
    ['M', 'M'],
    ['STO', 'STO'],
    ['RCL', 'RCL'],
    ['STAT', 'STAT'],
    ['deg', 'D'],
    ['rad', 'R'],
    ['gra', 'G'],
    ['FIX', 'FIX'],
    ['SCI', 'SCI'],
    ['math', 'Math'],
    ['down', '▼'],
    ['up', '▲'],
    ['disp', 'Disp'],
  ];

  function paintInd(ind, host) {
    host.textContent = '';
    IND.forEach(([k, label, cls]) => {
      let on = !!ind[k];
      if (k === 'deg') on = ind.ang === 'D';
      if (k === 'rad') on = ind.ang === 'R';
      if (k === 'gra') on = ind.ang === 'G';
      const s = h('span', 'ind' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), label);
      host.appendChild(s);
    });
  }

  // 화면에서 드래그해 복사하면 글자마다 줄이 바뀌어 붙던 문제: 식은 한 줄로, 줄(식/결과)끼리만 줄바꿈
  function lcdTextOf(frag) {
    const box = document.createElement('div');
    box.appendChild(frag);
    const q = (sel) => Array.prototype.slice.call(box.querySelectorAll(sel));
    const wrap = (s) => (s.length > 1 && !/^\(.*\)$/.test(s) ? '(' + s + ')' : s);
    // 안쪽부터 바꾼다: 분수 → (분자)/(분모), 제곱근 → √(…), 위·아래 첨자 → ^ _
    q('.fr').forEach((e) => {
      const n = e.querySelector('.fn');
      const d = e.querySelector('.fd');
      e.replaceWith(document.createTextNode(wrap(n ? n.textContent : '') + '/' + wrap(d ? d.textContent : '')));
    });
    q('.rad').forEach((e) => {
      const i = e.querySelector('.ri');
      const b = e.querySelector('.rb');
      e.replaceWith(document.createTextNode((i ? wrap(i.textContent) : '') + '√(' + (b ? b.textContent : '') + ')'));
    });
    q('.sp').forEach((e) => e.replaceWith(document.createTextNode('^' + wrap(e.textContent))));
    q('.sb').forEach((e) => e.replaceWith(document.createTextNode('_' + wrap(e.textContent))));
    const lines = q('.l0, .l1, .l2, .tl, .gr');
    if (!lines.length) return box.textContent.replace(/\s+/g, ' ').trim();
    return lines
      .map((e) => e.textContent.replace(/\u00a0/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
  }
  function onLcdCopy(e) {
    if (!lcd) return;
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const r = sel.getRangeAt(0);
    if (!lcd.screen.contains(r.commonAncestorContainer)) return;
    const text = lcdTextOf(r.cloneContents());
    if (!text || !e.clipboardData) return;
    e.clipboardData.setData('text/plain', text);
    e.preventDefault();
  }
  document.addEventListener('copy', onLcdCopy);
  G.calcCopyText = lcdTextOf; // 시험용

  function paint() {
    if (!lcd) return;
    const v = calc.view();
    const screen = lcd.screen;
    const body = lcd.body;
    lcd.panel.classList.toggle('off', v.kind === 'off');
    screen.style.setProperty('--ink-a', String(Math.max(0.35, Math.min(1, 0.82 + calc.contrast * 0.06))));
    paintInd(v.ind || {}, lcd.ind);
    body.textContent = '';
    body.className = 'lcd-body ' + v.kind + (v.error ? ' err' : '');
    if (v.kind === 'off') return;
    if (v.kind === 'text') {
      v.lines.forEach((t) => body.appendChild(h('div', 'tl', t || ' ')));
      if (v.arrow) body.appendChild(h('span', 'arrow', v.arrow === 'down' ? '▼' : '▲'));
      return;
    }
    if (v.kind === 'grid') {
      const tb = h('div', 'grid');
      const head = h('div', 'gr gh');
      head.appendChild(h('span', 'gn', ''));
      v.head.forEach((t) => head.appendChild(h('span', 'gc', t)));
      tb.appendChild(head);
      v.rows.forEach((r, i) => {
        const row = h('div', 'gr');
        row.appendChild(h('span', 'gn', String(r.n)));
        r.cells.forEach((c, j) => row.appendChild(h('span', 'gc' + (i === v.sel.r && j === v.sel.c ? ' sel' : ''), c)));
        tb.appendChild(row);
      });
      body.appendChild(tb);
      body.appendChild(h('div', 'gv' + (v.editing ? ' edit' : ''), v.value));
      return;
    }
    // expr
    const up = h('div', 'l1');
    const inner = h('div', 'l1i' + (calc.overwrite ? ' ow' : ''));
    if (v.dialog) {
      body.appendChild(Object.assign(h('div', 'l0'), {}));
      body.lastChild.appendChild(nodesToDom(v.upper));
      inner.appendChild(nodesToDom(v.input));
    } else inner.appendChild(nodesToDom(v.upper));
    up.appendChild(inner);
    const lo = h('div', 'l2');
    lo.appendChild(nodesToDom(v.lower));
    body.append(up, lo);
    // 커서가 보이게 가로로 밀어 준다
    const cur = inner.querySelector('.cur');
    if (cur) {
      const need = cur.offsetLeft + cur.offsetWidth + 14 - up.clientWidth;
      up.scrollLeft = need > 0 ? need : 0;
    } else up.scrollLeft = 0;
    if (!v.lower.length) lo.textContent = ' ';
  }

  function press(id) {
    calc.press(id);
    persist();
    paint();
    paintKeys();
  }
  // 사람이 누른 키: "계산기로 풀기" 시연 중이면 시연이 먼저 받는다(다음 키와 같을 때만 진행)
  function userPress(id) {
    if (G.calcDemo && G.calcDemo.active() && G.calcDemo.onUser(id)) return;
    press(id);
  }
  function pressKeys(list) {
    (Array.isArray(list) ? list : [list]).forEach((k) => press(k));
  }

  // SHIFT/ALPHA가 눌려 있는 동안 키 글자를 강조
  function paintKeys() {
    if (!root) return;
    root.classList.toggle('sh-on', calc.shift);
    root.classList.toggle('al-on', calc.alpha);
  }

  // ───────── 키패드 ─────────
  function keyEl(k) {
    const cell = h('div', 'kc ' + k.cls);
    const lab = h('div', 'kl');
    lab.append(h('span', 'ks', k.sh), h('span', 'ka', k.al));
    const b = h('button', 'key ' + k.cls, k.main);
    b.type = 'button';
    b.tabIndex = -1;
    b.dataset.key = k.id;
    b.setAttribute('aria-label', k.id === 'x10^x' ? '×10의 x제곱' : k.main + (k.sh ? ', SHIFT ' + k.sh : ''));
    b.addEventListener('click', () => {
      userPress(k.id);
      root.focus({ preventScroll: true });
    });
    cell.append(lab, b);
    return cell;
  }
  function padEl() {
    const pad = h('div', 'pad');
    const mk = (id, glyph, cls) => {
      const b = h('button', 'pb ' + cls, glyph);
      b.type = 'button';
      b.tabIndex = -1;
      b.dataset.key = id;
      b.setAttribute('aria-label', { UP: '위', DOWN: '아래', LEFT: '왼쪽', RIGHT: '오른쪽' }[id]);
      b.addEventListener('click', () => {
        userPress(id);
        root.focus({ preventScroll: true });
      });
      return b;
    };
    pad.append(mk('UP', '▲', 'u'), mk('LEFT', '◀', 'l'), h('span', 'pc', 'REPLAY'), mk('RIGHT', '▶', 'r'), mk('DOWN', '▼', 'd'));
    return pad;
  }

  function build() {
    root = document.getElementById('calc');
    if (!root) return;
    root.textContent = '';
    root.tabIndex = 0;
    root.setAttribute('aria-label', '계산기 (카시오 fx-350ES PLUS 방식)');
    const head = h('div', 'calc-head');
    head.append(h('strong', null, '계산기'), h('span', 'calc-model', 'fx-350ES PLUS'));
    const close = h('button', 'btn small calc-close', '닫기');
    close.type = 'button';
    close.onclick = () => setOpen(false);
    head.appendChild(close);
    qbox = h('div', 'calc-q'); // 전체 화면일 때 지금 문제를 위에 보여 줌
    qbox.id = 'calc-q';
    qbox.hidden = true;

    const panel = h('div', 'lcd-panel');
    const ind = h('div', 'lcd-ind');
    const screen = h('div', 'lcd');
    const body = h('div', 'lcd-body');
    screen.append(ind, body);
    panel.appendChild(screen);
    lcd = { panel, screen, ind, body };

    const top = h('div', 'kgrid top');
    TOP.forEach((k) => top.appendChild(k === 'PAD' ? padEl() : keyEl(k)));
    FUN.forEach((k) => top.appendChild(keyEl(k)));
    const num = h('div', 'kgrid num');
    NUM.forEach((k) => num.appendChild(keyEl(k)));
    const keys = h('div', 'keys');
    keys.append(top, num);

    const hint = h('div', 'calc-hint', '이 칸을 누르면 키보드로도 입력돼: 숫자·+−×÷·Enter·Backspace·방향키, s/c/t(삼각), l(log), n(ln), r(√), p(π)');
    root.append(head, qbox, panel, keys, hint);
    root.addEventListener('keydown', onKey);
    document.body.classList.add('has-calc');

    toggle = h('button', 'calc-toggle', '계산기');
    toggle.type = 'button';
    toggle.setAttribute('aria-label', '계산기 열기');
    toggle.onclick = () => setOpen(!open);
    document.body.appendChild(toggle);

    paint();
    paintKeys();
    layout();
    window.addEventListener('resize', layout);
    new MutationObserver(layout).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const m = KEYMAP[e.key];
    let keys = m;
    if (!keys && /^[0-9]$/.test(e.key)) keys = e.key;
    if (!keys) return;
    e.preventDefault();
    e.stopPropagation();
    (Array.isArray(keys) ? keys : [keys]).forEach(userPress);
  }

  // ───────── 배치: 넓으면 왼쪽에 붙이고, 중간 폭이면 눌러서 여는 떠 있는 패널 ─────────
  function layout() {
    if (!root) return;
    const w = window.innerWidth;
    const hasSide = document.body.classList.contains('has-side');
    const on = !G.tools || G.tools.on('calc'); // 사용자가 계산기를 꺼 두면 자리도 비운다
    const dock = on && w >= (hasSide ? DOCK_WIDE : DOCK_NARROW);
    const canFloat = on && !dock && w >= FLOAT_MIN;
    const full = on && w < FLOAT_MIN;
    // 계산기만 켜 두면(AI 끔) 화면 폭·높이가 허락하는 만큼 크게. 메모판은 키우지 않고 넓어지기만 함
    const solo = on && !!G.tools && !G.tools.on('ai');
    let zoom = 1;
    if (!full && solo) {
      zoom = Math.min(SOLO_MAX, window.innerHeight / BASE_H);
      if (dock) zoom = Math.min(zoom, (w - CENTER_MIN) / BASE_W);
      zoom = Math.max(1, Math.round(zoom * 100) / 100);
    }
    // 양쪽 패널을 다 붙이는데 화면이 좁으면 계산기 폭도 비율로 줄임(키 높이는 그대로)
    const tight = dock && hasSide && w < ROOMY;
    const width = tight ? Math.max(NARROW_W, Math.min(BASE_W, Math.round(w * SHARE))) : Math.round(BASE_W * zoom);
    document.documentElement.style.setProperty('--calc-w', width + 'px');
    document.body.classList.toggle('calc-tight', tight);
    document.body.classList.toggle('calc-solo', !full && zoom > 1);
    document.body.classList.toggle('calc-full', full);
    document.body.classList.toggle('calc-dock', dock);
    document.body.classList.toggle('calc-float', canFloat);
    document.body.classList.toggle('calc-open', (canFloat || full) && open);
    document.body.classList.toggle('calc-off', !dock && !canFloat && !full);
    if (full) zoom = fitFull(w);
    document.documentElement.style.setProperty('--calc-zoom', String(zoom));
    if (toggle) toggle.hidden = !canFloat;
  }
  // 전체 화면: 폭은 꽉 채우고, 배율은 키패드 전체가 스크롤 없이 보이도록 높이에 맞춤
  function fitFull(w) {
    const cw = Math.min(w - 24, Math.round((BASE_W - 24) * FULL_MAX));
    document.documentElement.style.setProperty('--calc-cw', cw + 'px');
    if (root.querySelector('.demo')) return 0.9; // 풀이 시연은 설명까지 들어가야 해서 작게
    const qh = qbox && !qbox.hidden ? qbox.offsetHeight : 0;
    const z = Math.min(FULL_MAX, (cw / (BASE_W - 24)) * 1.1, (window.innerHeight - qh - FULL_GAPS) / FULL_KEYS_H);
    return Math.max(0.9, Math.round(z * 100) / 100);
  }
  // 전체 화면 계산기 위쪽: 지금 화면의 문제(글과 그림)를 그대로 옮겨 보여 줌
  function paintQuestion() {
    if (!qbox) return;
    qbox.textContent = '';
    const q = document.querySelector('#view .qtext');
    qbox.hidden = !q;
    if (!q) return;
    qbox.appendChild(q.cloneNode(true));
    const card = q.closest('.qcard, article, section');
    const fig = card && card.querySelector('.figure');
    if (fig) qbox.appendChild(fig.cloneNode(true));
  }
  // 왼쪽에 붙일 수 없는 폭(떠 있는 패널·전체 화면)인가
  const overlay = () => window.innerWidth < (document.body.classList.contains('has-side') ? DOCK_WIDE : DOCK_NARROW);
  const shown = () => !overlay() || document.body.classList.contains('calc-open');
  // 머리글 계산기 버튼(붙일 수 없는 폭): 끄고 켜는 대신 열고 닫기
  function headerPress() {
    if (!enabled()) {
      G.tools.set('calc', true);
      setOpen(true);
    } else setOpen(!document.body.classList.contains('calc-open'));
  }
  function setOpen(v) {
    open = !!v;
    if (open) paintQuestion();
    layout();
    if (open && root) root.focus({ preventScroll: true });
  }

  // 시연용: 키 이름 → 글자, 다음 키 표시, 눌림 효과
  const LABELS = {};
  const SHIFTS = {};
  TOP.concat(FUN, NUM).forEach((k) => {
    if (k === 'PAD') return;
    LABELS[k.id] = k.main;
    SHIFTS[k.id] = k.sh;
  });
  Object.assign(LABELS, { UP: '▲', DOWN: '▼', LEFT: '◀', RIGHT: '▶' });
  const keyLabel = (id) => LABELS[id] || id;
  const shiftLabel = (id) => SHIFTS[id] || '';
  function btn(id) {
    return root ? root.querySelector('[data-key="' + id + '"]') : null;
  }
  function markNext(id) {
    if (!root) return;
    root.querySelectorAll('.demo-next').forEach((b) => b.classList.remove('demo-next'));
    const b = id ? btn(id) : null;
    if (b) {
      b.classList.add('demo-next');
      if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
    }
  }
  function flash(id, cls) {
    const b = btn(id);
    if (!b) return;
    const c = cls || 'demo-hit';
    b.classList.remove(c);
    void b.offsetWidth;
    b.classList.add(c);
    setTimeout(() => b.classList.remove(c), 450);
  }

  const enabled = () => !G.tools || G.tools.on('calc');
  if (G.tools) G.tools.onChange(() => layout()); // AI를 켜고 끄면 계산기 크기도 바뀜
  G.calcUi = { enabled, calc, press, pressKeys, userPress, paint, paintKeys, save: persist, setOpen, overlay, shown, headerPress, layout, el: () => root, keyLabel, shiftLabel, markNext, flash };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})(globalThis.GISA);
