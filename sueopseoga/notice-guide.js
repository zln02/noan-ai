'use strict';

const noticePracticePdf = 'assets/notice/practice-notice.pdf';
const noticePrompt = '올린 공문 본문과 붙임만 사용해, 우리 학교가 해야 할 일을 [할 일 | 기한 | 방법·서식 | 원문 근거] 표로 정리해 주세요. 날짜와 시각은 원문 그대로 쓰고, 행사일과 제출 기한은 따로 표시해 주세요. 학교에서 정할 일과 원문에 없는 내용에는 [확인 필요]라고 써 주세요. 각 행에 근거가 되는 본문 또는 붙임의 인용을 붙여 주세요.';

const noticePaths = {
  iamodu: {
    label: '아이모두 경유', access: '전남 교원 계정', link: 'https://ai.jne.kr/',
    start: '아이모두 도구모음에서 [Notebook]을 엽니다.',
    image: 'iamodu-start.webp', alt: '아이모두 도구모음에서 왼쪽 아래에 보이는 Notebook 타일',
    imageNote: '노안중 기존 촬영 · Notebook 타일',
    mark: 'left:59%;top:80%'
  },
  direct: {
    label: 'NotebookLM 바로 접속', access: 'Google 계정', link: 'https://notebooklm.google.com/',
    start: 'NotebookLM에서 [새 노트북]을 누릅니다.',
    image: 'notebook-new.jpg', alt: 'Gemini Notebook 홈 오른쪽의 파란 새 노트북 버튼',
    imageNote: '일반 NotebookLM 실제 홈 · 2026.12.10',
    mark: ''
  }
};

const noticeFacts = [
  { task: '참가 여부 회신', deadline: '2월 5일 16:00', method: '연습용 온라인 회신', cite: '본문 1쪽 · 2항', quote: '참가 여부 회신은 2027년 2월 5일(금) 16:00까지입니다. 회신 방법은 붙임 1을 따릅니다.', page: 1 },
  { task: '참가 신청서 제출', deadline: '2월 12일 17:00', method: '서식 1 PDF', cite: '붙임 2쪽 · 2항', quote: '참가 신청서는 2027년 2월 12일(금) 17:00까지 제출합니다.', page: 2 },
  { task: '교내 담당 정하기', deadline: '확인 필요', method: '학교에서 결정', cite: '본문 1쪽 · 3항', quote: '접수와 회신을 맡을 교내 담당 부서는 학교에서 정합니다.', page: 1 }
];

const noticeReferences = [
  { type: '유튜브 · 교사 시연', title: 'NotebookLM 실전 가이드', detail: '테크권 · 교통안전 공문 분석 사례', url: 'https://www.youtube.com/watch?v=iJTGX69fIo8' },
  { type: '유튜브 · 처음 쓰기', title: 'NotebookLM 기초 가이드', detail: '교육놀이터 · 소스 추가와 질문 화면', url: 'https://www.youtube.com/watch?v=kGbfe2O4_3g' },
  { type: '교사 공개 실습', title: '공문 한 장에서 시작하는 AI 업무 자동화', detail: '해누리중 교사 · 업무와 기한을 근거 문장과 함께 정리', url: 'https://scienceisjo.github.io/growing-teachers/ai-work/' },
  { type: '교사 공개 가이드', title: '제미나이 노트북으로 줄이는 학교 업무', detail: '초인쌤 · 근거 번호로 원문 문맥 확인', url: 'https://xn--xx4b52fb1f.com/gemini-notebook/' }
];

function noticeCapture(file, alt, caption, mark = '') {
  return '<figure class="notice-capture"><a href="assets/notice/' + file + '" target="_blank" rel="noopener" aria-label="' + alt +
    ' 크게 보기"><img src="assets/notice/' + file + '" alt="' + alt + '">' +
    (mark ? '<span class="notice-marker" style="' + mark + '" aria-hidden="true"></span>' : '') +
    '</a><figcaption>' + caption + '</figcaption></figure>';
}

function noticeSteps(path) {
  return [
    {
      label: '열고 올리기',
      title: '공문과 붙임 올리기',
      text: path.start + ' [파일 업로드]에서 연습 PDF를 고르세요.',
      body: '<div class="notice-shots">' + noticeCapture(path.image, path.alt, path.imageNote, path.mark) +
        noticeCapture('notebook-upload-button.jpg', 'Gemini Notebook 소스 추가 창 왼쪽의 파일 업로드 버튼', '노안중 기존 촬영 · 소스 추가 창', 'left:14%;top:84%;width:22%;height:28%') + '</div>'
    },
    {
      label: '표로 받기',
      title: '할 일과 기한을 표로 받기',
      text: '채팅창에 요청문을 붙여넣어 할 일과 기한을 표로 받으세요.',
      body: '<div class="notice-shots">' +
        noticeCapture('notebook-chat.webp', 'Gemini Notebook 채팅 입력창 위치가 표시된 화면', '노안중 기존 촬영 · 다른 문서를 사용한 입력창 위치 예시') +
        '<div class="notice-prompt"><button type="button" class="action" data-notice-copy>요청문 복사</button><details><summary>요청문 보기</summary><pre id="notice-prompt" tabindex="0">' +
        noticePrompt + '</pre></details><p id="notice-copy-status" class="note" role="status"></p></div></div>'
    },
    {
      label: '원문 대조',
      title: '근거 번호를 눌러 원문 대조하기',
      text: '답 옆 인용 번호를 눌러 기한과 서식을 원문과 맞춰 보세요.',
      body: '<p class="notice-example-label">원문으로 대조한 연습 예시</p><div class="tw notice-table" tabindex="0" role="region" aria-label="연습 공문 정리표">' +
        '<table><thead><tr><th scope="col">할 일</th><th scope="col">기한</th><th scope="col">방법·서식</th><th scope="col">원문 근거</th></tr></thead><tbody>' +
        noticeFacts.map((row, index) => '<tr><th scope="row">' + row.task + '</th><td>' + row.deadline + '</td><td>' + row.method +
          '</td><td><button type="button" class="notice-cite" data-cite="' + index + '" aria-pressed="false" aria-controls="notice-evidence">' +
          row.cite + '</button></td></tr>').join('') + '</tbody></table></div>' +
        '<div class="notice-evidence" id="notice-evidence" aria-live="polite"><p>근거 버튼을 누르면 여기에 원문이 나옵니다.</p></div>' +
        '<p class="note">행사일은 2월 19일입니다. 회신과 신청서 제출은 그 전에 끝냅니다.</p>'
    }
  ];
}

function renderNoticeGuide() {
  return '<section class="notice-guide" id="notice-guide" aria-labelledby="notice-guide-title">' +
    '<h2 class="sr-only" id="notice-guide-title">공문 따라 하기</h2>' +
    '<div class="notice-paths" role="group" aria-label="서비스 선택">' +
    Object.entries(noticePaths).map(([key, path]) => '<button type="button" data-notice-path="' + key +
      '" aria-pressed="false"><strong>' + path.label + '</strong><small>' + path.access + '</small></button>').join('') +
    '</div><div class="notice-guide-work"></div></section>' +
    '<details class="notice-refs"><summary>참고 영상과 원본 안내서</summary>' +
    '<div class="notice-ref-grid">' + noticeReferences.map((item) =>
      '<a href="' + item.url + '" target="_blank" rel="noopener"><small>' + item.type + '</small><strong>' + item.title +
      ' ↗</strong><span>' + item.detail + '</span></a>').join('') + '</div>' +
    '<p><a class="path-text-link" href="https://support.google.com/gemininotebook/answer/16215270?hl=ko" target="_blank" rel="noopener">Google 공식 PDF 추가 방법 ↗</a>' +
    ' · <a class="path-text-link" href="https://support.google.com/gemininotebook/answer/16179559?hl=ko" target="_blank" rel="noopener">Google 공식 인용 확인 방법 ↗</a></p></details>';
}

function setupNoticeGuide(pathId = 'iamodu', stepIndex = 0) {
  const guide = document.querySelector('#notice-guide');
  let currentPath = pathId;
  let currentStep = stepIndex;
  if (!Object.hasOwn(noticePaths, currentPath)) currentPath = 'iamodu';

  function draw(focusStep = false) {
    const path = noticePaths[currentPath];
    const steps = noticeSteps(path);
    const step = steps[currentStep];
    for (const button of guide.querySelectorAll('[data-notice-path]')) {
      button.setAttribute('aria-pressed', String(button.dataset.noticePath === currentPath));
    }
    guide.querySelector('.notice-guide-work').innerHTML =
      '<nav class="notice-steps" aria-label="공문 실습 순서">' + steps.map((item, index) =>
        '<button type="button" data-notice-step="' + index + '"' + (index === currentStep ? ' aria-current="step"' : '') +
        '><span>' + (index + 1) + '</span>' + item.label + '</button>').join('') +
      '</nav><div class="notice-step-panel"><div class="notice-step-copy"><h3>' + step.title + '</h3><p>' + step.text + '</p>' +
      (currentStep === 0 ? '<div class="notice-step-links"><a class="path-text-link" href="' + path.link + '" target="_blank" rel="noopener">' +
        (currentPath === 'iamodu' ? '아이모두 열기' : 'NotebookLM 열기') + ' ↗</a><a class="path-text-link" href="' +
        noticePracticePdf + '" target="_blank" rel="noopener">연습 공문 PDF ↗</a></div>' : '') +
      '</div><div class="notice-step-actions">' +
      (currentStep > 0 ? '<button type="button" class="action" data-step-change="' + (currentStep - 1) + '">← 이전</button>' : '') +
      (currentStep < steps.length - 1 ? '<button type="button" class="action primary" data-step-change="' + (currentStep + 1) +
        '">' + steps[currentStep + 1].label + ' →</button>' : '') + '</div>' + step.body + '</div>';
    if (focusStep) guide.querySelector('[aria-current="step"]').focus({ preventScroll: true });
  }

  guide.addEventListener('click', (event) => {
    const path = event.target.closest('[data-notice-path]');
    const step = event.target.closest('[data-notice-step], [data-step-change]');
    const cite = event.target.closest('[data-cite]');
    if (path) {
      currentPath = path.dataset.noticePath;
      draw();
    } else if (step) {
      currentStep = Number(step.dataset.noticeStep ?? step.dataset.stepChange);
      draw(true);
      if (step.hasAttribute('data-step-change')) guide.querySelector('.notice-steps').scrollIntoView({ block: 'nearest' });
    } else if (cite) {
      const row = noticeFacts[Number(cite.dataset.cite)];
      for (const button of guide.querySelectorAll('[data-cite]')) {
        button.setAttribute('aria-pressed', String(button === cite));
      }
      guide.querySelector('#notice-evidence').innerHTML = '<strong>' + row.cite +
        '</strong><blockquote>' + row.quote + '</blockquote>' +
        (row.page === 2 ? noticeCapture('source-pdf.png', '연습 공문 붙임 2쪽에서 신청서 제출 기한과 서식을 확인하는 화면', '연습 공문 PDF · 붙임 2쪽') : '') +
        '<a href="' + noticePracticePdf + '#page=' + row.page +
        '" target="_blank" rel="noopener" class="path-text-link">PDF 해당 쪽 열기 ↗</a>';
    } else if (event.target.closest('[data-notice-copy]')) {
      copyPrompt('#notice-prompt', '#notice-copy-status', guide.querySelector('.notice-prompt details'));
    }
  });
  draw();
}
