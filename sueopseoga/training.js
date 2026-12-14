'use strict';

const trainingSnapshot = window.KMOOC_COURSES;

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
const seoulDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
const seoulTime = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function renderTrainingCourses() {
  const now = new Date();
  const today = seoulDate.format(now);
  const courses = (trainingSnapshot?.courses || []).filter((course) =>
    course.start <= today && today <= course.end && (!course.closesAt || now <= new Date(course.closesAt)));
  const container = document.querySelector('#courses');
  document.querySelector('#training-count').textContent = trainingSnapshot ? courses.length + '건' : '';
  const checked = document.querySelector('#kmooc-checked');
  if (trainingSnapshot) {
    const time = document.createElement('time');
    time.dateTime = trainingSnapshot.checkedAt;
    time.textContent = trainingSnapshot.checkedAt.replaceAll('-', '.');
    const source = trainingSnapshot.source === 'api' ? '공식 API 갱신 ' : 'K-MOOC 원문 확인 ';
    checked.replaceChildren(source, time, ' · 신청 가능 여부는 원문에서 확인하세요.');
  }

  if (!courses.length) {
    container.innerHTML = '<p class="training-empty">' +
      (trainingSnapshot ? '최근 확인한 목록에 현재 접수 기간인 AI 강좌가 없습니다.' : '강좌 목록을 불러오지 못했습니다.') +
      ' <a class="path-text-link" href="https://www.kmooc.kr/" target="_blank" rel="noopener">K-MOOC에서 강좌 찾기 ↗</a></p>';
    return;
  }
  const template = document.querySelector('#kmooc-card');
  container.replaceChildren(...courses.map((course) => {
    const fragment = template.content.cloneNode(true);
    const [, month, day] = course.end.split('-');
    fragment.querySelector('.course-month').textContent = Number(month) + '월';
    fragment.querySelector('.course-day').textContent = Number(day);
    fragment.querySelector('.course-label').textContent = [course.institution, 'K-MOOC 공개 강좌'].filter(Boolean).join(' · ');
    fragment.querySelector('h3').textContent = course.title;
    const time = fragment.querySelector('time');
    time.dateTime = course.closesAt || course.end;
    time.textContent = course.end.replaceAll('-', '.');
    if (course.closesAt) time.textContent += ' ' + seoulTime.format(new Date(course.closesAt));
    const link = fragment.querySelector('a');
    link.href = course.url;
    link.querySelector('.sr-only').textContent = ' · ' + course.title;
    return fragment;
  }));
}

document.querySelector('#training-archive-cards').innerHTML = schoolSessions.map((session) =>
  '<article class="training-record"><a class="record-image" href="' + trainingRoot + session.links[0][1] +
  '" target="_blank" rel="noopener"><img width="960" height="540" loading="lazy" src="assets/training/' + session.image + '" alt="' +
  session.alt + '"><span class="sr-only"> · 발표자료 열기</span></a><div class="record-content"><p class="course-label">' + session.round +
  ' · <time datetime="' + session.date + '">' + session.date.replaceAll('-', '.') + '</time> · ' + session.duration +
  '</p><h3>' + session.title + '</h3><p>' + session.description + '</p><div class="path-actions">' +
  session.links.map(([label, href]) => '<a class="path-text-link" href="' + trainingRoot + href + '" target="_blank" rel="noopener">' +
    label + ' ↗<span class="sr-only"> ' + session.title + '</span></a>').join('') + '</div></div></article>'
).join('');

renderTrainingCourses();
