'use strict';

const books = [
  {
    id: 'geometry', kind: 'handout', tone: 'sage', area: '수학 · 중학교',
    title: '원기둥 부피 학습지', format: 'PDF 학습지', by: '수업서가 실습 예시',
    text: '반지름과 높이가 표시된 원기둥을 보고 부피를 구하는 한 장짜리 학습지입니다.',
    image: 'geometry.png', alt: '반지름 3cm, 높이 8cm가 표시된 원기둥 문제',
    download: 'assets/geometry.pdf', button: 'PDF 내려받기',
    access: '계정 없이 다운로드 · 무료',
    steps: ['원기둥의 반지름과 높이를 정합니다. 예시는 3cm와 8cm입니다.', '사용하는 AI에 “중학교 원기둥 부피 문제 한 개를 만들어줘. 반지름 3cm, 높이 8cm, 단위는 cm³. 학생용과 정답을 따로 적어줘.”라고 요청합니다.', '부피가 72π cm³인지 검산합니다. 학생용만 학교에서 쓰는 문서 편집기에 붙여 넣고 PDF로 저장합니다.']
  },
  {
    id: 'quiz', kind: 'activity', grades: ['middle'], tone: 'sand', area: '과학 · 중학교',
    title: '상태 변화 과학 퀴즈', format: '학생용 퀴즈', by: '수업서가 실습 예시 · ToolGenie',
    text: '얼음이 물로 변하는 까닭처럼 교과서에서 배운 상태 변화를 온라인 퀴즈로 확인합니다.',
    url: 'https://toolgenie.org/quiz-maker#q=1.eJydkU9LG0EUwL_K4x2khUEaj3vxI_TgRZAcFKX0ILZFBREh4koXk0NSdnUNu7KBrCKkMLqbdgJ78uPMe_sdZDJr0kQPNqd5A-_P7_3eMR6iUxO4jw5yv1MDnRVlcA1Pf4EGBd95HIfAZ6flWQSUNcprHwVuo4NangINFCeRyaDmkGMXdJZQqoB-9YEDl25CWDvY2v26D0vw5cfm9s4Hk_4nKoNQZwnwg8tJ23yU_EhpAeS5lObsKu76yyjwOzobx_jNoF0WHLc4zoHORxy4Yzjza4d04Vdk42iQ89VPjpWWDe76qyjwCB3cRYF76GwgR8MyyFEgxx2dJSYIenYrraQJ6gI30fkkcMdsmSX8mGvZAA56_JhTLwKSPjVa07F8c05Nj5r9ZTwRFa4X8m2slTSVNChI3nNXLQZ8MbJ4E86K3HLWKk4lF-GsLBq7l_apJP8vZeVOvPJrKVcspWUzlNbre21Oy8ZrvlVmIgvxT4M5yM8ocH32vgu3nhi88yhVU3NzbXygoAW6-P1yl7QA_SB5dP8Oxuq2syNe3PFVm107pRfNj40nmPWTZ8_JH1M',
    button: '학생용 퀴즈 열기', access: '학생 링크 · 로그인 없이 열기',
    related: '#practice/coding', relatedLabel: 'AI로 퀴즈 직접 만들기',
    steps: ['중학교 상태 변화 단원에서 확인할 개념 세 가지를 고릅니다.', 'AI에 “융해, 기화, 응결을 구분하는 4지선다 문제를 하나씩 만들어줘. 정답과 오답 이유도 써줘.”라고 요청하고 교과서 기준으로 검토합니다.', 'ToolGenie Quiz Maker에서 문제와 선택지를 넣고 학생용 링크를 복사합니다. 시크릿 창에서 그 링크를 열고 답을 제출해 봅니다.']
  },
  {
    id: 'geometry-studio', kind: 'tool', grades: ['elementary', 'middle', 'high'], tone: 'clay', area: '수학 · 도형',
    title: '기하공방', format: '교사 제작 앱', by: '도로로롱 · 도름스',
    text: '수업에서 시험지와 활동지에 넣을 도형 그림을 만드는 교사 제작 앱입니다.',
    url: 'https://dorms.school/apps/cfe4c10b-b184-4b33-ac00-6b4f56fef462',
    button: '제작자 원본 열기', access: '실행 조건은 도름스 원문 참고',
    use: '도형 조건을 블록으로 정하고 그린 결과를 한글 시험지나 활동지에 붙입니다.'
  },
  {
    id: 'skate', kind: 'activity', grades: ['middle', 'high'], tone: 'stone', area: '과학 · 중학교',
    title: '에너지 스케이트 공원', format: '과학 시뮬레이션', by: 'PhET · University of Colorado Boulder',
    text: '트랙 위 스케이터를 움직여 운동에너지, 위치에너지, 마찰에 따른 변화를 비교합니다.',
    image: 'skate.jpg', alt: '스케이트 트랙과 오른쪽 에너지 그래프',
    url: 'https://phet.colorado.edu/ko/simulations/energy-skate-park',
    button: 'PhET 실험 열기', access: '웹에서 무료로 실험',
    related: '#lab', relatedLabel: '실험 장면 비교',
    demo: ['3:50 스케이터 실험 장면', 'https://www.youtube.com/watch?v=ZvqJP_wJjEo&t=230s', 'Step by Step Science · 영어 · PhET 기본 버전'],
    credit: '<a href="https://phet.colorado.edu/en/licensing/" target="_blank" rel="noopener">PhET 화면 · CC BY-NC 4.0</a>',
    steps: ['시뮬레이션에서 그래프 화면을 엽니다.', '스케이터를 높은 위치에서 출발시켜 트랙 맨 아래에서 어떤 에너지가 커지는지 봅니다.', '같은 출발점에서 마찰을 높여 다시 실험하고, 열에너지와 스케이터의 높이를 비교합니다.']
  },
  {
    id: 'cheer', kind: 'school', grades: ['high'], tone: 'gray', area: '학교생활 · 응원 활동',
    title: '수능 응원 공간', format: '교사 제작 웹앱', by: 'thecozyforest · 도름스',
    text: '선후배가 수능 응원 메시지를 한곳에 모아 보는 학교 웹앱입니다.',
    url: 'https://dorms.school/apps/ea030435-2b3b-4920-901f-7bdb6ff672de',
    button: '제작자 게시물 열기', access: '공개 소스 · 운영에 필요한 환경은 원본 확인',
    use: '학생에게 공개하기 전 교사가 학교 이름과 날짜를 바꿔 보고, 원본 안내에서 메시지 저장·관리 방식을 확인합니다.',
    source: 'https://github.com/thecozyforest/suneung-cheer-space'
  },
  {
    id: 'hyungame', kind: 'activity', grades: ['elementary'], tone: 'violet', area: '여러 교과 · 초등학교',
    title: '현게임', format: '교과 복습 게임', by: '교사투자동행 · 교사 제작',
    text: '초등 교과 복습에 쓸 퀴즈와 보드게임을 고를 수 있습니다.',
    url: 'https://www.hyungame.com/arcade/', button: '제작자 게임 목록 열기',
    access: '게임마다 사용 조건을 원본에서 확인',
    use: '복습할 개념을 하나 골라 게임을 찾으세요. 수업 전 교사 화면에서 난이도와 진행 방식을 먼저 살펴보세요.'
  },
  {
    id: 'ebsmath', kind: 'activity', grades: ['elementary', 'middle', 'high'], tone: 'clay', area: '수학 · 초·중·고',
    title: 'EBSMath', format: '단원별 영상·게임', by: '한국교육방송공사 EBS',
    text: '학년과 단원을 골라 수학 개념 영상, 게임, 문제를 찾을 수 있습니다.',
    url: 'https://www.ebsmath.co.kr/', button: 'EBSMath 자료 찾기',
    access: '공식 소개 기준 무료 · 개별 자료 이용 조건은 원문 참고',
    use: '중학교 1학년 정수와 유리수 단원에서 활동을 하나 고르고, 게임 뒤에 풀이 방법을 설명하게 해보세요.',
    source: 'https://www.ebsmath.co.kr/introduce/mathIntroduce', sourceLabel: 'EBSMath 공식 소개'
  },
  {
    id: 'kosis', kind: 'activity', grades: ['elementary', 'middle'], tone: 'sage', area: '사회·수학 · 초·중학교',
    title: 'KOSIS 통계놀이터', format: '공개 통계 그래프', by: '국가통계포털 KOSIS',
    text: '인구, 초등학생 수, 재활용품 배출량을 실제 통계 그래프로 비교합니다.',
    url: 'https://kosis.kr/edu/visualStats/index.do', button: '비주얼 통계 열기',
    access: '공개 그래프 열람 · 클래스룸 이용 조건은 원문 참고',
    use: '지역별 인구 변화 그래프에서 두 지역을 골라 어떤 시점부터 차이가 커지는지 말해 보세요.'
  }
];
const workApps = [
  {
    id: 'hours', kind: 'work-app', tone: 'gray', area: '교무 · 시간표',
    title: '더 시수 플랜', format: '시수 배정 도구', by: '갈루아 · 도름스',
    text: '교과협의회에서 교사별 시수 안을 비교하고 배정표를 엑셀로 받습니다.',
    access: '원문 안내 기준 설치·가입 불필요',
    url: 'https://dorms.school/apps/710897e4-e079-4de7-8d9b-d74408a07bf7',
    button: '도름스 제작자 글 열기',
    steps: ['첫 시도는 가상의 교사 A·B·C, 총 6개 학급으로 작게 잡습니다.', 'Claude에 “교사별 최대 시수를 넣고 배정 결과를 CSV로 저장하는 HTML 한 파일을 만들어줘. 입력은 브라우저 밖으로 보내지 마.”라고 요청합니다.', '예상 시수의 합계와 배정표의 합계가 같은지 손으로 계산해 보고, 같은 반이 중복 배정되면 오류가 표시되는지 확인합니다.'],
    aiTools: ['claude','prompt'],
    use: '학년별 학급 수, 반당 시수, 교사 수를 넣고 배정 기준을 바꿔 안을 비교합니다.'
  },
  {
    id: 'event-enrollment', kind: 'work-app', tone: 'clay', area: '행사 · 신청 관리',
    title: '교내행사 수강신청 프로그램', format: '행사 신청 앱', by: '지구별 · 도름스',
    text: '교내 특강이나 체험활동의 신청을 받고 확정·예비 명단을 정리합니다.',
    access: '도름스 교사 인증 필요',
    url: 'https://dorms.school/apps/752e1c63-2da0-49c4-aaee-dc84f29e409b',
    button: '도름스 제작자 글 열기'
  },
  {
    id: 'room-reservation', kind: 'work-app', tone: 'sand', area: '교무 · 시설 관리',
    title: '시설 예약 프로그램', format: '특별실 예약 자료', by: '똑딱에듀 · 도름스',
    text: '특별실의 정규 수업 시간과 예약을 함께 확인할 때 참고할 수 있는 자료입니다.',
    access: '첨부와 재사용 조건은 도름스 원문에서 확인',
    url: 'https://dorms.school/apps/requests/p/9510eb5e-9b1f-4a8d-b579-89fc8a4eddf4',
    steps: ['예약할 특별실 하나, 요일별 정규 수업 시간과 비는 시간을 가상 데이터로 정합니다.', 'Claude에 “주간표에서 빈 시간만 신청할 수 있는 HTML 초안을 만들어줘. 같은 시간에 두 번 신청하면 알려줘.”라고 요청합니다.', '중복 신청과 예약 취소를 시험합니다. 여러 교사가 같은 표를 쓰려면 결과를 저장하고 사용자 권한을 확인할 별도 환경이 필요합니다.'],
    aiTools: ['claude','prompt'],
    button: '도름스 완료 사례와 자료 열기'
  },
  {
    id: 'calendar', kind: 'work-app', tone: 'sage', area: '교무 · 일정 공유',
    title: '학년 일정 함께 보기', format: '공유 캘린더', by: 'Google Calendar 공식',
    text: '학년 행사와 제출 기한을 별도 캘린더에 모아 동료와 공유합니다.',
    url: 'https://support.google.com/calendar/answer/37082?hl=ko', button: '공식 공유 방법 보기',
    access: 'Google 계정으로 설정 · 학교 계정의 공유 범위는 관리자 설정에 따름',
    steps: ['컴퓨터에서 학년 업무용 캘린더를 만들고 가상 일정 하나를 넣습니다.', '설정에서 특정 사용자 또는 그룹에 공유하고 필요한 열람 권한을 고릅니다.', '동료 계정으로 일정이 열리는지 확인한 뒤 행사와 제출 기한을 옮깁니다.']
  },
  {
    id: 'clovanote', kind: 'work-app', tone: 'clay', area: '교무 · 회의 기록',
    title: '클로바노트', format: '녹음·음성 기록', by: '네이버 공식',
    text: '회의 음성을 글로 바꾸고, 기록과 요약을 파일로 받습니다.',
    url: 'https://clovanote.naver.com/', button: '클로바노트 열기',
    access: '로그인 후 사용 · 회의 녹음은 참석자 동의 후 진행',
    use: '가상 회의 음성으로 시험하고, 실제 회의의 담당자와 기한은 원래 발언과 대조합니다.',
    demo: ['1:51 녹음 파일을 글로 바꾸기', 'https://www.youtube.com/watch?v=4Nqs1OKjaz8&t=111s', '시간기획자 최민정 · 한국어'],
    source: 'https://help.naver.com/service/24269/bookmark/12831?osType=PC', sourceLabel: '네이버 공식 파일 다운로드 방법'
  }
];
const directory = [
  {
    id: 'forms', kind: 'maker', tone: 'sage', area: '학교 업무 · 신청·설문',
    title: '구글 설문지(구글폼)', format: '만드는 도구', by: 'Google 공식',
    text: '신청서와 설문을 만들고 응답을 표로 모읍니다.',
    access: '만들려면 Google 계정 필요 · 응답자의 로그인 조건은 공유 설정에 따름',
    url: 'https://forms.google.com/', button: 'Google 설문지 열기',
    related: '#practice/google-forms', relatedLabel: '만들기부터 응답 확인까지',
    source: 'https://support.google.com/docs/answer/2839588?hl=ko', sourceLabel: 'Google 공식 · 응답자 링크 공유'
  },
  {
    id: 'microsoft-forms', art: 'forms', kind: 'maker', tone: 'gray', area: '학교 업무 · 신청·설문',
    title: 'Microsoft Forms', format: '만드는 도구', by: 'Microsoft 공식',
    text: 'Microsoft 계정으로 설문이나 퀴즈를 만들고 응답 링크를 보냅니다.',
    access: '작성자는 Microsoft 계정 필요 · 학생 응답 권한은 조직과 양식 설정에 따름',
    url: 'https://forms.office.com/', button: 'Microsoft Forms 열기',
    related: '#practice/google-forms', relatedLabel: '구글 설문지 사용법',
    demo: ['새 양식에 문항 넣기', 'https://www.youtube.com/watch?v=2B_Q2jY46pY', 'Microsoft 공식 · 영어'],
    steps: ['새 양식을 열고 제목과 질문을 넣습니다.', '응답 수집에서 응답할 수 있는 사람을 확인하고 링크를 복사합니다.', '학생이 사용할 계정으로 시험 응답을 한 뒤 응답 탭에서 들어왔는지 확인합니다.'],
    use: '응답할 수 있는 사람을 고르는 방법은 Microsoft 공식 도움말을 참고하세요.',
    source: 'https://support.microsoft.com/ko-kr/forms/send-a-form-and-collect-responses', sourceLabel: 'Microsoft 공식 · 응답 링크 받기'
  },
  {
    id: 'twine', kind: 'maker', tone: 'gray', area: '국어·사회 · 이야기 만들기',
    title: 'Twine', format: '만드는 도구', by: 'Twine 공식',
    text: '학생의 선택에 따라 이야기가 달라지는 활동을 만들고 HTML로 저장합니다.',
    access: '웹 편집기 무료', url: 'https://twinery.org/2/', button: 'Twine 편집기 열기',
    demo: ['선택에 따라 갈라지는 이야기 만들기', 'https://www.modernartoxford.org.uk/mao-studio/blog/twine-for-beginners', 'Modern Art Oxford · Mel Frances · 영어'],
    steps: ['웹 편집기에서 새 이야기를 엽니다.', '첫 장면에 선택지를 두 개 넣고 각 선택이 다음 장면으로 가게 연결합니다.', 'Play로 모든 경로를 확인한 뒤 HTML로 내보냅니다.']
  },
  {
    id: 'piskel', kind: 'maker', tone: 'sand', area: '미술·정보 · 픽셀 애니메이션',
    title: 'Piskel', format: '만드는 도구', by: 'Piskel 공식',
    text: '픽셀 그림을 프레임별로 그려 간단한 애니메이션을 만들고 GIF로 저장합니다.',
    access: '웹 편집기 무료', url: 'https://www.piskelapp.com/', button: 'Piskel 원본 열기'
  },
  {
    id: 'dorms', kind: 'site', tone: 'sage', area: '교사가 만든 앱과 활용 사례',
    title: '도름스', format: '추천 사이트', by: '도름스',
    text: '교사가 공개한 앱과 교실 활용 사례를 찾을 수 있습니다.',
    access: '로그인·교사 인증·이용 범위는 게시물마다 다름', url: 'https://dorms.school/apps', button: '도름스 앱·자료 열기',
    related: '#dorms', relatedLabel: '수업서가에서 검색하고 따라 하기',
    source: 'https://dorms.school/notice/creator-protection-guide', sourceLabel: '도름스 이용·보호 안내'
  },
  {
    id: 'picl', kind: 'site', tone: 'clay', area: '학교급·과목별 수업 사례',
    title: '피클 PICL', format: '추천 사이트', by: 'PICL',
    text: '다른 선생님이 구성한 수업을 교과와 학년으로 찾아봅니다.',
    access: '수업 사례 검색 화면 공개 · 저장·제작 조건은 원본 확인', url: 'https://www.picl.fun/search?defaultActiveItem=LESSON&orderType=UPDATE', button: '피클에서 수업 찾기',
    use: '모두의 수업디자인에서 학교급·과목·성취기준을 고르고, 차시 순서와 사용한 도구를 살펴보세요.'
  },
  {
    id: 'phet', art: 'skate', kind: 'site', tone: 'sage', area: '과학·수학 · 가상 실험',
    title: 'PhET 시뮬레이션 모음', format: '추천 사이트', by: 'University of Colorado Boulder',
    text: '빛, 힘, 전기 등 직접 관찰하기 어려운 현상을 화면에서 실험합니다.',
    access: '시뮬레이션 무료 · 교사용 활동 자료는 로그인 요구 가능',
    url: 'https://phet.colorado.edu/ko/simulations/filter', button: 'PhET 실험 찾기',
    related: '#resource/skate', relatedLabel: '에너지 실험 예시 보기',
    use: '필터에서 교과와 학교급을 고르고, 실험 하나에서 학생이 바꿀 조건 한 가지를 정해 보세요.'
  },
  {
    id: 'ebsmath-site', art: 'ebsmath', kind: 'site', tone: 'clay', area: '수학 · 교과 단원',
    title: 'EBSMath 수학 자료', format: '추천 사이트', by: '한국교육방송공사 EBS',
    text: '수학 단원에 맞는 개념 영상과 게임, 교사용 자료를 찾습니다.',
    access: '공식 서비스 무료 · 학습 기록 등 개별 기능은 원본 확인',
    url: 'https://www.ebsmath.co.kr/', button: 'EBSMath 들어가기',
    use: '학교급과 학년을 고른 뒤 단원 이름으로 검색하세요. 설명 영상이나 복습 활동을 하나 골라 학생용 기기에서 열어 보세요.',
    source: 'https://www.ebsmath.co.kr/introduce/mathIntroduce', sourceLabel: 'EBSMath 공식 소개'
  },
  {
    id: 'geogebra', art: 'geometry-studio', kind: 'site', tone: 'stone', area: '수학 · 함수·기하',
    title: 'GeoGebra 수학 활동', format: '추천 사이트', by: 'GeoGebra 커뮤니티',
    text: '점을 옮기거나 값을 바꾸면서 그래프와 도형의 변화를 볼 수 있는 활동을 찾습니다.',
    access: '공개 활동 무료 열람 · 수업 만들기와 활동별 조건은 원본 확인',
    url: 'https://www.geogebra.org/materials?lang=ko', button: 'GeoGebra 자료 찾기',
    use: '자료에서 함수 또는 기하를 고르세요. 예를 들어 이차함수를 검색하고, 계수를 바꿀 때 그래프가 어떻게 달라지는지 살펴보세요.',
    source: 'https://help.geogebra.org/hc/en-us/articles/8823429816221-Find-GeoGebra-Resources', sourceLabel: 'GeoGebra 공식 · 자료 찾기'
  },
  {
    id: 'edunet', art: 'school-ai-guide', kind: 'site', tone: 'sand', area: '여러 교과 · 공공 수업 자료',
    title: '에듀넷 교과 자료', format: '추천 사이트', by: '한국교육학술정보원 KERIS',
    text: '학년과 교과에 맞는 수업 자료와 평가 자료를 찾습니다.',
    access: '공개 자료와 로그인 필요한 서비스가 있음 · 자료별 이용 조건 확인',
    url: 'https://www.edunet.net/', button: '에듀넷에서 자료 찾기',
    use: '에듀넷에서 단원이나 성취기준으로 검색하고, 원자료의 학교급과 이용 범위를 확인하세요.',
    source: 'https://info.edunet.net/', sourceLabel: '에듀넷 공식 소개'
  },
  {
    id: 'school-ai-guide', kind: 'site', tone: 'sage', area: '학교 행정 · AI 활용',
    title: '학교 행정 AI 활용 안내서', format: '교육청 공개 가이드', by: '인천광역시교육청',
    text: '학교 행정실에서 생성형 AI를 쓸 때 참고할 방법과 사례를 담았습니다.',
    url: 'https://www.ice.go.kr/ice/na/ntt/selectNttInfo.do?mi=10969&nttSn=3339686', button: '교육청 게시물 열기',
    access: '공개 게시물의 첨부 PDF',
    use: '원문 게시물의 첨부를 열고 필요한 업무 사례를 찾아보세요.'
  },
  {
    id: 'linear-worksheet', kind: 'handout', tone: 'sage', area: '수학 · 중학교',
    title: '기울기와 y절편 활동지', format: 'PDF 학습지', by: '수업서가 실습 예시',
    text: '일차함수의 기울기와 y절편을 확인하는 10분 활동지입니다.',
    image: 'examples/worksheet.webp', alt: '기울기와 y절편을 묻는 객관식 문항이 있는 학생용 활동지',
    download: 'assets/examples/worksheet.pdf', button: '활동지 PDF 받기',
    access: '계정 없이 다운로드 · 무료',
    archive: true, example: 'worksheet'
  },
  {
    id: 'linear-plan', kind: 'handout', tone: 'clay', area: '수학 · 중학교',
    title: '일차함수 45분 수업안', format: 'PDF 수업안', by: '수업서가 실습 예시',
    text: '기울기와 y절편을 가르치는 수업의 도입·탐구·정리 시간을 한 표로 볼 수 있습니다.',
    image: 'examples/lesson-plan-poster.webp', alt: '도입부터 평가까지 시간과 교사·학생 활동을 정리한 수업안',
    download: 'assets/examples/lesson-plan.pdf', button: '수업안 PDF 받기',
    access: '계정 없이 다운로드 · 무료',
    archive: true, example: 'plan'
  }
];
const office = {
  id: 'hwp', kind: 'handout', tone: 'gray', area: '학교 업무 · 표 편집',
  title: '웹 표를 편집 가능한 한글 표로', format: 'HWPX 서식', by: '수업서가 실습 예시',
  text: '한글에서 셀 안의 글자와 표 모양을 바꿀 수 있는 예시입니다.',
  image: 'hwp.png', alt: '한글에서 편집할 수 있는 학교 업무 표 예시',
  download: 'assets/office-table.hwpx', button: 'HWPX 내려받기',
  access: '파일 무료 · HWPX를 열 수 있는 한글 필요',
  steps: ['예시 HWPX를 한글에서 엽니다.', '바꿀 범위만 선택해 붙여넣습니다. 웹에서 가져온 글이 한 셀에 전부 들어갔다면 내용을 열과 행으로 나눕니다.', '셀마다 내용이 들어갔는지 확인하고 다른 이름으로 저장합니다.']
};
const find = (selector) => document.querySelector(selector);
const sections = [...document.querySelectorAll('.view')];
const track = find('#shelf-row');
const libraryCategories = find('#library-categories');
const librarySearch = find('#library-search');
const libraryQuery = find('#library-query');
libraryCategories.append(...[...document.querySelectorAll('.rail [data-section="library"] a')].map((link) => {
  const copy = link.cloneNode(true);
  copy.removeAttribute('data-rail');
  return copy;
}));
const filters = [...document.querySelectorAll('[data-filter]')];
let libraryReturn = '';

function external(href, label, className = 'action') {
  return '<a class="' + className + '" href="' + href + '" target="_blank" rel="noopener">' + label + ' ↗</a>';
}

function catalogImage(book) {
  return '<img src="assets/pen/catalog/' + (book.art || book.id) + '.svg" width="139" height="96" alt="" loading="lazy" decoding="async">';
}

function catalogCard(book, heading = 'h2') {
  const art = book.image
    ? '<img src="assets/' + book.image + '" width="139" height="96" alt="' + book.alt + '" loading="lazy" decoding="async">'
    : catalogImage(book);
  return '<a class="catalog-card" href="#resource/' + book.id + '"><span class="catalog-art tone-' + book.tone +
    (book.image ? ' catalog-preview' : '') + '">' + art + '</span><div class="catalog-copy"><p class="catalog-area">' + book.area +
    '</p><' + heading + '>' + book.title + '</' + heading + '><p class="catalog-summary">' + book.text +
    '</p><div class="catalog-foot"><small>' + book.by + '</small><span class="catalog-open" aria-hidden="true">상세 보기 ›</span></div></div></a>';
}

const appList = ['geometry-studio', 'hyungame', 'skate', 'quiz', 'cheer', 'ebsmath', 'kosis']
  .map((id) => books.find((book) => book.id === id));
const handouts = [...books.filter((item) => item.kind === 'handout' && !item.archive), office, ...directory.filter((item) => item.kind === 'handout')];
find('#archive-examples').innerHTML = books.filter((item) => item.archive).map((item) =>
  '<li>' + catalogCard(item, 'h3') + '</li>').join('');

function renderFeaturedApps() {
  const selected = ['hours', 'calendar', 'clovanote'];
  find('#featured-apps').innerHTML = selected.map((id) => catalogCard(workApps.find((app) => app.id === id), 'h3')).join('');
}

function libraryHash({ purpose = 'all', query = '', grade = '' } = {}) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (grade && purpose !== 'handout') params.set('grade', grade);
  return '#library' + (purpose === 'all' ? '' : '/' + purpose) + (params.size ? '?' + params : '');
}

function renderLibrary(purpose, query, grade) {
  const search = query.trim().toLocaleLowerCase();
  const words = search.split(/\s+/).filter(Boolean);
  const type = ['catalog', 'handout', 'maker', 'site', 'work-app'].includes(purpose) ? purpose : 'all';
  const isApps = type === 'all';
  const apps = {
    all: appList, catalog: [...appList, ...workApps, ...handouts, ...directory.filter((item) => item.kind !== 'handout')],
    handout: handouts, 'work-app': workApps, maker: directory.filter((item) => item.kind === 'maker'),
    site: directory.filter((item) => item.kind === 'site')
  }[type];
  const list = apps.filter((book) => (!isApps || purpose === 'all' || book.kind === purpose) &&
    (!grade || book.grades?.includes(grade)) &&
    words.every((word) => [book.title, book.area, book.by, book.text, book.format, book.keywords].join(' ').toLocaleLowerCase().includes(word)));
  filters.forEach((link) => {
    link.href = libraryHash({ purpose: link.dataset.filter, query });
  });
  for (const link of libraryCategories.querySelectorAll('[data-filter]')) {
    if (link.dataset.filter === type) link.setAttribute('aria-current', purpose === type ? 'page' : 'location');
    else link.removeAttribute('aria-current');
  }
  if (libraryQuery.value !== query) libraryQuery.value = query;
  find('#maker-guide').hidden = type !== 'maker';
  find('#app-filters').hidden = !isApps;
  find('#library-sources').hidden = type !== 'all' && type !== 'catalog';
  find('#app-demo-link').hidden = !isApps;
  find('#app-purpose').value = isApps ? purpose : 'all';
  find('#app-grade').value = grade;
  const reset = find('#reset-filters');
  reset.href = libraryHash({ purpose: type });
  reset.hidden = !grade && !query && purpose === type;
  track.innerHTML = list.map((book) => '<li>' + catalogCard(book) + '</li>').join('');
  const count = (isApps ? '앱 ' : '자료 ') + list.length + '개';
  const focusLabels = [find('#app-purpose'), find('#app-grade')].filter((field) => field.selectedIndex > 0)
    .map((field) => field.selectedOptions[0].text);
  const category = libraryCategories.querySelector('[aria-current]')?.textContent || '수업 앱·게임';
  find('#library-selection').textContent = ['보는 자료 ' + category, ...focusLabels].join(' · ');
  find('#shelf-status').textContent = search ? '“' + query + '” 검색 결과 · ' + count : count;
  find('#no-books').hidden = list.length > 0;
  track.hidden = list.length === 0;
}

function renderResource(book) {
  const category = ['work-app', 'handout', 'maker', 'site'].includes(book.kind) ? book.kind : 'all';
  const back = book.archive ? '#training-archive' : libraryReturn || libraryHash({ purpose: category });
  const primary = book.download
    ? '<a class="action primary" href="' + book.download + '" download>' + book.button + '</a>'
    : external(book.url, book.button, 'action primary');
  const preview = book.image ? '<img src="assets/' + book.image + '" alt="' + book.alt + '">' : catalogImage(book);
  const displayedPreview = book.archive ? '<a href="assets/' + book.image + '" target="_blank" rel="noopener" aria-label="' +
    book.title + ' 미리보기 크게 보기">' + preview + '</a>' : preview;
  const related = book.related ? '<a class="action" href="' + book.related + '">' + book.relatedLabel + '</a>' : '';
  const process = book.example ? '<a class="action" href="#resource/' + book.id + '?process=1">만드는 과정 보기</a>' : '';
  const caption = book.credit || (book.image ? '완성 예시' : '수업서가 소개 그림');
  const guides = book.aiTools ? '<p class="related-glossary">사용 도구 ' + book.aiTools.map((id) =>
    '<a class="wiki" href="#term/' + id + '">' + (glossary[id]?.title || id) + '</a>').join(' · ') + '</p>' : '';
  const making = book.steps
    ? '<details><summary>' + (book.aiTools ? 'AI로 비슷하게 만들기' : book.id === 'skate' ? '실험 순서' : '만드는 법') + '</summary>' + guides + '<ol><li>' + book.steps.join('</li><li>') + '</li></ol></details>'
    : '';
  const original = book.source
    ? '<p class="source-note">' + external(book.source, book.sourceLabel || '원본 코드와 설정 안내', 'path-text-link') + '</p>' : '';
  const demo = book.demo ? '<div class="source-demo"><p class="source-demo-credit">' + book.demo[2] +
    '</p><div class="path-actions">' + external(book.demo[1], book.demo[0], 'action') + '</div></div>' : '';
  const resourceView = find('#resource');
  resourceView.querySelector('video')?.pause();
  resourceView.innerHTML =
    '<a class="back" href="' + back + '">‹ ' + (book.archive ? '노안중 연수 기록' : '앱·자료실') + '</a>' +
    '<div class="detail"><div class="detail-copy"><header class="pagehead"><p class="kicker">' + book.area +
    '</p><h1>' + book.title + '</h1><p>' + book.text + '</p></header><p class="resource-access"><strong>이용 조건</strong> ' + book.access +
    '</p><div class="resource-actions">' + primary + related + process + '</div><div class="resource-method">' +
    demo + making + original + (book.use ? '<p class="use-note">' + book.use + '</p>' : '') +
    '</div><dl><dt>제작·출처</dt><dd>' + book.by + '</dd><dt>형식</dt><dd>' + book.format +
    '</dd></dl></div><figure class="detail-preview' + (book.image ? '' : ' detail-drawing tone-' + book.tone) + '">' +
    displayedPreview + '<figcaption>' + caption + '</figcaption></figure></div>' +
    (book.example ? '<section class="result-showcase resource-process" aria-labelledby="resource-process-title">' +
      '<div class="result-showcase-head"><h2 id="resource-process-title">관련 제작 시연</h2></div>' +
      '<div class="result-preview-content"></div></section>' : '');
  if (book.example) renderResultShowcase(find('.resource-process'), book.example);
}

const assistantGuides = [
  { title: '공문에서 할 일 찾기', terms: '공문 지침 요약 제출 기한', subtitle: 'NotebookLM · 노안중 안내서', href: 'https://zln02.github.io/noan-ai/#02' },
  { title: '문서 검토받기', terms: '오타수정 맞춤법 문서 검토', subtitle: 'JNE GPT · 노안중 안내서', href: 'https://zln02.github.io/noan-ai/#01b' },
  { title: '회의록 정리하기', terms: '회의록 회의 녹음 할일 정리', subtitle: 'JNE GPT · 노안중 안내서', href: 'https://zln02.github.io/noan-ai/#04' },
  { title: '노안중 업무별 안내서', terms: '가정통신문 공문 회의록 학교 업무 오타수정 맞춤법 검토 문서 쓰기', subtitle: '노안중 · 공문·문서와 가정통신문 작성 안내', href: 'https://zln02.github.io/noan-ai/#gGuideTitle' },
  { title: '아이모두 사용법', terms: '전남 아이모두 AI 접속 처음', subtitle: '노안중 · 교육청 플랫폼 접속과 도구 찾기', href: 'https://zln02.github.io/noan-ai/iamodu/' },
  { title: 'ChatGPT 첫 대화', terms: 'GPT ChatGPT AI 처음 챗지피티', subtitle: 'OpenAI · 접속과 첫 질문', href: 'https://help.openai.com/ko-kr/articles/12677804-what-is-chatgpt-faq' },
  { title: 'Claude 시작하기', terms: 'Claude AI 처음 클로드', subtitle: 'Anthropic · 첫 요청과 서비스 사용 안내', href: 'https://support.claude.com/ko/articles/8114491-claude-%EC%8B%9C%EC%9E%91%ED%95%98%EA%B8%B0' },
  { title: '도름스 앱·게임 찾기', terms: '도름스 공유 학생 링크 오락실 게임 교사 앱 기준', subtitle: '앱·자료실 · 앱·게임을 고르고 실행하는 순서', href: '#dorms' },
  { title: '새 연수 찾기', terms: '연수 신청 모집 기간 강좌 교원 직무', subtitle: '수업서가 · 원문을 확인한 강좌와 기관 링크', href: '#training' }
];

function showSources(query) {
  const terms = query.toLowerCase().match(/[a-z0-9]+|[가-힣]{2,}/g) || [];
  const index = [...books, ...workApps, ...directory, office].map((item) => ({
    title: item.title,
    terms: [item.title, item.area, item.format, item.text, item.access].join(' '),
    subtitle: item.by + ' · ' + item.access,
    href: '#resource/' + item.id
  })).concat(Object.entries(workflows).map(([id, item]) => ({
    title: item.title,
    terms: [item.title, item.result, workflowKeywords[id]].join(' '),
    subtitle: '업무 안내서 · ' + item.result,
    href: '#task/' + id
  })), Object.entries(teacherGuides).map(([id, guide]) => ({
    title: guide.title,
    terms: guide.keywords,
    subtitle: 'AI 배우기 · ' + guide.summary,
    href: '#practice/' + id
  })), Object.entries(teacherTips).map(([id, tip]) => ({
    title: tip.title,
    terms: tip.keywords,
    subtitle: '실전 팁 · ' + tip.takeaway,
    href: '#tips/' + id
  })), assistantGuides, Object.entries(workKits).map(([id, kit]) => ({
    title: kit.title,
    terms: kit.keywords,
    subtitle: '업무 안내서 · 완성 PDF와 편집 파일',
    href: '#task/' + id
  })), teacherWorkTools.map((tool) => ({
    title: tool.title,
    terms: [tool.title, tool.description, workToolGroups[tool.group].label, tool.author].join(' '),
    subtitle: tool.author + ' · ' + tool.type,
    href: '#work-tool/' + tool.id
  })));
  const results = index.map((item) => ({
    ...item,
    score: terms.reduce((sum, term) => {
      const title = item.title.toLowerCase().includes(term);
      return sum + (title ? 3 : item.terms.toLowerCase().includes(term) && term !== 'ai' ? 1 : 0);
    }, 0)
  })).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
  find('#assistant-status').textContent = results.length ? '관련 자료 ' + results.length + '개' : '맞는 자료를 찾지 못했어요. 업무 이름이나 과목으로 다시 찾아보세요.';
  const sources = find('#assistant-sources');
  sources.hidden = !results.length;
  sources.innerHTML = results.map((item) => '<a href="' + item.href + '"' +
    (item.href.startsWith('#') ? '' : ' target="_blank" rel="noopener"') + '><div><strong>' + item.title +
    '</strong><span>' + item.subtitle + '</span></div><span class="anchor">자료 보기 ↗</span></a>').join('');
  motion(sources, [{ transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }]);
}

function openSearch(query) {
  const hash = '#assistant?q=' + encodeURIComponent(query);
  if (location.hash === hash) return;
  location.hash = hash;
}

find('#assistant-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const query = find('#assistant-query').value.trim();
  if (query) openSearch(query);
});
document.querySelectorAll('[data-example]').forEach((button) => button.addEventListener('click', () => openSearch(button.dataset.example)));

function route(event) {
  const legacyTask = location.hash.match(/^#work\/(notice|letter|meeting|review)(?=\?|$)/);
  if (legacyTask) history.replaceState(history.state, '', location.hash.replace('#work/', '#task/'));
  const [path, params = ''] = location.hash.slice(1).split('?');
  if (path === 'content') return;
  const [page, id] = path.split('/');
  const active = document.activeElement;
  const filterFocus = active?.matches('#library-search input, #library-search button, #app-purpose, #app-grade, #work-group-filter button, #assistant-form button, #assistant-query, [data-example]');
  const book = id === office.id ? office : [...books, ...workApps, ...directory].find((item) => item.id === id);
  let view = sections.some((section) => section.id === page) ? page : 'home';
  if (view === 'resource' && !book) view = 'home';
  if (view === 'practice' && !Object.hasOwn(teacherGuides, id)) view = 'learn';
  sections.forEach((section) => { section.hidden = section.id !== view; });
  const menu = ['resource', 'lab', 'app-demo', 'dorms'].includes(view) ? 'library' : ['terms', 'term', 'practice'].includes(view) ? 'learn' : ['task', 'work-tool', 'tips'].includes(view) ? 'work' : view === 'training-archive' ? 'training' : view;
  find('#rail-details').dataset.currentSection = menu;
  for (const link of document.querySelectorAll('.mast [data-nav]')) {
    if (link.dataset.nav === menu) link.setAttribute('aria-current', menu === view && !id ? 'page' : 'location');
    else link.removeAttribute('aria-current');
  }
  if (view === 'library') {
    const purpose = ['catalog', 'tool', 'activity', 'school', 'maker', 'site', 'work-app', 'handout'].includes(id) ? id : 'all';
    const options = new URLSearchParams(params);
    const query = (options.get('q') || '').slice(0, 100);
    const school = options.get('grade');
    const grade = !['catalog', 'handout', 'maker', 'site', 'work-app'].includes(purpose) && ['elementary', 'middle', 'high'].includes(school) ? school : '';
    libraryReturn = libraryHash({ purpose, query, grade });
    renderLibrary(purpose, query, grade);
  }
  if (view === 'resource') {
    renderResource(book);
    motion(find('.detail-preview'), [{ opacity: .72 }, { opacity: 1 }], 170);
  }
  if (view === 'tips') renderTeacherTips(id);
  if (view === 'practice') renderTeacherGuide(id);
  else find('#practice video')?.pause();
  if (view === 'assistant') {
    const query = new URLSearchParams(params).get('q')?.trim();
    find('#assistant-query').value = query || '';
    if (query) showSources(query);
    else {
      find('#assistant-status').textContent = '위 예시를 눌러 찾아보세요.';
      find('#assistant-sources').hidden = true;
    }
  }
  if (!filterFocus) window.scrollTo(0, 0);
  const heading = find('.view:not([hidden]) h1');
  if (event && heading && !filterFocus) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}

find('#search').addEventListener('submit', (event) => {
  event.preventDefault();
  const query = find('#query').value.trim();
  if (!query) { find('#query').focus(); return; }
  openSearch(query);
});
function submitLibrarySearch(query) {
  const [route, params] = location.hash.slice(1).split('?');
  const options = new URLSearchParams(params);
  const grade = options.get('grade') || '';
  const purpose = route.split('/')[1] || (query && !grade ? 'catalog' : 'all');
  location.hash = libraryHash({ purpose, grade, query });
}
librarySearch.addEventListener('submit', (event) => {
  event.preventDefault();
  submitLibrarySearch(libraryQuery.value.trim());
});
libraryQuery.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || event.isComposing) return;
  event.preventDefault();
  libraryQuery.value = '';
  submitLibrarySearch('');
});

find('#app-filters').addEventListener('change', () => {
  const query = new URLSearchParams(location.hash.split('?')[1]).get('q') || '';
  location.hash = libraryHash({ purpose: find('#app-purpose').value, grade: find('#app-grade').value, query });
});
window.addEventListener('hashchange', route);
renderFeaturedApps();
document.querySelectorAll('[data-scene]').forEach((button) => button.addEventListener('click', () => {
  const [file, alt, note] = skateScenes[button.dataset.scene];
  const image = find('#lab-image');
  image.src = 'assets/' + file;
  image.alt = alt;
  find('#lab-note').textContent = note;
  motion(image, [{ opacity: .45 }, { opacity: 1 }]);
  document.querySelectorAll('[data-scene]').forEach((option) => option.setAttribute('aria-pressed', option === button));
}));
find('#resource').addEventListener('toggle', (event) => {
  const details = event.target;
  if (details.matches('details[open]')) {
    const section = details.querySelector('ol, .source-note');
    motion(section, [{ transform: 'translateY(-7px)' }, { transform: 'none' }], 210);
  }
}, true);
