// 환승판 서버 (Google Apps Script).
// 경로 설정은 Config.gs, 키는 [프로젝트 설정 > 스크립트 속성]에 둔다.
//   SEOUL_KEY : 서울 열린데이터광장 "지하철 실시간 도착정보" 인증키
//   BUS_KEY   : 공공데이터포털 일반 인증키 (경기도 버스도착정보, 정류소 조회)

var SUBWAY_URL = 'http://swopenapi.seoul.go.kr/api/subway/';
var BUS_ARRIVAL_URL = 'https://apis.data.go.kr/6410000/busarrivalservice/v2/getBusArrivalListv2';
var BUS_STATION_URL = 'https://apis.data.go.kr/6410000/busstationservice/v2/getBusStationListv2';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('환승판')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1,viewport-fit=cover');
}

function prop_(name) {
  return PropertiesService.getScriptProperties().getProperty(name) || '';
}
function readJson_(name, fallback) {
  try { return JSON.parse(prop_(name)) || fallback; } catch (e) { return fallback; }
}
function writeJson_(name, value) {
  PropertiesService.getScriptProperties().setProperty(name, JSON.stringify(value));
}

function fetchJson_(url, cacheKey, ttl) {
  var cache = CacheService.getScriptCache();
  var hit = cache.get(cacheKey);
  if (hit) return JSON.parse(hit);
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  var text = res.getContentText();
  var json;
  try { json = JSON.parse(text); } catch (e) {
    // 키 오류는 JSON이 아닌 XML로 온다
    var m = text.match(/<(?:returnAuthMsg|errMsg)>([^<]+)</);
    throw new Error(m ? m[1] : 'HTTP ' + res.getResponseCode());
  }
  if (res.getResponseCode() === 200) cache.put(cacheKey, text, ttl);
  return json;
}

// ---------- 지하철 ----------

function stationArrivals_(station) {
  var key = prop_('SEOUL_KEY');
  if (!key) throw new Error('SEOUL_KEY가 없습니다');
  var url = SUBWAY_URL + encodeURIComponent(key) + '/json/realtimeStationArrival/0/40/' + encodeURIComponent(station);
  var json = fetchJson_(url, 'sub:' + station, 20);
  if (json.realtimeArrivalList) return json.realtimeArrivalList;
  var err = json.errorMessage || json;
  if (err.code === 'INFO-200') return [];
  throw new Error(err.message || err.code || '지하철 응답 오류');
}

// "2026-12-29 17:34:26" (한국 시각) 이후 지난 초
function ageSec_(recptnDt, now) {
  var t = Date.parse(String(recptnDt).replace(' ', 'T').slice(0, 19) + '+09:00');
  return isNaN(t) ? 0 : Math.max(0, Math.round((now - t) / 1000));
}

// 도착까지 남은 초. 이미 떠난 열차는 null.
function trainEta_(row, station, now) {
  var msg = row.arvlMsg2 || '';
  var code = String(row.arvlCd);
  var age = ageSec_(row.recptnDt, now);
  if (code === '2' || msg === station + ' 출발') return null;
  var sec = Number(row.barvlDt);
  if (sec > 0) {
    if (sec - age < -30) return null;
    return { etaSec: Math.max(0, sec - age), estimated: false };
  }
  // 남은 초가 없는 구간: 문구로 어림한다 (한 정거장 약 2분 30초)
  var stops = msg.match(/\[(\d+)\]번째 전역/);
  var guess;
  if (stops) guess = Number(stops[1]) * 150;
  else if (code === '0' || code === '1') guess = 0;
  else if (code === '5') guess = 120;
  else if (code === '4') guess = 150;
  else if (code === '3') guess = 180;
  else return null;
  if (age > 600) return null;
  return { etaSec: Math.max(0, guess - age), estimated: true };
}

// filter: { subwayId, station, toward }  toward는 "○○방면"의 ○○ (비우면 양방향)
function trains_(filter, now) {
  var out = [];
  stationArrivals_(filter.station).forEach(function (row) {
    if (String(row.subwayId) !== String(filter.subwayId)) return;
    var line = row.trainLineNm || '';
    if (filter.toward && line.indexOf(filter.toward + '방면') < 0) return;
    var eta = trainEta_(row, filter.station, now);
    if (!eta) return;
    out.push({
      etaSec: eta.etaSec,
      estimated: eta.estimated,
      dest: row.bstatnNm || '',
      way: (line.split(' - ')[1] || '').trim(),
      msg: row.arvlMsg2 || '',
      express: row.btrainSttus && row.btrainSttus !== '일반' ? row.btrainSttus : '',
      last: String(row.lstcarAt) === '1'
    });
  });
  out.sort(function (a, b) { return a.etaSec - b.etaSec; });
  return out;
}

// ---------- 버스 ----------

function busQuery_(base, params, cacheKey, ttl) {
  var key = prop_('BUS_KEY');
  if (!key) throw new Error('BUS_KEY가 없습니다');
  var url = base + '?format=json&serviceKey=' + (key.indexOf('%') >= 0 ? key : encodeURIComponent(key));
  Object.keys(params).forEach(function (k) { url += '&' + k + '=' + encodeURIComponent(params[k]); });
  var json = fetchJson_(url, cacheKey, ttl);
  var root = json.response || json;
  var header = root.msgHeader || {};
  var code = Number(header.resultCode);
  if (code === 4) return {};           // 결과 없음
  if (code !== 0 || !root.msgBody) throw new Error(header.resultMessage || '버스 응답 오류');
  return root.msgBody;
}
function list_(value) {
  return !value ? [] : Array.isArray(value) ? value : [value];
}

function busArrivals_(stops) {
  var out = [];
  stops.forEach(function (stop) {
    var body = busQuery_(BUS_ARRIVAL_URL, { stationId: stop.id }, 'bus:' + stop.id, 30);
    list_(body.busArrivalList).forEach(function (row) {
      [1, 2].forEach(function (n) {
        var sec = Number(row['predictTimeSec' + n]) || Number(row['predictTime' + n]) * 60;
        if (!sec) return;
        out.push({
          name: String(row.routeName || row.routeId),
          dest: String(row.routeDestName || ''),
          stop: stop.name + (stop.no ? ' ' + stop.no : ''),
          etaSec: sec,
          stopsLeft: Number(row['locationNo' + n]) || 0
        });
      });
    });
  });
  out.sort(function (a, b) { return a.etaSec - b.etaSec; });
  return out;
}

function searchStops(keyword) {
  var body = busQuery_(BUS_STATION_URL, { keyword: String(keyword) }, 'stops:' + keyword, 600);
  return list_(body.busStationList).map(function (s) {
    return { id: String(s.stationId), name: String(s.stationName), no: String(s.mobileNo || '').trim(), region: String(s.regionName || '') };
  });
}

// ---------- 화면에서 부르는 함수 ----------

function saveStops(routeId, stops) {
  writeJson_('STOPS_' + routeId, stops.slice(0, 6));
}
function saveDoor(routeId, text) {
  writeJson_('DOOR_' + routeId, String(text).trim().slice(0, 12));
}

function getBoard(routeId) {
  var route = CONFIG.routes.filter(function (r) { return r.id === routeId; })[0] || CONFIG.routes[0];
  var now = Date.now();
  var board = {
    routes: CONFIG.routes.map(function (r) { return { id: r.id, label: r.label }; }),
    route: route,
    door: readJson_('DOOR_' + route.id, ''),
    trains: [], trainError: '',
    connection: { type: route.after.type, arrivals: [], error: '', stops: [] }
  };
  try {
    board.trains = trains_({ subwayId: route.subwayId, station: route.from, toward: route.toward }, now).slice(0, 4);
  } catch (e) { board.trainError = e.message; }
  try {
    if (route.after.type === 'bus') {
      board.connection.stops = readJson_('STOPS_' + route.id, []);
      board.connection.arrivals = busArrivals_(board.connection.stops);
    } else {
      board.connection.arrivals = trains_({ subwayId: route.after.subwayId, station: route.to, toward: route.after.toward }, now).slice(0, 6);
    }
  } catch (e) { board.connection.error = e.message; }
  return board;
}

// 편집기에서 직접 실행해 원본 응답을 확인한다 (실행 로그에 출력, 키는 찍지 않음)
function selfTest() {
  CONFIG.routes.forEach(function (r) {
    try {
      var rows = stationArrivals_(r.from);
      Logger.log('%s역 %s건', r.from, rows.length);
      rows.forEach(function (x) {
        Logger.log('%s | %s | barvlDt=%s | %s | arvlCd=%s | %s', x.subwayId, x.trainLineNm, x.barvlDt, x.arvlMsg2, x.arvlCd, x.recptnDt);
      });
    } catch (e) { Logger.log('%s역 오류: %s', r.from, e.message); }
  });
  try {
    Logger.log('정류장: %s', JSON.stringify(searchStops(CONFIG.stopKeyword).slice(0, 10)));
  } catch (e) { Logger.log('버스 오류: %s', e.message); }
}
