// 게임 규칙. DOM/Canvas를 쓰지 않아 Node에서도 그대로 돌아간다.
import {
  DAY, START_MONEY, LOTS, PHASE, WAGES, PROMOTE_DAYS, TRAIN_COST, LIVING_COST, NAMES,
  BUILDINGS, LOAN_STEP, LOAN_RATE, SELL_RATE, GOALS, openLots, AWAY,
} from './config.js';

export function createGame() {
  const s = {
    v: 1, money: START_MONEY, day: 1, t: 0, lots: Array(LOTS).fill(null),
    loan: 0, goal: 0, nameAt: 0, totalEarned: 0,
  };
  s.lots[1] = makeBuilding(s, 'house', 0);
  return s;
}

function makeResident(s) {
  const name = NAMES[s.nameAt++ % NAMES.length];
  return { name, job: 0, worked: 0, out: false };
}

function makeBuilding(s, type, paid) {
  const b = { type, level: 1, paid, acc: 0 };
  if (type === 'house') b.residents = [makeResident(s)];
  return b;
}

export const count = (s, type) => s.lots.filter((l) => l && l.type === type).length;
export const residents = (s) => s.lots.flatMap((l) => (l && l.residents) || []);

export function buildCost(s, type) {
  const d = BUILDINGS[type];
  // 집은 처음 받은 한 채를 값 계산에서 뺀다
  const n = type === 'house' ? Math.max(0, count(s, type) - 1) : count(s, type);
  return Math.round((d.cost * d.growth ** n) / 10) * 10;
}

export function unlocked(s, type) {
  if (type === 'shop') return s.goal >= 1;
  if (type === 'rental') return s.goal >= 3;
  return true;
}

export const maxLoan = (s) => (s.goal >= 2 ? LOAN_STEP * (s.goal - 1) * 2 : 0);

// 건물 하나가 하루에 버는 돈 (월급·생활비 제외)
export function buildingPerDay(s, b) {
  const i = b.level - 1;
  if (b.type === 'bank') return BUILDINGS.bank.perSec[i] * DAY;
  if (b.type === 'shop') return BUILDINGS.shop.perResident[i] * residents(s).length;
  if (b.type === 'rental') return BUILDINGS.rental.perDay[i];
  return 0;
}

export function cashflow(s) {
  const f = { wages: 0, bank: 0, shop: 0, rental: 0, living: 0, interest: 0 };
  for (const b of s.lots) {
    if (!b) continue;
    if (b.type === 'house') {
      for (const r of b.residents) {
        f.wages += WAGES[r.job];
        f.living += LIVING_COST;
      }
    } else f[b.type] += buildingPerDay(s, b);
  }
  f.interest = Math.round(s.loan * LOAN_RATE);
  f.passive = f.bank + f.shop + f.rental;
  f.net = f.wages + f.passive - f.living - f.interest;
  return f;
}

function earn(s, events, kind, lot, amount) {
  s.money += amount;
  s.totalEarned += amount;
  events.push({ type: 'income', kind, lot, amount });
}

function checkGoals(s, events) {
  while (s.goal < GOALS.length) {
    const [now, need] = GOALS[s.goal].progress(s, cashflow(s));
    if (now < need) break;
    events.push({ type: 'goal', goal: GOALS[s.goal] });
    s.goal++;
  }
}

// dt초만큼 진행하고 일어난 일을 돌려준다. dt는 하루보다 훨씬 짧아야 한다.
export function step(s, dt) {
  const events = [];
  const prev = s.t;
  s.t += dt / DAY;
  const crossed = (p) => prev < p && s.t >= p;

  s.lots.forEach((b, i) => {
    if (!b) return;
    if (b.type === 'bank') {
      b.acc += dt;
      while (b.acc >= 1) {
        b.acc -= 1;
        earn(s, events, 'bank', i, BUILDINGS.bank.perSec[b.level - 1]);
      }
    } else if (b.type === 'shop') {
      // 매출은 하루 6번에 나눠 들어온다
      b.acc += (buildingPerDay(s, b) * dt) / DAY;
      const chunk = Math.max(1, Math.floor(buildingPerDay(s, b) / 6));
      if (b.acc >= chunk) {
        b.acc -= chunk;
        earn(s, events, 'shop', i, chunk);
      }
    } else if (b.type === 'house') {
      for (const r of b.residents) {
        if (crossed(PHASE.leave)) r.out = true;
        if (crossed(PHASE.home) && r.out) {
          r.out = false;
          earn(s, events, 'wage', i, WAGES[r.job]);
          r.worked++;
          if (r.job < PROMOTE_DAYS.length && r.worked >= PROMOTE_DAYS[r.job]) {
            r.job++;
            r.worked = 0;
            events.push({ type: 'promote', lot: i, resident: r });
          }
        }
      }
    }
  });

  if (s.t >= 1) {
    s.t -= 1;
    s.day++;
    const f = cashflow(s);
    s.money -= f.living + f.interest;
    events.push({ type: 'expense', amount: f.living + f.interest });
    s.lots.forEach((b, i) => {
      if (b && b.type === 'rental') earn(s, events, 'rent', i, buildingPerDay(s, b));
    });
  }

  checkGoals(s, events);
  return events;
}

const fail = (reason) => ({ ok: false, reason, events: [] });
function done(s) {
  const events = [];
  checkGoals(s, events);
  return { ok: true, events };
}

export function build(s, lot, type) {
  if (lot < 0 || lot >= openLots(s.goal) || s.lots[lot]) return fail('지을 수 없는 땅이에요');
  if (!unlocked(s, type)) return fail('아직 잠겨 있어요');
  if (count(s, type) >= BUILDINGS[type].max) return fail('더 지을 수 없어요');
  const cost = buildCost(s, type);
  if (s.money < cost) return fail('돈이 모자라요');
  s.money -= cost;
  s.lots[lot] = makeBuilding(s, type, cost);
  return done(s);
}

export function upgrade(s, lot) {
  const b = s.lots[lot];
  if (!b || b.level >= BUILDINGS[b.type].maxLevel) return fail('더 키울 수 없어요');
  const cost = BUILDINGS[b.type].upgrade[b.level - 1];
  if (s.money < cost) return fail('돈이 모자라요');
  s.money -= cost;
  b.paid += cost;
  b.level++;
  if (b.type === 'house') b.residents.push(makeResident(s));
  return done(s);
}

export function train(s, lot, index) {
  const r = s.lots[lot]?.residents?.[index];
  if (!r || r.job >= TRAIN_COST.length) return fail('더 올라갈 직급이 없어요');
  const cost = TRAIN_COST[r.job];
  if (s.money < cost) return fail('돈이 모자라요');
  s.money -= cost;
  r.job++;
  r.worked = 0;
  return done(s);
}

export function sell(s, lot) {
  const b = s.lots[lot];
  if (!b) return fail('팔 건물이 없어요');
  if (b.type === 'house' && count(s, 'house') <= 1) return fail('마지막 집은 팔 수 없어요');
  s.money += Math.round(b.paid * SELL_RATE);
  s.lots[lot] = null;
  return done(s);
}

export function borrow(s) {
  if (s.loan + LOAN_STEP > maxLoan(s)) return fail('대출 한도예요');
  s.loan += LOAN_STEP;
  s.money += LOAN_STEP;
  return done(s);
}

export function repay(s) {
  if (s.loan <= 0) return fail('갚을 대출이 없어요');
  const amount = Math.min(LOAN_STEP, s.loan);
  if (s.money < amount) return fail('돈이 모자라요');
  s.money -= amount;
  s.loan -= amount;
  return done(s);
}

// 창을 닫아둔 동안 들어온 돈 (은행·가게·월세 - 이자). 받은 금액을 돌려준다.
export function collectAway(s, seconds) {
  if (!(seconds >= AWAY.minSec)) return 0;
  const f = cashflow(s);
  const days = (Math.min(seconds, AWAY.maxSec) / DAY) * AWAY.rate;
  const amount = Math.max(0, Math.round((f.passive - f.interest) * days));
  s.money += amount;
  s.totalEarned += amount;
  return amount;
}
