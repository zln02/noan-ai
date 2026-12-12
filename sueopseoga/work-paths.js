'use strict';

const workPaths = {
  notice: { label: '공문 읽기' },
  letter: {
    label: '가정통신문',
    iamodu: { tool: '가정통신문 생성 도우미', menu: '도구모음 → JNE GPT → 전남광주교육전용' },
    general: {
      tool: 'ChatGPT', term: 'chatgpt', account: 'ChatGPT 웹 · 파일 첨부와 사용량은 계정에 따름',
      url: 'https://chatgpt.com/', source: 'https://help.openai.com/ko-kr/articles/8555545-uploading-files-and-audio-to-chatgpt',
      steps: ['확정된 행사명, 일시, 장소, 대상, 회신 기한을 적습니다.', '요청문에서 대괄호를 채워 초안을 받습니다.', '날짜·장소·회신 방법을 확인하고 학교에서 쓰는 한글 양식으로 옮깁니다.'],
      prompt: '학부모에게 보낼 [행사명] 가정통신문 초안을 써줘. 일시 [일시], 장소 [장소], 대상 [대상], 회신 기한 [회신 기한]. 제목, 안내 본문, 준비물과 회신 방법을 순서대로 적어줘. 빠진 정보는 [확인 필요]로 표시해줘.'
    }
  },
  meeting: {
    label: '회의록',
    iamodu: { tool: 'JNE GPT 회의록', menu: '도구모음 → JNE GPT → AI 도구 → 회의록' },
    general: {
      tool: 'Claude', term: 'claude', account: 'Claude 계정 · 이 예시는 회의 메모 텍스트 사용',
      url: 'https://claude.ai/', source: 'https://support.claude.com/ko/articles/8241126-claude%EC%97%90-%ED%8C%8C%EC%9D%BC-%EC%97%85%EB%A1%9C%EB%93%9C',
      steps: ['개인정보를 뺀 테스트 회의 메모를 준비합니다.', 'Claude 새 대화에서 메모와 요청문을 보내 결정과 후속 작업을 나눕니다.', '메모 원문과 대조합니다. 결정되지 않은 안건은 미정으로 남겨 학교 양식에 옮깁니다.']
    }
  },
  review: {
    label: '문서 검토',
    iamodu: { tool: 'JNE GPT 파일 업로드', menu: '도구모음 → JNE GPT → 옵션 더보기 → 파일 업로드' },
    general: {
      tool: 'Claude', term: 'claude', account: 'Claude 계정 · PDF·DOCX 또는 개인정보 없는 본문 사용',
      url: 'https://claude.ai/', source: 'https://support.claude.com/ko/articles/8241126-claude%EC%97%90-%ED%8C%8C%EC%9D%BC-%EC%97%85%EB%A1%9C%EB%93%9C',
      steps: ['검토할 문서에서 학생 이름·성적 등 개인정보를 뺍니다.', 'Claude 새 대화에 PDF나 DOCX를 첨부하거나 검토할 본문만 붙여 넣습니다.', '아래 요청문을 보내고 고칠 위치를 원문과 대조합니다. 빠진 정보가 더 있는지 한 번 더 묻습니다.']
    }
  }
};

function renderWorkPaths(key, expand) {
  const item = workflows[key];
  const { iamodu, general } = workPaths[key];
  return '<div class="work-path-grid"><article class="work-path district-path"><p class="path-label">전남 교원용</p><h3>아이모두</h3><p class="path-tool">' +
    iamodu.tool + '</p><p class="path-meta">' + iamodu.menu + '</p><div class="path-actions">' +
    '<a class="action" href="' + noanGuide + '#' + item.no + '" target="_blank" rel="noopener">기존 안내서 열기 ↗</a>' +
    '<a class="path-text-link" href="https://ai.jne.kr/" target="_blank" rel="noopener">아이모두 접속 ↗</a></div></article>' +
    '<article class="work-path general-path"><p class="path-label">전국 교사용</p><h3>' + general.tool + '</h3><p class="path-meta">' +
    general.account + '</p><details' + (expand ? ' open' : '') + '><summary>따라 하기와 요청문</summary><div class="task-make"><ol><li>' +
    general.steps.join('</li><li>') + '</li></ol><div class="prompt-head"><h4>요청문 예시</h4>' +
    '<button type="button" class="action" id="copy-work-prompt">요청문 복사</button></div><pre tabindex="0">' +
    (general.prompt || item.prompt) + '</pre><p class="note" id="copy-status" role="status"></p></div></details>' +
    '<div class="path-actions"><a class="action" href="' + general.url + '" target="_blank" rel="noopener">' + general.tool +
    ' 열기 ↗</a><a class="path-text-link" href="' + general.source + '" target="_blank" rel="noopener">공식 사용법 ↗</a>' +
    '<a class="path-text-link" href="#term/' + general.term + '?from=' + key + '">용어 설명</a></div></article></div>';
}
