'use strict';

const teacherGuides = {
  document: {
    label: '문서',
    evidence: '아이모두 JneGPT에서 작성 · 한컴오피스에서 HWPX와 A4 1쪽 PDF 저장 확인',
    screens: {
      1: [['iamodu-teacher.jpg', '아이모두 홈에서 학생과 관리자 사이의 교원(교직원)을 누릅니다.'], ['iamodu-signin.jpg', '교원 통합 인증에서 등록한 인증 수단으로 로그인합니다.'], ['iamodu-tools.jpg', '아이모두 도구모음의 JneGPT를 누릅니다.'], ['jne-assistant.jpg', '전남광주교육전용에서 가정통신문 생성 도우미 카드를 엽니다.']],
      2: [['jne-input.jpg', '아래쪽 대화 입력창에 요청문을 붙여넣고 오른쪽 보내기를 누릅니다.']],
      3: [['jne-result.jpg', '초안에서 확인이 필요한 항목을 찾고, 응답 아래 복사로 본문을 가져옵니다.']],
      4: [['hancom-hwpx.jpg', '한컴오피스에서 다시 열 수 있는 한글 표준 문서(.hwpx)로 저장한 화면입니다.'], ['hancom-pdf.jpg', '파일 → PDF로 저장하기에서 파일 이름을 정하고 저장합니다.']]
    },
    title: '가정통신문을 한글·PDF로 저장하기',
    summary: 'AI로 초안을 쓰고 학교 한글 양식에 옮깁니다.',
    keywords: '가정통신문 안내문 학교 문서 한글 HWP HWPX PDF 아이모두 ChatGPT JNE GPT',
    art: 'assets/practice/jne-parent-letter.webp',
    preview: '<img class="practice-letter" src="assets/practice/jne-parent-letter.webp" width="570" height="322" alt="학부모 총회 안내 예시. 3월 18일 오후 3시, 시청각실, 필기도구 준비, 3월 15일까지 회신.">',
    result: '학부모 총회 가정통신문 · 교원 실습용',
    files: [['완성 PDF 열기', 'jne-parent-letter.pdf'], ['PDF 내려받기', 'jne-parent-letter.pdf', true], ['한글 편집본 받기', 'jne-parent-letter.hwpx', true], ['텍스트 본문 받기', 'jne-parent-letter.txt', true]],
    setup: 'ChatGPT 계정과 학교 한글 양식을 준비하세요. 실습에는 학생 정보가 없는 본문을 쓰세요. 전남 교원은 아이모두 JneGPT로 실습할 수 있어요. 다른 지역에서는 ChatGPT에 같은 요청문을 쓸 수 있어요.',
    steps: [
      ['AI 대화창 열기', 'ChatGPT에 로그인하고 새 대화를 여세요. 아이모두는 교원 로그인 후 도구모음 → JNE GPT → 전남광주교육전용에서 가정통신문 생성 도우미를 찾으세요.', [['ChatGPT 열기', 'https://chatgpt.com/'], ['아이모두 열기', 'https://ai.jne.kr/']]],
      ['요청문 보내기', '아래 요청문을 복사해서 대화창에 붙여넣고 보내세요. 처음에는 가상 예시 그대로 해보고, 실제 안내문을 쓸 때 확정된 일시·장소·준비물·회신 기한으로 바꾸세요.'],
      ['학교 한글 양식에 옮기기', '답변 아래 ‘복사’를 눌러 제목과 본문을 학교 양식에 붙여넣으세요. 실습본에서는 문서 번호·문의처·학교장 표기처럼 주어지지 않은 항목을 빼고 가상 안내문이라고 표시했어요. 실제 배부본은 확정된 정보로 채우세요. 표나 글꼴이 깨지면 메모장 같은 일반 텍스트 편집기에 한 번 붙여넣은 뒤 다시 복사하고, 필요한 서식은 한글에서 적용하세요.'],
      ['편집본과 배부용 PDF 저장하기', '한글의 파일 → 다른 이름으로 저장하기에서 학교가 쓰는 HWP 또는 HWPX 형식으로 저장하세요. 이어서 파일 → PDF로 저장하기를 누르고 저장된 PDF를 다시 열어 확인하세요.']
    ],
    prompt: '학부모에게 보낼 학부모 총회 가정통신문 초안을 써줘. 총회는 3월 18일 오후 3시, 시청각실에서 열려. 준비물은 필기도구야. 참석 여부는 3월 15일까지 학교 알림장으로 회신해 달라고 안내해 줘. 제목, 안내 본문, 일시·장소·준비물·회신을 순서대로 써 줘. 표 없이 짧은 문단과 목록으로 정리해 줘. 내가 주지 않은 정보는 만들지 말고 [확인 필요]로 표시해 줘.',
    check: '배부 전에 일시·장소·준비물·회신 방법을 원래 안내와 대조하세요. [확인 필요]가 남았는지, PDF에서 본문이 잘리지 않았는지 확인하세요.',
    references: [
      ['가정통신문 업무 안내서', '#task/letter', '아이모두와 일반 AI 사용 경로'],
      ['한컴 공식 도움말', 'https://help.hancom.com/hoffice/multi/ko_kr/hwp/view/toolbar_formatting.htm', '다른 이름으로 저장하기와 PDF로 저장하기']
    ],
    training: [
      ['국가교육연수원 배움누리터', 'https://learning.neti.go.kr/', '‘생성형 AI’ 또는 ‘업무 활용’로 검색']
    ]
  },
  coding: {
    label: '코딩',
    evidence: 'Claude에서 만든 퀴즈 · HTML 내려받기 · 학생용 링크에서 로그인 없이 5문항 채점과 다시 풀기 확인',
    screens: {
      2: [['claude-preview.jpg', '요청문을 보내면 오른쪽에 퀴즈 미리보기가 열립니다.']],
      3: [['claude-save.jpg', '오른쪽 index.html 탭의 점 세 개 메뉴에서 HTML 형식으로 다운로드를 고릅니다.']],
      4: [['claude-share.jpg', '퀴즈 아티팩트의 공유에서 링크가 있는 모든 사용자를 고른 뒤 링크를 복사합니다.'], ['claude-guest-score.jpg', '로그인 없이 연 학생용 페이지에서 채점하기를 눌러 5/5와 문항별 해설을 확인했습니다.']]
    },
    studentUrl: 'https://claude.ai/artifact/E48HbQ5zctHs1gHmKixLpK',
    title: '과학 퀴즈를 웹 파일로 만들기',
    summary: '객관식 5문제를 만들고 브라우저에서 채점까지 해봅니다.',
    keywords: '코딩 바이브코딩 앱 퀴즈 퀴즈쇼 과학 물 상태 변화 Claude Codex HTML 학생 링크',
    art: 'assets/pen/catalog/quiz.svg',
    preview: '<img src="assets/practice/screens/claude-score.jpg" alt="Claude로 만든 물의 상태 변화 퀴즈 채점 화면. 5점 만점과 융해 문항 해설이 보입니다.">',
    result: '물의 상태 변화 퀴즈',
    files: [['오프라인 퀴즈 열기', 'claude-state-quiz.html'], ['Claude HTML 받기', 'claude-state-quiz.html', true]],
    setup: 'Claude 웹 계정으로 시작하세요. 기기에서 파일을 바로 만들고 싶다면 설치된 Codex 앱에서 빈 폴더를 열어도 됩니다.',
    steps: [
      ['도구 열기', 'Claude에 로그인하고 새 대화를 여세요. 컴퓨터 앱에서는 Codex를 고르고 빈 실습 폴더를 열어 그 폴더에 만들도록 요청하세요.', [['Claude 열기', 'https://claude.ai/'], ['Codex 시작 안내', 'https://learn.chatgpt.com/docs/quickstart']]],
      ['요청문 보내고 미리보기 열기', '아래 요청문을 붙여넣으세요. Claude에 미리보기(Artifacts)가 나타나면 그 화면에서 문제를 풀어보세요. 미리보기가 없다면 다음 단계에서 파일을 저장해 열면 됩니다.'],
      ['index.html로 저장하기', 'Claude의 index.html 미리보기에서 오른쪽 위 점 세 개 → HTML 형식으로 다운로드를 선택하세요. 코드만 보이면 HTML 전체를 일반 텍스트 편집기에 붙여넣고 UTF-8로 index.html을 저장하세요. 파일 이름이 index.html.txt가 되지 않게 확인하세요. Codex는 작업 폴더의 index.html을 확인하세요. 파일을 더블클릭하면 브라우저에서 열립니다.'],
      ['5문항 채점하고 학생용 주소 확인하기', '일부러 틀린 답도 골라 점수·정답·다시 풀기가 맞는지 확인하세요. Claude가 파일만 만들었다면 방금 만든 퀴즈를 웹 아티팩트로도 열어 달라고 요청하세요. 그 아티팩트의 공유 → 링크가 있는 모든 사용자 → 공개 공유 → 링크 복사를 누르세요. 해당 옵션이 없으면 학교가 허용한 웹 공간을 사용하세요. 시크릿 창에서 로그인 없이 들어가 답을 제출해 본 뒤 링크를 보내세요. 공개 링크가 안 되면 HTML 파일을 열어 실습할 수 있어요.']
    ],
    prompt: '물의 상태 변화를 복습하는 중학교 과학 퀴즈를 만들어 줘. 객관식 5문항, 각각 보기 3개로 구성해 줘. 다 답한 뒤 누르는 채점 버튼과 문항별 정답·한 줄 해설, 다시 풀기 버튼을 넣어 줘. 학생 이름을 받거나 답을 외부로 보내지 말아 줘. 추가로 설치하거나 인터넷에 연결하지 않아도 브라우저에서 실행되는 index.html 파일 하나로 만들어 줘. 스마트폰에서도 읽기 쉽게 해 줘.',
    check: '이 실습본의 정답은 융해·액화·기화·질량·기화예요. 채점 결과는 퀴즈 화면에 표시되며 교사에게 전송되지 않아요. 틀린 답의 해설도 확인하세요. 새 Claude 미리보기의 ‘링크가 있는 모든 사람’ 옵션은 무료 계정에서 제공되지 않아요. 학교 조직 계정은 외부 공유 설정도 확인하세요.',
    references: [
      ['Claude 미리보기와 공유', 'https://support.claude.com/en/articles/9547008-share-artifacts', '공유 대상과 권한 확인'],
      ['외부 교과 퀴즈 사례', '#resource/quiz', '이미 만들어진 수업 퀴즈와 원본 도구']
    ],
    training: [
      ['K-MOOC AI 기반 학습 콘텐츠 개발', 'https://www.kmooc.kr/view/course/detail/19996', '6주차 · 퀴즈와 피드백 설계'],
      ['지식샘터', 'https://educator.edunet.net/', '‘바이브코딩’ 또는 ‘수업 도구’로 검색']
    ]
  },
  video: {
    label: '영상',
    evidence: 'Claude 대본으로 Canva에서 편집 · 다운로드한 15초 MP4에서 세 장면 확인',
    screens: {
      2: [['video-script.jpg', 'Claude가 만든 대본에서 제목, 날짜·시간·장소, 참여 방법의 세 장면을 확인합니다.']],
      3: [['canva-new-video.jpg', 'Canva 홈에서 가로형 동영상 만들기를 선택합니다.'], ['canva-timeline.jpg', '왼쪽 텍스트에서 제목을 넣고, 아래 타임라인에서 제목·일정·참여 방법이 보이는 구간을 맞춥니다.']],
      4: [['canva-mp4.jpg', '공유 → 다운로드에서 파일 형식을 MP4 동영상으로 고릅니다.']]
    },
    title: '학교 행사 안내 영상을 MP4로 저장하기',
    summary: 'AI로 세 장면의 대본을 만들고 Canva에서 짧은 영상으로 편집합니다.',
    keywords: '영상 동영상 홍보 행사 독서 대본 영상 편집 Canva 캔바 MP4 ChatGPT Claude 장면',
    art: 'assets/practice/canva-reading-week.jpg',
    preview: '<video width="960" height="540" controls playsinline preload="metadata" poster="assets/practice/canva-reading-week.jpg" aria-label="독서 주간 안내 무음 영상 예시" aria-describedby="practice-video-outline"><source src="assets/practice/canva-reading-week.mp4" type="video/mp4"></video><p class="sr-only" id="practice-video-outline">독서 주간. 4월 12일부터 16일까지 점심시간에 도서실에서 진행합니다. 좋아하는 책 한 권을 골라 읽고 기억에 남은 문장을 남겨요.</p>',
    result: 'Canva에서 저장한 독서 주간 안내 영상',
    files: [['영상 파일 받기', 'canva-reading-week.mp4', true]],
    setup: 'ChatGPT 또는 Claude로 대본을 쓰고, Canva 계정으로 편집하세요. 무료 요소와 기본 화질로 실습할 수 있어요.',
    steps: [
      ['AI 대화창 열기', 'ChatGPT나 Claude의 새 대화를 여세요.', [['ChatGPT 열기', 'https://chatgpt.com/'], ['Claude 열기', 'https://claude.ai/']]],
      ['세 장면 대본 받기', '아래 요청문을 복사해 보내세요. 제목 → 행사 시간과 장소 → 참여 방법의 세 장면을 받으면, 날짜·시간·장소부터 대조하세요.'],
      ['Canva에 세 장면 만들기', 'Canva에 로그인하고 가로형 동영상 디자인을 여세요. 왼쪽 텍스트 → 제목 추가로 첫 장면을 쓰고, 타임라인에서 미디어/빈 장면 추가 → 비어 있음으로 다음 장면을 추가하세요. 일정·참여 방법을 넣고 각 화면 글이 약 5초씩 보이도록 타임라인에서 맞추세요. 결제 표시가 붙은 요소는 무료 요소로 바꾸세요.', [['Canva 열기', 'https://www.canva.com/']]],
      ['MP4로 내려받기', '오른쪽 위 공유 → 다운로드에서 파일 유형을 MP4 동영상으로 고르고 전체 페이지를 내려받으세요. 화질에서 업그레이드 안내가 나오면 기본 화질로 선택하세요. 저장된 파일을 직접 열고 마지막 장면까지 재생하세요.']
    ],
    prompt: '학교 독서 주간을 알리는 약 15초 가로 영상의 대본을 써 줘. 4월 12일부터 16일까지 점심시간에 도서실에서 진행해. 좋아하는 책 한 권을 골라 읽고 기억에 남은 문장 한 줄을 남기는 행사야. 장면 1은 제목, 장면 2는 날짜·시간·장소, 장면 3은 참여 방법으로 구성해 줘. 각 장면마다 화면에 넣을 문구와 어울리는 그림 또는 배경을 한 줄씩 제안해 줘. 제공하지 않은 일정·인물은 넣지 마.',
    check: '세 장면의 글이 휴대폰에서도 읽히고 날짜·장소가 맞는지 확인하세요. 예시의 첫 화면부터 마지막까지는 소리 없이 글로 읽을 수 있어요.',
    references: [
      ['Canva 동영상 편집 도움말', 'https://www.canva.com/ko_kr/help/creating-and-editing-videos/', '동영상 만들기와 장면 편집'],
      ['Canva MP4 내보내기 도움말', 'https://www.canva.com/en_gb/help/download-as-video/', '다운로드 위치와 기본 화질'],
      ['노안중 연수 기록', '#training-archive', '편집 도구로 발표자료를 만든 실습 영상']
    ],
    training: [
      ['K-MOOC AI 기반 학습 콘텐츠 개발', 'https://www.kmooc.kr/view/course/detail/19996', '5주차 · 텍스트 기반 영상 편집'],
      ['KERIS 종합교육연수원', 'https://cet.keris.or.kr/usr/training/selectTrainingIntroPageVw.do', 'AI·디지털 활용 연수 찾기']
    ]
  },
  'google-forms': {
    label: '설문 · 응답 집계',
    title: '구글 설문지(구글폼) 만들기',
    summary: '수업 만족도 설문을 만들고, 응답자 링크를 보내고, 결과를 구글 시트로 모읍니다.',
    keywords: '구글폼 구글 폼 구글 설문지 Google Forms 신청서 만족도 투표 응답 익명 학생 링크 스프레드시트',
    art: 'assets/pen/catalog/forms.svg',
    preview: `<div class="guide-demo" data-guide-demo>
      <div class="guide-demo-scenes" data-demo-scenes>
        <figure class="guide-demo-scene">
          <div class="demo-window-bar"><span>설문 편집</span><strong>질문</strong><span class="demo-highlight">게시</span></div>
          <div class="demo-window-body">
            <strong>독서 체험 주간 만족도</strong>
            <div class="demo-question"><b>오늘 활동은 어땠나요?</b><span>○ 매우 만족　○ 만족　○ 보통　○ 아쉬움</span></div>
            <span class="demo-highlight">＋ 질문 추가</span>
          </div>
          <figcaption>질문을 넣고, 오른쪽 위에서 게시합니다.</figcaption>
        </figure>
        <figure class="guide-demo-scene" hidden>
          <div class="demo-window-bar"><span>학생 화면</span><strong>독서 체험 주간 만족도</strong></div>
          <div class="demo-window-body">
            <div class="demo-question"><b>오늘 활동은 어땠나요?</b><span>● 만족</span></div>
            <div class="demo-question"><b>다음에 바꾸면 좋을 점</b><span>책 고르는 시간이 더 있으면 좋겠어요.</span></div>
            <span class="demo-highlight">제출</span>
          </div>
          <figcaption>게시한 응답자 링크를 학생 화면에서 열고 제출해 봅니다.</figcaption>
        </figure>
        <figure class="guide-demo-scene" hidden>
          <div class="demo-window-bar"><span>설문 편집</span><strong>응답 1개</strong><span class="demo-highlight">Sheets에 연결</span></div>
          <div class="demo-window-body">
            <div class="demo-question"><b>만족도</b><span>만족 · 1건</span></div>
            <div class="demo-question"><b>개선 의견</b><span>책 고르는 시간이 더 있으면 좋겠어요.</span></div>
          </div>
          <figcaption>응답을 확인하고 구글 시트에 연결합니다.</figcaption>
        </figure>
      </div>
      <div class="guide-demo-controls" role="group" aria-label="구글폼 시연 장면 고르기">
        <button type="button" data-guide-scene="0" aria-pressed="true">질문 만들기</button>
        <button type="button" data-guide-scene="1" aria-pressed="false">학생 화면</button>
        <button type="button" data-guide-scene="2" aria-pressed="false">응답 모으기</button>
      </div>
      <button type="button" class="path-text-link guide-demo-play" data-guide-play>12초 시연 재생</button>
    </div>`,
    result: '문항 2개 · 수업 만족도와 개선 의견',
    evidence: '실습용 화면 재구성 · Google 공식 도움말 기준',
    files: [],
    setup: '만드는 선생님은 Google 계정으로 로그인하세요. 수업 만족도처럼 이름이 필요 없는 설문부터 연습합니다.',
    steps: [
      ['빈 양식 열고 질문 넣기', 'Google 설문지에서 빈 양식을 열고 제목을 적으세요. 오른쪽의 +로 질문을 추가합니다. 보기 중 하나를 고르면 객관식, 여러 개를 고르면 체크박스, 짧은 답을 받으면 단답형을 고르세요. 꼭 필요한 질문에만 필수를 켜세요.', [['Google 설문지 열기', 'https://forms.google.com/']]],
      ['누가 응답할지 정하기', '설정 → 응답에서 이메일 수집과 응답 횟수 설정을 확인하세요. 로그인 없이 답을 받을 수 있는 가상 설문이라면 이메일을 수집하지 않고 응답 횟수 1회 제한을 끕니다. 파일 업로드 질문은 로그인 요구가 생기므로 이 실습에는 넣지 않아요. 설정 → 프레젠테이션에서 결과 요약 공유도 꺼 두세요. 학교 계정의 외부 공유는 관리자 설정에 따릅니다.'],
      ['게시하고 응답자 링크 확인하기', '오른쪽 위 게시 → 관리에서 응답자를 고르고 게시하세요. 학교에서 공개 설문을 허용하는 경우에만 링크가 있는 모든 사용자를 선택합니다. 게시됨 → 응답자 링크 복사를 누르세요. 학생이 쓸 계정이나 로그인하지 않은 창에서 그 링크를 열고 가상 답안 한 건을 제출한 뒤 학교 채널로 공유하세요.'],
      ['응답표 열고 접수 마감하기', '설문지의 응답 탭에서 요약을 봅니다. 표가 필요하면 응답 → 더보기 → 응답 저장 위치 선택에서 새 스프레드시트를 만드세요. 접수가 끝나면 게시됨에서 응답받기를 끄고 저장합니다.'],
      ['퀴즈라면 정답과 점수 넣기', '설문 대신 자동 채점 퀴즈를 만들려면 설정 → 퀴즈로 만들기를 켜고 각 객관식에서 답안·정답·점수를 지정하세요. 점수 공개 시점을 확인하고 예시 답변으로 채점해 보세요.']
    ],
    prompt: '독서 체험 주간이 끝난 뒤 학생들에게 받을 익명 설문 문항 3개를 제안해 줘. 만족도 객관식 1개, 좋았던 활동 객관식 1개, 개선 의견 단답형 1개로 만들어 줘. 문항마다 보기와 필수 여부를 적고, 이름·학번·이메일은 묻지 마. 결과는 표로 보여 줘.',
    promptStep: 0,
    check: '응답 탭에 가상 답안이 들어왔는지 확인하세요. 교사가 보는 응답표의 공유 권한을 점검하고 학생에게는 응답자 링크만 보내세요.',
    references: [
      ['Google 공식 · 설문지 시작하기', 'https://support.google.com/docs/answer/6281888?hl=ko', '빈 양식 열기와 질문 넣기'],
      ['Google 공식 · 게시와 응답자 링크', 'https://support.google.com/docs/answer/2839588?hl=ko', '공유 범위와 로그인 조건'],
      ['Google 공식 · 응답표 연결', 'https://support.google.com/docs/answer/2917686?hl=ko', '응답을 Google Sheets에 저장'],
      ['Google 공식 · 퀴즈 답안과 채점', 'https://support.google.com/docs/answer/7032287?hl=ko', '정답·점수와 공개 시점'],
      ['설문 결과 요약하기', '#task/survey-summary', '응답 건수와 비율을 결과표로 정리'],
      ['Microsoft Forms', '#resource/microsoft-forms', 'Microsoft 365에서 새 양식을 만들고 응답 링크 받기']
    ],
    training: [
      ['배움누리터', 'https://learning.neti.go.kr/', '‘구글 설문’ 또는 ‘디지털 도구’로 검색']
    ]
  }
};

function practiceLink(href, label, className = '', download = false) {
  const newTab = href.startsWith('https:') || (href.startsWith('assets/') && !download);
  const filename = download ? href.split('/').pop() : '';
  const source = download && location.protocol === 'file:' ? localPracticeDownloads[filename] || href : href;
  return '<a href="' + source + '"' + (className ? ' class="' + className + '"' : '') +
    (newTab ? ' target="_blank" rel="noopener"' : '') + (download ? ' download="' + filename + '"' : '') +
    '>' + label + (newTab ? ' <span aria-hidden="true">↗</span>' : '') + '</a>';
}

document.querySelector('#practice-cards').innerHTML = Object.entries(teacherGuides).map(([id, guide]) =>
  '<li><a class="catalog-card" href="#practice/' + id + '"><div class="catalog-art"><img src="' + guide.art +
  '" alt="" width="210" height="144" loading="lazy"></div><div class="catalog-copy"><p class="catalog-area">' +
  guide.label + '</p><h3>' + guide.title + '</h3><p class="catalog-summary">' + guide.summary +
  '</p><div class="catalog-foot"><small>따라 하기</small><span aria-hidden="true">→</span></div></div></a></li>'
).join('');

function renderTeacherGuide(id) {
  const guide = Object.hasOwn(teacherGuides, id) && teacherGuides[id];
  if (!guide) return;
  const links = (items) => '<ul class="practice-references">' + items.map(([label, href, detail]) =>
    '<li>' + practiceLink(href, label, 'path-text-link') + '<span>' + detail + '</span></li>').join('') + '</ul>';
  const screens = (items = []) => items.map(([file, caption]) => {
    const path = 'assets/practice/screens/' + file;
    return '<figure class="practice-screen"><a href="' + path + '" target="_blank" rel="noopener">' +
      '<img src="' + path + '" alt="' + caption + '" loading="lazy"></a><figcaption>' + caption + '</figcaption></figure>';
  }).join('');
  const page = document.querySelector('#practice');
  page.querySelector('video')?.pause();
  page.innerHTML = '<a class="back" href="#learn">‹ AI 배우기</a><header class="pagehead work-pagehead">' +
    '<p class="kicker">' + guide.label + '</p><h1>' + guide.title + '</h1><p>' + guide.summary + '</p>' +
    '<button class="path-text-link practice-jump" type="button">따라 하기 시작 ↓</button></header>' +
    '<div class="practice-layout"><aside class="practice-result" aria-labelledby="practice-result-title">' +
    '<h2 id="practice-result-title">' + (guide.promptStep === 0 ? '화면 시연' : '완성 예시') + '</h2>' + guide.preview + '<p>' + guide.result + '</p>' +
    '<p class="practice-evidence">' + guide.evidence + '</p><div class="practice-actions">' +
    (guide.studentUrl ? practiceLink(guide.studentUrl, '학생용 링크 열기', 'action primary') : '') + guide.files.map(([label, file, download]) =>
      practiceLink('assets/practice/' + file, label, 'action', download)).join('') + '</div></aside>' +
    '<section class="practice-instructions" aria-labelledby="practice-steps-title"><h2 id="practice-steps-title" tabindex="-1">따라 하기</h2>' +
    '<p>' + guide.setup + '</p><ol class="practice-steps">' + guide.steps.map(([title, detail, tools], index) =>
      '<li><h3>' + title + '</h3><p>' + detail + '</p>' +
      (tools ? '<div class="practice-actions">' + tools.map(([label, href]) => practiceLink(href, label, 'action')).join('') + '</div>' : '') +
      (index === (guide.promptStep ?? 1) ? '<div class="practice-prompt"><button type="button" class="action primary" id="copy-practice-prompt">' + (guide.promptStep === 0 ? 'AI로 문항 만들기 · 요청문 복사' : '요청문 복사') + '</button>' +
        '<p class="note" id="practice-copy-status" role="status"></p><details id="practice-prompt"><summary>요청문 보기</summary><pre>' +
        guide.prompt + '</pre></details></div>' : '') + screens(guide.screens?.[index + 1]) + '</li>'
    ).join('') + '</ol><div class="practice-check"><h3>저장 후 확인</h3><p>' + guide.check + '</p></div></section></div>' +
    '<div class="practice-more"><section><h2>관련 자료</h2>' + links(guide.references) + '</section>' +
    '<section><h2>연수에서 더 배우기</h2>' + links(guide.training) +
    '<a class="path-text-link" href="#training">다른 교원 연수 찾기 →</a></section></div>';
}

document.querySelector('#practice').addEventListener('click', (event) => {
  if (event.target.closest('.practice-jump')) {
    const heading = document.querySelector('#practice-steps-title');
    heading.focus();
    heading.scrollIntoView({ block: 'start' });
  }
  if (event.target.closest('#copy-practice-prompt')) {
    copyPrompt('#practice pre', '#practice-copy-status', document.querySelector('#practice-prompt'));
  }
});
