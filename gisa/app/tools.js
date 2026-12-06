// 도구 켜기/끄기: 계산기(왼쪽)와 AI 모드(오른쪽 패널·문제 아래 질문 상자·AI 해설)를 각각 토글로 켜고 끈다.
// 이 기기에만 저장(localStorage). 기본은 둘 다 켜짐. 저장이 막혀 있어도 이번 접속 동안은 그대로 동작한다.
(function (G) {
  'use strict';

  const KEY = 'gisa-tools';
  const NAMES = ['calc', 'ai'];
  const state = { calc: true, ai: true };
  const fns = [];

  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    const o = raw ? JSON.parse(raw) : null;
    if (o && typeof o === 'object') NAMES.forEach((n) => { if (o[n] === false) state[n] = false; });
  } catch (e) {
    /* 저장된 값을 못 읽으면 기본값(둘 다 켜짐) */
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      /* 저장 못 해도 이번엔 적용됨 */
    }
  }

  G.tools = {
    names: NAMES.slice(),
    on: (n) => state[n] !== false,
    set(n, v) {
      if (NAMES.indexOf(n) < 0) return;
      v = !!v;
      if (state[n] === v) return;
      state[n] = v;
      persist();
      fns.slice().forEach((f) => {
        try {
          f(n, v);
        } catch (e) {
          /* 한 곳의 오류가 다른 반영을 막지 않게 */
        }
      });
    },
    toggle(n) {
      this.set(n, !this.on(n));
    },
    onChange(fn) {
      fns.push(fn);
    },
  };
})(globalThis.GISA);
