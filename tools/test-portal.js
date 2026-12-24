#!/usr/bin/env node
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const exists = file => fs.existsSync(path.join(root, file));
const tasks = json('data/tasks.json');

test('업무 안내서는 찾기와 상세 열기에 필요한 실제 데이터를 갖는다', () => {
  const ids = new Set(), numbers = new Set();
  const groups = new Set(tasks.groups.map(group => group.id));
  for (const task of tasks.tasks) {
    for (const key of ['id', 'no', 'group', 'title', 'when', 'tool', 'caution']) {
      assert.ok(task[key], `${task.id}: ${key} 없음`);
    }
    assert.ok(groups.has(task.group), `${task.id}: 모르는 그룹`);
    assert.ok(Array.isArray(task.path) && task.path.length, `${task.id}: 진입 경로 없음`);
    assert.ok(Array.isArray(task.steps) && task.steps.length, `${task.id}: 단계 없음`);
    assert.ok(Array.isArray(task.keywords) && task.keywords.length, `${task.id}: 검색어 없음`);
    assert.ok(!ids.has(task.id), `${task.id}: 중복 ID`);
    assert.ok(!numbers.has(task.no), `${task.no}: 중복 번호`);
    ids.add(task.id); numbers.add(task.no);
    for (const shot of task.shot ? [].concat(task.shot) : []) {
      assert.ok(exists(`assets/guide/${shot}`), `${task.id}: 없는 캡처 ${shot}`);
    }
    assert.ok(Array.isArray(task.sources) && task.sources.length, `${task.id}: 확인 근거 없음`);
    for (const source of task.sources) {
      assert.ok(source.label && source.detail, `${task.id}: 근거 설명 부족`);
      if (source.url) assert.match(source.url, /^https:\/\//, `${task.id}: 안전하지 않은 근거 주소`);
      assert.match(source.checked, /^\d{4}-\d{2}-\d{2}$/, `${task.id}: 확인일 없음`);
    }
  }
  assert.ok(numbers.has('16'), '업무 지시서 바로가기 없음');
});

test('모든 업무 카드에 실제 화면과 결과 예시가 연결된다', () => {
  for (const task of tasks.tasks) {
    assert.ok(task.shot, `${task.id}: 실제 화면 없음`);
    assert.ok(task.shot_caption, `${task.id}: 화면 출처 설명 없음`);
    assert.ok(task.result_note && Array.isArray(task.result_example) && task.result_example.length,
      `${task.id}: 결과 예시 없음`);
    if (task.result_shot) assert.ok(exists(`assets/guide/${task.result_shot}`), `${task.id}: 결과 화면 파일 없음`);
    for (const mark of task.marks || []) {
      assert.equal(mark.length, 5, `${task.id}: 클릭 표시 형식 오류`);
      assert.ok(mark.slice(0, 4).every(Number.isFinite), `${task.id}: 클릭 표시 좌표 오류`);
      assert.ok(mark[0] >= 0 && mark[1] >= 0 && mark[0] + mark[2] <= 100 && mark[1] + mark[3] <= 100,
        `${task.id}: 클릭 표시가 화면 밖으로 나감`);
    }
  }
});

test('예전 주소는 새 쪽으로 넘어가고, 넘어갈 파일이 있다', () => {
  for (const page of ['sueopseoga', 'iamodu', 'contest', 'showcase', 'start', 'library', 'guide', 'class', 'ai']) {
    const html = read(`${page}/index.html`);
    assert.match(html, /location\.replace/, `${page}: 자동 이동이 없음`);
    const goals = [...html.matchAll(/"(\.\.\/[^"#]+)/g)].map(match => match[1]);
    assert.ok(goals.length, `${page}: 이동할 곳이 없음`);
    for (const goal of goals) assert.ok(exists(goal.slice(3)), `${page}: 없는 쪽 ${goal}`);
  }
});

test('안내서 검색 화면과 모든 정보 페이지가 공유 스타일을 사용한다', () => {
  const home = read('work.html');
  /* 홈은 결과 그림으로 고르는 화면: 안내서마다 그림(items)이나 「막힐 때」 줄(ask)이 있어야 한다 */
  const box = {};
  new Function('window', read('guide/previews.js'))(box);
  for (const task of tasks.tasks) {
    const preview = box.NoanPreview.items[task.id] || box.NoanPreview.ask[task.id];
    assert.ok(preview, `${task.id}: 결과 그림이나 막힐 때 줄이 없음`);
    assert.ok(box.NoanPreview.shotStep[task.id] <= task.steps.length, `${task.id}: 화면 그림이 붙을 단계가 없음`);
  }
  assert.match(home, /guide\/previews\.js/);
  assert.match(home, /id="16"/);
  assert.match(read('training/index.html'), /base\.css/, '연수 쪽: 공유 스타일 누락');
});

test('포털의 내부 이동과 이미지 주소는 게시 파일에 연결된다', () => {
  const pages = ['index.html', 'recipe.html', 'follow.html', 'attach.html', 'plans.html', 'share.html', 'safe.html', 'code.html',
    'sites.html', 'work.html', '404.html', 'offline.html', 'about/index.html', 'terms/index.html',
    'training/index.html', 'studio/index.html', 'how-ai-answers/index.html', 'library/rules.html'];
  for (const page of pages) {
    const html = read(page).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    /* :href · x-bind:href 같은 묶음 주소는 글자 조립식이라 건너뛴다 */
    for (const [, raw] of html.matchAll(/(?<![:\w-])(?:href|src)="([^"<>]+)"/g)) {
      if (!raw || raw.startsWith('#') || /^(https?:|mailto:|data:|javascript:)/i.test(raw)) continue;
      if (raw.includes('{') || raw.includes('$')) continue;
      const target = path.resolve(root, path.dirname(page), decodeURIComponent(raw.split(/[?#]/)[0]));
      assert.ok(fs.existsSync(target), `${page}: 없는 내부 파일 ${raw}`);
    }
  }
});

test('꼬리말, 옛 주소, 오프라인 목록이 최신이다', () => {
  const { spawnSync } = require('node:child_process');
  const run = spawnSync(process.execPath, [path.join(__dirname, 'build.js'), '--check'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout);
});

test('오프라인 목록의 파일이 모두 있다', () => {
  const list = read('sw.js').match(/var CORE = \[([\s\S]*?)\];/)[1].match(/'([^']+)'/g).map(name => name.slice(1, -1));
  assert.ok(list.length > 50);
  for (const file of list) assert.ok(exists(file), `없는 파일 ${file}`);
});

test('AI 알기 열두 가지는 그림과 움직이는 설명을 갖는다', () => {
  const code = read('terms/play.js');
  const ids = [...code.matchAll(/^\s+id: '([a-z]+)'/gm)].map(match => match[1]);
  assert.equal(ids.length, 12);
  for (const id of ids) {
    assert.ok(exists(`terms/anim/${id}.html`), `${id}: 움직이는 설명 없음`);
    assert.match(code, new RegExp(`^\\s+${id}:`, 'm'), `${id}: 카드 그림 없음`);
  }
});

test('추천 사이트 목록에 빠진 것과 겹친 것이 없다', () => {
  const box = {};
  for (const file of ['make/sites-data.js', 'make/sites-icons.js']) new Function('window', read(file))(box);
  const { SITES, CATS, SUBJECTS, NOT_SEEN } = box.NoanSites;
  assert.equal(new Set(SITES.map(site => site.id)).size, SITES.length, '이름이 겹침');
  for (const site of SITES) {
    assert.ok(CATS.some(cat => cat.id === site.cat), `${site.id}: 모르는 갈래`);
    assert.match(site.url, /^https:\/\//, `${site.id}: 주소`);
    assert.equal(site.steps.length, 3, `${site.id}: 쓰는 순서 세 가지`);
    for (const subject of site.subjects || []) assert.ok(SUBJECTS.includes(subject), `${site.id}: 모르는 과목 ${subject}`);
    if (site.photo) assert.ok(exists(`assets/sites/${site.photo}.webp`), `${site.id}: 화면 사진 없음`);
  }
  for (const id of NOT_SEEN) assert.ok(SITES.some(site => site.id === id), `${id}: 목록에 없음`);
});

test('링크 확인 도구가 없어진 곳, 옮긴 곳, 막힌 곳을 가려낸다', async () => {
  const { look, siteLinks, pageLinks } = require('./check-links.js');
  const reply = (status, url) => async asked => ({ status, ok: status < 400, url: url || asked, body: null });
  const fail = code => async () => { throw Object.assign(new TypeError('fetch failed'), { cause: { code } }); };
  const state = async fetcher => (await look('https://www.example.com/a', fetcher)).state;
  assert.equal(await state(reply(200)), 'ok');
  assert.equal(await state(reply(200, 'https://example.com/b')), 'ok');
  assert.equal(await state(reply(200, 'https://other.example.net/')), 'moved');
  assert.equal(await state(reply(404)), 'gone');
  assert.equal(await state(reply(403)), 'ask');
  assert.equal(await state(fail('ENOTFOUND')), 'gone');
  assert.equal(await state(fail('ECONNRESET')), 'ask');
  assert.ok(siteLinks().length >= 59 && pageLinks().length > 3);
});
