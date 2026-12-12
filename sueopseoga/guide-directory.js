'use strict';

// 외부 자료는 원문 안내를 연결합니다. 학교 실습은 개인정보 없는 예시로 진행합니다.
const outsideWorkGuides = {
  notice: [
    { by: '해누리중 교사 · 공개 연수', title: '공문 한 장에서 시작하는 AI 업무 자동화', use: '업무와 결과물 종류를 골라 지침문 만들기', url: 'https://scienceisjo.github.io/growing-teachers/ai-work/' },
    { by: '해누리중 교사 · 공개 실습', title: 'Notion과 NotebookLM으로 업무 정리하기', use: '공문 PDF에서 질문하고 근거 확인하기', url: 'https://scienceisjo.github.io/growing-teachers/notion-notebooklm/' }
  ],
  letter: [
    { by: '서울시육아종합지원센터 · 보육 예시', title: 'AI로 안내문과 행정 문서 작성하기', use: '보육기관의 가정 안내와 검토 방법 참고', url: 'https://seoulsccai.com/chapter5' },
    { by: '문수네집 · 교사 제작 안내', title: '가정통신문 메이커 사용법', use: '입력 항목과 제목·인사말·회신서가 들어간 결과 확인', url: 'https://ssam.teacherville.co.kr/moonsunezip/contents/28731.edu' },
    { by: '부산광역시교육청 · 강좌 소개', title: '학교 업무 자동화 연수', use: 'PenGPT로 공문을 가정통신문으로 바꾸는 과정 확인', url: 'https://dandi.pen.go.kr/courses/course-v1%3ADANDI%2BDANDI30332x%2B2026_Y1/about' }
  ],
  meeting: [
    { by: '인천광역시교육청 · 공개 PDF', title: '생성형 AI 학교행정 업무 활용 안내서', use: '행정실 업무에 AI를 쓰는 예시 참고', url: 'https://www.ice.go.kr/ice/na/ntt/selectNttInfo.do?mi=10969&nttSn=3339686' },
    { by: '네이버 · 공식 도움말', title: '클로바노트에서 회의 기록 내려받기', use: '음성 기록, 요약과 메모 다운로드 확인', url: 'https://help.naver.com/service/24269/contents/12831?lang=ko&osType=MOBILE' }
  ],
  review: [
    { by: '서울시육아종합지원센터 · 보육 예시', title: 'AI로 다듬은 행정 문서에서 확인할 것', use: '일정·담당·승인 등 검토 기준 참고', url: 'https://seoulsccai.com/chapter5' },
    { by: 'Anthropic · 한국어 공식 도움말', title: 'Claude에 파일 올리기', use: 'PDF·DOCX를 첨부하기 전에 지원 조건 확인', url: 'https://support.claude.com/ko/articles/8241126-claude%EC%97%90-%ED%8C%8C%EC%9D%BC-%EC%97%85%EB%A1%9C%EB%93%9C' }
  ]
};

const learnTracks = [
  { id: 'chat', title: '웹에서 바로 쓰기', level: '처음 쓰는 분', result: '공문 정리표, 안내문, 회의록 초안', task: '#work', label: '학교 업무 예시',
    entries: [
      { name: 'ChatGPT', where: '브라우저 · ChatGPT 계정 및 요금제별 한도 확인', first: '가상 행사 정보로 가정통신문 초안을 받아보세요.', url: 'https://help.openai.com/ko-kr/articles/8555545-uploading-files-and-audio-to-chatgpt', steps: ["새 대화를 열고 확정된 행사명·일시·장소·회신 방법만 적습니다.", "학부모 안내문 형식으로 써달라고 요청하고, 빈 항목은 [확인 필요]로 남겨 달라고 합니다.", "받은 글의 날짜와 연락 경로를 확인한 뒤 학교 한글 양식에 옮깁니다."] },
      { name: 'Claude', where: '브라우저 · Claude 계정', first: '개인정보가 없는 PDF나 DOCX를 올리고 검토 위치를 물어보세요.', url: 'https://support.claude.com/ko/articles/8241126-claude%EC%97%90-%ED%8C%8C%EC%9D%BC-%EC%97%85%EB%A1%9C%EB%93%9C', steps: ["새 대화의 더하기 버튼에서 파일을 추가합니다. PDF·DOCX를 지원하는지 공식 문서에서 확인하세요.", "고칠 위치·이유·누락 항목을 표로 요청합니다.", "표를 원문과 대조한 뒤 필요한 수정만 문서에 직접 반영합니다."] },
      { name: 'NotebookLM', where: '브라우저 · Google 계정, 학교 계정은 관리자 설정에 따름', first: '공문을 넣고 제출할 일과 기한을 원문 인용과 함께 확인하세요.', url: 'https://support.google.com/gemininotebook/answer/16215270?hl=ko', steps: ["새 노트북을 열어 공개 공문과 붙임을 자료로 추가합니다.", "“제출할 것, 기한, 제출 방법을 근거와 함께 표로 알려줘”라고 묻습니다.", "표의 인용을 눌러 원문에서 제출일과 행사일을 구분합니다."] }
    ] },
  { id: 'repeat', title: '반복 업무 맡기기', level: '설정부터 해보고 싶은 분', result: '공문 정리 기준과 학교 양식을 저장해 다음에 다시 쓰기', task: '#task/notice?make=1', label: '공문으로 연습',
    entries: [
      { name: 'ChatGPT 프로젝트', where: '브라우저·앱 · 로그인, 계정별 기능과 한도 확인', first: '공문 전용 프로젝트에 결과 표 열과 확인 기준을 지침으로 저장하세요.', url: 'https://help.openai.com/ko-kr/articles/10169521-projects-in-chatgpt', steps: ["사이드바에서 새 프로젝트를 만듭니다.", "프로젝트 지침에 매번 지킬 표의 열과 “원문에 없으면 확인 필요”라는 기준을 저장합니다.", "새 대화 두 개에서 서로 다른 가상 공문을 넣고 표의 열이 같은지 확인합니다."] },
      { name: 'Claude 프로젝트', where: '브라우저·앱 · 계정 및 플랜에 따라 제공 기능 확인', first: '문서 검토 기준과 가상 예시 파일을 프로젝트에 넣어 다음 문서에도 쓰세요.', url: 'https://support.claude.com/ko/articles/9517075', steps: ["사용할 수 있는 계정에서 새 프로젝트를 엽니다.", "개인정보 없는 문서 예시와 검토 기준을 추가합니다.", "같은 프로젝트에서 가상 문서로 두 번 시험하고 검토 위치와 형식을 확인합니다."] },
      { name: 'Claude Cowork', where: '웹·앱 · 유료 플랜, 로컬 파일 작업은 데스크톱 환경 확인', first: '가상 파일만 든 폴더에서 여러 회의 메모를 정리해 달라고 요청하세요.', url: 'https://support.claude.com/ko/articles/13345190-get-started-with-claude-cowork', steps: ["파일로 연습할 때 Claude 데스크톱에서 가상 메모만 있는 연습 폴더를 고릅니다.", "결정 사항과 다음 할 일을 나누어 새 문서로 저장해 달라고 요청합니다.", "작업 범위와 제안을 확인하고, 결과 문서를 열어 담당·기한을 대조합니다."] }
    ] },
  { id: 'make', title: '앱·자동화 만들기', level: '파일이나 코드를 다루는 분', result: '수업용 퀴즈, 회신 집계 도구, 정해진 양식으로 저장하는 프로그램', task: '#library/maker', label: '만드는 도구 모음',
    entries: [
      { name: 'Codex 데스크톱', where: '데스크톱 앱 · 작업 폴더와 사용 가능한 계정 필요', first: '빈 폴더를 열고 가상 문항 3개가 있는 HTML 퀴즈를 만들어 브라우저에서 확인하세요.', url: 'https://learn.chatgpt.com/docs/quickstart', steps: ["공식 시작 문서에서 앱 설치와 로그인을 마친 뒤 빈 연습 폴더를 엽니다.", "“가상 과학 문제 3개를 풀고 점수를 보여 주는 index.html 하나를 만들어줘”라고 요청합니다.", "브라우저에서 세 문항을 직접 풀고 휴대폰 폭에서도 버튼이 눌리는지 확인합니다."] },
      { name: 'Claude Code', where: '터미널 · 설치, 사용 가능한 구독 또는 Console 계정', first: '연습 폴더에서 시작해 회신 CSV를 읽고 인원수를 세는 작은 프로그램을 만드세요.', url: 'https://code.claude.com/docs/ko/quickstart', steps: ["공식 빠른 시작에서 운영체제별 설치와 로그인 순서를 따릅니다.", "터미널에서 가상 회신 파일만 있는 폴더를 열고 제출·미제출 건수 집계 프로그램을 요청합니다.", "가상 자료의 상태를 바꿔 숫자가 함께 바뀌는지 확인한 뒤 결과 파일을 엽니다."] },
      { name: 'Codex CLI', where: '터미널 · 설치 및 인증, 작업 폴더 필요', first: '파일을 수정하고 테스트 명령을 실행할 때 명령어 환경에서 사용하세요.', url: 'https://learn.chatgpt.com/docs/codex/cli', steps: ["공식 문서의 설치·인증을 마친 뒤 터미널에서 연습 폴더를 엽니다.", "작은 웹 도구를 만들고 테스트 명령과 실행 방법을 함께 알려 달라고 합니다.", "바뀐 파일과 테스트 결과를 본 뒤 브라우저에서 실제 버튼을 눌러봅니다."] }
    ] }
];

function renderExternalGuides(key) {
  return '<details class="work-related"><summary>다른 선생님·기관의 가이드</summary><ul class="source-guide-list">' +
    outsideWorkGuides[key].map((item) =>
      '<li><a href="' + item.url + '" target="_blank" rel="noopener"><small>' + item.by + '</small><strong>' + item.title +
      ' <span aria-hidden="true">↗</span></strong><span>' + item.use + '</span></a></li>'
    ).join('') + '</ul></details>';
}

function renderLearningTracks() {
  document.querySelector('#learn-tracks').innerHTML = learnTracks.map((track) =>
    '<details class="learn-track" name="learning-path" data-track="' + track.id +
    '"><summary><strong>' + track.title + '<small>' + track.level + '</small></strong><span>' + track.result + '</span></summary><div class="learn-track-body">' +
    track.entries.map((entry) =>
      '<article><h3>' + entry.name + '</h3><p class="note">' + entry.where + '</p><p>' + entry.first +
      '</p><details class="learn-steps"><summary>따라 하기</summary><ol><li>' + entry.steps.join('</li><li>') +
      '</li></ol></details><a class="path-text-link" href="' + entry.url + '" target="_blank" rel="noopener">공식 문서 ↗<span class="sr-only"> ' + entry.name + '</span></a></article>'
    ).join('') + '<a class="action" href="' + track.task + '">' + track.label + ' →</a></div></details>'
  ).join('');
}

renderLearningTracks();
