(function () {
  'use strict';
  const EX = {
    pushup: { name: '푸시업', unit: 'rep', sets: 3, reps: 12, tempo: 4, view: '20 92 360 218',
      points: ['손은 어깨보다 살짝 넓게, 손끝은 앞으로', '머리부터 발뒤꿈치까지 일직선, 배에 힘', '팔꿈치는 몸에서 45도, 가슴이 바닥 가까이'] },
    squat: { name: '스쿼트', unit: 'rep', sets: 3, reps: 15, tempo: 3, view: '30 0 340 306',
      points: ['발은 어깨너비, 발끝은 살짝 바깥', '엉덩이를 뒤로 빼며 앉고 허리는 곧게', '무릎은 발끝 방향, 발바닥 전체로 일어서기'] },
    lunge: { name: '런지', unit: 'rep', sets: 3, reps: 12, tempo: 3.5, view: '20 4 340 304', note: '좌우 번갈아',
      points: ['앞뒤로 크게 벌리고 상체는 세우기', '두 무릎 약 90도, 뒷무릎은 바닥 직전까지', '앞발 전체로 밀어 올라오고 좌우 같은 횟수'] },
    plank: { name: '플랭크', unit: 'sec', sets: 3, sec: 30, tempo: 4, view: '20 92 360 218',
      points: ['팔꿈치는 어깨 바로 아래', '허리가 처지거나 엉덩이가 뜨지 않게', '숨 참지 말고 배와 엉덩이에 힘'] },
    crunch: { name: '크런치', unit: 'rep', sets: 3, reps: 15, tempo: 2.5, view: '50 110 300 200',
      points: ['무릎 세워 발바닥 붙이고 팔은 가슴에 교차', '허리는 바닥에 둔 채 어깨만 말아 올리기', '올라오며 내쉬기, 턱은 당기지 않기'] },
  };
  const IDS = Object.keys(EX);
  const KEY = 'workout.v1';
  const VIDEOS = self.VIDEOS || {};
  const MODELS = self.MODELS || {};
  const $ = (s, el) => (el || document).querySelector(s);
  const view = $('#view');

  // ---------- 저장 ----------
  let state = { trainer: 'm', sound: true, rest: 60, targets: {}, log: {}, hintOff: false };
  try { state = Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장소를 못 쓰면 이번 실행만 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 무시 */ } };
  const target = (id) => Object.assign({ sets: EX[id].sets, reps: EX[id].reps, sec: EX[id].sec, tempo: EX[id].tempo }, state.targets[id]);
  const setTarget = (id, k, v) => { state.targets[id] = Object.assign({}, state.targets[id], { [k]: v }); save(); };

  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => keyOf(new Date());
  const entry = (id, date) => (state.log[date || today()] || {})[id] || { sets: [], done: false };
  function write(id, patch) {
    const d = today();
    state.log[d] = state.log[d] || {};
    const e = Object.assign({ sets: [], done: false }, state.log[d][id], patch);
    if (!e.sets.length && !e.done) delete state.log[d][id];
    else state.log[d][id] = e;
    if (!Object.keys(state.log[d]).length) delete state.log[d];
    save();
  }
  const doneCount = (date) => IDS.filter((id) => entry(id, date).done).length;

  // ---------- 소리·화면 ----------
  let audio;
  function unlockAudio() {
    if (!state.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; }
  }
  function beep(freq, ms) {
    if (!state.sound || !audio) return;
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq || 880;
    g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + (ms || 120) / 1000);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + (ms || 120) / 1000);
  }
  let lock = null;
  async function keepAwake(on) {
    try {
      if (on && !lock && navigator.wakeLock) {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; });
      } else if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }
  let toastTimer;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2200);
  }

  // ---------- 진행 상태 ----------
  let cur = null;      // 보고 있는 동작 id
  let reps = 0;        // 이번 세트 횟수
  let auto = null;     // 자동 카운트 { start, counted, lead }
  let hold = null;     // 플랭크 { left(ms), endAt }
  let rest = null;     // 휴식 { endAt, last }
  let calMonth = null, calDay = null;

  // ---------- 한 달 프로그램: 하루 15분 맨몸운동 ----------
  // 한 칸 1분(준비 + 운동) × 15칸 = 15분. 주마다 운동 시간이 5초씩 늘고 준비 시간이 준다
  const CIRCUIT = ['squat', 'pushup', 'lunge', 'plank', 'crunch'];
  const STATIONS = CIRCUIT.length * 3;
  const WEEKS = [[30, 30], [35, 25], [40, 20], [45, 15]]; // [운동, 준비] 초
  const DAYS = 28, REST_DAYS = [7, 14, 21];
  const dateOf = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const short = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
  function program() {
    const p = state.program;
    const start = p ? dateOf(p.start) : dateOf(today());
    const day = Math.round((dateOf(today()) - start) / 86400000) + 1;
    const week = Math.min(3, Math.max(0, Math.floor((day - 1) / 7)));
    const count = p ? Object.keys(p.done).length : 0;
    return { started: !!p, start, day, week, count, end: addDays(start, DAYS - 1), over: day > DAYS, todayDone: !!(p && p.done[today()]) };
  }
  let run = null;      // 15분 루틴 { date, week, idx, phase, left, endAt, worked, finished }
  const secOf = (r) => WEEKS[r.week][r.phase === 'work' ? 0 : 1] * (window.ROUTINE_SCALE || 1); // 시험에서만 줄인다
  const leftOf = (r) => Math.max(0, r.endAt ? r.endAt - Date.now() : r.left);
  const mmss = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
  function newRun() {
    const r = { date: today(), week: program().over ? 3 : program().week, idx: 0, phase: 'prep', endAt: 0, worked: 0, finished: false, said: null };
    r.left = secOf(r) * 1000;
    return r;
  }
  const moveOf = (r) => CIRCUIT[r.idx % CIRCUIT.length];
  function playRun() {
    if (!state.program) { state.program = { start: today(), done: {} }; save(); }
    run.endAt = Date.now() + run.left;
    keepAwake(true); beep(660, 150); updateRun();
  }
  function pauseRun() {
    if (!run || !run.endAt) return;
    run.left = leftOf(run); run.endAt = 0;
    keepAwake(false);
  }
  // 다음 구간으로. skip 이면 절반 넘게 한 칸만 한 것으로 센다
  function nextPhase(skip) {
    const playing = !!run.endAt;
    const left = leftOf(run);
    if (run.phase === 'prep') run.phase = 'work';
    else {
      if (!skip || left <= secOf(run) * 500) run.worked++;
      if (run.idx === STATIONS - 1) return finishRun();
      run.idx++; run.phase = 'prep';
    }
    run.left = secOf(run) * 1000;
    run.endAt = playing ? Date.now() + run.left : 0;
    run.said = null;
    if (playing) beep(run.phase === 'work' ? 990 : 520, 220);
    if (run.phase === 'prep') showMove();
    updateRun();
  }
  function finishRun() {
    run.finished = true; run.endAt = 0;
    keepAwake(false); beep(1320, 450);
    if (run.worked >= 10) {
      const d = today();
      state.program = state.program || { start: d, done: {} };
      state.program.done[d] = true;
      state.log[d] = Object.assign(state.log[d] || {}, { routine: { min: 15 } });
      save();
    }
    if (location.hash === '#routine') renderRoutine();
  }
  function tickRun() {
    if (!run || !run.endAt || run.finished) return;
    const left = run.endAt - Date.now();
    if (left <= 0) return nextPhase(false);
    const s = Math.ceil(left / 1000);
    if (s <= 3 && run.said !== s) { run.said = s; beep(660, 90); }
    updateRun();
  }

  // ---------- 3D 보기 ----------
  let viewer = null, mount = 0;
  const modelFor = (id) => MODELS[`${state.trainer}_${id}`];
  function dropViewer() {
    mount++;
    if (viewer) viewer.dispose();
    viewer = null;
  }
  async function mountViewer(id, clock) {
    const ticket = mount, stage = $('#stage3d', view);
    try {
      const { createViewer } = await import('./viewer3d.js');
      if (ticket !== mount) return;
      const v = await createViewer(stage, { url: modelFor(id), gender: state.trainer, move: id, bars: $('#bars', view), tempo: target(id).tempo });
      if (!v) return;
      if (ticket !== mount) { v.dispose(); return; }
      viewer = v;
      if (clock) v.setClock(clock);
      else if (auto) followAuto();
      // 다른 트레이너 모델은 뒤에서 미리 받아 둔다
      const other = MODELS[`${state.trainer === 'm' ? 'f' : 'm'}_${id}`];
      if (other) import('./viewer3d.js').then((m) => m.loadModel(other)).catch(() => {});
    } catch (err) {
      console.warn(err);
      if (ticket === mount) stage.innerHTML = `<div id="art" style="height:100%">${figure(id, 0)}</div><span class="badge">3D를 열 수 없어 임시 그림을 보여요</span>`;
    }
  }
  function followAuto() {
    const a = auto;
    viewer.setClock(() => {
      const since = performance.now() - a.start;
      return since < 0 ? { p: 0, lead: -since / 1000 } : { p: since / a.tempo };
    });
  }

  function stopRun() {
    if (auto && viewer) viewer.setClock(null);
    const v = auto && $('video', view);
    if (v) { v.playbackRate = 1; v.play().catch(() => {}); }
    auto = null; hold = null;
    keepAwake(!!rest);
  }

  // ---------- 화면 ----------
  const figure = (id, t) => `<svg viewBox="${EX[id].view}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${EX[id].name} 자세">${window.Figure.draw(state.trainer, id, t)}</svg>`;
  const videoFor = (id) => VIDEOS[`${state.trainer}_${id}`];
  const posterFor = (id) => (modelFor(id) ? `models/${state.trainer}_${id}.jpg` : (videoFor(id) || '').replace(/\.mp4$/, '.jpg'));
  const thumb = (id) => posterFor(id)
    ? `<img class="thumb" src="${posterFor(id)}" alt="${EX[id].name} 자세">`
    : figure(id, 0.7);
  // 미리보기 화면에서는 영상을 통째로 받아서 재생한다(아이폰 Safari 호환)
  async function loadVideo(v, src) {
    if (window.claude) {
      try { v.src = URL.createObjectURL(new Blob([await (await fetch(src)).arrayBuffer()], { type: 'video/mp4' })); }
      catch (e) { v.src = src; }
    } else v.src = src;
    v.play().catch(() => {});
  }
  const trainerSeg = () => `<div class="seg" role="group" aria-label="트레이너">
    <button type="button" data-act="trainer" data-v="m" class="${state.trainer === 'm' ? 'on' : ''}">남자</button>
    <button type="button" data-act="trainer" data-v="f" class="${state.trainer === 'f' ? 'on' : ''}">여자</button></div>`;
  const goal = (id) => {
    const g = target(id);
    return `${g.sets}세트 × ${EX[id].unit === 'sec' ? g.sec + '초' : g.reps + '회'}`;
  };

  function renderHome() {
    const d = new Date();
    const n = doneCount();
    const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    const hint = !standalone && !state.hintOff && !window.claude && /iPhone|iPad/.test(navigator.userAgent);
    view.innerHTML = `<h1>오늘 운동</h1>
      <p class="sub">${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]}) · ${n === IDS.length ? '전부 완료했어요 🎉' : `${n}/${IDS.length} 완료`}</p>
      ${hero()}
      <h2 class="group">동작별 연습</h2>
      <div class="progress"><i style="width:${(n / IDS.length) * 100}%"></i></div>
      ${trainerSeg()}
      <div class="list">${IDS.map((id) => {
        const e = entry(id);
        return `<a class="item" href="#${id}">${thumb(id)}<div><div class="name">${EX[id].name}</div>
          <div class="meta">${goal(id)}${e.sets.length ? ` · ${e.sets.length}세트 함` : ''}</div></div>
          <span class="check ${e.done ? 'on' : ''}" aria-label="${e.done ? '완료' : '미완료'}">${e.done ? '✓' : ''}</span></a>`;
      }).join('')}</div>
      ${hint ? '<div class="hint">Safari 공유 버튼 → “홈 화면에 추가”를 누르면 앱처럼 열려요.<button type="button" data-act="hint-off">닫기</button></div>' : ''}`;
  }

  // 첫 화면 맨 위: 한 달 프로그램
  function hero() {
    const g = program();
    const [work, prep] = WEEKS[g.week];
    let cells = '';
    if (g.started) {
      for (let i = 1; i <= DAYS; i++) {
        const done = state.program.done[keyOf(addDays(g.start, i - 1))];
        const rest = REST_DAYS.includes(i);
        cells += `<i class="${done ? 'done' : rest ? 'off' : i < g.day ? 'miss' : ''}${i === g.day ? ' now' : ''}">${done ? '✓' : rest ? '휴' : i}</i>`;
      }
    }
    const label = !g.started ? '오늘부터 시작하기' : g.todayDone ? '✓ 오늘 루틴 완료 · 한 번 더' : REST_DAYS.includes(g.day) ? '쉬는 날이지만 하기' : '오늘 15분 시작';
    return `<section class="hero">
      <img src="models/${state.trainer}_hero.jpg" alt="">
      <div class="hero-body">
        <p class="hero-small">${g.over ? '4주 프로그램 끝' : g.started ? `${g.day}일째 · ${DAYS - g.day + 1}일 남음` : '하루 15분 맨몸운동 · 4주'}</p>
        <p class="hero-date">${short(g.end)}</p>
        <p class="hero-line">${g.over ? `${g.count}번 해냈어요` : '한 달이면 몰라보게 달라진다'}</p>
        ${g.started ? `<div class="days" aria-label="28일 진행">${cells}</div>` : ''}
        ${g.over
          ? '<button type="button" class="primary done-btn" data-act="program-reset">새 4주 시작</button>'
          : `<a class="hero-go" href="#routine">${label}</a>
        <p class="hero-note">${g.week + 1}주차: 운동 ${work}초 · 준비 ${prep}초 × ${STATIONS}번</p>`}
        ${g.started && !g.over ? '<button type="button" class="link" data-act="program-reset">프로그램 처음부터</button>' : ''}
      </div></section>`;
  }

  function renderRoutine() {
    dropViewer();
    if (!run || run.date !== today()) run = newRun();
    const g = program();
    const [work, prep] = WEEKS[run.week];
    const top = `<div class="top"><a href="#home" aria-label="뒤로">‹</a><h1>15분 루틴</h1>${trainerSeg()}</div>`;
    if (run.finished) {
      const ok = run.worked >= 10;
      view.innerHTML = `${top}<div class="finish"><b>${ok ? `${g.day}일째 완료` : '여기까지'}</b>
        <p>${ok ? `${run.worked}번 운동했어요. ${g.day < DAYS ? `${short(g.end)}까지 ${DAYS - g.day}일 남았어요.` : '4주를 끝까지 왔어요.'}` : `${STATIONS}번 중 ${run.worked}번 했어요. 10번부터 완료로 남아요.`}</p>
        <a class="hero-go" href="#home">첫 화면으로</a>
        <button type="button" class="link" data-act="r-reset">한 번 더 하기</button></div>`;
      return;
    }
    view.innerHTML = `${top}
      <div class="progress"><i id="r-bar"></i></div>
      <p class="sub"><span>${g.started ? `${g.day}일째 · ` : ''}${run.week + 1}주차 · 운동 ${work}초 / 준비 ${prep}초</span><span id="r-total"></span></p>
      <div class="stage three routine" id="stage3d"></div>
      <div class="bars" id="bars" aria-label="지금 힘이 들어가는 부위"></div>
      <div class="now-card"><div><span class="tag" id="r-phase"></span><b id="r-move"></b><small id="r-next"></small></div><div class="clock" id="r-clock"></div></div>
      <div class="row"><button type="button" class="primary" id="r-go" data-act="r-go"></button><button type="button" id="r-skip" data-act="r-skip"></button></div>
      <p class="note">AI가 만든 3D 그림이에요. 막대는 순간별 일반적인 힘 배분을 보여줘요.</p>
      <ul class="points" id="r-points"></ul>
      <button type="button" class="link" data-act="r-reset">처음부터 다시</button>`;
    showMove();
    updateRun();
  }

  // 루틴의 지금 동작을 3D에 띄운다
  function showMove() {
    const stage = $('#stage3d', view);
    if (!stage || location.hash !== '#routine') return;
    dropViewer();
    const id = moveOf(run);
    stage.innerHTML = modelFor(id)
      ? `<div class="v-wait"><img src="${posterFor(id)}" alt=""><span>3D 불러오는 중…</span></div>`
      : `<div id="art" style="height:100%">${figure(id, 0)}</div>`;
    $('#r-points').innerHTML = EX[id].points.map((p, i) => `<li><b>${i + 1}</b>${p}</li>`).join('');
    const r = run;
    // 3D의 시간: 준비 중에는 첫 자세, 운동 중에는 흐른 시간만큼 반복
    if (modelFor(id)) mountViewer(id, () => {
      const left = leftOf(r) / 1000;
      return r.phase === 'prep' ? { p: 0, lead: Math.max(0.01, left) } : { p: Math.max(0, secOf(r) - left) / target(id).tempo };
    });
  }

  function updateRun() {
    if (!run || run.finished || !$('#r-clock')) return;
    const id = moveOf(run), work = run.phase === 'work', left = leftOf(run) / 1000;
    const [w, p] = WEEKS[run.week], scale = window.ROUTINE_SCALE || 1;
    const gone = (run.idx * (w + p) + (work ? p : 0)) * scale + (secOf(run) - left);
    $('#r-bar').style.width = (gone / (STATIONS * (w + p) * scale)) * 100 + '%';
    $('#r-total').textContent = `${mmss(gone / scale)} / ${mmss(STATIONS * (w + p))}`;
    $('#r-phase').textContent = work ? '운동' : '준비';
    $('#r-phase').classList.toggle('work', work);
    const count = work && EX[id].unit !== 'sec' ? ` ${Math.floor((secOf(run) - left) / target(id).tempo)}회` : '';
    $('#r-move').textContent = EX[id].name + count;
    const next = CIRCUIT[(run.idx + 1) % CIRCUIT.length];
    $('#r-next').textContent = `${run.idx + 1}/${STATIONS} · ${run.idx === STATIONS - 1 ? '마지막이에요' : `다음: ${EX[next].name}`}`;
    $('#r-clock').textContent = Math.ceil(left);
    $('#r-go').textContent = run.endAt ? '⏸ 일시정지' : run.idx || work || run.left < secOf(run) * 1000 ? '▶ 이어서' : '▶ 15분 시작';
    $('#r-skip').textContent = work ? '다음 동작' : '바로 시작';
  }

  const stepper = (label, k, value) => `<div class="opt"><span>${label}</span><div class="stepper">
    <button type="button" data-act="step" data-k="${k}" data-d="-1" aria-label="${label} 줄이기">−</button><output data-out="${k}">${value}</output>
    <button type="button" data-act="step" data-k="${k}" data-d="1" aria-label="${label} 늘리기">+</button></div></div>`;

  function renderExercise(id) {
    const x = EX[id], g = target(id), src = videoFor(id), model = modelFor(id);
    dropViewer();
    view.innerHTML = `<div class="top"><a href="#home" aria-label="뒤로">‹</a><h1>${x.name}</h1>${trainerSeg()}</div>
      <div class="stage${model ? ' three' : ''}"${model ? ' id="stage3d"' : ''}>${model
        ? `<div class="v-wait"><img src="${posterFor(id)}" alt=""><span>3D 불러오는 중…</span></div>`
        : src
        ? `<video muted loop autoplay playsinline preload="auto" aria-label="${x.name} 반복 영상"></video><span class="badge ai">AI 생성 영상</span>`
        : `<div id="art" style="height:100%">${figure(id, 0)}</div><span class="badge">임시 그림 · AI 영상 자리</span>`}</div>
      ${model ? '<div class="bars" id="bars" aria-label="지금 힘이 들어가는 부위"></div><p class="note">AI가 만든 3D 그림이에요. 막대는 순간별 일반적인 힘 배분을 보여줘요.</p>' : ''}
      <ul class="points">${x.points.map((p, i) => `<li><b>${i + 1}</b>${p}</li>`).join('')}</ul>
      <div class="panel">
        <div class="sets"><span id="set-label"></span><span class="dots" id="dots"></span></div>
        <div class="counter">
          ${x.unit === 'sec' ? '<button type="button" data-act="hold-reset">처음부터</button>' : '<button type="button" data-act="minus">−1</button>'}
          <button type="button" class="ring" id="ring" data-act="${x.unit === 'sec' ? 'hold' : 'plus'}"><span><b id="count"></b><small id="count-sub"></small></span></button>
          <button type="button" data-act="finish">세트<br>완료</button>
        </div>
        ${x.unit === 'sec'
          ? '<button type="button" class="primary done-btn" id="go" data-act="hold"></button>'
          : '<button type="button" class="primary done-btn" id="go" data-act="auto"></button>'}
      </div>
      <div class="opts">
        ${stepper('목표 세트', 'sets', g.sets + '세트')}
        ${x.unit === 'sec' ? stepper('버티는 시간', 'sec', g.sec + '초') : stepper('목표 횟수', 'reps', g.reps + '회') + stepper('1회 속도', 'tempo', g.tempo + '초')}
        ${stepper('휴식 시간', 'rest', state.rest + '초')}
        <div class="opt"><span>소리</span><div class="stepper"><button type="button" data-act="sound">${state.sound ? '켜짐' : '꺼짐'}</button></div></div>
      </div>
      <button type="button" class="done-btn" id="done" data-act="done"></button>
      <button type="button" class="link" data-act="undo" id="undo">마지막 세트 취소</button>`;
    const v = $('video', view);
    if (v) loadVideo(v, src);
    if (model) mountViewer(id);
    update();
  }

  function update() {
    if (!cur) return;
    const x = EX[cur], g = target(cur), e = entry(cur);
    $('#set-label').textContent = e.sets.length >= g.sets ? `목표 ${g.sets}세트 달성 (${e.sets.length}세트)` : `${e.sets.length + 1}세트째 / ${g.sets}세트`;
    $('#dots').innerHTML = Array.from({ length: g.sets }, (_, i) => `<i class="${i < e.sets.length ? 'on' : ''}"></i>`).join('');
    let big, sub, p;
    if (x.unit === 'sec') {
      const left = hold ? Math.max(0, hold.endAt ? hold.endAt - Date.now() : hold.left) : g.sec * 1000;
      big = Math.ceil(left / 1000); sub = hold && hold.endAt ? '버티는 중' : '초 · 눌러서 시작';
      p = 100 - (left / (g.sec * 1000)) * 100;
      $('#go').textContent = hold && hold.endAt ? '⏸ 일시정지' : hold ? '▶ 이어서' : '▶ 버티기 시작';
    } else {
      const lead = auto && auto.lead();
      big = lead > 0 ? lead : reps;
      sub = lead > 0 ? '준비' : `/ ${g.reps}회${x.note ? ' · ' + x.note : ''}`;
      p = (reps / g.reps) * 100;
      $('#go').textContent = auto ? '⏸ 멈춤' : '▶ 자동 카운트';
    }
    $('#count').textContent = big;
    $('#count-sub').textContent = sub;
    $('#ring').style.setProperty('--p', Math.min(100, p));
    const done = $('#done');
    done.textContent = e.done ? '✓ 오늘 완료' : '오늘 완료 체크';
    done.classList.toggle('on', e.done);
    $('#undo').hidden = !e.sets.length;
  }

  function renderHistory() {
    const now = new Date();
    calMonth = calMonth || new Date(now.getFullYear(), now.getMonth(), 1);
    calDay = calDay || today();
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    const days = new Date(y, m + 1, 0).getDate();
    let streak = 0;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!state.log[keyOf(d)]) d.setDate(d.getDate() - 1);
    while (state.log[keyOf(d)]) { streak++; d.setDate(d.getDate() - 1); }
    const prefix = `${y}-${pad(m + 1)}-`;
    const monthDays = Object.keys(state.log).filter((k) => k.startsWith(prefix)).length;
    let cells = '';
    for (let i = 0; i < calMonth.getDay(); i++) cells += '<i></i>';
    for (let n = 1; n <= days; n++) {
      const k = prefix + pad(n);
      const cls = [state.log[k] ? (state.log[k].routine || doneCount(k) === IDS.length ? 'full' : 'has') : '', k === today() ? 'today' : '', k === calDay ? 'sel' : ''].join(' ');
      cells += `<button type="button" data-act="day" data-v="${k}" class="${cls}">${n}</button>`;
    }
    const list = IDS.filter((id) => (state.log[calDay] || {})[id]).map((id) => {
      const e = entry(id, calDay);
      const detail = e.sets.length ? `${e.sets.length}세트 (${e.sets.join(' · ')}${EX[id].unit === 'sec' ? '초' : '회'})` : '체크만';
      return `<p><b>${e.done ? '✓ ' : ''}${EX[id].name}</b><span>${detail}</span></p>`;
    }).join('');
    const [, sm, sd] = calDay.split('-').map(Number);
    const routine = (state.log[calDay] || {}).routine ? '<p><b>✓ 15분 루틴</b><span>한 달 프로그램</span></p>' : '';
    view.innerHTML = `<h1>운동 기록</h1><p class="sub">기록은 이 기기에만 저장돼요</p>
      <div class="stats"><div><b>${streak}</b><span>연속 일수</span></div><div><b>${monthDays}</b><span>${m + 1}월 운동일</span></div><div><b>${Object.keys(state.log).length}</b><span>전체 운동일</span></div></div>
      <div class="cal"><div class="cal-head"><button type="button" data-act="month" data-d="-1" aria-label="이전 달">‹</button><span>${y}년 ${m + 1}월</span><button type="button" data-act="month" data-d="1" aria-label="다음 달">›</button></div>
      <div class="grid">${[...'일월화수목금토'].map((w) => `<span>${w}</span>`).join('')}${cells}</div></div>
      <div class="day"><h2>${sm}월 ${sd}일</h2>${routine + list || '<p><span>기록이 없어요</span></p>'}</div>`;
  }

  function route() {
    const h = location.hash.slice(1);
    const next = EX[h] ? h : null;
    if (h !== 'routine') pauseRun();
    if (next !== cur) { stopRun(); reps = 0; }
    cur = next;
    if (!cur) dropViewer();
    const tab = h === 'history' ? 'history' : 'home';
    document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === tab));
    const full = !!cur || h === 'routine';
    $('#tabs').hidden = full;
    $('#tabs').style.display = full ? 'none' : '';
    if (cur) renderExercise(cur);
    else if (h === 'routine') renderRoutine();
    else if (tab === 'history') renderHistory();
    else renderHome();
  }

  // ---------- 세트·휴식 ----------
  function finishSet(amount) {
    const id = cur, g = target(id), e = entry(id);
    const value = amount || (EX[id].unit === 'sec' ? g.sec : reps || g.reps);
    const sets = e.sets.concat(value);
    const reached = sets.length === g.sets;
    write(id, { sets, done: e.done || sets.length >= g.sets });
    reps = 0;
    stopRun();
    beep(1320, 260);
    update();
    if (reached) {
      toast(doneCount() === IDS.length ? '오늘 운동 전부 완료! 🎉' : `${EX[id].name} 완료! 수고했어요`);
    } else {
      startRest(`다음: ${EX[id].name} ${sets.length + 1}세트`);
    }
  }

  function startRest(label) {
    rest = { endAt: Date.now() + state.rest * 1000, last: null };
    $('#rest-next').textContent = label;
    $('#rest').hidden = false;
    keepAwake(true);
    tickRest();
  }
  function endRest(sound) {
    rest = null;
    $('#rest').hidden = true;
    keepAwake(false);
    if (sound) beep(1320, 400);
  }
  function tickRest() {
    if (!rest) return;
    const left = Math.ceil((rest.endAt - Date.now()) / 1000);
    if (left <= 0) return endRest(true);
    $('#rest-time').textContent = left;
    if (left <= 3 && rest.last !== left) beep(660, 90);
    rest.last = left;
  }

  function startAuto() {
    const g = target(cur);
    const start = performance.now() + 3000;
    auto = { start, counted: 0, tempo: g.tempo * 1000, said: null, lead: () => Math.max(0, Math.ceil((start - performance.now()) / 1000)) };
    const v = $('video', view);
    if (v) { v.pause(); v.currentTime = 0; if (v.duration) v.playbackRate = v.duration / g.tempo; }
    if (viewer) followAuto();
    keepAwake(true);
  }

  // ---------- 매 프레임 ----------
  let lastDraw = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    tickRest();
    tickRun();
    if (!cur || now - lastDraw < 33) return;
    lastDraw = now;
    const x = EX[cur], g = target(cur);
    let t;
    if (auto) {
      const lead = auto.lead();
      if (lead > 0) {
        t = 0;
        if (auto.said !== lead) { auto.said = lead; beep(660, 90); update(); }
      } else {
        const phase = (performance.now() - auto.start) / auto.tempo;
        t = (1 - Math.cos((phase % 1) * Math.PI * 2)) / 2;
        const n = Math.floor(phase);
        if (auto.said !== 'go') { auto.said = 'go'; beep(990, 200); const v = $('video', view); if (v) v.play().catch(() => {}); update(); }
        if (n > auto.counted) {
          auto.counted = n; reps++; beep(880, 110);
          if (reps >= g.reps) { finishSet(reps); return; }
          update();
        }
      }
    } else {
      const phase = (now / 1000 / g.tempo) % 1;
      t = (1 - Math.cos(phase * Math.PI * 2)) / 2;
    }
    if (hold && hold.endAt) {
      const left = hold.endAt - Date.now();
      if (left <= 0) { finishSet(g.sec); return; }
      update();
    }
    const art = $('#art');
    if (art) art.innerHTML = figure(cur, t);
  }

  // ---------- 입력 ----------
  const LIMITS = { sets: [1, 10, 1], reps: [1, 100, 1], sec: [10, 300, 5], rest: [10, 300, 15], tempo: [1.5, 6, 0.5] };
  const ACT = {
    trainer: (el) => { state.trainer = el.dataset.v; save(); route(); },
    'hint-off': () => { state.hintOff = true; save(); renderHome(); },
    plus: () => { reps++; beep(880, 60); if (reps >= target(cur).reps) finishSet(reps); else update(); },
    minus: () => { reps = Math.max(0, reps - 1); update(); },
    finish: () => {
      // 플랭크를 중간에 끝내면 실제 버틴 시간을 남긴다
      if (!hold) return finishSet();
      const left = hold.endAt ? hold.endAt - Date.now() : hold.left;
      finishSet(Math.max(1, Math.round(target(cur).sec - left / 1000)));
    },
    auto: () => { if (auto) stopRun(); else startAuto(); update(); },
    hold: () => {
      const g = target(cur);
      if (hold && hold.endAt) { hold = { left: hold.endAt - Date.now(), endAt: 0 }; keepAwake(false); }
      else { hold = { left: 0, endAt: Date.now() + (hold ? hold.left : g.sec * 1000) }; keepAwake(true); beep(990, 200); }
      update();
    },
    'hold-reset': () => { stopRun(); update(); },
    step: (el) => {
      const k = el.dataset.k, [min, max, by] = LIMITS[k];
      const now = k === 'rest' ? state.rest : target(cur)[k];
      const v = Math.min(max, Math.max(min, now + by * Number(el.dataset.d)));
      if (k === 'rest') { state.rest = v; save(); } else setTarget(cur, k, v);
      if (k === 'sec' || k === 'tempo') stopRun();
      if (k === 'tempo' && viewer) viewer.setTempo(v);
      $(`[data-out="${k}"]`).textContent = v + (k === 'sets' ? '세트' : k === 'reps' ? '회' : '초');
      update();
    },
    sound: (el) => { state.sound = !state.sound; save(); el.textContent = state.sound ? '켜짐' : '꺼짐'; unlockAudio(); beep(); },
    done: () => { const e = entry(cur); write(cur, { done: !e.done }); update(); },
    undo: () => {
      const e = entry(cur);
      const sets = e.sets.slice(0, -1);
      write(cur, { sets, done: sets.length >= target(cur).sets });
      update();
    },
    'r-go': () => { if (run.endAt) { pauseRun(); updateRun(); } else playRun(); },
    'r-skip': () => nextPhase(true),
    'r-reset': () => { pauseRun(); run = newRun(); renderRoutine(); },
    // 지우기 전에 한 번 더 누르게 한다
    'program-reset': (el) => {
      if (!program().over && !el.dataset.sure) { el.dataset.sure = '1'; el.textContent = '한 번 더 누르면 1일째부터 다시 시작해요'; return; }
      delete state.program; run = null; save(); renderHome();
    },
    'rest-add': () => { if (rest) { rest.endAt += 15000; tickRest(); } },
    'rest-skip': () => endRest(false),
    month: (el) => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + Number(el.dataset.d), 1); renderHistory(); },
    day: (el) => { calDay = el.dataset.v; renderHistory(); },
  };
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    unlockAudio();
    ACT[el.dataset.act](el);
  });
  addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

  let shownDay = today();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') { pauseRun(); return; }
    updateRun();
    if (shownDay !== today()) { shownDay = today(); calDay = null; calMonth = null; route(); }
    if (rest || auto || (hold && hold.endAt)) keepAwake(true);
    // 화면이 꺼진 동안 자동 카운트는 이어 세지 않는다
    if (auto) { stopRun(); update(); }
    const v = $('video', view);
    if (v) v.play().catch(() => {});
  });

  route();
  requestAnimationFrame(frame);
  // 첫 화면이 뜬 뒤 3D를 미리 준비해 두면 동작을 눌렀을 때 바로 열린다
  setTimeout(() => {
    const url = modelFor('pushup');
    if (url && !cur) import('./viewer3d.js').then((m) => m.preload(url, state.trainer)).catch(() => {});
  }, 600);
  if ('serviceWorker' in navigator && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
