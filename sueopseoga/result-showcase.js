'use strict';

const resultExamples = {
  slides: {
    title: '설명 자료를 슬라이드로',
    info: '미리캔버스 실제 화면',
    poster: 'slides-result.jpg',
    cover: 'slides-cover.webp',
    alt: '미리캔버스 편집 화면에서 완성한 고등학교 입학전형 설명 자료 표지',
    video: 'assets/examples/slides-process.mp4',
    captions: 'slides-process.vtt',
    steps: ['미리캔버스 AI 프레젠테이션에서 설명할 내용을 넣습니다.', '생성된 목차를 보고 어울리는 디자인을 고릅니다.', '완성된 초안을 편집 화면에서 열어 내용과 숫자를 확인합니다.'],
    link: 'https://zln02.github.io/noan-ai/training/s1.html#12',
    action: '연수 시연 전체 보기 ↗'
  },
  worksheet: {
    title: '중2 수학 10분 활동지',
    info: '노안중 연수 · JneGPT에서 일차함수 문제 만드는 화면',
    poster: 'worksheet.webp',
    cover: 'worksheet-cover.webp',
    videoDescription: 'JneGPT로 일차함수 문항과 채점 기준을 만드는 노안중 연수 녹화.',
    alt: '기울기와 y절편을 묻는 중학교 2학년 수학 활동지 완성본',
    video: '../training/assets/s1/s13-scene04.mp4',
    link: '../training/s1.html#13',
    action: '연수 시연 전체 보기 ↗',
    steps: ['학년·단원·문항 수를 정해 요청합니다.', '문제와 답을 대조하고 학생용에서 정답을 뺍니다.', '학생용 파일을 문서로 저장한 뒤 PDF를 엽니다.']
  },
  plan: {
    title: '45분 수학 수업안',
    info: '영상 출처 · 기막힌쌤의 진짜 교직실무 · 한국어',
    poster: 'lesson-plan-poster.webp',
    alt: '기울기와 y절편 수업에서 단계별 시간과 교사·학생 활동을 정리한 수업안',
    link: 'https://www.youtube.com/watch?v=Iy3beZbVytQ',
    steps: ['배울 내용과 수업 시간을 먼저 적습니다.', '도입·탐구·정리·평가 시간의 합이 45분인지 확인합니다.', '교사 행동과 학생 활동을 표로 다듬고 PDF로 저장합니다.']
  }
};

function renderResultShowcase(section, id) {
  const item = resultExamples[id];
  const preview = section.querySelector('.result-preview-content');
  const poster = 'assets/examples/' + (item.cover || item.poster);
  const player = item.video ? '<video hidden tabindex="-1" playsinline preload="none" poster="' + poster +
    '" aria-label="' + item.info + '"><source src="' + item.video + '" type="video/mp4">' +
    (item.captions ? '<track kind="captions" srclang="ko" label="한국어" src="assets/examples/' + item.captions + '">' : '') +
    '</video><button type="button" class="result-play"><span aria-hidden="true">▶</span> 실제 시연 보기</button>' : '';
  preview.innerHTML = '<div class="result-screen"><img class="result-cover" src="' + poster + '" alt="' + item.alt +
    '">' + player + '</div><div class="result-preview-info"><div><h3>' + item.title + '</h3><p class="result-origin">' +
    (id === 'plan' ? '미리보기 · 수업서가 실습 예시<br>' : '') + item.info + '</p></div>' +
    (item.link ? '<a class="result-link" href="' + item.link + '" target="_blank" rel="noopener">' + (item.action || '수업안 설계 영상 보기 ↗') + '</a>' : '') +
    '</div><details class="result-transcript"><summary>이 자료를 만드는 순서</summary><ol><li>' + item.steps.join('</li><li>') + '</li></ol></details>';
  const video = preview.querySelector('video');
  if (!video) return;
  video.setAttribute('aria-description', item.videoDescription || item.alt);
  const play = preview.querySelector('.result-play');
  play.addEventListener('click', () => {
    preview.querySelector('.result-cover').hidden = true;
    video.hidden = false;
    video.controls = true;
    play.hidden = true;
    video.focus();
    video.play().catch(() => {
      // Native controls remain available when playback needs another gesture.
    });
  });
}

for (const section of document.querySelectorAll('[data-result-showcase]')) renderResultShowcase(section, section.dataset.resultShowcase);
window.addEventListener('hashchange', () => {
  for (const video of document.querySelectorAll('.view[hidden] .result-screen video')) video.pause();
});
