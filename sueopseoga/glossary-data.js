'use strict';

const aiGlossarySource = 'https://docs.cloud.google.com/docs/generative-ai/glossary?hl=ko';
const workspaceAgentSource = 'https://openai.com/ko-KR/academy/workspace-agents/';

const glossaryTopics = {
  model: {
    title: 'AI 모델', group: 'basics', aliases: 'LLM 언어 모델 멀티모달 제미나이 GPT',
    definition: '글이나 이미지 등을 이해하고 결과를 만들어 내는 AI의 두뇌입니다. 같은 앱에서도 작업에 맞는 모델을 고를 수 있습니다.',
    first: '짧은 공지문 초안에는 빠른 모델부터 써보세요. 표나 이미지가 중요한 PDF는 파일 형식과 이미지 읽기 지원을 먼저 확인하세요.',
    source: 'Google Cloud 한국어 용어집', href: aiGlossarySource, example: 'notice'
  },
  context: {
    title: '맥락', group: 'basics', aliases: 'context 컨텍스트 배경 자료 문맥',
    definition: 'AI가 지금 답을 만들 때 참고하는 대화, 지시, 예시 파일 같은 정보입니다.',
    first: '“중2 학부모에게 보내는 안내이고, 모이는 장소는 운동장입니다”처럼 대상과 조건을 먼저 알려주세요.',
    source: 'Google Cloud 한국어 용어집', href: aiGlossarySource, example: 'letter'
  },
  token: {
    title: '토큰', group: 'basics', aliases: 'token 토크나이저 글자 수 비용',
    definition: 'AI가 글을 처리할 때 쓰는 작은 단위입니다. 글자나 단어 수와 정확히 일치하지 않습니다.',
    first: '자료가 길면 필요한 쪽과 결과 형식을 먼저 지정하세요. API로 자동화할 때는 입력과 출력의 요금 기준을 확인하세요.',
    source: 'Google Cloud 한국어 용어집', href: aiGlossarySource, example: 'notice'
  },
  hallucination: {
    title: '환각', group: 'basics', aliases: '할루시네이션 hallucination 오류 사실 확인',
    definition: 'AI가 원문에 없는 날짜나 사실을 그럴듯하게 만들어 내는 일입니다.',
    first: '공문을 정리할 때 “자료에 없으면 확인 필요로 표시하고 근거 쪽을 알려줘”라고 요청하세요. 날짜는 원문에서 직접 확인하세요.',
    source: 'Google Cloud 한국어 용어집', href: aiGlossarySource, example: 'notice'
  },
  workflow: {
    title: '워크플로', group: 'repeat', aliases: 'workflow 워크플로우 업무 흐름 순서 자동화',
    definition: '같은 일을 다시 할 수 있게 입력, 작업 순서, 확인, 결과물까지 정해 둔 흐름입니다.',
    first: '회의록을 “메모 준비 → 결정과 할 일 나누기 → 담당·기한 대조 → 한글 양식 저장” 순으로 적어보세요.',
    source: 'OpenAI 한국어 에이전트 가이드', href: workspaceAgentSource, example: 'meeting'
  },
  skill: {
    title: '스킬', group: 'repeat', aliases: 'skill SKILL.md 레시피 작업법',
    definition: 'AI가 특정 일을 어떻게 처리할지 정해 둔 재사용 작업법입니다. 도구에 따라 지침·예시 파일을 한 묶음으로 담을 수 있습니다.',
    first: '가정통신문의 공통 구조와 날짜를 확인하는 기준을 하나의 작업법으로 정리하세요. 먼저 가상 예시로 결과를 보세요.',
    source: 'Anthropic Claude Code 스킬 문서', href: 'https://code.claude.com/docs/ko/skills', example: 'letter'
  },
  connector: {
    title: '커넥터', group: 'repeat', aliases: 'connector 플러그인 외부 서비스 연결 권한',
    definition: 'AI 앱에서 드라이브나 문서 서비스 같은 외부 도구를 연결해 자료를 읽거나 작업하는 기능입니다.',
    first: '연결 화면에서 어떤 폴더와 작업 권한을 주는지 읽어보세요. 가상 자료 폴더만으로 먼저 시험해 보세요.',
    source: 'Anthropic 커넥터 문서', href: 'https://support.claude.com/ko/articles/13454812', example: 'meeting'
  },
  rag: {
    title: 'RAG · 자료를 찾아 답하기', group: 'repeat', aliases: '검색 증강 생성 grounding 그라운딩 근거',
    definition: '질문과 관련 있는 자료를 먼저 검색하고, 찾은 내용을 AI에게 함께 주어 답을 쓰게 하는 기법입니다.',
    first: '공개 공문 두 개를 준비해 문서 안에서 답을 찾는 도구로 질문하세요. 답에 붙은 근거를 열어 실제 원문과 맞는지 보세요.',
    source: 'Google Cloud 한국어 용어집', href: aiGlossarySource, example: 'notice'
  },
  api: {
    title: 'API · 프로그램 연결', group: 'make', aliases: 'api 키 key 과금 요금 호출',
    definition: '내 프로그램에서 다른 서비스에 요청을 보내고 결과를 받는 약속입니다. 예를 들어 학교용 도구에서 AI에게 초안을 요청할 수 있습니다.',
    first: '연습 앱은 가짜 응답으로 먼저 만들고, 실제 연결 전에는 호출 요금과 비밀 키를 저장할 서버를 확인하세요.',
    source: 'OpenAI API 공식 시작 문서', href: 'https://developers.openai.com/api/docs/quickstart', example: 'letter'
  },
  mcp: {
    title: 'MCP · AI와 도구를 잇는 표준', group: 'make', aliases: 'model context protocol 연결 규격',
    definition: 'AI 앱이 다른 프로그램이나 자료에 연결할 때 따를 수 있는 공통 규격입니다.',
    first: '이미 쓰고 있는 AI 앱에 필요한 연결이 있는지 확인하세요. 학교 파일을 연결할 때는 읽기·수정 범위를 확인하세요.',
    source: 'MCP 공식 소개', href: 'https://modelcontextprotocol.io/docs/getting-started/intro', example: 'notice'
  },
  codex: {
    title: 'Codex', group: 'make', aliases: '코덱스 OpenAI 코드 코딩 개발 CLI 앱',
    definition: '프로젝트 파일을 읽고 고치며 코드와 테스트를 함께 다루는 OpenAI의 코딩 도구입니다.',
    first: '빈 연습 폴더에서 가상 과학 문제 세 개가 들어간 index.html을 만들고 브라우저에서 직접 풀어보세요.',
    source: 'OpenAI Codex 메뉴와 시작 안내', href: 'https://learn.chatgpt.com/docs/quickstart', example: 'review'
  },
  'claude-code': {
    title: 'Claude Code', group: 'make', aliases: '클로드 코드 터미널 에이전트 코딩',
    definition: '작업 폴더의 코드를 살펴보고 파일 수정과 테스트를 돕는 Anthropic의 도구입니다. 터미널에서 시작할 수 있습니다.',
    first: '설치와 로그인을 마친 뒤, 학생 정보가 없는 연습 폴더에서 가상 회신 CSV의 제출 건수를 세는 프로그램을 만들어보세요.',
    source: 'Claude Code 한국어 빠른 시작', href: 'https://code.claude.com/docs/ko/quickstart', example: 'meeting'
  },
  harness: {
    title: '하네스 · AI 작업 환경', group: 'make', aliases: 'harness 작업 규칙 도구 지침 테스트 AGENTS.md',
    definition: 'AI가 정해진 결과를 내도록 작업 지침, 읽을 자료, 도구, 확인 절차를 함께 갖춘 환경을 이 페이지에서 부르는 말입니다.',
    first: '하나의 업무를 골라 빈 양식, 가상 입력, 완성본 예시, 확인할 항목을 한 폴더에 준비합니다. 같은 요구를 두 번 넣어 형식이 유지되는지 보세요.',
    source: 'OpenAI 작업 지침과 스킬 설명', href: 'https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra?site_locale=en', example: 'letter'
  }
};
