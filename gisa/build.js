// 빌드: node build.js → dist/index.html (더블클릭으로 열리는 단일 파일)
//                       dist/artifact.html (claude.ai 아티팩트로 올릴 때 쓰는 본문 조각)
'use strict';
const fs = require('fs');
const path = require('path');
const FILES = require('./files');

const ROOT = __dirname;
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const TITLE = '통전⚡기사 전기기사 필기';
const FONTS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Noto+Serif+KR:wght@600;700&family=STIX+Two+Text:ital,wght@0,400;0,600;1,400;1,600&display=swap">';

const jsFiles = [...FILES.engine, ...FILES.content, ...FILES.logic, ...FILES.app];
const js = jsFiles
  .map((f) => '/* ── ' + f + ' ── */\n' + read(f))
  .join('\n')
  .replace(/<\/script/gi, '<\\/script');
const css = read(FILES.style);

// 빌드(= 업데이트) 시각: 화면 머리글에 작게 보여 주고, 새 버전이 열리면 "업데이트 되었습니다"를 알려 주는 데 쓴다.
const NOW = new Date();
const KST = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  .formatToParts(NOW)
  .reduce((o, p) => ((o[p.type] = p.value), o), {});
const BUILD_LABEL = KST.month + '/' + KST.day + ' ' + (KST.hour === '24' ? '00' : KST.hour) + ':' + KST.minute;
const BUILD_SCRIPT = '<script>window.GISA_BUILD=' + JSON.stringify({ t: NOW.getTime(), label: BUILD_LABEL }) + ';</script>\n';

// "오늘의 전기" 탭 자료: data/today-electric.json 을 매일 갈아끼우고 다시 빌드한다(뉴스는 앱이 가져오지 않음).
let todayJson = null;
try {
  todayJson = JSON.parse(read('data/today-electric.json'));
} catch (e) {
  console.error('data/today-electric.json 을 읽지 못했어: ' + e.message);
  process.exit(1);
}
let todayNews = {};
try {
  todayNews = JSON.parse(read('data/today-news.json')); // { "2026-11-29": [ {title,date,source,url,summary,point}, ... ] } (선택: 계정 문서 news/<날짜>가 없을 때 쓰는 내장 소식)
} catch (e) {
  /* 파일이 없거나 비어 있으면 내장 소식 없음 */
}
const NEWS_SCRIPT = '<script>window.GISA_NEWS=' + JSON.stringify(todayNews).replace(/</g, '\\u003c') + ';</script>\n';
const TODAY_SCRIPT = '<script>window.GISA_TODAY=' + JSON.stringify(todayJson).replace(/</g, '\\u003c') + ';</script>\n';

const body =
  '<header class="appbar" id="bar"></header>\n' +
  '<main><div class="wrap" id="view"></div></main>\n' +
  '<aside id="calc" aria-label="계산기"></aside>\n' +
  '<aside id="side" aria-label="AI에게 묻기"></aside>\n' +
  '<noscript><p style="padding:16px">자바스크립트를 켜야 문제가 나와.</p></noscript>\n' +
  BUILD_SCRIPT +
  TODAY_SCRIPT +
  NEWS_SCRIPT +
  '<script>\n' + js + '\n</script>\n';

const index =
  '<!doctype html>\n<html lang="ko">\n<head>\n' +
  '<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
  '<meta name="apple-mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-title" content="통전⚡기사">\n' +
  '<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">\n' +
  '<meta name="theme-color" content="#161d24" media="(prefers-color-scheme: dark)">\n' +
  '<title>' + TITLE + '</title>\n' + FONTS + '\n<style>\n' + css + '\n</style>\n</head>\n<body>\n' + body + '</body>\n</html>\n';

const SEARCH_DESC = '전기기사 필기 시험을 연습하는 사이트. 개념 설명과 무한 문제풀이, 모의고사, 계산기, 공부 시간 기록과 계획을 한 화면에서 쓰는 학습 앱이다. 아이보리 배경에 금색 포인트의 단정한 모양이다.';
const SKELETON_RESET = ':root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}';
const artifact =
  '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>' + SKELETON_RESET + '</style></head><body>\n' +
  '<title>' + TITLE + '</title>\n' +
  '<meta name="claude:search" content="' + SEARCH_DESC + '">\n' +
  '<meta name="claude:viewport-fit-sides" content="cover">\n' +
  FONTS + '\n<style>\n' + css + '\n</style>\n' + body + '</body></html>\n';

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'dist/index.html'), index);
fs.writeFileSync(path.join(ROOT, 'dist/artifact.html'), artifact);
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1) + ' KB';
console.log('dist/index.html    ' + kb(index) + '  (JS 파일 ' + jsFiles.length + '개 + CSS 합침)');
console.log('dist/artifact.html ' + kb(artifact));
