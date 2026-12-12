'use strict';

const resultExamples = {
  slides: {
    title: '설명 자료를 슬라이드로',
    info: '미리캔버스 실제 화면',
    poster: 'slides-result.jpg',
    cover: 'slides-cover.webp',
    alt: '미리캔버스 편집 화면에서 완성한 고등학교 입학전형 설명 자료 표지',
    video: 'slides-process.mp4',
    captions: 'slides-process.vtt',
    steps: ['미리캔버스 AI 프레젠테이션에서 설명할 내용을 넣습니다.', '생성된 목차를 보고 어울리는 디자인을 고릅니다.', '완성된 초안을 편집 화면에서 열어 내용과 숫자를 확인합니다.'],
    link: 'https://zln02.github.io/noan-ai/training/s1.html#13',
    action: '연수 시연 전체 보기 ↗'
  },
  worksheet: {
    title: '중2 수학 10분 활동지',
    info: '완성 PDF · 과정 재구성',
    poster: 'worksheet.webp',
    cover: 'worksheet-cover.webp',
    alt: '기울기와 y절편을 묻는 중학교 2학년 수학 활동지 완성본',
    video: 'worksheet-process.mp4',
    captions: 'worksheet-process.vtt',
    steps: ['학년·단원·문항 수를 정해 요청합니다.', '문제와 답을 대조하고 학생용에서 정답을 뺍니다.', '학생용 파일을 문서로 저장한 뒤 PDF를 엽니다.']
  },
  plan: {
    title: '45분 수학 수업안',
    info: '완성 PDF · 과정 재구성',
    poster: 'lesson-plan-poster.webp',
    alt: '기울기와 y절편 수업에서 단계별 시간과 교사·학생 활동을 정리한 수업안',
    video: 'lesson-plan-process.mp4',
    captions: 'lesson-plan-process.vtt',
    steps: ['배울 내용과 수업 시간을 먼저 적습니다.', '도입·탐구·정리·평가 시간의 합이 45분인지 확인합니다.', '교사 행동과 학생 활동을 표로 다듬고 PDF로 저장합니다.']
  }
};

function renderResultShowcase(section, id) {
  const item = resultExamples[id];
  const preview = section.querySelector('.result-preview-content');
  preview.innerHTML =
    '<div class="result-screen"><img class="result-cover" src="assets/examples/' + (item.cover || item.poster) +
    '" alt="' + item.alt + '"><video hidden tabindex="-1" playsinline preload="none" poster="assets/examples/' + item.poster +
    '" aria-label="' + item.title + ' 만드는 과정 영상"><source src="assets/examples/' + item.video +
    '" type="video/mp4"><track kind="captions" srclang="ko" label="한국어" src="assets/examples/' + item.captions +
    '"></video><button type="button" class="result-play" aria-label="' + item.title +
    ' 과정 보기"><span aria-hidden="true">▶</span> 과정 보기</button></div><div class="result-preview-info"><div><p class="result-origin">' +
    item.info + '</p><h3>' + item.title + '</h3></div>' +
    (id === 'slides' ? '<a class="result-link" href="' + item.link + '" target="_blank" rel="noopener">' + item.action + '</a>' : '') +
    '</div><details class="result-transcript"><summary>과정 읽기</summary><ol><li>' + item.steps.join('</li><li>') + '</li></ol></details>';
  const video = preview.querySelector('video');
  video.setAttribute('aria-description', item.alt);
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
