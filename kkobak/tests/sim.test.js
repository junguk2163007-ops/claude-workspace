import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import { DAY, BUILDINGS, WAGES, LIVING_COST, START_MONEY, openLots, GOALS } from '../src/config.js';

const run = (s, seconds) => {
  const events = [];
  for (let i = 0; i < seconds * 10; i++) events.push(...G.step(s, 0.1));
  return events;
};

test('하루를 보내면 월급이 들어오고 생활비가 나간다', () => {
  const s = G.createGame();
  run(s, DAY + 0.05);
  assert.equal(s.day, 2);
  assert.equal(s.money, START_MONEY + WAGES[0] - LIVING_COST);
});

test('처음부터 은행을 지을 수 있고 1초마다 돈이 들어온다', () => {
  const s = G.createGame();
  assert.ok(G.build(s, 0, 'bank').ok);
  const before = s.money;
  const events = run(s, 5.05);
  assert.equal(events.filter((e) => e.kind === 'bank').length, 5);
  assert.equal(s.money - before, 5 * BUILDINGS.bank.perSec[0]);
  assert.equal(s.goal, 1);
});

test('돈이 모자라거나 잠긴 건물·땅이면 지을 수 없다', () => {
  const s = G.createGame();
  assert.equal(G.build(s, 0, 'shop').ok, false);
  assert.equal(G.build(s, 8, 'bank').ok, false);
  assert.equal(G.build(s, 1, 'bank').ok, false);
  s.money = 0;
  assert.equal(G.build(s, 0, 'bank').ok, false);
  assert.equal(s.money, 0);
});

test('대출은 목표를 달성한 뒤에 열리고 이자가 현금흐름에서 빠진다', () => {
  const s = G.createGame();
  assert.equal(G.borrow(s).ok, false);
  s.goal = 2;
  const before = G.cashflow(s).net;
  assert.ok(G.borrow(s).ok);
  assert.equal(G.cashflow(s).net, before - 25);
});

test('닫아둔 동안의 수입은 상한이 있다', () => {
  const s = G.createGame();
  G.build(s, 0, 'bank');
  const a = G.collectAway(structuredClone(s), 4 * 3600);
  const b = G.collectAway(structuredClone(s), 400 * 3600);
  assert.equal(a, b);
  assert.ok(a > 0);
  assert.equal(G.collectAway(s, 10), 0);
});

// 단순한 자동 플레이어: 가장 빨리 본전을 뽑는 투자를 고른다.
export function autoPlay(limitSec = 3600) {
  const s = G.createGame();
  const reached = [];
  for (let sec = 0; sec < limitSec && s.goal < GOALS.length; sec++) {
    for (const e of run(s, 1)) if (e.type === 'goal') reached.push([e.goal.id, sec]);
    const options = [];
    const tryIt = (cost, act) => {
      const copy = structuredClone(s);
      copy.money = 1e9;
      if (!act(copy).ok) return;
      const gain = G.cashflow(copy).net - G.cashflow(s).net;
      if (gain > 0) options.push({ cost, score: cost / gain, act });
    };
    const empty = s.lots.findIndex((l, i) => !l && i < openLots(s.goal));
    if (empty >= 0) {
      for (const type of Object.keys(BUILDINGS)) {
        tryIt(G.buildCost(s, type), (g) => G.build(g, empty, type));
      }
    }
    s.lots.forEach((b, i) => {
      if (!b) return;
      if (b.level < BUILDINGS[b.type].maxLevel) tryIt(BUILDINGS[b.type].upgrade[b.level - 1], (g) => G.upgrade(g, i));
      b.residents?.forEach((r, k) => {
        const c = structuredClone(s);
        c.money = 1e9;
        if (G.train(c, i, k).ok) tryIt(1e9 - c.money, (g) => G.train(g, i, k));
      });
    });
    options.sort((a, b) => a.score - b.score);
    if (options[0] && s.money >= options[0].cost) {
      for (const e of options[0].act(s).events) if (e.type === 'goal') reached.push([e.goal.id, sec]);
    }
  }
  return { s, reached };
}

test('자동 플레이로 마지막 목표까지 갈 수 있다', (t) => {
  const { s, reached } = autoPlay();
  assert.equal(reached.length, GOALS.length);
  t.diagnostic(reached.map(([id, sec]) => `${id} ${Math.floor(sec / 60)}분${sec % 60}초`).join(' / '));
  assert.equal(s.goal, GOALS.length);
});
