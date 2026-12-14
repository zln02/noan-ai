'use strict';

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

const trainingProviders = {
  neti: { name: '배움누리터', url: 'https://learning.neti.go.kr/' },
  keris: { name: 'KERIS 종합교육연수원', url: 'https://cet.keris.or.kr/usr/community/selectNoticeListPageVw.do?menuNo=42100' },
  kmooc: { name: 'K-MOOC', url: 'https://www.kmooc.kr/' },
  lifelong: { name: '전국평생학습강좌', url: 'https://www.data.go.kr/data/15013110/standard.do' }
};
const trainingSnapshots = new Map((window.TEACHER_TRAINING || []).map((item) => [item.provider, item]));
if (window.KMOOC_COURSES) trainingSnapshots.set('kmooc', window.KMOOC_COURSES);

const trainingPicker = document.querySelector('#training-provider');
const trainingFeed = document.querySelector('meta[name="training-feed"]')?.content;
const trainingDate = /^\d{4}-\d{2}-\d{2}$/;

function verifyOnlineCourse(course) {
  if (!course || typeof course.title !== 'string' || !course.title.trim() ||
      !trainingDate.test(course.start) || !trainingDate.test(course.end) || course.start > course.end ||
      (course.opensAt && !Number.isFinite(Date.parse(course.opensAt))) ||
      (course.closesAt && !Number.isFinite(Date.parse(course.closesAt)))) return false;
  try {
    const url = new URL(course.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    return ['kmooc.kr', 'www.kmooc.kr', 'lms.kmooc.kr'].includes(url.hostname);
  } catch {
    return false;
  }
}

function refreshTrainingFeed() {
  renderTrainingCourses();
  if (!trainingFeed || !/^https?:$/.test(location.protocol) || location.hash !== '#training') return;
  fetch(trainingFeed, { credentials: 'omit', signal: AbortSignal.timeout(6000) })
    .then((response) => {
      if (!response.ok) throw new Error('Training feed unavailable');
      return response.json();
    })
    .then((snapshots) => {
      if (!Array.isArray(snapshots)) return;
      snapshots.forEach((snapshot) => {
        if (!snapshot || snapshot.provider !== 'kmooc' ||
            snapshot.source !== 'api' || !trainingDate.test(snapshot.checkedAt) ||
            !Array.isArray(snapshot.courses) || snapshot.courses.length > 1000 ||
            !snapshot.courses.every(verifyOnlineCourse)) return;
        const previous = trainingSnapshots.get(snapshot.provider);
        if (!previous || snapshot.checkedAt >= previous.checkedAt) trainingSnapshots.set(snapshot.provider, snapshot);
      });
      renderTrainingCourses();
    }).catch(() => { /* Continue displaying the last verified snapshot. */ });
}

function renderTrainingCourses() {
  const now = new Date();
  const today = seoulDate.format(now);
  const selected = trainingPicker.value;
  const providers = selected === 'all' ? Object.keys(trainingProviders) : [selected];
  const courses = providers.flatMap((provider) => (trainingSnapshots.get(provider)?.courses || [])
    .filter((course) => course.start <= today && today <= course.end &&
      (!course.opensAt || now >= new Date(course.opensAt)) && (!course.closesAt || now <= new Date(course.closesAt)))
    .map((course) => ({ ...course, provider })));
  courses.sort((a, b) => (a.closesAt ? Date.parse(a.closesAt) : Date.parse(a.end + 'T23:59:59+09:00')) -
    (b.closesAt ? Date.parse(b.closesAt) : Date.parse(b.end + 'T23:59:59+09:00')) || a.title.localeCompare(b.title, 'ko'));

  const container = document.querySelector('#courses');
  document.querySelector('#training-count').textContent = courses.length + '건';
  const sources = providers.flatMap((provider) => {
    const snapshot = trainingSnapshots.get(provider);
    if (!snapshot) return [];
    return trainingProviders[provider].name + ' ' + snapshot.checkedAt.replaceAll('-', '.') +
      (snapshot.source === 'api' ? ' API 갱신' : ' 원문 확인');
  });
  document.querySelector('#training-checked').textContent = sources.join(' · ');

  if (!courses.length) {
    const message = document.createElement('p');
    message.className = 'training-empty';
    const provider = trainingProviders[selected];
    message.textContent = selected === 'lifelong' && !trainingSnapshots.has('lifelong')
      ? '전국평생학습강좌 API 연결 대기 중입니다. '
      : '확인한 목록에 지금 접수 중인 과정이 없습니다. ';
    if (provider) {
      const link = document.createElement('a');
      link.className = 'path-text-link';
      link.href = provider.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = provider.name + ' 원본 보기 ↗';
      message.append(link);
    }
    container.replaceChildren(message);
    return;
  }

  const template = document.querySelector('#training-card');
  function courseCard(course) {
    const fragment = template.content.cloneNode(true);
    const [, month, day] = course.end.split('-');
    fragment.querySelector('.course-month').textContent = Number(month) + '월';
    fragment.querySelector('.course-day').textContent = Number(day);
    const provider = trainingProviders[course.provider].name;
    fragment.querySelector('.course-label').textContent = course.institution && course.institution !== provider
      ? course.institution + ' · ' + provider : provider;
    fragment.querySelector('h4').textContent = course.title;
    const time = fragment.querySelector('time');
    time.dateTime = course.closesAt || course.end;
    time.textContent = course.end.replaceAll('-', '.');
    if (course.closesAt) time.textContent += ' ' + seoulTime.format(new Date(course.closesAt));
    const daysLeft = (Date.parse(course.end) - Date.parse(today)) / 86400000;
    if (daysLeft <= 7) {
      const ending = fragment.querySelector('.course-ending');
      ending.textContent = daysLeft === 0 ? '오늘 마감' : daysLeft + '일 남음';
      ending.hidden = false;
    }
    ['audience', 'cost', 'credit', 'format'].forEach((field) => {
      const fallback = course.provider === 'kmooc' ? { audience: '누구나', cost: '무료 수강', format: '온라인' } : {};
      fragment.querySelector('[data-fact="' + field + '"]').textContent = course[field] || fallback[field] || '원문 확인';
    });
    fragment.querySelector('[data-format]').hidden = !course.format && course.provider !== 'kmooc';
    const link = fragment.querySelector('a');
    link.href = course.url;
    link.firstChild.textContent = course.provider === 'neti' ? '공식 목록에서 과정 찾기 ↗' :
      course.provider === 'lifelong' ? '운영기관에서 신청 확인 ↗' : '강좌 원문·수강신청 ↗';
    link.querySelector('.sr-only').textContent = ' · ' + course.title;
    return fragment;
  }
  const groups = [
    { title: '교원 대상 연수', kinds: ['neti', 'keris'], extra: '과정마다 인정 조건을 확인하세요.' },
    { title: '공개 AI 강좌', kinds: ['kmooc', 'lifelong'] }
  ];
  container.replaceChildren(...groups.flatMap(({ title, kinds, extra }) => {
    const entries = courses.filter((course) => kinds.includes(course.provider));
    if (!entries.length) return [];
    const group = document.createElement('section');
    group.className = 'training-group';
    const heading = document.createElement('h3');
    heading.textContent = title + ' · ' + entries.length + '건';
    group.append(heading);
    if (extra) {
      const note = document.createElement('p');
      note.className = 'note';
      note.textContent = extra;
      group.append(note);
    }
    group.append(...entries.map(courseCard));
    return [group];
  }));
}

trainingPicker.addEventListener('change', renderTrainingCourses);

document.querySelector('#training-archive-cards').innerHTML = schoolSessions.map((session) =>
  '<article class="training-record"><a class="record-image" href="' + trainingRoot + session.links[0][1] +
  '" target="_blank" rel="noopener"><img width="960" height="540" loading="lazy" src="assets/training/' + session.image + '" alt="' +
  session.alt + '"><span class="sr-only"> · 발표자료 열기</span></a><div class="record-content"><p class="course-label">' + session.round +
  ' · <time datetime="' + session.date + '">' + session.date.replaceAll('-', '.') + '</time> · ' + session.duration +
  '</p><h3>' + session.title + '</h3><p>' + session.description + '</p><div class="path-actions">' +
  session.links.map(([label, href]) => '<a class="path-text-link" href="' + trainingRoot + href + '" target="_blank" rel="noopener">' +
    label + ' ↗<span class="sr-only"> ' + session.title + '</span></a>').join('') + '</div></div></article>'
).join('');

window.addEventListener('hashchange', () => {
  if (location.hash === '#training') refreshTrainingFeed();
});
refreshTrainingFeed();
