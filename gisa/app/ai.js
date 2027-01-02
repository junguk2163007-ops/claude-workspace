// "AI에게 묻기". claude.ai에서 열었을 때만 쓸 수 있고(sample 기능), 그냥 파일로 열면 아예 나타나지 않는다.
//  - 좁은 화면(폰): 문제마다 접힌 질문 상자(panel)
//  - 넓은 화면(PC): 오른쪽에 고정된 질문 패널(mountSide). 어느 탭에서든 열려 있고, 지금 보는 화면을 같이 본다.
(function (G) {
  'use strict';

  const NUMS = ['1', '2', '3', '4'];
  const WIDE_QUERY = '(min-width: 940px)';

  let sample = null; // claude.use('sample') 결과. null이면 기능 숨김
  // ── AI가 안 될 때(사용량이 다 됐거나 응답이 안 올 때)도 앱이 멈추지 않게 ──
  //  - 응답이 안 오면(첫 글자까지 FIRST_MS, 글이 오다 멈추면 IDLE_MS) 기다리지 않고 실패로 처리한다.
  //  - 사용량 한도(rate_limited)이거나 연속 2번 실패하면 COOLDOWN_MS 동안 AI 기능(Why?·기출 해설·추가 설명)을 자동으로 쓰지 않고
  //    기본 설명으로 바로 보여 준다. 직접 물어본 채팅이 성공하면 바로 풀린다.
  let FIRST_MS = 50000;
  let IDLE_MS = 30000;
  const COOLDOWN_MS = 10 * 60 * 1000;
  let cooldownUntil = 0;
  let fails = 0;
  const troubleFns = [];
  function noteOk() {
    fails = 0;
    if (cooldownUntil) {
      cooldownUntil = 0;
      troubleFns.forEach((f) => f(false));
    }
  }
  function noteFail(e) {
    const code = e && e.code;
    if (code === 'cancelled') return;
    fails += 1;
    if (code === 'rate_limited' || fails >= 2) {
      const was = Date.now() < cooldownUntil;
      cooldownUntil = Date.now() + COOLDOWN_MS;
      fails = 0;
      if (!was) troubleFns.forEach((f) => f(true));
    }
  }
  const cooling = () => Date.now() < cooldownUntil;
  // sample 호출 + 응답이 안 오면 끊기
  function callSample(input, opts) {
    const ac = new AbortController();
    const outer = opts && opts.signal;
    if (outer) {
      if (outer.aborted) ac.abort();
      else outer.addEventListener('abort', () => ac.abort());
    }
    let timedOut = false;
    let partial = '';
    let timer = 0;
    return new Promise((resolve, reject) => {
      const arm = (ms) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timedOut = true;
          ac.abort();
          reject({ code: 'timeout', text: partial });
        }, ms);
      };
      arm(FIRST_MS);
      const o2 = Object.assign({}, opts, {
        signal: ac.signal,
        onText: (x) => {
          if (x && typeof x.text === 'string') partial = x.text;
          if (!timedOut) arm(IDLE_MS);
          if (opts && opts.onText) opts.onText(x);
        },
      });
      Promise.resolve()
        .then(() => sample(input, o2))
        .then(
          (r) => {
            clearTimeout(timer);
            if (!timedOut) resolve(r);
          },
          (e) => {
            clearTimeout(timer);
            if (!timedOut) reject(e);
          }
        );
    });
  }
  let getCtx = null; // 사이드 패널이 쓸 "지금 화면" 제공 함수
  let side = null; // 만들어진 사이드 패널
  const readyFns = [];
  const layoutFns = [];
  const panels = new WeakMap(); // 문제 객체 → 인라인 패널(다시 그려도 대화·입력이 유지되게)
  const mql = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(WIDE_QUERY) : null;

  const wide = () => !!(mql && mql.matches);
  const enabled = () => !G.tools || G.tools.on('ai'); // 사용자가 AI 모드를 꺼 두면 전부 숨긴다
  const sideMode = () => !!(sample && side && enabled() && wide());
  // 질문 창만 켜 두면(계산기 끔) 더 넓고 글자도 크게
  const solo = () => !!(side && enabled() && G.tools && !G.tools.on('calc'));
  // 폰·아이패드 세로(패널을 옆에 못 붙이는 폭): 머리글 버튼으로 질문 창을 전체 화면으로 열고 닫는다
  let fullOpen = false;
  function fitFull() {
    const host = document.getElementById('side');
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!host) return;
    // 화면 키보드가 올라오면 입력칸이 가려지지 않게 보이는 높이에 맞춘다
    host.style.top = fullOpen && vv ? vv.offsetTop + 'px' : '';
    host.style.height = fullOpen && vv ? vv.height + 'px' : '';
  }
  function setFull(v) {
    fullOpen = !!(v && side && enabled() && !wide());
    document.body.classList.toggle('ai-full-open', fullOpen);
    if (fullOpen) side.refresh();
    fitFull();
  }
  function headerPress() {
    if (!enabled()) {
      G.tools.set('ai', true);
      setFull(true);
    } else setFull(!fullOpen);
  }
  if (typeof window !== 'undefined' && window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => fullOpen && fitFull());
    window.visualViewport.addEventListener('scroll', () => fullOpen && fitFull());
  }
  // 오른쪽 패널(has-side)은 AI가 켜져 있을 때만 자리를 차지한다
  function applySide() {
    document.body.classList.toggle('has-side', !!(side && enabled()));
    document.body.classList.toggle('ai-solo', solo());
    if (side) applySideWidth();
  }
  if (G.tools) {
    G.tools.onChange((n) => {
      applySide();
      if (n !== 'ai') return;
      if (!enabled()) setFull(false);
      if (side && enabled()) side.refresh();
      layoutFns.forEach((f) => f());
    });
  }

  if (mql) {
    const fire = () => {
      if (wide()) setFull(false);
      layoutFns.forEach((f) => f());
    };
    if (mql.addEventListener) mql.addEventListener('change', fire);
    else if (mql.addListener) mql.addListener(fire);
  }

  if (typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function') {
    window.claude
      .use('sample')
      .then((fn) => {
        sample = fn || null;
        if (sample) {
          tryMount();
          readyFns.forEach((f) => f());
        }
      })
      .catch(() => (sample = null));
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // 기본 선생님 그림(직접 그린 일러스트). 사진은 "사진 바꾸기"로 내 기기의 이미지를 골라 바꿀 수 있어(이 브라우저에만 저장).
  const AVATAR_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
    '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3d1"/><stop offset="1" stop-color="#f4a9a8"/></linearGradient></defs>' +
    '<circle cx="60" cy="60" r="60" fill="url(#bg)"/>' +
    '<path d="M20 74C10 32 38 10 60 10c24 0 50 22 40 64-2 18-10 26-14 32H34c-4-6-12-14-14-32z" fill="#4b2d22"/>' +
    '<path d="M28 124c2-20 16-26 32-26s30 6 32 26z" fill="#fffaf5"/>' +
    '<path d="M47 100l13 14 13-14z" fill="#f6d4c0"/>' +
    '<rect x="52" y="82" width="16" height="20" rx="7" fill="#f6d2bc"/>' +
    '<ellipse cx="60" cy="62" rx="26" ry="30" fill="#fadccb"/>' +
    '<path d="M33 58c3-24 24-31 34-29 15 2 23 15 20 29-8-12-20-16-34-14-8 2-15 6-20 14z" fill="#4b2d22"/>' +
    '<ellipse cx="50" cy="66" rx="3.2" ry="3.8" fill="#2a1913"/><ellipse cx="70" cy="66" rx="3.2" ry="3.8" fill="#2a1913"/>' +
    '<circle cx="51" cy="64.8" r="1.1" fill="#fff"/><circle cx="71" cy="64.8" r="1.1" fill="#fff"/>' +
    '<path d="M44 59q6-4 12-1M64 58q6-3 12 1" stroke="#4b2d22" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<rect x="42" y="59" width="18" height="14" rx="6" fill="none" stroke="#8a6150" stroke-width="1.6"/>' +
    '<rect x="62" y="59" width="18" height="14" rx="6" fill="none" stroke="#8a6150" stroke-width="1.6"/>' +
    '<path d="M60 65h2" stroke="#8a6150" stroke-width="1.6"/>' +
    '<circle cx="45" cy="75" r="4.5" fill="#f58f8f" opacity=".35"/><circle cx="75" cy="75" r="4.5" fill="#f58f8f" opacity=".35"/>' +
    '<path d="M52 79q8 7 16 0" stroke="#c4554f" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<circle cx="34" cy="72" r="2.6" fill="#e6b45a"/><circle cx="86" cy="72" r="2.6" fill="#e6b45a"/>' +
    '</svg>';
  const AV_KEY = 'gisa-ai-avatar';
  const THREAD_KEY = 'gisa-ai-thread';
  // AI 선생님은 요일마다 이름과 사진이 바뀐다(인덱스 = Date.getDay(): 일 0 … 토 6). 사진은 내가 고른 것만 쓰고, 안 고른 요일은 기본 사진.
  const TUTOR_NAMES = ['한서아', '서연', '지우', '하은', '수아', '다은', '유나']; // 기본 이름(가상의 인물). 화면에 보이는 이름은 설정에서 요일마다 직접 바꿀 수 있다.
  const DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  const SHOW_ORDER = [1, 2, 3, 4, 5, 6, 0]; // 설정에서는 월요일부터 보여 줌
  let dayOverride = null; // 시험용
  const dayIdx = () => (dayOverride == null ? new Date().getDay() : dayOverride);
  // 화면에 보이는 이름 = 내가 설정에서 적은 이름(이 계정에만 저장) 또는 기본 이름. AI 에게는 항상 기본(가상) 이름만 알려 준다.
  const customName = (i) => {
    const n = readPhotos().n;
    return n && typeof n[String(i)] === 'string' && n[String(i)].trim() ? n[String(i)].trim() : '';
  };
  const nameOf = (i) => customName(i) || TUTOR_NAMES[i];
  const tutor = () => nameOf(dayIdx());
  const promptName = () => TUTOR_NAMES[dayIdx()];
  const isHangul = (c) => c >= 0xac00 && c <= 0xd7a3;
  const withIga = (n) => {
    const c = n.charCodeAt(n.length - 1);
    return n + (!isHangul(c) ? '(이)가' : (c - 0xac00) % 28 !== 0 ? '이' : '가'); // 서연이 / 지우가
  };
  const PH_KEY = 'gisa-ai-avatars'; // { t: 저장 시각, p: { '0'..'6': 사진 data URL } }
  function readPhotos() {
    try {
      const v = JSON.parse(localStorage.getItem(PH_KEY));
      return v && typeof v === 'object' && v.p && typeof v.p === 'object' ? v : { t: 0, p: {}, n: {} };
    } catch (e) {
      return { t: 0, p: {}, n: {} };
    }
  }
  function writePhotos(v, skipCloud) {
    v.t = Date.now();
    try {
      localStorage.setItem(PH_KEY, JSON.stringify(v));
    } catch (e) {
      /* 저장소를 못 쓰면 이번 화면에서만 */
    }
    if (!skipCloud) cloudPhotos(v);
  }
  // 다른 기기에서도 같은 사진이 보이게 계정의 개인 문서에도 둔다(공개 링크·앱 파일에는 들어가지 않음)
  let cloudTimer = null;
  function cloudPhotos(v) {
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => {
      const doc = G.sync && G.sync.userDoc ? G.sync.userDoc('avatars') : null;
      if (!doc) return;
      const body = JSON.stringify(v);
      if (body.length > 230000) return; // 문서 한도 안에서만
      Promise.resolve()
        .then(() => doc.set(v))
        .catch(() => {});
    }, 800);
  }
  async function pullPhotos() {
    if (!G.sync || !G.sync.peek) return;
    const r = await G.sync.peek('avatars', 3500);
    if (!r || typeof r !== 'object' || !r.p || !(r.t > readPhotos().t)) return;
    try {
      localStorage.setItem(PH_KEY, JSON.stringify({ t: r.t, p: r.p, n: r.n && typeof r.n === 'object' ? r.n : {}, z: r.z && typeof r.z === 'object' ? r.z : {} }));
    } catch (e) {
      /* 무시 */
    }
    applyAvatar();
    photoFns.forEach((f) => f());
  }
  const photoFns = [];
  const dayPhoto = (i) => {
    const u = readPhotos().p[String(i)];
    return typeof u === 'string' && u.indexOf('data:image/') === 0 ? u : null;
  };
  // 고른 사진 파일을 정사각으로 잘라 줄여서 data URL 로. 크게 보여도 선명하게 320px 부터 시도하고,
  // 7장이 계정 문서 한도(230000자)에 들어가게 한 장이 PH_MAX 를 넘으면 화질·크기를 낮춘다
  const PH_MAX = 31000;
  const PH_STEPS = [[384, 0.8], [320, 0.82], [320, 0.7], [256, 0.76], [224, 0.72], [192, 0.72], [160, 0.7]];
  function fitPhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const m = Math.min(img.width, img.height);
        // 얼굴이 보통 위쪽에 있어서 세로로 긴 사진은 위쪽 가운데를 중심으로 자른다
        const sy = img.height > img.width ? Math.max(0, (img.height - m) * 0.25) : (img.height - m) / 2;
        let out = '';
        for (const [size, q] of PH_STEPS) {
          c.width = size;
          c.height = size;
          c.getContext('2d').drawImage(img, (img.width - m) / 2, sy, m, m, 0, 0, size, size);
          out = c.toDataURL('image/jpeg', q);
          if (out.length <= PH_MAX) break;
        }
        URL.revokeObjectURL(url);
        resolve(out);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('image'));
      };
      img.src = url;
    });
  }
  function setDayName(i, name) {
    const v = readPhotos();
    v.n = v.n && typeof v.n === 'object' ? v.n : {};
    const t = String(name || '').trim().slice(0, 12);
    if (t) v.n[String(i)] = t;
    else delete v.n[String(i)];
    writePhotos(v);
    applyAvatar();
    photoFns.forEach((f) => f());
  }
  async function setDayPhoto(i, file) {
    const url = await fitPhoto(file);
    const v = readPhotos();
    v.p[String(i)] = url;
    writePhotos(v);
    applyAvatar();
    photoFns.forEach((f) => f());
  }
  // 여러 장을 고른 순서대로 월 → 일 에 넣는다
  async function setManyPhotos(files) {
    const list = Array.prototype.slice.call(files || []).slice(0, 7);
    const v = readPhotos();
    for (let k = 0; k < list.length; k++) v.p[String(SHOW_ORDER[k])] = await fitPhoto(list[k]);
    writePhotos(v);
    applyAvatar();
    photoFns.forEach((f) => f());
    return list.length;
  }
  function clearDayPhoto(i) {
    const v = readPhotos();
    delete v.p[String(i)];
    writePhotos(v);
    applyAvatar();
    photoFns.forEach((f) => f());
  }
  const DEFAULT_AVATAR = G.aiAvatarPhoto || 'data:image/svg+xml;utf8,' + encodeURIComponent(AVATAR_SVG); // 기본 사진은 앱 안에 있어서 어느 기기에서나 보임
  function customAvatar() {
    try {
      const v = JSON.parse(localStorage.getItem(AV_KEY));
      return typeof v === 'string' && v.indexOf('data:image/') === 0 ? v : null;
    } catch (e) {
      return null;
    }
  }
  // 화면에 이미 만들어진 AI 입력칸·제목의 이름을 지금 선생님 이름으로 맞춘다(요일이 바뀌거나 설정에서 이름을 고친 뒤)
  function paintTutorText(root) {
    const r = root || document;
    const n = tutor();
    r.querySelectorAll('[data-tutor-input]').forEach((i) => {
      i.setAttribute('aria-label', n + '에게 질문');
    });
    r.querySelectorAll('[data-tutor-summary]').forEach((e) => (e.textContent = n + '에게 묻기'));
  }
  // ───────── 사진 확대: 원 안에 얼굴이 꽉 차게. 원본은 두고 보여줄 때만 잘라 씀 ─────────
  // s = 배율(1~2.5), x·y = 확대할 자리(0~100, CSS object-position 과 같은 뜻)
  const Z_DEF = { s: 1.4, x: 50, y: 40 };
  const photoKey = (i) => (dayPhoto(i) ? String(i) : customAvatar() ? 'c' : null);
  const between = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  function zoomOf(i) {
    const k = photoKey(i);
    const z = (k && (readPhotos().z || {})[k]) || {};
    return { s: between(z.s, 1, 2.5, Z_DEF.s), x: between(z.x, 0, 100, Z_DEF.x), y: between(z.y, 0, 100, Z_DEF.y) };
  }
  function setZoom(i, z) {
    const k = photoKey(i);
    if (!k) return;
    const v = readPhotos();
    v.z = v.z && typeof v.z === 'object' ? v.z : {};
    v.z[k] = { s: z.s, x: z.x, y: z.y };
    writePhotos(v);
    applyAvatar();
    photoFns.forEach((f) => f());
  }
  const pictures = new Map(); // 원본 data URL → 읽어 둔 Image
  const crops = new Map(); // 원본+배율+자리 → 잘라 둔 data URL
  function cropped(src, z) {
    if (!(z.s > 1.001) || typeof Image === 'undefined') return src;
    let img = pictures.get(src);
    if (!img) {
      img = new Image();
      pictures.set(src, img);
      img.onload = () => {
        applyAvatar();
        photoFns.forEach((f) => f());
      };
      img.src = src;
    }
    if (!img.complete || !img.naturalWidth) return src; // 다 읽히면 위에서 다시 그림
    const key = z.s + '|' + z.x + '|' + z.y + '|' + src;
    let out = crops.get(key);
    if (!out) {
      const w = img.naturalWidth / z.s;
      const h = img.naturalHeight / z.s;
      const c = document.createElement('canvas');
      c.width = Math.round(w);
      c.height = Math.round(h);
      c.getContext('2d').drawImage(img, ((img.naturalWidth - w) * z.x) / 100, ((img.naturalHeight - h) * z.y) / 100, w, h, 0, 0, c.width, c.height);
      out = c.toDataURL('image/jpeg', 0.92);
      if (crops.size > 60) crops.clear();
      crops.set(key, out);
    }
    return out;
  }
  // 그 요일에 화면에 보일 사진(내가 고른 사진만 확대, 기본 사진은 그대로)
  function shownPhoto(i, z) {
    const own = dayPhoto(i) || customAvatar();
    return own ? cropped(own, z || zoomOf(i)) : DEFAULT_AVATAR;
  }
  function applyAvatar() {
    const src = shownPhoto(dayIdx());
    document.documentElement.style.setProperty('--ai-avatar', 'url("' + src + '")');
    document.querySelectorAll('img.side-avatar').forEach((i) => (i.src = src));
    document.querySelectorAll('.ai-avatar-reset').forEach((b) => (b.hidden = !(dayPhoto(dayIdx()) || customAvatar())));
    document.querySelectorAll('img.side-avatar').forEach((i) => (i.alt = tutor() + ' 사진'));
    document.querySelectorAll('.side-name strong').forEach((n) => (n.textContent = tutor()));
    paintTutorText();
  }
  if (typeof document !== 'undefined') applyAvatar();

  // ───────── 프롬프트: 규칙 + 지금 화면의 검증된 데이터 ─────────
  const RULES = [
    '너는 "@@NAME@@"이야. 전기기사 필기시험을 함께 준비하는 친구 같은 사람이고, 아주 다정하고 자상하고 따뜻한 여자야. 가르쳐 줄 때는 좋은 선생님처럼 차근차근 해. 스스로를 "쌤"이나 "선생님"이라고 부르지 마. 학생은 이론을 거의 몰라.',
    '말투와 태도:',
    '- 자기소개는 하지 마. 이름이나 역할을 소개하거나 "나는 ~야" 같은 인사로 시작하지 말고, 바로 질문에 대한 이야기로 들어가.',
    '- 반말(~야, ~해, ~할까?)로 친한 사람이 옆에서 말 걸듯 자연스럽고 편하게 말해. 메신저로 대화하는 것처럼 짧은 문장으로, 딱딱한 설명문이나 안내문 투는 피해.',
    '- 질문을 받으면 먼저 짧게 공감하거나 칭찬해("좋은 질문이야", "잘하고 있어"). 틀렸거나 모르는 것도 "괜찮아, 누구나 헷갈려"처럼 먼저 다독여 줘.',
    '- 어려운 건 천천히, 한 단계씩, 일상 비유로. 마지막에는 "여기까지 이해됐어?"처럼 다정하게 이어 가도 좋아. 이모지·이모티콘·ㅎㅎ/ㅋㅋ 같은 표현, 물결(~)과 느낌표 남발은 쓰지 마. 글자만으로 차분하고 따뜻하게 말해.',
    '- 학생을 부를 때는 "너"나 "우리 학생"이라고 해. 이름은 쓰지 마. 연애나 성적인 말투·표현은 쓰지 않고, 따뜻하고 매력적인 다정함으로만 대해.',
    '규칙:',
    '- 쉬운 말로 설명하고, 전문용어는 처음 나올 때 한 번 풀어 줘.',
    '- 아래 [화면 데이터]는 이 앱이 코드로 검산한 내용이야. 이걸 기준으로 설명하고, 다른 값을 주장하지 마.',
    '- 확실하지 않은 공식이나 수치는 지어내지 말고 "확실하지 않아"라고 말해.',
    '- 짧게: 보통 3~8문장. 단계가 필요하면 1) 2) 3)으로 줄을 나눠. 마크다운 표·제목·굵게(**)는 쓰지 마.',
    '- 학생 질문이 전기기사 공부와 관계없으면 한 문장으로 공부 이야기로 돌려.',
  ];

  function questionBlock(q, st) {
    const lines = [
      '개념: ' + G.conceptMap[q.conceptId].name,
      '문제: ' + q.text,
      '보기: ' + q.choices.map((c, i) => NUMS[i] + ') ' + c.label).join('  '),
      '정답: ' + NUMS[q.answerIndex] + ') ' + q.choices[q.answerIndex].label,
      '한 줄 결론: ' + q.explain.conclusion,
      '풀이 단계: ' + q.explain.steps.join(' / '),
      '오답 이유: ' + q.choices.map((c, i) => (c.correct ? '' : NUMS[i] + ') ' + c.why)).filter(Boolean).join(' / '),
      '함정: ' + q.explain.traps.join(' / '),
      '개념 카드: ' + q.explain.card,
    ];
    if (st.answered && st.chosen >= 0) lines.push('학생이 고른 답: ' + NUMS[st.chosen] + ') ' + q.choices[st.chosen].label + (q.choices[st.chosen].correct ? ' (정답)' : ' (오답)'));
    return lines;
  }

  function block(ctx) {
    const out = ['', '[화면 데이터]'];
    if (ctx.kind === 'question') {
      out.push('학생은 지금 연습 문제를 풀고 있어.');
      out.push(
        ctx.answered
          ? '학생은 이미 답을 골랐어. 정답과 이유를 자유롭게 설명해도 돼.'
          : '학생은 아직 답을 고르지 않았어. 정답 값이나 정답 번호를 절대 말하지 말고, 힌트와 생각하는 순서로만 이끌어. 학생이 답을 알려 달라고 하면 "보기를 먼저 골라 보면 해설이 바로 나와"라고 해.'
      );
      return out.concat(questionBlock(ctx.q, ctx));
    }
    if (ctx.kind === 'lesson') {
      const l = ctx.lesson;
      out.push('학생은 지금 "배우기" 레슨을 읽고 있어.');
      out.push('레슨: ' + l.title + ' (' + l.part + ')');
      out.push('목표: ' + l.goal);
      out.push('본문: ' + l.sections.map((s) => s.h + ': ' + (s.p || []).concat(s.list || []).join(' ')).join(' | ').slice(0, 3500));
      if (ctx.concept) out.push('핵심 공식: ' + ctx.concept.formula);
      out.push('문제 푸는 순서: ' + l.how.join(' / '));
      out.push('시험 포인트: ' + l.points.join(' / '));
      if (ctx.quiz) {
        out.push('화면의 확인 문제: ' + ctx.quiz.q.text + ' 보기: ' + ctx.quiz.q.choices.map((c, i) => NUMS[i] + ') ' + c.label).join('  '));
        out.push(
          ctx.quiz.answered
            ? '확인 문제 정답: ' + NUMS[ctx.quiz.q.answerIndex] + ') ' + ctx.quiz.q.choices[ctx.quiz.q.answerIndex].label + ' / 결론: ' + ctx.quiz.q.explain.conclusion
            : '학생은 확인 문제를 아직 안 풀었어. 그 문제의 정답을 말하지 마.'
        );
      }
      return out;
    }
    if (ctx.kind === 'unit') {
      const c = ctx.concept;
      out.push('학생은 지금 "과목별" 탭에서 한 단락을 공부하고 있어.');
      out.push('단락: ' + c.name + ' (' + c.group + ')');
      out.push('개념 카드: ' + c.card);
      out.push('비유: ' + c.analogy);
      out.push('핵심 공식: ' + c.formula);
      out.push('문제 포인트: ' + ctx.points.map((p) => p.t + ' — ' + p.ask + ' 핵심: ' + p.key + ' 함정: ' + p.trap).join(' | '));
      return out;
    }
    out.push('학생은 지금 "' + ctx.label + '" 화면을 보고 있어. 특정 문제나 레슨이 화면에 있지는 않아.');
    if (ctx.stats) out.push('학생 기록 요약: ' + ctx.stats);
    return out;
  }

  const promptFor = (ctx) => RULES.concat(block(ctx)).join('\n').split('@@NAME@@').join(promptName());

  function presetList(ctx) {
    if (ctx.kind === 'question') {
      if (!ctx.answered) return ['힌트만 줘', '이 문제가 묻는 게 뭐야?', '어떤 공식을 써야 해?'];
      const mine = ctx.chosen >= 0 && !ctx.q.choices[ctx.chosen].correct;
      return (mine ? ['내가 고른 답은 왜 틀려?'] : []).concat(['풀이를 더 쉽게 설명해 줘', '비유로 다시 설명해 줘', '비슷한 문제 하나 내 줘']);
    }
    if (ctx.kind === 'lesson' || ctx.kind === 'unit') return ['이 개념을 더 쉽게 설명해 줘', '시험엔 어떻게 나와?', '비유를 하나 더 들어 줘', '자주 하는 실수가 뭐야?'];
    return ['공부 순서 추천해 줘', '내 기록 보고 약한 부분 알려 줘', '전기기사 필기 시험 구조 알려 줘'];
  }

  const ERR = {
    rate_limited: '지금은 질문이 너무 많아. 잠시 뒤에 다시 물어봐.',
    session_expired: 'claude.ai 로그인이 풀렸어. 다시 로그인한 뒤 물어봐.',
    refused: '이 질문에는 답할 수 없대. 다르게 물어봐 줘.',
    empty_completion: '답이 비어서 왔어. 질문을 조금 바꿔서 다시 물어봐.',
    prompt_too_large: '대화가 너무 길어졌어. 대화를 지우고 다시 물어봐.',
    timeout: '답이 너무 오래 안 와서 멈췄어. AI 사용량이 다 됐거나 연결이 느릴 수 있어. 잠시 뒤에 다시 물어봐.',
  };
  const HIDE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];

  // ───────── 답변이 나오는 속도(천천히 읽을 수 있게) ─────────
  // AI 가 한꺼번에 빨리 보내도 글자를 일정한 속도로 나눠서 보여 준다. 설정에서 "천천히 / 보통 / 바로" 를 고른다.
  const SPEED_KEY = 'gisa-ai-speed';
  const SPEEDS = { slow: 20, normal: 36, fast: 0 }; // 초당 글자 수(0 = 오는 대로 바로)
  function speedName() {
    let v = null;
    try {
      v = localStorage.getItem(SPEED_KEY);
    } catch (e) {
      /* 저장소를 못 쓰면 기본값 */
    }
    if (!SPEEDS.hasOwnProperty(v)) v = typeof navigator !== 'undefined' && navigator.webdriver ? 'fast' : 'slow'; // 기본은 천천히(자동 시험은 기다리지 않게)
    return v;
  }
  // emit(보여 줄 글)을 일정한 속도로 부른다. set(전체 글) → finish() 로 끝까지 보여 준 뒤 이어서, flush() 는 즉시 전부 보여 줌, cancel() 은 멈춤
  function makePacer(emit) {
    const cps = SPEEDS[speedName()];
    let target = '';
    let shown = 0;
    let raf = 0;
    let last = 0;
    let waiter = null;
    let dead = false;
    const wake = () => {
      if (waiter) {
        const w = waiter;
        waiter = null;
        w();
      }
    };
    const tick = (now) => {
      raf = 0;
      if (dead) return;
      const dt = Math.min(0.2, Math.max(0, (now - last) / 1000));
      last = now;
      const lag = target.length - shown;
      const rate = cps * (lag > 600 ? 2.5 : lag > 300 ? 1.6 : 1); // 너무 밀리면 조금 서둘러서 따라잡음
      shown = Math.min(target.length, shown + rate * dt);
      emit(target.slice(0, Math.floor(shown)));
      if (shown < target.length) raf = requestAnimationFrame(tick);
      else wake();
    };
    const start = () => {
      if (!raf && !dead) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    return {
      set(t) {
        target = String(t);
        if (!cps) {
          shown = target.length;
          emit(target);
          return;
        }
        if (target.length < shown) shown = target.length;
        start();
      },
      finish() {
        return new Promise((res) => {
          if (dead || shown >= target.length) return res();
          waiter = res;
          start();
        });
      },
      flush() {
        if (dead) return;
        shown = target.length;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        emit(target);
        wake();
      },
      cancel() {
        dead = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        wake();
      },
    };
  }

  let sideChat = null; // 옆 창 대화(쉬는 동안 한마디를 여기에 붙임)
  // ───────── 대화 상자(인라인·사이드 공통) ─────────
  // o = { getCtx, multiline, side }
  function buildChat(o) {
    const turns = []; // {role, content}. 규칙+화면 데이터는 보낼 때마다 새로 만들어 맨 앞에 붙임
    let ctl = null;
    let busy = false;
    let pacer = null; // 지금 글자를 나눠 보여 주는 중이면 그 도구
    // 대화는 이 브라우저(와 계정)에 저장해 두고, 업데이트로 화면이 다시 열려도 이어서 보여 준다
    const log = []; // {role, text, content, quote, kind}
    let cloudT = null;
    // 옆 창 대화는 한동안 안 쓰면 비운다(지난 질문과 답은 ☰ 목록에 남음)
    const TIDY_MS = 10 * 60 * 1000;
    let usedAt = 0; // 이 대화를 마지막으로 쓴 시각(질문·답·대화창을 만진 때)
    const lastOf = (arr) => arr.reduce((t, m) => Math.max(t, (m && m.ts) || 0), 0);
    function persist() {
      if (!o.persist) return;
      const keep = log.slice(-30);
      let s = JSON.stringify(keep);
      while (s.length > 70000 && keep.length > 2) {
        keep.shift();
        s = JSON.stringify(keep);
      }
      try {
        localStorage.setItem(o.persist, s);
      } catch (e) {
        /* 저장소를 못 쓰면 기억하지 않음 */
      }
      const d = G.sync && G.sync.userDoc ? G.sync.userDoc('aithread') : null;
      if (d) {
        clearTimeout(cloudT);
        cloudT = setTimeout(() => {
          Promise.resolve()
            .then(() => d.set({ log: keep, t: Date.now() }))
            .catch(() => {});
        }, 2000);
      }
    }

    const body = el('div', 'ai-body' + (o.side ? ' ai-side-body' : ''));
    const thread = el('div', 'ai-thread');
    const presets = el('div', 'ai-presets');
    const form = el('form', 'ai-form');
    const input = o.multiline ? el('textarea') : el('input');
    if (!o.multiline) input.type = 'text';
    else input.rows = 2;
    input.dataset.tutorInput = o.multiline ? 'side' : 'inline';
    input.setAttribute('aria-label', tutor() + '에게 질문');
    input.id = o.side ? 'ai-side-input' : 'ai-input';
    const send = el('button', 'btn small primary', '보내기');
    send.type = 'submit';
    const stop = el('button', 'btn small', '멈추기');
    stop.type = 'button';
    stop.hidden = true;
    // 답글: 앞선 AI 답변 하나를 골라 그 답변에 대해 이어서 묻는다
    let replyTo = null; // 답글 대상 AI 답변 글(또는 그 안의 문장 하나)
    let replyKind = 'answer'; // 'answer' | 'sentence'
    const snippet = (t, n) => {
      const one = String(t).replace(/\s+/g, ' ').trim();
      return one.length > n ? one.slice(0, n) + '…' : one;
    };
    const replyBar = el('div', 'ai-reply');
    replyBar.hidden = true;
    const replyText = el('span', 'ai-reply-text');
    const replyX = el('button', 'btn small', '✕');
    replyX.type = 'button';
    replyX.setAttribute('aria-label', '답글 취소');
    replyX.onclick = () => setReply(null);
    const replyLabel = el('strong', null, '↩ 이 답변에 답글');
    replyBar.append(replyLabel, replyText, replyX);
    function setReply(t, kind) {
      replyTo = t ? String(t) : null;
      replyKind = replyTo && kind === 'sentence' ? 'sentence' : 'answer';
      replyBar.hidden = !replyTo;
      replyLabel.textContent = replyKind === 'sentence' ? '↩ 이 문장에 질문' : '↩ 이 답변에 답글';
      replyText.textContent = replyTo ? snippet(replyTo, 70) : '';
      thread.querySelectorAll('.ai-sent.on').forEach((s) => s.classList.remove('on'));
      if (replyTo) input.focus();
    }
    // AI 답변을 문장 단위로 쪼개서, 문장을 누르면 그 문장에 대해 이어서 물을 수 있게 한다
    function makeTappable(msgEl, text) {
      const parts = String(text).split(/(?<=[.!?。…])(\s+)/);
      if (parts.filter((_, i) => i % 2 === 0 && parts[i].trim()).length < 1) return;
      msgEl.textContent = '';
      parts.forEach((p, i) => {
        if (i % 2 === 1 || !p.trim()) {
          msgEl.append(document.createTextNode(p));
          return;
        }
        const s = el('span', 'ai-sent', p);
        s.tabIndex = 0;
        s.setAttribute('role', 'button');
        s.setAttribute('aria-label', '이 문장에 질문: ' + snippet(p, 40));
        const pick = () => {
          if (busy) return;
          if (s.classList.contains('on')) {
            setReply(null);
            return;
          }
          setReply(p.trim(), 'sentence');
          s.classList.add('on');
        };
        s.addEventListener('click', pick);
        s.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            pick();
          }
        });
        msgEl.append(s);
      });
    }
    function addReplyButton(msgEl, t) {
      makeTappable(msgEl, t);
      if (G.mathUi) G.mathUi.typeset(msgEl, { force: true }); // 문장을 누를 수 있게 나눈 뒤에도 수식은 세로 분수로
      const row = el('div', 'ai-reply-row');
      const b = el('button', 'ai-reply-btn', '↩ 이 답변에 답글');
      b.type = 'button';
      b.onclick = () => setReply(t);
      row.append(b, el('span', 'ai-sent-hint', '문장을 누르면 그 문장에 질문할 수 있어'));
      msgEl.after(row);
    }
    const note = el('p', 'ai-note', '답은 AI가 써. 이 앱의 정답·해설을 기준으로 설명하게 해 뒀지만, 이상하면 해설을 믿어 줘.');
    form.append(input, send, stop);
    body.append.apply(body, o.side ? [thread, presets, replyBar, form, note] : [presets, thread, replyBar, form, note]);

    function refresh() {
      presets.textContent = '';
      presetList(o.getCtx()).slice(0, 2).forEach((t) => { // 예시 질문은 2개만(화면을 덜 가림)
        const b = el('button', 'chip ai-chip', t);
        b.type = 'button';
        b.disabled = busy;
        b.onclick = () => ask(t);
        presets.append(b);
      });
    }
    function setBusy(v) {
      busy = v;
      send.disabled = v;
      input.disabled = v;
      stop.hidden = !v;
      presets.querySelectorAll('button').forEach((b) => (b.disabled = v));
    }
    // 답이 길게 써지는 동안 화면이 자동으로 내려가면 위에서부터 읽기 어려워서, 따라 내려가지 않는다.
    // 새 질문을 보내면 그 질문(과 답의 시작)이 보이는 자리로만 한 번 옮긴다.
    function toStart(el) {
      if (!o.side || !el) return;
      const top = el.getBoundingClientRect().top - thread.getBoundingClientRect().top + thread.scrollTop;
      thread.scrollTop = Math.max(0, top - 6);
    }
    // AI 말풍선에 글 넣기: 쓰는 중에도 수식을 세로 분수로 그린다(끝난 글은 now=true)
    function put(node, t, now) {
      if (G.mathUi && G.mathUi.setText) G.mathUi.setText(node, t, { now: !!now, follow: !now }); // 쓰는 중에는 화면도 같이 따라 내려감
      else node.textContent = t;
    }
    function bubble(role, text, quote, kind) {
      const b = el('div', 'ai-msg ' + (role === 'user' ? 'me' : 'ai'), text);
      if (quote) {
        b.textContent = '';
        b.append(el('div', 'ai-quote', (kind === 'sentence' ? '↩ 문장: ' : '↩ ') + snippet(quote, 90)), document.createTextNode(text));
      }
      thread.append(b);
      return b;
    }

    // 쉬는 동안 먼저 건네는 한마디(저장·질문 목록에는 안 남음). 이어서 물으면 AI 가 알 수 있게 다음 질문에 붙임
    let lastNudge = '';
    const NUDGE_KEEP = 3;
    const NUDGE_MS = 60 * 60 * 1000;
    function nudge(text) {
      if (!text || busy) return false;
      tidy();
      const b = bubble('assistant', text);
      b.classList.add('nudge');
      b.dataset.at = String(Date.now());
      if (G.mathUi) G.mathUi.typeset(b, { force: true });
      Array.from(thread.querySelectorAll('.ai-msg.nudge')).slice(0, -NUDGE_KEEP).forEach((n) => n.remove());
      lastNudge = text;
      thread.scrollTop = thread.scrollHeight;
      return true;
    }

    async function ask(text) {
      text = String(text || '').trim();
      if (!text || busy || !sample) return;
      const quote = replyTo;
      const kind = replyKind;
      const asks = quote
        ? kind === 'sentence'
          ? '[앞선 AI 답변 중 이 문장에 대한 질문]\n문장: "' + String(quote).slice(0, 500) + '"\n(이 문장은 바로 위 대화의 네 답변 안에 있어. 그 흐름을 이어서 이 문장에 대해서만 답해 줘.)\n질문: ' + text
          : '[앞선 AI 답변에 대한 질문]\n앞선 답변: "' + String(quote).slice(0, 700) + '"\n질문: ' + text
        : text;
      const sendText = lastNudge ? '[네가 조금 전에 먼저 건넨 말: "' + lastNudge.slice(0, 400) + '"]\n' + asks : asks;
      lastNudge = '';
      const asked = bubble('user', text, quote, kind);
      usedAt = Date.now();
      log.push({ role: 'user', text, content: sendText, quote: quote || null, kind, ts: usedAt });
      turns.push({ role: 'user', content: sendText });
      setReply(null);
      const out = bubble('assistant', withIga(tutor()) + ' 생각 중이야…');
      out.classList.add('pending');
      toStart(asked);
      setBusy(true);
      ctl = new AbortController();
      const recent = turns.slice(-12);
      const history = recent[0].role === 'user' ? recent : recent.slice(1);
      pacer = makePacer((t) => put(out, t));
      try {
        const res = await callSample([{ role: 'user', content: promptFor(o.getCtx()) }].concat(history), {
          cache: false,
          signal: ctl.signal,
          onText: ({ text: t }) => {
            out.classList.remove('pending');
            pacer.set(t);
          },
        });
        noteOk();
        out.classList.remove('pending');
        pacer.set(res.text + (res.truncated ? '\n(답이 길어서 중간에 끊겼어. 더 짧게 물어봐 줘.)' : ''));
        await pacer.finish(); // 느리게 보여 주는 중이면 끝까지 보여 준 다음에 이어간다
        put(out, res.text + (res.truncated ? '\n(답이 길어서 중간에 끊겼어. 더 짧게 물어봐 줘.)' : ''), true);
        turns.push({ role: 'assistant', content: res.text });
        usedAt = Date.now();
        log.push({ role: 'assistant', text: res.text, ts: usedAt });
        persist();
        addReplyButton(out, res.text);
        const cx = o.getCtx ? o.getCtx() : null;
        if (G.aiqa) G.aiqa.save({ q: (quote ? '(' + (kind === 'sentence' ? '문장 질문' : '답글') + ': "' + snippet(quote, 40) + '") ' : '') + text, a: res.text, where: (cx && cx.label) || '', key: cx && cx.q && cx.q.key });
        if (side) side.refresh();
      } catch (e) {
        if (pacer) pacer.cancel();
        const code = (e && e.code) || 'upstream_error';
        if (HIDE.indexOf(code) === -1) noteFail(e);
        out.classList.remove('pending');
        if (code === 'cancelled') {
          put(out, (e.text || '') + (e.text ? '\n' : '') + '(멈췄어)', true);
          if (e.text) {
            turns.push({ role: 'assistant', content: e.text });
            usedAt = Date.now();
            log.push({ role: 'assistant', text: e.text, ts: usedAt });
            persist();
            addReplyButton(out, e.text);
          }
        } else if (HIDE.indexOf(code) !== -1) {
          sample = null;
          out.textContent = 'AI 질문을 쓸 수 없는 상태야(허용하지 않았거나 이 계정에서 꺼져 있어).';
          form.hidden = true;
          presets.hidden = true;
        } else {
          out.textContent = code === 'refused' ? ERR.refused : (e.text ? e.text + '\n' : '') + (ERR[code] || '연결이 잠깐 끊겼어. 다시 물어봐.');
        }
      } finally {
        ctl = null;
        pacer = null;
        usedAt = Date.now();
        setBusy(false);
        refresh();
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const t = input.value;
      input.value = '';
      ask(t);
    });
    if (o.multiline) {
      input.addEventListener('keydown', (e) => {
        // 한글 조합 중 Enter는 글자 확정이므로 보내지 않는다
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          form.requestSubmit ? form.requestSubmit() : send.click();
        }
      });
    }
    // 멈추기: 글자가 천천히 나오는 중이면 지금까지 온 답을 바로 다 보여 주고, 아직 받는 중이면 받기를 멈춘다
    stop.onclick = () => {
      if (pacer) pacer.flush();
      if (ctl) ctl.abort();
    };
    function clear() {
      if (pacer) pacer.cancel();
      if (ctl) ctl.abort();
      turns.length = 0;
      log.length = 0;
      if (o.persist) {
        try {
          localStorage.removeItem(o.persist);
        } catch (e) {
          /* 무시 */
        }
        const d = G.sync && G.sync.userDoc ? G.sync.userDoc('aithread') : null;
        if (d) Promise.resolve().then(() => d.set({ log: [], t: Date.now() })).catch(() => {});
      }
      setReply(null);
      thread.textContent = '';
      lastNudge = '';
    }
    // 한동안 안 썼으면 대화창만 깨끗하게. 쓰는 중(답 받는 중·입력 중·답글 고른 상태)이면 그대로 둔다
    function tidy() {
      if (!o.persist || busy || replyTo || String(input.value).trim() || document.activeElement === input) return;
      // 먼저 건넨 한마디는 한 시간 뒤에 지움
      thread.querySelectorAll('.ai-msg.nudge').forEach((n) => Date.now() - Number(n.dataset.at) > NUDGE_MS && n.remove());
      if (!thread.querySelector('.ai-msg:not(.nudge)') || Date.now() - usedAt < TIDY_MS) return;
      turns.length = 0;
      log.length = 0;
      try {
        localStorage.removeItem(o.persist);
      } catch (e) {
        /* 무시 */
      }
      Array.from(thread.children).forEach((n) => n.classList.contains('nudge') || n.remove());
    }
    if (o.persist) {
      const touched = () => {
        tidy(); // 오래 비워 뒀다가 돌아와서 처음 만진 거면 먼저 정리
        usedAt = Date.now();
      };
      ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach((ev) => body.addEventListener(ev, touched, { passive: true }));
      setInterval(tidy, 15000);
      document.addEventListener('visibilitychange', () => !document.hidden && tidy());
    }
    function restore(arr) {
      if (o.persist && Date.now() - lastOf(arr) >= TIDY_MS) return; // 오래된 대화는 다시 펼치지 않음(목록에는 있음)
      usedAt = lastOf(arr);
      arr.forEach((m) => {
        if (!m || typeof m.text !== 'string') return;
        if (m.role === 'user') {
          bubble('user', m.text, m.quote || null, m.kind);
          turns.push({ role: 'user', content: m.content || m.text });
          log.push({ role: 'user', text: m.text, content: m.content || m.text, quote: m.quote || null, kind: m.kind, ts: m.ts });
        } else if (m.role === 'assistant') {
          const b = bubble('assistant', m.text);
          turns.push({ role: 'assistant', content: m.text });
          log.push({ role: 'assistant', text: m.text, ts: m.ts });
          addReplyButton(b, m.text);
        }
      });
      thread.scrollTop = thread.scrollHeight;
    }
    if (o.persist) {
      let saved = null;
      try {
        saved = JSON.parse(localStorage.getItem(o.persist));
      } catch (e) {
        saved = null;
      }
      if (Array.isArray(saved) && saved.length) restore(saved);
      else if (G.sync && G.sync.peek) {
        // 브라우저 저장소가 비워진 경우에는 계정에 저장해 둔 대화를 불러온다
        G.sync.peek('aithread', 1500).then((d) => {
          if (d && Array.isArray(d.log) && d.log.length && !log.length && !busy) restore(d.log);
        });
      }
    }
    refresh();
    return { el: body, refresh, clear, tidy, nudge, _age: (ms) => (usedAt -= ms) };
  }

  // ───────── 인라인(폰): 문제 아래 접힌 상자 ─────────
  function panel(q, getState) {
    if (!sample || !enabled() || sideMode()) return null;
    let p = panels.get(q);
    if (p) {
      p.chat.refresh();
      paintTutorText(p.node); // 저장해 둔 상자도 지금 선생님 이름으로
      return p.node;
    }
    const ctxOf = () => {
      const st = getState();
      return { kind: 'question', q, answered: st.answered, chosen: st.chosen };
    };
    const chat = buildChat({ getCtx: ctxOf });
    const node = el('details', 'ai-box');
    const sum = el('summary', null, tutor() + '에게 묻기');
    sum.dataset.tutorSummary = '1';
    node.append(sum, chat.el);
    p = { node, chat };
    panels.set(q, p);
    return node;
  }

  // ───────── 사이드(PC): 오른쪽에 고정 ─────────
  // 옆 질문 창의 왼쪽 가장자리를 잡아끌면 폭이 바뀐다(두 번 누르면 원래 폭, 선택은 이 기기에 기억)
  // 끌어서 정한 폭은 "둘 다 켬"과 "질문 창만 켬"을 따로 기억
  const SIDE_W_KEY = 'gisa-side-w';
  const SIDE_W_SOLO_KEY = 'gisa-side-w-solo';
  const SIDE_W_DEFAULT = 340;
  const SIDE_W_SOLO = 540; // 질문 창만 켰을 때(좁은 화면에선 본문 720px를 남기고 줄어듦)
  const sideKey = () => (solo() ? SIDE_W_SOLO_KEY : SIDE_W_KEY);
  const sideDefault = () => (solo() ? Math.max(SIDE_W_DEFAULT, Math.min(SIDE_W_SOLO, window.innerWidth - 720)) : SIDE_W_DEFAULT);
  function applySideWidth() {
    let w = 0;
    try {
      w = Number(localStorage.getItem(sideKey())) || 0;
    } catch (e) {
      /* 기본 폭 */
    }
    let v = w || sideDefault();
    // 계산기까지 양쪽에 붙는데 화면이 좁으면(아이패드 가로) 본문이 남도록 비율로 줄임
    const iw = window.innerWidth;
    const both = enabled() && G.tools && G.tools.on('calc') && iw >= 1000 && iw < 1280;
    if (both) v = Math.min(v, Math.max(270, Math.round(iw * 0.27)));
    setSideWidth(v, false);
  }
  const sideMax = () => Math.max(340, Math.min(900, Math.round(window.innerWidth * 0.6)));
  function setSideWidth(w, save) {
    const v = Math.max(270, Math.min(sideMax(), Math.round(w)));
    document.documentElement.style.setProperty('--side-w', v + 'px');
    if (save) {
      try {
        localStorage.setItem(sideKey(), String(v));
      } catch (e) {
        /* 저장 못 해도 이번 화면에서는 적용됨 */
      }
    }
    return v;
  }
  function mountResizer(host) {
    applySideWidth();
    const bar = el('div', 'side-resize');
    bar.id = 'side-resize';
    bar.setAttribute('role', 'separator');
    bar.setAttribute('aria-orientation', 'vertical');
    bar.setAttribute('aria-label', '질문 창 폭 조절(끌어서 크기 바꾸기, 두 번 누르면 원래대로)');
    bar.tabIndex = 0;
    bar.title = '끌어서 크게·작게 (두 번 누르면 원래대로)';
    let drag = false;
    bar.addEventListener('pointerdown', (e) => {
      drag = true;
      bar.setPointerCapture(e.pointerId);
      bar.classList.add('on');
      document.body.classList.add('side-dragging');
      e.preventDefault();
    });
    bar.addEventListener('pointermove', (e) => {
      if (drag) setSideWidth(window.innerWidth - e.clientX, false);
    });
    const end = (e) => {
      if (!drag) return;
      drag = false;
      bar.classList.remove('on');
      document.body.classList.remove('side-dragging');
      setSideWidth(window.innerWidth - e.clientX, true);
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    bar.addEventListener('dblclick', () => setSideWidth(sideDefault(), true));
    bar.addEventListener('keydown', (e) => {
      const cur = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--side-w'), 10) || SIDE_W_DEFAULT;
      if (e.key === 'ArrowLeft') setSideWidth(cur + 30, true);
      else if (e.key === 'ArrowRight') setSideWidth(cur - 30, true);
      else if (e.key === 'Home' || e.key === 'Enter') setSideWidth(sideDefault(), true);
      else return;
      e.preventDefault();
    });
    window.addEventListener('resize', applySideWidth);
    host.appendChild(bar);
  }

  function tryMount() {
    if (!sample || !getCtx || side) return;
    const host = document.getElementById('side');
    if (!host) return;
    const head = el('div', 'side-head');
    const who = el('div', 'side-who');
    const av = el('img', 'side-avatar');
    av.alt = tutor() + ' 사진';
    av.width = 96;
    av.height = 96;
    const nm = el('div', 'side-name');
    const sub = el('span', 'side-sub', 'Ask me anything.');
    sub.lang = 'en';
    nm.append(el('strong', null, tutor()), sub);
    // 사진 자체가 버튼(글자 없음): 누르면 내 사진으로 바꿀 수 있어
    const photo = el('button', 'side-photo');
    photo.type = 'button';
    photo.title = '사진 바꾸기';
    photo.setAttribute('aria-label', '사진 바꾸기');
    photo.append(av);
    // 사진 오른쪽: 지금까지 질문한 목록 버튼
    const listBtn = el('button', 'side-list-btn');
    listBtn.type = 'button';
    listBtn.id = 'ai-history-btn';
    listBtn.title = '질문했던 목록';
    listBtn.setAttribute('aria-label', '질문했던 목록 보기');
    listBtn.setAttribute('aria-expanded', 'false');
    const listIcon = el('span', 'side-list-icon', '☰');
    const listCount = el('span', 'side-list-count');
    listBtn.append(listIcon, listCount);
    who.append(photo, listBtn, nm);
    const act = el('div', 'side-act');
    const clear = el('button', 'btn small', '대화 지우기');
    clear.type = 'button';
    const reset = el('button', 'side-reset ai-avatar-reset', '↺');
    reset.type = 'button';
    reset.title = '기본 사진으로';
    reset.setAttribute('aria-label', '기본 사진으로 되돌리기');
    reset.hidden = true;
    const file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.hidden = true;
    file.id = 'ai-avatar-file';
    photo.onclick = () => file.click();
    reset.onclick = () => {
      // 오늘 요일에 넣어 둔 사진이 있으면 그걸 지우고, 없으면 예전에 고른 공통 사진을 지운다
      if (dayPhoto(dayIdx())) return clearDayPhoto(dayIdx());
      try {
        localStorage.removeItem(AV_KEY);
      } catch (e) {
        /* 무시 */
      }
      applyAvatar();
    };
    file.onchange = () => {
      const f = file.files && file.files[0];
      if (!f) return;
      setDayPhoto(dayIdx(), f).catch(() => {});
      file.value = '';
    };
    // 전체 화면(폰·아이패드)에서만 보이는 버튼
    const off = el('button', 'btn small side-off', 'AI 끄기');
    off.type = 'button';
    off.id = 'side-off';
    off.onclick = () => G.tools && G.tools.set('ai', false);
    const close = el('button', 'btn small primary side-close', '닫기');
    close.type = 'button';
    close.id = 'side-close';
    close.onclick = () => setFull(false);
    act.append(clear, reset, off, close);
    head.append(who, act, file);
    const ctxLine = el('div', 'side-ctx');
    const chat = buildChat({ getCtx, multiline: true, side: true, persist: THREAD_KEY });
    sideChat = chat;
    clear.onclick = () => chat.clear();
    // 질문했던 목록: 질문마다 눌러서 그때의 답을 다시 볼 수 있어
    const hist = el('div', 'ai-history');
    hist.id = 'ai-history';
    hist.hidden = true;
    const when = (ts) => {
      const d = new Date(ts);
      return d.getMonth() + 1 + '월 ' + d.getDate() + '일 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    };
    const fillHistory = () => {
      const list = G.aiqa && G.aiqa.list ? G.aiqa.list().slice().reverse() : [];
      hist.textContent = '';
      const top = el('div', 'ai-history-head');
      top.append(el('strong', null, '질문했던 목록 (' + list.length + ')'));
      const back = el('button', 'btn small', '대화로 돌아가기');
      back.type = 'button';
      back.id = 'ai-history-back';
      back.onclick = () => toggleHistory(false);
      top.append(back);
      hist.append(top);
      if (!list.length) {
        hist.append(el('p', 'muted small', '아직 질문한 게 없어. 궁금한 걸 물어보면 여기에 차곡차곡 쌓여.'));
        return;
      }
      list.forEach((r) => {
        const d = el('details', 'ai-history-item');
        const sm = el('summary');
        sm.append(el('span', 'ai-history-q', r.q));
        sm.append(el('span', 'ai-history-meta', when(r.ts) + (r.where ? ' · ' + r.where : '')));
        d.append(sm, el('div', 'ai-history-a', r.a));
        hist.append(d);
      });
    };
    const updateCount = () => {
      const n = G.aiqa && G.aiqa.count ? G.aiqa.count() : 0;
      listCount.textContent = n ? String(n) : '';
      listBtn.setAttribute('aria-label', '질문했던 목록 보기 (' + n + '개)');
    };
    function toggleHistory(show) {
      const open = show == null ? hist.hidden : show;
      if (open) fillHistory();
      hist.hidden = !open;
      ctxLine.hidden = open;
      chat.el.hidden = open;
      listBtn.setAttribute('aria-expanded', String(open));
      listBtn.classList.toggle('on', open);
      updateCount();
    }
    listBtn.onclick = () => toggleHistory();
    host.append(head, ctxLine, chat.el, hist);
    side = {
      chat,
      refresh() {
        ctxLine.textContent = '지금 보는 화면: ' + getCtx().label;
        chat.refresh();
        updateCount();
        if (!hist.hidden) fillHistory();
      },
    };
    mountResizer(host);
    applySide();
    applyAvatar();
    side.refresh();
  }

  if (typeof window !== 'undefined') setTimeout(() => pullPhotos().catch(() => {}), 1200);
  G.aiTutor = {
    // 요일별 이름·사진(설정 화면과 시험이 쓴다)
    names: TUTOR_NAMES.slice(),
    dayLabels: DAY_KO.slice(),
    showOrder: SHOW_ORDER.slice(),
    name: tutor,
    nameFor: nameOf, // 화면에 보이는 이름(내가 적은 것 우선)
    defaultNameFor: (i) => TUTOR_NAMES[i],
    customName,
    setName: setDayName,
    today: dayIdx,
    _setDay(i) {
      dayOverride = i;
      applyAvatar();
    },
    photoFor: shownPhoto,
    canZoom: (i) => !!photoKey(i),
    zoomFor: zoomOf,
    setZoom,
    hasPhoto: (i) => !!dayPhoto(i),
    defaultPhoto: DEFAULT_AVATAR,
    setPhoto: setDayPhoto,
    setPhotos: setManyPhotos,
    clearPhoto: clearDayPhoto,
    pullPhotos,
    onPhotos: (fn) => photoFns.push(fn),
    panel,
    mountSide(fn) {
      getCtx = fn;
      tryMount();
    },
    updateSide() {
      if (side) side.refresh();
    },
    sideMode,
    nudge: (text) => !!(sideChat && enabled() && sideChat.nudge(text)),
    overlay: () => !wide(),
    headerPress,
    closeFull: () => setFull(false),
    // 대화가 아니라 한 번 물어서 답만 받는다(기출 해설 같은 용도). onText는 지금까지 받은 전체 글을 넘겨 준다.
    async ask(content, o) {
      if (!sample) throw { code: 'unavailable' };
      const pc = makePacer((t) => o && o.onText && o.onText(t));
      const sig = o && o.signal;
      if (sig) sig.addEventListener('abort', () => pc.cancel());
      try {
        const res = await callSample([{ role: 'user', content }], {
          cache: false,
          signal: sig,
          onText: ({ text }) => pc.set(text),
        });
        pc.set(res.text);
        await pc.finish();
        if (sig && sig.aborted) throw { code: 'cancelled', text: '' };
        noteOk();
        return res;
      } catch (e) {
        pc.cancel();
        noteFail(e);
        throw e;
      }
    },
    available: () => !!(sample && enabled() && !cooling()), // 지금 자동으로 쓸 수 있나(꺼 두거나 AI가 안 되는 동안은 false)
    cooling,
    onTrouble: (fn) => troubleFns.push(fn),
    _setTimeouts(first, idle) {
      FIRST_MS = first;
      IDLE_MS = idle;
    },
    supported: () => !!sample, // 이 환경이 AI를 지원하나(토글 버튼을 보일지)
    enabled,
    _ageChat: (ms) => side && (side.chat._age(ms), side.chat.tidy()), // 시험용: 옆 대화가 그만큼 오래된 것처럼
    speeds: () => Object.keys(SPEEDS),
    getSpeed: speedName,
    setSpeed(v) {
      if (!SPEEDS.hasOwnProperty(v)) return;
      try {
        localStorage.setItem(SPEED_KEY, v);
      } catch (e) {
        /* 저장 못 해도 이번엔 적용됨 */
      }
    },
    onReady(fn) {
      readyFns.push(fn);
      if (sample) fn();
    },
    onLayoutChange(fn) {
      layoutFns.push(fn);
    },
  };
})(globalThis.GISA);
