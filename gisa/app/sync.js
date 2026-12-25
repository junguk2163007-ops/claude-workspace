// 기록 동기화: claude.ai 계정의 개인 저장소(db의 data/users/<내 id>/save)에 기록을 올리고 내려받는다.
//  - 이 계정으로 로그인해서 연 모든 기기(아이폰·맥)가 같은 기록을 이어 쓴다. 다른 사람과는 섞이지 않는다.
//  - 그냥 파일로 열었거나(window.claude 없음) 로그인이 안 돼 있으면 쓸 수 없고, 기록은 이 브라우저에만 저장된다.
//  - 올리기 전에 항상 서버 기록을 읽어 와 합친다(P.merge). 그래서 한 기기가 다른 기기 기록을 덮어쓰지 않는다.
(function (G) {
  'use strict';
  const P = G.progress;
  const DEBOUNCE_MS = 3000;
  const MAX_JSON = 220000; // 문서 한도(256 KiB) 아래로 유지

  let hooks = null; // { getState(), apply(merged, info), onStatus() }
  let ref = null;
  let timer = null;
  let chain = Promise.resolve(); // 동시에 두 번 돌지 않게 한 줄로 세움
  const status = { state: 'starting', at: 0, message: '' };
  // starting | unavailable | syncing | ok | readonly | error | off

  function set(state, message) {
    status.state = state;
    status.message = message || '';
    if (state === 'ok') status.at = Date.now();
    if (hooks && hooks.onStatus) hooks.onStatus(status);
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function withRetry(fn) {
    try {
      return await fn();
    } catch (e) {
      if (e && e.code === 'unavailable') {
        await wait(400 + Math.random() * 600);
        return fn();
      }
      throw e;
    }
  }

  function encode(state) {
    let json = P.canon(P.syncView(state));
    if (json.length > MAX_JSON) {
      const slim = P.syncView(state);
      slim.history = slim.history.slice(-150);
      json = P.canon(slim);
    }
    return json;
  }

  let lastSeen = ''; // 마지막으로 본 계정 기록(같으면 다시 합치지 않음)
  function enabled() {
    const st = hooks && hooks.getState();
    return !!st && st.settings.syncOn !== false;
  }

  // 한 번의 동기화: 서버 읽기 → 합치기 → (바뀌었으면) 이 기기 적용 → (서버와 다르면) 올리기
  async function runOnce() {
    if (!ref || !enabled()) return;
    set('syncing');
    try {
      const snap = await withRetry(() => ref.get());
      const local = hooks.getState();
      let remote = null;
      let remoteJson = '';
      if (snap.exists) {
        const body = snap.data() || {};
        remoteJson = typeof body.json === 'string' ? body.json : '';
        lastSeen = remoteJson;
        try {
          remote = P.normalize(JSON.parse(remoteJson));
        } catch (e) {
          remote = null; // 깨진 서버 기록은 이 기기 기록으로 덮어쓴다
        }
      }
      const merged = remote ? P.merge(local, remote) : local;
      const localJson = P.canon(P.syncView(local));
      const mergedJson = P.canon(P.syncView(merged));
      const changedHere = mergedJson !== localJson;
      if (changedHere) hooks.apply(merged, { hadLocal: local.total.n > 0, hadRemote: !!remote });
      const out = changedHere ? merged : local;
      const outJson = encode(out);
      if (!remote || outJson !== remoteJson) {
        lastSeen = outJson;
        await withRetry(() => ref.set({ json: outJson, t: Date.now() }));
      }
      set('ok');
    } catch (e) {
      const code = (e && e.code) || '';
      if (code === 'invalid_argument') set('readonly', '이 계정은 기록을 저장할 권한이 없어(보기 전용으로 열었을 수 있어).');
      else if (code === 'quota_exceeded') set('error', '저장 공간이 가득 찼어.');
      else if (code === 'revoked') set('error', '접근 권한이 바뀌었어. 페이지를 새로 열어 줘.');
      else set('error', '서버와 연결이 잠깐 끊겼어. 기록은 이 기기에 저장돼 있어.');
    }
  }

  function syncNow() {
    chain = chain.then(runOnce, runOnce);
    return chain;
  }

  // 받기 전용: 다른 기기가 바꾼 것을 켜 둔 화면에도 반영한다. 올리지는 않아서 기기끼리 서로 되쓰는 일이 없다
  async function pullOnce() {
    if (!ref || !enabled()) return;
    try {
      const snap = await ref.get();
      const body = snap && snap.exists ? snap.data() || {} : {};
      const json = typeof body.json === 'string' ? body.json : '';
      if (!json || json === lastSeen) return;
      const remote = P.normalize(JSON.parse(json));
      const local = hooks.getState();
      const merged = P.merge(local, remote);
      lastSeen = json;
      if (P.canon(P.syncView(merged)) !== P.canon(P.syncView(local))) hooks.apply(merged, { background: true });
    } catch (e) {
      /* 다음에 다시 */
    }
  }
  function pull() {
    chain = chain.then(pullOnce, pullOnce);
    return chain;
  }
  let pullTimer = null;
  function watchRemote() {
    if (typeof ref.onSnapshot === 'function') {
      try {
        ref.onSnapshot(
          (snap) => {
            const body = snap && snap.exists ? snap.data() || {} : {};
            if (!body.json || body.json === lastSeen) return;
            clearTimeout(pullTimer);
            pullTimer = setTimeout(pull, 800);
          },
          () => {}
        );
      } catch (e) {
        /* 실시간 알림을 못 쓰면 아래 방법으로 */
      }
    }
    // 알림이 늦거나 없는 환경 대비: 창을 누를 때와 켜 둔 동안 45초마다
    window.addEventListener('focus', pull);
    setInterval(() => {
      if (!document.hidden) pull();
    }, 45000);
  }

  // 기록이 바뀔 때마다 부르면, 잠깐 모았다가 한 번만 동기화한다
  function schedule() {
    if (!ref || !enabled()) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, DEBOUNCE_MS);
  }

  let dbHandle = null;
  let userId = null;
  let owner = null; // 이 앱(링크)을 만든 계정으로 열었나: true 주인 / false 링크로 들어온 다른 계정 / null 모름
  const diag = { db: false, user: false, id: false, err: '' }; // 설정 화면에서 어디까지 연결됐는지 보여 주려고
  // 계정과 상관없이 공유되는 문서(예: 'watch/live'). 못 쓰는 환경이면 null
  // 구경 전용 연결: 내 기록 동기화(init)와 따로 db 와 "주인 여부"를 알아내서, 동기화가 느리거나 실패해도 공유 화면은 읽을 수 있게 한다
  let watchDb = null;
  let vOwner = null;
  const docAt = (path) => {
    const d = dbHandle || watchDb;
    return d ? d.doc(path) : null;
  };
  async function watchBoot() {
    try {
      if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return;
      const race = (p, ms) => Promise.race([Promise.resolve(p), new Promise((r) => setTimeout(() => r(undefined), ms))]);
      const db = await race(window.claude.use('db'), 8000);
      diag.wdb = !!db;
      if (!db) return;
      watchDb = db;
      const user = await race(window.claude.use('user'), 8000);
      if (user === undefined) return; // 시간 안에 못 알아냄: 주인 여부 모름
      vOwner = user && typeof user.isOwner === 'function' ? !!(await race(user.isOwner(), 5000)) : user ? null : false;
    } catch (e) {
      diag.err = String((e && (e.code || e.message)) || e).slice(0, 60);
    }
  }
  // 이 사용자만 보는 작은 문서(예: 보던 화면). 못 쓰는 환경이면 null
  const userDoc = (name) => (dbHandle && userId ? dbHandle.doc('data/users/' + userId + '/' + name) : null);

  // 앱이 뜨기 전에 개인 문서 하나를 빨리 읽어 본다(오래 걸리면 ms 뒤에 포기하고 null)
  async function peek(name, ms) {
    try {
      if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return null;
      const work = (async () => {
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        if (!db || !user) return null;
        const id = await user.id();
        if (!id) return null;
        const snap = await db.doc('data/users/' + id + '/' + name).get();
        return snap && snap.exists ? snap.data() : null;
      })();
      return await Promise.race([work, new Promise((r) => setTimeout(() => r(null), ms))]);
    } catch (e) {
      return null;
    }
  }

  // 공유 문서 하나를 읽는다(예: 매일 올라오는 뉴스 'news/2026-11-28'). 못 읽는 환경이면 null
  async function readDoc(path, ms) {
    try {
      if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return null;
      const work = (async () => {
        const db = await window.claude.use('db');
        if (!db) return null;
        const snap = await db.doc(path).get();
        return snap && snap.exists ? snap.data() : null;
      })();
      return await Promise.race([work, new Promise((r) => setTimeout(() => r(null), ms || 3000))]);
    } catch (e) {
      return null;
    }
  }

  async function init(h) {
    hooks = h;
    try {
      if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return set('unavailable');
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      diag.db = !!db;
      diag.user = !!user;
      if (!db) return set('unavailable');
      dbHandle = db; // 내 계정 정보가 없어도(링크로 들어온 다른 계정) 공유 화면은 읽을 수 있게 먼저 잡아 둔다
      try {
        // user 가 없으면(링크로 들어온 계정 등) 문서 설명대로 "주인이 아님"으로 본다
        owner = user ? (typeof user.isOwner === 'function' ? !!(await user.isOwner()) : null) : false;
      } catch (e) {
        owner = null;
      }
      const id = user ? await user.id() : null;
      diag.id = !!id;
      if (!id) return set('unavailable');
      ref = db.doc('data/users/' + id + '/save');
      userId = id;
    } catch (e) {
      diag.err = String((e && (e.code || e.message)) || e).slice(0, 60);
      return set('unavailable');
    }
    if (!enabled()) {
      set('off');
    } else {
      await syncNow();
    }
    watchRemote(); // 켜 둔 채로도 다른 기기에서 바꾼 것을 받아 옴
    // 다른 기기에서 쓰다 돌아왔을 때 최신 기록을 받아 온다
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && enabled()) syncNow();
      else if (document.visibilityState === 'hidden' && timer) {
        clearTimeout(timer);
        syncNow(); // 탭을 떠나기 전에 밀린 기록을 올린다
      }
    });
  }

  // 설정에서 켜고 끌 때
  function setEnabled(on) {
    if (!ref) return;
    if (on) syncNow();
    else set('off');
  }

  G.sync = { userDoc, docAt, isOwner: () => owner === true || (owner === null && vOwner === true), notOwner: () => owner === false || (owner === null && vOwner === false), watchBoot, diag: () => diag, peek, readDoc, init, schedule, syncNow, setEnabled, status: () => status, available: () => !!ref };
})(globalThis.GISA);
