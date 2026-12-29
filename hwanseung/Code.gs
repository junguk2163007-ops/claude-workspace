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

function subwayLeg_(leg, now) {
  var out = [];
  stationArrivals_(leg.from).forEach(function (row) {
    if (String(row.subwayId) !== String(leg.subwayId)) return;
    var line = row.trainLineNm || '';
    if (leg.toward && line.indexOf(leg.toward + '방면') < 0) return;
    // 내릴 역 전에 끝나는 열차는 뺀다
    if ((leg.skipDest || []).indexOf(row.bstatnNm) >= 0) return;
    var eta = trainEta_(row, leg.from, now);
    if (!eta) return;
    out.push({
      name: (row.bstatnNm || '') + '행',
      etaSec: eta.etaSec,
      estimated: eta.estimated,
      detail: [row.btrainSttus !== '일반' ? row.btrainSttus : '', String(row.lstcarAt) === '1' ? '막차' : '', row.arvlMsg2 || '']
        .filter(String).join(' · ')
    });
  });
  return out.sort(byEta_);
}

function byEta_(a, b) {
  return (a.etaSec === null ? 1e9 : a.etaSec) - (b.etaSec === null ? 1e9 : b.etaSec);
}

// ---------- 열차 위치 (도착정보에 없는 노선) ----------

function positions_(lineName) {
  var key = prop_('SEOUL_KEY');
  if (!key) throw new Error('SEOUL_KEY가 없습니다');
  var url = SUBWAY_URL + encodeURIComponent(key) + '/json/realtimePosition/0/60/' + encodeURIComponent(lineName);
  var json = fetchJson_(url, 'pos:' + lineName, 20);
  if (json.realtimePositionList) return json.realtimePositionList;
  var err = json.errorMessage || json;
  if (err.code === 'INFO-200') return [];
  throw new Error(err.message || err.code || '열차 위치 응답 오류');
}

// leg.minutesFrom: { 역이름: 그 역에서 타는 역까지 분 }
// trainSttus: 0 진입, 1 도착, 2 출발, 3 전역 출발
function positionLeg_(leg, now) {
  var out = [];
  var from = leg.minutesFrom || {};
  positions_(leg.line).forEach(function (row) {
    if (String(row.statnTnm || '').indexOf(leg.toward) !== 0) return;
    var at = String(row.statnNm);
    var status = String(row.trainSttus);
    var age = ageSec_(row.recptnDt, now);
    if (age > 600) return;
    var here = at === leg.from;
    if (here && status === '2') return;
    if (!here && from[at] === undefined) return;
    var origin = at === leg.origin && (status === '0' || status === '1');
    var eta = null;
    if (!here) {
      var sec = from[at] * 60 + (status === '2' ? -60 : status === '3' ? 60 : 0);
      eta = Math.max(0, sec - age);
    } else if (!origin) {
      eta = 0;
    }
    out.push({
      name: String(row.statnTnm).replace(/역$/, '') + '행',
      etaSec: eta, // null: 타는 역이 출발역이라 떠나는 시각을 모름
      estimated: true,
      detail: origin ? at + ' 대기 중' : at + ['역 진입', '역 도착', '역 출발', '역으로 오는 중'][Number(status)]
    });
  });
  return out.sort(byEta_);
}

// ---------- 시간표 (leg.times: { weekday: ['18:02', ...], weekend: [...] }) ----------

function timetableLeg_(leg, now) {
  var kst = new Date(now + 9 * 3600000);
  var day = kst.getUTCDay();
  var list = (day === 0 || day === 6 ? leg.times.weekend : leg.times.weekday) || [];
  var nowSec = kst.getUTCHours() * 3600 + kst.getUTCMinutes() * 60 + kst.getUTCSeconds();
  return list.map(function (t) {
    var p = t.split(':');
    var sec = p[0] * 3600 + p[1] * 60 - nowSec;
    if (sec < -43200) sec += 86400; // 자정 넘김
    return { name: leg.toward + '행', etaSec: sec, estimated: false, detail: '시간표 ' + t };
  }).filter(function (x) { return x.etaSec >= 0 && x.etaSec < 5400; }).sort(byEta_).slice(0, 12);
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

function busLeg_(stops, buses) {
  var out = [];
  stops.forEach(function (stop) {
    var body = busQuery_(BUS_ARRIVAL_URL, { stationId: stop.id }, 'bus:' + stop.id, 30);
    list_(body.busArrivalList).forEach(function (row) {
      var no = String(row.routeName || row.routeId);
      if (buses.length && buses.indexOf(no.toUpperCase()) < 0) return;
      [1, 2].forEach(function (n) {
        var sec = Number(row['predictTimeSec' + n]) || Number(row['predictTime' + n]) * 60;
        if (!sec) return;
        var left = Number(row['locationNo' + n]);
        out.push({ name: no, etaSec: sec, estimated: false, detail: (left ? left + '정거장 전 · ' : '') + stop.name });
      });
    });
  });
  return out.sort(byEta_);
}
function searchStops(keyword) {
  var body = busQuery_(BUS_STATION_URL, { keyword: String(keyword) }, 'stops:' + keyword, 600);
  return list_(body.busStationList).map(function (s) {
    return { id: String(s.stationId), name: String(s.stationName), no: String(s.mobileNo || '').trim(), region: String(s.regionName || '') };
  });
}

// ---------- 화면에서 부르는 함수 ----------

function saveStops(key, stops, buses) {
  writeJson_('BUS_' + key, {
    stops: stops.slice(0, 6),
    buses: String(buses).toUpperCase().split(/[\s,]+/).filter(String)
  });
}
function saveDoor(key, text) {
  writeJson_('DOOR_' + key, String(text).trim().slice(0, 12));
}

function getBoard(routeId) {
  var route = CONFIG.routes.filter(function (r) { return r.id === routeId; })[0] || CONFIG.routes[0];
  var now = Date.now();
  return {
    routes: CONFIG.routes.map(function (r) { return { id: r.id, label: r.label }; }),
    id: route.id,
    end: route.end,
    walkAfter: route.walkAfter,
    legs: route.legs.map(function (leg, i) {
      var key = route.id + '_' + i;
      var out = {
        key: key, type: leg.type, title: leg.title, place: leg.place, goal: leg.goal,
        walkBefore: leg.walkBefore, rideMinutes: leg.rideMinutes,
        door: readJson_('DOOR_' + key, ''), arrivals: [], error: '', source: ''
      };
      try {
        if (leg.type === 'bus') {
          var saved = readJson_('BUS_' + key, { stops: [], buses: [] });
          out.stops = saved.stops;
          out.buses = saved.buses.join(', ');
          out.keyword = leg.keyword || '';
          out.arrivals = busLeg_(saved.stops, saved.buses);
          out.source = '버스 실시간';
        } else if (leg.type === 'subway') {
          out.arrivals = subwayLeg_(leg, now);
          out.source = '도착정보 실시간';
        } else if (leg.times) {
          out.arrivals = timetableLeg_(leg, now);
          out.source = '시간표';
        } else {
          out.arrivals = positionLeg_(leg, now);
          out.source = '열차 위치로 어림';
        }
      } catch (e) { out.error = e.message; }
      return out;
    })
  };
}

// 편집기에서 직접 실행해 원본 응답을 확인한다 (실행 로그에 출력, 키는 찍지 않음)
function selfTest() {
  CONFIG.routes.forEach(function (r) {
    r.legs.forEach(function (leg) {
      try {
        if (leg.type === 'subway') {
          stationArrivals_(leg.from).forEach(function (x) {
            Logger.log('%s | %s | %s | barvlDt=%s | %s | arvlCd=%s | %s', leg.from, x.subwayId, x.trainLineNm, x.barvlDt, x.arvlMsg2, x.arvlCd, x.recptnDt);
          });
        } else if (leg.type === 'position') {
          positions_(leg.line).forEach(function (x) {
            Logger.log('%s | %s → %s | 상태 %s | %s', x.trainNo, x.statnNm, x.statnTnm, x.trainSttus, x.recptnDt);
          });
        } else if (leg.keyword) {
          Logger.log('정류장 "%s": %s', leg.keyword, JSON.stringify(searchStops(leg.keyword).slice(0, 10)));
        }
      } catch (e) { Logger.log('%s 오류: %s', leg.title, e.message); }
    });
  });
}
