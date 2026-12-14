const listUrl = 'https://apis.data.go.kr/B552881/kmooc_v2_0/courseList_v2_0';
export const koreaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
export const aiTitle = /인공\s*지능|생성형|챗\s*GPT|chat\s*gpt|딥\s*러닝|머신\s*러닝|기계\s*학습|바이브\s*코딩|vibe\s*coding|artificial intelligence|machine learning|deep learning|(?:^|[^a-z])(?:AI|LLM)(?![a-z])/i;

export function registrationBoundary(value) {
  const text = String(value ?? '').trim();
  const parts = /^(\d{4})[-./]?(\d{2})[-./]?(\d{2})(?:[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:?\d{2})?)?$/.exec(text);
  if (!parts) return null;
  const iso = parts.slice(1, 4).join('-');
  const midnight = new Date(iso + 'T00:00:00Z');
  if (!Number.isFinite(+midnight) || midnight.toISOString().slice(0, 10) !== iso) return null;
  if (!parts[4]) return { date: iso };
  const time = new Date(iso + 'T' + parts[4] + (parts[5] || '+09:00'));
  return Number.isFinite(+time) ? { date: koreaDate.format(time), at: time.toISOString() } : null;
}

function courseLink(raw, id) {
  if (raw) {
    try {
      const url = new URL(raw, 'https://www.kmooc.kr');
      if (['http:', 'https:'].includes(url.protocol) &&
          ['www.kmooc.kr', 'kmooc.kr', 'lms.kmooc.kr'].includes(url.hostname) &&
          !url.username && !url.password && !url.port &&
          /^\/(?:view\/course\/detail\/\d+\/?|courses\/[^/]+\/about\/?)$/.test(url.pathname)) {
        url.protocol = 'https:';
        url.search = '';
        url.hash = '';
        return url.href;
      }
    } catch {
      // Use the official detail path when the list supplies a numeric course ID.
    }
  }
  return /^\d+$/.test(String(id ?? '')) ? 'https://www.kmooc.kr/view/course/detail/' + id : '';
}

export function selectKmoocCourses(records, now) {
  const today = koreaDate.format(now);
  const courses = new Map();
  for (const row of records) {
    const title = String(row.name ?? '').trim();
    if (String(row.public_yn).toUpperCase() !== 'Y' || !aiTitle.test(title)) continue;

    const start = registrationBoundary(row.enrollment_start);
    const end = registrationBoundary(row.enrollment_end);
    if (!start || !end || start.date > today || end.date < today ||
        (start.at && new Date(start.at) > now) || (end.at && new Date(end.at) < now)) continue;

    const url = courseLink(row.url, row.id);
    if (!url || courses.has(url)) continue;
    const course = { title, institution: String(row.org_name ?? '').trim(), start: start.date, end: end.date, url };
    if (start.at) course.opensAt = start.at;
    if (end.at) course.closesAt = end.at;
    courses.set(url, course);
  }
  return [...courses.values()].sort((a, b) => a.end.localeCompare(b.end) || a.title.localeCompare(b.title, 'ko'));
}

function readPage(payload) {
  const response = payload.response ?? payload;
  const { header, resultCode, items } = response;
  const total = Number(header?.totalCount ?? response.totalCount);
  const value = items?.item ?? items;
  const rows = Array.isArray(value) ? value : value && typeof value === 'object' && 'id' in value ? [value] : null;
  const code = resultCode ?? header?.resultCode;
  if (code != null && !/^(?:0+|200)$/.test(String(code))) {
    throw new Error('K-MOOC API가 성공 응답을 반환하지 않았습니다. 인증키와 활용 승인 상태를 확인하세요.');
  }
  if (!Number.isSafeInteger(total) || total < 0 ||
      (!rows && !(total === 0 && (value == null || value === ''))) ||
      rows?.some((row) => !row || typeof row !== 'object' ||
        !['id', 'name', 'public_yn', 'enrollment_start', 'enrollment_end'].every((field) => Object.hasOwn(row, field)))) {
    throw new Error('K-MOOC 강좌 목록 응답이 공식 명세와 다릅니다.');
  }
  return { rows: rows ?? [], total };
}

export async function fetchKmoocCourses(serviceKey, request = fetch) {
  const records = [];
  const pageIds = new Set();
  const size = 100;
  for (let page = 1; page <= 300; page++) {
    const url = new URL(listUrl);
    url.searchParams.set('ServiceKey', serviceKey);
    url.searchParams.set('Page', String(page));
    url.searchParams.set('Size', String(size));
    let response;
    try {
      response = await request(url, { signal: AbortSignal.timeout(15000), redirect: 'error' });
    } catch {
      throw new Error('K-MOOC API 연결에 실패했습니다.');
    }
    if (!response.ok) throw new Error('K-MOOC API HTTP ' + response.status + ' 응답');
    const { rows, total } = readPage(await response.json());
    const signature = JSON.stringify(rows.map((row) => row.id));
    if (pageIds.has(signature)) throw new Error('K-MOOC 목록의 다음 페이지가 반복되었습니다.');
    pageIds.add(signature);
    records.push(...rows);
    if (records.length >= total) return records;
    if (!rows.length) throw new Error('K-MOOC 목록을 끝까지 읽지 못했습니다.');
  }
  throw new Error('K-MOOC 목록이 허용한 페이지 수를 넘었습니다.');
}

const lifelongUrl = 'https://api.data.go.kr/openapi/tn_pubr_public_lftm_lrn_lctre_api';
const lifelongTerms = ['인공지능', 'AI', '생성형', '챗GPT', 'ChatGPT', '머신러닝', '딥러닝', '바이브코딩'];

export function decodeServiceKey(key) {
  return /%[0-9a-f]{2}/i.test(key) ? decodeURIComponent(key) : key;
}

function lifelongLink(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        /\.(?:go|or|re|ac)\.kr$/i.test(url.hostname)) return url.href;
  } catch {
    // Some records supply no institution homepage.
  }
  return '';
}

export function selectLifelongCourses(records, now) {
  const today = koreaDate.format(now);
  const courses = new Map();
  for (const row of records) {
    const title = String(row.lctreNm ?? '').trim();
    if (!aiTitle.test(title)) continue;
    const start = registrationBoundary(row.rceptStartDate);
    const end = registrationBoundary(row.rceptEndDate);
    const url = lifelongLink(row.homepageUrl);
    if (!start || !end || start.date > today || end.date < today || !url ||
        (start.at && new Date(start.at) > now) || (end.at && new Date(end.at) < now)) continue;

    const institution = String(row.operInstitutionNm ?? '').trim();
    const cost = String(row.lctreCost ?? '').trim();
    const course = {
      title, institution, url, start: start.date, end: end.date,
      audience: String(row.edcTrgetType ?? '').trim(),
      format: String(row.edcMthType ?? '').trim()
    };
    if (/^\d[\d,]*$/.test(cost)) {
      const won = Number(cost.replaceAll(',', ''));
      if (Number.isSafeInteger(won)) course.cost = won === 0 ? '무료' : won.toLocaleString('ko-KR') + '원';
    } else if (cost === '무료') course.cost = cost;
    if (start.at) course.opensAt = start.at;
    if (end.at) course.closesAt = end.at;
    courses.set(JSON.stringify([institution, title, start.date, end.date, url]), course);
  }
  return [...courses.values()];
}

export async function fetchLifelongCourses(key, request = fetch) {
  const size = 100;
  const batches = [];
  // Limit calls to title matches using the official filter, rather than paginating unrelated courses.
  for (const term of lifelongTerms) {
    const records = [];
    const signatures = new Set();
    for (let page = 1; page <= 25; page++) {
      const url = new URL(lifelongUrl);
      url.search = new URLSearchParams({ serviceKey: key, pageNo: String(page), numOfRows: String(size), type: 'json', lctreNm: term });
      const response = await request(url, { signal: AbortSignal.timeout(10000), redirect: 'error' });
      if (!response.ok) throw new Error('평생학습 API HTTP ' + response.status);
      const result = (await response.json()).response;
      const body = result?.body;
      const total = Number(body?.totalCount);
      const item = body?.items?.item ?? body?.items;
      const rows = Array.isArray(item) ? item : item?.lctreNm ? [item] : null;
      if (!/^(?:0+|200)$/.test(String(result?.header?.resultCode)) ||
          !Number.isSafeInteger(total) || total < 0 || (!rows && total !== 0) ||
          rows?.some((row) => !row || typeof row !== 'object' || !Object.hasOwn(row, 'lctreNm'))) {
        throw new Error('평생학습 API 응답 형식을 확인하세요.');
      }
      if (total === 0) break;
      if (!rows?.length) throw new Error('평생학습 목록을 끝까지 읽지 못했습니다.');
      const signature = JSON.stringify(rows.map((row) => [row.lctreNm, row.operInstitutionNm, row.rceptEndDate]));
      if (signatures.has(signature)) throw new Error('평생학습 목록의 페이지가 반복되었습니다.');
      signatures.add(signature);
      records.push(...rows);
      if (records.length >= total) break;
      if (page === 25) throw new Error('평생학습 API 페이지 제한을 넘었습니다.');
    }
    batches.push(...records);
  }
  return batches;
}
