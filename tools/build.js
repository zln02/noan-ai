#!/usr/bin/env node
/* tools/build.js — 여러 쪽에 똑같이 들어가는 것을 한곳에서 만든다. 설치할 것은 없다.
 *
 *   node tools/build.js          다시 만들기
 *   node tools/build.js --check  어긋난 것이 있는지만 보기 (있으면 종료코드 1)
 *
 * 1. 꼬리말: FOOTER 를 고치면 모든 쪽에 들어간다
 * 2. 옛 주소: MOVED 표대로 새 쪽으로 보내는 파일을 만든다 (인쇄한 QR 때문에 지우지 않는다)
 * 3. 오프라인 목록: 쪽마다 쓰는 파일을 찾아 sw.js 의 CORE 를 채우고, 바뀐 것이 있으면 새 판으로 올린다
 */
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CHECK = process.argv.includes('--check');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(ROOT, file)) && fs.statSync(path.join(ROOT, file)).isFile();
const changed = [];

function write(file, text) {
  if (exists(file) && read(file) === text) return;
  changed.push(file);
  if (CHECK) return;
  fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, file), text);
}

/* ---------- 1. 꼬리말 ---------- */
const PAGES = [
  'index.html',
  'recipe.html',
  'follow.html',
  'attach.html',
  'plans.html',
  'share.html',
  'safe.html',
  'code.html',
  'sites.html',
  'work.html',
  '404.html',
  'offline.html',
  'terms/index.html',
  'training/index.html',
  'about/index.html'
];
const FOOTER = {
  note: '학생 이름, 사진, 성적은 어떤 AI에도 넣지 마세요. 로고는 각 회사의 상표이고, 이 사이트는 그 회사들과 관계가 없어요.',
  /* 묶음 이름, [가는 곳, 보이는 말] */
  groups: [
    [
      '만들기',
      [
        ['follow.html', '처음부터 따라가기'],
        ['attach.html', '시작하기'],
        ['share.html', '나눠 주기'],
        ['safe.html', '학생에게 주기 전에']
      ]
    ],
    [
      '찾아보기',
      [
        ['sites.html', '추천 사이트'],
        ['studio/index.html', '학교 프로그램'],
        ['work.html', '업무 안내서'],
        ['code.html', '언어 고르기']
      ]
    ],
    [
      '배우기',
      [
        ['terms/index.html', 'AI 알기'],
        ['plans.html', '요금과 로봇'],
        ['training/index.html', '연수'],
        ['about/index.html', '이 사이트는요']
      ]
    ]
  ],
  help: ['follow.html#help', '막혔을 때 보기']
};
const up = (file) => '../'.repeat(file.split('/').length - 1);

function footer(file) {
  const link = ([href, label], cls = '') => `<a${cls} href="${up(file)}${href}">${label}</a>`;
  const groups = FOOTER.groups
    .map(([name, links]) => `<div><b>${name}</b>${links.map((item) => link(item)).join('')}</div>`)
    .join('');
  return `<footer class="g-footer"><div class="g-wrap"><nav class="fgs" aria-label="모든 쪽">${groups}<div><b>도움</b>${link(FOOTER.help, ' class="fhelp"')}</div></nav><p>${FOOTER.note}</p></div></footer>`;
}
for (const file of PAGES) {
  write(
    file,
    read(file).replace(/<footer class="g-footer">[\s\S]*?<\/footer>/, () => footer(file))
  );
}

/* ---------- 2. 옛 주소 ---------- */
/* 옛 파일: [새 쪽, { 옛 # 이름의 앞부분: 따로 보낼 쪽 }, # 을 그대로 넘기나] */
const MOVED = {
  'guide/index.html': ['work.html', {}, true],
  'sueopseoga/index.html': [
    'sites.html',
    {
      task: 'work.html',
      work: 'work.html',
      tips: 'work.html',
      practice: 'index.html',
      learn: 'index.html',
      term: 'terms/index.html',
      training: 'sites.html#learn'
    }
  ],
  'start/index.html': ['attach.html', { stuck: 'attach.html#alt' }],
  'library/index.html': ['sites.html'],
  'library/rules.html': ['safe.html#rules'],
  'library/approval.html': ['safe.html'],
  'iamodu/index.html': ['index.html'],
  'contest/index.html': ['index.html'],
  'showcase/index.html': ['studio/index.html'],
  'class/index.html': ['studio/index.html'],
  'ai/index.html': ['terms/index.html']
};

function movedPage(file, [goal, hashes = {}, keepHash = false]) {
  const base = up(file);
  const table = JSON.stringify(Object.fromEntries(Object.entries(hashes).map(([key, to]) => [key, base + to])));
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>새 주소로 옮겼어요 | 노안중 AI</title>
<meta name="robots" content="noindex">
<!-- tools/build.js 가 만든다. 보낼 곳은 그 파일의 MOVED 표에서 고친다. -->
<script>
(function () {
  var table = ${table};
  var hash = location.hash.slice(1);
  var goal = "${base}${goal}"${keepHash ? ' + location.hash' : ''};
  for (var key in table) if (hash.indexOf(key) === 0) { goal = table[key]; break; }
  location.replace(goal);
})();
</script>
<meta http-equiv="refresh" content="1; url=${base}${goal}">
</head>
<body style="font:18px/1.7 system-ui,'Malgun Gothic',sans-serif;padding:48px 24px;color:#16233A">
<p>새 주소로 옮겼어요. 저절로 열리지 않으면 눌러 주세요.</p>
<p><a href="${base}${goal}" style="font-weight:700">새 쪽 열기</a></p>
</body>
</html>
`;
}
for (const [file, rule] of Object.entries(MOVED)) write(file, movedPage(file, rule));

/* ---------- 3. 오프라인 목록 ---------- */
const CORE_PAGES = [...PAGES.filter((file) => file !== '404.html'), 'how-ai-answers/index.html'];
/* 글자를 이어 붙여 부르는 그림이라 저절로 찾을 수 없는 것 */
const CORE_DIRS = ['assets/logos', 'assets/scene', 'assets/sites', 'terms/anim'];
const CORE_EXTRA = ['how-ai-answers/scene3d.js', 'shared/vendor/three/three.min.js', 'shared/motion.js'];
const HEAVY = /\.(mp4|zip|pdf|png)$|^studio\/|^training\/(?!index)|^assets\/guide\//;

function filesIn(file, seen) {
  if (file === 'sw.js' || seen.has(file) || !exists(file)) return;
  seen.add(file);
  if (!/\.(html|css|js)$/.test(file)) return;
  const text = read(file);
  const names = /\.html$/.test(file)
    ? [...text.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:href|src)="([^"?#{]+)/g)]
    : [...text.matchAll(/["'(]([\w./-]+\.(?:webp|css|js|svg|woff2))["')]/g)];
  for (const [, name] of names) {
    if (/^(https?:|data:)/.test(name)) continue;
    for (const from of [path.posix.dirname(file), '.']) {
      const found = path.posix.normalize(path.posix.join(from, name));
      if (exists(found) && !HEAVY.test(found)) {
        filesIn(found, seen);
        break;
      }
    }
  }
}
const core = new Set();
for (const file of [...CORE_PAGES, ...CORE_EXTRA]) filesIn(file, core);
for (const dir of CORE_DIRS) for (const name of fs.readdirSync(path.join(ROOT, dir))) core.add(`${dir}/${name}`);
for (const file of [
  'manifest.webmanifest',
  'assets/logo.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/noan-ai-icon-32.png',
  'assets/noan-ai-touch-180.png'
])
  core.add(file);

const list = [...core].sort();
const hash = crypto.createHash('sha256');
for (const file of list) hash.update(file).update(fs.readFileSync(path.join(ROOT, file)));
const version = `noan-guide-${hash.digest('hex').slice(0, 10)}`;
write(
  'sw.js',
  read('sw.js')
    .replace(/var CACHE_VERSION = '[^']*';/, `var CACHE_VERSION = '${version}';`)
    .replace(/var CORE = \[[\s\S]*?\n\];/, () => `var CORE = [\n${list.map((file) => `  '${file}'`).join(',\n')}\n];`)
);

if (!changed.length) console.log(`그대로예요. 오프라인 파일 ${list.length}개`);
else {
  console.log(`${CHECK ? '다시 만들어야 해요' : '다시 만들었어요'}: ${changed.join(', ')}`);
  if (CHECK) process.exit(1);
}
