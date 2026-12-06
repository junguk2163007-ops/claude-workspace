// "오늘의 전기" 탭 화면. 자료 처리는 app/today.js, 여기는 그리기만 한다(글자는 전부 textContent 로 넣어서 붙여넣은 JSON 이 화면을 깨지 못함).
(function (G) {
  'use strict';

  const NUMS = ['①', '②', '③', '④'];
  // 비어 있는 자리(null)는 건너뛰며 붙인다(맨 DOM append 는 null 을 "null" 글자로 찍어 버림)
  const put = (el, ...kids) => {
    kids.flat(Infinity).forEach((k) => {
      if (k != null && k !== false) el.append(k);
    });
    return el;
  };

  // 줄바꿈이 있는 글을 문단으로
  function paras(h, text, cls) {
    return String(text)
      .split(/\n{2,}/)
      .map((blk) => h('p', { class: cls || 'today-p' }, ...blk.split('\n').flatMap((ln, i) => (i ? [h('br'), ln] : [ln]))));
  }

  function choiceList(h, choices, answerIndex, mark) {
    return h(
      'ol',
      { class: 'today-choices' },
      choices.map((c, i) => h('li', { class: mark && i === answerIndex ? 'is-correct' : '', 'data-i': i }, h('span', { class: 'today-no' }, NUMS[i]), h('span', { class: 'today-ct' }, c)))
    );
  }

  function newsCard(h, n, i) {
    const src = n.url ? h('a', { class: 'today-src', href: n.url, target: '_blank', rel: 'noopener noreferrer' }, n.source + ' ↗') : h('span', { class: 'today-src' }, n.source);
    return h(
      'article',
      { class: 'today-news', 'data-ni': i },
      h('h4', { class: 'today-news-title' }, n.title),
      h('div', { class: 'today-meta' }, n.date ? h('span', { class: 'today-date' }, n.date) : null, src),
      ...paras(h, n.summary),
      h('p', { class: 'today-point' }, h('b', null, '현업 포인트'), ' ', n.point.replace(/^현업\s*포인트\s*[:：]\s*/, ''))
    );
  }

  // 연습문제: 다른 메뉴처럼 보기를 누르면 바로 맞고 틀림과 정답·해설이 나온다(누르기 전에는 정답이 화면에도 문서에도 없다).
  function extraCard(h, e, i, auto) {
    const card = h('div', { class: 'today-extra', 'data-xi': i });
    const panel = h('div', { class: 'today-ans', id: 'today-ans-' + i, hidden: true, role: 'status', 'aria-live': 'polite' });
    const btns = e.choices.map((c, k) => h('button', { class: 'choice', type: 'button', 'data-i': k, onclick: () => pick(k) }, h('span', { class: 'no' }, NUMS[k]), h('span', { class: 'lab' }, c)));
    const list = h('ul', { class: 'choices today-pick' }, btns.map((b) => h('li', null, b)));
    const reset = () => {
      btns.forEach((b) => {
        b.disabled = false;
        b.classList.remove('is-correct', 'is-wrong', 'is-dim');
      });
      panel.textContent = '';
      panel.hidden = true;
      card.classList.remove('is-open', 'is-right', 'is-miss');
    };
    function pick(k) {
      if (btns[0].disabled) return;
      const right = k === e.answerIndex;
      btns.forEach((b, n) => {
        b.disabled = true;
        b.classList.toggle('is-correct', n === e.answerIndex);
        b.classList.toggle('is-wrong', n === k && !right);
        b.classList.toggle('is-dim', n !== k && n !== e.answerIndex);
      });
      panel.textContent = '';
      put(
        panel,
        h('p', { class: 'today-verdict ' + (right ? 'ok' : 'bad') }, right ? '정답이야!' : '아쉬워, 정답은 ' + NUMS[e.answerIndex] + ' 번이야.'),
        h('p', { class: 'today-answer' }, h('b', null, '정답'), ' ', NUMS[e.answerIndex] + ' ' + e.choices[e.answerIndex]),
        ...paras(h, e.explanation),
        h('div', { class: 'today-reveal-row' }, h('button', { class: 'btn small today-retry', type: 'button', onclick: reset }, '다시 풀기'))
      );
      panel.hidden = false;
      card.classList.add('is-open', right ? 'is-right' : 'is-miss');
      if (G.mathUi) G.mathUi.typeset(panel);
    }
    put(card, h('div', { class: 'today-q' }, h('span', { class: 'tag plain' }, '연습 ' + (i + 1)), ...paras(h, e.question, 'today-qtext')), auto && e.svg ? h('div', { class: 'figure', html: e.svg }) : null, list, panel);
    return card;
  }

  function toolsBox(h, rerender) {
    const ta = h('textarea', { id: 'today-json', rows: 6, placeholder: '여기에 하루치 JSON 을 붙여넣어', spellcheck: 'false' });
    const file = h('input', { type: 'file', id: 'today-file', accept: 'application/json,.json' });
    const msg = h('p', { class: 'msg', id: 'today-msg', role: 'status', hidden: true });
    const say = (ok, lines) => {
      msg.hidden = false;
      msg.className = 'msg ' + (ok ? 'ok' : 'err');
      msg.textContent = lines.join(' ');
    };
    const apply = (text) => {
      const r = G.today.importText(text);
      if (!r.ok) return say(false, r.errors.slice(0, 3));
      say(true, ['적용했어. ' + r.data.date + ' 자료야.']);
      rerender();
    };
    file.onchange = async () => {
      const f = file.files && file.files[0];
      if (f) apply(await f.text());
    };
    return h(
      'details',
      { class: 'today-tools' },
      h('summary', null, '자료 바꾸기 (하루치 JSON)'),
      h('p', { class: 'muted small' }, '뉴스는 앱이 가져오지 않아. 매일 data/today-electric.json 형식의 JSON 을 붙여넣거나 파일로 고르면 이 브라우저의 오늘 자료가 바뀌어.'),
      h('div', { class: 'field' }, ta),
      h('div', { class: 'field' }, h('label', { for: 'today-file' }, 'JSON 파일 고르기'), file),
      h(
        'div',
        { class: 'inline' },
        h('button', { class: 'btn small primary', type: 'button', id: 'today-apply', onclick: () => apply(ta.value) }, '적용'),
        h('button', { class: 'btn small', type: 'button', id: 'today-reset', onclick: () => { G.today.clearImported(); rerender(); } }, '내장 자료로 되돌리기')
      ),
      msg
    );
  }

  // 소식은 늦게 도착할 수 있어서 자리를 먼저 잡아 두고, 찾으면 채운다. 소식이 없으면 안내 문구 없이 확보된 것(현장 설명)만 보여 주고, 둘 다 없으면 이 블록을 숨긴다.
  function newsBox(h, d, section, heading) {
    const box = h('div', { class: 'today-news-list', id: 'today-news-list' }, h('p', { class: 'muted small today-news-wait' }, '관련 소식을 찾는 중…'));
    const note = G.today.fieldFor(d);
    const field = note ? h('div', { class: 'today-field', id: 'today-field' }, h('b', null, '현장에서는'), ' ', note) : null;
    G.today.newsFor(d).then((r) => {
      if (!box.isConnected) return;
      box.textContent = '';
      r.items.forEach((n, i) => box.append(newsCard(h, n, i)));
      if (field) box.append(field);
      heading.hidden = !r.items.length; // 소식이 없으면 "오늘의 전기 소식" 제목도 숨김
      section.hidden = !r.items.length && !field;
    });
    return box;
  }

  function newsSection(h, d) {
    const heading = h('h3', { class: 'today-h3', id: 'today-news-h' }, '오늘의 전기 소식');
    const section = h('section', { class: 'today-block', id: 'today-news' }, heading);
    section.append(newsBox(h, d, section, heading));
    return section;
  }

  // 유형 목록: 과목별로 고를 수 있는 모든 기출 유형. 누르면 그 유형의 카드로 바뀐다.
  let typesOpen = false;
  function typesPanel(h, d, rerender) {
    const date = G.today.kstToday();
    const cat = G.todayAuto && G.todayAuto.catalog ? G.todayAuto.catalog(date) : [];
    const curCid = d.concept && d.concept.id;
    const total = cat.reduce((a, g) => a + g.items.length, 0);
    const go = (cid) => {
      if (!G.today.shiftTo(cid)) return;
      typesOpen = false;
      rerender();
      window.scrollTo(0, 0);
    };
    return h(
      'section',
      { class: 'today-types', id: 'today-types' },
      h('p', { class: 'muted small' }, '기출에 자주 나오는 유형 ' + total + '개야. 보고 싶은 유형을 누르면 그 유형의 설명과 문제로 바뀌어.'),
      ...cat.map((g) =>
        h(
          'div',
          { class: 'today-types-group', 'data-sid': g.sid },
          h('h4', { class: 'today-h4' }, g.subject + ' · ' + g.items.length + '개'),
          h(
            'div',
            { class: 'today-types-grid' },
            g.items.map((it) =>
              h(
                'button',
                { class: 'today-type' + (it.cid === curCid ? ' is-now' : ''), type: 'button', 'data-cid': it.cid, 'aria-pressed': String(it.cid === curCid), onclick: () => go(it.cid) },
                h('span', { class: 'today-type-name' }, it.name),
                h('span', { class: 'today-type-meta' }, (it.base ? '오늘의 기본 · ' : '') + (it.count ? '기출 ' + it.count + '문제' : ''))
              )
            )
          )
        )
      )
    );
  }

  function render(root, h, rerender) {
    const cur = G.today.current();
    const wrap = h('div', { class: 'today', id: 'today' });
    root.appendChild(wrap);
    if (!cur.ok) {
      put(wrap, h('h2', null, '오늘의 전기'), h('div', { class: 'banner' }, '오늘 자료를 읽지 못했어: ' + cur.errors.slice(0, 2).join(' ')), toolsBox(h, rerender));
      return;
    }
    const d = cur.data;
    const today = G.today.kstToday();
    const expect = G.today.subjectFor(d.date);

    put(wrap, 
      h(
        'div',
        { class: 'today-head' },
        h(
          'div',
          { class: 'today-title' },
          h('h2', null, '오늘의 전기'),
          h('button', { class: 'btn small today-refresh', type: 'button', id: 'today-refresh', title: '새로운 기출 유형으로 바꾸기', 'aria-label': '새로운 기출 유형으로 바꾸기', onclick: () => { G.today.shiftNext(); rerender(); } }, h('span', { 'aria-hidden': 'true' }, '↻'), ' 다른 유형'),
          h('button', { class: 'btn small today-types-btn', type: 'button', id: 'today-types-btn', 'aria-expanded': String(typesOpen), onclick: () => { typesOpen = !typesOpen; rerender(); } }, typesOpen ? '목록 닫기' : '☰ 유형 목록'),
          cur.shift ? h('button', { class: 'btn small ghost', type: 'button', id: 'today-home', onclick: () => { G.today.shiftReset(); rerender(); } }, '처음 카드로') : null
        ),
        h('div', { class: 'today-when' }, h('span', { class: 'today-day', id: 'today-date' }, G.today.label(d.date)), h('span', { class: 'tag', id: 'today-subject' }, d.subject || expect)),
        typesOpen ? typesPanel(h, d, rerender) : null
      ),
      d.concept && d.concept.count ? h('p', { class: 'muted small', id: 'today-type' }, '기출 ' + d.concept.total.toLocaleString('en-US') + '문제 중 이 유형이 ' + d.concept.count + '문제 나왔어. 기출에 자주 나오는 개념을 요일 과목 안에서 번갈아 골라.') : null,
      d.summary ? h('p', { class: 'today-summary', id: 'today-summary' }, d.summary) : null,
      d.date !== today ? h('div', { class: 'banner', id: 'today-stale' }, '오늘(' + G.today.label(today) + ') 자료는 아직 없어. 가장 최근 자료인 ' + G.today.label(d.date) + ' 것을 보여 주는 중이야.') : null,
      cur.source === 'imported' ? h('p', { class: 'muted small' }, '이 브라우저에서 바꾼 자료를 보고 있어.') : null,

      // ── 블록 1: 소식 ──
      newsSection(h, d),
      h('hr', { class: 'today-divider' }),

      // ── 블록 2: 문제 ──
      h(
        'section',
        { class: 'today-block', id: 'today-quiz' },
        h('h3', { class: 'today-h3' }, '오늘의 전기기사 문제'),
        h('p', { class: 'muted small' }, '오늘의 과목: ' + (d.subject || expect)),
        mainCard(h, d.mainProblem, d.auto),
        d.extraProblems.length ? h('h4', { class: 'today-h4' }, '더 연습해 보기 · ' + d.extraProblems.length + '문제') : null,
        h('p', { class: 'muted small' }, d.extraProblems.length ? '보기를 눌러 풀어 봐. 누르면 바로 정답과 해설이 나와.' : ''),
        ...d.extraProblems.map((e, i) => extraCard(h, e, i, d.auto))
      ),
      toolsBox(h, rerender)
    );
  }

  // 메인 문제: ① 원리 → ② 문제 → 구분선 → ③ 정답·풀이·핵심 개념, 모두 펼쳐서 보여 준다.
  function mainCard(h, p, auto) {
    return h(
      'article',
      { class: 'today-main', id: 'today-main' },
      h('div', { class: 'today-step' }, h('span', { class: 'today-stepno' }, '1'), h('b', null, '원리부터')),
      h('div', { class: 'today-principle' }, ...paras(h, p.principle)),
      h('div', { class: 'today-step' }, h('span', { class: 'today-stepno' }, '2'), h('b', null, '문제')),
      h('div', { class: 'today-question' }, ...paras(h, p.question, 'today-qtext'), auto && p.svg ? h('div', { class: 'figure', html: p.svg }) : null, choiceList(h, p.choices, p.answerIndex, true)),
      h('hr', { class: 'today-sep' }),
      h('div', { class: 'today-step' }, h('span', { class: 'today-stepno ok' }, '3'), h('b', null, '정답과 풀이')),
      h('p', { class: 'today-answer', id: 'today-main-answer' }, h('b', null, '정답'), ' ', NUMS[p.answerIndex] + ' ' + p.choices[p.answerIndex]),
      h('div', { class: 'today-expl' }, ...paras(h, p.explanation)),
      h('div', { class: 'today-key' }, h('b', null, '핵심 개념'), h('ul', null, p.keyPoints.map((k) => h('li', null, k))))
    );
  }

  G.todayUi = { render };
})(globalThis.GISA);
