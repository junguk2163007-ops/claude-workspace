import { JOBS, WAGES, PROMOTE_DAYS, TRAIN_COST, BUILDINGS, GOALS, LOAN_STEP, LOAN_RATE, SELL_RATE, openLots } from './config.js';
import * as G from './sim.js';
import { drawTown, lotRect, lotAt, createCoinLayer } from './render.js';
import { sounds, unlockAudio, setMuted } from './audio.js';

const KEY = 'kkobak.save.v1';
const $ = (id) => document.getElementById(id);
const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
const signed = (n) => `${n < 0 ? '-' : '+'}${won(Math.abs(n))}`;

const save = load();
let state = save.state;
let muted = save.muted;
let selected = null;
let view = 'home'; // home | ledger | loan
let shownMoney = state.money;
let sheetHtml = '';
let toastTimer = 0;
let resetArmed = false;

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d?.state?.v === 1 && Array.isArray(d.state.lots)) return d;
  } catch { /* 저장이 없거나 못 읽으면 새 게임 */ }
  return { state: G.createGame(), muted: false, savedAt: Date.now() };
}

let savedAt = save.savedAt;
function persist() {
  savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify({ state, muted, savedAt })); } catch { /* 저장 불가 */ }
}

const town = $('town');
const tc = town.getContext('2d');
const coinCanvas = $('coins');
const wallet = $('wallet');
const coins = createCoinLayer(coinCanvas, () => {
  wallet.classList.remove('bump');
  void wallet.offsetWidth;
  wallet.classList.add('bump');
});

function fit(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  return [w, h];
}

function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = 2.8;
}

function modal(title, text, button) {
  $('modalTitle').textContent = title;
  $('modalText').textContent = text;
  $('modalOk').textContent = button;
  $('modal').hidden = false;
  $('modalOk').focus();
}
$('modalOk').onclick = () => { unlockAudio(); sounds.payday(); $('modal').hidden = true; };

function handle(events) {
  for (const e of events) {
    if (e.type === 'income') {
      const box = town.getBoundingClientRect();
      const r = lotRect(box.width, box.height, e.lot);
      const to = wallet.getBoundingClientRect();
      const big = e.kind === 'wage' || e.kind === 'rent';
      coins.spawn(
        { x: box.left + r.x + r.w / 2, y: box.top + r.y + r.h * 0.45 },
        { x: to.left + to.width / 2, y: to.top + to.height / 2 },
        big ? Math.min(10, 3 + Math.floor(e.amount / 40)) : 1,
        `+${e.amount.toLocaleString('ko-KR')}`, big,
      );
      if (big) sounds.payday(); else sounds.coin();
    } else if (e.type === 'promote') {
      toast(`${e.resident.name} 님이 ${JOBS[e.resident.job]} 승진! 월급 ${won(WAGES[e.resident.job])}`);
    } else if (e.type === 'goal') {
      sounds.goal();
      if (e.goal === GOALS.at(-1)) modal('꼬박꼬박 도시 완성', `${state.day}일 만에 하루 현금흐름 5,000원을 넘겼어요. 마을은 계속 키울 수 있어요.`, '계속하기');
      else toast(`목표 달성: ${e.goal.title}. ${e.goal.reward}`);
    }
  }
}

function act(result, sound = 'build') {
  if (!result.ok) { toast(result.reason); sounds.no(); return; }
  sounds[sound]();
  handle(result.events);
  persist();
}

const button = (action, label, enabled = true, cls = '') =>
  `<button type="button" class="${cls}" data-a="${action}" ${enabled ? '' : 'disabled'}>${label}</button>`;
const line = (label, value, cls = '') => `<div class="line"><span>${label}</span><b class="${cls}">${value}</b></div>`;

function buildSheet() {
  const cards = Object.entries(BUILDINGS).map(([type, d]) => {
    const locked = !G.unlocked(state, type);
    const full = G.count(state, type) >= d.max;
    const cost = G.buildCost(state, type);
    const note = locked ? (type === 'shop' ? '첫 은행을 지으면 열려요' : '목표 3을 달성하면 열려요')
      : full ? '최대로 지었어요' : d.desc;
    return `<button type="button" class="pick" data-a="build:${type}" ${locked || full || state.money < cost ? 'disabled' : ''}>
      <span>${d.name} · ${won(cost)}</span><small>${note}</small></button>`;
  }).join('');
  return `<div class="head"><h2>무엇을 지을까요</h2>${button('close', '닫기', true, 'small')}</div><div class="grid">${cards}</div>`;
}

function lotSheet(i) {
  const b = state.lots[i];
  const d = BUILDINGS[b.type];
  const max = b.level >= d.maxLevel;
  let body = '';
  if (b.type === 'house') {
    body = b.residents.map((r, k) => {
      const top = r.job >= TRAIN_COST.length;
      const next = top ? '최고 직급' : `승진까지 출근 ${PROMOTE_DAYS[r.job] - r.worked}일`;
      return `<div class="line"><span>${r.name} ${JOBS[r.job]} · 월급 ${won(WAGES[r.job])}<small>${next}</small></span>
        ${top ? '' : button(`train:${k}`, `교육 ${won(TRAIN_COST[r.job])}`, state.money >= TRAIN_COST[r.job], 'small')}</div>`;
    }).join('');
  } else {
    const how = b.type === 'bank' ? `1초마다 ${won(d.perSec[b.level - 1])}` : b.type === 'shop' ? '주민이 늘면 매출도 늘어요' : '매일 아침 입금';
    body = `<div class="line"><span>하루 수입<small>${how}</small></span><b class="plus">${signed(G.buildingPerDay(state, b))}</b></div>`;
  }
  const up = max ? '' : button('upgrade', `${b.type === 'house' ? '식구 늘리기' : '키우기'} ${won(d.upgrade[b.level - 1])}`,
    state.money >= d.upgrade[b.level - 1], 'primary');
  const canSell = !(b.type === 'house' && G.count(state, 'house') <= 1);
  return `<div class="head"><h2>${d.name} ${b.level}단계</h2>${button('close', '닫기', true, 'small')}</div>${body}
    <div class="actions">${up}${canSell ? button('sell', `팔기 +${won(b.paid * SELL_RATE)}`) : ''}</div>`;
}

function ledgerSheet() {
  const f = G.cashflow(state);
  return `<div class="head"><h2>하루 현금흐름표</h2>${button('close', '닫기', true, 'small')}</div>
    ${line('월급', signed(f.wages), 'plus')}${line('은행', signed(f.bank), 'plus')}
    ${line('가게', signed(f.shop), 'plus')}${line('월세', signed(f.rental), 'plus')}
    ${line('생활비', signed(-f.living), 'minus')}${line('대출 이자', signed(-f.interest), 'minus')}
    ${line('남는 돈', signed(f.net), f.net < 0 ? 'minus' : 'plus')}
    ${line('지금까지 번 돈', won(state.totalEarned))}
    <div class="actions">${button('reset', resetArmed ? '한 번 더 누르면 지워져요' : '처음부터 다시')}</div>`;
}

function loanSheet() {
  const max = G.maxLoan(state);
  return `<div class="head"><h2>대출 창구</h2>${button('close', '닫기', true, 'small')}</div>
    <p>${max ? `빌린 돈에는 하루 ${LOAN_RATE * 100}% 이자가 붙어요. 그 돈으로 지은 건물이 이자보다 많이 벌면 이득이에요.` : '하루 현금흐름 200원을 만들면 창구가 열려요.'}</p>
    ${line('빌린 돈', `${won(state.loan)} / ${won(max)}`)}${line('하루 이자', won(state.loan * LOAN_RATE), 'minus')}
    <div class="actions">${button('borrow', `${won(LOAN_STEP)} 빌리기`, state.loan + LOAN_STEP <= max, 'primary')}
    ${button('repay', `${won(Math.min(LOAN_STEP, state.loan || LOAN_STEP))} 갚기`, state.loan > 0 && state.money >= Math.min(LOAN_STEP, state.loan))}</div>`;
}

function homeSheet() {
  const tip = G.count(state, 'bank') === 0
    ? '빈 땅의 + 를 눌러 은행을 지어 보세요. 1초마다 금화가 들어와요.'
    : '건물을 누르면 키울 수 있고, 빈 땅을 누르면 새로 지어요. 주민은 해 질 때 월급을 들고 와요.';
  return `<div class="head"><h2>오늘도 꼬박꼬박</h2></div><p>${tip}</p>
    <div class="actions">${button('ledger', '현금흐름표')}${button('loan', '대출 창구')}</div>`;
}

function renderUi() {
  const f = G.cashflow(state);
  $('day').textContent = `${state.day}일째`;
  $('money').textContent = won(shownMoney);
  $('net').textContent = signed(f.net);
  $('net').classList.toggle('minus', f.net < 0);
  const goal = GOALS[state.goal];
  const [now, need] = goal ? goal.progress(state, f) : [1, 1];
  $('goalTitle').textContent = goal ? `목표 ${state.goal + 1}. ${goal.title}` : '모든 목표 달성';
  $('goalNum').textContent = goal ? `${Math.min(now, need).toLocaleString('ko-KR')} / ${need.toLocaleString('ko-KR')}` : '';
  $('goalBar').style.width = `${Math.max(0, Math.min(100, (now / need) * 100))}%`;
  $('mute').textContent = muted ? '소리 켜기' : '소리 끄기';

  const html = view === 'ledger' ? ledgerSheet() : view === 'loan' ? loanSheet()
    : selected === null ? homeSheet() : state.lots[selected] ? lotSheet(selected) : buildSheet();
  if (html !== sheetHtml) { sheetHtml = html; $('sheet').innerHTML = html; }
}

function select(i) {
  if (i < 0) return;
  if (i >= openLots(state.goal)) { toast('목표를 달성하면 열리는 땅이에요'); return; }
  selected = i;
  view = 'home';
  $('sheet').scrollTop = 0;
}

$('sheet').addEventListener('click', (ev) => {
  const a = ev.target.closest('[data-a]')?.dataset.a;
  if (!a) return;
  unlockAudio();
  const [name, arg] = a.split(':');
  if (name !== 'reset') resetArmed = false;
  if (name === 'close') { selected = null; view = 'home'; }
  if (name === 'ledger' || name === 'loan') view = name;
  if (name === 'build') act(G.build(state, selected, arg));
  if (name === 'upgrade') act(G.upgrade(state, selected));
  if (name === 'train') act(G.train(state, selected, Number(arg)), 'payday');
  if (name === 'sell') { act(G.sell(state, selected), 'payday'); selected = null; }
  if (name === 'borrow') act(G.borrow(state), 'payday');
  if (name === 'repay') act(G.repay(state));
  if (name === 'reset') {
    if (resetArmed) {
      state = G.createGame();
      shownMoney = state.money;
      selected = null;
      view = 'home';
      resetArmed = false;
      persist();
    } else resetArmed = true;
  }
  renderUi();
});

town.addEventListener('pointerdown', (ev) => {
  unlockAudio();
  const box = town.getBoundingClientRect();
  select(lotAt(box.width, box.height, ev.clientX - box.left, ev.clientY - box.top));
});
town.addEventListener('keydown', (ev) => {
  const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[ev.key];
  if (!move) return;
  ev.preventDefault();
  select(Math.max(0, Math.min(openLots(state.goal) - 1, (selected ?? 0) + move)));
});
$('flow').onclick = () => { unlockAudio(); view = view === 'ledger' ? 'home' : 'ledger'; };
$('mute').onclick = () => { unlockAudio(); muted = !muted; setMuted(muted); persist(); };

function welcomeBack() {
  const amount = G.collectAway(state, (Date.now() - savedAt) / 1000);
  persist();
  if (amount > 0) modal('없는 동안에도 들어왔어요', `은행과 건물이 ${won(amount)}을 벌어 두었어요.`, '통장에 넣기');
}

let last = null;
let saveTimer = 0;
function frame(now) {
  const dt = last === null ? 0 : Math.min(0.25, (now - last) / 1000);
  last = now;
  if ($('modal').hidden) for (let left = dt; left > 0; left -= 0.1) handle(G.step(state, Math.min(0.1, left)));

  shownMoney += (state.money - shownMoney) * Math.min(1, dt * 8);
  if (Math.abs(state.money - shownMoney) < 1) shownMoney = state.money;
  if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('toast').hidden = true;
  if ((saveTimer += dt) > 2) { saveTimer = 0; persist(); }

  const [w, h] = fit(town);
  drawTown(tc, w, h, state, selected, now / 1000);
  const [cw, ch] = fit(coinCanvas);
  coins.frame(dt, cw, ch);
  renderUi();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) persist();
  else { last = null; welcomeBack(); }
});
window.addEventListener('pagehide', persist);

setMuted(muted);
welcomeBack();
requestAnimationFrame(frame);
