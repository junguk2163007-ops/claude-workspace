// "처음부터 쉽게": 개념 카드를 배경지식 없이 읽기만 해도 이해되도록 풀어 쓴 설명.
//  E(개념 id, { talk: ['문단', ...], words: [['기호·용어', '뜻'], ...] })
//  - talk: 이게 뭔지 → 왜 그런지 → 어떻게 쓰는지 순서로 짧은 문단 3~5개. 공식의 숫자·식은 개념 카드와 똑같이 쓴다.
//  - words: 처음 나오는 기호와 용어의 뜻(단위 포함)
(function (G) {
  'use strict';
  G.conceptEasy = G.conceptEasy || {};
  G.E = function (id, e) {
    if (G.conceptEasy[id]) throw new Error('쉬운 설명 id 중복: ' + id);
    G.conceptEasy[id] = e;
  };
})(globalThis.GISA);
