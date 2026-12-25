// 문제 포인트: 확장 묶음 cd1
(function (G) {
  'use strict';
  G.points = G.points || {};
  const P = (id, t, ask, key, trap) => {
    if (G.points[id]) throw new Error('포인트 id 중복: ' + id);
    G.points[id] = { id, t, ask, key, trap };
  };
})(globalThis.GISA);
