'use strict';

const noticePracticePdf = 'assets/notice/practice-notice.pdf';
const noticePrompt = '올린 공문 본문과 붙임만 사용해, 우리 학교가 해야 할 일을 [할 일 | 기한 | 방법·서식 | 원문 근거] 표로 정리해 주세요. 날짜와 시각은 원문 그대로 쓰고, 행사일과 제출 기한은 따로 표시해 주세요. 학교에서 정할 일과 원문에 없는 내용에는 [확인 필요]라고 써 주세요. 각 행에 근거가 되는 본문 또는 붙임의 인용을 붙여 주세요.';

const noticePaths = {
  iamodu: {
    label: '아이모두에서 시작', access: '전남 교원 포털', link: 'https://ai.jne.kr/',
    start: '아이모두에 로그인한 뒤 도구모음의 [Notebook]을 누르세요. 열린 Google 화면에서 사용할 계정을 확인하고 [새 노트북]을 선택하세요.',
    entry: ['iamodu-notebook.jpg', '아이모두 도구모음의 Notebook 타일', '아이모두에서 이 타일을 누르면 Google NotebookLM이 열립니다.'],
    table: ['iamodu-table.jpg', '아이모두에서 연 NotebookLM의 신청서 제출 행에 2월 12일 17시, 서식 1, 인용 번호가 표시된 표', '아이모두에서 시작해 받은 신청서 제출 행입니다.'],
    proof: ['iamodu-source-proof.jpg', '아이모두에서 연 NotebookLM의 붙임 원문에 2월 12일 17시와 서식 1이 표시된 화면', '신청서 행의 인용을 눌러 붙임에서 기한과 서식을 확인했습니다.']
  },
  direct: {
    label: 'NotebookLM', access: 'Google로 바로 접속', link: 'https://notebooklm.google.com/',
    start: 'NotebookLM에 Google 계정으로 들어가 [새 노트북]을 누르세요. 화면 상단에 Gemini Notebook으로 표시될 수 있습니다.',
    table: ['direct-table.jpg', 'NotebookLM 결과표에서 참가 여부 회신은 2월 5일 16시, 신청서 제출은 2월 12일 17시로 표시된 화면', '바로 접속해서 받은 표에서 회신과 제출 기한이 나뉘어 있습니다.'],
    proof: ['direct-source-proof.jpg', 'NotebookLM의 붙임 원문에 참가 신청서 제출 시각과 제출 서식이 표시된 화면', '표의 인용에서 열린 원문에서 신청서 기한과 서식을 확인했습니다.']
  }
};

const noticeFacts = [
  { task: '참가 여부 회신', deadline: '2월 5일 16:00', method: '연습용 온라인 회신', cite: '본문 1쪽 · 2항', quote: '참가 여부 회신은 2027년 2월 5일(금) 16:00까지입니다. 회신 방법은 붙임 1을 따릅니다.', page: 1 },
  { task: '참가 신청서 제출', deadline: '2월 12일 17:00', method: '서식 1 PDF', cite: '붙임 2쪽 · 2항', quote: '참가 신청서는 2027년 2월 12일(금) 17:00까지 제출합니다.', page: 2 },
  { task: '교내 담당 정하기', deadline: '확인 필요', method: '학교에서 결정', cite: '본문 1쪽 · 3항', quote: '접수와 회신을 맡을 교내 담당 부서는 학교에서 정합니다.', page: 1 }
];

const noticeReferences = [
  { type: '유튜브 · 교사 시연', title: 'NotebookLM 실전 가이드', detail: '테크권 · 교통안전 공문 분석 사례', url: 'https://www.youtube.com/watch?v=iJTGX69fIo8' },
  { type: '교사 공개 실습', title: '공문 한 장에서 시작하는 AI 업무 자동화', detail: '해누리중 교사 · 업무와 기한을 근거 문장과 함께 정리', url: 'https://scienceisjo.github.io/growing-teachers/ai-work/' },
  { type: '교사 공개 가이드', title: '제미나이 노트북으로 줄이는 학교 업무', detail: '초인쌤 · 근거 번호로 원문 문맥 확인', url: 'https://xn--xx4b52fb1f.com/gemini-notebook/' }
];

function noticeCapture(file, alt, caption) {
  return '<figure class="notice-capture"><a href="assets/notice/' + file + '" target="_blank" rel="noopener" aria-label="' + alt +
    ' 크게 보기"><img src="assets/notice/' + file + '" alt="' + alt + '"></a><figcaption>' + caption + '</figcaption></figure>';
}

function noticeSteps(path) {
  return [
    {
      label: '열고 올리기',
      title: '공문과 붙임 올리기',
      text: path.start + ' [소스 추가] 또는 [출처 추가]에서 [파일 업로드]를 골라 내려받은 PDF를 올리세요. 이 연습 파일에는 본문과 붙임이 함께 들어 있습니다.',
      body: (path.entry ? '<div class="notice-entry">' + noticeCapture(...path.entry) + '</div>' : '') +
        '<div class="notice-shots">' +
        noticeCapture('notebook-source-picker.jpg', 'NotebookLM 소스 추가 창의 파일 업로드와 웹사이트 버튼', '내려받은 파일은 [파일 업로드], 이 연습 PDF의 주소를 붙이려면 [웹사이트]를 누르세요.') +
        noticeCapture('notebook-pdf-url.jpg', 'NotebookLM 웹사이트 입력란에 연습 공문 PDF 주소를 붙여넣은 화면', '이번 실습에서는 두 경로 모두 같은 공개 PDF 주소를 붙이고 [삽입]을 눌렀습니다.') + '</div>' +
        '<div class="notice-prompt notice-url"><button type="button" class="action" data-notice-copy="url">연습 PDF 주소 복사</button><details><summary>PDF 주소 보기</summary><pre id="notice-url" tabindex="0">' +
        'https://zln02.github.io/noan-ai/sueopseoga/' + noticePracticePdf + '</pre></details><p id="notice-url-status" class="note" role="status"></p></div>'
    },
    {
      label: '표로 받기',
      title: '할 일과 기한을 표로 받기',
      text: '소스 목록에 PDF가 표시되고 체크됐는지 확인하세요. 채팅창에 아래 요청문을 붙이고 [제출]을 누르면 표가 나옵니다.',
      body: '<div class="notice-shots notice-output">' +
        '<div class="notice-prompt"><button type="button" class="action" data-notice-copy="prompt">요청문 복사</button><details><summary>요청문 보기</summary><pre id="notice-prompt" tabindex="0">' +
        noticePrompt + '</pre></details><p id="notice-copy-status" class="note" role="status"></p>' +
        '<p class="note">PDF를 넣었는데 다시 선택하라는 답이 나오면, 소스의 체크 표시와 자료 읽기가 끝났는지 확인한 뒤 같은 요청문을 한 번 더 보내세요.</p></div>' +
        noticeCapture(...path.table) + '</div>'
    },
    {
      label: '원문 대조',
      title: '근거 번호를 눌러 원문 대조하기',
      text: '참가 신청서 제출 행에서 원문 근거 옆 숫자를 누르세요. 첫 인용에 본문이 먼저 열리면 붙임 인용을 누르거나 원문에서 ‘2. 신청서 제출’을 찾으세요.',
      body: '<div class="notice-shots notice-proof">' +
        '<div><p class="notice-example-label">이 세 가지가 맞는지 확인하세요</p><ul><li>참가 여부 회신은 <strong>2월 5일 16:00</strong></li>' +
        '<li>신청서는 <strong>2월 12일 17:00</strong>까지 서식 1 PDF로 제출</li><li>행사는 <strong>2월 19일 14:00~16:00</strong></li></ul>' +
        '<p class="note">교내 담당 부서와 학교 자체 회신일은 학교에서 정합니다.</p></div>' +
        noticeCapture(...path.proof) + '</div>' +
        '<details class="notice-transcript"><summary>대조표와 원문 PDF에서 직접 확인하기</summary><div class="tw notice-table" tabindex="0" role="region" aria-label="연습 공문 정리표">' +
        '<table><thead><tr><th scope="col">할 일</th><th scope="col">기한</th><th scope="col">방법·서식</th><th scope="col">원문 근거</th></tr></thead><tbody>' +
        noticeFacts.map((row, index) => '<tr><th scope="row">' + row.task + '</th><td>' + row.deadline + '</td><td>' + row.method +
          '</td><td><button type="button" class="notice-cite" data-cite="' + index + '" aria-pressed="false" aria-controls="notice-evidence">' +
          row.cite + '</button></td></tr>').join('') + '</tbody></table></div>' +
        '<div class="notice-evidence" id="notice-evidence" aria-live="polite"><p>근거 버튼을 누르면 여기에 원문이 나옵니다.</p></div></details>'
    }
  ];
}

function renderNoticeGuide() {
  return '<section class="notice-guide" id="notice-guide" aria-labelledby="notice-guide-title">' +
    '<h2 class="sr-only" id="notice-guide-title">공문 따라 하기</h2>' +
    '<p class="notice-provenance">아이모두의 [Notebook]도 Google NotebookLM으로 연결됩니다.</p>' +
    '<div class="notice-paths" role="group" aria-label="서비스 선택">' +
    Object.entries(noticePaths).map(([key, path]) => '<button type="button" data-notice-path="' + key +
      '" aria-pressed="false"><strong>' + path.label + '</strong><small>' + path.access + '</small></button>').join('') +
    '</div><div class="notice-guide-work"></div><p class="notice-verified">가상 공문으로 실습 · <time datetime="2026-12-14">2026.12.14</time></p></section>' +
    '<div class="source-demo"><p class="source-demo-credit">교육놀이터 · 한국어</p>' +
    '<p class="source-demo-title">PDF 추가와 원문 근거 확인</p><div class="path-actions">' +
    '<a class="action" href="https://www.youtube.com/watch?v=kGbfe2O4_3g&amp;t=79s" target="_blank" rel="noopener">1:19 소스 추가 장면 ↗</a>' +
    '<a class="path-text-link" href="https://www.youtube.com/watch?v=kGbfe2O4_3g&amp;t=567s" target="_blank" rel="noopener">9:27 출처 확인 장면 ↗</a>' +
    '<a class="path-text-link" href="../training/s1.html#11" target="_blank" rel="noopener">노안중 연수 · JneGPT 공문 읽기 시연 ↗</a></div></div>' +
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
        noticePracticePdf + '" download>연습 공문 PDF 받기 ↓</a></div>' : '') +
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
    } else {
      const copy = event.target.closest('[data-notice-copy]');
      if (copy?.dataset.noticeCopy === 'url') {
        copyPrompt('#notice-url', '#notice-url-status', copy.parentElement.querySelector('details'));
      } else if (copy) {
        copyPrompt('#notice-prompt', '#notice-copy-status', copy.parentElement.querySelector('details'));
      }
    }
  });
  draw();
}
