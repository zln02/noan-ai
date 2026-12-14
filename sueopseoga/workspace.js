'use strict';

const noanGuide = 'https://zln02.github.io/noan-ai/';
const glossary = {
  ...glossaryTopics,
  notebook: {
    title: 'NotebookLM · Gemini Notebook', group: 'basics', aliases: '노트북 엘엠 구글',
    definition: '공문이나 참고 자료를 올리고, 그 자료에 근거해 질문하는 도구입니다.',
    first: '개인정보 없는 공개 예시 PDF를 자료로 추가한 뒤 “제출할 일과 기한을 근거와 함께 알려줘”라고 물어보세요.',
    source: 'Google 공식 도움말', href: 'https://support.google.com/notebooklm/answer/16164461?hl=ko',
    example: 'notice'
  },
  jne: {
    title: 'JNE GPT', group: 'basics', aliases: '아이모두 전남 GPT',
    definition: '전남 아이모두 도구모음에서 학교 업무용 요청을 보낼 때 쓰는 도구입니다.',
    first: '아이모두에서 도구모음을 연 뒤 JNE GPT를 찾습니다. 업무마다 쓰는 기능과 첨부 방식이 다릅니다.',
    source: '노안중 아이모두 안내서', href: noanGuide + 'iamodu/',
    example: 'review'
  },
  claude: {
    title: 'Claude', group: 'basics', aliases: '클로드',
    definition: '글과 파일을 읽고 초안을 만들거나 문장을 검토할 수 있는 AI 도구입니다.',
    first: '웹에서 대화를 열어 결과 형식을 알려주세요. 예를 들어 “어색한 문장·이유·수정할 위치를 표로 보여줘”라고 쓸 수 있습니다.',
    source: 'Anthropic 공식 시작 안내', href: 'https://support.claude.com/ko/articles/8114491-claude-%EC%8B%9C%EC%9E%91%ED%95%98%EA%B8%B0',
    example: 'review'
  },
  chatgpt: {
    title: 'ChatGPT', group: 'basics', aliases: '챗지피티 챗GPT',
    definition: '질문에 답하고, 메모를 정리하거나 계획과 문장을 초기 형태로 만들어 주는 AI 도구입니다.',
    first: '“가정통신문의 첫 초안을 써줘. 날짜와 장소는 [확인 필요]라고 남겨줘”처럼 요청해 보세요.',
    source: 'OpenAI 공식 시작 안내', href: 'https://help.openai.com/ko-kr/articles/12677804-what-is-chatgpt-faq',
    example: 'letter'
  },
  agent: {
    title: '에이전트', group: 'repeat', aliases: 'agent 협업 코워크 Cowork',
    definition: 'AI가 답변에 더해 필요한 순서를 정하고, 허용된 도구로 파일 정리나 코드 수정 같은 작업을 진행하는 방식입니다.',
    first: '공문 목록을 표로 정리하는 것처럼 결과가 한 가지인 작은 일부터 시켜보세요. 발송이나 공유는 결과를 확인한 다음 결정하세요.',
    source: 'Claude Cowork 공식 문서', href: 'https://support.claude.com/ko/articles/13345190-get-started-with-claude-cowork',
    example: 'notice'
  },
  project: {
    title: '프로젝트', group: 'repeat', aliases: 'projects GPTs 작업 공간',
    definition: '같은 업무에 쓸 파일과 지침을 모아 두는 AI 작업 공간입니다.',
    first: '가정통신문 프로젝트에 가상 양식과 반드시 확인할 날짜·담당·회신 항목을 적어 두세요.',
    source: 'ChatGPT 프로젝트 공식 문서', href: 'https://help.openai.com/ko-kr/articles/10169521-projects-in-chatgpt',
    example: 'letter'
  },
  terminal: {
    title: '터미널·CLI', group: 'make', aliases: '명령어 terminal 코딩 쉘',
    definition: '글자로 명령을 입력해 프로그램을 실행하는 창입니다. CLI는 터미널에서 쓰는 프로그램의 사용 방식입니다.',
    first: '연습 폴더를 열고 공식 빠른 시작에서 설치와 첫 실행 순서를 확인하세요.',
    source: 'Claude Code 한국어 빠른 시작', href: 'https://code.claude.com/docs/ko/quickstart',
    example: 'review'
  },
  prompt: {
    title: '프롬프트', group: 'basics', aliases: 'prompt 요청문 지시문 질문',
    definition: 'AI에게 해 달라고 적는 요청문입니다.',
    first: '할 일, 사용할 자료, 원하는 결과 형식을 함께 적으면 됩니다. 요청문을 붙여 넣은 뒤 우리 상황에 맞게 고치세요.',
    source: 'Google Cloud 한국어 용어집', href: aiGlossarySource, example: 'notice'
  }
};

const workflows = {
  notice: {
    title: '공문에서 할 일 찾기', type: '교무·행정', image: 'read-notice-result.webp', no: '02', template: 'notice.md',
    alt: '공문의 제출할 일, 기한, 원문 근거를 정리한 표',
    result: '할 일 · 기한 · 근거 쪽수를 한 표에 정리합니다.',
    demo: 'notice',
    prompt: '이 공문에서 우리 학교가 해야 할 일을 찾아줘. 할 일, 담당이 적혀 있으면 담당, 제출 기한, 근거 쪽을 표로 정리해줘. 자료에서 찾을 수 없는 칸은 확인 필요라고 남겨줘.'
  },
  letter: {
    title: '가정통신문 초안 만들기', type: '학교 안내', image: 'parent-letter-result.webp', no: '01', template: 'letter.md',
    alt: '행사 일시와 장소, 회신 기한이 들어가는 가정통신문 예시',
    result: '일시·장소·회신 기한이 들어간 학부모 안내 초안을 만듭니다.',
    prompt: '학부모에게 보낼 [행사명] 가정통신문 초안을 써줘. 일시 [일시], 장소 [장소], 대상 [대상], 회신 기한 [회신 기한]. 빠진 정보는 지어내지 말고 [확인 필요] 표시를 달아줘.'
  },
  meeting: {
    title: '회의록에서 결정과 할 일 나누기', type: '협의·회의', image: 'meeting-notes-result.webp', no: '04', template: 'meeting.md',
    alt: '회의의 결정 사항과 담당자별 다음 할 일을 구분한 예시',
    result: '결정 사항과 누가 언제까지 할 일을 따로 남깁니다.',
    demo: 'meeting',
    prompt: '이 회의 메모를 결정 사항과 다음 할 일로 나눠줘. 다음 할 일은 일, 담당, 기한을 표로 보여줘. 정해지지 않은 것은 미정으로 써줘.'
  },
  review: {
    title: '다 쓴 문서 검토받기', type: '문서·발송', no: '01b',
    result: '고칠 위치와 이유, 빠진 정보를 표로 받아봅니다.',
    demo: 'review',
    prompt: '이건 학부모에게 나갈 문서야.\n오타, 어색한 문장, 앞뒤가 안 맞는 곳, 빠진 정보를 찾아줘.\n고쳐서 다시 쓰지는 말고, 어디가 왜 문제인지만 표로 짧게 알려줘.'
  }
};

function guideThumbnail(item) {
  return item.image
    ? '<img src="assets/' + item.image + '" alt="' + item.alt + '" loading="lazy">'
    : '<div class="review-preview" aria-hidden="true"><span>검토 위치</span><strong>고칠 곳과 이유</strong><span>신청 안내</span><span>제출 기한 확인</span></div>';
}

function showTask(key, expand, noticePath) {
  const item = workflows[key] || workKits[key];
  if (!item) return false;
  const page = document.querySelector('#task');
  const group = workKitGroups.find((entry) => entry.ids.includes(key));
  const back = group.id === 'core' ? '#work' : '#work/' + group.id;
  const header = '<a class="back" href="' + back + '">‹ 업무 목록</a><header class="pagehead work-pagehead"><h1>' + item.title +
    '</h1><p>' + item.result + '</p></header>';
  if (workKits[key]) {
    page.innerHTML = header + renderWorkKit(key);
    if (expand) page.querySelector('.kit-make').open = true;
    return true;
  }
  const links = '<div class="path-actions">' +
    (item.template ? '<a class="path-text-link" download href="assets/templates/' + item.template + '">빈 양식 받기</a>' : '') +
    (item.demo ? '<a class="path-text-link" href="#home?demo=' + item.demo + '">가상 예시 눌러보기</a>' : '') +
    (key === 'notice' ? '<a class="path-text-link" href="' + noanGuide + '#02" target="_blank" rel="noopener">노안중 원본 안내서 ↗</a>' : '') +
    (key === 'letter' ? '<a class="path-text-link" href="https://help.hancom.com/hoffice/multi/ko_kr/hwp/view/toolbar_formatting.htm" target="_blank" rel="noopener">한글·PDF로 저장하기 ↗</a>' : '') +
    '</div>';
  const related = workToolGroups[key]
    ? '<details class="work-related"><summary>관련 사이트·도구</summary>' + workToolCards(key) + '</details>' : '';
  if (key === 'notice') {
    page.innerHTML = header + renderNoticeGuide() + related;
    page.querySelector('.notice-refs').insertAdjacentHTML('beforeend', links);
    setupNoticeGuide(noticePath, expand ? 1 : 0);
  } else {
    page.innerHTML = header + '<section class="work-routes"><h2>사용할 AI 고르기</h2>' + renderWorkPaths(key, expand) + '</section>' +
      '<details class="work-related"><summary>완성 예시와 양식</summary><figure class="work-result-media">' +
      guideThumbnail(item) + '<figcaption>가상 업무 결과 예시</figcaption></figure>' + links + '</details>' +
      (key === 'letter' ? '<p><a class="action" href="#practice/document">요청문부터 PDF 저장까지 실습 →</a></p>' : '') +
      renderExternalGuides(key) + related;
  }
  return true;
}

function showTerm(key, returnKey, toolKey) {
  const term = glossary[key];
  if (!term) return false;
  const task = workflows[returnKey];
  const tool = teacherWorkTools.find((item) => item.id === toolKey);
  document.querySelector('#term').innerHTML =
    '<a class="back" href="' + (tool ? '#work-tool/' + tool.id + '?make=1' : task ? '#task/' + returnKey + '?make=1' : '#terms') + '">‹ ' +
    (tool?.title || task?.title || 'AI 용어 사전') + '</a><header class="pagehead"><p class="kicker">AI 용어 사전</p><h1>' +
    term.title + '</h1><p>' + term.definition + '</p></header><section class="term-first"><h2>처음 해볼 일</h2><p>' +
    term.first + '</p></section>' +
    '<div class="term-links"><a class="action primary" href="#task/' + term.example + '">업무 예시에서 보기</a>' +
    (term.href ? '<a class="action" href="' + term.href + '" target="_blank" rel="noopener">' + term.source + ' ↗</a>' : '') + '</div>';
  return true;
}

const taskGroupFilter = document.querySelector('#work-group-filter');
const workTaskQuery = document.querySelector('#work-task-query');
const workTaskClear = document.querySelector('#work-task-clear');
const workTaskIndex = document.querySelector('#work-index');
const workTaskStatus = document.querySelector('#work-task-status');
let currentWorkGroup = workKitGroups[0];

const workOutcomes = {
  notice: '제출할 일·마감·원문 근거를 담은 표',
  letter: '일시·준비물·회신 기한이 담긴 안내문',
  meeting: '결정 내용과 담당자별 할 일',
  review: '고칠 곳과 빠진 정보를 짚은 표',
  'event-plan': '행사 시간표와 역할표',
  'approval-draft': '결재 문안과 붙임 점검표',
  'parent-faq': '일정·준비물·회신을 담은 문답',
  'reply-tracker': '제출·미제출을 자동 집계하는 표',
  'survey-summary': '응답 수와 만족 비율을 계산하는 표',
  handover: '남은 일의 기한과 자료 위치를 담은 표'
};
const workflowKeywords = {
  notice: '공문 제출 마감 교육청 근거 NotebookLM',
  letter: '가정통신문 학부모 안내문 준비물 발송',
  meeting: '회의록 회의 메모 협의 기록 결정',
  review: '문서 검토 오탈자 오타수정 맞춤법'
};

taskGroupFilter.innerHTML = workKitGroups.map((group) => '<button type="button" data-work-group="' +
  group.id + '" aria-pressed="false">' + group.title + '<span>' + group.ids.length + '개</span></button>').join('');

function renderWorkIndex(groupId) {
  currentWorkGroup = workKitGroups.find((entry) => entry.id === groupId) || workKitGroups[0];
  const query = workTaskQuery.value.trim().toLowerCase();
  const words = query.split(/\s+/).filter(Boolean);
  const ids = query ? workKitGroups.flatMap((group) => group.ids).filter((id) => {
    const item = workflows[id] || workKits[id];
    const searchable = [workPaths[id]?.label, item.label, item.title, item.type, item.keywords,
      workflowKeywords[id], workOutcomes[id]].join(' ').toLowerCase();
    return words.every((word) => searchable.includes(word));
  }) : currentWorkGroup.ids;

  for (const button of taskGroupFilter.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(!query && button.dataset.workGroup === currentWorkGroup.id));
  }
  workTaskClear.hidden = !workTaskQuery.value;
  workTaskStatus.textContent = query
    ? (ids.length ? '전체 업무에서 검색 결과 ' + ids.length + '개' : '맞는 업무가 없어요. 다른 업무 이름을 입력해 보세요.')
    : '';
  workTaskIndex.hidden = !ids.length;
  workTaskIndex.innerHTML = ids.map(workTaskLink).join('');
}

workTaskQuery.addEventListener('input', () => renderWorkIndex(currentWorkGroup.id));
workTaskClear.addEventListener('click', () => {
  workTaskQuery.value = '';
  workTaskQuery.focus();
  renderWorkIndex(currentWorkGroup.id);
});
taskGroupFilter.addEventListener('click', (event) => {
  const button = event.target.closest('[data-work-group]');
  if (!button) return;
  workTaskQuery.value = '';
  const group = button.dataset.workGroup;
  if (group === currentWorkGroup.id) renderWorkIndex(group);
  location.hash = group === 'core' ? '#work' : '#work/' + group;
});

function workTaskLink(id) {
  return '<a href="#task/' + id + '"><span class="work-index-image"><img src="assets/pen/work/' + id +
    '.svg" width="78" height="78" alt="" loading="lazy" decoding="async"></span><span class="work-index-copy"><strong>' +
    (workPaths[id]?.label || workKits[id].label) + '</strong><small>' + workOutcomes[id] +
    '</small></span><span class="work-index-arrow" aria-hidden="true">›</span></a>';
}

const homeWorkList = document.querySelector('#workflow-cards');
homeWorkList.className = 'work-index';
homeWorkList.innerHTML = workKitGroups[0].ids.map(workTaskLink).join('');
const glossaryGroups = { basics: 'AI 기본', repeat: '반복 업무', make: '앱 만들기' };
const termFilter = document.querySelector('#terms-filter');
const termInput = document.querySelector('#terms-query');
let termTopic = 'all';

function renderGlossary() {
  const query = termInput.value.toLocaleLowerCase().trim();
  const items = Object.entries(glossary).filter(([, term]) =>
    (termTopic === 'all' || term.group === termTopic) &&
    [term.title, term.aliases, term.definition].join(' ').toLocaleLowerCase().includes(query)
  );
  document.querySelector('#terms-count').textContent = '용어 ' + items.length + '개';
  document.querySelector('#terms-list').innerHTML = items.map(([name, term]) =>
    '<a href="#term/' + name + '"><span>' + glossaryGroups[term.group] + '</span><strong>' + term.title +
    '</strong><p>' + term.definition + '</p></a>'
  ).join('') || '<p>다른 검색어나 분류로 찾아보세요.</p>';
}

termInput.addEventListener('input', renderGlossary);
termFilter.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-topic]');
  if (!button) return;
  termTopic = button.dataset.topic;
  for (const option of termFilter.querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  renderGlossary();
});
renderGlossary();

async function copyPrompt(promptSelector, statusSelector, fallbackDetails) {
  const pre = document.querySelector(promptSelector);
  const status = document.querySelector(statusSelector);
  try {
    await navigator.clipboard.writeText(pre.textContent);
    status.textContent = '요청문을 복사했어요.';
  } catch {
    if (fallbackDetails) fallbackDetails.open = true;
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = '요청문을 선택했어요. 복사 단축키를 눌러주세요.';
  }
}
document.querySelector('#task').addEventListener('click', (event) => {
  if (event.target.closest('#copy-work-prompt')) copyPrompt('#task pre', '#copy-status');
});

const rail = document.querySelector('#rail-details');
const railPanel = rail.closest('.rail');
const railLabel = document.querySelector('#rail-label');
const railLocation = document.querySelector('#rail-location');
const smallRail = matchMedia('(max-width: 860px)');
const railGroups = [...rail.querySelectorAll('[data-section]')];
let activeRailSection;

function resizeRail() {
  rail.open = !smallRail.matches;
}
smallRail.addEventListener('change', resizeRail);
resizeRail();

rail.addEventListener('click', (event) => {
  const link = event.target.closest('nav a');
  if (!smallRail.matches || !link) return;
  rail.open = false;
  if (link.hash === location.hash) {
    const heading = document.querySelector('.view:not([hidden]) h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }
});
rail.addEventListener('keydown', (event) => {
  if (!smallRail.matches || !rail.open || event.key !== 'Escape') return;
  event.preventDefault();
  rail.open = false;
  rail.querySelector('summary').focus();
});

function updateRail(route, view, key) {
  const activeSection = rail.dataset.currentSection;
  let current = route;
  if (view === 'task') current = rail.querySelector('[data-rail="task/' + CSS.escape(key || '') + '"]') ? 'task/' + key : 'work';
  if (view === 'work-tool') current = 'task/' + (teacherWorkTools.find((item) => item.id === key)?.group || '');
  if (view === 'term') current = 'terms';
  if (view === 'lab' || view === 'app-demo' || (view === 'library' && ['tool', 'activity', 'school'].includes(key))) current = 'library';
  if (view === 'resource') {
    const category = [...workApps, ...directory, ...handouts].find((entry) => entry.id === key)?.kind;
    current = category ? 'library/' + category : 'library';
  }
  const group = railGroups.find((item) => item.dataset.section === activeSection);
  railPanel.hidden = !group;
  let currentLabel = '';
  for (const item of railGroups) item.hidden = item !== group;
  for (const link of rail.querySelectorAll('a[data-rail]')) {
    if (link.dataset.rail === current && group?.contains(link)) {
      link.setAttribute('aria-current', current === route ? 'page' : 'location');
      currentLabel = link.textContent.trim();
    } else {
      link.removeAttribute('aria-current');
    }
  }
  if (activeRailSection !== activeSection && smallRail.matches) rail.open = false;
  activeRailSection = activeSection;
  railLabel.textContent = '이 메뉴의 목차';
  railLocation.textContent = currentLabel;
}

function workspaceRoute() {
  const [path = 'home', params = ''] = location.hash.slice(1).split('?');
  const route = path || 'home';
  const [view, key] = route.split('/');
  updateRail(route, view, key);
  const options = new URLSearchParams(params);
  if (view === 'resource' && options.has('process')) {
    const processHeading = document.querySelector('#resource-process-title');
    if (processHeading) {
      processHeading.tabIndex = -1;
      processHeading.focus({ preventScroll: true });
      processHeading.scrollIntoView({ block: 'start' });
    }
  }
  if (view === 'task' && showTask(key, options.has('make'), options.get('path') || (options.has('make') ? 'direct' : 'iamodu'))) focusWorkspace('#task');
  if (view === 'work') renderWorkIndex(key);
  if (view === 'learn' && ['repeat', 'make'].includes(key)) {
    const track = document.querySelector('#learn-tracks [data-track="' + key + '"]');
    track.open = true;
    track.querySelector('summary').focus();
  }
  if (view === 'work-tool' && renderWorkTool(key, options.has('make'))) focusWorkspace('#work-tool');
  if (view === 'term' && showTerm(key, options.get('from'), options.get('tool'))) focusWorkspace('#term');
  const demo = document.querySelector('#task-demo');
  demo.hidden = view !== 'home' || !options.has('demo');
  if (!demo.hidden) {
    const index = workTabs.findIndex((tab) => tab.dataset.workDemo === options.get('demo'));
    if (index >= 0) {
      pickWork(index);
      workTabs[index].focus();
      demo.scrollIntoView({ block: 'start' });
    }
  }
  if (view === 'dorms') renderDorms();
}

function focusWorkspace(selector) {
  const heading = document.querySelector(selector + ' h1');
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

const dormsIndex = window.DORMS_INDEX;
const indexSearch = document.querySelector('#dorms-search');
const indexReset = document.querySelector('#dorms-reset');
const indexQuery = document.querySelector('#dorms-query');
const indexCategory = document.querySelector('#dorms-category');
const indexMode = document.querySelector('#dorms-mode');
const previousIndex = document.querySelector('#dorms-prev');
const nextIndex = document.querySelector('#dorms-next');
const pageSize = 24;
let indexPage = 0;

for (const category of new Set((dormsIndex?.items || []).map((item) => item.category).filter(Boolean))) {
  indexCategory.add(new Option(category, category));
}
if (dormsIndex) {
  const { named, unique, originalAppPaths, originalArcadePaths, overlap } = dormsIndex.counts;
  document.querySelector('#dorms-scope').textContent =
    dormsIndex.checked.replaceAll('-', '.') + ' 확인 · 앱 주소 ' + originalAppPaths.toLocaleString('ko-KR') +
    '개 · 오락실 주소 ' + originalArcadePaths.toLocaleString('ko-KR') + '개 · 중복 ' + overlap +
    '개 제외 후 ' + unique.toLocaleString('ko-KR') + '건. 제목을 확인한 ' + named +
    '건을 기본 표시합니다. 도름스 원본에는 이후 추가된 자료가 있을 수 있습니다.';
}
function renderDorms() {
  if (!dormsIndex) {
    document.querySelector('#dorms-status').textContent = '목록을 불러오지 못했어요. 위에서 도름스 앱·자료나 오락실을 열 수 있어요.';
    previousIndex.disabled = true;
    nextIndex.disabled = true;
    return;
  }
  const categoryArt = {
    '콘텐츠 제작': 'piskel', '행정·생활기록부': 'hwp', '학급경영': 'calendar',
    '진로·입시': 'linear-plan', '교육과정': 'linear-worksheet', '평가': 'quiz'
  };
  const words = indexQuery.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const items = dormsIndex.items.filter((item) => {
    const matchMode = indexMode.value === 'arcade' ? item.arcade : indexMode.value !== 'named' || item.title;
    const text = [item.title, item.by, item.category, item.id, item.gate?.join(' '), item.arcade ? '오락실' : '앱'].join(' ').toLowerCase();
    return matchMode && (!indexCategory.value || item.category === indexCategory.value) && words.every((word) => text.includes(word));
  });
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  indexPage = Math.min(indexPage, pages - 1);
  const dom = items.slice(indexPage * pageSize, (indexPage + 1) * pageSize).map((item) => {
    const label = item.title || '제목 미확인 · ' + item.id.slice(0,8);
    const fields = [item.by, item.category || (item.arcade ? '오락실' : '앱'), item.gate?.join(' · ') || '원본에서 이용 조건 확인'];
    const anchor = document.createElement('a');
    anchor.href = 'https://dorms.school/' + (indexMode.value === 'arcade' || !item.app ? 'arcade/' : 'apps/') + item.id;
    anchor.target = '_blank';
    anchor.rel = 'noopener';
    const art = document.createElement('img');
    art.className = 'dorms-thumb';
    art.src = 'assets/pen/catalog/' + (item.arcade ? 'hyungame' : categoryArt[item.category] || 'dorms') + '.svg';
    art.alt = '';
    art.loading = 'lazy';
    art.width = 72;
    art.height = 56;
    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = label;
    const meta = document.createElement('span');
    meta.textContent = fields.filter(Boolean).join(' · ');
    info.append(title, meta);
    const linkLabel = document.createElement('span');
    linkLabel.className = 'anchor';
    linkLabel.textContent = '도름스 원본 ↗';
    anchor.append(art, info, linkLabel);
    return anchor;
  });
  document.querySelector('#dorms-results').replaceChildren(...dom);
  const scope = indexMode.selectedOptions[0].textContent;
  const category = indexCategory.selectedOptions[0].textContent;
  document.querySelector('#dorms-selection').textContent = ['보는 자료 ' + scope, category].join(' · ');
  const query = indexQuery.value.trim();
  const resultLabel = query ? '“' + query + '” 검색 결과 ' : '자료 ';
  document.querySelector('#dorms-status').textContent = items.length ?
    resultLabel + items.length.toLocaleString('ko-KR') + '건' : '맞는 항목이 없어요. 검색어나 분류를 바꿔보세요.';
  indexReset.hidden = !query && !indexCategory.value && indexMode.value === 'named';
  document.querySelector('#dorms-pages').textContent = (indexPage + 1) + ' / ' + pages;
  previousIndex.disabled = indexPage === 0;
  nextIndex.disabled = indexPage >= pages - 1;
}

function searchDorms() {
  indexPage = 0;
  renderDorms();
}
[indexQuery, indexCategory, indexMode].forEach((control) => control.addEventListener('input', searchDorms));
indexSearch.addEventListener('submit', (event) => {
  event.preventDefault();
  searchDorms();
});
indexQuery.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || event.isComposing) return;
  event.preventDefault();
  indexQuery.value = '';
  searchDorms();
});
indexReset.addEventListener('click', () => {
  indexQuery.value = '';
  indexCategory.value = '';
  indexMode.value = 'named';
  searchDorms();
  indexQuery.focus();
});
previousIndex.addEventListener('click', () => { indexPage -= 1; renderDorms(); });
nextIndex.addEventListener('click', () => { indexPage += 1; renderDorms(); });

window.addEventListener('hashchange', workspaceRoute);
route();
workspaceRoute();

let guidePlaybackTimer;
let activeGuidePlayback;

function selectGuideScene(demo, index) {
  const scenes = [...demo.querySelectorAll('[data-demo-scenes] > figure')];
  for (const [i, scene] of scenes.entries()) scene.hidden = i !== index;
  for (const control of demo.querySelectorAll('[data-guide-scene]')) {
    control.setAttribute('aria-pressed', String(Number(control.dataset.guideScene) === index));
  }
  motion(scenes[index], [{ opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], 180);
}

function stopGuidePlayback() {
  if (!activeGuidePlayback) return;
  clearInterval(guidePlaybackTimer);
  activeGuidePlayback.textContent = '12초 시연 재생';
  activeGuidePlayback = null;
}

document.querySelector('#content').addEventListener('click', (event) => {
  const control = event.target.closest('[data-guide-scene], [data-guide-play]');
  if (!control) return;
  const demo = control.closest('[data-guide-demo]');
  const wasPlaying = control === activeGuidePlayback;
  stopGuidePlayback();
  if (control.hasAttribute('data-guide-scene')) {
    selectGuideScene(demo, Number(control.dataset.guideScene));
    return;
  }
  if (wasPlaying) return;
  let index = 0;
  activeGuidePlayback = control;
  control.textContent = '시연 멈추기';
  selectGuideScene(demo, index);
  guidePlaybackTimer = setInterval(() => {
    index += 1;
    if (index === demo.querySelectorAll('[data-guide-scene]').length) stopGuidePlayback();
    else selectGuideScene(demo, index);
  }, 4000);
});
window.addEventListener('hashchange', stopGuidePlayback);
