// "추가 설명": 설명을 읽고도 모르겠을 때, 이해될 때까지 계속 풀어 달라고 할 수 있는 작은 묶음.
//  - 더 쉽게 다시 / 숫자 예시로 / 모르는 말 하나 풀이("서셉턴스가 뭐야?") / 이제 이해했어
//  - 누를 때마다 AI(G.aiTutor)에게 앞선 설명들을 함께 보내서 다른 비유·더 작은 단계로 새로 설명받고, 아래에 차곡차곡 쌓인다.
//  - AI 연결이 안 되면(파일로 열었을 때) 아무것도 그리지 않는다.
//  사용: G.explainMore.mount(container, { topic, context, base }) → { destroy() }
(function (G) {
  'use strict';

  const MAX_ROUNDS = 12;
  const clip = (t, n) => (String(t).length > n ? String(t).slice(0, n) + '…' : String(t));

  function prompt(o) {
    const { kind, term, topic, context, base, rounds } = o;
    const lines = [
      '너는 한국 전기기사 필기시험을 준비하는 학생의 튜터야. 학생은 이론을 거의 몰라서 앞선 설명을 아직 이해하지 못했어. 이해될 때까지 다른 방식으로 천천히 풀어 줘.',
      '규칙:',
      '- 반말(~야, ~해)로, 중학생도 알아들을 쉬운 말과 일상 비유로 써.',
      '- 앞의 설명을 그대로 되풀이하지 말고, 이전과 다른 비유·다른 각도로 설명해.',
      '- 한 번에 한 걸음씩 짧게. 처음 나오는 전문용어는 그 자리에서 한 번 풀어 주고, 식에 나오는 문자는 뜻과 단위를 말해 줘.',
      '- 마크다운 표·제목·굵게(**)는 쓰지 마. 짧은 글로.',
      '- 확실하지 않은 공식·수치는 지어내지 말고 "확실하지 않아"라고 말해.',
      '- 마지막에 "여기까지 이해됐는지 스스로 확인해 볼 질문"을 한 줄 덧붙여.',
    ];
    if (kind === 'easier') lines.push('이번 요청: 바로 앞 설명을 더 쉽게 다시 설명해 줘. 3~4개의 아주 작은 단계로 쪼개고, 새로운 비유 하나를 써.');
    else if (kind === 'example') lines.push('이번 요청: 지금까지 설명한 내용을 계산하기 쉬운 숫자 예시 하나로 보여 줘. 계산 과정을 한 줄씩 적고, 각 줄이 왜 그런지 한마디씩 붙여.');
    else lines.push('이번 요청: 학생이 "' + clip(term, 40) + '" 이(가) 무슨 말인지 모르겠대. 그 말이 무엇인지부터 일상 비유로 풀어 주고, 단위나 식이 있으면 함께 말해. 그다음 위 설명에서 이 말이 왜 나왔는지 연결해 줘.');
    lines.push('', '[주제] ' + topic);
    if (context) lines.push('[배경] ' + clip(context, 700));
    lines.push('[처음 설명] ' + clip(base, 1400));
    rounds.slice(-3).forEach((r, i) => lines.push('[추가 설명 ' + (rounds.length - Math.min(3, rounds.length) + i + 1) + '] ' + clip(r.text, 1100)));
    lines.push('[이번이 ' + (rounds.length + 1) + '번째 추가 설명이야. 앞보다 더 쉽고 더 구체적으로.]');
    return lines.join('\n');
  }

  function mount(container, o) {
    if (!(G.aiTutor && G.aiTutor.available && G.aiTutor.available())) return { destroy() {} };
    const h = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    };
    const rounds = o.state && Array.isArray(o.state.rounds) ? o.state.rounds : []; // 화면이 다시 그려져도 받은 설명이 남도록 밖의 상태를 쓸 수 있음
    let ctl = null;
    let busy = false;
    const wrap = h('div', 'more');
    wrap.id = 'more-wrap';
    const list = h('div', 'more-rounds');
    const intro = h('p', 'muted small more-intro', '잘 모르겠으면 눌러 봐. 이해될 때까지 계속 설명해 줄게.');
    const bar = h('div', 'more-actions');
    const status = h('p', 'muted small more-status');
    status.setAttribute('role', 'status');

    const mkBtn = (id, label, kind) => {
      const b = h('button', 'btn small', label);
      b.type = 'button';
      b.id = id;
      b.dataset.kind = kind;
      return b;
    };
    const bEasy = mkBtn('more-easier', '더 쉽게 다시 설명해줘', 'easier');
    const bEx = mkBtn('more-example', '숫자 예시로 보여줘', 'example');
    const termRow = h('div', 'more-term');
    const input = h('input');
    input.type = 'text';
    input.id = 'more-term';
    input.maxLength = 40;
    input.placeholder = '모르는 말이 있으면 적어 줘 (예: 서셉턴스)';
    input.setAttribute('aria-label', '모르는 말');
    const bTerm = mkBtn('more-term-go', '이 말 뜻 알려줘', 'term');
    termRow.append(input, bTerm);
    const bDone = h('button', 'btn small soft', '이제 이해했어');
    bDone.type = 'button';
    bDone.id = 'more-done';
    bar.append(bEasy, bEx);
    wrap.append(list, intro, bar, termRow, bDone, status);
    container.appendChild(wrap);

    const showRound = (n, kind, term, txt) => {
      const card = h('div', 'more-round');
      card.append(h('div', 'more-round-head', '추가 설명 ' + n + ' · ' + (kind === 'term' ? '“' + clip(term || '', 20) + '” 뜻' : label[kind])), h('div', 'more-text', txt));
      list.appendChild(card);
      return card;
    };
    const setBusy = (v) => {
      busy = v;
      [bEasy, bEx, bTerm, input, bDone].forEach((e) => (e.disabled = v));
    };
    const label = { easier: '더 쉽게', example: '숫자 예시', term: '말 뜻' };
    rounds.forEach((r, i) => { const c = showRound(i + 1, r.kind, r.term, r.text); if (G.mathUi) G.mathUi.typeset(c); });

    async function ask(kind, term = '') {
      if (busy) return;
      if (rounds.length >= MAX_ROUNDS) {
        status.textContent = '여기까지 ' + MAX_ROUNDS + '번 설명했어. 아직 어려우면 오른쪽 "AI에게 묻기"에서 이어서 질문해 줘.';
        return;
      }
      if (kind === 'term' && !term.trim()) {
        status.textContent = '모르는 말을 먼저 적어 줘.';
        input.focus();
        return;
      }
      setBusy(true);
      status.textContent = '';
      const n = rounds.length + 1;
      const card = h('div', 'more-round');
      const head = h('div', 'more-round-head', '추가 설명 ' + n + ' · ' + (kind === 'term' ? '“' + clip(term.trim(), 20) + '” 뜻' : label[kind]));
      const text = h('div', 'more-text', '설명을 쓰는 중…');
      card.append(head, text);
      list.appendChild(card);
      card.scrollIntoView && card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      ctl = new AbortController();
      const mine = ctl;
      try {
        const res = await G.aiTutor.ask(prompt({ kind, term: term.trim(), topic: o.topic, context: o.context, base: o.base, rounds }), {
          signal: mine.signal,
          onText: (t) => {
            if (card.isConnected) text.textContent = t;
          },
        });
        rounds.push({ kind, term: term.trim(), text: res.text });
        text.textContent = res.text;
        if (G.mathUi) G.mathUi.typeset(text);
        if (kind === 'term') input.value = '';
        status.textContent = 'AI가 쓴 설명이라 틀릴 수 있어. 아직 어려우면 계속 눌러 봐.';
      } catch (e) {
        if (e && e.code === 'cancelled') return;
        card.remove();
        status.textContent = '설명을 불러오지 못했어. 잠시 뒤에 다시 눌러 봐.';
      } finally {
        if (card.isConnected || !mine.signal.aborted) setBusy(false);
      }
    }

    bEasy.onclick = () => ask('easier');
    bEx.onclick = () => ask('example');
    bTerm.onclick = () => ask('term', input.value);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        ask('term', input.value);
      }
    });
    bDone.onclick = () => {
      bar.hidden = termRow.hidden = bDone.hidden = intro.hidden = true;
      const again = h('button', 'btn small', '더 물어보기');
      again.type = 'button';
      again.id = 'more-again';
      again.onclick = () => {
        bar.hidden = termRow.hidden = bDone.hidden = intro.hidden = false;
        done.remove();
        input.focus();
      };
      const done = h('div', 'more-done', '좋아, 이해됐다니 다행이야! ');
      done.append(again);
      wrap.insertBefore(done, status);
    };

    return {
      destroy() {
        if (ctl) ctl.abort();
        wrap.remove();
      },
    };
  }

  G.explainMore = { mount, prompt };
})(globalThis.GISA);
