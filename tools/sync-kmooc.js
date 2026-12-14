#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const outputFile = path.join(__dirname, '../data/kmooc-courses.json');

async function main() {
  const configuredKey = process.env.KMOOC_SERVICE_KEY?.trim();
  if (!configuredKey) throw new Error('KMOOC_SERVICE_KEY를 GitHub Actions 비밀값으로 등록하세요.');
  const { decodeServiceKey, fetchKmoocCourses, selectKmoocCourses, koreaDate } = await import('../supabase/functions/_shared/training-sources.mjs');
  const records = await fetchKmoocCourses(decodeServiceKey(configuredKey));
  const now = new Date();
  const courses = selectKmoocCourses(records, now);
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
