'use strict';

const workToolGroups = {
  notice: { label: '공문', title: '공문 읽기·쓰기' },
  letter: { label: '가정통신문', title: '가정통신문 쓰기·회신 받기' },
  meeting: { label: '회의록', title: '회의록 정리·서식 만들기' },
  review: { label: '문서 검토', title: '문서 검토와 수정' }
};

const teacherWorkTools = [
  {
    id: 'teacher-notice-assistant', group: 'notice', title: '공문 업무비서 지침문 빌더',
    author: '조승재 선생님 · 해누리중', type: '교사 제작 웹 도구',
    description: '내 담당 업무와 받고 싶은 결과물을 고르면, AI 업무비서에 넣을 지침문을 준비할 수 있습니다.',
    access: '빌더·연수 자료 공개. AI에 실행할 때는 사용하는 서비스 계정 필요.',
    url: 'https://scienceisjo.github.io/growing-teachers/ai-work/', action: '공문 업무비서 빌더 열기',
    context: '원본 페이지에서 ‘빌더’ 또는 ‘프롬프트 만들기’를 찾아보세요.',
    output: '공문 업무비서 지침문', rows: [['입력', '개인정보 없는 공문과 담당 업무'], ['정리', '할 일 · 제출기한 · 제출 방법 · 근거'], ['확인', '교내 회신 기한은 확인 필요']],
    ai: 'chatgpt',
    steps: ['가상 공문 하나와 담당 업무를 준비합니다.', 'ChatGPT 새 대화에 아래 요청문과 가상 공문을 넣습니다. 반복 업무라면 요청문을 별도 문서에 저장합니다.', '표의 제출기한과 방법을 공문 원문과 맞춰 보고, 빠진 붙임이 있으면 그 사실을 표시합니다.'],
    prompt: '너는 학교 공문을 읽는 업무비서야. 아래 공문에서 내가 해야 할 일을 뽑아 [할 일 | 제출기한 | 제출 방법 | 근거 문장] 표로 써줘. 원문 날짜를 그대로 쓰고 빠진 정보는 확인 필요로 남겨. 전송하거나 일정을 등록하지 말고 표만 보여줘.\n\n[가상 공문 붙여넣기]'
  },
  {
    id: 'google-notebook-notice', group: 'notice', title: 'Gemini Notebook으로 공문 읽기',
    author: 'Google', type: '공식 웹 서비스',
    description: '여러 쪽의 공문 PDF에서 할 일과 기한을 뽑고, 근거가 된 원문을 다시 엽니다.',
    access: 'Google 계정 필요. 학교 계정은 관리자 설정에 따라 이용 가능 여부가 달라질 수 있습니다.',
    url: 'https://notebooklm.google.com/', action: 'Gemini Notebook 열기',
    source: 'https://support.google.com/gemininotebook/answer/16164461?hl=ko', sourceLabel: 'Google 공식 사용법',
    output: '제출 항목과 원문 근거', rows: [['할 일', '독서 행사 참가 계획서 제출'], ['기한', '11월 13일까지'], ['근거', '붙임 1 제출 안내']],
    ai: 'notebook',
    steps: ['공개 예시 PDF를 새 노트북의 자료로 추가합니다. 붙임이 필요하면 함께 추가합니다.', '아래 요청문을 입력해 표를 받습니다.', '근거를 눌러 제출기한이 행사일과 섞이지 않았는지 확인한 다음 학교 업무표에 옮깁니다.'],
    prompt: '올린 공문과 붙임을 읽고 우리 학교가 제출할 항목만 표로 정리해줘. 열은 [제출물 | 기한 | 방법 | 근거]로 해줘. 공문 본문과 붙임의 기한이 다르면 두 값을 다 적어줘.'
  },
  {
    id: 'moonsune-letter', group: 'letter', title: '가정통신문 메이커',
    author: '문수네집 · 초등교사', type: '교사 제작 웹 앱',
    description: '제목과 주요 내용을 넣고 초안을 받아 말투를 비교하거나 문단을 고칩니다.',
    access: '제작자 사이트에서 제공. 비밀번호 안내는 원문에서 확인.',
    url: 'https://moonsunezip.com/', action: '문수네집에서 메이커 열기',
    source: 'https://ssam.teacherville.co.kr/moonsunezip/contents/28731.edu', sourceLabel: '제작자 사용 안내',
    context: '제작자 사이트의 ‘업무효율&행정’에서 ‘가정통신문 메이커’를 선택하세요.',
    output: '한글에 옮길 안내문 초안', rows: [['제목', '독서 체험 주간 안내'], ['본문', '대상 · 일시 · 장소 · 준비물'], ['회신', '방법과 기한을 마지막에 표시']],
    ai: 'claude',
    steps: ['확정된 행사명, 일시, 장소, 대상, 회신 기한을 메모합니다.', 'Claude에 요청문을 넣어 표준·간결 두 버전의 안내문을 받습니다.', '차이가 나는 문단을 고르고, 날짜와 연락 경로를 확인한 뒤 학교 양식에 붙여 넣습니다.'],
    prompt: '아래 행사 정보를 바탕으로 학부모 가정통신문을 표준형과 간결형 두 가지로 써줘. 제목, 행사 안내, 준비물, 회신 방법 순서로 써. 자료에 없는 항목은 [확인 필요]라고 표시해줘.\n\n[확정된 행사 정보 붙여넣기]'
  },
  {
    id: 'kimju-letter-replies', group: 'letter', title: '가정통신문 및 서류제출 · 중등',
    author: '김주현 선생님 · kimju.zip', type: '교사 제작 구글 시트 앱',
    description: '통신문을 나눠 준 뒤 제출·미제출을 한 화면에서 확인하는 도구입니다.',
    access: '공개 원본. Google 계정으로 시트 사본 생성과 Apps Script 배포가 필요합니다.',
    url: 'https://docs.google.com/spreadsheets/d/17ZNXzv-99ZjQUMP5Oh993ojycZt4ZzfZ-d2t63rFH90/copy', action: '구글 시트 사본 열기',
    source: 'https://kimju.kr/', sourceLabel: '제작자 앱 소개',
    output: '회신 현황 확인표', rows: [['대상', '예시 학급 20건'], ['회신', '제출 17건 · 미제출 3건'], ['확인', '미제출 3건만 다시 안내']],
    ai: 'chatgpt',
    steps: ['가상 번호만 있는 테스트 시트를 만들고 제출 상태 열을 추가합니다.', 'ChatGPT에 아래 요청문을 넣어 집계 수식을 받습니다. 먼저 학교에서 쓰는 시트에 붙여넣습니다.', '제출 상태를 세 번 바꿔 숫자가 맞는지 확인합니다. 공유·자동 알림은 학교의 계정과 권한을 확인한 뒤 결정합니다.'],
    prompt: '구글 시트용 서류 회신표를 설계해줘. 열은 가상 번호, 제출 상태, 제출일이야. 제출·미제출 건수를 세는 COUNTIF 수식과 샘플 5행을 줘. 이름이나 연락처는 넣지 말고 메일 전송도 하지 마.'
  },
  {
    id: 'gbe-letter-editor', group: 'letter', title: '가정통신문 문장 다듬기',
    author: 'GBE-AI Lab · 경상북도교육청 인공지능연구소', type: '교육청 도구',
    description: '이미 쓴 안내문의 핵심을 살리고 문장과 회신 안내를 읽기 쉽게 고칩니다.',
    access: '소개 공개. 실행은 @gbe.kr 인증 계정 필요.',
    url: 'https://www.gbeai.net/apps/notice-editor', action: '교육청 도구 소개 열기',
    output: '다듬은 안내문', rows: [['핵심', '행사 장소와 집합 시각을 앞에 배치'], ['문장', '긴 문장을 두 문장으로 나눔'], ['회신', '응답 방법과 마감일을 한 줄에']],
    ai: 'claude',
    steps: ['공개 가능한 가상 통신문에서 핵심 사실과 기한을 표시합니다.', '아래 요청문을 Claude에 붙여넣어 개정문을 받습니다.', '원문과 개정문을 나란히 놓고 고유명사·숫자·회신 기한이 같은지 확인합니다.'],
    prompt: '다음 가정통신문을 읽기 쉽게 다듬어줘. 날짜·장소·금액·신청 방법은 그대로 두고 중요한 행동 안내를 앞에 배치해줘. 확인할 내용은 바꾸지 말고 마지막에 따로 표시해줘.\n\n[개인정보 없는 안내문 예시]'
  },
  {
    id: 'clova-minutes', group: 'meeting', title: '클로바노트 회의 기록',
    author: '네이버', type: '공식 웹 서비스',
    description: '녹음이 필요한 회의에서 음성을 글로 바꾼 뒤, 결정과 할 일을 다시 확인합니다.',
    access: '네이버 개인 계정 필요. 녹음 전 참석자 동의와 학교의 저장·업로드 기준을 확인하세요.',
    url: 'https://clovanote.naver.com/', action: '클로바노트 열기',
    source: 'https://help.naver.com/service/24269/contents/12810?lang=ko&osType=COMMONOS', sourceLabel: '네이버 공식 사용법',
    output: '회의 기록과 다음 할 일', rows: [['전사', '안건 순서대로 발언 확인'], ['결정', '전시 장소는 2층 복도'], ['후속', '행사 담당 · 목요일까지 도서 목록 공유']],
    ai: 'claude',
    steps: ['녹음이 필요하다면 동의를 받은 뒤 짧은 가상 음성으로 전사부터 확인합니다.', '개인정보 없는 예시 발언록을 AI 대화에 옮겨 아래 요청문으로 결정과 후속 조치를 나눕니다.', '원래 발언이나 메모와 대조하고, 결정되지 않은 일은 ‘미정’으로 둡니다.'],
    prompt: '아래 가상 회의 발언록을 안건, 결정 사항, 후속 작업으로 정리해줘. 후속 작업은 [할 일 | 담당 | 기한] 표로 쓰고, 정하지 않은 것은 미정으로 써줘. 논의 중인 제안을 결정으로 적지 마.\n\n[가상 발언록]'
  },
  {
    id: 'jeonbuk-committee', group: 'meeting', title: '학교운영위원회 서식 자동작성기',
    author: '전북특별자치도교육청 · 데이터 도구실', type: '교육청 배포용 프로그램',
    description: '안건과 회차 정보를 한 번 입력해 학운위 개최·회의록·결과 통지 서식을 한글 파일로 받습니다.',
    access: '공식 자료실 공개. Windows 설치 필요.',
    url: 'https://www.jbe.go.kr/board/view.jbe?boardId=BBS_0000649&dataSid=1165635&menuCd=DOM_000000106011002000&paging=ok&searchOperation=AND&startPage=1',
    action: '교육청 원본·내려받기 열기',
    output: '한글로 편집하는 회의 전·후 서식', rows: [['회의 전', '개최 공고 · 방청 안내 · 출석부'], ['회의 후', '결과 이송 · 회의록'], ['형식', 'HWPX · Windows 프로그램']],
    ai: 'chatgpt',
    steps: ['학교 승인 서식에 들어가는 항목 이름만 확인하고, 입력은 가상 안건으로 연습합니다.', '아래 요청문으로 회의록에 채울 항목표나 초안을 받습니다.', '공식 서식에 옮겨 한글에서 판본과 결재선을 확인합니다. 실제 위원 정보나 인사 안건은 외부 AI에 넣지 않습니다.'],
    prompt: '아래 가상 안건을 학교운영위원회 회의록용 [안건명 | 심의 요지 | 결정 사항 | 확인할 항목] 표로 정리해줘. 이름이나 결재선은 가상으로 지어내지 말고 빈칸으로 유지해.\n\n[가상 안건 입력]'
  },
  {
    id: 'edustar-minutes-sign', group: 'meeting', title: '회의록 온라인 서명',
    author: '교육스타 · 새물내 솔솔', type: '현장 제작 구글 시트 앱',
    description: '정리한 회의록을 참석자별로 확인받고, 서명과 확인 내역을 PDF로 보관하는 도구입니다.',
    access: 'Google 계정과 Apps Script 배포 필요. 공식 사용과 보관 규정은 학교에서 확인하세요.',
    url: 'https://gyo6star8i.github.io/sign/install/', action: '제작자 설치·사본 링크 열기',
    source: 'https://gyo6.pe.kr/113', sourceLabel: '제작자 사용 안내',
    output: '참석자 확인이 끝난 회의록', rows: [['입력', '일시 · 장소 · 안건 · 결과'], ['확인', '가상 위원 1 · 확인 완료'], ['보관', '회의록과 확인 내역 PDF']],
    ai: 'chatgpt',
    steps: ['AI에는 가상 안건과 결과만 넣고 확인할 회의록 문안을 만듭니다.', '실제 서명 도구에는 AI 예시와 별개로, 학교에서 승인받은 문서와 권한을 사용합니다.', '임의 발송 없이 본인 테스트 계정에서 열람·서명·PDF 보관 순서를 먼저 확인합니다.'],
    prompt: '가상 회의 메모를 참석자가 내용 확인할 수 있게 [일시 | 장소 | 안건 | 결과 | 확인 사항] 순서로 정리해줘. 가상의 이름도 만들지 말고, 서명이나 개인정보는 다루지 마.\n\n[가상 회의 결과]'
  },
  {
    id: 'ssamgeul-school-doc', group: 'review', title: '웹에서 학교 문서 다듬기',
    author: '쌤툴 · 쌤글', type: '학교 문서 웹 편집기',
    description: '가정통신문과 안내문을 브라우저에서 편집하고 내려받는 도구입니다.',
    access: '편집기 제작자 안내는 무료. 선택형 AI 도우미는 개인 Gemini API 키가 필요합니다.',
    url: 'https://ssamtool.com/tool/geul/guide/teachers/', action: '제작자 교사용 가이드 열기',
    source: 'https://help.hancom.com/docs/ko-KR/mergedProjects/hoffice_hwp/topics/hancomoffice/hwp/file/save_as/save_as.htm',
    sourceLabel: '한컴 공식 파일 저장 도움말',
    output: '검토 후 학교 양식으로 옮긴 문서', rows: [['확인', '날짜·장소·회신 방법'], ['수정', '고칠 위치와 이유를 보고 직접 반영'], ['저장', '학교 양식의 편집본과 배포용 PDF 확인']],
    ai: 'claude',
    steps: ['현재 쓰는 학교 문서 대신 가상 문서의 본문을 준비합니다.', 'Claude에 아래 요청문을 보내고 고칠 위치와 이유를 확인합니다.', '수정은 편집기나 한글에서 직접 반영합니다. 배포용 PDF와 편집본을 각각 열어 서식이 유지됐는지 확인합니다.'],
    prompt: '아래 문서에서 날짜, 대상, 회신 방법에 서로 맞지 않거나 빠진 곳을 찾아줘. 바꿀 위치와 이유를 표로 써줘. 확인할 수 없는 항목은 [확인 필요]로 남겨.\n\n[개인정보 없는 가상 문서]'
  }
];

function toolOutput(tool) {
  return '<div class="tool-output"><p>' + tool.output + '</p><dl>' + tool.rows.map(([heading, value]) =>
    '<dt>' + heading + '</dt><dd>' + value + '</dd>').join('') + '</dl></div>';
}

function workToolCards(group) {
  const tools = teacherWorkTools.filter((tool) => !group || tool.group === group);
  return '<div class="workflow-grid work-tool-grid">' + tools.map((tool) =>
    '<a class="workflow-card" href="#work-tool/' + tool.id + '"><div class="workflow-caption"><span>' + tool.type +
    '</span><span aria-hidden="true">↗</span></div><div class="workflow-image">' + toolOutput(tool) +
    '</div><div class="workflow-meta"><h3>' + tool.title + '</h3><p>' + tool.author + '</p><p>' +
    tool.description + '</p></div></a>').join('') + '</div>';
}

function renderWorkTool(id, expand) {
  const tool = teacherWorkTools.find((item) => item.id === id);
  if (!tool) return false;
  const page = document.querySelector('#work-tool');
  page.innerHTML = '<a class="back" href="#task/' + tool.group + '">‹ ' + workToolGroups[tool.group].title +
    '</a><header class="pagehead"><p class="kicker">' + tool.type + ' · ' + tool.author + '</p><h1>' + tool.title +
    '</h1><p>' + tool.description + '</p></header><div class="task-grid"><div class="task-sample"><h2>결과 예시</h2>' +
    toolOutput(tool) + '<p>수업서가에서 만든 가상 예시입니다.</p></div><div class="task-actions">' +
    '<h2>바로 쓰기</h2><p class="note">' + tool.access + '</p><a class="action primary" href="' +
    tool.url + '" target="_blank" rel="noopener">' + tool.action + ' ↗</a>' +
    (tool.source ? '<a class="action" href="' + tool.source + '" target="_blank" rel="noopener">' + tool.sourceLabel + ' ↗</a>' : '') +
    (tool.context ? '<p class="note">' + tool.context + '</p>' : '') +
    '<details' + (expand ? ' open' : '') + '><summary>AI로 직접 만들기</summary><div class="task-make">' +
    '<p>사용 도구 <a class="wiki" href="#term/' + tool.ai + '?tool=' + tool.id + '">' + glossary[tool.ai].title +
    '</a></p><ol><li>' + tool.steps.join('</li><li>') + '</li></ol><div class="prompt-head"><h3>요청문 예시</h3>' +
    '<button class="action" type="button" id="copy-tool-prompt">요청문 복사</button></div><pre tabindex="0">' +
    tool.prompt + '</pre><p class="note" id="tool-copy-status" role="status"></p></div></details></div></div>';
  return true;
}

document.querySelector('#work-tool').addEventListener('click', (event) => {
  if (event.target.closest('#copy-tool-prompt')) copyPrompt('#work-tool pre', '#tool-copy-status');
});
