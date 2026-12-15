'use strict';

const teacherTips = {
  'notice-proof': {
    task: '공문 읽기 · NotebookLM',
    title: '행사일과 제출 마감이 헷갈릴 때',
    takeaway: '정리표에서 근거 번호를 눌러 기한과 제출 서식을 원문에서 확인하세요.',
    detail: '연습 공문 한 장에 참가 회신(2월 5일 16:00), 신청서 제출(2월 12일 17:00), 행사일(2월 19일)이 함께 있어요. 일정표에 옮기기 전에 제출 행의 인용 번호를 눌러 붙임의 날짜와 제출 서식을 대조하세요.',
    check: '2월 12일 17:00과 서식 1 PDF가 정리표와 붙임에 모두 있으면 통과예요. 학교 내부 마감은 학교에서 정해 별도로 적으세요.',
    prompt: '우리 학교가 해야 할 일을 회신·제출·참석으로 나눠 표로 써 주세요. 각 행에 날짜와 시각, 제출 서식, 원문 인용을 붙여 주세요. 학교가 정할 기한은 [확인 필요]라고 써 주세요.',
    screen: 'assets/notice/direct-source-proof.jpg',
    caption: '연습 공문을 읽히고 인용을 눌러 연 붙임 화면',
    link: '#task/notice?path=direct&step=3',
    action: '같은 공문의 원문 대조 단계 열기',
    source: ['Google 공식 · 인용 확인 방법', 'https://support.google.com/gemininotebook/answer/16179559?hl=ko'],
    keywords: '공문 마감 제출 근거 인용 서식 노트북 엘엠 NotebookLM'
  },
  'review-again': {
    task: '문서 검토 · 아이모두 JneGPT',
    title: '본문과 표의 날짜가 다를 때',
    takeaway: '완성 문서를 다시 써 달라고 하기 전에, 날짜나 준비물이 다른 곳을 따로 찾아 달라고 하세요.',
    detail: '가상 통신문 테스트에서는 첫 답변이 심어 둔 오류 6개 중 5개를 찾았어요. 예시 화면에는 본문의 10월 15일과 행사 개요의 10월 16일이 함께 잡혔어요. 배부 직전에는 일정·준비물·회신을 따로 짚어 한 번 더 확인하세요.',
    check: 'AI가 지목한 두 곳을 원문에서 직접 찾고, 어느 값이 맞는지는 학교에서 확정한 일정으로 판단하세요.',
    prompt: '아까 찾은 항목은 빼고, 날짜·시간·장소·준비물·회신이 문서 앞뒤에서 다른 곳을 다시 찾아줘. 위치와 두 곳의 문구만 표로 알려줘. 원문을 다시 쓰지는 마.',
    screen: '../assets/guide/01b-4.png',
    caption: 'JneGPT가 가상 통신문의 날짜 불일치를 찾은 실제 결과표',
    link: '#task/review',
    action: '문서 올리기와 검토 요청 순서 보기',
    keywords: '오타 문서 검토 맞춤법 다시 빠진 내용 가정통신문 JneGPT'
  },
  'student-link': {
    task: '웹 퀴즈 · Claude',
    title: '내 PC에서는 되는데 학생 링크가 막힐 때',
    takeaway: '교사 계정이 없는 창에서 링크를 열고, 틀린 답도 하나 넣어 채점까지 눌러 보세요.',
    detail: '공유 메뉴에서 학생에게 보낼 링크를 복사하세요. 외부 공유가 막히면 HTML을 받아 학교에서 허용한 웹 공간에 올리거나, 브라우저에서 파일을 열어 실습하세요.',
    check: '로그인 요청 없이 열리고, 오답은 오답으로 표시되며, ‘다시 풀기’로 선택이 지워지면 배포할 수 있어요. 예시 퀴즈의 점수는 학생 화면에 표시되며 교사에게 전송되지 않아요.',
    screen: 'assets/practice/screens/claude-guest-score.jpg',
    caption: '로그인 없이 연 과학 퀴즈에서 5문항을 채점한 화면',
    link: '#practice/coding',
    action: '학생용 링크와 HTML 파일 열기',
    source: ['Claude 공식 · 공유 대상과 요금제', 'https://support.claude.com/en/articles/9547008-share-artifacts'],
    keywords: '학생용 로그인 퀴즈 링크 공개 공유 채점 HTML 클로드 Claude'
  },
  'form-share': {
    task: '신청서·설문 · 구글폼',
    title: '설문 링크에서 로그인을 요구할 때',
    takeaway: '게시 대상과 응답 횟수 제한부터 보고, 보낼 링크로 시험 응답을 한 건 넣어 보세요.',
    detail: '로그인 없이 받기로 한 설문이라면 게시 대상을 먼저 보세요. 학교가 공개 응답을 허용할 때 응답자 범위를 맞추고, 응답 횟수 1회 제한·이메일 확인·파일 업로드 질문을 점검하세요.',
    check: '보낼 응답자 링크를 로그인하지 않은 창에 붙여넣고, 시험 답변 한 건이 교사의 응답 탭에 들어왔는지 확인하세요.',
    video: ['6:46 게시와 응답자 링크 장면', 'https://www.youtube.com/watch?v=hpGZZPFp6OM&t=406s'],
    caption: 'KEduInnovator 공개 영상 · 실제 구글폼 게시 화면',
    link: '#practice/google-forms',
    action: '설문 공유와 응답표 설정 보기',
    source: ['Google 공식 · 게시 및 응답자 링크', 'https://support.google.com/docs/answer/2839588?hl=ko'],
    keywords: '설문 신청서 구글폼 Google Forms 응답 링크 로그인 제출 이메일 익명'
  }
};

function teacherTipList() {
  return '<ul class="tip-list">' + Object.entries(teacherTips).map(([id, tip]) =>
    '<li><a href="#tips/' + id + '"><span class="tip-list-task">' + tip.task + '</span><strong>' + tip.title +
    '</strong><span class="tip-list-takeaway">' + tip.takeaway + '</span><span class="tip-list-arrow" aria-hidden="true">→</span></a></li>'
  ).join('') + '</ul>';
}

document.querySelector('#home-tips-list').innerHTML = teacherTipList();

function renderTeacherTips(id) {
  const page = document.querySelector('#tips');
  const tip = Object.hasOwn(teacherTips, id) && teacherTips[id];
  if (!tip) {
    page.innerHTML = '<a class="back" href="#home">‹ 홈으로</a><header class="pagehead"><h1>막히는 순간의 실전 팁</h1>' +
      '<p>지금 겪고 있는 상황을 고르면 실제 화면과 해결 순서를 볼 수 있어요.</p></header>' + teacherTipList();
    return;
  }
  const evidence = tip.screen
    ? '<a href="' + tip.screen + '" target="_blank" rel="noopener" aria-label="' + tip.caption +
      ' 크게 보기"><img src="' + tip.screen + '" alt="' + tip.caption + '"></a>'
    : '<a class="action" href="' + tip.video[1] + '" target="_blank" rel="noopener"><span aria-hidden="true">▶</span> ' +
      tip.video[0] + ' ↗</a>';
  const copy = tip.prompt
    ? '<div class="tip-prompt"><details><summary>바로 쓸 요청문 보기</summary><pre id="tip-prompt">' + tip.prompt +
      '</pre></details><button class="action" type="button" id="copy-tip-prompt">요청문 복사</button>' +
      '<p class="note" id="tip-copy-status" role="status"></p></div>' : '';
  page.innerHTML = '<a class="back" href="#tips">‹ 실전 팁 목록</a><header class="pagehead"><p class="kicker">' + tip.task +
    '</p><h1>' + tip.title + '</h1><p>' + tip.takeaway + '</p></header><div class="tip-detail">' +
    '<figure class="tip-evidence">' + evidence + '<figcaption>' + tip.caption + (tip.screen ? ' · 눌러서 확대' : '') + '</figcaption></figure>' +
    '<div class="tip-instructions"><h2>이렇게 해보세요</h2><p>' + tip.detail + '</p><h2>마지막으로 확인</h2><p>' + tip.check + '</p>' + copy +
    '<div class="path-actions"><a class="action primary" href="' + tip.link + '">' + tip.action + ' →</a>' +
    (tip.source ? '<a class="path-text-link" href="' + tip.source[1] + '" target="_blank" rel="noopener">' + tip.source[0] + ' ↗</a>' : '') +
    '</div></div></div>';
}

document.querySelector('#tips').addEventListener('click', (event) => {
  if (event.target.closest('#copy-tip-prompt')) {
    const prompt = document.querySelector('#tip-prompt');
    copyPrompt('#tip-prompt', '#tip-copy-status', prompt.closest('details'));
  }
});
