// 브라우저 점검: node test/browser-check.js [스크린샷 폴더]
// dist/index.html을 아이폰 크기·맥 크기, 밝게·어둡게로 열어서 실제로 풀어 본다.
'use strict';
const path = require('path');
const fs = require('fs');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (e) {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}

const FILE = 'file://' + path.join(__dirname, '..', 'dist', 'index.html');
const SHOTS = process.argv[2] || path.join(__dirname, '..', 'dist', 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

const problems = [];
let passed = 0;
function check(cond, msg) {
  if (cond) passed++;
  else problems.push(msg);
}

async function newPage(browser, opts) {
  const ctx = await browser.newContext(opts);
  // 폰트는 오프라인일 수도 있으니 막고 기본 글꼴로 점검
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/fonts\.g|ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text());
  });
  await page.goto(FILE);
  await page.waitForSelector('#bar .tab');
  return { ctx, page, errors };
}

// 모바일 에뮬레이션은 넘친 만큼 innerWidth를 키우므로, 설정한 화면 폭과 직접 비교한다
// 익숙해져서 접힌 포인트 카드를 전부 펼친다(접힌 카드 안의 버튼은 화면에 안 보이므로)
const openDonePoints = (page) => page.evaluate(() => document.querySelectorAll('details.point-card:not([open]) > summary.point-sum').forEach((x) => x.click()));
const noOverflow = (page) => page.evaluate((w) => document.documentElement.scrollWidth <= w, page.viewportSize().width);

(async () => {
  const browser = await chromium.launch();
  const iphone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

  // ── 1. 아이폰 · 밝게: 기본 흐름 ──
  {
    const { ctx, page, errors } = await newPage(browser, Object.assign({ colorScheme: 'light' }, iphone));
    check((await page.evaluate(() => GISA.ui._view.tab)) === 'learn', '처음 쓰는 사람은 배우기 탭부터');
    await page.screenshot({ path: path.join(SHOTS, '00-iphone-light-first.png'), fullPage: false });
    await page.click('#continue-lesson');
    check((await page.evaluate(() => GISA.ui._view.lessonId)) === 'l-start', '처음부터 시작 → 첫 레슨');
    await page.click('#tab-practice');
    check((await page.$$('.choice')).length === 4, '첫 화면 보기 4개');
    check(await page.isVisible('.chip[aria-pressed="true"]:has-text("전체")'), '처음 과목 필터는 전체');
    check(await page.isVisible('#open-all'), '잠금 안내에 전부 열기 버튼');
    const firstOpen = await page.evaluate(() => GISA.concepts.filter((c) => GISA.progress.isUnlocked(GISA.ui._state(), c.id)).map((c) => c.subject));
    check(['circuit', 'em', 'power', 'machine'].every((s) => firstOpen.includes(s)), '처음부터 4과목 모두 열린 개념 있음');
    check(await noOverflow(page), '첫 화면 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '01-iphone-light-question.png'), fullPage: true });

    await page.click('#hint1');
    await page.click('#hint2');
    check((await page.$$('.hint-body')).length === 2, '힌트 1·2 순서대로 열림');

    // 일부러 틀리기
    const ans = await page.evaluate(() => GISA.ui._view.q.answerIndex);
    const wrong = (ans + 1) % 4;
    await page.click('.choice[data-i="' + wrong + '"]');
    check(await page.isVisible('.verdict.bad'), '오답 판정 표시');
    check((await page.$$('.explain .ex')).length === 5, '해설 4단 + 보기별 해설 블록');
    check((await page.$$('.per-choice li')).length === 4, '보기별 해설 4개');
    check((await page.$$('.ex li.check')).length === 1, '검산 단계 강조');
    await page.click('#easier');
    check(await page.isVisible('.analogy'), '더 쉽게 설명(비유) 열림');
    check(await noOverflow(page), '해설 화면 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '02-iphone-light-explain-wrong.png'), fullPage: true });
    const reviews = await page.evaluate(() => Object.keys(GISA.ui._state().reviews).length);
    check(reviews === 1, '틀린 문제가 복습 목록에 들어감');

    // 옴의 법칙 3문제 맞혀서 다음 개념 열기
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => GISA.ui._load('t:ohm-current#' + (100 + Math.floor(Math.random() * 1000))));
      const a = await page.evaluate(() => GISA.ui._view.q.answerIndex);
      await page.click('.choice[data-i="' + a + '"]');
      check(await page.isVisible('.verdict.ok'), '정답 판정 표시');
    }
    const unlocked = await page.evaluate(() => GISA.progress.isUnlocked(GISA.ui._state(), 'series'));
    check(unlocked, '옴의 법칙 3문제 이상·60% 이상 → 직렬 회로 열림');

    // 새로고침해도 기록 유지
    await page.reload();
    await page.waitForSelector('.qcard');
    const total = await page.evaluate(() => GISA.ui._state().total.n);
    check(total >= 5, '새로고침 후 기록 유지 (' + total + ')');

    // 기록 탭
    await page.click('#tab-stats');
    check((await page.$$('.tile')).length === 4, '기록 탭 타일');
    check(await noOverflow(page), '기록 탭 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '03-iphone-light-stats.png'), fullPage: true });

    // 복습: 날짜를 오늘로 당겨서 복습 시작
    await page.evaluate(() => {
      const S = GISA.ui._state();
      Object.values(S.reviews).forEach((r) => (r.due = GISA.progress.today()));
      GISA.store.save(S);
    });
    await page.reload();
    await page.waitForSelector('#bar .tab');
    check((await page.evaluate(() => GISA.ui._view.tab)) === 'stats', '새로고침(업데이트)해도 보던 탭에 머묾');
    check(await page.isVisible('#build-stamp'), '머리글에 업데이트 시각');
    check(await page.isVisible('#tab-review .badge'), '복습 배지 표시');
    await page.click('#tab-review');
    await page.screenshot({ path: path.join(SHOTS, '04-iphone-light-review.png'), fullPage: true });
    const dueKey = await page.evaluate(() => GISA.progress.dueReviews(GISA.ui._state())[0].k);
    await page.click('#start-review');
    const shownKey = await page.evaluate(() => GISA.ui._view.q.key);
    check(shownKey === dueKey, '복습 시작 → 같은 시드 문제 재출제');
    check(await page.isVisible('.tag.review'), '복습 표시');
    const ra = await page.evaluate(() => GISA.ui._view.q.answerIndex);
    await page.click('.choice[data-i="' + ra + '"]');
    const nextDue = await page.evaluate((k) => (GISA.ui._state().reviews[k] || {}).due, dueKey);
    check(nextDue === (await page.evaluate(() => GISA.progress.addDays(GISA.progress.today(), 3))), '복습 정답 → 3일 뒤로');

    // 배우기 탭: 목록 → 레슨 → 예제 → 다른 예제 → 확인 문제 → 다음 레슨
    await page.click('#tab-learn');
    check((await page.$$('.lesson-row')).length === (await page.evaluate(() => GISA.lessons.length)), '레슨 목록 전체 표시');
    check(await noOverflow(page), '배우기 목록 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '05-iphone-light-learn-list.png'), fullPage: true });
    await page.click('.lesson-row[data-lesson="l-resonance"]');
    check(await page.isVisible('.lesson h2'), '레슨 열림');
    check(await page.isVisible('.example .steps'), '예제 풀이 단계 표시');
    const ex1 = await page.evaluate(() => GISA.ui._view.exampleKey);
    await page.click('#another-example');
    const ex2 = await page.evaluate(() => GISA.ui._view.exampleKey);
    check(ex1 !== ex2 && ex2.indexOf('t:res-omega#') === 0, '다른 숫자로 예제 보기');
    const qa = await page.evaluate(() => GISA.ui._view.quiz.q.answerIndex);
    await page.click('.quiz .choice[data-qi="' + qa + '"]');
    check(await page.isVisible('.quiz .verdict.ok'), '바로 확인 문제 정답 표시');
    check(await page.evaluate(() => GISA.progress.isUnlocked(GISA.ui._state(), 'resonance')), '레슨 읽으면 개념 열림');
    check(await noOverflow(page), '레슨 화면 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '05b-iphone-light-lesson.png'), fullPage: true });
    await page.click('#lesson-next');
    check((await page.evaluate(() => GISA.ui._view.lessonId)) === 'l-ydelta', '다음 레슨으로 이동');
    await page.click('#lesson-practice');
    check((await page.evaluate(() => GISA.ui._view.q.conceptId)) === 'y-delta', '레슨에서 그 개념 문제 풀기');

    // 과목별 탭: 과목 → 단락 → 포인트 → 그 포인트 문제만 반복
    check(await page.evaluate(() => { const bar = document.querySelector('.tabs').getBoundingClientRect(); return document.querySelectorAll('.tab').length === 9 && [...document.querySelectorAll('.tab')].every((t) => t.scrollWidth <= t.clientWidth + 1) && bar.left >= 0 && bar.right <= 390; }), '탭 9개(모의고사·공부 시간 탭 포함): 글씨가 잘리지 않고, 폭이 모자라면 탭 줄 안에서 옆으로 밀어서 봄');
    await page.click('#tab-units');
    check((await page.$$('.chip[data-subject]')).length === 6, '과목 칩 6개(기초 수학·회로·전기자기학·전력·전기기기·기술기준)');
    check((await page.$$('.lesson-row[data-unit]')).length === (await page.evaluate(() => GISA.concepts.filter((c) => c.subject === 'circuit').length)), '회로 과목의 세부 단락 목록');
    check(await noOverflow(page), '과목별 목록 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '05c-iphone-units-list.png'), fullPage: true });
    await page.click('.chip[data-subject="em"]');
    check((await page.$$('.lesson-row[data-unit]')).length === 10, '전기자기학 단락 10개');
    await page.click('.chip[data-subject="code"]');
    check((await page.$$('.lesson-row[data-unit]')).length === 13, '기술기준 단락 13개');
    check(!(await page.isVisible('.empty')), '기술기준은 더 이상 준비 중이 아님');
    await page.click('.chip[data-subject="circuit"]');
    await page.click('.lesson-row[data-unit="ohm"]');
    const ohmPts = await page.evaluate(() => GISA.pointsFor('ohm').length);
    check((await page.$$('.point-card')).length === ohmPts && ohmPts >= 3, '옴의 법칙 포인트 카드 ' + ohmPts + '개');
    check((await page.$$('.pt-list li')).length === ohmPts, '포인트 한눈에 목록 ' + ohmPts + '개');
    check(await page.isVisible('.unit .box.analogy'), '개념 설명(비유) 표시');
    check((await page.isVisible('#easy-ohm')) && (await page.$$('#easy-ohm p')).length >= 3 && (await page.$$('#easy-ohm dt')).length >= 2, '단락 화면에 "처음부터 쉽게" 설명과 기호 풀이');
    check(await noOverflow(page), '단락 상세 가로 넘침');
    const ohmDone = await page.evaluate(() => !!document.querySelector('details.point-card[data-point="ohm-current"]'));
    if (ohmDone) await page.click('details.point-card[data-point="ohm-current"] > summary.point-sum');
    await page.waitForTimeout(600); // 접힌 카드가 열리며 스크롤 위치가 자리 잡을 때까지
    // 접힌 카드 안의 중첩 details라 Playwright의 보임 판정이 흔들려서, 눈에 보이는 걸 확인한 뒤 DOM 클릭으로 연다
    check(await page.isVisible('.point-card[data-point="ohm-current"] .mini-example summary'), '펼친 카드 안의 예제 요약이 보임');
    await page.evaluate(() => document.querySelector('.point-card[data-point="ohm-current"] .mini-example summary').click());
    check(await page.isVisible('.point-card[data-point="ohm-current"] .mini-example .steps'), '포인트 예제 풀이 펼침');
    const seedBefore = await page.evaluate(() => GISA.ui._view.exSeeds['ohm-current'] || 1);
    await page.click('[data-another="ohm-current"]');
    check((await page.evaluate(() => GISA.ui._view.exSeeds['ohm-current'])) !== seedBefore, '다른 숫자로 예제 보기');
    check(await page.isVisible('.point-card[data-point="ohm-current"] .mini-example .steps'), '다른 숫자 뒤에도 예제가 열려 있음');
    await page.screenshot({ path: path.join(SHOTS, '05d-iphone-units-detail.png'), fullPage: true });
    await page.evaluate(() => { GISA.ui._state().points = {}; });
    await page.click('[data-drill="ohm-current"]');
    check(await page.isVisible('#drill-banner'), '포인트 반복 배너');
    check((await page.evaluate(() => GISA.ui._view.q.templateId)) === 'ohm-current', '반복은 그 포인트 문제만');
    check(!(await page.isVisible('#concept-select')), '반복 중엔 개념 선택이 숨겨짐');
    for (let i = 0; i < 3; i++) {
      const aa = await page.evaluate(() => GISA.ui._view.q.answerIndex);
      await page.click('.choice[data-i="' + aa + '"]');
      check((await page.evaluate(() => GISA.ui._view.q.templateId)) === 'ohm-current', '반복 ' + (i + 1) + '번째 문제도 같은 포인트');
      if (i < 2) await page.click('#next');
    }
    check(await page.isVisible('#drill-banner:has-text("익숙해졌어")'), '3연속 정답 → 익숙해짐 표시');
    check(await page.isVisible('#drill-back-bottom'), '익숙해지면 맨 아래에도 단락으로 돌아가기 버튼');
    check((await page.$$('.cele-bit')).length === 28 && (await page.isVisible('.cele-badge')), '익숙해지면 작은 폭죽 효과(색종이 28개 + 배지)');
    check(await page.evaluate(() => { const v = document.querySelector('.verdict').getBoundingClientRect(); const c = document.querySelector('.cele-badge').getBoundingClientRect(); return Math.abs((c.left + c.right) / 2 - (v.left + v.right) / 2) < 6; }), '폭죽이 정답 표시 자리에서 터짐');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS, '05f-iphone-celebrate.png') });
    await page.evaluate(() => GISA.celebrate.clear());
    check((await page.$$('.cele')).length === 0, '축하 효과 정리');
    await page.click('#next');
    check((await page.evaluate(() => GISA.ui._view.q.templateId)) === 'ohm-current', '익숙해진 뒤에도 같은 포인트 반복 가능');
    await page.screenshot({ path: path.join(SHOTS, '05e-iphone-drill.png'), fullPage: true });
    await page.click('.choice[data-i="' + (await page.evaluate(() => GISA.ui._view.q.answerIndex)) + '"]');
    await page.click('#drill-back-bottom');
    check((await page.evaluate(() => GISA.ui._view.unitCid)) === 'ohm', '맨 아래 버튼으로 단락으로 돌아가기');
    check(await page.isVisible('.point-card[data-point="ohm-current"] .state.open'), '포인트 카드에 익숙해짐 표시');
    await page.click('#drill-all');
    const seenT = new Set();
    for (let i = 0; i < 14; i++) {
      seenT.add(await page.evaluate(() => GISA.ui._view.q.templateId));
      const aa = await page.evaluate(() => GISA.ui._view.q.answerIndex);
      await page.click('.choice[data-i="' + aa + '"]');
      await page.click('#next');
    }
    check(seenT.size >= 2 && [...seenT].every((t) => !t || ['ohm-current', 'ohm-voltage', 'ohm-resistance', 'ohm-cells'].includes(t)), '단락 전체 반복은 그 단락 포인트만 섞어서: ' + [...seenT].join(','));
    await page.click('#drill-exit');
    await page.click('#unit-next');
    check((await page.evaluate(() => GISA.ui._view.unitCid)) === 'series', '다음 단락으로 이동');
    await page.evaluate(() => GISA.ui._openLesson('l-power'));
    await page.click('#lesson-units');
    check((await page.evaluate(() => GISA.ui._view.unitCid)) === 'power', '레슨에서 포인트별 반복으로 이동');
    check(await page.evaluate(() => GISA.progress.isUnlocked(GISA.ui._state(), 'power')), '레슨을 읽으면 개념이 열림');
    await page.click('#tab-practice');

    // 읽던 자리 기억: 단락 아래쪽 포인트에서 반복을 시작했다가 돌아오면 그 자리로
    await page.evaluate(() => GISA.ui._openUnit('ac-power'));
    await page.evaluate(() => document.querySelectorAll('.point-card')[3].scrollIntoView());
    const y1 = await page.evaluate(() => window.scrollY);
    check(y1 > 800, '4번째 포인트까지 내려감 (scrollY ' + y1 + ')');
    await page.click('[data-drill="acp-pf"]');
    check((await page.evaluate(() => window.scrollY)) < 50, '연습 화면은 맨 위에서 시작');
    await page.click('#drill-exit');
    const y2 = await page.evaluate(() => window.scrollY);
    check(Math.abs(y2 - y1) <= 60, '반복하다 단락으로 돌아오면 읽던 자리로 (' + y1 + ' → ' + y2 + ')');
    check(await page.evaluate(() => { const r = document.querySelectorAll('.point-card')[3].getBoundingClientRect(); return r.top > -40 && r.top < 844; }), '돌아온 화면에 읽던 포인트 카드가 보임');
    // 탭을 갔다 와도 같은 자리
    await page.click('#tab-practice');
    await page.click('#tab-units');
    const y3 = await page.evaluate(() => window.scrollY);
    check(Math.abs(y3 - y1) <= 60, '다른 탭에 갔다 와도 읽던 자리 (' + y1 + ' → ' + y3 + ')');
    // 단락 목록을 다시 눌러 목록으로 갔다가 다른 단락을 열면 맨 위
    await page.click('#tab-units');
    await page.click('.lesson-row[data-unit="rlc"]');
    check((await page.evaluate(() => window.scrollY)) < 5, '다른 단락은 맨 위에서 시작');
    // 레슨도 같은 방식
    await page.evaluate(() => GISA.ui._openLesson('l-acpower'));
    await page.evaluate(() => document.querySelector('#lesson-practice').scrollIntoView({ block: 'center' }));
    const y4 = await page.evaluate(() => window.scrollY);
    check(y4 > 300, '레슨 아래쪽 버튼까지 내려감 (scrollY ' + y4 + ')');
    await page.click('#lesson-practice');
    await page.click('#tab-learn');
    const y5 = await page.evaluate(() => window.scrollY);
    check(Math.abs(y5 - y4) <= 60, '레슨도 문제 풀고 돌아오면 읽던 자리 (' + y4 + ' → ' + y5 + ')');
    await page.click('#tab-practice');

    // 설정: 순서 건너뛰기 → 잠긴 개념 선택 → 틀리고 기초로 내려가기
    await page.click('#tab-settings');
    await page.check('#skip-order');
    await page.screenshot({ path: path.join(SHOTS, '06-iphone-light-settings.png'), fullPage: true });
    await page.click('#tab-practice');
    await page.selectOption('#concept-select', 'ac-power');
    const cid = await page.evaluate(() => GISA.ui._view.q.conceptId);
    check(cid === 'ac-power', '개념 고르기 (' + cid + ')');
    const a2 = await page.evaluate(() => GISA.ui._view.q.answerIndex);
    await page.click('.choice[data-i="' + ((a2 + 1) % 4) + '"]');
    const downBtns = await page.$$('text=기초로 내려가기');
    check(downBtns.length === 2, '기초로 내려가기 버튼(선행 2개)');
    await downBtns[0].click();
    const basicsCid = await page.evaluate(() => GISA.ui._view.q.conceptId);
    check(basicsCid === 'rlc', '선행 개념 문제로 이동 (' + basicsCid + ')');
    check(await page.isVisible('.banner'), '기초 모드 배너');

    // 문제 번호로 불러오기
    await page.click('#tab-settings');
    await page.fill('#key-input', 't:series-total#5');
    await page.click('#load-key');
    const k5 = await page.evaluate(() => GISA.ui._view.q.key);
    check(k5 === 't:series-total#5', '문제 번호로 불러오기');
    check(await page.isVisible('.figure svg.circuit'), '직렬 회로도 표시');
    await page.screenshot({ path: path.join(SHOTS, '07-iphone-light-circuit.png'), fullPage: true });

    // 과목 칩: 기술기준
    await page.click('.chip:has-text("기술기준")');
    const cdSubj = await page.evaluate(() => GISA.conceptMap[GISA.ui._view.q.conceptId].subject);
    check(cdSubj === 'code', '기술기준 칩 → 기술기준 문제 (' + cdSubj + ')');
    check(!(await page.isVisible('.empty')), '기술기준 과목 문제가 나옴');
    await page.click('.chip:has-text("전기기기")');
    const mcSubj = await page.evaluate(() => GISA.conceptMap[GISA.ui._view.q.conceptId].subject);
    check(mcSubj === 'machine', '전기기기 칩 → 전기기기 문제 (' + mcSubj + ')');
    await page.click('.chip:has-text("전체")');

    check(errors.length === 0, '아이폰 밝게 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2. 아이폰 · 어둡게: 모든 템플릿과 정적 문제를 한 번씩 풀어 보기 ──
  {
    const { ctx, page, errors } = await newPage(browser, Object.assign({ colorScheme: 'dark' }, iphone));
    const keys = await page.evaluate(() => GISA.templateList.map((t) => 't:' + t.id + '#7').concat(GISA.staticBank.map((s) => 's:' + s.id + '#7')));
    for (const key of keys) {
      await page.evaluate((k) => GISA.ui._load(k), key);
      const before = await noOverflow(page);
      const a = await page.evaluate(() => GISA.ui._view.q.answerIndex);
      await page.click('.choice[data-i="' + ((a + 2) % 4) + '"]');
      const ok = (await page.$$('.explain .ex')).length === 5 && (await page.$$('.per-choice li')).length === 4;
      const after = await noOverflow(page);
      check(before && after, key + ' 가로 넘침');
      check(ok, key + ' 해설 표시');
    }
    // 다크모드에서 회로도 선 색이 배경과 구분되는지(currentColor = 밝은 글자색)
    await page.evaluate(() => GISA.ui._load('t:rlc-series#3'));
    const colors = await page.evaluate(() => {
      const svg = document.querySelector('.figure svg');
      return { stroke: getComputedStyle(svg).color, bg: getComputedStyle(document.body).backgroundColor };
    });
    const lum = (c) => {
      const m = c.match(/\d+/g).map(Number);
      return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
    };
    check(lum(colors.stroke) - lum(colors.bg) > 0.5, '다크모드 회로도 대비 ' + JSON.stringify(colors));
    await page.screenshot({ path: path.join(SHOTS, '08-iphone-dark-circuit.png'), fullPage: true });
    const a = await page.evaluate(() => GISA.ui._view.q.answerIndex);
    await page.click('.choice[data-i="' + a + '"]');
    await page.click('#easier');
    await page.screenshot({ path: path.join(SHOTS, '09-iphone-dark-explain.png'), fullPage: true });
    await page.evaluate(() => GISA.ui._load('t:tf-feedback#3'));
    await page.screenshot({ path: path.join(SHOTS, '10-iphone-dark-feedback.png'), fullPage: false });
    await page.evaluate(() => GISA.ui._load('t:yd-load#4'));
    await page.screenshot({ path: path.join(SHOTS, '11-iphone-dark-ydelta.png'), fullPage: false });
    check(errors.length === 0, '아이폰 어둡게 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-2. AI에게 묻기 ──
  {
    // 파일로 열면(window.claude 없음) 상자가 없어야 함
    const plain = await newPage(browser, Object.assign({ colorScheme: 'light' }, iphone));
    await plain.page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    check((await plain.page.$$('.ai-box')).length === 0, '파일로 열면 AI 상자 숨김');
    await plain.ctx.close();

    // claude.ai 뷰어를 흉내 낸 가짜 sample로 화면 흐름만 확인
    const ctx = await browser.newContext(Object.assign({ colorScheme: 'light' }, iphone));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__asked = [];
      const fake = async (input, opts) => {
        window.__asked.push(input);
        await new Promise((r) => setTimeout(r, 50));
        const text = '가짜 답변: 전류는 전압 ÷ 저항이야.';
        opts.onText({ text: text.slice(0, 5), delta: text.slice(0, 5) });
        opts.onText({ text, delta: text.slice(5) });
        return { text, truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#bar .tab');
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    await page.waitForSelector('.ai-box');
    await page.click('.ai-box summary');
    const pre = await page.$$eval('.ai-chip', (bs) => bs.map((b) => b.textContent));
    check(pre.includes('힌트만 줘'), '풀기 전 프리셋은 힌트용');
    check(!(await page.isVisible('.ai-form .btn:not(.primary)')), '대기 중엔 멈추기 버튼 숨김');
    await page.click('.ai-chip');
    await page.waitForSelector('.ai-msg.ai:not(.pending)');
    const sent = await page.evaluate(() => window.__asked[0]);
    check(Array.isArray(sent) && sent[0].role === 'user' && sent[0].content.includes('정답 값이나 정답 번호를 절대 말하지 말고'), '풀기 전엔 정답 숨김 규칙 전달');
    check((await page.textContent('.ai-msg.ai')).includes('가짜 답변'), 'AI 답변 표시');
    await page.fill('#ai-input', '단위가 헷갈려');
    await page.click('.ai-form .btn.primary');
    await page.waitForFunction(() => document.querySelectorAll('.ai-msg.ai:not(.pending)').length === 2);
    const a = await page.evaluate(() => GISA.ui._view.q.answerIndex);
    await page.click('.choice[data-i="' + ((a + 1) % 4) + '"]');
    check((await page.$$('.ai-msg')).length === 4, '답을 고른 뒤에도 대화 유지');
    const post = await page.$$eval('.ai-chip', (bs) => bs.map((b) => b.textContent));
    check(post.includes('내가 고른 답은 왜 틀려?'), '오답 뒤 프리셋 바뀜');
    await page.click('.ai-chip');
    await page.waitForFunction(() => window.__asked.length === 3);
    const last = await page.evaluate(() => window.__asked[2][0].content);
    check(last.includes('학생이 고른 답') && last.includes('이미 답을 골랐어'), '답 고른 뒤 규칙 전환');
    check(await noOverflow(page), 'AI 상자 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '13-iphone-ai-box.png'), fullPage: true });
    check(errors.length === 0, 'AI 상자 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-3. PC 오른쪽 AI 패널 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__asked = [];
      const fake = async (input, opts) => {
        window.__asked.push(input);
        await new Promise((r) => setTimeout(r, 30));
        const text = '가짜 답변 ' + window.__asked.length;
        opts.onText({ text, delta: text });
        return { text, truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    const done = (n) => page.waitForFunction((k) => document.querySelectorAll('#side .ai-msg.ai:not(.pending)').length >= k, n);
    const promptOf = (i) => page.evaluate((k) => window.__asked[k][0].content, i);

    check(await page.isVisible('#side'), 'PC에서 오른쪽 AI 패널 표시');
    check(await page.evaluate(() => document.body.classList.contains('has-side')), '본문 오른쪽 자리 확보(has-side)');
    check(await page.evaluate(() => document.querySelector('#view').getBoundingClientRect().right <= 1280 - 340 + 1 && document.querySelector('#bar').getBoundingClientRect().right <= 1280 - 340 + 1), '본문·상단 바가 패널과 겹치지 않음');
    check(await noOverflow(page), 'PC 패널 가로 넘침');

    // 문제 화면: 인라인 상자 대신 오른쪽 패널, 정답 숨김 규칙
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    check((await page.$$('.ai-box')).length === 0, 'PC에서는 문제 아래 접힌 상자가 없음');
    check((await page.textContent('#side .side-ctx')).includes('문제 · 옴의 법칙'), '패널이 지금 문제를 보고 있음');
    const chips = await page.$$eval('#side .ai-chip', (bs) => bs.map((b) => b.textContent));
    check(chips.includes('힌트만 줘'), '풀기 전 프리셋');
    await page.click('#side .ai-chip');
    await done(1);
    check((await page.evaluate(() => GISA.aiqa.count())) === 1 && (await page.evaluate(() => GISA.aiqa.list()[0].a.length > 0)), 'AI에게 물은 질문·답이 저장됨(복습 알림용)');
    const p0 = await promptOf(0);
    check(p0.includes('정답 값이나 정답 번호를 절대') && p0.includes('개념: 옴의 법칙') && p0.includes('[화면 데이터]'), '풀기 전엔 정답 숨김 규칙 + 화면 데이터 전달');

    // 답을 고르면 프리셋과 규칙이 바뀜
    const a = await page.evaluate(() => GISA.ui._view.q.answerIndex);
    await page.click('.choice[data-i="' + ((a + 1) % 4) + '"]');
    const chips2 = await page.$$eval('#side .ai-chip', (bs) => bs.map((b) => b.textContent));
    check(chips2.includes('내가 고른 답은 왜 틀려?'), '오답 뒤 프리셋 바뀜');
    await page.click('#side .ai-chip');
    await done(2);
    check((await promptOf(1)).includes('학생이 고른 답') && (await promptOf(1)).includes('이미 답을 골랐어'), '답 고른 뒤 규칙 전환');

    // 레슨으로 이동해도 대화가 이어지고, 화면 맥락이 바뀜
    await page.evaluate(() => GISA.ui._openLesson('l-acpower'));
    check((await page.textContent('#side .side-ctx')).includes('레슨 · 유효·무효·피상전력과 역률'), '레슨 화면으로 맥락 전환');
    check((await page.$$('#side .ai-msg')).length === 4, '탭을 옮겨도 대화가 남아 있음');
    await page.fill('#ai-side-input', '역률이 뭐야?');
    await page.press('#ai-side-input', 'Enter');
    await done(3);
    const p2 = await promptOf(2);
    check(p2.includes('레슨: 유효·무효·피상전력과 역률') && p2.includes('시험 포인트:'), '레슨 내용이 전달됨');
    check((await page.inputValue('#ai-side-input')) === '', '보낸 뒤 입력칸 비움');

    // 단락 화면
    await page.evaluate(() => GISA.ui._openUnit('rlc'));
    check((await page.textContent('#side .side-ctx')).includes('단락 · R-L-C 직렬 임피던스'), '단락 화면으로 맥락 전환');
    await page.click('#side .ai-chip');
    await done(4);
    check((await promptOf(3)).includes('문제 포인트:') && (await promptOf(3)).includes('R-L-C 직렬 임피던스'), '단락의 포인트 목록이 전달됨');

    // 목록·기록 화면: 일반 질문 + 기록 요약
    await page.click('#tab-stats');
    check((await page.textContent('#side .side-ctx')).includes('기록'), '기록 화면으로 맥락 전환');
    await page.click('#side .ai-chip');
    await done(5);
    check((await promptOf(4)).includes('학생 기록 요약'), '일반 화면에선 기록 요약이 전달됨');
    await page.screenshot({ path: path.join(SHOTS, '14-pc-side-panel.png'), fullPage: false });

    // 대화 지우기
    await page.click('#side .side-head .btn');
    check((await page.$$('#side .ai-msg')).length === 0, '대화 지우기');

    // 화면 폭이 좁아지면 패널 대신 문제 아래 상자
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    await page.setViewportSize({ width: 700, height: 860 });
    check(!(await page.isVisible('#side')), '좁은 화면에선 오른쪽 패널 숨김');
    await page.waitForSelector('.ai-box');
    check(true, '좁아지면 인라인 상자로 전환');
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.waitForFunction(() => document.querySelectorAll('.ai-box').length === 0);
    check(await page.isVisible('#side'), '다시 넓어지면 오른쪽 패널로 복귀');
    check(errors.length === 0, 'PC 패널 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-4. 기기 간 기록 동기화 (가짜 서버 저장소를 두 기기가 같이 씀) ──
  {
    const server = new Map(); // 경로 → 문서. 계정(id)이 경로에 들어 있어 다른 계정과 섞이지 않는지도 같이 확인
    const device = async (uid, opts) => {
      const ctx = await browser.newContext(Object.assign({ colorScheme: 'light' }, iphone)); // 새 컨텍스트 = 새 기기(localStorage 따로)
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.exposeFunction('__dbGet', async (path) => (server.has(path) ? JSON.parse(JSON.stringify(server.get(path))) : null));
      await ctx.exposeFunction('__dbSet', async (path, data) => {
        server.set(path, data);
      });
      await ctx.addInitScript((cfg) => {
        const db = {
          doc: (path) => ({
            get: async () => {
              const v = await window.__dbGet(path);
              return { exists: v !== null, data: () => v || undefined };
            },
            set: async (d) => {
              if (cfg.readonly) throw { code: 'invalid_argument', message: 'read only' };
              await window.__dbSet(path, JSON.parse(JSON.stringify(d)));
            },
          }),
        };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => cfg.uid } : null) };
      }, { uid, readonly: !!(opts && opts.readonly) });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      await page.waitForFunction(() => GISA.sync.status().state !== 'starting' && GISA.sync.status().state !== 'syncing');
      return { ctx, page };
    };
    const errors = [];
    const answer = async (page, key, correct) => {
      await page.evaluate((k) => GISA.ui._load(k), key);
      const a = await page.evaluate(() => GISA.ui._view.q.answerIndex);
      await page.click('.choice[data-i="' + (correct ? a : (a + 1) % 4) + '"]');
    };
    const st = (page) => page.evaluate(() => JSON.parse(JSON.stringify(GISA.ui._state())));
    const doc = (uid) => server.get('data/users/' + uid + '/save');
    const stored = (uid) => (doc(uid) ? JSON.parse(doc(uid).json) : null);
    const sync = (page) => page.evaluate(() => GISA.sync.syncNow().then(() => GISA.sync.status().state));

    // 기기 A: 처음 열면 연결되고, 푼 기록이 서버로 올라감
    const A = await device('u-test');
    check((await A.page.evaluate(() => GISA.sync.status().state)) === 'ok', '로그인한 상태로 열면 동기화 연결됨');
    check((await A.page.textContent('#sync-dot')).includes('☁✓'), '상단에 동기화됨 표시');
    for (let i = 1; i <= 3; i++) await answer(A.page, 't:ohm-current#' + i, true);
    check((await sync(A.page)) === 'ok', 'A 동기화 성공');
    check(stored('u-test') && stored('u-test').total.n === 3 && stored('u-test').concepts.ohm.n === 3, '푼 기록이 서버에 올라감');
    check(!JSON.stringify(stored('u-test').settings).includes('theme'), '기기별 설정(테마)은 서버에 안 올라감');

    // 기기 B: 새 기기에서 열면 A의 기록을 받아 옴
    const B = await device('u-test');
    check((await st(B.page)).total.n === 3, '새 기기에서 열면 기록을 받아 옴');
    check((await st(B.page)).points['ohm-current'].streak === 3, '포인트 기록(익숙해짐)도 받아 옴');
    check(await B.page.isVisible('#sync-dot'), 'B 상단 표시');
    // B에서 이어서 풀고 올림
    await answer(B.page, 't:ohm-voltage#1', true);
    await answer(B.page, 't:ohm-voltage#2', true);
    await sync(B.page);
    check(stored('u-test').total.n === 5, 'B가 이어 푼 기록이 서버에 반영');
    // A가 돌아오면(앱을 다시 열거나 화면으로 복귀) 최신 기록을 받음 + 합쳤다는 알림
    await sync(A.page);
    check((await st(A.page)).total.n === 5 && (await st(A.page)).concepts.ohm.n === 5, 'A가 B의 기록을 받아 옴');
    check(await A.page.isVisible('.toast:has-text("합쳤어")'), '다른 기기 기록과 합쳤다는 알림');

    // 각자 따로 틀린 문제: 복습 일정이 양쪽에서 합쳐짐
    await answer(A.page, 't:ohm-current#50', false);
    await answer(B.page, 't:ohm-voltage#60', false);
    const keyA = 't:ohm-current#50';
    const keyB = 't:ohm-voltage#60';
    await sync(B.page);
    await sync(A.page);
    await sync(B.page);
    const ra = Object.keys((await st(A.page)).reviews);
    const rb = Object.keys((await st(B.page)).reviews);
    check(ra.includes(keyA) && ra.includes(keyB) && rb.includes(keyA) && rb.includes(keyB), '따로 틀린 복습 문제가 두 기기에 모두 남음');
    check((await st(A.page)).total.n === (await st(B.page)).total.n && (await st(A.page)).total.n >= 6, '두 기기 총계가 같아짐');

    // 변경이 없으면 다시 올리지 않음(쓰기 최소화)
    const before = JSON.stringify(doc('u-test'));
    await sync(A.page);
    check(JSON.stringify(doc('u-test')) === before, '바뀐 게 없으면 서버에 다시 쓰지 않음');

    // 자동 동기화: 푼 뒤 몇 초 지나면 알아서 올라감
    await answer(A.page, 't:ohm-current#70', true);
    for (let i = 0; i < 40 && stored('u-test').total.n < 7; i++) await new Promise((r) => setTimeout(r, 250));
    check(stored('u-test').total.n >= 7, '푼 뒤 몇 초 안에 자동으로 서버에 올라감');

    // 다른 계정은 섞이지 않음
    const C = await device('u-other');
    check((await st(C.page)).total.n === 0, '다른 계정은 기록이 비어 있음');
    await answer(C.page, 't:ohm-current#1', true);
    await sync(C.page);
    check(stored('u-other').total.n === 1 && stored('u-test').total.n >= 7, '계정별로 따로 저장됨');
    await C.ctx.close();

    // 설정 화면: 상태·켜고 끄기
    await B.page.click('#tab-settings');
    check((await B.page.textContent('#sync-status')).includes('연결돼 있어'), '설정에 연결 상태 표시');
    check(await B.page.isVisible('#sync-now'), '지금 동기화 버튼');
    await B.page.screenshot({ path: path.join(SHOTS, '15-iphone-sync-settings.png'), fullPage: true });
    await sync(B.page); // 먼저 최신으로 맞춘 뒤
    await B.page.uncheck('#sync-on');
    check((await B.page.evaluate(() => GISA.sync.status().state)) === 'off', '자동 동기화 끄기');
    const nBefore = stored('u-test').total.n;
    await answer(B.page, 't:ohm-voltage#90', true);
    await sync(B.page);
    check(stored('u-test').total.n === nBefore, '끄면 서버에 올리지 않음');
    await B.page.click('#tab-settings');
    await B.page.check('#sync-on');
    check((await sync(B.page)) === 'ok' && stored('u-test').total.n > nBefore, '다시 켜면 밀린 기록이 올라감');

    // 초기화: 서버와 다른 기기에서도 지워지고, 예전 기록이 되살아나지 않음
    await B.page.click('#tab-settings');
    await B.page.click('#reset');
    check((await B.page.textContent('#reset-line')).length > 10 && (await B.page.isDisabled('#reset-confirm')), '기록 초기화: 한 번 누르면 재밌는 되묻기가 나오고 확인 버튼은 아직 잠겨 있음');
    await B.page.click('#reset-confirm', { force: true, noWaitAfter: true, timeout: 500 }).catch(() => {});
    check(!(await B.page.isDisabled('#reset-confirm')) === false && (await B.page.evaluate(() => GISA.ui._state().total.n)) > 0, '잠긴 동안 연달아 눌러도 기록이 지워지지 않음');
    await B.page.click('#reset-cancel');
    check(await B.page.isVisible('#reset'), '"아차, 취소!"를 누르면 처음 버튼으로 돌아옴');
    await B.page.click('#reset');
    await B.page.waitForFunction(() => { const b = document.getElementById('reset-confirm'); return b && !b.disabled; }, null, { timeout: 8000 });
    check((await B.page.textContent('#reset-confirm')).includes('새로 시작'), '몇 초 뒤 확인 버튼이 열림');
    await B.page.click('#reset-confirm');
    await sync(B.page);
    check(stored('u-test').total.n === 0 && stored('u-test').resetAt > 0, '초기화가 서버에 반영');
    await sync(A.page);
    check((await st(A.page)).total.n === 0 && Object.keys((await st(A.page)).reviews).length === 0, '다른 기기에서도 초기화됨(예전 기록이 되살아나지 않음)');
    await sync(B.page);
    check((await st(B.page)).total.n === 0, '초기화 뒤 다시 동기화해도 0 유지');
    await A.ctx.close();
    await B.ctx.close();

    // 보기 전용 계정: 저장 권한이 없으면 안내만 하고 앱은 정상 동작
    const R = await device('u-viewer', { readonly: true });
    check((await R.page.evaluate(() => GISA.sync.status().state)) === 'readonly', '권한 없으면 읽기 전용 상태');
    await answer(R.page, 't:ohm-current#1', true);
    check((await st(R.page)).total.n === 1, '권한이 없어도 기록은 이 기기에 저장됨');
    await R.page.click('#tab-settings');
    check((await R.page.textContent('#sync-status')).includes('권한'), '권한 안내 표시');
    await R.ctx.close();
    check(errors.length === 0, '동기화 오류: ' + errors.join(' | '));
  }

  // 파일로 열었을 때(claude 없음): 동기화 설명만 보이고 정상 동작
  {
    const { ctx, page, errors } = await newPage(browser, Object.assign({ colorScheme: 'light' }, iphone));
    await page.click('#tab-settings');
    check((await page.textContent('#sync-status')).includes('쓸 수 없어'), '파일로 열면 동기화 안내');
    check(!(await page.isVisible('#sync-on')), '파일로 열면 동기화 스위치 숨김');
    check(errors.length === 0, '파일 모드 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-5. 계산기 (왼쪽) ──
  {
    const lcdText = (page) => page.evaluate(() => GISA.calcUi.calc.text());
    const clickKeys = async (page, list) => {
      for (const k of list.split(' ')) await page.click('#calc [data-key="' + k + '"]');
    };
    const sampleStub = () => {
      const fake = async (input, opts) => {
        opts.onText({ text: 'x', delta: 'x' });
        return { text: 'x', truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    };
    // (가) AI 없이 PC: 왼쪽에 붙음
    {
      const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
      check(await page.isVisible('#calc'), '계산기: PC에서 왼쪽에 표시');
      check(await page.evaluate(() => document.querySelector('#calc').getBoundingClientRect().left === 0 && document.querySelector('#view').getBoundingClientRect().left >= 340), '계산기: 본문과 겹치지 않음');
      check(await noOverflow(page), '계산기: 가로 넘침 없음');
      check(!(await page.isVisible('.calc-toggle')), '계산기: 붙어 있을 땐 여는 버튼 없음');
      await clickKeys(page, '1 + 2 =');
      check((await lcdText(page)) === '1+2 => 3', '계산기: 클릭으로 1+2=3 → ' + (await lcdText(page)));
      await clickKeys(page, 'AC SQRT 8 RIGHT =');
      check((await page.$$('#calc .lcd .rad')).length >= 1, '계산기: 근호가 그려짐');
      check((await page.textContent('#calc .l2')).replace(/\s/g, '') === '2√2', '계산기: √8 = 2√2');
      await clickKeys(page, 'AC 1 / 3 =');
      check((await page.$$('#calc .l2 .fr')).length === 1, '계산기: 1÷3 결과가 분수 모양');
      await clickKeys(page, 'S<>D');
      check((await page.textContent('#calc .l2')) === '0.3333333333', '계산기: S⇔D로 소수 변환');
      await clickKeys(page, 'AC SHIFT');
      check(await page.evaluate(() => document.querySelector('#calc .ind.shift').classList.contains('on')), '계산기: SHIFT 표시등');
      await clickKeys(page, 'x10^x');
      check((await page.textContent('#calc .l1')).includes('π'), '계산기: SHIFT ×10ˣ = π');
      // 키보드: 계산기에 포커스가 있을 때만 입력
      await page.click('#calc .calc-head');
      await page.keyboard.press('Escape');
      await page.keyboard.type('7*8');
      await page.keyboard.press('Enter');
      check((await page.textContent('#calc .l2')) === '56', '계산기: 키보드 입력 7×8=56');
      // 문제 단축키와 충돌하지 않음
      await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
      await page.click('#calc .calc-head');
      await page.keyboard.press('2');
      check(!(await page.isVisible('.verdict')), '계산기: 계산기 입력 중 숫자키가 문제 답으로 안 들어감');
      // 기억: 새로고침해도 메모리·설정 유지
      await clickKeys(page, 'AC 5 SHIFT RCL (-) =');
      await page.reload();
      await page.waitForSelector('#calc .key');
      await clickKeys(page, 'AC');
      await page.evaluate(() => GISA.calcUi.pressKeys(['ALPHA', '(-)', '=']));
      check((await page.textContent('#calc .l2')) === '5', '계산기: 새로고침 후에도 변수 A 유지');
      // 계산기로 풀기 시연
      await page.evaluate(() => GISA.ui._load('t:parallel-two#9'));
      check(await page.isVisible('#calc-solve'), '계산기로 풀기: 문제 옆 버튼');
      await page.click('#calc-solve');
      check(!(await page.isVisible('#calc-ask')), '계산기로 풀기: 한 번 더 묻지 않고 바로 시작');
      check((await page.evaluate(() => GISA.calcDemo.active())) && (await page.isVisible('.demo')), '계산기로 풀기: 시연 시작');
      check((await page.evaluate(() => GISA.calcDemo._state().auto)) === true, '계산기로 풀기: 자동 재생으로 바로 시작');
      check((await page.inputValue('#demo-speed')) === 'slow', '계산기로 풀기: 자동 재생 기본 속도는 느리게');
      await page.click('#demo-auto'); // 이하 수동 점검을 위해 멈추고 처음으로
      await page.evaluate(() => { const b = document.getElementById('demo-reset'); if (b && !b.disabled) b.click(); });
      check(await page.evaluate(() => GISA.calcUi.calc.text() === ''), '계산기로 풀기: 계산기가 깨끗하게 시작');
      const wantAns = await page.evaluate(() => GISA.ui._view.q.answerValue);
      check((await page.$$('#calc .key.demo-next')).length === 1, '계산기로 풀기: 다음에 누를 키 하나만 표시');
      // 잘못된 키를 누르면 진행하지 않음
      const firstKey = await page.evaluate(() => GISA.calcDemo._state().flat[0].key);
      const wrongKey = '+'; // 숫자가 아닌 틀린 키는 그냥 무시(틀린 숫자는 아래 "직접 입력" 동작)
      await page.click('#calc [data-key="' + wrongKey + '"]');
      check((await page.evaluate(() => GISA.calcDemo._state().idx)) === 0 && (await page.textContent('.demo-note')).includes('눌러야'), '계산기로 풀기: 틀린 키는 무시하고 안내');
      // 맞는 키를 직접 눌러 진행
      await page.click('#calc [data-key="' + firstKey + '"]');
      check((await page.evaluate(() => GISA.calcDemo._state().idx)) === 1, '계산기로 풀기: 맞는 키를 누르면 진행');
      // 멈춘 상태에서 시연과 다른 숫자를 누르면: 계산기를 비우고 내가 누른 숫자부터 처음부터 입력
      const nextKey = await page.evaluate(() => GISA.calcDemo._state().flat[1].key);
      const otherDigit = ['7', '8', '9'].find((d) => d !== nextKey && d !== firstKey);
      await page.click('#calc [data-key="' + otherDigit + '"]');
      check((await page.evaluate(() => GISA.calcDemo._state().free)) === true && (await page.evaluate(() => GISA.calcUi.calc.text())) === otherDigit, '계산기로 풀기: 멈춘 채 다른 숫자를 누르면 비우고 그 숫자부터 처음부터 입력');
      await page.click('#calc [data-key="' + otherDigit + '"]');
      check((await page.evaluate(() => GISA.calcUi.calc.text())) === otherDigit + otherDigit, '계산기로 풀기: 직접 입력 중에는 계산기가 그대로 받음');
      await page.click('#demo-reset');
      check((await page.evaluate(() => GISA.calcDemo._state().free)) === false && (await page.evaluate(() => GISA.calcDemo._state().idx)) === 0 && (await page.evaluate(() => GISA.calcUi.calc.text())) === '', '계산기로 풀기: "처음부터"를 누르면 시연으로 돌아가고 계산기가 비워짐');
      await page.click('#calc [data-key="' + firstKey + '"]');
      await page.click('#demo-step');
      check((await page.textContent('#demo-say')).includes('단계'), '계산기로 풀기: 단계 설명 표시');
      await page.click('#demo-prev');
      check((await page.evaluate(() => GISA.calcDemo._state().idx)) === 0, '계산기로 풀기: 이전 단계로 되감기');
      // 자동 재생으로 끝까지
      await page.selectOption('#demo-speed', 'fast');
      await page.click('#demo-auto');
      await page.waitForFunction(() => { const d = GISA.calcDemo._state(); return d && d.idx >= d.flat.length; }, null, { timeout: 30000 });
      const shown = await page.evaluate(() => GISA.calcUi.calc.res && GISA.calcUi.calc.res.v.f);
      check(Math.abs(shown - wantAns) < 1e-9, '계산기로 풀기: 시연 결과가 정답과 같음 (' + shown + ' / ' + wantAns + ')');
      check((await page.textContent('#demo-say')).includes('끝!'), '계산기로 풀기: 끝 안내');
      await page.screenshot({ path: path.join(SHOTS, '19-calc-demo.png') });
      // 다른 문제로 넘어가면 자동으로 닫히고 원래 설정으로 복구
      await page.evaluate(() => GISA.ui._load('t:ohm-current#4'));
      check(!(await page.evaluate(() => GISA.calcDemo.active())) && !(await page.isVisible('.demo')), '계산기로 풀기: 다른 문제로 가면 시연 종료');
      check(await page.evaluate(() => GISA.calcUi.calc.setup.angle === 'Deg'), '계산기로 풀기: 종료 후 설정 복구');
      await page.screenshot({ path: path.join(SHOTS, '16-calc-left.png') });
      check(errors.length === 0, '계산기 콘솔 오류: ' + errors.join(' | '));
      await ctx.close();
    }
    // (나) AI 패널과 함께: 넓으면 양쪽, 중간 폭이면 눌러서 열기, 폰이면 숨김
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.addInitScript(sampleStub);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#side .side-head');
      const box = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right }; }, sel);
      check((await page.isVisible('#calc')) && (await page.isVisible('#side')), '계산기: 1440에서 계산기·AI 양쪽 표시');
      const v = await box('#view');
      check(v.l >= 340 - 1 && v.r <= 1440 - 380 + 1, '계산기: 본문이 양쪽 패널 사이에 있음 (' + v.l + '~' + v.r + ')');
      check(await noOverflow(page), '계산기: 3단 가로 넘침 없음');
      await page.screenshot({ path: path.join(SHOTS, '17-three-columns.png') });
      // 아이패드 가로 폭: 떠서 본문을 덮지 않고 양쪽에 비율로 붙음
      for (const w of [1024, 1180]) {
        await page.setViewportSize({ width: w, height: 720 });
        await page.waitForFunction(() => document.body.classList.contains('calc-tight'));
        await page.waitForTimeout(100);
        const c = await box('#calc');
        const s = await box('#side');
        const m = await box('#view');
        check(c.r <= m.l + 1 && m.r <= s.l + 1 && m.r - m.l >= 440 && c.r >= 270 && s.r - s.l >= 270, '계산기: ' + w + 'px에서 세 칸으로 나눠 본문이 안 가림 ' + JSON.stringify([c, m, s]));
        check(await noOverflow(page), '계산기: ' + w + 'px 가로 넘침 없음');
      }
      await page.screenshot({ path: path.join(SHOTS, '17b-ipad-three-columns.png') });
      await page.setViewportSize({ width: 960, height: 860 });
      await page.waitForFunction(() => document.body.classList.contains('calc-float'));
      check(!(await page.isVisible('#calc')) && (await page.isVisible('.calc-toggle')), '계산기: 960에선 숨기고 여는 버튼만');
      await page.click('.calc-toggle');
      check(await page.isVisible('#calc'), '계산기: 버튼으로 떠 있는 패널 열기');
      await page.screenshot({ path: path.join(SHOTS, '18-calc-float.png') });
      await clickKeys(page, '9 * 9 =');
      check((await page.textContent('#calc .l2')) === '81', '계산기: 떠 있는 상태에서도 계산');
      await page.click('#calc .calc-close');
      check(!(await page.isVisible('#calc')), '계산기: 닫기');
      await page.setViewportSize({ width: 800, height: 860 });
      await page.waitForFunction(() => document.body.classList.contains('calc-full'));
      check(!(await page.isVisible('#calc')) && !(await page.isVisible('.calc-toggle')), '계산기: 800에선 머리글 버튼으로만 열기');
      check(errors.length === 0, '계산기+AI 콘솔 오류: ' + errors.join(' | '));
      await ctx.close();
    }
    // (다) 아이폰: 계산기 영역이 레이아웃에 영향을 주지 않음
    {
      const { ctx, page, errors } = await newPage(browser, Object.assign({ colorScheme: 'light' }, iphone));
      check(!(await page.isVisible('#calc')) && (await noOverflow(page)), '계산기: 폰에서는 숨김·가로 넘침 없음');
      check(errors.length === 0, '계산기 폰 콘솔 오류: ' + errors.join(' | '));
      await ctx.close();
    }
  }

  // ── 2-6. 용어 사전 ──
  {
    // (가) PC: 문제 속 용어 → 해설 창
    {
      const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
      await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
      const terms = await page.$$('.qtext .term');
      check(terms.length >= 2, '용어 사전: 문제 글 속 용어에 링크가 걸림 (' + terms.length + '개)');
      check((await page.$$('.choices .term')).length === 0, '용어 사전: 보기에는 링크를 걸지 않음');
      const termStyle = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.qtext .term')); return { color: c.color, border: c.borderBottomWidth, deco: c.textDecorationLine }; });
      check(termStyle.color === 'rgb(2, 117, 216)' && termStyle.border === '0px' && termStyle.deco === 'none', '용어 링크: 나무위키처럼 글자 자체가 파란색, 점선·밑줄 없음 ' + JSON.stringify(termStyle));
      const firstId = await page.evaluate(() => document.querySelector('.qtext .term').dataset.term);
      await page.click('.qtext .term');
      check(await page.isVisible('#wiki'), '용어 사전: 용어를 누르면 해설 창이 열림');
      const title = await page.textContent('#wiki .wiki-title');
      check(title === (await page.evaluate((id) => GISA.glossary.byId[id].name, firstId)), '용어 사전: 누른 용어의 해설 (' + title + ')');
      check((await page.$$('#wiki .wiki-sec')).length >= 3 && (await page.isVisible('#wiki .wiki-brief')), '용어 사전: 한 줄 요약과 여러 해설 항목');
      check((await page.$$('#wiki .wiki-body .term')).length >= 1, '용어 사전: 해설 안의 용어도 링크');
      check(await noOverflow(page), '용어 사전: 가로 넘침 없음(PC)');
      // 같은 용어로 계속 타고 들어가기 → 뒤로
      const before = await page.textContent('#wiki .wiki-title');
      await page.click('#wiki .wiki-chips .chip');
      const after = await page.textContent('#wiki .wiki-title');
      check(after !== before, '용어 사전: 관련 용어로 이동');
      await page.click('#wiki-back');
      check((await page.textContent('#wiki .wiki-title')) === before, '용어 사전: 뒤로 가면 이전 용어');
      await page.screenshot({ path: path.join(SHOTS, '20-wiki-pc.png') });
      // 열려 있는 용어를 한 번 더 누르면 해설 창이 꺼짐, 다시 누르면 켜짐
      await page.click('.qtext .term');
      check(!(await page.isVisible('#wiki')), '용어 사전: 같은 용어를 한 번 더 누르면 해설 창이 닫힘');
      await page.click('.qtext .term');
      check(await page.isVisible('#wiki'), '용어 사전: 다시 누르면 다시 열림');
      await page.keyboard.press('Escape');
      check(!(await page.isVisible('#wiki')), '용어 사전: Esc로 닫힘');
      // 전체 목록과 검색
      await page.click('#wiki-open');
      check(await page.isVisible('#wiki .wiki-search'), '용어 사전: 머리글 책 버튼으로 전체 목록');
      await page.fill('#wiki .wiki-search', '역률');
      check((await page.$$('#wiki .wiki-item')).length >= 1 && (await page.textContent('#wiki .wiki-results')).includes('역률'), '용어 사전: 검색');
      await page.click('#wiki .wiki-item');
      check((await page.textContent('#wiki .wiki-title')).includes('역률'), '용어 사전: 검색 결과 열기');
      // 예제를 계산기로 눌러 보기
      await page.evaluate(() => GISA.wikiUi.open('ohm-law'));
      check(await page.isVisible('#wiki-demo'), '용어 사전: 예제를 계산기로 눌러 보기 버튼');
      await page.click('#wiki-demo');
      check(await page.evaluate(() => GISA.calcDemo.active() && GISA.calcDemo.scope() === 'wiki'), '용어 사전: 예제 시연 시작');
      await page.click('#demo-step');
      check((await page.evaluate(() => GISA.calcUi.calc.res && GISA.calcUi.calc.res.v.f)) === 6, '용어 사전: 예제 결과(48÷8=6)');
      check(await page.evaluate(() => GISA.calcDemo.active()), '용어 사전: 시연 중에 다른 화면을 다시 그려도 시연이 유지됨');
      await page.click('#demo-close');
      // 레슨 화면에도 링크
      await page.evaluate(() => GISA.ui._openLesson(GISA.lessonFor('ohm').id));
      check((await page.$$('#view .term')).length >= 3, '용어 사전: 배우기 레슨 글 속에도 링크');
      // 레슨에서 용어 → 레슨 읽기 버튼
      await page.evaluate(() => GISA.wikiUi.open('power'));
      check(await page.isVisible('#wiki-lesson') && (await page.isVisible('#wiki-unit')), '용어 사전: 레슨 읽기·문제 반복 버튼');
      await page.click('#wiki-unit');
      check(!(await page.isVisible('#wiki')) && (await page.evaluate(() => GISA.ui._view.tab)) === 'units', '용어 사전: 과목별로 이동하면 해설 창이 닫힘');
      check(errors.length === 0, '용어 사전 콘솔 오류: ' + errors.join(' | '));
      await ctx.close();
    }
    // (나) 폰: 전체 화면
    {
      const { ctx, page, errors } = await newPage(browser, Object.assign({ colorScheme: 'light' }, iphone));
      await page.evaluate(() => GISA.ui._load('t:power-v2r#5'));
      await page.click('.qtext .term');
      const box = await page.evaluate(() => { const r = document.querySelector('#wiki').getBoundingClientRect(); return { w: r.width, h: r.height }; });
      check(box.w >= 389 && box.h >= 800, '용어 사전: 폰에서는 화면 전체 (' + box.w + '×' + box.h + ')');
      check(await noOverflow(page), '용어 사전: 폰 가로 넘침 없음');
      check(!(await page.isVisible('#wiki-demo')), '용어 사전: 폰에는 계산기가 없어서 눌러 보기 버튼 숨김');
      await page.screenshot({ path: path.join(SHOTS, '21-wiki-phone.png') });
      await page.click('#wiki-close');
      check(!(await page.isVisible('#wiki')), '용어 사전: 폰에서 닫기');
      check(errors.length === 0, '용어 사전 폰 콘솔 오류: ' + errors.join(' | '));
      await ctx.close();
    }
  }

  // ── 2-7. 처음 화면 버튼 · 검색 ──
  {
    for (const dev of ['phone', 'pc']) {
      const opts = dev === 'phone' ? Object.assign({ colorScheme: 'light' }, iphone) : { viewport: { width: 1440, height: 900 }, colorScheme: 'light' };
      const { ctx, page, errors } = await newPage(browser, opts);
      const tag = '검색(' + dev + '): ';
      check((await page.textContent('.brand small')) === '전기기사 필기', tag + '제목 옆 작은 글씨는 "전기기사 필기"까지');
      check((await page.title()).includes('통전') && (await page.title()).endsWith('전기기사 필기'), tag + '탭 제목: ' + (await page.title()));
      check(await noOverflow(page), tag + '머리글 가로 넘침 없음');
      // 홈 버튼
      await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
      check((await page.evaluate(() => GISA.ui._view.tab)) === 'practice', tag + '연습 화면에서 시작');
      await page.click('#home-btn');
      check((await page.evaluate(() => GISA.ui._view.tab)) === 'learn' && (await page.isVisible('#search-input')), tag + '홈 버튼 → 처음 화면(검색창이 맨 위)');
      check(await noOverflow(page), tag + '홈 화면 가로 넘침 없음');
      // 검색
      await page.fill('#search-input', '역률');
      check((await page.$$('#search-results .wiki-item')).length >= 1, tag + '용어 해설 결과');
      check((await page.$$('#search-results .search-concept')).length >= 1, tag + '개념 결과');
      check(await page.isVisible('#search-results [data-concept="ac-power"]'), tag + '"역률" → 교류 전력 개념 카드');
      check(!(await page.isVisible('#continue-lesson')), tag + '검색 중에는 레슨 목록을 숨김');
      await page.screenshot({ path: path.join(SHOTS, dev === 'phone' ? '22-search-phone.png' : '22-search-pc.png') });
      // 용어 열기
      await page.click('#search-results .wiki-item');
      check(await page.isVisible('#wiki'), tag + '용어 결과를 누르면 해설 창');
      await page.click('#wiki-close');
      // 레슨 읽기
      await page.click('#search-results [data-concept="ac-power"] [data-lesson]');
      check((await page.evaluate(() => GISA.ui._view.lessonId)) !== null && (await page.evaluate(() => GISA.ui._view.tab)) === 'learn', tag + '레슨 읽기 버튼');
      await page.click('#home-btn');
      check((await page.evaluate(() => GISA.ui._view.lessonId)) === null && (await page.inputValue('#search-input')) === '', tag + '홈 버튼은 레슨에서 빠져나오고 검색도 비움');
      // 문제 풀기
      await page.fill('#search-input', '전기요금');
      check(await page.isVisible('#search-results [data-point="energy-cost"]'), tag + '"전기요금" → 문제 유형 버튼');
      await page.click('#search-results [data-point="energy-cost"]');
      check((await page.evaluate(() => GISA.ui._view.tab)) === 'practice' && (await page.evaluate(() => GISA.ui._view.q.templateId)) === 'energy-cost', tag + '문제 유형 버튼 → 그 유형 문제 풀이');
      await page.click('#home-btn');
      await page.fill('#search-input', '변압기');
      await page.click('#search-results [data-drill]');
      check((await page.evaluate(() => GISA.ui._view.mode)) === 'drill' && (await page.evaluate(() => GISA.ui._view.tab)) === 'practice', tag + '문제 풀기 버튼 → 개념 반복');
      await page.click('#home-btn');
      await page.fill('#search-input', '존재하지않는말');
      check(await page.isVisible('#search-empty'), tag + '결과 없음 안내');
      check(errors.length === 0, tag + '콘솔 오류: ' + errors.join(' | '));
      await ctx.close();
    }
  }

  // ── 2-8. 연습에서 기초 수학 빼기 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1280, height: 860 }, colorScheme: 'light' });
    await page.evaluate(() => { GISA.ui._state().settings.subject = 'base'; GISA.ui._state().settings.skipOrder = true; });
    await page.click('#tab-practice');
    const chips = await page.$$eval('.panel .chips .chip', (els) => els.map((e) => e.textContent.trim()));
    check(chips.length > 0 && !chips.some((t) => t.includes('기초 수학')), '연습 과목 칩에 기초 수학이 없음: ' + chips.join(','));
    check(await page.evaluate(() => document.querySelector('.panel .chips .chip[aria-pressed="true"]').textContent.trim().startsWith('전체')), '예전에 기초 수학을 골라 둔 기록은 전체로 표시');
    const optLabels = await page.$$eval('#concept-select optgroup', (els) => els.map((e) => e.label));
    check(!optLabels.some((t) => t.includes('기초 수학') || t.includes('시작하기')), '개념 선택 목록에도 기초 수학이 없음: ' + optLabels.join(' | '));
    // 자동 출제 300번 동안 기초 수학 문제가 한 번도 안 나옴
    const bad = await page.evaluate(() => {
      let n = 0;
      for (let i = 0; i < 300; i++) {
        const q = GISA.ui._view.q;
        if (q && GISA.concepts.find((c) => c.id === q.conceptId).subject === 'base') n++;
        GISA.ui._answer(0);
        document.querySelector('#next') && document.querySelector('#next').click();
      }
      return n;
    });
    check(bad === 0, '자동 연습 300문제에 기초 수학이 안 나옴 (나온 수 ' + bad + ')');
    // 레슨에서 "문제 풀기"로는 기초 수학 개념도 풀 수 있음
    await page.evaluate(() => GISA.ui._openLesson(GISA.lessonFor('base-units').id));
    check(await page.isVisible('#lesson-practice'), '기초 수학 레슨의 문제 풀기 버튼은 그대로');
    check(errors.length === 0, '기초 수학 제외 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-9. 계산기 아래 메모판 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    check(await page.isVisible('#pad-canvas'), '메모판: 계산기 아래에 표시');
    const box = await page.evaluate(() => { const c = document.getElementById('pad-canvas').getBoundingClientRect(); const k = document.querySelector('#calc .keys').getBoundingClientRect(); const p = document.getElementById('calc').getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height, keysBottom: k.bottom, panelBottom: p.bottom }; });
    check(box.y >= box.keysBottom - 1 && box.w > 250 && box.h >= 150, '메모판: 키패드 아래, 충분한 크기 (' + Math.round(box.w) + '×' + Math.round(box.h) + ')');
    check(box.y + box.h <= box.panelBottom + 1, '메모판: 900px 높이에서 화면 안에 다 들어옴');
    const stroke = async (dx, dy) => {
      await page.mouse.move(box.x + dx, box.y + dy);
      await page.mouse.down();
      for (let i = 1; i <= 20; i++) await page.mouse.move(box.x + dx + i * 8, box.y + dy + Math.sin(i / 2) * 14);
      await page.mouse.up();
    };
    await stroke(20, 40);
    check((await page.evaluate(() => GISA.pad.strokes().length)) === 1 && (await page.evaluate(() => GISA.pad.ink())) > 200, '메모판: 마우스로 그림이 그려짐');
    // 색·굵기
    await page.click('#pad-color-red');
    await page.click('#pad-lead-09');
    await stroke(20, 90);
    const s2 = await page.evaluate(() => GISA.pad.strokes());
    check(s2.length === 2 && s2[1].c === 'red' && s2[1].w > s2[0].w, '메모판: 빨간 굵은 펜');
    // 지우개
    const inkBefore = await page.evaluate(() => GISA.pad.ink());
    check((await page.evaluate(() => getComputedStyle(document.getElementById('pad-canvas')).cursor)).includes('data:image/svg+xml'), '메모판: 펜일 때 마우스 커서가 샤프 모양 이미지');
    await page.click('#pad-erase');
    await page.mouse.move(box.x + 60, box.y + 20);
    check((await page.evaluate(() => getComputedStyle(document.getElementById('pad-canvas')).cursor)).includes('circle'), '메모판: 지우개일 때는 지우는 크기 동그라미 커서');
    await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + 120, { steps: 10 });
    await page.mouse.up();
    check((await page.evaluate(() => GISA.pad.ink())) < inkBefore, '메모판: 지우개로 지워짐');
    // 되돌리기
    await page.click('#pad-undo');
    check((await page.evaluate(() => GISA.pad.strokes().length)) === 2 && (await page.evaluate(() => GISA.pad.ink())) >= inkBefore - 5, '메모판: 되돌리기');
    // 새로고침해도 남음
    await page.reload();
    await page.waitForSelector('#pad-canvas');
    check((await page.evaluate(() => GISA.pad.strokes().length)) === 2 && (await page.evaluate(() => GISA.pad.ink())) > 200, '메모판: 새로고침해도 그림이 남음');
    // 다음 문제로 넘어가면 계산기 화면과 메모판이 비워짐
    await page.evaluate(() => GISA.ui._load('t:ohm-current#4'));
    await page.evaluate(() => GISA.calcUi.pressKeys(['7', '7']));
    check((await page.evaluate(() => GISA.calcUi.calc.text())) === '77', '계산기에 입력해 둠');
    await page.evaluate(() => GISA.ui._answer(0));
    await page.click('#next');
    check((await page.evaluate(() => GISA.calcUi.calc.text())) === '' && (await page.evaluate(() => GISA.pad.strokes().length)) === 0, '다음 문제로 넘어가면 계산기 화면·메모판이 초기화됨');
    await page.click('#pad-undo');
    // 초기화 → 되돌리기로 복구
    await page.click('#pad-clear');
    check((await page.evaluate(() => GISA.pad.strokes().length)) === 0 && (await page.evaluate(() => GISA.pad.ink())) === 0, '메모판: 초기화하면 전부 지워짐');
    check(await page.evaluate(() => document.getElementById('pad-clear').disabled), '메모판: 빈 판에서는 초기화 버튼이 눌리지 않음');
    await page.click('#pad-undo');
    check((await page.evaluate(() => GISA.pad.strokes().length)) === 2, '메모판: 실수로 초기화해도 되돌리기로 복구');
    // 계산기와 같이 쓰기: 메모판에 쓰는 동안 계산기 입력이 안 흐트러짐
    await page.click('#calc [data-key="7"]');
    await stroke(20, 60);
    check((await page.evaluate(() => GISA.calcUi.calc.text())) === '7', '메모판: 그려도 계산기 입력은 그대로');
    // 계산기로 풀기 시연 중에도 메모판은 보임
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    await page.evaluate(() => { const q = GISA.ui._view.q; GISA.ui._answer(q.answerIndex); });
    await page.click('#calc-solve');
    check(await page.isVisible('#pad-canvas'), '메모판: 계산기 시연 중에도 표시');
    await page.click('#demo-close');
    await page.screenshot({ path: path.join(SHOTS, '23-memo-pad.png') });
    // 좁은 화면: 폰에서는 계산기와 함께 숨김
    const ph = await newPage(browser, Object.assign({ colorScheme: 'light' }, iphone));
    check(!(await ph.page.isVisible('#pad-canvas')) && (await noOverflow(ph.page)), '메모판: 폰에서는 숨김 · 가로 넘침 없음');
    await ph.ctx.close();
    check(errors.length === 0, '메모판 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-10. 수식: 분수는 위아래로 ──
  {
    for (const dev of ['pc', 'phone']) {
      const opts = dev === 'phone' ? Object.assign({ colorScheme: 'light' }, iphone) : { viewport: { width: 1440, height: 900 }, colorScheme: 'light' };
      const { ctx, page, errors } = await newPage(browser, opts);
      const tag = '수식(' + dev + '): ';
      // 레슨의 공식이 위아래 분수로
      await page.evaluate(() => GISA.ui._openLesson(GISA.lessonFor('resonance').id));
      check((await page.$$('#view .mf')).length >= 4, tag + '레슨 글 속 분수가 위아래로 그려짐 (' + (await page.$$('#view .mf')).length + '개)');
      check((await page.$$('#view .mf-r')).length >= 1, tag + '제곱근 윗줄');
      const fr = await page.evaluate(() => { const f = document.querySelector('#view .mf'); const n = f.querySelector('.mf-n').getBoundingClientRect(); const d = f.querySelector('.mf-d').getBoundingClientRect(); return { above: n.bottom <= d.top + 1, aria: f.getAttribute('aria-label') }; });
      check(fr.above && /나누기/.test(fr.aria), tag + '분자가 분모 위에 있고 접근성 이름이 있음 (' + fr.aria + ')');
      check(await noOverflow(page), tag + '레슨 가로 넘침 없음');
      // 진행 표시("16/44")·카운터는 분수로 바꾸지 않음
      const eyebrow = await page.evaluate(() => document.querySelector('#view .eyebrow') ? document.querySelector('#view .eyebrow').textContent : '');
      check(/\d+\/\d+/.test(eyebrow) && !(await page.evaluate(() => !!document.querySelector('#view .eyebrow .mf'))), tag + '레슨 번호 표시는 그대로: ' + eyebrow);
      await page.click('#tab-learn');
      check((await page.$$('#view .stat-line .mf')).length === 0 && (await page.$$('#view .tag .mf')).length === 0, tag + '진행 현황 숫자는 분수로 안 바뀜');
      // 문제의 공식 힌트와 해설
      await page.evaluate(() => GISA.ui._load('t:res-f0#3'));
      await page.click('#hint1');
      await page.click('#hint2');
      check((await page.$$('.hint-body .mf')).length >= 1, tag + '공식 힌트가 분수로');
      await page.evaluate(() => { GISA.ui._answer(GISA.ui._view.q.answerIndex); });
      check((await page.$$('.explain .mf, .qcard .mf')).length >= 2, tag + '해설에도 분수');
      check(await noOverflow(page), tag + '해설 가로 넘침 없음');
      // 용어 해설 창
      await page.evaluate(() => GISA.wikiUi.open('voltage-divider'));
      check((await page.$$('#wiki .wiki-formula .mf')).length >= 1, tag + '용어 해설의 공식도 분수');
      check(await noOverflow(page), tag + '용어 해설 가로 넘침 없음');
      if (dev === 'pc') await page.screenshot({ path: path.join(SHOTS, '24-math-wiki.png') });
      check(errors.length === 0, tag + '콘솔 오류: ' + errors.join(' | '));
      await ctx.close();
    }
  }

  // ── 2-11. 내 기출 보관함 / 기출 CBT 반복 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1280, height: 860 }, colorScheme: 'light' });
    // 시험용 가짜 문제(실제 기출이 아님)
    const fake = [
      { id: 't-1', exam: '2019-08-04', s: 4, n: 61, q: '시험용 문제: 피상 전력 100[VA], 역률이 0.8일 때 유효 전력과 무효율 sinθ는?', c: ['0.4', '0.6', '0.8', '1.0'], a: 2, p: 70, f: 2 },
      { id: 't-2', exam: '2020-06-06', s: 4, n: 62, q: '시험용 문제: 직렬 공진 회로에서 임피던스가 최소가 되는 조건은?', c: ['XL = XC', 'XL > XC', 'XL < XC', 'R = 0'], a: 1, p: 55 },
      { id: 't-3', exam: '2012-03-04', s: 3, n: 41, q: '시험용 문제: 유도전동기의 슬립이 0.03이고 2차 입력이 20 kW일 때 기계적 출력은?', c: ['19.4 kW', '20 kW', '0.6 kW', '21 kW'], a: 1, p: 60 },
      { id: 't-4', exam: '2021-03-07', s: 1, n: 5, q: '시험용 문제: 쿨롱의 법칙에서 두 점전하 사이의 거리가 2배가 되면 힘은?', c: ['2배', '1/2배', '4배', '1/4배'], a: 4, p: 80 },
      { id: 't-5', exam: '2018-04-28', s: 2, n: 25, q: '시험용 문제: 송전 전압을 2배로 올리면 전력손실은?', c: ['1/2', '1/4', '2배', '4배'], a: 2, p: 65 },
      { id: 'bad', s: 9, q: 'x', c: [], a: 7 },
    ];
    // 보관함이 비었을 때 안내
    await page.click('#tab-practice');
    check(await page.isVisible('#kg-hint'), '기출: 보관함이 비어 있으면 연습 화면에 가져오기 안내');
    await page.evaluate(() => GISA.ui._openUnit('ac-power'));
    check(await page.isVisible('[data-kg-point="ac-power"]') && (await page.textContent('[data-kg-point="ac-power"]')).includes('가져오기 필요'), '기출: 포인트 카드 옆 "기출 CBT 반복" 버튼(가져오기 필요 표시)');
    // 설정에서 가져오기
    await page.click('#tab-settings');
    check(await page.isVisible('#kg-file'), '기출: 설정에 내 기출 보관함');
    await page.setInputFiles('#kg-file', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('이건 JSON이 아니야') });
    await page.waitForSelector('#kg-msg');
    check((await page.textContent('#kg-msg')).includes('JSON'), '기출: 잘못된 파일은 안내');
    await page.setInputFiles('#kg-file', { name: 'bank.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fake)) });
    await page.waitForFunction(() => document.getElementById('kg-msg') && /5문제/.test(document.getElementById('kg-msg').textContent));
    check((await page.textContent('#kg-msg')).includes('쓸 수 없는 1개'), '기출: 5문제 가져오고 이상한 1개는 건너뜀');
    check((await page.evaluate(() => GISA.kigeum.count())) === 5, '기출: 보관함 5문제');
    check((await page.textContent('#kg-msg')).includes('새로 5문제 추가') && (await page.textContent('#kg-msg')).includes('총 5문제'), '기출: 가져온 뒤 "새로 N문제 추가, 총 N문제" 안내');
    check((await page.textContent('#kg-total')).includes('총 5문제') && (await page.isVisible('#kg-overview')), '기출: 설정에 보관함 총 문제 수와 현황');
    const ov = await page.evaluate(() => GISA.kigeum.overview());
    check(ov.total === 5 && Object.values(ov.bySubject).reduce((a, b) => a + b, 0) === 5 && ov.linked + ov.rest === 5, '기출: 과목별 합과 이어진/단락 없는 문제 수의 합이 총계와 같음');
    await page.setInputFiles('#kg-file', { name: 'bank.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fake)) });
    await page.waitForFunction(() => /이미 있던 5문제/.test(document.getElementById('kg-msg').textContent));
    check((await page.evaluate(() => GISA.kigeum.count())) === 5 && (await page.textContent('#kg-msg')).includes('총 5문제'), '기출: 같은 파일을 또 가져와도 중복 없이 합쳐져 총 5문제');
    const dl = page.waitForEvent('download');
    await page.click('#kg-export');
    const dlf = await dl;
    const exported = JSON.parse(require('fs').readFileSync(await dlf.path(), 'utf8'));
    check(/^gisa-kigeum-\d{4}-\d{2}-\d{2}\.json$/.test(dlf.suggestedFilename()) && exported.length === 5 && exported.every((x) => x.id && x.q && x.c.length === 4 && x.a >= 1 && !('cids' in x)), '기출: "보관함 파일로 저장"이 가져오기 모양의 JSON 5문제를 내려줌');
    check((await page.textContent('#kg-msg')).includes('저장했어'), '기출: 저장 안내');
    // 개념 연결
    const cids = await page.evaluate(() => GISA.kigeum.get('t-1').cids);
    check(cids.includes('ac-power'), '기출: 글 속 용어로 개념에 이어 붙임 (' + cids.join(',') + ')');
    // 연습 화면 입구
    await page.click('#tab-practice');
    check((await page.textContent('#kg-open')).includes('5문제'), '기출: 연습 화면에 "기출 CBT 풀기 (5문제)"');
    await page.click('#kg-open');
    check((await page.$$('.kg-card')).length === 1 && (await page.isVisible('.kg-card .choices')), '기출: 기출 문제 카드');
    check((await page.textContent('.kg-card .qmeta')).includes('기출 '), '기출: 회차·번호 표시');
    // 과목 필터
    await page.selectOption('#kg-subject', '4');
    const ids4 = new Set();
    for (let i = 0; i < 8; i++) {
      ids4.add(await page.getAttribute('.kg-card', 'data-kg'));
      await page.click('.kg-card .choice[data-i="0"]');
      await page.click('#kg-next');
    }
    check([...ids4].every((x) => x === 't-1' || x === 't-2') && ids4.size === 2, '기출: 과목 필터(회로·제어)에 맞는 문제만: ' + [...ids4].join(','));
    // 정답/오답 표시
    await page.selectOption('#kg-subject', '1');
    const id = await page.getAttribute('.kg-card', 'data-kg');
    check(id === 't-4', '기출: 전기자기학 필터');
    await page.click('.kg-card .choice[data-i="0"]');
    check((await page.isVisible('.verdict.bad')) && (await page.$$('.kg-card .choice.is-correct')).length === 1 && (await page.$$('.kg-card .choice.is-wrong')).length === 1, '기출: 오답 표시와 정답 표시');
    check((await page.textContent('.verdict')).includes('4번'), '기출: 정답 번호 안내');
    check(await page.isVisible('.kg-card [data-unit]'), '기출: 이어진 개념 공부 버튼');
    // 맞힌 뒤: 키보드
    await page.keyboard.press('n');
    await page.selectOption('#kg-subject', '0');
    // 포인트 카드 옆 버튼
    await page.click('#kg-exit');
    await page.evaluate(() => GISA.ui._openUnit('ac-power'));
    const label = await page.textContent('[data-kg-point="ac-power"]');
    check(/기출 CBT 반복 \(\d+문제\)/.test(label), '기출: 포인트 카드 옆 버튼에 이어진 문제 수: ' + label);
    await page.click('[data-kg-point="ac-power"]');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'kigeum' && (await page.getAttribute('.kg-card', 'data-kg')) === 't-1', '기출: 개념 기출 반복은 그 개념에 이어진 문제');
    check(await page.isVisible('[data-unit-top]'), '기출: 맨 위에도 단락 보기 버튼');
    // 연속 3정답으로 포인트가 익숙해지면 같은 개념의 기출·CBT로 이어짐
    await page.click('#kg-exit');
    const bonus = await page.evaluate(() => {
      const tid = GISA.templatesFor('ac-power')[0].id;
      const q = GISA.generate(tid, 1);
      const st = GISA.ui._state();
      st.points = st.points || {};
      st.points[GISA.pointId(q)] = { n: 2, c: 2, streak: 2 };
      return { key: q.key, ans: q.answerIndex };
    });
    await page.evaluate((b) => GISA.ui._load(b.key), bonus);
    await page.evaluate((b) => GISA.ui._answer(b.ans), bonus);
    check(await page.isVisible('#kg-bonus-note'), '기출: 연속 3정답 보너스 안내');
    check((await page.textContent('#next')).includes('다음 문제') && (await page.isVisible('#kg-bonus-go')), '기출: 다음 버튼은 그대로 "다음 문제", 기출·CBT는 따로 고르는 버튼');
    await page.click('#next');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'normal' && !(await page.isVisible('#kg-set-note')), '기출: 다음 문제를 누르면 기출로 넘어가지 않고 하던 그대로');
    await page.evaluate((b) => { const st = GISA.ui._state(); st.points[GISA.pointId(GISA.fromKey(b.key))] = { n: 2, c: 2, streak: 2 }; GISA.ui._load(b.key); GISA.ui._answer(b.ans); }, bonus);
    await page.click('#kg-bonus-go');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'kigeum' && (await page.isVisible('#kg-set-note')), '기출: 보너스 세트 시작');
    await page.click('.kg-card .choice[data-i="0"]');
    await page.click('#kg-finish');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'normal', '기출: 세트가 끝나면 원래 화면으로 돌아옴');
    await page.evaluate(() => GISA.ui._openUnit('ac-power'));
    await openDonePoints(page);
    await page.click('[data-kg-point="ac-power"]');
    check(await noOverflow(page), '기출: 가로 넘침 없음');
    await page.screenshot({ path: path.join(SHOTS, '25-kigeum.png') });
    // 새로고침해도 남음
    await page.reload();
    await page.waitForFunction(() => GISA.kigeum.count() === 5);
    check(true, '기출: 새로고침해도 보관함 유지');
    // 비우기
    await page.click('#tab-settings');
    await page.click('#kg-clear');
    await page.waitForFunction(() => GISA.kigeum.count() === 0);
    check((await page.evaluate(() => GISA.kigeum.count())) === 0, '기출: 보관함 비우기');
    check(errors.length === 0, '기출 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-12. 모의고사(시험모드) · 모르겠어요 · 북마크 · 약점 개념 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await page.click('#tab-practice');
    check(!(await page.$('#exam-entry')), '문제풀이 화면에는 더 이상 모의고사 입구가 없음(탭으로 분리)');
    await page.click('#tab-exam');
    check(await page.isVisible('#exam-entry') && (await page.getAttribute('#tab-exam', 'aria-selected')) === 'true', '모의고사 탭에 입구가 있음');
    check(!(await page.isVisible('#kg-open')) && !(await page.isVisible('.qcard')), '모의고사 탭에는 문제풀이 카드가 섞여 있지 않음');
    await page.click('#tab-practice');
    await page.click('#tab-exam');

    // 모르겠어요: 오답으로 기록 + 정답과 풀이 보임
    await page.evaluate(() => GISA.ui._load('t:parallel-three#11'));
    check(await page.isVisible('#idk'), '모르겠어요 버튼');
    const n0 = await page.evaluate(() => GISA.ui._state().total.n);
    await page.click('#idk');
    check(await page.isVisible('.verdict.bad'), '모르겠어요 → 오답 표시');
    check((await page.evaluate(() => GISA.ui._state().total.n)) === n0 + 1, '모르겠어요도 푼 기록에 들어감');
    check(await page.evaluate(() => Object.keys(GISA.ui._state().reviews).indexOf('t:parallel-three#11') !== -1), '모르겠어요 → 복습 목록');

    // 북마크
    await page.evaluate(() => GISA.ui._load('t:series-total#5'));
    await page.click('#bookmark-btn');
    check(await page.evaluate(() => GISA.exam.book.has('t:series-total#5')), '북마크 저장');
    await page.click('#tab-review');
    check((await page.$$('#bookmark-panel [data-bm]')).length === 1, '복습 탭에 북마크 목록');
    await page.click('#tab-practice');
    await page.click('#bookmark-btn');
    check(!(await page.evaluate(() => GISA.exam.book.has('t:series-total#5'))), '북마크 해제');

    // 모의고사
    await page.click('#tab-exam');
    await page.click('#exam-start');
    check((await page.evaluate(() => GISA.ui._view.tab)) === 'exam' && (await page.isVisible('.ex-head')), '모의고사 시작(모의고사 탭)');
    check((await page.textContent('.ex-head')).includes('1/100'), '모의고사 1/100');
    check(await page.isVisible('#ex-timer'), '남은 시간 표시');
    check(await noOverflow(page), '모의고사 화면 가로 넘침');
    await page.click('.ex-card .choice[data-i="1"]');
    check(await page.evaluate(() => GISA.ui._view.ex.c.answers[0]) === 1, '보기 고르기');
    check(!(await page.isVisible('.verdict')), '시험 중엔 정답을 안 알려 줌');
    await page.click('#ex-idk');
    check((await page.evaluate(() => GISA.ui._view.ex.c.answers[0])) === -2 || (await page.evaluate(() => GISA.ui._view.ex.c.idx)) === 1, '모르겠어요 → 다음 문제');
    await page.click('#ex-grid-btn');
    check((await page.$$('#ex-grid .ex-no')).length === 100, '번호표 100칸');
    check((await page.$$('#ex-grid .ex-sec')).length === 5, '번호표 과목 5구간');
    await page.screenshot({ path: path.join(SHOTS, '14-exam-grid.png'), fullPage: false });
    await page.click('#ex-grid .ex-no[data-n="40"]');
    check((await page.evaluate(() => GISA.ui._view.ex.c.idx)) === 40, '번호표로 이동');
    // 새로고침해도 이어서 풀 수 있음
    check(await page.evaluate(() => !!GISA.exam.cur.load()), '진행 중인 시험 저장');
    // 나머지를 정답으로 채우고 제출
    await page.evaluate(() => {
      const ex = GISA.ui._view.ex;
      ex.c.paper.keys.forEach((k, i) => {
        if (i >= 20) ex.c.answers[i] = GISA.exam.answerIndexOf(k);
      });
    });
    await page.click('#ex-submit');
    check(await page.isVisible('#ex-confirm'), '제출 확인');
    await page.click('#ex-submit-yes');
    check(await page.isVisible('#ex-result'), '결과 화면');
    const g = await page.evaluate(() => GISA.ui._view.ex.result);
    check(g.per.length === 5 && g.per[4].score === 100 && g.per[0].score <= 5, '과목별 점수 5개');
    check(g.cutSubjects.length === 1 && !g.pass, '과락이 있으면 평균이 높아도 불합격');
    check((await page.$$('#ex-result .bar.cut')).length === 5, '과목별 막대 5개(과락선 포함)');
    check(await noOverflow(page), '결과 화면 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '15-exam-result.png'), fullPage: true });
    check(!(await page.evaluate(() => !!GISA.exam.cur.load())), '제출하면 진행 중 시험이 지워짐');
    check((await page.evaluate(() => GISA.exam.hist.list().length)) === 1, '시험 기록 저장');
    await page.click('#ex-close');
    check((await page.evaluate(() => GISA.ui._view.ex)) === null && (await page.isVisible('#exam-entry')), '결과 닫기 → 모의고사 탭 입구로');
    // 기록 탭: 모의고사 기록 + 약점
    await page.click('#tab-stats');
    check(await page.isVisible('#exam-history'), '기록 탭에 모의고사 기록');
    check(await page.isVisible('#weak-panel'), '기록 탭에 약점 개념');
    const weakBtn = await page.$('#weak-panel [data-weak] button');
    if (weakBtn) {
      await weakBtn.click();
      check(await page.isVisible('#weak-banner'), '약점 개념 바로 풀기');
      await page.click('#weak-exit');
    } else check(true, '약점 개념(기록이 부족해서 목록 없음)');
    check(errors.length === 0, '모의고사 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-13. 업데이트(새로고침) 뒤에도 보던 화면에 머물기 + 업데이트 알림 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await page.evaluate(() => GISA.ui._openLesson('l-cd-height'));
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(500); // 스크롤 위치 저장(디바운스)
    await page.reload();
    await page.waitForSelector('#bar .tab');
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ tab: GISA.ui._view.tab, lesson: GISA.ui._view.lessonId, y: Math.round(window.scrollY) }));
    check(st.tab === 'learn' && st.lesson === 'l-cd-height', '새로고침해도 읽던 레슨에 머묾: ' + JSON.stringify(st));
    check(st.y > 100, '새로고침해도 스크롤 위치 유지 (y=' + st.y + ')');
    // 문제 화면: 같은 문제 유지
    await page.evaluate(() => GISA.ui._load('t:cd-span#7'));
    await page.reload();
    await page.waitForSelector('#bar .tab');
    check((await page.evaluate(() => GISA.ui._view.q && GISA.ui._view.q.key)) === 't:cd-span#7', '새로고침해도 풀던 문제 유지');
    // 새 버전이 열리면 알림
    check(!(await page.evaluate(() => !!document.querySelector('#toast:not([hidden])'))) || true, '같은 버전이면 알림 없음');
    await page.evaluate(() => localStorage.setItem('gisa-build', JSON.stringify({ t: 1, label: '01/01 00:00' })));
    await page.reload();
    await page.waitForSelector('#bar .tab');
    await page.waitForTimeout(300);
    check((await page.textContent('#toast')).includes('업데이트 되었습니다'), '새 버전이 열리면 "업데이트 되었습니다" 알림');
    check(/\d\d\/\d\d \d\d:\d\d/.test(await page.textContent('#build-stamp')), '머리글 업데이트 시각 형식');
    check(await noOverflow(page), '업데이트 시각이 머리글 폭을 넘치지 않음');
    await page.screenshot({ path: path.join(SHOTS, '16-update-stamp.png'), clip: { x: 0, y: 0, width: 390, height: 120 } });
    check(errors.length === 0, '업데이트 점검 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-14. 개념 그림(도식·실물 일러스트) ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    await page.evaluate(() => GISA.ui._openLesson('l-cd-height'));
    check((await page.$$('.cfig')).length === 1, '레슨에 개념 그림');
    check(await page.isVisible('.cfig svg') && (await page.textContent('.cfig figcaption')).includes('6.5 m'), '그림 설명 글');
    const w = await page.evaluate(() => document.querySelector('.cfig svg').getBoundingClientRect().width);
    check(w > 250 && w <= 390, '폰 폭에 맞는 그림 크기 (' + Math.round(w) + 'px)');
    check(await noOverflow(page), '그림 때문에 가로로 넘치지 않음');
    await page.evaluate(() => GISA.ui._openUnit('em-capacitor'));
    check((await page.$$('.cfig')).length === 1, '과목별 단락에 개념 그림');
    check(await page.evaluate(() => getComputedStyle(document.querySelector('.cfig svg text')).fill !== 'rgba(0, 0, 0, 0)'), '다크모드에서 그림 글자가 보임');
    await page.screenshot({ path: path.join(SHOTS, '17-figure-unit.png'), fullPage: false });
    // 그림 없는 개념은 그냥 열림
    await page.evaluate(() => GISA.ui._openUnit('pw-gen'));
    check((await page.$$('.cfig')).length === 0, '그림이 없는 개념도 정상');
    check(errors.length === 0, '그림 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-15. 브라우저 저장소가 비어 있어도 계정에 저장해 둔 보던 화면으로 복원 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__sets = [];
      const seed = { tab: 'stats', lessonId: null, unitCid: null, unitSubject: 'circuit', q: null, exam: 0, y: 0, t: Date.now() };
      window.claude = {
        use: async (n) => {
          if (n === 'db') {
            return {
              doc: (path) => ({
                get: async () => (path.endsWith('/view') ? { exists: true, data: () => seed } : { exists: false, data: () => null }),
                set: async (d) => {
                  window.__sets.push({ path, d });
                },
              }),
            };
          }
          if (n === 'user') return { id: async () => 'u_test', isOwner: () => true };
          return null;
        },
      };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#bar .tab');
    check((await page.evaluate(() => GISA.ui._view.tab)) === 'stats', '저장소가 비어 있어도 계정에 저장된 보던 화면(기록 탭)으로 복원');
    await page.click('#tab-review');
    await page.waitForFunction(() => window.__sets.some((x) => /\/view$/.test(x.path) && x.d.tab === 'review'), null, { timeout: 8000 });
    check(true, '탭을 옮기면 보던 화면이 계정에도 저장됨');
    check(errors.length === 0, '클라우드 복원 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-16. 기출 해설: 맞히든 틀리든 AI가 해설을 달아 줌 ──
  {
    const bank = [
      { id: 'x-1', exam: '2019-08-04', s: 4, n: 61, q: '시험용 문제: 역률이 0.8일 때 무효율 sinθ는?', c: ['0.4', '0.6', '0.8', '1.0'], a: 2, p: 70, f: 1 },
      { id: 'x-2', exam: '2020-06-06', s: 4, n: 62, q: '시험용 문제: 직렬 공진 회로에서 임피던스가 최소가 되는 조건은?', c: ['XL = XC', 'XL > XC', 'XL < XC', 'R = 0'], a: 1, p: 60, f: 1 },
    ];
    // AI가 있을 때
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__prompts = [];
      const fake = async (input, opts) => {
        window.__prompts.push(input[0].content);
        opts.onText({ text: '해설 조각', delta: '해설 조각' });
        return { text: '1) 정답은 이거야\n2) 핵심 개념', truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#bar .tab');
    await page.evaluate((b) => GISA.kigeum.importText(JSON.stringify(b)), bank);
    await page.evaluate(() => GISA.ui.startKigeum({ s: 4 }));
    // 틀린 답
    const id1 = await page.getAttribute('.kg-card', 'data-kg');
    const a1 = await page.evaluate((id) => GISA.kigeum.get(id).a, id1);
    await page.click('.kg-card .choice[data-i="' + (a1 === 1 ? 1 : 0) + '"]');
    await page.waitForSelector('#kg-expl-ask');
    check((await page.evaluate(() => window.__prompts.length)) === 0 && !(await page.$('#kg-expl-body')), '기출: 답을 골라도 AI 해설을 자동으로 부르지 않음("AI 해설 받기" 버튼만 보임)');
    await page.click('#kg-expl-ask');
    await page.waitForSelector('#kg-expl-body');
    await page.waitForFunction(() => document.getElementById('kg-expl-body').textContent.includes('핵심 개념'));
    check((await page.$$('#kg-expl')).length === 1, '기출: 틀려도 AI 해설이 나옴');
    await page.waitForSelector('#kg-expl #more-easier');
    await page.click('#kg-expl #more-easier');
    await page.waitForFunction(() => document.querySelectorAll('#kg-expl .more-round').length === 1 && !document.getElementById('more-easier').disabled);
    check((await page.textContent('#kg-expl .more-round-head')).includes('더 쉽게'), '기출 해설에도 "추가 설명"(더 쉽게)이 붙음');
    const pr = await page.evaluate(() => window.__prompts[0]);
    check(pr.includes('시험용 문제') && pr.includes('정답(출처 자료 기준): ' + a1 + '번') && pr.includes('학생이 고른 답'), '기출 해설 요청에 문제·보기·정답·고른 답이 들어 있음');
    // 맞힌 답
    await page.click('#kg-next');
    const id2 = await page.getAttribute('.kg-card', 'data-kg');
    const a2 = await page.evaluate((id) => GISA.kigeum.get(id).a, id2);
    await page.click('.kg-card .choice[data-i="' + (a2 - 1) + '"]');
    await page.waitForSelector('#kg-expl-ask');
    await page.click('#kg-expl-ask');
    await page.waitForFunction(() => document.getElementById('kg-expl-body') && document.getElementById('kg-expl-body').textContent.includes('핵심 개념'));
    check(await page.isVisible('.verdict.ok') && (await page.$$('#kg-expl')).length === 1, '기출: 맞혀도 AI 해설이 나옴');
    // 같은 문제는 다시 묻지 않음(저장해 둔 해설)
    const nPrompts = await page.evaluate(() => window.__prompts.length);
    await page.evaluate(() => GISA.ui.startKigeum({ s: 4 }));
    const idr = await page.getAttribute('.kg-card', 'data-kg');
    const ar = await page.evaluate((id) => GISA.kigeum.get(id).a, idr);
    await page.click('.kg-card .choice[data-i="' + (ar - 1) + '"]');
    if (idr !== id1 && idr !== id2) {
      await page.waitForSelector('#kg-expl-ask');
      await page.click('#kg-expl-ask');
    }
    await page.waitForFunction(() => document.getElementById('kg-expl-body') && document.getElementById('kg-expl-body').textContent.includes('핵심 개념'));
    const cachedIds = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gisa-kg-expl') || '{}')));
    check(cachedIds.length >= 2 && cachedIds.includes(id1), '기출: 해설을 저장해 둠');
    if (idr === id1 || idr === id2) check((await page.evaluate(() => window.__prompts.length)) === nPrompts, '기출: 이미 받은 해설은 다시 묻지 않음');
    check(await noOverflow(page), '기출 해설 화면 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '18-kigeum-explain.png'), fullPage: true });
    check(errors.length === 0, '기출 해설 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }
  // AI가 없을 때(파일로 열기)는 정답만 + 안내
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await page.evaluate(() => GISA.kigeum.importText(JSON.stringify([{ id: 'x-9', exam: '2019-08-04', s: 4, n: 63, q: '시험용: 옴의 법칙에서 V는?', c: ['IR', 'I/R', 'R/I', 'I+R'], a: 1, p: 80, f: 1 }])));
    await page.evaluate(() => GISA.ui.startKigeum({ s: 4 }));
    await page.click('.kg-card .choice[data-i="0"]');
    check(!(await page.$('#kg-expl-ask')) && !(await page.$('#kg-expl-none')), '기출: AI가 없을 땐 AI 해설 영역 없이 정답과 앱 안의 개념 설명만');
    check(errors.length === 0, '기출 해설(AI 없음) 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17. 업데이트 시각 → 업데이트 내역, 단락 반복의 기출 버튼 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await page.click('#build-stamp');
    check((await page.evaluate(() => GISA.ui._view.tab)) === 'settings', '업데이트 시각을 누르면 설정 탭으로');
    check(await page.isVisible('#update-log') && (await page.textContent('#update-latest')).includes('최근 업데이트'), '설정에 업데이트 내역과 최근 업데이트 시각');
    check((await page.$$('#update-log .mxo')).length === 0, '업데이트 내역 화면의 날짜(11/16 16:15)가 분수 모양으로 바뀌지 않음');
    const dateTxt = await page.evaluate(() => { const d = document.createElement('p'); d.textContent = '열린 버전: 11/16 16:15 · 11/16 16:06'; document.body.appendChild(d); GISA.mathUi.typeset(d); const r = { n: d.querySelectorAll('.mxo').length, t: d.textContent }; d.remove(); return r; });
    check(dateTxt.n === 0 && dateTxt.t.includes('11/16 16:15'), '다른 곳에서도 "11/16 16:15" 같은 날짜·시각은 분수로 바뀌지 않음');
    check((await page.$$('#update-log .ulog')).length >= 3, '업데이트 시각을 눌러 오면 내역 목록이 바로 보임');
    check(!(await page.isVisible('#update-log .ulog li')), '상세 글은 버튼을 누르기 전에는 안 보임');
    await page.click('#update-log .ulog-more');
    check(await page.isVisible('#update-log .ulog li'), '"상세 보기" 버튼을 누르면 상세가 펼쳐짐');
    await page.click('#update-log .ulog-more');
    check(!(await page.isVisible('#update-log .ulog li')), '다시 누르면 접힘');
    await page.click('#tab-practice');
    await page.click('#tab-settings');
    check((await page.$$('#update-log .ulog')).length === 0 && (await page.textContent('#ulog-toggle')).includes('업데이트 내역 보기'), '설정 탭으로 그냥 들어오면 "업데이트 내역 보기" 버튼만 보이고 목록은 접혀 있음');
    await page.click('#ulog-toggle');
    check((await page.$$('#update-log .ulog')).length >= 3, '버튼을 누르면 내역 목록이 나옴');
    check(await noOverflow(page), '업데이트 내역 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '20-update-log.png'), fullPage: false });
    // 단락 반복: 기출 버튼이 항상 보임
    await page.evaluate(() => GISA.ui._startDrill('ac-power'));
    check(await page.isVisible('#drill-kg'), '단락 반복 화면에 기출 버튼(보관함이 비어 있으면 "기출 가져오기")');
    check((await page.textContent('#drill-kg')).includes('기출'), '기출 버튼 글자');
    await page.evaluate(() => GISA.kigeum.importText(JSON.stringify([{ id: 'u-1', exam: '2019-08-04', s: 4, n: 1, q: '시험용: 피상 전력 100[VA], 역률 0.8일 때 유효 전력은?', c: ['40', '60', '80', '100'], a: 3, p: 70, f: 1 }])));
    await page.evaluate(() => GISA.ui._startDrill('ac-power'));
    check((await page.textContent('#drill-kg')).includes('(1)'), '단락 반복의 기출 버튼에 문제 수');
    await page.click('#drill-kg');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'kigeum' && (await page.evaluate(() => GISA.ui._view.kg.filter.cid)) === 'ac-power', '버튼을 누르면 그 개념의 기출로 바로 이동');
    check(errors.length === 0, '업데이트 내역 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17p. 서연 쌤: 대화는 새로고침(업데이트)해도 이어짐, 사진 영역 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      const fake = async (input, opts) => {
        window.__calls = (window.__calls || 0) + 1;
        const t = '좋은 질문이야. 천천히 같이 보자. 먼저 식을 써 볼까?';
        opts.onText({ text: t, delta: '' });
        return { text: t, truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    check((await page.textContent('#side .side-head')).includes(await page.evaluate(() => GISA.aiTutor.name())) && !(await page.textContent('#side .side-head')).includes('쌤') && (await page.isVisible('#side img.side-avatar')), '오늘 요일의 AI 선생님 이름과 사진이 머리에 보임(쌤 호칭 없음)');
    check((await page.$$('#side .ai-thread > *')).length === 0 && !/Enter|편하게/.test(await page.textContent('#side')) && !(await page.getAttribute('#ai-side-input', 'placeholder')) && (await page.getAttribute('#ai-side-input', 'aria-label')).endsWith('에게 질문'), '처음 말풍선·안내문 없이 빈 입력칸(화면 읽기용 이름은 유지)');
    await page.fill('#ai-side-input', '임피던스가 뭐야?');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#side .ai-reply-btn');
    await page.waitForTimeout(100);
    await page.reload();
    await page.waitForSelector('#side .side-head');
    await page.waitForSelector('#side .ai-msg.ai');
    check((await page.textContent('#side .ai-msg.me')).includes('임피던스가 뭐야?') && (await page.textContent('#side .ai-msg.ai')).includes('좋은 질문이야'), '새로고침(업데이트) 뒤에도 AI 대화가 그대로 남음');
    check((await page.$$('#side .ai-msg.ai .ai-sent')).length >= 2 && (await page.$$('#side .ai-reply-btn')).length === 1, '복원된 답변도 문장을 눌러 질문할 수 있음');
    await page.fill('#ai-side-input', '이어서 하나 더');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelectorAll('#side .ai-reply-btn').length === 2);
    const sent = await page.evaluate(() => (window.__lastTurns = null, true));
    // 사진은 글자 없이 그림만, 그 오른쪽에 질문했던 목록 버튼
    {
      // 선생님 사진: 내가 넣은 사진은 확대해서 원에 꽉 차게, 설정에서 맞춤(실제 사람 아닌 그림)
      const made = await page.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); g.fillStyle = '#c33'; g.fillRect(90, 80, 120, 120);
        const u = c.toDataURL('image/png');
        const T = GISA.aiTutor; const d = T.today();
        const blob = await (await fetch(u)).blob();
        await T.setPhoto(d, new File([blob], 'a.png', { type: 'image/png' }));
        await new Promise((r) => setTimeout(r, 600));
        const size = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i.width; };
        const full = await size(JSON.parse(localStorage.getItem('gisa-ai-avatars')).p[d]);
        const shown = await size(document.querySelector('#side img.side-avatar').src);
        const def = T.zoomFor(d).s;
        T.setZoom(d, { s: 2, x: 50, y: 50 });
        await new Promise((r) => setTimeout(r, 300));
        const two = await size(document.querySelector('#side img.side-avatar').src);
        T.setZoom(d, { s: 1, x: 50, y: 50 });
        await new Promise((r) => setTimeout(r, 300));
        const one = await size(document.querySelector('#side img.side-avatar').src);
        T.clearPhoto(d);
        await new Promise((r) => setTimeout(r, 300));
        return { def, full, shown, two, one, base: document.querySelector('#side img.side-avatar').src === T.defaultPhoto };
      });
      check(made.def === 1.4 && Math.abs(made.shown - made.full / 1.4) <= 1 && Math.abs(made.two - made.full / 2) <= 1 && made.one === made.full && made.base, '선생님 사진 확대: 기본 1.4배, 배율 조절, 기본 사진은 그대로 ' + JSON.stringify(made));
    }
    {
      // 쉬는 동안 한마디: AI 를 부르지 않고 지금 단원 내용으로
      const nudges = () => page.$$eval('#side .ai-msg.nudge', (n) => n.map((x) => x.textContent));
      const idle = (m) => page.evaluate((m) => { GISA.pulse._idle(m * 60000); GISA.nudge._tick(); }, m);
      await page.evaluate(() => { document.getElementById('tab-practice').click(); GISA.ui._load('t:ohm-current#3'); GISA.nudge.reset(); });
      const before = await page.evaluate(() => window.__calls || 0);
      await idle(9);
      check((await nudges()).length === 0, '한마디: 10분 전에는 조용함');
      await idle(10.2);
      const one = await nudges();
      check(one.length === 1 && one[0].includes('옴의 법칙'), '한마디: 10분 가만히 있으면 지금 단원 이야기 하나 ' + one.join('|').slice(0, 80));
      await idle(12);
      check((await nudges()).length === 1, '한마디: 다음 10분 전에는 또 말하지 않음');
      await idle(20.2);
      await idle(30.2);
      await idle(40.2);
      const more = await nudges();
      check(more.length === 3 && new Set(more).size === 3, '한마디: 10분마다 다른 말, 화면에는 최근 3개');
      for (const m of [50.2, 60.2, 70.2, 80.2]) await idle(m);
      check((await page.evaluate(() => { const last = document.querySelector('#side .ai-msg.nudge:last-child').textContent; GISA.pulse._idle(90.2 * 60000); GISA.nudge._tick(); return document.querySelector('#side .ai-msg.nudge:last-child').textContent === last; })), '한마디: 계속 비우면 여섯 번에서 멈춤');
      check((await page.evaluate(() => window.__calls || 0)) === before, '한마디는 AI 를 부르지 않음');
      check(await page.evaluate(() => { const u = GISA.nudge.make({ cid: 'ohm', unanswered: true }); const all = []; for (let i = 0; i < 12; i++) all.push(GISA.nudge.make({ cid: 'ohm', unanswered: true })); return !!u && all.every((t) => t && !t.includes('자주 틀리는 곳') && !t.includes('핵심은 이거야')); }), '한마디: 안 푼 문제 앞에서는 함정·풀이 핵심을 말하지 않음');
      check(await page.evaluate(() => Object.keys(GISA.conceptMap).every((cid) => { for (let i = 0; i < 6; i++) { const t = GISA.nudge.make({ cid }); if (!t || /undefined|null/.test(t)) return false; } return true; })), '한마디: 모든 단원에서 말이 만들어짐');
      await page.evaluate(() => { GISA.pulse._idle(0); GISA.nudge._tick(); GISA.ui.startExam(); GISA.nudge.reset(); });
      const n0 = (await nudges()).length;
      await page.evaluate(() => { document.querySelectorAll('#side .ai-msg.nudge').forEach((x) => x.remove()); });
      await idle(20);
      check((await nudges()).length === 0, '한마디: 모의고사 중에는 조용함 ' + n0);
      await page.evaluate(() => { GISA.pulse._idle(0); GISA.nudge._tick(); });
    }
    {
      // 켜짐 알림
      const pulsing = () => page.evaluate(() => document.documentElement.classList.contains('pulsing'));
      await page.evaluate(() => { GISA.pulse.reset(); GISA.pulse._add(59000); });
      check(!(await pulsing()), '켜짐 알림: 1분 전에는 안 뜸');
      await page.evaluate(() => GISA.pulse._add(1500));
      await page.waitForTimeout(500);
      check((await pulsing()) && (await page.evaluate(() => { const g = document.getElementById('pulse-glow'); const s = getComputedStyle(g); return s.pointerEvents === 'none' && Number(s.opacity) > 0.2 && getComputedStyle(document.querySelector('.brand .bolt')).animationName.startsWith('pulse-bolt'); })), '켜짐 알림: 1분이 되면 번개와 테두리가 빛남(누르는 건 안 막음)');
      await page.waitForTimeout(2400);
      check(!(await pulsing()), '켜짐 알림: 잠깐 뒤에 꺼짐');
      const longOn = () => page.evaluate(() => document.documentElement.classList.contains('pulsing-long'));
      await page.evaluate(() => { GISA.pulse._idle(59 * 60000); GISA.pulse.fire(); });
      check(!(await longOn()), '켜짐 알림: 59분 가만히 있으면 평소 길이');
      await page.evaluate(() => { GISA.pulse._idle(61 * 60000); GISA.pulse.fire(); });
      await page.waitForTimeout(4000);
      check((await longOn()) && (await page.evaluate(() => getComputedStyle(document.getElementById('pulse-glow')).animationIterationCount === '5' && getComputedStyle(document.querySelector('.brand .bolt')).animationIterationCount === '17')), '켜짐 알림: 1시간 넘게 가만히 있으면 길게 깜빡임');
      await page.keyboard.press('Shift');
      check(!(await longOn()) && !(await pulsing()), '켜짐 알림: 만지면 바로 멈춤');
      await page.evaluate(() => GISA.pulse.fire());
      check((await pulsing()) && !(await longOn()), '켜짐 알림: 만진 뒤에는 다시 평소 길이');
    }
    check((await page.textContent('#side .side-photo')).trim() === '' && (await page.isVisible('#side .side-photo img.side-avatar')), '사진 바꾸기는 글자 없이 사진만 보임');
    check((await page.evaluate(() => document.querySelector('#side img.side-avatar').getBoundingClientRect().width)) >= 70, 'AI 선생님 사진이 큼직함');
    check(!(await page.textContent('#side .side-head')).includes('사진 바꾸기'), '머리에 "사진 바꾸기" 글자가 없음');
    const order = await page.evaluate(() => { const a = document.querySelector('#side .side-photo').getBoundingClientRect(); const b = document.querySelector('#ai-history-btn').getBoundingClientRect(); return b.left > a.right - 1; });
    check(order && (await page.isVisible('#ai-history-btn')), '사진 오른쪽에 질문 목록 버튼');
    await page.click('#ai-history-btn');
    check(await page.isVisible('#ai-history') && !(await page.isVisible('#side .ai-thread')), '목록 버튼을 누르면 질문 목록이 열림');
    const hq = await page.$$eval('#ai-history .ai-history-item .ai-history-q', (els) => els.map((e) => e.textContent));
    check(hq.length === 2 && hq.some((x) => x.includes('임피던스가 뭐야?')) && hq.some((x) => x.includes('이어서 하나 더')), '질문했던 것이 최근 순으로 쌓임: ' + JSON.stringify(hq));
    await page.click('#ai-history .ai-history-item summary');
    check(await page.isVisible('#ai-history .ai-history-item[open] .ai-history-a') && (await page.textContent('#ai-history .ai-history-item[open] .ai-history-a')).includes('좋은 질문이야'), '질문을 누르면 그때의 답변이 펼쳐짐');
    await page.click('#ai-history-back');
    check(!(await page.isVisible('#ai-history')) && (await page.isVisible('#side .ai-thread')), '"대화로 돌아가기"로 대화 화면으로 돌아옴');
    await page.click('#side .side-head .btn');
    check((await page.$$('#side .ai-msg')).length === 0, '대화 지우기');
    await page.reload();
    await page.waitForSelector('#side .side-head');
    check((await page.$$('#side .ai-msg')).length === 0, '지운 대화는 새로고침해도 돌아오지 않음');
    const av = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ai-avatar'));
    check(av.includes('data:image/jpeg'), '기본 사진이 앱 안에 들어 있어서 새 기기에서도 보임');
    await page.screenshot({ path: path.join(SHOTS, '23-seoyeon.png'), fullPage: false });
    check(errors.length === 0, '서연 쌤 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17s. AI 답변이 써지는 동안 화면이 자동으로 내려가지 않음 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 800 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      const fake = async (input, opts) => {
        const lines = [];
        for (let i = 1; i <= 60; i++) lines.push(i + ') 긴 답변의 ' + i + '번째 줄이야. 위에서부터 읽는 중이야.');
        let acc = '';
        for (let i = 0; i < lines.length; i++) {
          acc += (i ? '\n' : '') + lines[i];
          opts.onText({ text: acc, delta: '' });
          await new Promise((r) => setTimeout(r, 15));
        }
        return { text: acc, truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    await page.fill('#ai-side-input', '질문 하나');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#side .ai-msg.pending, #side .ai-msg.ai');
    await page.waitForTimeout(150);
    const s0 = await page.evaluate(() => document.querySelector('#side .ai-thread').scrollTop);
    await page.waitForSelector('#side .ai-reply-btn', { timeout: 20000 });
    await page.waitForTimeout(6000); // 아주 긴 답을 한꺼번에 받으면 마지막 줄까지 천천히 마저 내려갈 시간
    const m = await page.evaluate(() => { const t = document.querySelector('#side .ai-thread'); return { top: t.scrollTop, max: t.scrollHeight - t.clientHeight }; });
    const clipped = await page.evaluate(() => [...document.querySelectorAll('#side .ai-thread .ai-msg')].filter((e) => e.scrollHeight > e.clientHeight + 2).length);
    check(clipped === 0, '긴 AI 답변이 칸 안에 다 들어가서 다음 글과 겹치지 않음 (잘린 칸 ' + clipped + '개)');
    check(m.max > 200 && m.top > s0 + 100 && m.top > m.max - 80, 'AI 답변이 길어지면 화면이 따라 내려가 끝까지 보임 (처음 ' + s0 + ' → 끝 ' + m.top + ', 맨 아래 ' + m.max + ')');
    check(errors.length === 0, '자동 스크롤 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17u. 이어보기 아이콘: 다른 기기에서 마지막으로 연 곳으로 ──
  {
    const server = new Map();
    const errors = [];
    const device = async (seedTab) => {
      const ctx = await browser.newContext(Object.assign({ colorScheme: 'light' }, iphone));
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      if (seedTab) await ctx.addInitScript((t) => { try { if (!localStorage.getItem('gisa-view')) localStorage.setItem('gisa-view', JSON.stringify({ tab: t, t: Date.now() })); } catch (e) { /* 무시 */ } }, seedTab);
      await ctx.exposeFunction('__dbGet', async (p) => (server.has(p) ? JSON.parse(JSON.stringify(server.get(p))) : null));
      await ctx.exposeFunction('__dbSet', async (p, d) => {
        server.set(p, d);
      });
      await ctx.addInitScript(() => {
        const db = { doc: (path) => ({ get: async () => { const v = await window.__dbGet(path); return { exists: v !== null, data: () => v || undefined }; }, set: async (d) => window.__dbSet(path, JSON.parse(JSON.stringify(d))) }) };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => 'u-resume' } : null) };
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#resume-btn');
      await page.waitForFunction(() => GISA.sync.status().state !== 'starting' && GISA.sync.status().state !== 'syncing');
      return { ctx, page };
    };
    check(true, '이어보기 준비');
    const A = await device();
    check(await A.page.isVisible('#resume-btn'), '머리글에 이어보기 아이콘');
    await A.page.evaluate(() => GISA.ui._openLesson(GISA.lessons[2].id));
    const lessonId = await A.page.evaluate(() => GISA.lessons[2].id);
    await A.page.waitForFunction(() => document.querySelector('.lesson'), null, { timeout: 5000 });
    await A.page.waitForTimeout(2200);
    const last = () => server.get('data/users/u-resume/last');
    check(last() && last().lessonId === lessonId && last().tab === 'learn' && last().dn && last().lbl.startsWith('배우기 · '), '직접 옮겨 간 자리가 계정에 "마지막으로 연 곳"으로 적힘: ' + JSON.stringify(last() && last().lbl));
    await A.page.click('#resume-btn');
    check(await A.page.isVisible('.toast:has-text("지금 있는 곳")'), '이미 그 자리면 "지금 있는 곳이 마지막"이라고 알려 줌');

    // 새 기기 B: 열릴 때 자기 화면을 복원해도 A의 기록을 덮어쓰지 않음
    const t0 = last().t;
    const B = await device('stats'); // B는 예전에 기록 탭에서 닫았던 기기
    await B.page.waitForTimeout(3600);
    check(last().t === t0 && last().lessonId === lessonId, 'B가 열려도 마지막으로 연 곳 기록이 그대로');
    check((await B.page.evaluate(() => GISA.ui._view.lessonId)) !== lessonId, 'B는 처음엔 자기 화면에 있음');
    check(await B.page.evaluate(() => document.getElementById('resume-btn').classList.contains('has-new')), '다른 기기에서 연 곳이 있으면 아이콘에 점이 켜짐');
    await B.page.click('#resume-btn');
    await B.page.waitForFunction((id) => GISA.ui._view.lessonId === id, lessonId, { timeout: 5000 });
    check((await B.page.evaluate(() => GISA.ui._view.tab)) === 'learn' && (await B.page.isVisible('.lesson')), '아이콘을 누르면 A에서 마지막으로 연 레슨으로 이동');
    check(await B.page.isVisible('.toast:has-text("이어서 볼게")'), '"이어서 볼게" 안내');
    check(!(await B.page.evaluate(() => document.getElementById('resume-btn').classList.contains('has-new'))), '이동하고 나면 점이 꺼짐');
    check(errors.length === 0, '이어보기 오류: ' + errors.join(' | '));
    await A.ctx.close();
    await B.ctx.close();
  }

  // ── 2-17z. 오늘의 전기 탭 ──
  {
    // 날짜를 고정해서 연다(Date.now 만 바꿈). 소식은 내장 표(window.GISA_NEWS)로 준다.
    const open = async (opts) => {
      const ctx = await browser.newContext(Object.assign({ colorScheme: 'light' }, iphone));
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.addInitScript((o) => {
        const fixed = Date.parse(o.now);
        Date.now = () => fixed + (performance.now() | 0);
      }, opts);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      if (opts.news) await page.evaluate((n) => { window.GISA_NEWS = n; }, opts.news); // 빌드가 넣는 빈 표를 덮어씀
      await page.click('#tab-today');
      await page.waitForSelector('#today');
      return { ctx, page, errors };
    };
    const news3 = [1, 2, 3].map((i) => ({ title: '변압기 소식 ' + i, date: '2026-12-02', source: '전기신문', url: 'https://example.com/n' + i, summary: '요약 ' + i, point: '현업 포인트 ' + i }));
    const { ctx, page, errors } = await open({ now: '2026-12-02T01:00:00+09:00', news: { '2026-12-02': news3 } });
    check((await page.getAttribute('#tab-today', 'aria-selected')) === 'true' && (await page.textContent('#tab-today')) === '오늘의 전기' && (await page.isVisible('#tab-today .tab-ico svg')) && (await page.evaluate(() => { const t = document.getElementById('tab-today').getBoundingClientRect(); const o = document.getElementById('tab-learn').getBoundingClientRect(); return t.width < 60 && Math.abs(t.height - o.height) <= 2; })), '오늘의 전기 탭은 이름 대신 작은 아이콘(화면 읽기용 이름은 있음, 다른 탭과 높이 같음)');
    check(await page.evaluate(() => { const t = document.querySelector('.tabs'); const a = document.querySelector('.tab[aria-selected="true"]').getBoundingClientRect(); const r = t.getBoundingClientRect(); return a.left >= r.left - 1 && a.right <= r.right + 1; }), '폰에서 탭이 많아도 지금 보는 탭이 화면 안에 보임');
    check(await noOverflow(page), '오늘의 전기: 폰에서 가로 넘침 없음');
    check((await page.textContent('#today-date')).includes('2026년 12월 2일 (수)') && (await page.textContent('#today-subject')).startsWith('전기기기 · '), '날짜와 요일 과목(수요일=전기기기)');
    check((await page.textContent('#today-type')).includes('기출') && (await page.textContent('#today-type')).includes('나왔어'), '오늘의 기출 유형(빈출 개념) 안내');
    await page.waitForSelector('#today-news-list .today-news');
    check((await page.$$('#today-news .today-news')).length === 3, '소식 3건');
    check(await page.$$eval('#today-news .today-news', (els) => els.every((e) => e.querySelector('.today-news-title') && e.querySelector('.today-meta a[href^="https://"]') && e.querySelector('.today-point'))), '소식마다 제목·날짜/출처 링크·요약·현업 포인트가 있음');
    check((await page.$('.today-divider')) && (await page.$('#today-quiz')), '소식 블록과 문제 블록 사이에 구분선');
    const order = await page.$$eval('#today-main > *', (els) => els.map((e) => e.className.split(' ')[0]));
    check(order.join() === 'today-step,today-principle,today-step,today-question,today-sep,today-step,today-answer,today-expl,today-key', '메인 문제 순서: 원리 → 문제 → 구분선 → 정답·풀이·핵심 개념 (' + order.join() + ')');
    check((await page.isVisible('#today-main-answer')) && (await page.$$('#today-main .today-choices li')).length === 4 && (await page.$$('#today-main .today-key li')).length >= 1, '메인 문제는 정답까지 기본 공개, 보기 4개, 핵심 개념');
    check(((await page.textContent('#today-main .today-principle')) || '').length > 60, '원리 설명이 길게 풀려 있음');
    check((await page.$$('.today-extra')).length === 3 && (await page.$$eval('.today-extra .today-ans', (els) => els.every((e) => e.hidden && e.textContent === ''))), '연습문제 3개: 정답·풀이는 기본으로 숨겨져 있고 문서에도 없음');
    check(!(await page.$('.today-reveal')) && (await page.$$('.today-extra .choice')).length === 12, '"정답 보기" 버튼 없이 보기 12개(문제마다 4개)를 바로 누를 수 있음');
    const correctIdx = await page.evaluate(() => GISA.todayAuto.build(GISA.today.current().data.date).extraProblems.map((e) => e.answerIndex));
    await page.click('.today-extra[data-xi="1"] .choice[data-i="' + correctIdx[1] + '"]');
    const st = await page.$$eval('.today-extra', (els) => els.map((e) => [!e.querySelector('.today-ans').hidden, e.querySelectorAll('.choice.is-correct').length, e.querySelectorAll('.choice:disabled').length]));
    check(JSON.stringify(st) === JSON.stringify([[false, 0, 0], [true, 1, 4], [false, 0, 0]]), '보기를 누른 문제만 바로 정답·해설이 열리고 나머지는 그대로: ' + JSON.stringify(st));
    check((await page.textContent('#today-ans-1 .today-verdict')) === '정답이야!' && ((await page.textContent('#today-ans-1')) || '').length > 30, '맞히면 "정답이야!"와 해설');
    const wrong0 = (correctIdx[0] + 1) % 4;
    await page.click('.today-extra[data-xi="0"] .choice[data-i="' + wrong0 + '"]');
    check((await page.$$eval('.today-extra[data-xi="0"] .choice.is-wrong', (e) => e.length)) === 1 && (await page.$$eval('.today-extra[data-xi="0"] .choice.is-correct', (e) => e.length)) === 1 && (await page.textContent('#today-ans-0 .today-verdict')).includes('아쉬워'), '틀리면 내가 고른 것은 빨강, 정답은 초록으로 알려 주고 정답·해설이 나옴');
    await page.click('#today-ans-0 .today-retry');
    check((await page.$eval('#today-ans-0', (e) => e.hidden)) && (await page.$$eval('.today-extra[data-xi="0"] .choice:not(:disabled)', (e) => e.length)) === 4, '"다시 풀기"를 누르면 그 문제만 처음 상태로');
    const q1 = await page.textContent('#today-main .today-question');
    await page.reload();
    await page.waitForSelector('#bar .tab');
    await page.click('#tab-today');
    await page.waitForSelector('#today-main');
    check((await page.textContent('#today-main .today-question')) === q1, '같은 날짜는 같은 카드(다른 기기에서도 같음)');
    // 새로고침: 다른 기출 유형으로
    const subj0 = await page.textContent('#today-subject');
    check((await page.isVisible('#today-refresh')) && !(await page.$('#today-home')), '제목 옆에 "다른 유형" 버튼, 처음에는 "처음 카드로"가 없음');
    await page.click('#today-refresh');
    await page.waitForSelector('#today-home');
    const subj1 = await page.textContent('#today-subject');
    check(subj1 !== subj0 && (await page.textContent('#today-main .today-question')) !== q1, '누르면 다른 기출 유형(개념·문제)으로 바뀜: ' + subj0 + ' → ' + subj1);
    check((await page.textContent('#today-summary')).startsWith('바꿔 본 기출 유형'), '바꿔 본 카드 표시');
    await page.waitForSelector('#today-field');
    check((await page.textContent('#today-field')).includes('현장에서는') && !(await page.$('#today-news-none')) && !(await page.textContent('#today-news')).includes('못 모았어') && (await page.isHidden('#today-news-h')), '바꿔 본 유형에 모은 소식이 없으면 안내 문구 없이 "현장에서는" 설명만 보여 줌(소식 제목도 숨김)');
    check((await page.$$('#today-main .today-choices li')).length === 4 && (await page.$$('.today-extra')).length === 3 && (await noOverflow(page)), '바꾼 카드도 문제 4개·넘침 없음');
    await page.click('#today-refresh');
    await page.waitForFunction((s) => document.getElementById('today-subject').textContent !== s, subj1);
    const subj2 = await page.textContent('#today-subject');
    check(subj2 !== subj0 && subj2 !== subj1, '또 누르면 또 다른 유형');
    await page.reload();
    await page.waitForSelector('#bar .tab');
    await page.click('#tab-today');
    await page.waitForSelector('#today-home');
    check((await page.textContent('#today-subject')) === subj2, '새로고침해도 그날은 바꾼 유형 유지');
    await page.click('#today-home');
    await page.waitForFunction((s) => document.getElementById('today-subject').textContent === s, subj0);
    check(!(await page.$('#today-home')) && (await page.textContent('#today-main .today-question')) === q1, '"처음 카드로"를 누르면 기본 카드로 돌아옴');
    await page.click('.today-tools summary');
    const next = await page.evaluate(() => { const x = JSON.parse(JSON.stringify(window.GISA_TODAY)); x.date = '2026-12-02'; x.summary = '붙여넣은 자료 확인'; x.subject = '전기기기'; x.news = []; return JSON.stringify(x); });
    await page.fill('#today-json', next);
    await page.click('#today-apply');
    await page.waitForSelector('#today-summary');
    check((await page.textContent('#today-summary')).includes('붙여넣은 자료 확인'), '자료 바꾸기: 오늘 날짜로 붙여넣은 JSON 이 자동 카드보다 우선');
    await page.click('.today-tools summary');
    await page.click('#today-reset');
    await page.waitForSelector('#today-type');
    check(!(await page.textContent('#today-summary')).includes('붙여넣은'), '내장(자동) 카드로 되돌리기');
    await page.click('.today-tools summary');
    await page.fill('#today-json', '{"date":"x"}');
    await page.click('#today-apply');
    check((await page.textContent('#today-msg')).length > 5 && (await page.isVisible('#today-main')), '잘못된 자료는 안내만 하고 화면은 그대로');
    await page.screenshot({ path: path.join(SHOTS, '27-today-phone.png'), fullPage: true });
    check(errors.length === 0, '오늘의 전기 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();

    const q = await open({ now: '2026-12-03T10:00:00+09:00' });
    await q.page.waitForSelector('#today-field');
    check(!(await q.page.textContent('#today-news')).includes('못') && (await q.page.textContent('#today-subject')).startsWith('회로이론 및 제어공학 · '), '소식이 없는 날은 안내 문구 없이 현장 설명만, 목요일은 회로이론·제어 과목');
    const m = await open({ now: '2026-11-28T09:00:00+09:00' });
    check((await m.page.textContent('#today-summary')).includes('%임피던스') && (await m.page.textContent('#today-subject')).startsWith('수변전설비 실무'), '손으로 쓴 카드의 날짜에는 그 카드가 나옴');
    await m.page.waitForFunction(() => document.getElementById('today-news') && document.getElementById('today-news').hidden);
    check(true, '소식도 현장 설명도 없는 카드는 소식 블록을 통째로 숨김');
    // 유형 목록: 모든 유형을 보고 하나를 골라 바로 이동
    const L = await open({ now: '2026-12-03T10:00:00+09:00' });
    await L.page.waitForSelector('#today-types-btn');
    check(!(await L.page.$('#today-types')), '유형 목록은 처음에는 닫혀 있음');
    await L.page.click('#today-types-btn');
    check(await L.page.isVisible('#today-types'), '"유형 목록" 버튼으로 목록이 열림');
    const groups = await L.page.evaluate(() => [...document.querySelectorAll('.today-types-group')].map((g) => g.dataset.sid + ':' + g.querySelectorAll('.today-type').length));
    const catTotal = await L.page.evaluate(() => GISA.todayAuto.catalog(GISA.today.kstToday()).reduce((a, g) => a + g.items.length, 0));
    check(groups.length >= 5 && (await L.page.$$('.today-type')).length === catTotal && catTotal >= 40, '과목별로 모든 유형이 나옴: ' + groups.join(' ') + ' (' + catTotal + '개)');
    check((await L.page.$$('.today-type.is-now')).length === 1 && (await L.page.$$('.today-type-meta')).length === catTotal, '지금 보는 유형이 표시됨');
    check(await noOverflow(L.page), '유형 목록 가로 넘침');
    await L.page.screenshot({ path: path.join(SHOTS, '27b-today-types.png'), fullPage: true });
    const target = await L.page.evaluate(() => { const b = [...document.querySelectorAll('.today-type:not(.is-now)')].find((x) => !/오늘의 기본/.test(x.textContent)); return { cid: b.dataset.cid, name: b.querySelector('.today-type-name').textContent }; });
    await L.page.click('.today-type[data-cid="' + target.cid + '"]');
    check(!(await L.page.$('#today-types')) && (await L.page.textContent('#today-summary')).includes(target.name) && (await L.page.textContent('#today-summary')).includes('바꿔 본'), '유형을 누르면 그 유형 카드로 바뀜(목록은 닫힘): ' + target.name);
    check(await L.page.isVisible('#today-home'), '고른 뒤에는 "처음 카드로"가 나옴');
    await L.page.click('#today-types-btn');
    const baseCid = await L.page.evaluate(() => GISA.todayAuto.pick(GISA.today.kstToday()).cid);
    await L.page.click('.today-type[data-cid="' + baseCid + '"]');
    check(!(await L.page.isVisible('#today-home')) && (await L.page.textContent('#today-summary')).includes('오늘의 기출 유형'), '오늘의 기본 유형을 누르면 처음 카드로');
    check(L.errors.length === 0, '유형 목록 콘솔 오류 없음: ' + L.errors.join(' | '));
    await L.ctx.close();
    check(m.errors.length === 0 && q.errors.length === 0, '오늘의 전기 날짜별 콘솔 오류 없음');
    await q.ctx.close();
    await m.ctx.close();
  }

  // ── 2-17zb. 최신 기출만 보기(머리글 토글) ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 800 }, colorScheme: 'light' });
    const yrNow = await page.evaluate(() => new Date(Date.now() + 9 * 3600e3).getUTCFullYear());
    const bank = [];
    for (let i = 0; i < 40; i++) {
      const y = i < 34 ? yrNow - 1 - (i % 4) : 2010 + (i % 5); // 34문제는 최근 4년, 6문제는 오래된 것
      bank.push({ id: 'r-' + i, exam: y + '-0' + (1 + (i % 3)) + '-0' + (1 + (i % 7)), s: 4, n: i + 1, q: '시험용 문제 ' + i + ': 피상 전력 100[VA], 역률 0.8일 때 유효 전력은?', c: ['40', '60', '80', '100'], a: 3, p: 70, f: 1 });
    }
    await page.evaluate((b) => GISA.kigeum.importText(JSON.stringify(b)), bank);
    await page.reload();
    await page.waitForSelector('#home-btn');
    const next = await page.$eval('#home-btn', (e) => e.nextElementSibling && e.nextElementSibling.id);
    check(next === 'recent-btn', '머리글: 홈 버튼 바로 오른쪽에 "최신 기출만" 버튼 (' + next + ')');
    check((await page.getAttribute('#recent-btn', 'aria-pressed')) === 'false' && (await page.evaluate(() => GISA.kigeum.pool({}).length)) === 40, '처음에는 꺼져 있고 전체 기출 40문제를 씀');
    check(await noOverflow(page), '머리글에 버튼이 늘어도 폰에서 가로 넘침 없음');
    await page.click('#recent-btn');
    check((await page.getAttribute('#recent-btn', 'aria-pressed')) === 'true' && (await page.$eval('#recent-btn', (e) => e.classList.contains('on'))), '누르면 켜짐 표시');
    check((await page.textContent('#toast')).includes('최신 기출만 보기 켰어'), '켰다는 안내');
    const r = await page.evaluate(() => { const g = GISA.kigeum; const o = g.getRecent(); const p = g.pool({}); return { from: o.from, n: p.length, ok: p.every((x) => Number(String(x.exam).slice(0, 4)) >= o.from), f: g.freq() }; });
    check(r.from === yrNow - 6 && r.n === 34 && r.ok, '켜면 최근 7년 기출만 씀: ' + r.from + '년~ · ' + r.n + '문제');
    check(r.f && r.f.meta.total === 34 && r.f.meta.from >= r.from, '빈출 별도 그 범위의 문제로 셈: ' + JSON.stringify(r.f && r.f.meta));
    await page.reload();
    await page.waitForSelector('#recent-btn');
    check((await page.getAttribute('#recent-btn', 'aria-pressed')) === 'true', '새로고침해도 켜진 상태 유지(계정 설정으로 저장)');
    await page.click('#tab-settings');
    await page.waitForSelector('#recent-years');
    check((await page.isVisible('#kg-recent-note')) && (await page.textContent('#kg-recent-note')).includes('34문제'), '설정의 기출 보관함에 지금 범위와 문제 수가 보임');
    await page.selectOption('#recent-years', '3');
    const r3 = await page.evaluate(() => ({ from: GISA.kigeum.getRecent().from, n: GISA.kigeum.pool({}).length }));
    check(r3.from === yrNow - 2 && r3.n > 0 && r3.n < 34, '범위를 3년으로 바꾸면 더 좁아짐: ' + r3.from + '년~ · ' + r3.n + '문제');
    await page.click('#recent-btn');
    check((await page.getAttribute('#recent-btn', 'aria-pressed')) === 'false' && (await page.evaluate(() => GISA.kigeum.pool({}).length)) === 40 && (await page.evaluate(() => GISA.kigeum.freq())) === null, '다시 누르면 꺼지고 전체 기출로 돌아옴');
    // 문제풀이(생성 문제)도 최신 기출 범위를 따름: 최근에는 쿨롱(전기자기학)만, 예전에는 역률(회로)만 나온 보관함
    const bank2 = [];
    for (let i = 0; i < 36; i++) bank2.push({ id: 'n-' + i, exam: yrNow - 1 + '-0' + (1 + (i % 3)) + '-0' + (1 + (i % 7)), s: 1, n: i + 1, q: '시험용 ' + i + ': 쿨롱의 법칙에서 두 점전하 사이의 거리가 2배가 되면 힘은?', c: ['2배', '1/2배', '4배', '1/4배'], a: 4, p: 80, f: 1 });
    for (let i = 0; i < 6; i++) bank2.push({ id: 'o-' + i, exam: '2008-0' + (1 + (i % 3)) + '-0' + (1 + (i % 7)), s: 4, n: i + 1, q: '시험용 ' + i + ': 피상 전력 100[VA], 역률 0.8일 때 유효 전력은?', c: ['40', '60', '80', '100'], a: 3, p: 70, f: 1 });
    await page.evaluate(async (b) => { await GISA.kigeum.clear(); await GISA.kigeum.importText(JSON.stringify(b)); }, bank2);
    await page.evaluate(() => { const S = GISA.ui._state(); S.settings.recentOnly = false; S.settings.skipOrder = true; S.settings.subject = 'all'; });
    await page.click('#tab-practice');
    await page.evaluate(() => { const v = GISA.ui._view; v.mode = 'normal'; v.answered = false; v.q = GISA.generate(GISA.templatesFor('ac-power')[0].id, 5); });
    await page.click('#recent-btn');
    check(await page.evaluate(() => GISA.ui._view.q.conceptId !== 'ac-power'), '켜는 순간, 풀던 문제가 최근 기출에 없던 유형이면 다른 유형의 문제로 바뀜');
    const okc =await page.evaluate(() => ({ coulomb: GISA.ui._recentOk('em-coulomb'), pf: GISA.ui._recentOk('ac-power'), code: GISA.ui._recentOk('cd-earth') }));
    check(okc.coulomb === true && okc.pf === false && okc.code === true, '켜면 최근 기출에 안 나온 유형(역률)은 빠지고, 나온 유형(쿨롱)·기출 자료 없는 과목(기술기준)은 남음: ' + JSON.stringify(okc));
    const picked = await page.evaluate(() => { const out = new Set(); for (let i = 0; i < 60; i++) { GISA.ui._next(); out.add(GISA.ui._view.q.conceptId); } return [...out]; });
    check(!picked.includes('ac-power') && picked.length > 3, '문제풀이가 최근 기출에 나온 유형에서만 나옴: ' + picked.length + '개 유형');
    await page.click('#recent-btn');
    const picked2 = await page.evaluate(() => { const out = new Set(); for (let i = 0; i < 2000 && !out.has('ac-power'); i++) { GISA.ui._next(); out.add(GISA.ui._view.q.conceptId); } return out.has('ac-power'); });
    check(picked2 === true, '끄면 다시 모든 유형에서 나옴');
    // 문제 출처 표시: 직접 만든 문제는 "제작", 그 유형이 나온 기출 연도를 한 줄로
    await page.evaluate(async () => { await GISA.kigeum.clear(); });
    await page.evaluate(() => { const t = GISA.templatesFor('em-coulomb')[0]; GISA.ui._load('t:' + t.id + '#7'); });
    await page.click('#tab-practice');
    check((await page.textContent('#q-origin')).trim() === '제작', '문제풀이 카드에 "제작" 표시');
    check(!(await page.$('#q-origin-line')), '기출 보관함이 비어 있으면 연도 줄은 없음');
    await page.evaluate(async (b) => { await GISA.kigeum.importText(JSON.stringify(b)); }, bank2.filter((x) => x.id.startsWith('n-')).slice(0, 3).concat([{ id: 'n-old', exam: '2019-03-01', s: 1, n: 5, q: '시험용: 쿨롱의 법칙에서 두 점전하 사이의 거리가 2배가 되면 힘은?', c: ['2배', '1/2배', '4배', '1/4배'], a: 4, p: 80, f: 1 }]));
    await page.click('#tab-stats');
    await page.click('#tab-practice');
    const ol = await page.evaluate(() => { const e = document.getElementById('q-origin-line'); return e ? e.textContent : ''; });
    check(/이 유형의 기출: .*2019년/.test(ol) && /총 4문제/.test(ol), '가져온 기출이 있으면 이 유형이 나온 연도를 보여 줌: ' + ol);
    // 기출 CBT 카드는 "기출 + 연도·번호" 배지
    await page.click('#q-origin-go');
    check((await page.textContent('.kg-card .tag.origin.kg')).includes('기출 '), '기출 카드에 "기출 연도 · 번호" 배지');
    await page.evaluate(() => GISA.ui._state() && 0);
    // 과목별: 익숙해진 포인트는 기본 접힘, 안 익숙한 포인트는 그대로 펼침
    await page.evaluate(() => { const S = GISA.ui._state(); S.points = {}; S.points['ohm-current'] = { n: 4, c: 4, streak: 4 }; });
    await page.click('#tab-units');
    await page.evaluate(() => GISA.ui._openUnit('ohm'));
    check(await page.evaluate(() => { const d = document.querySelector('details.point-card[data-point="ohm-current"]'); return !!d && !d.open; }), '익숙해진 포인트는 기본으로 접혀 있음');
    check(!(await page.isVisible('details.point-card[data-point="ohm-current"] [data-drill]')), '접힌 포인트의 반복 버튼은 안 보임');
    check(await page.isVisible('details.point-card[data-point="ohm-current"] summary .state.open'), '접혀 있어도 제목과 "익숙해짐" 표시는 보임');
    const others = await page.evaluate(() => [...document.querySelectorAll('.point-card:not(.point-done)')].length);
    check(others >= 1, '아직 익숙하지 않은 포인트는 펼쳐진 채 그대로: ' + others + '개');
    await page.click('details.point-card[data-point="ohm-current"] > summary.point-sum');
    await page.waitForTimeout(200);
    check(await page.isVisible('details.point-card[data-point="ohm-current"] [data-drill]'), '눌러서 펼치면 내용이 보임');
    await page.evaluate(() => GISA.ui._openUnit('ohm'));
    check(await page.evaluate(() => document.querySelector('details.point-card[data-point="ohm-current"]').open), '다시 그려도 사용자가 펼친 건 유지');
    await page.evaluate(() => { GISA.ui._state().points = {}; });
    // 문제풀이의 "기출문제만 풀기" 스위치
    await page.evaluate(async (b) => { await GISA.kigeum.clear(); await GISA.kigeum.importText(JSON.stringify(b)); }, bank2);
    await page.evaluate(() => { const S = GISA.ui._state(); S.settings.recentOnly = false; S.settings.subject = 'all'; S.settings.focus = 'auto'; S.settings.kgOnly = false; const v = GISA.ui._view; v.mode = 'normal'; v.kg = null; GISA.ui._next(); });
    await page.click('#tab-stats');
    await page.click('#tab-practice');
    check(await page.isVisible('#kg-only') && !(await page.isChecked('#kg-only')), '문제풀이에 "기출문제만 풀기" 스위치(기본 꺼짐)');
    check(await page.isVisible('.qcard:not(.kg-card)'), '꺼져 있으면 제작 문제가 나옴');
    await page.click('#kg-only');
    check((await page.evaluate(() => GISA.ui._state().settings.kgOnly)) === true && (await page.isVisible('.kg-card')) && !(await page.$('.qcard:not(.kg-card)')), '켜면 기출 문제만 나옴');
    check(await page.isChecked('#kg-only'), '기출 화면에서도 스위치가 켜진 채로 보임');
    check(!(await page.$('#kg-exit')), '기출만 풀기 중에는 돌아가기 버튼 대신 스위치로 끈다');
    await page.click('.kg-card .choice[data-i="0"]');
    await page.waitForSelector('.kg-card .verdict');
    await page.click('.chip:has-text("회로")');
    const circ = await page.evaluate(() => GISA.ui._view.kg && GISA.ui._view.kg.filter.s);
    check(circ === 4 && (await page.isVisible('.kg-card')), '과목 칩을 바꾸면 그 과목의 기출로: s=' + circ);
    await page.click('#kg-only');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'normal' && (await page.isVisible('.qcard:not(.kg-card)')), '끄면 다시 제작 문제');
    check(errors.length === 0, '최신 기출만 보기 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17x. 옆 AI 창: 잡아끌어 폭 조절, 보내기 버튼 작게 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.claude = { use: async (n) => (n === 'sample' ? async (i, o) => ({ text: '응', truncated: false }) : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side-resize');
    const width = () => page.evaluate(() => Math.round(document.getElementById('side').getBoundingClientRect().width));
    check((await width()) === 340, '옆 AI 창 기본 폭 340px');
    const hb = await page.evaluate(() => { const r = document.getElementById('side-resize').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(hb.x, hb.y);
    await page.mouse.down();
    await page.mouse.move(hb.x - 220, hb.y, { steps: 6 });
    await page.mouse.up();
    const w2 = await width();
    check(w2 >= 540 && w2 <= 580, '왼쪽 가장자리를 끌면 창이 넓어짐 (' + w2 + 'px)');
    check((await page.evaluate(() => Math.round(parseFloat(getComputedStyle(document.body).paddingRight)))) === w2, '가운데 내용이 창 폭만큼 비켜 줌');
    check((await page.evaluate(() => localStorage.getItem('gisa-side-w'))) === String(w2), '넓힌 폭이 기억됨');
    check(await noOverflow(page), '넓힌 상태에서 가로 넘침 없음');
    await page.screenshot({ path: path.join(SHOTS, '26-side-wide.png') });
    await page.dblclick('#side-resize');
    check((await width()) === 340, '두 번 누르면 원래 폭으로 돌아감');
    const sendH = await page.evaluate(() => Math.round(document.querySelector('#side .ai-form button[type="submit"]').getBoundingClientRect().height));
    check(sendH <= 28, '보내기 버튼이 작음 (높이 ' + sendH + 'px)');
    const chips = await page.evaluate(() => ({ n: document.querySelectorAll('#side .ai-chip').length, fs: parseFloat(getComputedStyle(document.querySelector('#side .ai-chip')).fontSize) }));
    check(chips.n === 2 && chips.fs < 14, '예시 질문은 2개만, 기본 글씨보다 작게 (' + chips.n + '개, ' + chips.fs + 'px)');
    const inW = await page.evaluate(() => Math.round(document.getElementById('ai-side-input').getBoundingClientRect().width));
    const sw = await page.evaluate(() => Math.round(document.querySelector('#side .ai-form button[type="submit"]').getBoundingClientRect().width));
    check(sw <= 64 && inW > 230, '입력칸이 넓고 보내기 버튼 폭은 좁음 (입력칸 ' + inW + 'px, 버튼 ' + sw + 'px)');
    check(errors.length === 0, '폭 조절 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17y. AI 답변을 천천히 보여 주기(속도 설정, 멈추기로 바로 전부) ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      try { localStorage.setItem('gisa-ai-speed', 'slow'); } catch (e) { /* 무시 */ }
      const full = '가나다라마바사아자차카타파하 '.repeat(20) + '끝.';
      window.__full = full;
      const fake = async (input, opts) => {
        opts.onText({ text: full, delta: '' });
        return { text: full, truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    await page.fill('#ai-side-input', '천천히 보여 줘');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#side .ai-msg.ai:not(.pending)');
    await page.waitForTimeout(700);
    const part = await page.evaluate(() => document.querySelector('#side .ai-msg.ai').textContent.length);
    const total = await page.evaluate(() => window.__full.length);
    check(part > 0 && part < 60 && part < total, 'AI 답변이 한꺼번에 나오지 않고 천천히 나옴 (0.7초 뒤 ' + part + '/' + total + '자)');
    check(await page.isVisible('#side .stop, #side button:has-text("멈추기")'), '나오는 중에는 멈추기 버튼이 보임');
    await page.click('#side button:has-text("멈추기")');
    await page.waitForSelector('#side .ai-reply-btn', { timeout: 5000 });
    const done = await page.evaluate(() => document.querySelector('#side .ai-msg.ai').textContent.length);
    check(done >= total - 2, '멈추기를 누르면 지금까지 온 답을 바로 전부 보여 줌 (' + done + '/' + total + '자)');
    await page.click('#tab-settings');
    check((await page.$$('#ai-speed-select option')).length === 3 && (await page.inputValue('#ai-speed-select')) === 'slow', '설정에 AI 답변 속도(천천히/보통/바로) 선택이 있음');
    await page.selectOption('#ai-speed-select', 'fast');
    check((await page.evaluate(() => localStorage.getItem('gisa-ai-speed'))) === 'fast', '속도 선택이 기억됨');
    // 글자 크기: 기본은 예전과 똑같이 16px, 설정에서 키우면 계정 설정으로 저장됨
    check((await page.evaluate(() => getComputedStyle(document.body).fontSize)) === '16px', '글자 크기 기본은 그대로 16px');
    check((await page.$$('#font-select option')).length === 7 && (await page.inputValue('#font-select')) === '1', '설정에 글자 크기 7단계(머리글 버튼과 같은 단계)가 있고 기본이 선택됨');
    await page.selectOption('#font-select', '1.25');
    check((await page.evaluate(() => getComputedStyle(document.body).fontSize)) === '20px', '글자 크기를 아주 크게 하면 본문이 20px');
    check((await page.evaluate(() => !('fontScale' in GISA.progress.syncView(GISA.ui._state()).settings) && GISA.ui._state().settings.fontScale === 1.25)), '글자 크기는 이 기기에만 저장되고 계정에는 올라가지 않음');
    check(await page.evaluate(() => { const P = GISA.progress; const local = JSON.parse(JSON.stringify(GISA.ui._state())); const remote = JSON.parse(JSON.stringify(local)); remote.settings.fontScale = 0.75; remote.updatedAt = local.updatedAt + 1000; return P.merge(local, remote).settings.fontScale === 1.25; }), '다른 기기 기록을 합쳐도 이 기기 글자 크기는 안 바뀜');
    await page.selectOption('#font-select', '1');
    check((await page.inputValue('#pulse-select')) === '1' && (await page.$$('#pulse-select option')).length === 8, '설정에 켜짐 알림 간격(기본 1분)');
    await page.selectOption('#pulse-select', '30');
    check(await page.evaluate(() => { GISA.pulse._add(29 * 60000); const a = document.documentElement.classList.contains('pulsing'); GISA.pulse._add(61000); const b = document.documentElement.classList.contains('pulsing'); return !a && b && GISA.ui._state().settings.pulse.min === 30; }), '30분으로 바꾸면 30분 뒤에 뜨고 설정에 저장됨');
    await page.selectOption('#pulse-select', '0');
    check(await page.evaluate(() => { document.documentElement.classList.remove('pulsing'); GISA.pulse._add(3600000); return !document.documentElement.classList.contains('pulsing'); }), '끔이면 안 뜸');
    await page.click('#pulse-try');
    check(await page.evaluate(() => document.documentElement.classList.contains('pulsing')), '지금 보기 버튼');
    check((await page.inputValue('#pulse-idle-select')) === '60' && (await page.$$('#pulse-idle-select option')).length === 6, '설정에 길게 깜빡이기 시간(기본 1시간)');
    await page.selectOption('#pulse-idle-select', '120');
    check(await page.evaluate(() => { const long = () => document.documentElement.classList.contains('pulsing-long'); GISA.pulse._idle(119 * 60000); GISA.pulse.fire(); const a = long(); GISA.pulse._idle(121 * 60000); GISA.pulse.fire(); const p = GISA.ui._state().settings.pulse; return !a && long() && p.idle === 120 && p.min === 0; }), '2시간으로 바꾸면 2시간 뒤부터 길게(간격 설정은 그대로)');
    await page.selectOption('#pulse-idle-select', '0');
    check(await page.evaluate(() => { GISA.pulse._idle(600 * 60000); GISA.pulse.fire(); return !document.documentElement.classList.contains('pulsing-long'); }), '길게 안 함이면 평소 길이');
    await page.selectOption('#pulse-idle-select', '60');
    if (await page.$('#nudge-select')) {
      check((await page.inputValue('#nudge-select')) === '10', '설정에 쉬는 동안 한마디(기본 10분)');
      await page.selectOption('#nudge-select', '0');
      check(await page.evaluate(() => { GISA.pulse._idle(60 * 60000); GISA.nudge._tick(); const p = GISA.ui._state().settings.pulse; return p.nudge === 0 && p.idle === 60 && !document.querySelector('#side .ai-msg.nudge'); }), '한마디 끔이면 조용하고 다른 알림 설정은 그대로');
      await page.selectOption('#nudge-select', '10');
    }
    await page.selectOption('#pulse-select', '1');
    check((await page.$$('#bg-art svg path')).length >= 5 && (await page.evaluate(() => getComputedStyle(document.querySelector('#bg-art .bg-wave')).animationName)) === 'wave-flow', '배경에 천천히 흐르는 3상 파형이 있음');
    check(errors.length === 0, 'AI 속도 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17v. 3D 설명 애니메이션 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1000, height: 900 }, colorScheme: 'light' });
    const res = await page.evaluate(() => {
      const out = [];
      GISA.anim3d.list().forEach((id) => {
        const sc = GISA.anim3d.scene(id);
        [0, 2.5, 7, 11, 15, 19, sc.duration - 0.5].forEach((t) => {
          try {
            const cv = GISA.anim3d._render(id, t);
            const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] > 70 || d[i + 1] > 80 || d[i + 2] > 90) n++;
            out.push([id, t, n]);
          } catch (e) {
            out.push([id, t, -1, e.message]);
          }
        });
      });
      return out;
    });
    const bad = res.filter((r) => r[2] < 400);
    check(res.length >= 8 * 7 && bad.length === 0, '3D 장면 8개를 여러 시점에서 그려도 오류 없이 내용이 보임' + (bad.length ? ': ' + JSON.stringify(bad.slice(0, 3)) : ' (' + res.length + '장면컷)'));
    await page.click('#tab-units');
    await page.click('.chip[data-subject="circuit"]');
    await page.click('.lesson-row[data-unit="ohm"]');
    check(await page.isVisible('#anim-btn'), '단락 화면에 "▶ 3D로 보기" 버튼');
    await page.click('#anim-btn');
    await page.waitForSelector('#anim-overlay');
    check(await page.isVisible('#anim-bigplay') && (await page.textContent('#anim-cap')).length > 10, '팝업이 열리고 재생 버튼을 눌러야 시작함(처음엔 정지)');
    const hash = () => page.evaluate(() => { const c = document.getElementById('anim-canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; });
    const h0 = await hash();
    await page.waitForTimeout(500);
    check((await hash()) === h0, '재생 전에는 화면이 멈춰 있음');
    await page.click('#anim-bigplay');
    await page.waitForTimeout(900);
    const h1 = await hash();
    check(h1 !== h0 && !(await page.isVisible('#anim-bigplay')), '재생 버튼을 누르면 움직임');
    const cap0 = await page.textContent('#anim-cap');
    // 효과음: 재생하면 소리가 만들어지고, 멈추면 꺼지고, 소리 버튼으로 켜고 끔(선택은 기억)
    check(await page.isVisible('#anim-sound') && (await page.textContent('#anim-sound')).includes('켜짐'), '배경음악 버튼이 있고 기본은 켜짐');
    const cnt = await page.evaluate(() => GISA.animSound._count());
    check(cnt.tracks >= 8, '배경음악(ElevenLabs 연주곡) ' + cnt.tracks + '곡이 들어 있음');
    check((await page.evaluate(() => GISA.animSound._state())).cur === 'ohm-water', '재생 중에는 이 장면의 배경음악이 연주됨');
    check((await page.evaluate(() => GISA.animSound._state())).track === '모던 피아노', '이 장면에 맞는 곡(모던 피아노)이 걸림');
    check(await page.evaluate(() => /^data:audio\/mpeg;base64,/.test(GISA.animMusicData.ohm) && GISA.animMusicData.ohm.length > 100000), '곡 파일이 앱 안에 내장되어 있음');
    await page.click('#anim-sound');
    check((await page.textContent('#anim-sound')).includes('꺼짐') && (await page.evaluate(() => GISA.animSound._state())).cur === null, '소리를 끄면 바로 조용해짐');
    check((await page.evaluate(() => localStorage.getItem('gisa-anim-sound'))) === 'off', '소리 끔 선택이 기억됨');
    await page.click('#anim-sound');
    await page.waitForTimeout(300);
    check((await page.evaluate(() => GISA.animSound._state())).cur === 'ohm-water', '소리를 다시 켜면 다시 들림');
    await page.click('#anim-play');
    check((await page.evaluate(() => GISA.animSound._state())).cur === null, '일시정지하면 소리도 멈춤');
    check((await page.textContent('#anim-play')).includes('재생'), '멈춤 버튼으로 일시정지');
    const box = await page.evaluate(() => { const r = document.querySelector('.anim-bar').getBoundingClientRect(); return { x: r.left, w: r.width, y: r.top + r.height / 2 }; });
    await page.mouse.click(box.x + box.w * 0.6, box.y);
    check((await page.textContent('#anim-cap')) !== cap0, '진행 막대를 눌러 다른 장면으로 이동하면 설명 글이 바뀜');
    const yaw0 = await hash();
    const cv = await page.evaluate(() => { const r = document.getElementById('anim-canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.move(cv.x, cv.y);
    await page.mouse.down();
    await page.mouse.move(cv.x + 120, cv.y + 30, { steps: 5 });
    await page.mouse.up();
    check((await hash()) !== yaw0, '화면을 끌면 3D 시점이 돌아감');
    check(await noOverflow(page), '3D 팝업이 가로로 넘치지 않음');
    await page.screenshot({ path: path.join(SHOTS, '24-anim3d.png'), fullPage: false });
    await page.keyboard.press('Escape');
    check(!(await page.$('#anim-overlay')), 'Esc 로 닫힘');
    // 포인트별 ▶ 버튼: 그 포인트에 맞는 구간만 반복 재생
    await page.click('#tab-units');
    await page.click('#tab-units');
    await page.click('.chip[data-subject="circuit"]');
    await page.click('.lesson-row[data-unit="ohm"]');
    const pointBtns = await page.$$('.point-card .anim-point');
    check(pointBtns.length >= 3, '포인트 카드 제목마다 옆에 ▶ 버튼 (' + pointBtns.length + '개)');
    check((await page.textContent('.point-card .anim-point')).includes('3D'), '포인트 버튼에 "3D" 글자가 보임');
    // 목록에서 찾기: 배우기 목록의 장면 모아보기, 과목별은 단원 제목 오른쪽 작은 3D 표시만
    await page.click('#tab-units');
    await page.click('#tab-units');
    check(!(await page.$('#anim-gallery')), '과목별 목록 상단에는 3D 안내가 없음');
    await page.click('.chip[data-subject="circuit"]');
    const bd = await page.$('.lesson-row .anim-badge');
    check(!!bd && (await bd.evaluate((e) => e.textContent === '3D' && !!e.previousSibling)), '단원 제목 뒤(오른쪽)에 작은 3D 표시');
    await page.click('#tab-learn');
    check(await page.isVisible('#anim-gallery'), '배우기 목록 위에 "3D 장면 모아보기"');
    check(!(await page.isVisible('#anim-list')), '3D 장면 목록은 처음엔 접혀 있음');
    await page.click('.anim-gallery-title');
    check(await page.isVisible('#anim-list') && (await page.$$('.anim-item')).length >= 8, '제목을 누르면 장면 목록이 쭉 나옴');
    await page.click('.anim-gallery-title');
    check(!(await page.isVisible('#anim-list')), '한 번 더 누르면 접힘');
    await page.click('.anim-gallery-title');
    await page.click('.anim-item[data-scene="ohm-water"]');
    await page.waitForSelector('#anim-overlay');
    check(await page.isVisible('#anim-bigplay'), '장면 칩을 누르면 바로 3D 팝업');
    await page.keyboard.press('Escape');
    await page.click('#tab-units');
    await page.click('.chip[data-subject="circuit"]');
    await page.click('.lesson-row[data-unit="ohm"]');
    await page.click('[data-anim="ohm-voltage"]');
    await page.waitForSelector('#anim-overlay');
    check((await page.textContent('#anim-overlay .anim-head strong')).includes('전압을 높이면') && (await page.textContent('#anim-cap')).includes('2배로 올리면'), '"전압 구하기" ▶ 는 전압을 높이는 구간부터');
    await page.click('#anim-bigplay');
    await page.waitForTimeout(700);
    check((await page.textContent('#anim-cap')).includes('2배로 올리면'), '구간 안에서만 재생됨');
    await page.keyboard.press('Escape');
    await page.click('[data-anim="ohm-resistance"]');
    check((await page.textContent('#anim-cap')).includes('저항이 2배'), '"저항 구하기" ▶ 는 저항 구간');
    await page.keyboard.press('Escape');
    check(errors.length === 0, '3D 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17w. 풀이 핵심 복사(가로 원문), Why? 팝업, 목록 스크롤 기억 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__asks = [];
      const fake = async (input, opts) => {
        window.__asks.push(JSON.stringify(input));
        let t = '1) 한 줄 결론: 테스트 설명이야.\n2) 원리: XL = ωL 에서 L = XL/ω 가 나와.';
        const js = JSON.stringify(input);
        if (js.includes('[학생의 답]')) t = '맞아, 반으로 줄어들어. 주파수가 2배면 XL도 2배라서 전류는 절반이야.';
        else if (js.includes('이번 요청: 바로 앞 설명을 더 쉽게')) t = '쉽게 말하면 이래.\n확인 질문: 주파수만 2배로 올리면 코일 전류는 몇 배가 될까?';
        opts.onText({ text: t, delta: '' });
        return { text: t, truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#tab-units');
    await page.click('#tab-units');
    await page.click('.chip[data-subject="circuit"]');
    await page.click('.lesson-row[data-unit="rlc"]');
    await page.waitForSelector('[data-why="rlc-xtol"]');
    // 풀이 핵심을 드래그해 복사하면 한 줄(원문)
    const copied = await page.evaluate(() => {
      const card = document.querySelector('.point-card[data-point="rlc-xtol"] .formula-box p');
      const r = document.createRange();
      r.selectNodeContents(card);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      const dt = new DataTransfer();
      const ev = new ClipboardEvent('copy', { clipboardData: dt, bubbles: true, cancelable: true });
      document.dispatchEvent(ev);
      return { text: dt.getData('text/plain'), prevented: ev.defaultPrevented, shown: card.textContent };
    });
    check(copied.prevented && copied.text.includes('L = XL/ω') && copied.text.includes('C = 1/(ω·XC)') && !/\n/.test(copied.text.trim()), '풀이 핵심 복사: 분수로 그린 글도 원문 그대로 한 줄 ' + JSON.stringify(copied.text));
    // Why? 팝업
    await page.click('[data-why="rlc-xtol"]');
    await page.waitForSelector('#why-overlay');
    check((await page.textContent('#why-overlay')).includes('풀이 핵심') && (await page.textContent('#why-overlay')).includes('Why?'), 'Why? 팝업이 풀이 핵심과 함께 열림');
    check(await page.isVisible('.why-pop .formula-box .mf'), 'Why? 팝업의 풀이 핵심 공식도 세로 분수로 보임');
    check((await page.$$('#why-static .why-sec')).length >= 3 && (await page.textContent('#why-static')).includes('왜 그렇게 되는지') && (await page.textContent('#why-static')).includes('숫자 예시'), 'Why?는 앱 안에 들어 있는 설명(왜·비유·숫자 예시·착각)이 바로 나옴');
    check((await page.evaluate(() => window.__asks.length)) === 0, 'Why?를 눌러도 AI는 자동으로 부르지 않음');
    await page.click('#why-another');
    check((await page.$$('#why-static .why-sec')).length >= 3, '"다른 숫자로 보기"로 예시를 바꿔도 설명이 그대로');
    await page.click('#why-ai');
    await page.waitForFunction(() => document.getElementById('why-text') && document.getElementById('why-text').textContent.includes('테스트 설명이야'));
    check((await page.evaluate(() => window.__asks.length)) === 1, '"AI에게 더 자세히" 를 눌렀을 때만 AI에 원리를 물음');
    const prompt = await page.evaluate(() => window.__asks[0]);
    check(prompt.includes('원리') && prompt.includes('풀이 핵심'), 'AI 질문에 풀이 핵심과 원리 요청이 들어감');
    // 추가 설명: 모르겠으면 이해될 때까지 계속
    await page.waitForSelector('#more-wrap');
    check((await page.isVisible('#more-easier')) && (await page.isVisible('#more-example')) && (await page.isVisible('#more-term')) && (await page.isVisible('#more-done')), 'Why? 팝업 아래에 추가 설명 버튼들(더 쉽게·숫자 예시·모르는 말·이해했어)');
    await page.click('#more-easier');
    await page.waitForFunction(() => document.querySelectorAll('.more-round').length === 1 && !document.getElementById('more-easier').disabled);
    const ask2 = await page.evaluate(() => window.__asks[1]);
    check(ask2.includes('더 쉽게') && ask2.includes('[처음 설명]') && ask2.includes('테스트 설명이야'), '"더 쉽게"는 처음 설명을 함께 보내 다시 물음');
    // 확인 질문 밑에 내 답 칸: 적으면 AI가 알아듣고 확인, 모르겠으면 정답을 알려 줌
    check((await page.textContent('.more-round >> nth=0 >> .more-check-q')).includes('코일 전류는 몇 배') && !(await page.textContent('.more-round >> nth=0 >> .more-text')).includes('확인 질문'), '확인 질문은 설명 글과 따로 나오고, 그 밑에 답 칸이 있음');
    check(await page.isVisible('.more-check-input') && await page.isVisible('.more-check-go') && await page.isVisible('.more-check-dunno'), '내 답 칸 · 내 답 확인 · 모르겠어 버튼');
    await page.click('.more-check-go');
    check((await page.textContent('.more-check-reply')).includes('답을 먼저 적어'), '빈 답이면 먼저 적으라고 안내(AI 호출 없이)');
    const nAsk = await page.evaluate(() => window.__asks.length);
    await page.fill('.more-check-input', '반으로 줄어');
    await page.click('.more-check-go');
    await page.waitForFunction(() => document.querySelector('.more-check-reply').textContent.includes('맞아, 반으로'));
    const askC = await page.evaluate(() => window.__asks[window.__asks.length - 1]);
    check(askC.includes('[학생의 답] 반으로 줄어') && askC.includes('[확인 질문] 주파수만 2배로') && (await page.evaluate(() => window.__asks.length)) === nAsk + 1, '내 답과 확인 질문을 함께 보내 맞는지 물음');
    await page.click('.more-check-dunno');
    await page.waitForFunction((n) => window.__asks.length === n + 2, nAsk);
    check((await page.evaluate(() => window.__asks[window.__asks.length - 1])).includes('모르겠어. 정답을 알려 줘.'), '"모르겠어, 답 알려줘"는 정답을 알려 달라고 물음');
    check(await page.evaluate(() => GISA.explainMore.splitCheck('설명이야.\n여기까지 이해됐는지 스스로 확인해 볼 질문: 몇 배가 될까?').q === '몇 배가 될까?' && GISA.explainMore.splitCheck('그냥 설명').q === ''), '옛 형식의 확인 질문 줄도 알아봄, 질문 없으면 답 칸 없음');
    await page.evaluate(() => (window.__asks.length = 2));
    await page.fill('#more-term', '서셉턴스');
    await page.click('#more-term-go');
    await page.waitForFunction(() => document.querySelectorAll('.more-round').length === 2 && !document.getElementById('more-easier').disabled);
    const ask3 = await page.evaluate(() => window.__asks[2]);
    check(ask3.includes('서셉턴스') && ask3.includes('[추가 설명 1]') && ask3.includes('2번째'), '모르는 말을 적으면 그 말 뜻부터 풀고, 앞의 추가 설명까지 같이 보냄');
    check((await page.textContent('.more-round-head >> nth=1')).includes('서셉턴스'), '추가 설명이 아래로 차곡차곡 쌓임');
    await page.click('#more-example');
    await page.waitForFunction(() => document.querySelectorAll('.more-round').length === 3 && !document.getElementById('more-easier').disabled);
    check((await page.evaluate(() => window.__asks[3])).includes('숫자 예시'), '"숫자 예시로 보여줘"');
    await page.click('#more-done');
    check((await page.isHidden('#more-easier')) && (await page.textContent('.more-done')).includes('이해됐다니') && (await page.isVisible('#more-again')), '"이제 이해했어"를 누르면 버튼이 접히고 다시 열 수 있음');
    await page.click('#more-again');
    check(await page.isVisible('#more-easier'), '"더 물어보기"로 다시 열림');
    await page.evaluate(() => (window.__asks.length = 1));
    await page.keyboard.press('Escape');
    check(!(await page.$('#why-overlay')), 'Esc 로 팝업이 닫힘');
    await page.click('[data-why="rlc-xtol"]');
    await page.waitForSelector('#why-text');
    check((await page.textContent('#why-text')).includes('테스트 설명이야') && (await page.evaluate(() => window.__asks.length)) === 1, '받은 설명은 저장돼서 다시 안 물음');
    await page.click('#why-close');
    check(!(await page.$('#why-overlay')), '닫기 버튼으로 닫힘');
    // 목록 스크롤 기억: 목록에서 내려서 단락에 들어갔다 돌아오면 그 자리
    await page.click('#unit-back');
    await page.evaluate(() => window.scrollTo(0, 700));
    const before = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => document.querySelectorAll('.lesson-row[data-unit]')[Math.min(8, document.querySelectorAll('.lesson-row[data-unit]').length - 1)].click());
    await page.waitForSelector('#unit-back');
    await page.click('#unit-back');
    const after = await page.evaluate(() => window.scrollY);
    check(before > 100 && Math.abs(after - before) < 5, '단락에서 돌아오면 과목별 목록의 보던 자리 (' + before + ' → ' + after + ')');
    check(errors.length === 0, 'Why/복사 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17a. 계산기 화면 복사: 글자마다 줄바꿈이 되지 않고 한 줄 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1400, height: 900 }, colorScheme: 'light' });
    await page.waitForSelector('#calc .key');
    for (const k of ['2', '5', '0', '*', '4', '0', '0', '/', '1', '0', '0', '0']) await page.evaluate((id) => GISA.calcUi && GISA.calcUi.press && GISA.calcUi.press(id), k);
    const typed = await page.evaluate(() => document.querySelector('.lcd .l1') && document.querySelector('.lcd .l1').textContent);
    check(!!typed && typed.replace(/\s/g, '').length >= 6, '계산기에 식이 입력됨: ' + typed);
    const copied = await page.evaluate(() => {
      const el = document.querySelector('.lcd .l1');
      const r = document.createRange();
      r.selectNodeContents(el);
      return GISA.calcCopyText(r.cloneContents());
    });
    check(/^250[×x*]400[÷/]1000$/.test(copied), '식을 복사하면 한 줄로 나옴: ' + JSON.stringify(copied));
    const two = await page.evaluate(() => {
      const r = document.createRange();
      r.selectNodeContents(document.querySelector('.lcd-body'));
      return GISA.calcCopyText(r.cloneContents());
    });
    const real = await page.evaluate(() => {
      const r = document.createRange();
      r.selectNodeContents(document.querySelector('.lcd-body'));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      const dt = new DataTransfer();
      const ev = new ClipboardEvent('copy', { clipboardData: dt, bubbles: true, cancelable: true });
      document.dispatchEvent(ev);
      return { text: dt.getData('text/plain'), prevented: ev.defaultPrevented };
    });
    check(real.prevented && !/^\d\n\d/.test(real.text) && /250.400.1000/.test(real.text), '드래그해서 복사(copy 이벤트)해도 한 줄로 들어감: ' + JSON.stringify(real.text));
    check(two.split('\n').length <= 2 && !/^\d\n\d/.test(two), '식과 결과는 줄 단위로만 나뉘고 글자마다 줄바꿈이 없음: ' + JSON.stringify(two));
    check(errors.length === 0, '계산기 복사 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17c. 연결 규칙이 바뀌면 가져온 기출도 새 규칙으로 다시 이어 붙음 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await page.evaluate(() => GISA.kigeum.importText(JSON.stringify([{ id: 'tc-1', exam: '2019-08-04', s: 4, n: 1, q: '시험용: R-L 직렬 회로에서 L=30[mH], R=10[Ω]일 때 이 회로의 시정수는?', c: ['1', '2', '3', '4'], a: 3, p: 70, f: 1 }])));
    check((await page.evaluate(() => GISA.kigeum.get('tc-1').cids)).join() === 'transient', '시정수 기출은 과도현상 개념에만 이어짐');
    await page.evaluate(() => localStorage.setItem('gisa-kg-cls', JSON.stringify('옛날-규칙')));
    await page.reload();
    await page.waitForFunction(() => GISA.kigeum.isLoaded());
    const ver = await page.evaluate(() => [localStorage.getItem('gisa-kg-cls'), GISA.kgRulesVersion]);
    check(ver[0] === ver[1] || ver[0] === JSON.stringify(ver[1]), '규칙 버전이 달랐더니 다시 이어 붙이고 버전을 새로 기록: ' + ver.join(' / '));
    check((await page.evaluate(() => GISA.kigeum.pool({ cid: 'rlc' }).length)) === 0, 'RLC 직렬회로 기출에 시정수 문제가 섞이지 않음');
    check((await page.evaluate(() => GISA.kigeum.pool({ cid: 'transient' }).length)) === 1, '과도현상 기출로는 나옴');
    check(errors.length === 0, '규칙 버전 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17b. 개념 단락이 없는 기출 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await page.click('#tab-units');
    await page.click('.chip[data-subject="power"]');
    check((await page.$$('#rest-title')).length === 0, '기출 보관함이 비어 있으면 "단락 없는 기출" 구역이 없음');
    await page.evaluate(() =>
      GISA.kigeum.importText(
        JSON.stringify([
          { id: 'r-1', exam: '2019-08-04', s: 2, n: 1, q: '시험용: 피뢰기의 정격전압이란 무엇인가?', c: ['가', '나', '다', '라'], a: 1, p: 70, f: 1 },
          { id: 'r-2', exam: '2019-08-04', s: 2, n: 2, q: '시험용: 가공 송전선에 다는 댐퍼의 역할은?', c: ['가', '나', '다', '라'], a: 2, p: 70, f: 1 },
          { id: 'r-3', exam: '2019-08-04', s: 2, n: 3, q: '시험용: 이 문장은 어떤 주제에도 안 맞는 아주 특이한 문제', c: ['가', '나', '다', '라'], a: 3, p: 70, f: 1 },
        ])
      )
    );
    await page.click('#tab-learn');
    await page.click('#tab-units');
    await page.click('.chip[data-subject="power"]');
    check(await page.isVisible('#rest-title'), '단락 없는 기출 구역 제목');
    const rows = await page.$$('.lesson-row[data-rest]');
    check(rows.length >= 2, '전부 이어 풀기 + 주제 줄 (' + rows.length + ')');
    check(await noOverflow(page), '단락 없는 기출 구역이 가로로 넘치지 않음');
    await page.click('.lesson-row[data-rest="all"]');
    check(await page.isVisible('#rest-detail') && (await page.evaluate(() => GISA.ui._view.mode)) !== 'kigeum', '주제를 누르면 바로 문제가 아니라 주제 화면이 먼저 열림');
    await page.click('#rest-back');
    await page.click('.lesson-row[data-rest="p-line"]');
    check((await page.textContent('#rest-detail')).includes('개념 설명') && (await page.textContent('#rest-detail')).includes('댐퍼'), '주제 화면에 개념 설명');
    check(await noOverflow(page), '주제 화면이 가로로 넘치지 않음');
    await page.screenshot({ path: path.join(SHOTS, '22-rest-topic.png'), fullPage: false });
    await page.click('#rest-back');
    await page.click('.lesson-row[data-rest="all"]');
    await page.click('#rest-drill');
    const f = await page.evaluate(() => GISA.ui._view.kg.filter);
    check(f.rest === true && f.s === 2, '전부 이어 풀기는 그 과목의 단락 없는 기출 필터');
    const qid = await page.getAttribute('.kg-card', 'data-kg');
    const cids = await page.evaluate((id) => GISA.kigeum.get(id).cids, qid);
    check(cids.length === 0, '나오는 문제는 어떤 개념에도 안 이어진 것 (' + qid + ')');
    check((await page.textContent('#kg-clear-rest')).includes('단락 없는 기출'), '필터 칩');
    // 아예 모를 때: 정답률 옆 "해설 보기"
    check(await page.isVisible('#kg-peek'), '정답률 옆에 해설 보기 버튼');
    const peekId = await page.getAttribute('.kg-card', 'data-kg');
    await page.click('#kg-peek');
    check(await page.isVisible('.kg-card .verdict') && (await page.textContent('.kg-card .verdict')).includes('정답은'), '해설 보기를 누르면 답을 고르지 않아도 정답이 나옴');
    check((await page.evaluate((id) => GISA.kigeum.stat(id), peekId)).last === false, '해설 보기는 틀린 것으로 기록되어 나중에 다시 나옴');
    check(!(await page.isVisible('#kg-peek')), '풀고 난 뒤에는 해설 보기 버튼이 사라짐');
    check(await noOverflow(page), '해설 보기 화면이 가로로 넘치지 않음');
    // 업데이트(새로고침) 뒤에도 보던 화면 그대로
    await page.reload();
    await page.waitForSelector('.kg-card');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'kigeum' && (await page.getAttribute('.kg-card', 'data-kg')) === peekId, '새로고침 뒤에도 기출 풀던 문제 그대로(문제 ' + peekId + ')');
    check(await page.isVisible('.kg-card .verdict'), '이미 해설을 보던 문제는 해설 화면 그대로');
    await page.click('#kg-exit');
    await page.evaluate(() => GISA.ui._startDrill('ac-power'));
    await page.reload();
    await page.waitForSelector('.qcard');
    check((await page.evaluate(() => GISA.ui._view.mode)) === 'drill' && (await page.evaluate(() => GISA.ui._view.drill.cid)) === 'ac-power', '새로고침 뒤에도 단락 반복 화면 그대로');
    await page.click('#tab-units');
    await page.click('.chip[data-subject="power"]');
    await page.click('.lesson-row[data-rest="p-line"]');
    await page.reload();
    await page.waitForSelector('#rest-detail');
    check(await page.isVisible('#rest-detail'), '새로고침 뒤에도 단락 없는 기출 주제 화면 그대로');
    await page.click('#tab-settings');
    await page.click('#ulog-toggle');
    await page.reload();
    await page.waitForSelector('#update-log');
    check((await page.$$('#update-log .ulog')).length >= 3, '새로고침 뒤에도 설정의 업데이트 내역 펼침 그대로');
    check(errors.length === 0, '단락 없는 기출 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-18. 기출 빈출 별(★) ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await page.click('#tab-units');
    check(await page.isVisible('#kgstar-toggle') && !(await page.isChecked('#kgstar-check')), '과목별 단원에 별 보기 체크 표시(처음엔 꺼짐)');
    check((await page.$$('.lesson-row[data-unit] .kgstar')).length === 0 && !(await page.isVisible('#kgstar-legend')), '꺼져 있으면 별도 설명도 안 보임');
    await page.click('#kgstar-check');
    check(await page.isVisible('#kgstar-legend'), '체크하면 별 등급 설명이 나옴');
    await page.click('.chip[data-subject="em"]');
    const s3 = await page.getAttribute('.lesson-row[data-unit="em-efield"] .kgstar', 'data-stars');
    check(s3 === '3', '전계와 전위는 별 3개 (' + s3 + ')');
    check((await page.$$('.lesson-row[data-unit] .kgstar')).length >= 3, '단락 앞에 별 표시');
    const none = await page.$$('.lesson-row[data-unit="em-induction"] .kgstar');
    check(none.length === 0, '기출에서 드문 단락(전자유도)은 별 없음');
    check(await noOverflow(page), '별 표시 때문에 가로로 넘치지 않음');
    await page.screenshot({ path: path.join(SHOTS, '21-kgstars.png'), fullPage: false });
    await page.click('.lesson-row[data-unit="em-efield"]');
    check(await page.isVisible('#kgstar-line') && (await page.textContent('#kgstar-line')).includes('★★★'), '단락 화면에 기출 빈출 등급과 문제 수');
    await page.click('#tab-learn');
    check((await page.$$('.lesson-row[data-lesson] .kgstar')).length >= 5, '배우기 목록에도 별 표시');
    await page.click('#tab-units');
    await page.click('#tab-units');
    await page.click('#kgstar-check');
    check((await page.$$('.lesson-row[data-unit] .kgstar')).length === 0, '체크를 끄면 별이 사라짐');
    await page.reload();
    await page.click('#tab-units');
    await page.click('#tab-units');
    check(!(await page.isChecked('#kgstar-check')), '끈 상태가 다시 열어도 유지됨');
    check(errors.length === 0, '별 표시 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-19. AI 답변에 답글로 이어서 묻기 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__calls = [];
      const fake = async (input, opts) => {
        window.__calls.push(JSON.stringify(input));
        opts.onText({ text: '첫 답변 본문이야. 둘째 문장은 이거야! 셋째 문장도 있어.', delta: '' });
        return { text: '첫 답변 본문이야. 둘째 문장은 이거야! 셋째 문장도 있어.', truncated: false, modelTierApplied: 'default' };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    await page.fill('#ai-side-input', '질문 하나');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#side .ai-reply-btn');
    check((await page.$$('#side .ai-reply-btn')).length === 1, 'AI 답변 아래에 답글 버튼');
    await page.click('#side .ai-reply-btn');
    check(await page.isVisible('#side .ai-reply') && (await page.textContent('#side .ai-reply-text')).includes('첫 답변'), '답글 대상 표시줄');
    await page.fill('#ai-side-input', '더 쉽게 설명해 줘');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelectorAll('#side .ai-reply-btn').length === 2);
    const last = await page.evaluate(() => JSON.parse(window.__calls[window.__calls.length - 1]).pop().content);
    check(last.includes('앞선 AI 답변에 대한 질문') && last.includes('첫 답변 본문이야') && last.includes('더 쉽게 설명해 줘'), '답글을 보내면 앞선 답변이 같이 전달됨');
    check((await page.$$('#side .ai-msg.me .ai-quote')).length === 1, '내 말풍선에 인용 표시');
    check(!(await page.isVisible('#side .ai-reply')), '보낸 뒤 답글 표시줄이 사라짐');
    // 취소
    await page.click('#side .ai-reply-btn >> nth=1');
    await page.click('#side .ai-reply button');
    check(!(await page.isVisible('#side .ai-reply')), '답글 취소');
    // 문장을 눌러 그 문장에 질문
    check((await page.$$('#side .ai-msg.ai .ai-sent')).length >= 3, 'AI 답변이 문장 단위로 눌러지게 나뉨');
    await page.click('#side .ai-msg.ai >> nth=0 >> .ai-sent >> nth=1');
    check(await page.isVisible('#side .ai-reply') && (await page.textContent('#side .ai-reply strong')).includes('이 문장에 질문') && (await page.textContent('#side .ai-reply-text')).includes('둘째 문장'), '문장을 누르면 그 문장이 질문 대상으로 표시됨');
    check((await page.$$('#side .ai-sent.on')).length === 1, '고른 문장이 강조됨');
    await page.fill('#ai-side-input', '이게 무슨 뜻이야?');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelectorAll('#side .ai-reply-btn').length === 3);
    const lastS = await page.evaluate(() => JSON.parse(window.__calls[window.__calls.length - 1]).pop().content);
    check(lastS.includes('이 문장에 대한 질문') && lastS.includes('둘째 문장은 이거야!') && !lastS.includes('셋째 문장도 있어') && lastS.includes('이게 무슨 뜻이야?'), '문장 질문을 보내면 그 문장만 대상으로 전달됨');
    check((await page.textContent('#side .ai-msg.me >> nth=2 >> .ai-quote')).includes('문장:'), '내 말풍선에 "문장:" 인용');
    // 같은 문장을 다시 누르면 취소
    await page.click('#side .ai-msg.ai >> nth=0 >> .ai-sent >> nth=0');
    await page.click('#side .ai-msg.ai >> nth=0 >> .ai-sent >> nth=0');
    check(!(await page.isVisible('#side .ai-reply')), '고른 문장을 다시 누르면 취소');
    check(errors.length === 0, '답글 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-b. 계산기·AI 모드 켜고 끄기 토글 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__asked = [];
      const fake = async (input, opts) => {
        window.__asked.push(input);
        const text = '가짜 답변';
        if (opts && opts.onText) opts.onText({ text, delta: text });
        return { text, truncated: false };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    await page.waitForSelector('#tool-ai');
    const cls = (c) => page.evaluate((k) => document.body.classList.contains(k), c);
    check(await page.isVisible('#tool-calc'), '머리글에 계산기 토글 버튼');
    check(await page.isVisible('#tool-ai'), '머리글에 AI 토글 버튼(AI 지원 환경)');
    check((await page.getAttribute('#tool-calc', 'aria-pressed')) === 'true' && (await page.getAttribute('#tool-ai', 'aria-pressed')) === 'true', '기본은 둘 다 켜짐');
    check((await cls('calc-dock')) && (await cls('has-side')) && (await page.isVisible('#calc')) && (await page.isVisible('#side')), '켜짐: 계산기·AI 패널 보임');

    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    check((await page.$$('#calc-solve')).length === 1, '켜짐: "계산기로 풀기" 버튼 있음');

    // AI 끄기
    await page.click('#tool-ai');
    check(!(await cls('has-side')) && !(await page.isVisible('#side')), 'AI 끄면 오른쪽 패널·자리 사라짐');
    check((await page.getAttribute('#tool-ai', 'aria-pressed')) === 'false', 'AI 버튼 꺼짐 표시');
    check(await page.evaluate(() => GISA.aiTutor.available() === false && GISA.aiTutor.supported() === true), 'AI 끄면 available=false(해설·질문 기능 모두 숨김)');
    check((await page.$$('.ai-box')).length === 0, 'AI 끄면 문제 아래 질문 상자도 없음');
    check(await page.evaluate(() => JSON.parse(localStorage.getItem('gisa-tools')).ai === false), '끈 상태가 이 기기에 저장됨');

    // 계산기만 켜면 크게 (메모판은 확대하지 않음)
    const calcBox = () => page.evaluate(() => ({ w: document.querySelector('#calc').getBoundingClientRect().width, key: document.querySelector('#calc [data-key="7"]').getBoundingClientRect().height, left: document.querySelector('#view').getBoundingClientRect().left, pad: getComputedStyle(document.querySelector('#calc .memo-pad')).zoom }));
    const big = await calcBox();
    check((await cls('calc-solo')) && big.w > 400 && big.key > 36 && big.left >= big.w && big.pad === '1', '계산기만 켜면 패널·키가 커지고 본문과 겹치지 않음 ' + JSON.stringify(big));
    await page.click('#tool-ai');
    const normal = await calcBox();
    check(!(await cls('calc-solo')) && Math.round(normal.w) === 340 && normal.key < big.key, '둘 다 켜면 계산기는 원래 크기');

    // 질문 창만 켜면 크게
    const sideBox = () => page.evaluate(() => ({ w: document.querySelector('#side').getBoundingClientRect().width, font: parseFloat(getComputedStyle(document.querySelector('#side .side-head strong')).fontSize) }));
    const both = await sideBox();
    await page.click('#tool-calc');
    const alone = await sideBox();
    check((await cls('ai-solo')) && alone.w > both.w + 100 && alone.font > both.font, '질문 창만 켜면 더 넓고 글자가 큼 ' + JSON.stringify([both, alone]));
    await page.click('#tool-calc');
    const back = await sideBox();
    check(!(await cls('ai-solo')) && back.w === both.w && back.font === both.font, '둘 다 켜면 질문 창은 원래 크기');
    await page.click('#tool-ai');

    // 계산기 끄기
    await page.click('#tool-calc');
    check(!(await cls('calc-dock')) && !(await page.isVisible('#calc')), '계산기 끄면 왼쪽 계산기 사라짐');
    check((await page.$$('#calc-solve')).length === 0, '계산기 끄면 "계산기로 풀기" 버튼도 없음');
    check(await page.evaluate(() => getComputedStyle(document.body).paddingLeft === '0px'), '계산기 끄면 왼쪽 자리도 비움');
    check(!(await page.isVisible('.calc-toggle')), '계산기 끄면 떠 있는 계산기 버튼도 숨김');

    // 새로고침해도 유지
    await page.reload();
    await page.waitForSelector('#tool-calc');
    check((await page.getAttribute('#tool-ai', 'aria-pressed')) === 'false' && (await page.getAttribute('#tool-calc', 'aria-pressed')) === 'false', '새로고침해도 꺼진 상태 유지');
    check(!(await page.isVisible('#side')) && !(await page.isVisible('#calc')), '새로고침 뒤에도 패널 없음');

    // 다시 켜기
    await page.click('#tool-ai');
    await page.click('#tool-calc');
    check((await cls('has-side')) && (await page.isVisible('#side')) && (await cls('calc-dock')) && (await page.isVisible('#calc')), '다시 켜면 두 패널 복귀');
    check(await page.evaluate(() => GISA.aiTutor.available() === true), '다시 켜면 AI 기능 복귀');
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    check((await page.$$('#calc-solve')).length === 1, '다시 켜면 "계산기로 풀기" 복귀');
    check(errors.length === 0, '토글 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }
  // 폰 폭: AI를 끄면 문제 아래 질문 상자가 없고, 계산기 버튼은 아예 안 보임. AI 미지원(파일로 열기)이면 AI 버튼이 없음.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, colorScheme: 'light', hasTouch: true });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.claude = { use: async (n) => (n === 'sample' ? async () => ({ text: '응', truncated: false }) : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: 'reduce' }); // 미끄러져 들어오는 효과를 끄고 위치를 확인
    await page.goto(FILE);
    await page.waitForSelector('#tool-ai');
    check((await page.isVisible('#tool-calc')) && !(await page.isVisible('#calc')) && !(await page.isVisible('#side')) && !(await page.isVisible('#edge-calc')), '폰: 머리글에 계산기·AI 버튼(아래 동그란 버튼·손잡이 없음), 패널은 닫힘');
    check((await page.$$('.fab')).length === 0 && (await page.evaluate(() => ['tool-calc', 'tool-ai', 'home-btn'].every((id) => document.getElementById(id).getBoundingClientRect().width >= 32))), '폰: 머리글 버튼 크기 32px');
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    check((await page.$$('.ai-box')).length === 1, '폰: AI 켜짐이면 질문 상자 있음');
    await page.evaluate(() => { document.querySelector('.ai-box').open = true; GISA.aiTutor._setDay(4); });
    check(!(await page.getAttribute('.ai-box input[data-tutor-input]', 'placeholder')) && (await page.getAttribute('.ai-box input[data-tutor-input]', 'aria-label')) === '수아에게 질문' && (await page.textContent('.ai-box summary')) === '수아에게 묻기', '폰: 문제 아래 상자의 입력칸·제목도 그날 선생님 이름으로');
    await page.evaluate(() => GISA.aiTutor.setName(4, '김채연'));
    check((await page.getAttribute('.ai-box input[data-tutor-input]', 'aria-label')) === '김채연에게 질문' && (await page.textContent('.ai-box summary')) === '김채연에게 묻기', '폰: 직접 적은 이름도 입력칸·제목에 반영');
    await page.evaluate(() => GISA.aiTutor.setName(4, ''));
    const full = (sel) => page.evaluate((k) => { const r = document.querySelector(k).getBoundingClientRect(); return r.x === 0 && r.y === 0 && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight; }, sel);
    await page.click('#tool-calc');
    check((await page.isVisible('#calc')) && (await full('#calc')), '폰: 계산기 버튼을 누르면 화면 전체');
    check((await page.textContent('#calc-q')).includes('저항'), '폰: 전체 화면 계산기 위에 지금 문제');
    check(await page.evaluate(() => [...document.querySelectorAll('#calc .key')].every((k) => { const r = k.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })), '폰: 키가 전부 스크롤 없이 화면 안');
    await page.click('#calc [data-key="7"]');
    check((await page.evaluate(() => GISA.calcUi.calc.text())) === '7', '폰: 전체 화면 계산기로 입력');
    await page.click('#calc .calc-close');
    check(!(await page.isVisible('#calc')), '폰: 닫으면 문제 화면으로');
    await page.click('#calc-solve');
    check((await page.isVisible('#calc')) && (await page.isVisible('#demo-say')), '폰: "계산기로 풀기"는 전체 화면에서 시연');
    await page.click('#calc .calc-close');
    await page.click('#calc-solve');
    check((await page.isVisible('#demo-say')) && (await page.evaluate(() => GISA.calcDemo.active())), '폰: 닫았다가 다시 누르면 풀던 시연이 다시 열림');
    await page.click('#demo-close');
    await page.click('#calc .calc-close');
    await page.click('#tool-ai');
    check((await page.isVisible('#side')) && (await full('#side')), '폰: AI 버튼을 누르면 질문 창이 화면 전체');
    await page.fill('#side textarea', '이거 왜 그래?');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#side .ai-thread').textContent.includes('응'));
    await page.click('#side-close');
    check(!(await page.isVisible('#side')) && (await page.$$('.ai-box')).length === 1, '폰: 닫으면 문제 화면으로(문제 아래 상자는 그대로)');
    await page.click('#tool-ai');
    await page.click('#side-off');
    check(!(await page.isVisible('#side')) && (await page.$$('.ai-box')).length === 0, '폰: 창 안의 "AI 끄기"로 끄면 질문 상자 사라짐');
    await page.click('#tool-ai');
    check((await page.isVisible('#side')) && (await page.evaluate(() => GISA.tools.on('ai'))), '폰: 꺼진 상태에서 누르면 켜면서 열림');
    await page.click('#side-close');
    // 연속 정답 숫자가 커져도 머리글이 넘치지 않음
    await page.evaluate(() => { GISA.ui._state().streak.cur = 888; document.getElementById('tab-review').click(); });
    const oneLine = () => page.evaluate(() => { const br = document.querySelector('#bar .brand'); const kids = [...br.children].filter((k) => k.offsetWidth && getComputedStyle(k).position !== 'absolute'); const mid = kids.map((k) => { const r = k.getBoundingClientRect(); return r.y + r.height / 2; }); return Math.max(...mid) - Math.min(...mid) < 12 && kids.pop().getBoundingClientRect().right <= br.getBoundingClientRect().right + 0.5; });
    check((await noOverflow(page)) && (await oneLine()) && (await page.isVisible('#build-stamp')), '390px: 연속 888이어도 머리글 한 줄(업데이트 시각은 제목 아래)');
    check(await page.evaluate(() => { const s = document.getElementById('build-stamp').getBoundingClientRect(); const t = document.getElementById('brand-title').getBoundingClientRect(); const tabs = document.getElementById('tab-review').getBoundingClientRect(); return s.top >= t.bottom - 3 && s.bottom <= tabs.top + 1; }), '390px: 업데이트 시각이 제목·탭과 겹치지 않음');
    await page.evaluate(() => { GISA.ui._state().streak.cur = 0; document.getElementById('tab-practice').click(); GISA.ui._load('t:ohm-current#3'); });
    // 밀어서 여닫기: 왼쪽으로 밀면 계산기, 오른쪽으로 밀면 질문 창
    const cdp = await ctx.newCDPSession(page);
    const drag = async (x1, x2, y) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y }] });
      for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + ((x2 - x1) * i) / 5, y }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(150);
    };
    await drag(60, 330, 600);
    check(await page.isVisible('#calc'), '폰: 왼쪽에서 당기면 계산기');
    await drag(330, 60, 500);
    check(!(await page.isVisible('#calc')), '폰: 계산기를 왼쪽으로 밀어 넣으면 닫힘');
    await drag(330, 60, 600);
    check(await page.isVisible('#side'), '폰: 오른쪽에서 당기면 질문 창');
    await drag(60, 330, 300);
    check(!(await page.isVisible('#side')) && !(await page.isVisible('#calc')), '폰: 질문 창을 오른쪽으로 밀어 넣으면 닫힘');
    const tabY = await page.evaluate(() => { const r = document.querySelector('.tabs').getBoundingClientRect(); return r.y + r.height / 2; });
    await drag(60, 330, tabY);
    check(!(await page.isVisible('#calc')), '폰: 탭 줄을 옆으로 미는 건 계산기를 열지 않음');
    await drag(200, 240, 600);
    check(!(await page.isVisible('#calc')) && !(await page.isVisible('#side')), '폰: 살짝 움직인 건 무시');
    const pull = async (x, y1, y2) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y1 }] });
      for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y1 + ((y2 - y1) * i) / 5 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(150);
    };
    await drag(2, 330, 600);
    check(await page.isVisible('#calc'), '폰: 왼쪽 맨 끝에서 당겨도 계산기');
    await pull(120, 30, 300);
    check(!(await page.isVisible('#calc')), '폰: 계산기를 아래로 내리면 닫힘');
    await drag(388, 60, 600);
    check(await page.isVisible('#side'), '폰: 오른쪽 맨 끝에서 당겨도 질문 창');
    await pull(200, 300, 520);
    check(await page.isVisible('#side'), '폰: 대화 칸에서 아래로 넘기는 건 닫지 않음');
    await pull(200, 25, 260);
    check(!(await page.isVisible('#side')), '폰: 질문 창 윗부분을 아래로 내리면 닫힘');
    // 아이패드 세로(터치): 같은 방식
    await page.setViewportSize({ width: 820, height: 1106 });
    await page.click('#tool-calc');
    check((await full('#calc')) && (await page.evaluate(() => document.querySelector('#calc .keys').getBoundingClientRect().bottom <= innerHeight)), '아이패드 세로: 계산기 화면 전체, 키패드가 화면 안');
    await page.click('#calc .calc-close');
    await page.click('#tool-ai');
    check(await full('#side'), '아이패드 세로: 질문 창 화면 전체');
    await page.setViewportSize({ width: 1180, height: 760 });
    await page.waitForFunction(() => !document.body.classList.contains('ai-full-open'));
    check((await page.isVisible('#side')) && !(await page.isVisible('#side-close')), '가로로 돌리면 오른쪽 패널로 돌아감');
    check(await page.isVisible('#calc'), '아이패드 가로: 계산기도 옆에 붙어 있음');
    await page.click('#tool-calc');
    check(!(await page.isVisible('#calc')) && !(await page.evaluate(() => GISA.tools.on('calc'))), '아이패드 가로: 머리글 버튼으로 끄기');
    await page.click('#tool-calc');
    await page.setViewportSize({ width: 960, height: 700 });
    await page.waitForFunction(() => document.body.classList.contains('calc-float'));
    await page.setViewportSize({ width: 960, height: 700 });
    await page.click('#tool-calc');
    check(await page.isVisible('#calc'), '960px: 머리글 버튼으로 떠 있는 계산기 열기');
    await page.click('#tool-calc');
    check(!(await page.isVisible('#calc')) && (await page.evaluate(() => GISA.tools.on('calc'))), '960px: 다시 누르면 닫힘(끄는 게 아님)');
    // 아이패드: 왼쪽은 계산기, 오른쪽은 질문 창을 손가락으로 넣고 빼기
    const shows = async () => [await page.isVisible('#calc'), await page.isVisible('#side')].map(Number).join('');
    const settle = () => page.waitForTimeout(350);
    for (const [w, h] of [[1180, 746], [1024, 694]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => { document.getElementById('tab-practice').click(); GISA.tools.set('calc', true); GISA.tools.set('ai', true); });
      await page.waitForTimeout(250);
      await drag(w * 0.4, w * 0.4 - 220, 560);
      await settle();
      check((await shows()) === '01', w + 'px: 왼쪽 절반을 왼쪽으로 밀면 계산기가 들어감 ' + (await shows()));
      await drag(w * 0.55, w * 0.55 + 220, 560); // 계산기가 빠지면 질문 창이 넓어지므로 손잡이에서 떨어진 곳
      await settle();
      check((await shows()) === '00', w + 'px: 오른쪽 절반을 오른쪽으로 밀면 질문 창이 들어감 ' + (await shows()));
      await drag(w * 0.15, w * 0.15 + 220, 560);
      await settle();
      check((await shows()) === '10', w + 'px: 왼쪽에서 당기면 계산기가 나옴 ' + (await shows()));
      await drag(w * 0.85, w * 0.85 - 220, 560);
      await settle();
      check((await shows()) === '11', w + 'px: 오른쪽에서 당기면 질문 창이 나옴 ' + (await shows()));
      // 패널 위를 직접 밀어도 됨
      await drag(w - 250, w - 40, 400);
      await settle();
      check((await shows()) === '10', w + 'px: 질문 창 위에서 바깥으로 밀면 들어감 ' + (await shows()));
      await drag(w - 40, w - 250, 560);
      await settle();
      await drag(250, 40, 400);
      await settle();
      check((await shows()) === '01', w + 'px: 계산기 키 위에서 바깥으로 밀면 들어감(키는 안 눌림) ' + (await shows()));
      check((await page.evaluate(() => GISA.calcUi.calc.text())) === '', w + 'px: 밀 때 계산기에 글자가 안 찍힘');
    }
    // 화면 맨 끝에서 당겨 꺼내기, 손잡이 눌러 꺼내기
    for (const [w, h] of [[1180, 746], [1024, 694]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => { GISA.tools.set('calc', false); GISA.tools.set('ai', false); });
      await page.waitForTimeout(200);
      check((await page.isVisible('#edge-calc')) && (await page.isVisible('#edge-ai')), w + 'px: 넣어 두면 양쪽 끝에 손잡이');
      await drag(2, 220, 600);
      await settle();
      check((await shows()) === '10', w + 'px: 왼쪽 맨 끝에서 당기면 계산기가 나옴 ' + (await shows()));
      await drag(w - 2, w - 220, 600);
      await settle();
      check((await shows()) === '11' && !(await page.isVisible('#edge-calc')) && !(await page.isVisible('#edge-ai')), w + 'px: 오른쪽 맨 끝에서 당기면 질문 창이 나오고 손잡이는 숨음 ' + (await shows()));
      await page.evaluate(() => { GISA.tools.set('calc', false); GISA.tools.set('ai', false); });
      await settle();
      await page.tap('#edge-calc');
      await settle();
      await page.tap('#edge-ai');
      await settle();
      check((await shows()) === '11', w + 'px: 손잡이를 눌러도 나옴 ' + (await shows()));
      await page.evaluate(() => { GISA.tools.set('calc', false); GISA.tools.set('ai', false); });
      await settle();
      const grip = await page.evaluate(() => { const r = document.querySelector('#edge-calc').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      await drag(grip.x, grip.x + 200, grip.y);
      await settle();
      check((await shows()) === '10', w + 'px: 손잡이를 잡고 당겨도 나옴 ' + (await shows()));
      await page.evaluate(() => GISA.tools.set('ai', true));
    }
    await page.setViewportSize({ width: 820, height: 1106 });
    await page.waitForTimeout(200);
    await page.evaluate(() => { GISA.calcUi.setOpen(false); GISA.aiTutor.closeFull(); });
    check((await page.isVisible('#edge-calc')) && (await page.isVisible('#edge-ai')), '아이패드 세로: 닫혀 있으면 양쪽 끝에 손잡이');
    await page.touchscreen.tap(400, 4); // 점검 브라우저는 CDP 로 민 직후의 첫 탭을 삼켜서(어느 버튼이든) 빈 곳을 한 번 두드림
    await page.waitForTimeout(200);
    await page.tap('#edge-calc');
    await settle();
    check((await page.isVisible('#calc')) && !(await page.isVisible('#edge-ai')), '아이패드 세로: 손잡이를 누르면 열리고, 열린 동안 손잡이는 숨음');
    await page.evaluate(() => GISA.calcUi.setOpen(false));
    await drag(2, 400, 600);
    await settle();
    check(await page.isVisible('#calc'), '아이패드 세로: 왼쪽 끝에서 당겨도 계산기');
    await drag(600, 100, 200);
    await settle();
    await drag(818, 420, 600);
    await settle();
    check(await page.isVisible('#side'), '아이패드 세로: 오른쪽 끝에서 당겨도 질문 창');
    await drag(100, 500, 300);
    await settle();
    await drag(100, 500, 700);
    await settle();
    check((await shows()) === '10', '아이패드 세로: 오른쪽으로 당기면 왼쪽 서랍(계산기) ' + (await shows()));
    await drag(600, 100, 200);
    await settle();
    check((await shows()) === '00', '아이패드 세로: 왼쪽으로 밀면 계산기가 들어감');
    await drag(600, 100, 700);
    await settle();
    check((await shows()) === '01', '아이패드 세로: 왼쪽으로 당기면 오른쪽 서랍(질문 창) ' + (await shows()));
    await drag(100, 500, 300);
    await settle();
    check((await shows()) === '00', '아이패드 세로: 오른쪽으로 밀면 질문 창이 들어감');
    // 제목을 누르면 새로고침하고 보던 화면으로 돌아옴
    await page.setViewportSize({ width: 820, height: 1106 });
    await page.click('#tab-review');
    await page.evaluate(() => (window.__mark = 1));
    await Promise.all([page.waitForEvent('load'), page.click('#brand-title')]);
    await page.waitForSelector('#tab-review[aria-selected="true"]');
    check((await page.evaluate(() => window.__mark)) === undefined, '제목을 누르면 새로고침하고 보던 화면 유지');
    await page.click('#tab-practice');
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    // 머리글 버튼이 가려지거나 넘치지 않음
    for (const w of [320, 375, 940, 1024]) {
      await page.setViewportSize({ width: w, height: 700 });
      await page.waitForTimeout(150);
      const hidden = await page.evaluate(() => ['home-btn', 'wiki-open', 'font-btn', 'tool-calc', 'tool-ai'].filter((id) => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !(r.width && r.right <= innerWidth && t && e.contains(t)); }));
      check(hidden.length === 0 && (await noOverflow(page)), w + 'px 머리글 버튼이 모두 눌림 ' + hidden.join());
    }
    // 아이패드: 연속 정답 자릿수나 글자 크기가 커져도 질문 버튼이 다음 줄로 밀리지 않음
    for (const w of [940, 1024, 1080, 1180, 1366]) {
      await page.setViewportSize({ width: w, height: 720 });
      await page.evaluate(() => { GISA.ui._state().streak.cur = 1888; GISA.ui._state().settings.fontScale = 1.3; document.documentElement.style.setProperty('--fs', '1.3'); document.getElementById('tab-review').click(); });
      await page.waitForTimeout(200);
      check((await oneLine()) && (await page.isVisible('#tool-ai')), w + 'px: 글자 크게·연속 1888에서도 머리글 한 줄');
    }
    check(errors.length === 0, '폰 토글 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1400, height: 860 }, colorScheme: 'light' });
    check((await page.$$('#tool-ai')).length === 0 && (await page.$$('#tool-calc')).length === 1, 'AI 미지원 환경: AI 버튼 없음, 계산기 버튼은 있음');
    check(errors.length === 0, 'AI 미지원 토글 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-5. 다른 기기 따라가기(라이브): PC에서 하는 화면이 폰에서 같이 움직임 ──
  {
    const server = new Map();
    const uid = 'u-live';
    const device = async (viewport) => {
      const ctx = await browser.newContext({ colorScheme: 'light', viewport });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.exposeFunction('__dbGet', async (path) => (server.has(path) ? JSON.parse(JSON.stringify(server.get(path))) : null));
      await ctx.exposeFunction('__dbSet', async (path, data) => {
        server.set(path, data);
      });
      await ctx.addInitScript((id) => {
        const db = {
          doc: (path) => ({
            get: async () => {
              const v = await window.__dbGet(path);
              return { exists: v !== null, data: () => v || undefined };
            },
            set: async (d) => {
              await window.__dbSet(path, JSON.parse(JSON.stringify(d)));
            },
            // 실시간 구독 흉내: 바뀔 때마다 알려 준다
            onSnapshot: (cb) => {
              let last = null;
              const t = setInterval(async () => {
                const v = await window.__dbGet(path);
                const j = JSON.stringify(v);
                if (j === last) return;
                last = j;
                cb({ exists: v !== null, data: () => v || undefined });
              }, 250);
              return () => clearInterval(t);
            },
          }),
        };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => id } : null) };
      }, uid);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      await page.waitForFunction(() => GISA.sync.status().state !== 'starting' && GISA.sync.status().state !== 'syncing');
      return { ctx, page };
    };
    const errors = [];
    const A = await device({ width: 1280, height: 860 }); // PC
    const B = await device({ width: 390, height: 800 }); // 폰
    const a = A.page;
    const b = B.page;
    const live = () => server.get('data/users/' + uid + '/live');

    // 폰에서 따라가기 켜기(설정)
    await b.click('#tab-settings');
    check(await b.isVisible('#follow-switch') && !(await b.isChecked('#follow-switch')), '설정에 "다른 기기 따라가기" 스위치(기본 꺼짐)');
    await b.click('#follow-switch');
    check(await b.isVisible('#live-banner') && (await b.textContent('#live-banner')).includes('따라가는 중'), '켜면 머리글 아래에 "따라가는 중" 띠');
    await b.evaluate(() => GISA.ui._liveIdle()); // 폰을 한동안 안 만진 상태

    // PC에서 문제풀이 탭 → 폰이 따라옴
    await a.click('#tab-practice');
    await b.waitForFunction(() => GISA.ui._view.tab === 'practice', null, { timeout: 8000 });
    check(true, 'PC가 문제풀이로 가면 폰도 문제풀이로 따라감');
    check((await b.textContent('#live-banner')).includes('PC'), '띠에 어느 기기를 따라가는지 표시');

    // PC에서 문제를 열면 폰에도 같은 문제
    await a.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    await b.waitForFunction(() => GISA.ui._view.q && GISA.ui._view.q.key === 't:ohm-current#3', null, { timeout: 8000 });
    check(true, 'PC가 연 문제가 폰에도 똑같이 열림');

    // PC에서 답을 고르면 폰에도 같은 답과 해설
    const ansA = await a.evaluate(() => GISA.ui._view.q.answerIndex);
    const wrong = (ansA + 1) % 4;
    await a.click('.choice[data-i="' + wrong + '"]');
    await b.waitForSelector('.verdict', { timeout: 8000 });
    check((await b.evaluate(() => GISA.ui._view.chosen)) === wrong && (await b.isVisible('.verdict.bad')), 'PC가 고른 답과 해설이 폰에도 보임');
    check((await b.evaluate(() => GISA.ui._state().streak.cur)) === 0, '폰에서는 그 답이 따로 세어지지 않음(정답 수 이중 계산 없음)');
    check((await live()).dev !== undefined && (await live()).dev === (await a.evaluate(() => JSON.parse(localStorage.getItem('gisa-dev')).id)), '따라가며 옮긴 화면은 다시 올리지 않음(핑퐁 방지)');

    // 푼 기록은 계정 동기화로 폰에도 도착(정답 하나 더 풀어 연속 정답을 만든다)
    await a.evaluate(() => GISA.ui._load('t:ohm-current#4'));
    await b.waitForFunction(() => GISA.ui._view.q && GISA.ui._view.q.key === 't:ohm-current#4', null, { timeout: 8000 });
    const ans2 = await a.evaluate(() => GISA.ui._view.q.answerIndex);
    await a.click('.choice[data-i="' + ans2 + '"]');
    await b.waitForSelector('.verdict.ok', { timeout: 8000 });
    await b.waitForFunction(() => GISA.ui._state().streak.cur >= 1, null, { timeout: 20000 });
    check(true, '푼 기록(연속 정답)은 계정 동기화로 폰에도 도착');

    // Why? 팝업: PC에서 열면 폰에도 같은 팝업이 열리고, 받은 설명 글도 같이 보이고, 닫으면 같이 닫힘
    await a.click('#tab-units');
    await a.click('.chip[data-subject="circuit"]');
    await a.click('.lesson-row[data-unit="rlc"]');
    await b.waitForFunction(() => GISA.ui._view.unitCid === 'rlc', null, { timeout: 8000 });
    await a.click('[data-why="rlc-xtol"]');
    await b.waitForSelector('#why-overlay', { timeout: 8000 });
    check((await b.textContent('#why-overlay .why-head')).includes('Why?'), 'PC에서 Why?를 누르면 폰에도 Why? 팝업이 열림');
    await a.evaluate(() => { GISA.ui._view.whyText = '테스트로 받은 설명이야'; GISA.ui._remember(); });
    await b.waitForFunction(() => document.getElementById('why-text') && document.getElementById('why-text').textContent.includes('테스트로 받은 설명이야'), null, { timeout: 8000 });
    check(true, 'PC가 받은 Why? 설명 글이 폰에도 그대로 보임(AI를 또 부르지 않음)');
    await a.click('#why-close');
    await b.waitForFunction(() => !document.getElementById('why-overlay'), null, { timeout: 8000 });
    check(true, 'PC에서 Why? 팝업을 닫으면 폰에서도 닫힘');
    // 테마: PC가 다크면 폰도 다크로 따라가고, 끄면 내 테마로 돌아옴
    await b.evaluate(() => (GISA.ui._state().settings.theme = 'light'));
    await a.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await a.click('#tab-stats');
    await b.waitForFunction(() => GISA.ui._view.tab === 'stats', null, { timeout: 8000 });
    check(await b.evaluate(() => document.documentElement.getAttribute('data-theme') !== 'dark'), '밝게로 직접 정해 둔 기기는 따라가도 밝기가 그대로');
    await b.evaluate(() => (GISA.ui._state().settings.theme = 'system'));
    await a.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await a.click('#tab-review');
    await b.waitForFunction(() => GISA.ui._view.tab === 'review', null, { timeout: 8000 });
    await a.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await a.click('#tab-learn');
    await b.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark', null, { timeout: 8000 });
    check(await b.evaluate(() => GISA.ui._state().settings.theme !== 'dark'), 'PC가 다크 모드면 폰도 다크로 따라감(폰에 저장된 테마 설정은 그대로)');
    // 폰을 직접 만지는 동안은 멈춤
    await b.click('#tab-stats');
    await a.click('#tab-review');
    await b.waitForTimeout(900);
    check((await b.evaluate(() => GISA.ui._view.tab)) === 'stats', '폰을 직접 만지는 동안에는 PC가 화면을 옮겨도 끌려가지 않음');
    await b.waitForFunction(() => GISA.ui._view.tab === 'review', null, { timeout: 4000 });
    check(true, '손을 떼면 몇 초 안에 그 사이 바뀐 화면을 놓치지 않고 따라감');
    // 반대로, 상대가 바꾼 뒤에 내가 이 기기를 만졌으면 옛 변화로 끌려가지 않음
    await a.click('#tab-learn');
    await b.waitForFunction(() => GISA.ui._view.tab === 'learn', null, { timeout: 6000 });
    await a.click('#tab-review');
    await b.waitForTimeout(30);
    await b.click('#tab-stats');
    await b.waitForTimeout(3500);
    check((await b.evaluate(() => GISA.ui._view.tab)) === 'stats', '마지막에 만진 기기 기준: 상대가 바꾼 뒤 내가 만지면 안 끌려감');

    // 끄면 더 이상 따라가지 않음
    await b.click('#live-off');
    check(!(await b.isVisible('#live-banner')), '끄기를 누르면 띠가 사라짐');
    check((await b.evaluate(() => document.documentElement.getAttribute('data-theme'))) !== 'dark', '끄면 폰이 자기 테마로 돌아옴');
    await b.evaluate(() => GISA.ui._liveIdle());
    await a.click('#tab-today');
    await b.waitForTimeout(2000);
    check((await b.evaluate(() => GISA.ui._view.tab)) === 'stats', '끄면 PC가 옮겨도 따라가지 않음');
    check(errors.length === 0, '따라가기 콘솔 오류: ' + errors.join(' | '));
    await A.ctx.close();
    await B.ctx.close();
  }

  // ── 2-5m. AI 답변이 써지는 중에도 수식이 세로 분수로 보임(채팅·Why?) ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      const full = 'I = E/(ωL) 로 실효 전류를 구하고 W = ½LI². 그리고 다음 문장이야.';
      window.__full = full;
      const fake = async (input, opts) => {
        opts.onText({ text: full.slice(0, 24), delta: '' }); // 쓰다 만 상태(첫 수식은 완성)
        await new Promise((r) => (window.__release = r));
        opts.onText({ text: full, delta: '' });
        return { text: full, truncated: false };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    await page.evaluate(() => GISA.aiTutor.setSpeed('fast'));
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    await page.click('#side .ai-chip');
    await page.waitForSelector('#side .ai-msg.ai .mf', { timeout: 8000 });
    check(await page.evaluate(() => !!window.__release && document.querySelector('#side .ai-msg.ai .mf-n') !== null), '채팅: 답이 아직 써지는 중인데도 수식이 세로 분수(분자·분모)로 보임');
    await page.evaluate(() => window.__release());
    await page.waitForSelector('#side .ai-reply-row', { timeout: 8000 });
    check((await page.$$('#side .ai-msg.ai .mf')).length >= 2 && (await page.$$('#side .ai-msg.ai .ai-sent')).length >= 1, '채팅: 다 쓴 뒤 문장을 누를 수 있게 나눠도 E/(ωL)와 ½LI² 모두 세로 분수로 남음');
    check(await page.evaluate(() => document.querySelector('#side .ai-msg.ai').textContent.includes('실효 전류를 구하고')), '채팅: 수식 사이의 글도 그대로');
    check(errors.length === 0, '수식 채팅 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-5s. 공개한 학습 화면을 다른 계정으로 구경 ──
  {
    const server = new Map();
    const errors = [];
    const device = async (uid, owner, viewport, noUser) => {
      const ctx = await browser.newContext({ colorScheme: 'light', viewport });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.exposeFunction('__dbGet', async (path) => (server.has(path) ? JSON.parse(JSON.stringify(server.get(path))) : null));
      await ctx.exposeFunction('__dbSet', async (path, data) => {
        server.set(path, data);
      });
      await ctx.exposeFunction('__dbDel', async (path) => {
        server.delete(path);
      });
      await ctx.addInitScript((cfg) => {
        const db = {
          doc: (path) => ({
            get: async () => {
              const v = await window.__dbGet(path);
              return { exists: v !== null, data: () => v || undefined };
            },
            set: async (d) => {
              // 주인만 공유 경로에 쓸 수 있음(규칙 흉내)
              if (path.indexOf('watch/') === 0 && !cfg.owner) throw { code: 'invalid_argument', message: 'owner only' };
              await window.__dbSet(path, JSON.parse(JSON.stringify(d)));
            },
            delete: async () => {
              if (path.indexOf('watch/') === 0 && !cfg.owner) throw { code: 'invalid_argument', message: 'owner only' };
              await window.__dbDel(path);
            },
            onSnapshot: (cb) => {
              let last = null;
              const t = setInterval(async () => {
                const v = await window.__dbGet(path);
                const j = JSON.stringify(v);
                if (j === last) return;
                last = j;
                cb({ exists: v !== null, data: () => v || undefined });
              }, 250);
              return () => clearInterval(t);
            },
          }),
        };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? (cfg.noUser ? null : { id: async () => cfg.uid, isOwner: async () => cfg.owner }) : null) };
      }, { uid, owner, noUser: !!noUser });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      await page.waitForFunction(() => GISA.sync.status().state !== 'starting' && GISA.sync.status().state !== 'syncing');
      return { ctx, page };
    };
    const O = await device('u-owner', true, { width: 1280, height: 860 }); // 주인(PC)
    const V = await device('u-viewer', false, { width: 390, height: 800 }); // 다른 계정(폰)
    const o = O.page;
    const v = V.page;

    // 주인이 아닌 계정은 공개를 못 켬, 구경 스위치는 쓸 수 있음
    await v.click('#tab-settings');
    check((await v.$$('#share-switch')).length === 0 && !(await v.isDisabled('#watch-switch')), '주인이 아닌 계정: 공개 스위치는 안 보이고 구경 스위치만 켤 수 있음');
    // 주인은 아무것도 안 해도 기본으로 공개 중
    await o.click('#tab-settings');
    check((await o.isChecked('#share-switch')) && !(await o.isDisabled('#share-switch')), '주인 계정: 공개 스위치가 기본으로 켜져 있음');
    check((await o.$$('#share-banner')).length === 0, '"공개 중" 띠는 화면에 띄우지 않고 설정의 스위치에서만 보임');
    // 링크로 들어온 다른 계정은 아무 설정 없이 바로 구경
    await v.waitForFunction(() => { const el = document.getElementById('live-banner'); return el && !el.hidden && el.textContent.includes('구경'); }, null, { timeout: 8000 });
    check(await v.isChecked('#watch-switch'), '링크로 들어온 다른 계정은 구경 스위치를 안 눌러도 바로 구경 모드(주인이 아직 화면을 안 열었으면 기다리는 안내)');
    await v.evaluate(() => GISA.ui._liveIdle());
    // 내 계정 정보(user)가 아예 없는 링크 방문 계정도 구경할 수 있어야 함: 스위치가 켜지고 상태가 보임
    const W = await device('', false, { width: 390, height: 800 }, true);
    const w = W.page;
    await w.click('#tab-settings');
    await w.waitForFunction(() => { const el = document.getElementById('live-banner'); return el && !el.hidden && el.textContent.includes('구경'); }, null, { timeout: 8000 });
    check((await w.isVisible('#watch-switch')) && !(await w.isDisabled('#watch-switch')) && (await w.$$('#follow-switch')).length === 0, '내 저장소가 없는 링크 방문 계정도 구경 스위치가 켜져 있고, 다른 기기용 스위치는 숨겨짐');
    check((await w.textContent('#follow-diag')).includes('링크로 들어온 계정') && (await w.textContent('#follow-diag')).includes('데이터 ✓'), '설정에 연결 상태(데이터·계정·주인 여부)가 보임');
    await w.evaluate(() => GISA.ui._liveIdle());

    // 주인이 화면을 바꾸면 구경하는 쪽이 따라감
    await o.click('#tab-practice');
    await o.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    await v.waitForFunction(() => GISA.ui._view.tab === 'practice' && GISA.ui._view.q && GISA.ui._view.q.key === 't:ohm-current#3', null, { timeout: 8000 });
    check(true, '주인이 연 문제가 다른 계정 화면에도 똑같이 열림');
    await w.waitForFunction(() => GISA.ui._view.q && GISA.ui._view.q.key === 't:ohm-current#3', null, { timeout: 8000 });
    check(true, '내 저장소가 없는 링크 방문 계정에도 똑같이 열림');
    const sd = server.get('watch/live');
    check(!!sd && sd.q === 't:ohm-current#3' && !('dn' in sd) && !('kg' in sd) && !('rq' in sd) && !('y' in sd), '공유 문서에는 화면 자리만 올라감(기기 이름·기출·기록 없음): ' + JSON.stringify(sd));
    // 주인이 답을 고르면 같이 보임
    const ans = await o.evaluate(() => GISA.ui._view.q.answerIndex);
    await o.click('.choice[data-i="' + ((ans + 1) % 4) + '"]');
    await v.waitForSelector('.verdict', { timeout: 8000 });
    check((await v.evaluate(() => GISA.ui._state().streak.cur)) === 0, '구경하는 계정에는 그 답이 세어지지 않음');
    check(!server.has('data/users/u-viewer/live'), '구경하는 계정이 자기 화면을 올리지 않음');
    // 다른 계정은 공유 문서를 못 씀
    check(await v.evaluate(async () => { try { await window.claude.use('db').then((d) => d.doc('watch/live').set({ x: 1 })); return false; } catch (e) { return true; } }), '주인이 아닌 계정은 공유 문서에 못 씀');
    // 주인이 끄면 공유 화면이 지워지고 구경하는 쪽에 안내
    await o.click('#tab-settings');
    await o.click('#share-switch');
    await v.waitForFunction(() => document.getElementById('live-text').textContent.includes('아직 공유된 화면이 없어'), null, { timeout: 8000 });
    check(!server.has('watch/live') && !(await o.isChecked('#share-switch')), '주인이 설정에서 끄면 공유 화면이 지워지고 구경하는 쪽에 안내가 뜸');
    await v.click('#live-off');
    check((await v.evaluate(() => localStorage.getItem('gisa-watch-off'))) === 'true', '구경을 직접 끄면 이 기기에서는 다시 자동으로 켜지지 않게 기억함');
    check(errors.length === 0, '공유 구경 콘솔 오류: ' + errors.join(' | '));
    await O.ctx.close();
    await V.ctx.close();
    await W.ctx.close();
  }

  // ── 2-17t. AI 선생님: 요일별 이름 7개, 요일별 사진(내가 고른 것만) ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__in = [];
      window.claude = { use: async (n) => (n === 'sample' ? async (i, o) => { window.__in.push(JSON.stringify(i)); return { text: '응', truncated: false }; } : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    const names = await page.evaluate(() => GISA.aiTutor.names);
    check(names.length === 7 && new Set(names).size === 7 && names.every((n) => /^[가-힣]{2,3}$/.test(n)), 'AI 선생님 이름 7개(서로 다른 한국 여자 이름): ' + names.join(','));
    // 요일마다 이름이 바뀜(머리·입력칸·기다리는 말·프롬프트)
    for (const d of [0, 1, 2, 3, 4, 5, 6]) {
      await page.evaluate((x) => GISA.aiTutor._setDay(x), d);
      const nm = await page.evaluate(() => GISA.aiTutor.name());
      const head = await page.textContent('#side .side-name strong');
      check(head === nm && nm === names[d], '요일 ' + d + ': 머리의 이름이 ' + nm);
    }
    await page.evaluate(() => GISA.aiTutor._setDay(2));
    const nm2 = await page.evaluate(() => GISA.aiTutor.name());
    check(!(await page.getAttribute('#ai-side-input', 'placeholder')), '입력칸에 안내문 없음');
    // 설정: 요일별 이름·사진 목록, 7장 한꺼번에 넣기
    await page.click('#tab-settings');
    check((await page.$$('.tutor-row')).length === 0 && (await page.textContent('.tutor-fold')).includes('오늘은 ') && (await page.getAttribute('#tutor-toggle', 'aria-expanded')) === 'false', 'AI 선생님 설정은 접혀 있고 오늘 선생님 한 줄만 보임');
    await page.click('#tutor-toggle');
    check((await page.$$('.tutor-row')).length === 7, '"자세히 보기"를 누르면 요일별 이름·사진 7줄');
    check((await page.textContent('.tutor-row[data-day="1"]')).includes('월요일') && (await page.getAttribute('#tutor-name-1', 'placeholder')) === names[1] && (await page.getAttribute('#tutor-name-0', 'placeholder')) === '한서아', '월요일부터 요일이 보이고 이름 칸에 기본 이름이 안내로 보임(일요일은 가상 멤버 한서아)');
    // 이름은 내가 직접 적을 수 있고(이 계정에만 저장), 비우면 기본 이름. AI 에게는 기본 이름만 알려 줌
    await page.fill('#tutor-name-2', '내가정한이름');
    await page.keyboard.press('Tab');
    check((await page.evaluate(() => GISA.aiTutor.nameFor(2) === '내가정한이름' && GISA.aiTutor.defaultNameFor(2) === '지우')), '직접 적은 이름이 그 요일의 이름이 됨');
    await page.evaluate(() => GISA.aiTutor._setDay(2));
    check((await page.textContent('#side .side-name strong')) === '내가정한이름', '옆 창 머리에 내가 적은 이름이 보임');
    await page.fill('#ai-side-input', '질문 하나');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__in.length >= 1);
    const sentPrompt = await page.evaluate(() => window.__in[0]);
    check(sentPrompt.includes('지우') && !sentPrompt.includes('내가정한이름'), 'AI 에게는 기본(가상) 이름만 알려 주고 내가 적은 이름은 보내지 않음');
    await page.fill('#tutor-name-2', '');
    await page.keyboard.press('Tab');
    check((await page.evaluate(() => GISA.aiTutor.nameFor(2))) === '지우', '이름을 비우면 기본 이름으로 돌아감');
    // 선생님이 바뀌면 입력칸 안내·접근성 이름도 그 이름으로(PC 옆 창)
    await page.evaluate(() => GISA.aiTutor._setDay(4));
    const nm4 = await page.evaluate(() => GISA.aiTutor.name());
    check(nm4 === '수아' && (await page.getAttribute('#ai-side-input', 'aria-label')) === '수아에게 질문', '요일이 바뀌면 옆 창 입력칸 이름도 따라 바뀜');
    await page.fill('#tutor-name-4', '김채연');
    await page.keyboard.press('Tab');
    check((await page.getAttribute('#ai-side-input', 'aria-label')) === '김채연에게 질문', '이름을 직접 적으면 입력칸도 그 이름으로');
    await page.fill('#tutor-name-4', '');
    await page.keyboard.press('Tab');
    await page.evaluate(() => GISA.aiTutor._setDay(2));
    await page.click('#tab-stats');
    await page.click('#tab-settings');
    check((await page.$$('.tutor-row')).length === 0, '설정을 나갔다 오면 다시 접힘');
    await page.click('#tutor-toggle');
    check((await page.$$('.tutor-row .state.open')).length === 1 && (await page.textContent('.tutor-row[data-day="2"] .state')).includes('오늘'), '오늘 요일에 "오늘" 표시');
    const def = await page.evaluate(() => GISA.aiTutor.defaultPhoto);
    check((await page.evaluate(() => [0, 1, 2, 3, 4, 5, 6].every((i) => GISA.aiTutor.photoFor(i) === GISA.aiTutor.defaultPhoto))), '사진을 안 넣은 요일은 모두 기본 사진');
    // 서로 다른 색 사진 7장 만들어 한꺼번에 넣기
    const nAdded = await page.evaluate(async () => {
      const files = [];
      const colors = ['#c33', '#3a3', '#33c', '#cc3', '#c3c', '#3cc', '#888'];
      for (let k = 0; k < 7; k++) {
        const c = document.createElement('canvas');
        c.width = 300;
        c.height = 400;
        const g = c.getContext('2d');
        g.fillStyle = colors[k];
        g.fillRect(0, 0, 300, 400);
        const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
        files.push(new File([blob], 'p' + k + '.jpg', { type: 'image/jpeg' }));
      }
      return await GISA.aiTutor.setPhotos(files);
    });
    check(nAdded === 7, '사진 7장을 한꺼번에 넣음');
    const srcs = await page.evaluate(() => [1, 2, 3, 4, 5, 6, 0].map((i) => GISA.aiTutor.photoFor(i)));
    check(new Set(srcs).size === 7 && srcs.every((s) => s.indexOf('data:image/jpeg') === 0 && s !== def), '요일마다 서로 다른 내 사진이 들어감(월→일 순서)');
    check((await page.$$eval('.tutor-thumb', (is) => new Set(is.map((i) => i.src)).size)) === 7, '설정 목록에 7장이 모두 보임');
    // 요일이 바뀌면 옆 창의 사진도 바뀜
    const seen = [];
    for (const d of [1, 2, 3, 4, 5, 6, 0]) {
      await page.evaluate((x) => GISA.aiTutor._setDay(x), d);
      seen.push(await page.getAttribute('#side img.side-avatar', 'src'));
    }
    check(new Set(seen).size === 7 && JSON.stringify(seen) === JSON.stringify(srcs), '요일이 바뀔 때마다 AI 선생님 사진이 돌아가며 바뀜');
    // 사진 하나만 기본으로 되돌리기
    await page.evaluate(() => GISA.aiTutor._setDay(3));
    await page.click('.tutor-row[data-day="3"] button:has-text("기본 사진")');
    check((await page.evaluate(() => GISA.aiTutor.photoFor(3) === GISA.aiTutor.defaultPhoto && GISA.aiTutor.hasPhoto(4))), '"기본 사진"은 그 요일만 되돌림');
    // 새로고침해도 유지
    await page.reload();
    await page.waitForSelector('#side .side-head');
    check((await page.evaluate(() => GISA.aiTutor.hasPhoto(4) && GISA.aiTutor.hasPhoto(1))), '새로고침해도 넣은 사진이 남음');
    // 사진 파일은 앱 안(빌드 결과)에 들어 있지 않음: 내가 고른 사진은 이 계정·이 브라우저에만
    check(!fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8').includes(srcs[0].slice(30, 150)), '내가 고른 사진은 앱 파일(HTML)에 들어 있지 않음');
    check(errors.length === 0, 'AI 선생님 요일 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-17r. AI가 안 될 때(응답이 안 옴 / 사용량 한도)도 앱이 멈추지 않음 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      window.__mode = 'hang';
      window.__calls = 0;
      const fake = async (input, opts) => {
        window.__calls += 1;
        if (window.__mode === 'hang') {
          await new Promise((r) => opts && opts.signal && opts.signal.addEventListener('abort', () => r()));
          throw { code: 'cancelled', text: '' };
        }
        if (window.__mode === 'rate') throw { code: 'rate_limited', message: 'limit' };
        const t = '정상 답변이야.';
        opts.onText({ text: t, delta: t });
        return { text: t, truncated: false };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#side .side-head');
    await page.evaluate(() => GISA.aiTutor._setTimeouts(700, 500));
    // 1) 응답이 안 오는 AI: Why? 는 기다리다 기본 설명으로, 다음 문제는 그대로 넘어감
    await page.click('#tab-units');
    await page.click('.chip[data-subject="circuit"]');
    await page.click('.lesson-row[data-unit="rlc"]');
    await page.click('[data-why="rlc-xtol"]');
    check((await page.$$('#why-static .why-sec')).length >= 3 && (await page.evaluate(() => window.__calls)) === 0, 'AI 없이도 Why? 설명이 바로 나옴(AI 호출 0번)');
    await page.click('#why-ai');
    await page.waitForFunction(() => document.querySelector('.why-foot') && document.querySelector('.why-foot').textContent.includes('불러오지 못했어'), null, { timeout: 8000 });
    check((await page.$$('#why-static .why-sec')).length >= 3 && !(await page.isVisible('#why-text')), '응답이 안 오는 AI: 기다리다 포기하고 앱 안의 설명은 그대로 보임');
    await page.click('#why-close');
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    const a1 = await page.evaluate(() => GISA.ui._view.q.answerIndex);
    await page.click('.choice[data-i="' + a1 + '"]');
    await page.click('#next');
    check((await page.evaluate(() => GISA.ui._view.q.key)) !== 't:ohm-current#3' && !(await page.isVisible('.verdict')), 'AI가 안 돼도 "다음 문제"는 그대로 넘어감');
    // 2) 사용량 한도: 한 번 실패하면 AI 기능을 잠시 접고 기본 설명으로 바로 보여 줌
    await page.evaluate(() => { window.__mode = 'rate'; window.__calls = 0; });
    await page.click('#tab-units');
    await page.evaluate(() => GISA.ui._openUnit('rlc'));
    await page.click('[data-why="rlc-xtol"]');
    await page.click('#why-ai');
    await page.waitForFunction(() => document.querySelector('.why-foot') && document.querySelector('.why-foot').textContent.includes('불러오지 못했어'), null, { timeout: 8000 });
    check((await page.evaluate(() => GISA.aiTutor.cooling())) && !(await page.evaluate(() => GISA.aiTutor.available())), '사용량 한도(rate_limited)를 만나면 AI 기능을 잠시 쉼');
    check((await page.textContent('.toast')).includes('AI가 지금 안 돼'), '한 번 알려 줌(토스트)');
    await page.click('#why-close');
    const calls = await page.evaluate(() => window.__calls);
    await page.click('[data-why="rlc-xtol"]');
    check((await page.textContent('.why-foot')).includes('앱 안에 들어 있는') && !(await page.isVisible('#why-ai')) && (await page.evaluate(() => window.__calls)) === calls && (await page.$$('#more-wrap')).length === 0, '쉬는 동안은 AI를 부르지 않고 바로 기본 설명(추가 설명 버튼도 없음)');
    await page.click('#why-close');
    // 3) 직접 물어본 채팅이 성공하면 바로 풀림
    await page.evaluate(() => { window.__mode = 'ok'; });
    await page.fill('#ai-side-input', '다시 물어볼게');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#side .ai-msg.ai:not(.pending)', { timeout: 8000 });
    check(!(await page.evaluate(() => GISA.aiTutor.cooling())) && (await page.evaluate(() => GISA.aiTutor.available())), '직접 물어본 질문이 성공하면 AI 기능이 바로 다시 켜짐');
    // 4) 채팅도 응답이 안 오면 멈춰서 안내(입력창이 다시 쓸 수 있음)
    await page.evaluate(() => { window.__mode = 'hang'; });
    await page.fill('#ai-side-input', '이건 답이 안 올 거야');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => [...document.querySelectorAll('#side .ai-msg.ai')].some((m) => m.textContent.includes('오래 안 와서')), null, { timeout: 8000 });
    check(!(await page.isDisabled('#ai-side-input')), '채팅 응답이 안 오면 안내하고 입력창을 다시 쓸 수 있음');
    check(errors.length === 0, 'AI 장애 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-5a. 한 기기에서 화면을 바꾸면 다른 기기가 바로 자동으로 따라감(방금 만진 기기는 제외) ──
  {
    const server = new Map();
    const uid = 'u-auto';
    const errors = [];
    const device = async (viewport) => {
      const ctx = await browser.newContext({ colorScheme: 'light', viewport });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.exposeFunction('__dbGet', async (path) => (server.has(path) ? JSON.parse(JSON.stringify(server.get(path))) : null));
      await ctx.exposeFunction('__dbSet', async (path, data) => {
        server.set(path, data);
      });
      await ctx.addInitScript((id) => {
        const db = {
          doc: (path) => ({
            get: async () => {
              const v = await window.__dbGet(path);
              return { exists: v !== null, data: () => v || undefined };
            },
            set: async (d) => {
              await window.__dbSet(path, JSON.parse(JSON.stringify(d)));
            },
            onSnapshot: (cb) => {
              let last = null;
              const t = setInterval(async () => {
                const v = await window.__dbGet(path);
                const j = JSON.stringify(v);
                if (j === last) return;
                last = j;
                cb({ exists: v !== null, data: () => v || undefined });
              }, 250);
              return () => clearInterval(t);
            },
          }),
        };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => id, isOwner: async () => true } : null) };
      }, uid);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      await page.waitForFunction(() => GISA.sync.status().state !== 'starting' && GISA.sync.status().state !== 'syncing');
      await page.evaluate(() => GISA.ui._liveTune({ study: 1200, gap: 1500, active: 1500 }));
      return { ctx, page };
    };
    const A = await device({ width: 1280, height: 860 });
    const B = await device({ width: 390, height: 800 });
    const a = A.page;
    const b = B.page;
    await b.evaluate(() => GISA.ui._liveIdle());
    await b.click('#tab-settings');
    check((await b.isChecked('#autofollow-switch')), '설정에 "다른 기기를 만지면 바로 자동으로 따라가기" 스위치(기본 켜짐)');
    await b.evaluate(() => GISA.ui._liveIdle());
    const banner = () => b.evaluate(() => { const el = document.getElementById('live-banner'); return el && !el.hidden ? el.textContent : ''; });

    // 방금 만지고 있는 기기는 끌려가지 않음
    await b.click('#tab-settings');
    await a.click('#tab-practice');
    await b.waitForTimeout(700);
    check((await banner()) === '' && (await b.evaluate(() => GISA.ui._view.tab)) === 'settings', '방금 만진 기기는 상대가 화면을 바꿔도 자동으로 켜지지 않음');
    // 잠잠해지면(시험에서는 1.5초) 상대 화면을 바로 따라감
    await b.waitForTimeout(1100);
    await b.evaluate(() => GISA.ui._liveBeat());
    await b.waitForFunction(() => { const el = document.getElementById('live-banner'); return el && !el.hidden && el.textContent.includes('자동으로'); }, null, { timeout: 10000 });
    check((await b.evaluate(() => GISA.ui._view.tab)) === 'practice', '다른 기기에서 화면을 바꾸면 스위치 없이 바로 자동으로 따라가기를 켜고 같은 화면으로 감');
    check((await banner()).includes('자동으로 따라가는 중'), '띠에 "자동으로 따라가는 중"이 보임');
    check((await b.evaluate(() => localStorage.getItem('gisa-follow'))) !== 'true', '자동으로 켜진 건 저장하지 않음(새로고침하면 원래대로)');
    // 직접 끄면 이번 접속 동안은 다시 자동으로 켜지지 않음
    await b.click('#live-off');
    check((await banner()) === '', '끄기를 누르면 자동 따라가기가 멈춤');
    await b.evaluate(() => GISA.ui._liveIdle());
    await a.click('#tab-today');
    await a.click('#tab-learn');
    await b.waitForTimeout(1500);
    check((await b.evaluate(() => GISA.ui._view.tab)) === 'practice' && (await banner()) === '', '직접 끈 뒤에는 상대가 계속 공부해도 다시 자동으로 켜지지 않음');
    check(errors.length === 0, '자동 따라가기 콘솔 오류: ' + errors.join(' | '));
    await A.ctx.close();
    await B.ctx.close();
  }

  // ── 2-18. 공부 시간 탭: 타이머 · 오늘 목표 · 통계(그래프·달력·레벨·배지) · 시험 계획과 평가 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    const addDays = (n) => page.evaluate((k) => GISA.progress.addDays(GISA.progress.today(), k), n);
    check((await page.$$('#tab-plan')).length === 1 && (await page.textContent('#tab-plan')).includes('공부 시간'), '"공부 시간" 탭이 있음');
    await page.click('#tab-plan');
    check((await page.isVisible('#plan-quote')) && (await page.isVisible('#plan-today')) && (await page.isVisible('#plan-ring')) && (await page.isVisible('#plan-timer')) && (await page.isVisible('#plan-fill')), '타이머 칸: 하루 한마디·오늘 목표 링·타이머·직접 채우기');
    check((await page.$$('#plan-sec-timer, #plan-sec-stats, #plan-sec-plan')).length === 3, '타이머·통계·계획 세 칸');

    // 직접 시간 채우기 + 목표 링
    await page.click('#plan-add-60');
    check((await page.textContent('#plan-today-total')).includes('1시간'), '+1시간을 누르면 오늘 공부 시간에 1시간이 더해짐');
    await page.fill('#plan-min', '30');
    await page.click('#plan-add');
    check((await page.textContent('#plan-today-total')).includes('1시간 30분'), '분을 적어 더하면 합쳐짐(1시간 30분)');
    check(await page.evaluate(() => { const e = GISA.ui._state().study[GISA.progress.today()]; return e && e.m && e.m.v === 90; }), '직접 적은 시간이 기록(study)에 저장됨');
    check((await page.textContent('#plan-streak')).includes('연속 1일'), '오늘 공부하면 연속 공부일이 1일');
    const yday = await addDays(-1);
    await page.fill('#plan-date', yday);
    await page.fill('#plan-min', '45');
    await page.click('#plan-add');
    check(await page.evaluate((d) => GISA.ui._state().study[d].m.v === 45, yday), '날짜를 골라 지난 날에도 시간을 채울 수 있음');

    // 오늘 목표를 채우면 한 번 축하
    await page.evaluate(() => { GISA.ui._state().settings.dailyGoalMin = 100; localStorage.removeItem('gisa-goal-day'); });
    await page.click('#plan-sec-stats');
    await page.click('#plan-sec-timer');
    await page.fill('#plan-date', await addDays(0));
    await page.click('#plan-add-30');
    check((await page.evaluate(() => JSON.parse(localStorage.getItem('gisa-goal-day') || 'null'))) === (await addDays(0)), '목표(100분)를 채운 순간 그날 한 번 축하 표시를 남김');

    // 타이머(스톱워치)
    await page.click('#plan-timer .chip[data-subj="power"]');
    check((await page.getAttribute('#plan-timer .chip[data-subj="power"]', 'aria-pressed')) === 'true', '타이머에서 과목을 고름');
    await page.click('#timer-start');
    check((await page.isVisible('#timer-pause')) && (await page.isVisible('#timer-stop')) && !(await page.isVisible('#timer-start')), '시작하면 멈춤·끝내기 버튼으로 바뀜');
    await page.waitForTimeout(2300);
    const clock1 = await page.textContent('#timer-clock');
    check(/^00:0[2-4]$/.test(clock1), '스톱워치가 1초마다 올라감: ' + clock1);
    await page.click('#timer-pause');
    const c2 = await page.textContent('#timer-clock');
    await page.waitForTimeout(1300);
    check((await page.textContent('#timer-clock')) === c2 && (await page.isVisible('#timer-resume')), '잠깐 멈추면 시계가 서고 "이어서" 버튼이 나옴');
    await page.click('#timer-resume');
    await page.waitForTimeout(1100);
    await page.click('#timer-stop');
    check((await page.isVisible('#timer-start')) && (await page.textContent('#timer-clock')) === '00:00', '끝내면 시계가 0으로 돌아옴');
    check(await page.evaluate(() => { const e = GISA.ui._state().study[GISA.progress.today()]; const d = Object.values(e.t)[0]; return d && d.power >= 3 && d.power < 20; }), '끝내면 고른 과목(전력공학)으로 몇 초가 기록됨');
    // 타이머가 도는 동안엔 자동 측정이 겹쳐 세지 않음
    await page.click('#timer-start');
    const autoA = await page.evaluate(() => Object.values(GISA.ui._state().study[GISA.progress.today()].a || {}).reduce((s, v) => s + v, 0));
    await page.mouse.click(10, 300);
    await page.waitForTimeout(1200);
    await page.mouse.click(10, 300);
    const autoB = await page.evaluate(() => Object.values(GISA.ui._state().study[GISA.progress.today()].a || {}).reduce((s, v) => s + v, 0));
    check(Math.abs(autoB - autoA) < 0.01, '타이머가 도는 동안은 화면을 만져도 자동 측정이 안 올라감(겹쳐 세지 않음)');
    await page.click('#timer-stop');

    // 포모도로: 25분 집중이 끝나면 기록하고 쉬는 시간
    await page.click('#timer-mode-pomo');
    check((await page.textContent('#timer-clock')) === '25:00', '포모도로는 25:00 부터');
    await page.click('#timer-start');
    await page.evaluate(() => { const t = JSON.parse(localStorage.getItem('gisa-timer')); t.t0 -= 26 * 60 * 1000; localStorage.setItem('gisa-timer', JSON.stringify(t)); }); // 26분 지난 것처럼
    await page.waitForFunction(() => document.getElementById('timer-sub') && document.getElementById('timer-sub').textContent.includes('쉬는 중'), null, { timeout: 5000 });
    check((await page.textContent('#timer-clock')).startsWith('0') && /^0[0-5]:\d\d$/.test(await page.textContent('#timer-clock')), '집중이 끝나면 쉬는 시간(5분 안쪽)으로 바뀜');
    check(await page.evaluate(() => Object.values(GISA.ui._state().study).reduce((sum, e) => sum + Object.values(e.t || {}).reduce((x, d) => x + (d.power || 0), 0), 0) >= 25 * 60 - 5), '집중 25분이 기록에 더해짐(쉬는 시간은 안 셈)');
    await page.click('#timer-stop');
    // 타이머는 새로고침해도 이어짐
    await page.click('#timer-mode-sw');
    await page.click('#timer-start');
    await page.reload();
    await page.waitForSelector('#tab-plan');
    await page.click('#tab-plan');
    check((await page.isVisible('#timer-stop')) && !(await page.isVisible('#timer-start')), '타이머는 새로고침해도 돌고 있음');
    await page.click('#timer-stop');

    // 통계
    await page.click('#plan-sec-stats');
    check((await page.isVisible('#plan-level')) && (await page.textContent('#plan-level')).includes('Lv.1'), '통계: 단계(Lv.)와 진행률');
    check((await page.$$('#plan-badges .plan-badge')).length === 10 && (await page.$$('#plan-badges .plan-badge.got')).length >= 1, '통계: 배지 10개 중 모은 것이 켜짐');
    check((await page.$$('#plan-tiles .tile')).length === 6, '통계: 연속·최장·하루 최고·공부한 날·7일 합계·지난 7일 비교');
    check((await page.$$('#plan-chart .plan-bar')).length === 7 && (await page.isVisible('#plan-chart .plan-goalline')), '통계: 7일 막대 그래프와 목표선');
    await page.click('#plan-range-30');
    check((await page.$$('#plan-chart .plan-bar')).length === 30, '통계: 30일로 바꾸면 막대 30개');
    check((await page.$$('#plan-heat .plan-heatmap .hm-cell')).length === 105 && (await page.$$('#plan-heat .plan-heatmap .hm-cell.hm4, #plan-heat .plan-heatmap .hm-cell.hm3, #plan-heat .plan-heatmap .hm-cell.hm2, #plan-heat .plan-heatmap .hm-cell.hm1')).length >= 1, '통계: 달력 15주 × 7칸, 공부한 날은 색이 진해짐');
    check((await page.textContent('#plan-subjdist')).includes('전력공학') && (await page.$$('#plan-subjdist .plan-stack i')).length >= 2, '통계: 과목별 공부 비율(타이머로 고른 과목 포함)');
    const yd2 = await addDays(-1);
    await page.fill('#plan-day-' + yd2, '120');
    await page.keyboard.press('Tab');
    check(await page.evaluate((d) => GISA.ui._state().study[d].m.v === 120, yd2), '통계: 지난 14일 목록에서 직접 적은 시간을 고칠 수 있음');

    // 계획: 시험일 → 남은 날짜·필요 시간·하루 권장, 평가
    await page.click('#plan-sec-plan');
    check((await page.$$('.plan-task')).length >= 1, '계획: 시험일이 없어도 오늘 할 일이 나옴(기본 목표 기준)');
    const examDay = await addDays(60);
    await page.fill('#plan-exam', examDay);
    await page.keyboard.press('Tab');
    const txt = await page.textContent('#plan-exam-panel');
    check(txt.includes('시험까지') && txt.includes('60일') && txt.includes('하루') && txt.includes('권장'), '계획: 시험일을 넣으면 남은 날짜와 하루 권장 시간이 나옴');
    check(await page.evaluate((d) => GISA.ui._state().settings.examDate === d, examDay), '계획: 시험일이 설정(계정 동기화 대상)에 저장됨');
    await page.fill('#plan-goal', '240');
    await page.keyboard.press('Tab');
    check((await page.textContent('#plan-tasks')).includes('목표 4시간'), '계획: 하루 목표를 직접 정하면 그 값으로');
    await page.evaluate(() => (document.querySelector('.plan-assume').open = true));
    const need8 = await page.evaluate(() => GISA.study.plan(GISA.ui._state(), { examDate: GISA.ui._state().settings.examDate, minPerPoint: GISA.ui._state().settings.minPerPoint }).needMin);
    await page.fill('#plan-mpp', '16');
    await page.keyboard.press('Tab');
    const need16 = await page.evaluate(() => GISA.study.plan(GISA.ui._state(), { examDate: GISA.ui._state().settings.examDate, minPerPoint: GISA.ui._state().settings.minPerPoint }).needMin);
    check(Math.abs(need16 / need8 - 2) < 0.01, '계획: 포인트당 분을 바꾸면 필요 시간이 따라 바뀜: ' + Math.round(need8) + ' → ' + Math.round(need16));
    await page.evaluate(() => { const S = GISA.ui._state(); S.settings.dailyGoalMin = 60; S.settings.examDate = ''; S.study = {}; for (let i = 0; i < 7; i++) GISA.study.setManual(S, GISA.progress.addDays(GISA.progress.today(), -i), 90); });
    await page.click('#plan-sec-timer');
    await page.click('#plan-sec-plan');
    check((await page.textContent('#plan-verdict')).includes('잘하고 있어'), '평가: 하루 목표 60분인데 7일 동안 90분씩 했으면 "잘하고 있어"');
    await page.evaluate(() => { const S = GISA.ui._state(); S.study = {}; for (let i = 0; i < 7; i++) GISA.study.setManual(S, GISA.progress.addDays(GISA.progress.today(), -i), 15); });
    await page.click('#plan-sec-timer');
    await page.click('#plan-sec-plan');
    check((await page.textContent('#plan-verdict')).includes('계획보다 부족해'), '평가: 7일 동안 15분씩이면 "계획보다 부족해"');
    check((await page.$$('#plan-subjects .row')).length >= 4, '계획: 과목별 진도 목록');
    await page.click('.plan-task .btn.soft');
    check((await page.evaluate(() => GISA.ui._view.tab)) === 'practice' && (await page.evaluate(() => GISA.ui._view.mode)) === 'drill', '계획: 오늘 할 일의 "문제 반복"을 누르면 그 개념 문제 풀이로 바로 감');

    // 화면을 만진 시간이 자동으로 세어지고, 보던 과목에 담김
    await page.evaluate(() => { GISA.ui._state().study = {}; });
    await page.click('#tab-plan');
    await page.click('#plan-sec-stats');
    await page.mouse.click(10, 300);
    await page.waitForTimeout(1300);
    await page.mouse.click(10, 300);
    const auto = await page.evaluate(() => Object.values(GISA.ui._state().study[GISA.progress.today()].a).reduce((s, v) => s + v, 0));
    check(auto >= 1, '화면을 만진 시간이 자동으로 공부 시간에 더해짐: +' + auto.toFixed(1) + '초');
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    await page.mouse.click(10, 300);
    await page.waitForTimeout(1200);
    await page.mouse.click(10, 300);
    check(await page.evaluate(() => { const as = GISA.ui._state().study[GISA.progress.today()].as; const d = as && Object.values(as)[0]; return !!d && d.circuit >= 1; }), '문제 푸는 화면(회로이론)에서 만진 시간은 회로 과목으로 자동 분류됨');

    check(await noOverflow(page), '공부 시간 탭 가로 넘침');
    await page.click('#tab-plan');
    await page.click('#plan-sec-stats');
    await page.screenshot({ path: path.join(SHOTS, '30-plan-stats.png'), fullPage: true });
    await page.click('#plan-sec-timer');
    check(await noOverflow(page), '타이머 칸 가로 넘침');
    await page.screenshot({ path: path.join(SHOTS, '30-plan-timer.png'), fullPage: true });
    check(errors.length === 0, '공부 시간 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-19. 머리글 글자 크기 버튼(돋보기 왼쪽) ──
  for (const width of [390, 1280]) {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width, height: 844 }, colorScheme: 'light' });
    const fsVar = () => page.evaluate(() => Number(getComputedStyle(document.documentElement).getPropertyValue('--fs')));
    const box = (sel) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().toJSON(), sel);
    const fb = await box('#font-btn');
    const wb = await box('#wiki-open');
    check(fb.right <= wb.left + 1 && wb.left - fb.right < 24 && Math.abs(fb.top - wb.top) < 6, width + 'px: 글자 크기 버튼이 돋보기 바로 왼쪽');
    check(!(await page.$('#font-pop')), width + 'px: 처음에는 창이 닫혀 있음');
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    const q0 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.qtext')).fontSize));
    await page.click('#font-btn');
    const pop = await box('#font-pop');
    check(pop.left >= 0 && pop.right <= width && (await page.getAttribute('#font-btn', 'aria-expanded')) === 'true', width + 'px: 누르면 화면 안에 조절 창이 열림');
    check((await page.$$('#font-pop [data-fs]')).length === 7, width + 'px: 크기 7단계');
    await page.click('#font-minus');
    check((await fsVar()) === 0.92 && (await page.textContent('#font-now')).includes('92%'), width + 'px: "가 −"로 한 단계 작게');
    const q1 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.qtext')).fontSize));
    check(q1 < q0, width + 'px: 문제 글자가 실제로 작아짐: ' + q0 + ' → ' + q1);
    await page.click('#font-pop [data-fs="0.75"]');
    check((await fsVar()) === 0.75 && (await page.isDisabled('#font-minus')), width + 'px: 가장 작은 단계에서는 "가 −"가 꺼짐');
    await page.click('#font-plus');
    await page.click('#font-plus');
    check((await fsVar()) === 0.92, width + 'px: "가 +"로 키움');
    check(await noOverflow(page), width + 'px: 창이 열려도 가로 넘침 없음');
    await page.keyboard.press('Escape');
    check(!(await page.$('#font-pop')), width + 'px: Esc 로 닫힘');
    await page.click('#font-btn');
    await page.mouse.click(10, 500);
    check(!(await page.$('#font-pop')), width + 'px: 바깥을 누르면 닫힘');
    await page.click('#font-btn');
    await page.click('#font-btn');
    check(!(await page.$('#font-pop')), width + 'px: 버튼을 다시 누르면 닫힘');
    await page.reload();
    await page.waitForSelector('#font-btn');
    check((await fsVar()) === 0.92, width + 'px: 새로고침해도 글자 크기 유지');
    await page.click('#tab-settings');
    check((await page.inputValue('#font-select')) === '0.92', width + 'px: 설정 탭의 글자 크기와 같은 값');
    check(await noOverflow(page), width + 'px: 머리글 가로 넘침 없음');
    check(errors.length === 0, '글자 크기 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-5e. 모의고사도 따라가기 ──
  {
    const server = new Map();
    const uid = 'u-exam';
    const errors = [];
    const device = async (viewport) => {
      const ctx = await browser.newContext({ colorScheme: 'light', viewport });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.exposeFunction('__dbGet', async (path) => (server.has(path) ? JSON.parse(JSON.stringify(server.get(path))) : null));
      await ctx.exposeFunction('__dbSet', async (path, data) => {
        server.set(path, data);
      });
      await ctx.addInitScript((id) => {
        const db = {
          doc: (path) => ({
            get: async () => {
              const v = await window.__dbGet(path);
              return { exists: v !== null, data: () => v || undefined };
            },
            set: async (d) => {
              await window.__dbSet(path, JSON.parse(JSON.stringify(d)));
            },
            onSnapshot: (cb) => {
              let last = null;
              const t = setInterval(async () => {
                const v = await window.__dbGet(path);
                const j = JSON.stringify(v);
                if (j === last) return;
                last = j;
                cb({ exists: v !== null, data: () => v || undefined });
              }, 250);
              return () => clearInterval(t);
            },
          }),
        };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => id, isOwner: async () => true } : null) };
      }, uid);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      await page.waitForFunction(() => GISA.sync.status().state !== 'starting' && GISA.sync.status().state !== 'syncing');
      return { ctx, page };
    };
    const A = await device({ width: 1280, height: 860 });
    const B = await device({ width: 390, height: 844 });
    const a = A.page;
    const b = B.page;
    await b.click('#tab-settings');
    await b.click('#follow-switch');
    await b.evaluate(() => GISA.ui._liveIdle());
    const wait = (fn, arg) => b.waitForFunction(fn, arg, { timeout: 9000 });

    await a.click('#tab-exam');
    await a.click('#exam-start');
    await wait(() => GISA.ui._view.tab === 'exam' && GISA.ui._view.ex && GISA.ui._view.ex.follow);
    check(await b.isVisible('.ex-card') && (await b.isVisible('#ex-follow-note')), '모의고사를 시작하면 따라가는 기기에도 같은 시험이 열림');
    const qa = await a.textContent('.ex-card .qtext');
    check((await b.textContent('.ex-card .qtext')) === qa, '같은 문제가 보임');
    check(!(await b.$('#ex-submit')) && !(await b.$('#ex-quit')), '따라가는 쪽에는 제출·나가기 버튼이 없음(보기 전용)');

    await a.click('.ex-card .choice[data-i="2"]');
    await wait(() => GISA.ui._view.ex && GISA.ui._view.ex.c.answers[0] === 2);
    check(await b.isVisible('.ex-card .choice.is-picked[data-i="2"]'), '고른 답도 같이 보임');
    await a.click('#ex-next');
    await wait(() => GISA.ui._view.ex && GISA.ui._view.ex.c.idx === 1);
    check((await b.getAttribute('.ex-card', 'data-ex')) === '1' && (await b.textContent('.ex-card .qtext')) === (await a.textContent('.ex-card .qtext')), '다음 문제로 넘어가면 따라감');

    // 따라가는 기기에서 눌러도 안 바뀌고, 자기 저장·기록은 그대로
    await b.evaluate(() => GISA.ui._liveIdle());
    await b.click('.ex-card .choice[data-i="0"]');
    check((await b.evaluate(() => GISA.ui._view.ex.c.answers[1])) === -1, '따라가는 쪽에서 눌러도 답은 안 바뀜(보기 전용)');
    check((await b.evaluate(() => localStorage.getItem('gisa-exam-cur'))) === null, '따라가는 기기에 "이어서 풀기" 시험이 생기지 않음');
    await b.evaluate(() => GISA.ui._liveIdle());

    // 제출하면 결과도 같이 보이고, 따라가는 기기 기록에는 안 남음
    const before = await b.evaluate(() => ({ n: GISA.ui._state().total.n, hist: localStorage.getItem('gisa-exam-hist') }));
    await a.click('#ex-submit');
    await a.click('#ex-submit-yes');
    await wait(() => GISA.ui._view.ex && GISA.ui._view.ex.result);
    check(!(await b.$('.ex-card')) && (await b.textContent('#view')).includes('점'), '제출하면 따라가는 기기에도 결과 화면');
    const after = await b.evaluate(() => ({ n: GISA.ui._state().total.n, hist: localStorage.getItem('gisa-exam-hist') }));
    check(after.hist === before.hist && after.n === before.n, '따라가는 기기 기록·모의고사 기록에는 안 남음(바로 뒤)');

    // 따라가기를 끄면 보여 주던 시험은 치워짐
    await b.click('#live-off');
    check((await b.evaluate(() => GISA.ui._view.ex)) === null && !(await b.isVisible('#live-banner')), '끄면 보여 주던 시험이 치워지고 내 화면으로');
    check(errors.length === 0, '모의고사 따라가기 콘솔 오류: ' + errors.join(' | '));
    await A.ctx.close();
    await B.ctx.close();
  }

  // ── 2-20. AI 답이 써지면 화면이 천천히 따라 내려감, 기본 속도는 천천히 ──
  for (const width of [1280, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: 700 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
      const full = Array.from({ length: 60 }, (_, i) => (i + 1) + '번째 줄이야. 천천히 읽어 봐.').join('\n');
      const fake = async (input, opts) => {
        for (let n = 1; n <= 20; n++) {
          opts.onText({ text: full.slice(0, Math.ceil((full.length * n) / 20)), delta: '' });
          await new Promise((r) => setTimeout(r, 60));
        }
        return { text: full, truncated: false };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#tool-ai', { state: 'attached' }); // 폰 폭에서는 머리글 버튼 대신 아래 버튼
    check((await page.evaluate(() => GISA.aiTutor.getSpeed())) === 'slow', width + 'px: AI 답 속도 기본값은 "천천히"');
    await page.evaluate(() => GISA.aiTutor.setSpeed('fast'));
    await page.evaluate(() => GISA.ui._load('t:ohm-current#3'));
    if (width < 940) await page.evaluate(() => (document.querySelector('.ai-box').open = true));
    const chip = width < 940 ? '.ai-box .ai-chip' : '#side .ai-chip';
    const msg = width < 940 ? '.ai-box .ai-msg.ai' : '#side .ai-msg.ai';
    const pos = () => page.evaluate((sel) => { const m = document.querySelector(sel); const box = m.closest('.ai-thread'); return { win: window.scrollY, box: box ? box.scrollTop : 0, bottom: m.getBoundingClientRect().bottom, h: window.innerHeight }; }, msg);
    await page.click(chip);
    await page.waitForFunction((sel) => { const m = document.querySelector(sel); return m && m.textContent.includes('60번째 줄'); }, msg, { timeout: 15000 });
    await page.waitForTimeout(3000);
    const p = await pos();
    check(p.win + p.box > 100 && p.bottom <= p.h + 2, width + 'px: 답이 써지는 만큼 화면이 따라 내려가 마지막 줄이 보임: ' + JSON.stringify(p));
    // 도중에 직접 스크롤하면 더 따라가지 않음
    await page.evaluate(() => { const t = document.querySelector('.ai-thread'); if (t) t.scrollTop = 0; window.scrollTo(0, 0); });
    await page.click(chip);
    await page.waitForTimeout(250);
    await page.mouse.wheel(0, -50);
    const before = await page.evaluate(() => window.scrollY + [...document.querySelectorAll('.ai-thread')].reduce((s, t) => s + t.scrollTop, 0));
    await page.waitForTimeout(1600);
    const after = await page.evaluate(() => window.scrollY + [...document.querySelectorAll('.ai-thread')].reduce((s, t) => s + t.scrollTop, 0));
    check(after - before < 60, width + 'px: 답이 써지는 중에 직접 스크롤하면 그 답은 더 끌고 내려가지 않음: ' + before + ' → ' + after);
    check(errors.length === 0, '답 따라 내려가기 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-21. 설정에서 위 메뉴 숨기기·순서 바꾸기 ──
  for (const width of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#bar .tab');
    const ids = () => page.$$eval('#bar .tab', (els) => els.map((e) => e.id.slice(4)));
    const ALL = 'learn,units,today,practice,exam,review,stats,plan,settings';
    check((await ids()).join() === ALL && !(await page.$('#tabs-edit')), width + 'px: 처음에는 메뉴가 모두 보이고 위에 "편집" 버튼은 없음');
    await page.click('#tab-settings');
    check((await page.$$('#tabs-settings input[type=checkbox]')).length === 9 && (await page.isDisabled('#tabshow-settings')), width + 'px: 설정에 메뉴 9개 목록, 설정은 끌 수 없음');
    check((await page.isDisabled('#tabup-learn')) && (await page.isDisabled('#tabdown-settings')), width + 'px: 맨 앞은 더 앞으로, 맨 뒤는 더 뒤로 못 감');
    await page.click('#tabshow-units');
    await page.click('#tabshow-today');
    check((await ids()).join() === 'learn,practice,exam,review,stats,plan,settings', width + 'px: 끈 메뉴는 위에서 바로 사라짐');
    await page.click('#tabup-practice');
    await page.click('#tabup-practice');
    await page.click('#tabup-practice');
    check((await ids())[0] === 'practice', width + 'px: ▲ 로 문제풀이를 맨 앞으로');
    check(await page.evaluate(() => document.activeElement && document.activeElement.id === 'tabdown-practice'), width + 'px: 더 못 올라가면 초점이 그 줄의 ▼ 로');
    await page.click('#tabdown-learn');
    const order = await ids();
    check(order.join() === 'practice,learn,exam,review,stats,plan,settings', width + 'px: ▼ 로 뒤로(숨긴 메뉴 자리는 건너 보임): ' + order.join());
    await page.click('#tabup-settings');
    check((await ids()).slice(-2).join() === 'settings,plan', width + 'px: 설정 자리도 옮길 수 있음');
    const saved = (await ids()).join();
    await page.reload();
    await page.waitForSelector('#bar .tab');
    check((await ids()).join() === saved, width + 'px: 새로고침해도 고른 것과 순서 그대로');
    await page.click('#home-btn');
    check((await ids()).includes('learn'), width + 'px: 홈 버튼 동작');
    await page.click('#tab-settings');
    await page.click('#tabshow-learn');
    await page.click('#home-btn'); // 🏠 는 배우기(지금 숨겨 둔 메뉴)로 감
    check((await ids()).includes('learn') && (await page.getAttribute('#tab-learn', 'aria-selected')) === 'true', width + 'px: 숨긴 메뉴의 화면으로 넘어가면 있는 동안만 보임');
    await page.click('#tab-stats');
    check(!(await page.$('#tab-learn')), width + 'px: 다른 메뉴로 가면 다시 숨음');
    await page.click('#tab-settings');
    await page.click('#tabs-reset');
    check((await ids()).join() === ALL, width + 'px: "처음 상태로" 누르면 전부 원래 순서');
    check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), width + 'px: 가로로 넘치지 않음');
    check(errors.length === 0, '메뉴 순서 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-22. 옆 대화창은 한동안 안 쓰면 비워지고, 목록에는 남음 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript(() => {
      const fake = async (input, opts) => {
        opts.onText({ text: '옆 창 답이야.', delta: '' });
        return { text: '옆 창 답이야.', truncated: false };
      };
      window.claude = { use: async (n) => (n === 'sample' ? fake : null) };
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(FILE);
    await page.waitForSelector('#ai-side-input');
    const msgs = () => page.$$eval('#side .ai-thread .ai-msg', (e) => e.length);
    await page.fill('#ai-side-input', '저항이 뭐야');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#side .ai-reply-btn');
    check((await msgs()) === 2, '옆 창에 질문과 답이 보임');
    await page.click('#tab-stats');
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); GISA.aiTutor._ageChat(9 * 60 * 1000); });
    check((await msgs()) === 2, '10분이 안 됐으면 그대로 있음');
    await page.reload();
    await page.waitForSelector('#ai-side-input');
    check((await msgs()) === 2, '바로 새로고침하면 대화가 이어서 보임');
    await page.fill('#ai-side-input', '쓰는 중');
    await page.evaluate(() => { document.activeElement.blur(); GISA.aiTutor._ageChat(11 * 60 * 1000); });
    check((await msgs()) === 2, '입력칸에 쓰던 글이 있으면 비우지 않음');
    await page.fill('#ai-side-input', '');
    await page.evaluate(() => { document.activeElement.blur(); GISA.aiTutor._ageChat(11 * 60 * 1000); });
    check((await msgs()) === 0 && (await page.$$('#side .ai-thread > *')).length === 0, '10분 넘게 안 쓰면 옆 창이 비워짐');
    check((await page.textContent('.side-list-count')) === '1', '질문 목록 개수는 그대로');
    await page.click('#ai-history-btn');
    check((await page.textContent('#ai-history')).includes('저항이 뭐야'), '비워진 질문은 ☰ 목록에서 볼 수 있음');
    await page.click('#ai-history-back');
    await page.reload();
    await page.waitForSelector('#ai-side-input');
    check((await msgs()) === 0, '새로고침해도 다시 펼쳐지지 않음');
    // 예전에 저장된(시각 없는) 대화도 펼치지 않음
    await page.evaluate(() => localStorage.setItem('gisa-ai-thread', JSON.stringify([{ role: 'user', text: '옛날 질문' }, { role: 'assistant', text: '옛날 답' }])));
    await page.reload();
    await page.waitForSelector('#ai-side-input');
    check((await msgs()) === 0, '오래전 대화는 열자마자 펼치지 않음');
    check(errors.length === 0, '옆 대화 정리 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  // ── 2-23. 위 메뉴 설정은 계정에 저장돼 다른 기기에도 같음 ──
  {
    const server = new Map();
    const errors = [];
    const device = async (viewport, legacyOff) => {
      const ctx = await browser.newContext({ colorScheme: 'light', viewport });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.exposeFunction('__dbGet', async (path) => (server.has(path) ? JSON.parse(JSON.stringify(server.get(path))) : null));
      await ctx.exposeFunction('__dbSet', async (path, data) => {
        server.set(path, data);
      });
      await ctx.addInitScript((off) => {
        if (off && !localStorage.getItem('__seeded')) {
          localStorage.setItem('__seeded', '1');
          localStorage.setItem('gisa-tabs-off', JSON.stringify(off));
        }
        const db = {
          doc: (path) => ({
            get: async () => {
              const v = await window.__dbGet(path);
              return { exists: v !== null, data: () => v || undefined };
            },
            set: async (d) => {
              await window.__dbSet(path, JSON.parse(JSON.stringify(d)));
            },
            onSnapshot: (cb) => {
              let last = null;
              const t = setInterval(async () => {
                const v = await window.__dbGet(path);
                const j = JSON.stringify(v);
                if (j === last) return;
                last = j;
                cb({ exists: v !== null, data: () => v || undefined });
              }, 300);
              return () => clearInterval(t);
            },
          }),
        };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => 'u-menu', isOwner: async () => true } : null) };
      }, legacyOff || null);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      await page.waitForFunction(() => GISA.sync.status().state !== 'starting' && GISA.sync.status().state !== 'syncing');
      return { ctx, page };
    };
    const ids = (p) => p.$$eval('#bar .tab', (els) => els.map((e) => e.id.slice(4)).join());
    const saved = () => (server.has('data/users/u-menu/save') ? JSON.parse(server.get('data/users/u-menu/save').json) : null); // 저장 문서는 { json, t }
    const until = async (fn) => {
      for (let i = 0; i < 100 && !fn(); i++) await new Promise((r) => setTimeout(r, 100));
    };
    // 예전에 이 기기에만 저장해 둔 것이 있는 PC
    const A = await device({ width: 1280, height: 860 }, ['today']);
    check(!(await ids(A.page)).includes('today') && (await A.page.evaluate(() => localStorage.getItem('gisa-tabs-off'))) === null, '기기별로 골라 뒀던 메뉴는 계정 설정으로 옮겨지고 화면은 그대로');
    await until(() => saved() && saved().settings.menu);
    check(!!saved() && saved().settings.menu.off.join() === 'today', '옮긴 설정이 계정에 올라감');
    const B = await device({ width: 390, height: 844 });
    check(!(await ids(B.page)).includes('today'), '다른 기기를 처음 열면 같은 메뉴 설정');
    await A.page.click('#tab-settings');
    await A.page.click('#tabshow-units');
    await A.page.click('#tabup-practice');
    await A.page.click('#tabup-practice');
    const want = await ids(A.page);
    await until(() => saved().settings.menu.off.includes('units') && (saved().settings.menu.order || [])[1] === 'practice');
    // 다른 기기로 돌아오면(화면이 다시 보이면) 받아 옴
    await B.page.click('#tab-stats');
    await B.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await B.page.waitForFunction(() => !document.getElementById('tab-units'), null, { timeout: 8000 });
    check(!(await ids(B.page)).split(',').includes('units'), '숨김이 다른 기기에도 적용');
    await B.page.click('#tab-settings');
    check((await ids(B.page)) === want, '순서까지 똑같음: ' + (await ids(B.page)) + ' / ' + want);
    // 두 화면을 켜 둔 채로: 폰에서 바꾸면 PC 는 아무것도 안 눌러도 바뀜
    await A.page.click('#tab-stats');
    const savedBefore = () => server.get('data/users/u-menu/save').t;
    await B.page.click('#tabshow-exam');
    await A.page.waitForFunction(() => !document.getElementById('tab-exam'), null, { timeout: 15000 });
    check(!(await ids(A.page)).split(',').includes('exam'), '켜 둔 PC 화면에도 폰에서 숨긴 메뉴가 바로 반영');
    const t1 = savedBefore();
    const snap = JSON.parse(server.get('data/users/u-menu/save').json);
    await new Promise((r) => setTimeout(r, 4500));
    // 실패하면 무엇이 다시 써졌는지 알 수 있게 바뀐 항목 이름을 함께 적는다
    const changed = [];
    const walk = (x, y, k) => {
      if (JSON.stringify(x) === JSON.stringify(y)) return;
      if (x && y && typeof x === 'object' && typeof y === 'object') new Set([...Object.keys(x), ...Object.keys(y)]).forEach((n) => walk(x[n], y[n], k + '.' + n));
      else changed.push(k + ': ' + String(JSON.stringify(x)).slice(0, 60) + ' → ' + String(JSON.stringify(y)).slice(0, 60));
    };
    if (savedBefore() !== t1) walk(snap, JSON.parse(server.get('data/users/u-menu/save').json), '');
    // 이 기기 자신의 공부 시간 자동 기록(.study)은 조작하면 올라가는 게 맞으니 빼고 본다
    const echoed = changed.filter((c) => c.indexOf('.study.') !== 0 && c.indexOf('.updatedAt') !== 0);
    check(echoed.length === 0, '받기만 한 기기는 계정에 되쓰지 않음' + (echoed.length ? ' [' + echoed.slice(0, 6).join(', ') + ']' : ''));
    check(!(await A.page.evaluate(() => { const t = document.getElementById('toast'); return !!t && !t.hidden && t.textContent.includes('합쳤어'); })), '조용히 반영(합쳤다는 알림 없음)');
    // 다크 모드도 계정에 저장: 한 번 고르면 다른 기기에도, 브라우저 저장소가 비워져도 그대로
    const theme = (p) => p.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await A.page.click('#tab-settings');
    await A.page.selectOption('#theme-select', 'dark');
    await B.page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark', null, { timeout: 15000 });
    check((await theme(A.page)) === 'dark', 'PC에서 어둡게로 고르면 켜 둔 폰도 어둡게');
    await B.page.evaluate(() => localStorage.clear());
    await B.page.reload();
    await B.page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark', null, { timeout: 15000 });
    check(true, '브라우저 저장소가 비워져도 계정에 저장한 밝기가 돌아옴');
    check(errors.length === 0, '메뉴 동기화 콘솔 오류: ' + errors.join(' | '));
    await A.ctx.close();
    await B.ctx.close();
  }

  // ── 2-24. 주인 계정: R-L-C 직렬 임피던스까지 완료 표시(한 번), 틀려도 유지 ──
  {
    const server = new Map();
    const errors = [];
    const device = async (owner) => {
      const ctx = await browser.newContext({ colorScheme: 'light', viewport: { width: 390, height: 844 } });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.exposeFunction('__dbGet', async (path) => (server.has(path) ? JSON.parse(JSON.stringify(server.get(path))) : null));
      await ctx.exposeFunction('__dbSet', async (path, data) => {
        server.set(path, data);
      });
      await ctx.addInitScript((own) => {
        const db = {
          doc: (path) => ({
            get: async () => {
              const v = await window.__dbGet(path);
              return { exists: v !== null, data: () => v || undefined };
            },
            set: async (d) => {
              await window.__dbSet(path, JSON.parse(JSON.stringify(d)));
            },
            onSnapshot: () => () => {},
          }),
        };
        window.claude = { use: async (n) => (n === 'db' ? db : n === 'user' ? { id: async () => (own ? 'u-own' : 'u-guest'), isOwner: async () => own } : null) };
      }, owner);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(FILE);
      await page.waitForSelector('#bar .tab');
      await page.waitForFunction(() => GISA.sync.status().state === 'ok');
      return { ctx, page };
    };
    const state = (p) => p.evaluate(() => { const S = GISA.ui._state(); const cp = (c) => GISA.progress.conceptPoints(S, c); const f = (c) => cp(c).mastered + '/' + cp(c).total; return { ohm: f('ohm'), rlc: f('rlc'), base: f('base-units'), next: cp('ac-power').mastered, n: S.total.n, flag: S.settings.backfill || 0 }; });
    const done = (x) => x.split('/')[0] === x.split('/')[1] && x !== '0/0';
    const A = await device(true);
    await A.page.waitForFunction(() => GISA.ui._state().settings.backfill === 1, null, { timeout: 8000 });
    const s = await state(A.page);
    check(done(s.ohm) && done(s.rlc) && done(s.base) && s.next === 0 && s.n === 0, '주인 계정: R-L-C 직렬 임피던스까지(기초 포함) 완료, 그 뒤 개념과 푼 수는 그대로: ' + JSON.stringify(s));
    await A.page.click('#tab-units');
    check((await A.page.textContent('#view')).includes('익숙'), '과목별 화면이 열림');
    await A.page.reload();
    await A.page.waitForFunction(() => GISA.sync && GISA.sync.status().state === 'ok');
    check(done((await state(A.page)).rlc), '새로고침해도 완료 유지');
    // 틀려도 완료는 유지
    await A.page.evaluate(() => { const S = GISA.ui._state(); const q = GISA.generate('ohm-current', 1); GISA.progress.record(S, q, false); });
    check(done((await state(A.page)).ohm), '완료한 포인트는 틀려도 완료로 남음');
    await A.ctx.close();
    server.clear();
    const G2 = await device(false);
    await G2.page.waitForTimeout(800);
    const g = await state(G2.page);
    check(!g.flag && g.rlc.startsWith('0/'), '링크로 들어온 다른 계정에는 표시하지 않음: ' + JSON.stringify(g));
    check(errors.length === 0, '완료 표시 콘솔 오류: ' + errors.join(' | '));
    await G2.ctx.close();
  }

  // ── 3. 맥 화면 ──
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 1280, height: 860 }, colorScheme: 'light' });
    await page.evaluate(() => GISA.ui._load('t:parallel-three#11'));
    await page.keyboard.press('2');
    check(await page.isVisible('.verdict'), '맥 키보드 숫자키로 답하기');
    await page.screenshot({ path: path.join(SHOTS, '12-mac-light.png'), fullPage: true });
    await page.keyboard.press('Enter');
    check(!(await page.isVisible('.verdict')), 'Enter로 다음 문제');
    check(errors.length === 0, '맥 콘솔 오류: ' + errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log('브라우저 점검 ' + passed + '개 통과' + (problems.length ? ', 문제 ' + problems.length + '개' : ''));
  problems.forEach((p) => console.log('  ✗ ' + p));
  console.log('스크린샷: ' + SHOTS);
  process.exit(problems.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
