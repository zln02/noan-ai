#!/usr/bin/env node
/* tools/check-links.js — 추천 사이트와 바깥 링크가 열리는지 본다. 설치할 것은 없다 (Node 18 이상).
 *
 *   node tools/check-links.js           모두 보기
 *   node tools/check-links.js --sites   추천 사이트만 보기
 *
 * 없어짐: 주소가 없거나(404, 410) 이름을 찾지 못함. 있으면 종료코드 1
 * 직접 확인: 사이트가 자동 확인을 막았거나 늦게 답함. 사람이 눌러 봐야 안다
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TIMEOUT_MS = 15000;
const AT_ONCE = 6;
const GONE_CODES = new Set(['ENOTFOUND', 'ERR_INVALID_URL']);

function siteLinks() {
  const box = {};
  new Function('window', fs.readFileSync(path.join(ROOT, 'make/sites-data.js'), 'utf8'))(box);
  return box.NoanSites.SITES.map((site) => ({ url: site.url, from: `추천 사이트 ${site.name}` }));
}

function pageLinks() {
  const pages = fs.readdirSync(ROOT).filter((name) => name.endsWith('.html'));
  const scripts = fs
    .readdirSync(path.join(ROOT, 'make'))
    .filter((name) => /^(?!sites).*\.js$/.test(name))
    .map((name) => `make/${name}`);
  return [...pages, 'about/index.html', ...scripts].flatMap((file) =>
    [...fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/href="(https?:\/\/[^"\s]+)"/g)]
      .map(([, url]) => ({ url: url.replace(/&amp;/g, '&'), from: file }))
      .filter(({ url }) => !/['`{$]/.test(url))
  );
}

/** @returns {Promise<{state: 'ok'|'moved'|'gone'|'ask', note: string}>} */
async function look(url, fetcher = fetch) {
  try {
    const res = await fetcher(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'user-agent': 'Mozilla/5.0 (link check)', 'accept-language': 'ko' }
    });
    if (res.body) res.body.cancel().catch(() => {});
    if (res.status === 404 || res.status === 410) return { state: 'gone', note: String(res.status) };
    if (!res.ok) return { state: 'ask', note: String(res.status) };
    const before = new URL(url).hostname.replace(/^www\./, '');
    const after = new URL(res.url || url).hostname.replace(/^www\./, '');
    return before === after ? { state: 'ok', note: '' } : { state: 'moved', note: res.url };
  } catch (error) {
    const code = (error.cause && error.cause.code) || error.code || error.name;
    return { state: GONE_CODES.has(code) ? 'gone' : 'ask', note: code };
  }
}

async function main() {
  const found = new Map();
  for (const { url, from } of [...siteLinks(), ...(process.argv.includes('--sites') ? [] : pageLinks())]) {
    const key = url.split('#')[0];
    if (!found.has(key)) found.set(key, new Set());
    found.get(key).add(from);
  }
  const queue = [...found.keys()];
  const results = { gone: [], moved: [], ask: [], ok: [] };
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) {
        const { state, note } = await look(url);
        results[state].push(`  ${url}  ${note}\n    쓰는 곳: ${[...found.get(url)].join(', ')}`);
      }
    })
  );
  /* 거의 모두 이름을 못 찾으면 사이트가 아니라 이 컴퓨터의 인터넷 문제다 */
  if (results.gone.length > found.size / 2) {
    console.log('거의 모든 곳을 찾지 못했어요. 이 컴퓨터가 인터넷에 이어져 있는지 먼저 확인해 주세요.');
    process.exitCode = 2;
    return;
  }
  for (const [state, name] of [
    ['gone', '없어짐'],
    ['moved', '다른 주소로 옮김'],
    ['ask', '직접 확인']
  ]) {
    if (results[state].length) console.log(`${name} ${results[state].length}곳\n${results[state].join('\n')}\n`);
  }
  console.log(`잘 열림 ${results.ok.length}곳, 모두 ${found.size}곳`);
  if (results.gone.length) process.exitCode = 1;
}

module.exports = { look, siteLinks, pageLinks };
if (require.main === module) main();
