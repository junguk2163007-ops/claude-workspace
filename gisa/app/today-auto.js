// "오늘의 전기" 자동 카드: 날짜만 알면 어느 기기에서든 같은 카드를 만든다.
//  1) 요일마다 과목이 정해져 있다(월 전기자기학 · 화 전력공학 · 수 전기기기 · 목 회로이론·제어 · 금 기술기준 · 토·일 수변전설비 실무).
//  2) 그 과목에서 기출에 자주 나온 개념(기출 10문제 이상)만 모아 섞은 순서(날짜와 무관한 고정 섞기)로 주마다 하나씩 고른다 → 한 바퀴를 다 돌기 전에는 같은 개념이 안 나온다.
//  3) 그 개념의 문제 템플릿으로 메인 문제 1개와 연습문제 3개를 날짜 시드로 만든다(정답은 코드로 계산, 해설은 앱의 4단 해설을 그대로 씀).
//  원리 설명은 개념 카드와 비유를 쓴다. 뉴스는 여기서 만들지 않는다(app/today.js 가 따로 찾아 붙임).
(function (G) {
  'use strict';

  const SUBJECT_NAME = {
    em: '전기자기학',
    power: '전력공학',
    machine: '전기기기',
    circuit: '회로이론 및 제어공학',
    code: '전기설비기술기준(KEC)',
    ops: '수변전설비 실무',
  };
  const BY_WEEKDAY = { 1: 'em', 2: 'power', 3: 'machine', 4: 'circuit', 5: 'code', 6: 'ops', 0: 'ops' };
  // 토·일 "수변전설비 실무": 보호계전기, 차단기, 단락전류, 변압기, 접지, 피뢰기, 역률 개선
  const OPS = ['pw-relay', 'pw-pctz', 'pw-breaker', 'pw-neutral', 'pw-pfc', 'pw-surge', 'mc-tr-ratio', 'mc-tr-reg', 'mc-tr-parallel', 'mc-tr-eff', 'cd-earth', 'cd-pe', 'cd-overcurrent', 'cd-lightning'];
  const MIN_FREQ = 10; // 기출에서 이 개수 이상 이어진 개념만 "자주 나오는" 개념으로 본다
  const NUMS = ['①', '②', '③', '④', '⑤', '⑥', '⑦'];
  const MON0 = Math.floor(Date.parse('2026-11-23T00:00:00Z') / 86400000); // 주 번호를 세는 기준 월요일

  const dayNo = (dateStr) => Math.floor(Date.parse(dateStr + 'T00:00:00Z') / 86400000);
  const mod = (a, n) => ((a % n) + n) % n;
  const weekdayOf = (dateStr) => new Date(dateStr + 'T00:00:00Z').getUTCDay();
  const freqOf = (cid) => (G.kgFreq && G.kgFreq.c && G.kgFreq.c[cid]) || 0;
  const hasTpl = (cid) => G.templatesFor(cid).length > 0;

  // 과목별 후보 개념(이름순으로 고정)
  function pool(sid) {
    let ids;
    if (sid === 'ops') ids = OPS.filter((id) => G.conceptMap[id] && hasTpl(id));
    else if (sid === 'code') ids = G.concepts.filter((c) => c.subject === 'code' && hasTpl(c.id)).map((c) => c.id);
    else ids = G.concepts.filter((c) => c.subject === sid && hasTpl(c.id) && (G.kgFreq ? freqOf(c.id) >= MIN_FREQ : true)).map((c) => c.id);
    return ids.sort();
  }
  // 한 과목의 고정된 섞은 순서(날짜와 무관): 이 순서대로 돌아가며 나온다
  const order = (sid) => G.rng.create(G.rng.hashString('today-' + sid), 'order').shuffle(pool(sid));

  function pick(dateStr) {
    const sid = BY_WEEKDAY[weekdayOf(dateStr)];
    const ord = order(sid);
    const wk = Math.floor((dayNo(dateStr) - MON0) / 7);
    const idx = sid === 'ops' ? wk * 2 + (weekdayOf(dateStr) === 0 ? 1 : 0) : wk;
    const cid = ord[mod(idx, ord.length)];
    return { sid, subject: SUBJECT_NAME[sid], cid, cycle: ord.length };
  }

  const seedOf = (dateStr, cid, i) => 1 + (G.rng.hashString(dateStr + ':' + cid + ':' + i) % 999983);

  // "새로고침"으로 바꿔 보는 순서: 오늘 기본 개념을 뺀 모든 과목의 빈출 개념을 날짜로 섞은 줄. shift=1 이면 이 줄의 첫 번째, 끝까지 가면 처음부터 다시.
  function shiftOrder(dateStr) {
    const base = pick(dateStr).cid;
    const all = [];
    ['em', 'power', 'machine', 'circuit', 'code', 'ops'].forEach((sid) => pool(sid).forEach((id) => all.indexOf(id) < 0 && id !== base && all.push(id)));
    return G.rng.create(G.rng.hashString('shift-' + dateStr), 'shift').shuffle(all);
  }
  function pickShift(dateStr, shift) {
    if (!shift) return pick(dateStr);
    const ord = shiftOrder(dateStr);
    const cid = ord[mod(shift - 1, ord.length)];
    const sid = G.conceptMap[cid].subject;
    return { sid, subject: SUBJECT_NAME[sid] || sid, cid, cycle: ord.length };
  }

  // "유형 목록" 화면용: 과목별로 고를 수 있는 모든 유형. 오늘의 기본 유형은 base:true. (수변전설비 실무 묶음은 앞 과목에 이미 있는 개념이면 따로 또 나오지 않는다)
  function catalog(dateStr) {
    const base = pick(dateStr).cid;
    const seen = new Set();
    const out = [];
    ['em', 'power', 'machine', 'circuit', 'code', 'ops'].forEach((sid) => {
      const items = [];
      pool(sid).forEach((cid) => {
        if (seen.has(cid)) return;
        seen.add(cid);
        items.push({ cid, name: G.conceptMap[cid].name, count: freqOf(cid), base: cid === base });
      });
      if (items.length) out.push({ sid, subject: SUBJECT_NAME[sid] || sid, items });
    });
    return out;
  }
  // 그 유형으로 바로 가려면 "바꿔 보기 순서" 몇 번째인지(오늘의 기본 유형이면 0, 목록에 없으면 -1)
  function shiftIndexOf(dateStr, cid) {
    if (cid === pick(dateStr).cid) return 0;
    const i = shiftOrder(dateStr).indexOf(cid);
    return i < 0 ? -1 : i + 1;
  }

  function explanationOf(q, maxSteps) {
    const e = q.explain || {};
    const steps = (e.steps || []).slice(0, maxSteps || 9).map((s, i) => NUMS[i] + ' ' + s);
    return [e.conclusion || '', steps.join('\n')].filter(Boolean).join('\n');
  }
  const asProblem = (q, maxSteps) => ({ question: q.text, choices: q.choices.map((c) => c.label), answerIndex: q.answerIndex, explanation: explanationOf(q, maxSteps), svg: q.svg || '' });

  function build(dateStr, shift) {
    shift = shift > 0 ? Math.floor(shift) : 0;
    const p = pickShift(dateStr, shift);
    const c = G.conceptMap[p.cid];
    const key = shift ? dateStr + '#' + shift : dateStr; // 바꿔 본 카드는 문제 숫자도 새로 뽑는다
    const seedOf = (d, cid, i) => 1 + (G.rng.hashString(key + ':' + cid + ':' + i) % 999983);
    const tpls = G.rng.create(G.rng.hashString(key), 'tpl:' + p.cid).shuffle(G.templatesFor(p.cid));
    const main = G.generate(tpls[0].id, seedOf(dateStr, p.cid, 0));
    const seen = new Set([main.text]);
    const extras = [];
    for (let i = 1; extras.length < 3; i++) {
      let q = null;
      for (let k = 0; k < 40 && !q; k++) {
        const t = tpls[i % tpls.length];
        const cand = G.generate(t.id, seedOf(dateStr, p.cid, i * 100 + k));
        if (!seen.has(cand.text)) q = cand;
      }
      if (!q) q = G.generate(tpls[i % tpls.length].id, seedOf(dateStr, p.cid, i * 100 + 77));
      seen.add(q.text);
      extras.push(q);
      if (i > 30) break;
    }
    const lesson = G.lessonFor ? G.lessonFor(p.cid) : null;
    const e = main.explain || {};
    const cnt = freqOf(p.cid);
    const traps = (e.traps || []).filter(Boolean).slice(0, 2);
    const easy = G.conceptEasy && G.conceptEasy[p.cid] ? G.conceptEasy[p.cid].talk.slice(0, 3).join('\n\n') : '';
    const principle = [c.card, easy, c.analogy ? '쉬운 비유: ' + c.analogy : '', lesson && lesson.goal ? '이 유형의 목표: ' + lesson.goal : ''].filter(Boolean).join('\n\n');
    const first = String(c.card || '').split(/(?<=[.!?])\s/)[0] || c.name;
    return {
      date: dateStr,
      auto: true,
      shifted: shift,
      concept: { id: p.cid, name: c.name, count: cnt, total: G.kgFreq && G.kgFreq.meta ? G.kgFreq.meta.total : 0 },
      subject: p.subject + ' · ' + c.name,
      summary: (shift ? '바꿔 본 기출 유형: ' : '오늘의 기출 유형: ') + c.name + '. ' + first,
      news: [],
      mainProblem: Object.assign(asProblem(main), { principle, keyPoints: traps.length ? traps : [first] }),
      extraProblems: extras.slice(0, 3).map((q) => asProblem(q, 3)),
    };
  }

  G.todayAuto = { build, pick, pickShift, shiftOrder, catalog, shiftIndexOf, pool, order, SUBJECT_NAME, BY_WEEKDAY, OPS, MIN_FREQ };
})(globalThis.GISA);
