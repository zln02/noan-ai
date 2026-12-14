'use strict';

const workKitGroups = [
  { id: 'core', title: '자주 쓰는 일', ids: ['notice', 'letter', 'meeting', 'review'] },
  { id: 'planning', title: '행사·결재', ids: ['event-plan', 'approval-draft'] },
  { id: 'family', title: '학부모 안내·회신', ids: ['parent-faq', 'reply-tracker'] },
  { id: 'operations', title: '설문·인수인계', ids: ['survey-summary', 'handover'] }
];

const workKits = {
  'event-plan': {
    label: '행사 운영 계획', title: '학교 행사 운영 계획 만들기', type: '행사·결재', keywords: '독서 체험 일정 계획서 인력 담당',
    result: '행사 시간표와 역할, 비가 올 때 바뀌는 일정을 한 장에 정리합니다.',
    document: '독서 체험 주간 운영 계획', format: 'docx',
    intro: '중학교 2학년 60명, 2027년 4월 8일 13:30~15:10. 장소는 도서실과 2층 교실입니다.',
    headers: ['시간', '진행 내용', '확인 담당'],
    rows: [['13:30~13:40', '학급별 출석을 확인하고 이동 동선을 안내합니다.', '학급 담당'], ['13:40~14:20', '도서실·교실 두 곳에서 독서 활동을 진행합니다.', '활동 담당'], ['14:20~14:30', '쉬는 시간 뒤 다음 활동 장소로 이동합니다.', '동선 담당'], ['14:30~15:00', '모둠별 책 소개와 소감 작성을 진행합니다.', '활동 담당'], ['15:00~15:10', '재료를 정리하고 인원을 확인합니다.', '학급 담당']],
    notes: ['우천 시 실외 대기 없이 각 반 교실에서 출석하고 순차 이동합니다.', '행사 전 확인할 항목은 장소 예약, 모둠별 인원과 대체 활동 자료입니다.', '예산과 담당자 성명은 학교에서 확정한 뒤 추가합니다.'],
    steps: ['날짜·장소·대상과 확정된 시간을 적습니다.', 'AI에 시간표와 역할표 초안을 요청합니다.', '이동 시간과 우천 시 계획을 담당 교사와 맞춘 뒤 학교 양식으로 옮깁니다.'],
    prompt: '아래 가상 행사 메모로 학교 내부 검토용 운영 계획을 만들어 주세요. 먼저 행사 개요, 다음으로 [시간 | 진행 내용 | 담당 역할] 표, 마지막으로 우천 시 운영과 사전 점검표를 작성해 주세요. 확정된 시간을 바꾸지 말고 예산이나 담당자가 없으면 [확인 필요]라고 표시해 주세요.\n\n[행사명·대상·시간·장소·활동 메모]',
    check: '시간표의 합과 행사 종료 시각이 맞는지, 장소 예약과 담당이 실제로 확정됐는지 확인하세요.',
    source: ['인천교육청 학교 행정 AI 안내서 · 계획서 작성', 'https://www.ice.go.kr/ice/na/ntt/selectNttInfo.do?mi=10969&nttSn=3339686']
  },
  'approval-draft': {
    label: '결재 올릴 문안', title: '내부 결재 문안과 붙임 점검표 만들기', type: '행사·결재', keywords: '품의 기안 결재 공문 붙임 예산 계획',
    result: '결재 본문과 붙임 목록을 만들고 예산·담당·보관 위치를 확인합니다.',
    document: '독서 체험 주간 운영 내부결재 초안', format: 'docx',
    intro: '독서 체험 주간을 다음과 같이 운영하고자 합니다. 일시는 2027년 4월 8일 13:30~15:10이며, 대상은 2학년 60명입니다.',
    headers: ['결재 전 점검', '작성 예시', '상태'],
    rows: [['본문과 붙임 날짜', '본문과 운영 계획 모두 4월 8일로 일치합니다.', '확인'], ['운영 예산', '확정 견적과 예산 항목을 학교 내부에서 확인합니다.', '확인 필요'], ['붙임 1', '독서 체험 주간 운영 계획 1부', '첨부 예정'], ['붙임 2', '가정통신문 초안 1부', '검토 예정']],
    notes: ['장소는 도서실과 2층 교실로 계획했습니다.', '결재선, 공개 여부와 예산은 학교 기준에 따라 작성자가 확인합니다.', '이 문서는 학교 내부 결재 전 검토용 초안입니다.'],
    steps: ['확정된 운영 메모와 붙임 파일명을 적습니다.', 'AI에 짧은 본문과 점검표를 함께 요청합니다.', '학교 양식에 옮겨 날짜·예산·결재선을 사람이 대조합니다.'],
    prompt: '다음 메모로 결재 전 검토용 문안을 써 주세요. 본문은 목적과 일시·장소·대상을 담아 짧게 쓰고, 붙임은 번호와 파일명을 따로 나열해 주세요. 예산과 결재선은 추측하지 말고 [확인 필요]로 표시해 주세요.\n\n[운영 메모와 붙임 이름]',
    check: '본문과 붙임의 날짜와 제목이 맞는지 확인하고 결재선·예산은 학교 기준으로 채우세요.',
    source: ['한컴 공식 문서 · 한글 파일로 저장하기', 'https://help.hancom.com/hoffice/multi/ko_kr/hwp/file/save_as/save_as.htm']
  },
  'parent-faq': {
    label: '가정 안내 FAQ', title: '가정통신문을 자주 묻는 질문으로 바꾸기', type: '학부모 안내·회신', keywords: 'FAQ 학부모 상담 안내문 준비물 회신 질의 응답 발송',
    result: '일정·장소·준비물·회신처럼 학부모가 바로 찾을 질문을 정리합니다.',
    document: '독서 체험 주간 학부모 안내 FAQ', format: 'docx',
    intro: '행사는 2027년 4월 8일 13:30~15:10에 진행됩니다. 2학년 학생을 대상으로 도서실과 2층 교실에서 운영합니다.',
    headers: ['궁금한 점', '안내할 내용'],
    rows: [['무엇을 챙기나요?', '필기도구와 읽고 있는 책 한 권을 준비합니다. 도서실에서 책을 빌릴 수도 있습니다.'], ['언제까지 회신하나요?', '4월 5일 17:00까지 학교에서 안내한 회신 방법을 이용해 주세요.'], ['비가 오면 어떻게 하나요?', '각 반 교실에서 출석한 뒤 실내 활동을 진행합니다.'], ['회신 내용을 바꾸고 싶어요.', '학교에서 안내한 문의 창구로 연락해 주세요.']],
    notes: ['발송 전 확인할 항목은 행사 일시, 회신 기한, 문의 창구입니다.'],
    steps: ['확정된 가정통신문에서 날짜와 행동 안내를 뽑습니다.', 'AI에 부모님 관점으로 질문 4~6개를 만들도록 요청합니다.', '원문에 없는 정보는 확인하고, 휴대폰에서 첫 두 답을 바로 읽을 수 있는지 봅니다.'],
    prompt: '다음 안내문을 학부모용 FAQ로 바꿔 주세요. “무엇을 챙기나요?”, “언제까지 회신하나요?”처럼 읽는 분의 질문을 4~6개로 써 주세요. 날짜·장소·금액·회신 방법을 바꾸지 말고 없는 정보는 [확인 필요]로 표시해 주세요.\n\n[발송 가능한 안내문]',
    check: '회신 기한과 문의 방법을 원래 통신문과 대조하세요.',
    source: ['인천교육청 학교 행정 AI 안내서 · 가정통신문 사례', 'https://www.ice.go.kr/ice/na/ntt/selectNttInfo.do?mi=10969&nttSn=3339686']
  },
  'reply-tracker': {
    label: '회신 현황 집계', title: '제출·미제출 회신을 한 표로 집계하기', type: '학부모 안내·회신', keywords: '신청 제출 회신 확인 집계 엑셀 스프레드시트',
    result: '연습용 회신 목록에서 제출·미제출 건수와 회신율을 자동 계산합니다.',
    document: '독서 체험 주간 회신 현황', format: 'xlsx',
    intro: '회신 대상 8건 기준입니다. 회신 상태를 바꾸면 집계 시트의 건수와 회신율이 바뀝니다.',
    headers: ['회신 상태', '건수', '확인할 내용'],
    rows: [['제출', '5건', '같은 가상 번호가 중복됐는지 점검'], ['미제출', '3건', '회신 기한 전 남은 건수 확인'], ['전체', '8건', '가상 번호 01~08'], ['회신율', '62.5%', '제출 5건 ÷ 대상 8건']],
    notes: ['회신 미제출과 행사 불참은 서로 다른 상태입니다.', '연습 자료에는 이름과 연락처가 없습니다.'],
    steps: ['엑셀 파일에서 회신 목록과 집계 시트를 엽니다.', '회신 목록 한 줄의 상태를 바꿉니다.', '건수가 각각 1씩 바뀌는지 보고 중복 번호를 확인합니다.'],
    prompt: '학교 회신표의 가상 번호와 상태를 이용해 엑셀 집계표를 만들고 싶어요. 제출·미제출 건수와 제출 비율을 계산할 수식을 알려 주세요. 공백을 제출로 세지 말고 중복 번호 확인 방법도 알려 주세요.\n\n[열 이름과 가상 데이터]',
    check: '분모가 실제 대상 건수인지, 확인하지 않은 상태와 미제출을 섞지 않았는지 보세요.',
    source: ['Google 스프레드시트 공식 도움말 · COUNTIF', 'https://support.google.com/docs/answer/3093480?hl=ko']
  },
  'survey-summary': {
    label: '설문 결과 요약', title: '설문 응답을 결과표와 요약으로 바꾸기', type: '설문·인수인계', keywords: '설문 통계 조사 만족도 비율 응답 스프레드시트 엑셀 그래프',
    result: '익명 응답의 빈도와 비율을 계산하고 다음 행사에서 바꿀 점을 남깁니다.',
    document: '독서 체험 주간 만족도 설문 요약', format: 'xlsx',
    intro: '유효 응답 12건을 집계했습니다. 만족 또는 매우 만족은 9건으로 75.0%입니다.',
    headers: ['응답', '건수', '유효 응답 비율'],
    rows: [['매우 만족', '5건', '41.7%'], ['만족', '4건', '33.3%'], ['보통', '2건', '16.7%'], ['불만족', '1건', '8.3%'], ['매우 불만족', '0건', '0.0%']],
    notes: ['예시 개선 과제는 활동 준비 시간과 장소 안내를 늘리는 것입니다.', '응답자 12명의 의견이며 전체 참여자 의견으로 확대해 해석하지 않습니다.'],
    steps: ['Forms의 응답을 Sheets로 연결하거나 엑셀 연습 파일을 엽니다.', '개인정보가 없는 응답의 건수와 유효 응답 수를 먼저 계산합니다.', 'AI에는 집계표만 넣어 요약을 받고 비율과 분모가 맞는지 확인합니다.'],
    prompt: '다음 익명 설문 집계표에서 [응답 수 | 유효 응답 수 | 항목별 비율]을 읽어 주세요. 만족과 매우 만족을 합친 값에는 건수와 분모를 같이 적고, 설문에 없는 이유나 인과관계는 추가하지 말아 주세요. 결과 요약 두 문장과 다음에 확인할 점 하나로 작성해 주세요.\n\n[집계표]',
    check: '빈 응답이 분모에 섞이지 않았는지, 만족 비율의 범위가 정확한지 확인하세요.',
    source: ['Google Forms 공식 도움말 · 응답 저장 위치', 'https://support.google.com/docs/answer/2917686?hl=ko']
  },
  handover: {
    label: '업무 인수인계', title: '다음 담당자에게 할 일과 파일 위치 남기기', type: '설문·인수인계', keywords: '인계 인수인계 후임 담당자 파일 위치 학교 업무',
    result: '끝낸 일과 남은 일을 날짜·보관 위치·다음 행동으로 구분합니다.',
    document: '독서 체험 행사 업무 인수인계', format: 'docx',
    intro: '다음 담당자는 4월 5일 회신 마감을 먼저 확인하고, 행사 전날까지 운영 계획과 활동지를 대조합니다.',
    headers: ['업무', '현재 상태', '다음 행동 및 위치'],
    rows: [['운영 계획 작성', '초안 완료', '학교 공유 폴더의 예시 경로에서 계획안을 열고 승인 여부를 확인합니다.'], ['가정 안내', '4월 5일 17:00 회신 마감', '회신 현황표를 확인하고 학교 채널로 필요한 안내를 합니다.'], ['자료 준비', '활동지 최종본 확인 필요', '행사 전날 도서실과 교실용 인쇄 수량을 확인합니다.'], ['행사 후 정리', '예정', '익명 설문을 집계하고 개선 과제를 결과표에 남깁니다.']],
    notes: ['파일 보관 위치와 접근 권한은 후임자가 직접 열어 확인합니다.', '완료 일자 또는 미정 사유를 각 줄에 남기면 다음 담당자가 다시 묻는 일을 줄일 수 있습니다.'],
    steps: ['남은 일, 마지막 갱신일, 보관 위치를 메모합니다.', 'AI에 완료·진행·미정 상태별로 표를 요청합니다.', '후임자 관점에서 첫 행동과 파일 열람 가능 여부를 확인합니다.'],
    prompt: '다음 가상 업무 메모를 [업무 | 완료·진행·미정 | 다음 행동과 기한 | 파일 위치] 표로 정리해 주세요. 결정되지 않은 날짜나 아직 못 찾은 링크는 [확인 필요]로 적고, 후임자가 첫날 할 일 두 개를 표 아래에 짧게 적어 주세요.\n\n[업무 메모와 공개 가능한 경로]',
    check: '연락처나 계정 정보는 제외하고, 파일 경로를 후임자가 실제로 열 수 있는지 확인하세요.',
    source: ['인천교육청 학교 행정 AI 안내서 · 정리와 요약 사례', 'https://www.ice.go.kr/ice/na/ntt/selectNttInfo.do?mi=10969&nttSn=3339686']
  }
};

const workKitNames = { docx: 'Word 파일', xlsx: '엑셀 파일' };

function findWorkKitAssets(id) {
  const item = workKits[id];
  const base = 'assets/work-kits/' + id;
  return { pdf: base + '.pdf', editable: base + '.' + item.format, image: base + '.jpg' };
}

function renderWorkKit(id) {
  const item = workKits[id];
  const files = findWorkKitAssets(id);
  return '<div class="work-kit"><section class="work-kit-result" aria-labelledby="kit-result-title">' +
    '<div class="work-kit-result-copy"><h2 id="kit-result-title">완성 예시</h2><p>' + item.intro +
    '</p>' + (id === 'survey-summary' ? '<p><a class="path-text-link" href="#practice/google-forms">설문을 아직 안 만들었다면 · 구글폼 따라 하기 →</a></p>' : '') +
    '<div class="kit-actions"><a class="action primary" href="' + files.editable + '" download>' +
    workKitNames[item.format] + ' 받기 <span aria-hidden="true">↓</span></a><a class="path-text-link" href="' + files.pdf +
    '" target="_blank" rel="noopener">예시 PDF 열기 <span aria-hidden="true">↗</span></a></div></div>' +
    '<figure><img src="' + files.image + '" alt="' + item.document +
    ' PDF 첫 페이지"><figcaption>가상 사례 · ' + item.document + '</figcaption></figure></section>' +
    '<details class="work-related kit-result-text"><summary>예시 결과표 읽기</summary><div class="tw kit-table" tabindex="0" role="region" aria-label="완성 예시 결과표">' +
    '<table><thead><tr>' + item.headers.map((header) => '<th scope="col">' + header + '</th>').join('') +
    '</tr></thead><tbody>' + item.rows.map(([label, ...values]) => '<tr><th scope="row">' + label +
    '</th>' + values.map((value) => '<td>' + value + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div></details>' +
    '<details class="work-related kit-make"><summary>AI로 직접 만들기</summary><div class="task-make"><ol>' +
    item.steps.map((step) => '<li>' + step + '</li>').join('') + '</ol><div class="prompt-head"><h3>AI에 넣을 요청문</h3>' +
    '<button type="button" class="action" id="copy-work-prompt">요청문 복사</button></div><pre tabindex="0">' +
    item.prompt + '</pre><p class="note" id="copy-status" role="status"></p><p class="kit-check">' + item.check +
    '</p></div></details><details class="work-related"><summary>참고한 공식 안내</summary><div><a class="path-text-link" href="' +
    item.source[1] + '" target="_blank" rel="noopener">' + item.source[0] + ' ↗</a></div></details></div>';
}
