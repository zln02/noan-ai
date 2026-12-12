'use strict';

const trainingCourses = [
  { title: 'AI 기반 학습 콘텐츠 개발', institution: '중앙대학교', use: '시각 자료·발표자료를 만들고, 챗봇과 퀴즈를 실습합니다.', length: '7주', start: '2026-05-18', end: '2026-12-31', course: '19996' },
  { title: 'AI로 수업 혁신하기', institution: '중앙대학교', use: '교과별 AI 활용 수업 사례와 피드백 방법을 살펴봅니다.', length: '7주', start: '2026-05-18', end: '2026-12-31', course: '19997' },
  { title: '생성형 AI 기초부터 활용까지', institution: '한서대학교', use: '글쓰기에서 이미지·영상 만들기까지 단계별로 다룹니다.', length: '15주', start: '2026-11-05', end: '2027-01-31', course: '21356' }
];

const schoolSessions = [
  {
    title: '업무 편해지기', date: '2026-09-14', duration: '120분', round: '1회차',
    image: 'noan-session-1.jpg', alt: '긴 공문, 여러 자료, 발표자료, 활동지 네 가지 업무를 소개하는 실제 연수 슬라이드',
    description: '긴 공문 읽기, 여러 자료에서 근거 찾기, 설명 자료와 활동지 만들기를 시연합니다.',
    links: [['발표자료 열기', 's1.html'], ['업무 안내서', '../#gGuideTitle']]
  },
  {
    title: 'AI에게 무기를 주면', date: '2026-11-23', duration: '60분', round: '2회차',
    image: 'noan-session-2.jpg', alt: '검은 바탕에 AI에게 무기를 주면이라고 적힌 실제 연수 표지',
    description: 'AI가 같은 일을 반복할 수 있게 도구와 작업 순서를 챙겨 주는 법을 실습합니다.',
    links: [['발표자료 열기', 's2-deck-e.html'], ['ChatGPT·Claude 시작 가이드', 's2.html#start-guide']]
  }
];

const trainingRoot = 'https://zln02.github.io/noan-ai/training/';
const trainingFilters = document.querySelector('#training-filters');
const seoulDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });

function courseStatus(course, today) {
  if (today > course.end) return 'ended';
  if (today < course.start) return 'upcoming';
  return 'open';
}

function courseCard(course, status) {
  const end = course.end.split('-');
  const stateLabel = { open: '접수 기간 중', upcoming: '접수 예정', ended: '접수 종료' }[status];
  return '<article class="course-card"><div class="course-date" aria-hidden="true"><span>' + Number(end[1]) + '월</span><strong>' +
    Number(end[2]) + '</strong><span>마감</span></div><div class="course-content"><p class="course-label">' + course.institution +
    ' · K-MOOC</p><h3>' + course.title + '</h3><p class="course-use">' + course.use + '</p><p class="course-meta"><time datetime="' +
    course.end + '">' + end.join('.') + '</time> 마감 · ' + course.length + ' · ' + stateLabel + '</p><a class="path-text-link" href="https://www.kmooc.kr/view/course/detail/' +
    course.course + '" target="_blank" rel="noopener">강좌 원문 열기 ↗<span class="sr-only"> ' + course.title + '</span></a></div></article>';
}

function renderTrainingCourses(onlyOpen) {
  const today = seoulDate.format(new Date());
  const entries = trainingCourses.map((course) => ({ course, status: courseStatus(course, today) }));
  const order = { open: 0, upcoming: 1, ended: 2 };
  entries.sort((left, right) => order[left.status] - order[right.status] || left.course.end.localeCompare(right.course.end));
  const visible = onlyOpen ? entries.filter((item) => item.status === 'open') : entries;
  document.querySelector('#training-count').textContent = '접수 기간 중 ' + entries.filter((item) => item.status === 'open').length + '건';
  document.querySelector('#courses').innerHTML = visible.map(({ course, status }) => courseCard(course, status)).join('') ||
    '<p class="training-empty">등록된 강좌 가운데 현재 접수 기간인 강좌가 없습니다. 아래 연수 기관에서 새 강좌를 찾아보세요.</p>';
  for (const button of trainingFilters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String((button.dataset.courseFilter === 'open') === onlyOpen));
  }
}

trainingFilters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-course-filter]');
  if (button) renderTrainingCourses(button.dataset.courseFilter === 'open');
});

document.querySelector('#training-archive-cards').innerHTML = schoolSessions.map((session) =>
  '<article class="training-record"><a class="record-image" href="' + trainingRoot + session.links[0][1] +
  '" target="_blank" rel="noopener"><img width="960" height="540" loading="lazy" src="assets/training/' + session.image + '" alt="' +
  session.alt + '"><span class="sr-only"> · 발표자료 열기</span></a><div class="record-content"><p class="course-label">' + session.round +
  ' · <time datetime="' + session.date + '">' + session.date.replaceAll('-', '.') + '</time> · ' + session.duration +
  '</p><h3>' + session.title + '</h3><p>' + session.description + '</p><div class="path-actions">' +
  session.links.map(([label, href]) => '<a class="path-text-link" href="' + trainingRoot + href + '" target="_blank" rel="noopener">' +
    label + ' ↗<span class="sr-only"> ' + session.title + '</span></a>').join('') + '</div></div></article>'
).join('');

renderTrainingCourses(false);
