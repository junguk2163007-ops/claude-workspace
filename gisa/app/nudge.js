// 쉬는 동안 한마디: 설정한 시간(기본 10분) 동안 아무 동작이 없을 때마다 오른쪽 채팅에 지금 단원의 비유·함정·핵심이나 이어 갈 말을 하나 건넨다.
// 글은 앱 안의 검증된 단원 내용에서 가져온다(AI 를 부르지 않으므로 사용량이 들지 않음).
(function (G) {
  'use strict';
  if (typeof document === 'undefined' || !document.body) return;

  const OPTIONS = [0, 5, 10, 15, 30, 60]; // 분. 0 = 끔
  const DEFAULT_MIN = 10;
  const MAX_IN_ROW = 6; // 자리를 비운 채로는 이만큼만(밤새 쌓이지 않게)
  const ORDER = ['analogy', 'cheer', 'trap', 'remember', 'cheer', 'key'];
  const CHEER = [
    (n) => (n ? n + ', 딱 한 문제만 더 풀어 볼까? 하나 풀면 그다음은 쉬워.' : '딱 한 문제만 더 풀어 볼까? 하나 풀면 그다음은 쉬워.'),
    () => '틀려도 괜찮아. 지금 틀려 본 건 시험장에서 덜 틀려.',
    (n) => (n ? '3분만 이어 가자. ' + n + ' 공식 한 줄만 다시 써 봐도 충분해.' : '3분만 이어 가자. 한 문제면 충분해.'),
    () => '여기까지 온 것도 잘한 거야. 흐름 끊기기 전에 하나만 더 보자.',
  ];
  let getMin = () => DEFAULT_MIN;
  let getTarget = () => ({ cid: null });
  let lastStep = 0;
  let inRow = 0;
  let turn = 0;
  let cheer = 0;
  let point = 0;
  let timer = null;

  const head = (s, n) => String(s || '').split(/(?<=[.!?])\s+/).slice(0, n).join(' ').trim();

  function build(kind, c, t) {
    if (kind === 'cheer') return CHEER[cheer++ % CHEER.length](c ? c.name : '');
    if (!c) return '';
    if (kind === 'analogy') return c.analogy ? c.name + ', 이렇게 생각해 봐. ' + head(c.analogy, 3) : '';
    if (kind === 'remember') return c.remember ? c.name + '에서 이것만 챙겨. ' + head(c.remember, 2) : '';
    if (t.unanswered) return ''; // 아직 안 푼 문제 앞에서는 풀이 핵심·함정은 말하지 않음(힌트가 되므로)
    const pts = (G.pointsFor ? G.pointsFor(c.id) : []).filter((p) => (kind === 'trap' ? p.trap : p.key));
    if (!pts.length) return '';
    const p = pts[point++ % pts.length];
    return kind === 'trap' ? c.name + '에서 자주 틀리는 곳이야. ' + p.trap : p.t + ', 핵심은 이거야. ' + p.key;
  }
  function make(t) {
    const c = t && t.cid && G.conceptMap ? G.conceptMap[t.cid] : null;
    for (let i = 0; i < ORDER.length; i++) {
      const text = build(ORDER[(turn + i) % ORDER.length], c, t || {});
      if (text) {
        turn += i + 1;
        return text;
      }
    }
    return '';
  }
  function tick() {
    const min = getMin();
    if (!(min > 0) || !G.pulse || document.visibilityState === 'hidden') return;
    const step = Math.floor(G.pulse.idleMs() / (min * 60000));
    if (step < 1) {
      lastStep = 0;
      inRow = 0;
      return;
    }
    if (step <= lastStep || inRow >= MAX_IN_ROW) return;
    const t = getTarget(); // 모의고사 중이거나 다른 기기를 따라가는 중이면 null
    if (!t || !G.aiTutor || !G.aiTutor.nudge) return;
    lastStep = step;
    if (G.aiTutor.nudge(make(t))) inRow++;
  }
  function start(minFn, targetFn) {
    if (minFn) getMin = minFn;
    if (targetFn) getTarget = targetFn;
    if (!timer) timer = setInterval(tick, 5000);
  }
  function reset() {
    lastStep = 0;
    inRow = 0;
  }

  G.nudge = { OPTIONS, DEFAULT_MIN, MAX_IN_ROW, start, reset, make, _tick: tick };
})(globalThis.GISA);
