// 민원 이력: 파일 형식 확인·정렬·검색. 화면과 분리한 순수 함수만 둔다.
// 실제 기록은 이 저장소에 넣지 않는다. 앱에서 파일을 불러오면 그 기기에만 저장된다.
//
// 파일 형식(JSON):
// { "app": "sqelec-cases", "v": 1, "until": "2026-01-31",
//   "cases": [ { "id": 1, "date": "2026-01-31", "place": "10F", "cat": "전열",
//                "symptom": "현상", "action": "조치·경과", "status": "완료",
//                "by": "담당", "group": "재발 묶음", "nth": 1, "todo": "확인할 것",
//                "reports": [ { "title": "", "url": "https://…", "sections": [ { "h": "", "items": [""] } ] } ] } ] }

export const OPEN_STATUS = ['미결', '확인필요', '관찰'];

const str = (v) => (v == null ? '' : String(v));

function cleanReport(r) {
  if (!r || typeof r !== 'object') return null;
  const sections = (Array.isArray(r.sections) ? r.sections : [])
    .map((s) => ({ h: str(s?.h), items: (Array.isArray(s?.items) ? s.items : []).map(str).filter(Boolean) }))
    .filter((s) => s.items.length);
  const url = /^https:\/\//.test(str(r.url)) ? str(r.url) : '';
  return sections.length || url ? { title: str(r.title), url, sections } : null;
}

// 문자열 → {until, cases}. 형식이 다르면 사람이 읽을 수 있는 이유를 담아 throw
export function parseCases(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('JSON 파일이 아닙니다'); }
  if (!data || data.app !== 'sqelec-cases' || !Array.isArray(data.cases)) throw new Error('민원 이력 파일이 아닙니다');
  const seen = new Set();
  const cases = data.cases.map((c, i) => {
    const id = Number(c?.id);
    const date = str(c?.date);
    if (!Number.isInteger(id) || seen.has(id)) throw new Error(`${i + 1}번째 기록의 번호가 잘못됐습니다`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`${i + 1}번째 기록의 날짜가 잘못됐습니다`);
    seen.add(id);
    return {
      id, date,
      place: str(c.place) || '위치 미상',
      cat: str(c.cat) || '기타',
      symptom: str(c.symptom),
      action: str(c.action),
      status: str(c.status),
      by: str(c.by),
      group: str(c.group),
      nth: Number(c.nth) || 1,
      todo: str(c.todo),
      reports: (Array.isArray(c.reports) ? c.reports : []).map(cleanReport).filter(Boolean),
    };
  });
  if (!cases.length) throw new Error('기록이 0건입니다');
  return { until: str(data.until), cases: sortNewest(cases) };
}

// 최근 날짜부터, 같은 날은 번호가 큰(나중에 적힌) 것부터
export function sortNewest(cases) {
  return [...cases].sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1));
}

export function filterCases(cases, { q = '', cat = '', openOnly = false } = {}) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return cases.filter((c) => {
    if (cat && c.cat !== cat) return false;
    if (openOnly && !OPEN_STATUS.includes(c.status)) return false;
    if (!words.length) return true;
    const hay = `${c.date} ${c.place} ${c.cat} ${c.symptom} ${c.action} ${c.by} ${c.group} ${c.todo}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

// 같은 대상(재발 묶음)의 다른 기록
export function relatedCases(cases, c) {
  return c.group ? cases.filter((x) => x.group === c.group && x.id !== c.id) : [];
}

export function categories(cases) {
  const count = new Map();
  for (const c of cases) count.set(c.cat, (count.get(c.cat) || 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]);
}

const DOW = '일월화수목금토';
export function dayLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${m}월 ${d}일 (${DOW[new Date(y, m - 1, d).getDay()]})`;
}
