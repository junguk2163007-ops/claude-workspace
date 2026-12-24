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
      '- 마지막 줄에 "확인 질문: …" 형식으로, 여기까지 이해됐는지 스스로 확인해 볼 질문을 딱 한 줄 덧붙여. 그 줄에는 정답을 쓰지 마. 짧은 답(숫자·방향·몇 배 등)으로 대답할 수 있는 질문으로.',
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

  // 설명 맨 끝의 "확인 질문: …" 한 줄을 뽑는다(옛 형식이면 마지막 줄이 물음표로 끝날 때만).
  function splitCheck(text) {
    const t = String(text || '').trim();
    const lines = t.split('\n');
    for (let i = lines.length - 1; i >= 0 && i >= lines.length - 3; i--) {
      const m = lines[i].trim().match(/^(?:[-•*]\s*)?(?:여기까지[^:：]*?)?(?:확인\s*질문|스스로\s*확인[^:：]*)\s*[:：]\s*(.+)$/);
      if (m) return { body: lines.slice(0, i).join('\n').trim(), q: m[1].trim() };
    }
    const last = lines[lines.length - 1].trim();
    if (/[?？]$/.test(last) && last.length > 8) return { body: lines.slice(0, -1).join('\n').trim(), q: last };
    return { body: t, q: '' };
  }

  function checkPrompt(o) {
    return [
      '너는 한국 전기기사 필기시험을 준비하는 학생의 튜터야. 학생에게 설명을 해 준 뒤 "확인 질문"을 냈고, 학생이 거기에 답을 적었어. 학생의 답을 알아듣고 맞는지 봐 줘.',
      '규칙:',
      '- 반말(~야, ~해)로, 쉬운 말로 짧게(4~6문장).',
      '- 첫 문장은 "맞아", "거의 맞아", "아직 아니야" 중 하나로 시작해. 학생 말이 서툴러도 뜻이 맞으면 맞다고 해 줘.',
      '- 틀렸거나 일부만 맞았으면 어디가 다른지 짚고, 정답과 그 이유를 이번 설명 안의 내용으로 알려 줘.',
      '- 학생이 "모르겠어"라고 했으면 정답과 이유를 차근차근 알려 줘.',
      '- 마크다운 표·제목·굵게(**)는 쓰지 마. 확실하지 않은 공식·수치는 지어내지 말고 "확실하지 않아"라고 말해.',
      '',
      '[주제] ' + o.topic,
      '[설명] ' + clip(o.text, 1400),
      '[확인 질문] ' + o.q,
      '[학생의 답] ' + (o.answer ? clip(o.answer, 300) : '모르겠어. 정답을 알려 줘.'),
    ].join('\n');
  }

  function mount(container, o) {
    if (!(G.aiTutor && G.aiTutor.available && G.aiTutor.available())) return { destroy() {} };
    const h = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    };
    // 쓰는 중에도 수식을 세로 분수로 그린다(끝난 글은 now=true)
    const put = (node, t, now) => (G.mathUi && G.mathUi.setText ? G.mathUi.setText(node, t, { now: !!now, follow: !now }) : (node.textContent = t));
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

    const showRound = (n, kind, term, txt, round) => {
      const card = h('div', 'more-round');
      card.append(h('div', 'more-round-head', '추가 설명 ' + n + ' · ' + (kind === 'term' ? '“' + clip(term || '', 20) + '” 뜻' : label[kind])), h('div', 'more-text', txt));
      list.appendChild(card);
      if (round) attachCheck(card, round);
      return card;
    };
    // 확인 질문 밑에 답 칸: 내 답을 적으면 AI가 알아듣고 맞는지 봐 주고, 모르겠으면 정답을 알려 준다.
    function attachCheck(card, round) {
      const sp = splitCheck(round.text);
      if (!sp.q) return;
      const textEl = card.querySelector('.more-text');
      textEl.textContent = sp.body;
      const box = h('div', 'more-check');
      box.append(h('div', 'more-check-q', '확인 질문 · ' + sp.q));
      const row = h('div', 'more-check-row');
      const ans = h('input');
      ans.type = 'text';
      ans.className = 'more-check-input';
      ans.maxLength = 300;
      ans.placeholder = '내 답을 적어 봐 (예: 2배, 반으로 줄어)';
      ans.setAttribute('aria-label', '확인 질문에 대한 내 답');
      ans.value = (round.check && round.check.answer) || '';
      const go = h('button', 'btn small more-check-go', '내 답 확인');
      go.type = 'button';
      const dunno = h('button', 'btn small soft more-check-dunno', '모르겠어, 답 알려줘');
      dunno.type = 'button';
      row.append(ans, go, dunno);
      const reply = h('div', 'more-check-reply');
      reply.setAttribute('aria-live', 'polite');
      box.append(row, reply);
      card.appendChild(box);
      if (round.check && round.check.reply) {
        reply.textContent = round.check.reply;
        if (G.mathUi) G.mathUi.typeset(reply);
      }
      let working = false;
      async function run(giveUp) {
        if (working || busy) return;
        const a = giveUp ? '' : ans.value.trim();
        if (!giveUp && !a) {
          reply.textContent = '답을 먼저 적어 줘. 잘 모르겠으면 "모르겠어, 답 알려줘"를 눌러.';
          ans.focus();
          return;
        }
        working = true;
        [ans, go, dunno].forEach((e) => (e.disabled = true));
        reply.textContent = '확인하는 중…';
        const ctl2 = new AbortController();
        try {
          const res = await G.aiTutor.ask(checkPrompt({ topic: o.topic, text: sp.body, q: sp.q, answer: a }), {
            signal: ctl2.signal,
            onText: (t) => {
              if (reply.isConnected) put(reply, t);
            },
          });
          put(reply, res.text, true);
          round.check = { answer: a, reply: res.text };
          if (G.mathUi) G.mathUi.typeset(reply);
        } catch (e) {
          reply.textContent = '확인하지 못했어. 잠시 뒤에 다시 눌러 봐.';
        } finally {
          working = false;
          [ans, go, dunno].forEach((e) => (e.disabled = false));
        }
      }
      go.onclick = () => run(false);
      dunno.onclick = () => run(true);
      ans.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          run(false);
        }
      });
    }
    const setBusy = (v) => {
      busy = v;
      [bEasy, bEx, bTerm, input, bDone].forEach((e) => (e.disabled = v));
    };
    const label = { easier: '더 쉽게', example: '숫자 예시', term: '말 뜻' };
    rounds.forEach((r, i) => { const c = showRound(i + 1, r.kind, r.term, r.text, r); if (G.mathUi) G.mathUi.typeset(c); });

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
            if (card.isConnected) put(text, t);
          },
        });
        const round = { kind, term: term.trim(), text: res.text };
        rounds.push(round);
        put(text, res.text, true);
        attachCheck(card, round);
        if (G.mathUi) G.mathUi.typeset(card);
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

  G.explainMore = { mount, prompt, splitCheck, checkPrompt };
})(globalThis.GISA);
