#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const listUrl = 'https://apis.data.go.kr/B552881/kmooc_v2_0/courseList_v2_0';
const outputFile = path.join(__dirname, '../data/kmooc-courses.json');
const koreaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
const aiTitle = /인공\s*지능|생성형|챗\s*GPT|chat\s*gpt|딥\s*러닝|머신\s*러닝|기계\s*학습|바이브\s*코딩|vibe\s*coding|artificial intelligence|machine learning|deep learning|(?:^|[^a-z])(?:AI|LLM)(?![a-z])/i;

function registrationBoundary(value) {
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

function selectCourses(records, now) {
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

async function fetchCourses(serviceKey, request = fetch) {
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

async function main() {
  const configuredKey = process.env.KMOOC_SERVICE_KEY?.trim();
  if (!configuredKey) throw new Error('KMOOC_SERVICE_KEY를 GitHub Actions 비밀값으로 등록하세요.');
  // The portal can display an encoded or decoded copy of the same key.
  const key = /%[0-9a-f]{2}/i.test(configuredKey) ? decodeURIComponent(configuredKey) : configuredKey;
  const records = await fetchCourses(key);
  const now = new Date();
  const courses = selectCourses(records, now);
  const data = { source: 'api', checkedAt: koreaDate.format(now), courses };
  const temporary = outputFile + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(temporary, outputFile);
  console.log('공개 AI 강좌 ' + courses.length + '건 갱신');
}

if (require.main === module) {
  main().catch((error) => {
    // Network errors may contain the request URL and authentication query.
    if (/^(K-MOOC|KMOOC_SERVICE_KEY)/.test(error.message)) console.error(error.message);
    else console.error('K-MOOC 목록을 갱신하지 못했습니다. 기존 목록은 유지됩니다.');
    process.exitCode = 1;
  });
}

module.exports = { selectCourses, fetchCourses };
