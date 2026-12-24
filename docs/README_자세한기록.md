> 2026년 12월까지 저장소 첫 화면에 있던 자세한 기록입니다. 짧은 소개는 [README](../README.md)에 있습니다. 12월 24일에 옛 화면, 발표 자료 일부, 작업 중에 찍은 캡처를 지웠습니다. 지금 구조는 [이어받는 분께](handover.md)에 있습니다. 아래에 이름만 있고 열리지 않는 것은 그때 지운 것입니다.

# 학교 AI 업무 도우미 — 중학교 AI교육 운영 사이트

교사가 **수업 준비·평가·행정 등 하려는 일**을 고르면 업무에 맞는 AI 도구와 사용 순서가 나옵니다. 예문을 복사하거나 같은 안내를 인쇄해 연수 뒤에도 참고할 수 있습니다.

**업무별 안내서 열기**　<https://zln02.github.io/noan-ai/>　·　[인터넷 없이 열기](#로컬에서-보기)　·　[자료 갱신](#갱신하기)

중학교 AI교육 코디네이터로서 교사 12명을 위한 이 사이트를 혼자 기획·개발하고 교원 연수를 두 차례 진행했습니다. 학교에서 자료를 직접 고칠 수 있도록 HTML·CSS·JavaScript로 구성했습니다. 설치나 빌드 없이 저장소의 `index.html`을 열 수 있습니다.

> **교실에서 쓰기 전**　안내서와 연수 자료는 기본 설정에서 외부 서비스에 연결하지 않습니다. 오프라인으로 쓸 큰 발표 자료와 도구 사전 이미지는 미리 열어 두세요. 선택 기능인 의견 보내기는 Supabase를 설정한 경우에만 연결됩니다.

![키워드 정리 전/후 — 폰 390px에서 본 홈·안내서 카드·아이모두·AI 알기·도움. 왼쪽이 전, 오른쪽이 후](ux/keyword-copy-sheet.png)

<sub>화면 폭 390px에서 안내 문구를 줄이기 전과 후를 비교했습니다. 왼쪽이 수정 전, 오른쪽이 수정 후입니다. 숫자는 화면에 처음 보이는 글자 수입니다. [2026년 11월 측정 기록](ux/keyword-copy-2026-11.md)</sub>

---

## 무엇을 푸는가

도구 이름을 모르는 교사도 필요한 기능을 찾을 수 있게 첫 화면을 업무별로 나눴습니다.

| 교사와 운영자의 질문 | 사이트에서 할 수 있는 일 |
|---|---|
| 어떤 도구를 쓸까? | **업무별 안내서 25장**에서 필요한 도구와 순서 확인 |
| 교육청 AI 플랫폼에는 어떤 기능이 있을까? | 교원 계정으로 하나씩 확인한 **아이모두 도구 46개** 검색 |
| 토큰이나 하네스는 무슨 뜻일까? | ‘AI 알기’의 20초 애니메이션에서 비유와 사용 예시 확인 |
| 연수 때 쓴 문장을 다시 볼 수 있을까? | 회차별 자료에서 예문 복사, 발표 자료 열람, 안내지 인쇄 |
| 학기 말 보고서는 어떻게 준비할까? | 근무일마다 5분씩 정리한 활동 기록을 보고서 작성에 활용 |

## 숫자로 보기

자료 기준은 2026년 11월 20일의 main 커밋 `fb9a0a4`입니다. 화면 측정 결과와 교사 이용 실적은 따로 구분합니다.

| 무엇 | 숫자 | 어디서 셌나 |
|---|---|---|
| 사이트 쪽 | HTML **25개** (수업 도구 `studio/`, 움직이는 그림 `terms/anim/` 제외) | 파일 수 |
| 업무별 안내서 | **25장** · 인쇄본 A4 가로 **28쪽** | `data/tasks.json` · `guide/노안중_AI안내서.pdf` |
| 아이모두 도구 사전 | 도구 **46개** · 화면 **49장** · 개인정보 가린 그림 **25장** (2026-11-20 캡처) | `data/iamodu-tools.json` · [개인정보 처리 기록](ux/iamodu-privacy-log.md) |
| AI 알기 | 움직이는 그림 **12편** + 아이모두 1편 | `data/terms.json` |
| 공식 안내 판정 | 도구별 **12건** + 외부 연수 3건 | `data/guides.json` |
| 외부 요청 | **0건** (390·1440px, 2026-11) | [키워드 정리 기록](ux/keyword-copy-2026-11.md) 「점검」 |
| axe serious·critical | **0** (390·1440px, 2026-11) | 같은 기록, axe-core |
| 확인한 화면 폭 | **8가지** — 320·360·375·390·768·1024·1366·1440px (2026-11) | 가독성·아이모두·전체 검토 기록 |
| 14px 미만 글씨 | 16쪽 합계 **435곳 → 39곳** (2026-11) | `tools/ux-readability.py` |
| 처음 보이는 글자 | 쪽마다 **11~27%** 줄임, 안내서 카드 25장 합 **−31%** (2026-11) | [키워드 정리 기록](ux/keyword-copy-2026-11.md) |
| 서비스 워커 캐시 | **`noan-guide-v14`** | `sw.js` |
| 커밋 | **221개**, 그중 **180개**에 AI 공동 작성 표시 (2026-11-20) | `git log` |

## 설계 원칙

교실의 인터넷 연결이 불안정해도 안내서를 볼 수 있고, 다음 운영자가 개발 도구 없이 문구를 고칠 수 있게 설계했습니다.

**외부 연결을 줄인 구성.** 아이콘은 SVG로 저장하고 Alpine, three.js, Web Awesome, Open Props 일부를 라이선스와 함께 `shared/vendor/`에 뒀습니다. CDN, 외부 웹폰트, 추적 코드를 쓰지 않습니다. 두 번째 연수의 발표 자료는 사진과 3D 장면을 포함한 6.8MB 파일 하나로 만들었습니다.

> **의견 보내기**　`shared/config.js`가 비어 있으면 꺼져 있습니다. 켜면 Supabase에 공개용 키로 연결하고 이름·사진·성적을 보내지 않습니다. 서비스 키는 저장소에 넣지 않습니다. 연결이 끊겨도 안내서는 계속 열립니다. 접근 정책은 `supabase/feedback.sql`과 [설계 기록](ux/ia.md)을 참고하세요.
> 정책(RLS)은 `supabase/feedback.sql`, 정리는 [`docs/ux/ia.md`](ux/ia.md).

**빌드 없는 배포.** 기본 화면은 텍스트 편집기로 수정할 수 있습니다. `tools/`의 스크립트는 데이터를 다시 내보내거나 점검할 때 사용합니다.

**데이터는 JSON 한 벌.** `Notion → tools/sync-notion.js → data/*.json → 페이지`.
토큰은 환경변수로만 읽는다. 저장소에도 브라우저에도 남기지 않는다.

**JSON 과 JS 를 짝으로 둔다.** 크롬은 `file://` 에서 `fetch` 를 막는다.
그래서 `tools/sync-data.js` 가 JSON 마다 `window.X_DATA` 를 담은 `.js` 를 만든다.
페이지는 `fetch` 를 먼저 쓰고 막히면 전역 변수로 넘어간다. USB 로 들고 가도 뜬다.

**공개할 자료를 제한합니다.** 사진·이름·성적 등은 공개 저장소에서 제외하고 `private/`와 노션에 둡니다. 동기화 스크립트는 허용한 필드만 내보냅니다. 본문에 사람 이름으로 보이는 문자열이 있으면 파일을 쓰기 전에 중단합니다. 캡처는 원본을 제외하고 가린 사본과 가린 정보의 종류만 공개합니다.

**사용자별 동선.** 교사용 첫 화면은 `/`, 운영 메뉴는 `/ops/`입니다. 교사용 메뉴에서 운영 기록으로 연결하지 않습니다. `noindex` 설정은 검색 노출을 제한하므로 비공개 자료는 별도로 보관합니다.

**휴대전화 가독성.** 본문 16px, 최소 글자 크기 14px, 터치 영역 44px, PC 문단 너비 40em을 목표로 `shared/readability.css`를 각 페이지의 마지막에 적용했습니다. 첫 화면에는 할 수 있는 일을 세 줄로 요약하고, 카드에서는 업무·위치·절차·주의 사항을 먼저 보여 줍니다. 세부 설명은 ‘더 보기’에서 열 수 있습니다.

`tools/ux-readability.py`로 18쪽을 화면 폭 5가지에서 점검했습니다. 전후를 집계한 16쪽에서는 14px 미만 글씨가 **435곳에서 39곳**으로 줄었습니다. 남은 위치는 주로 자료실과 소개 페이지의 작은 표시입니다.

## 무엇이 들어 있나

| 쪽 | 내용 |
|---|---|
| **업무별 안내서** (`/`) | 25장. 카드마다 칩 한 줄(도구 · 시간 · 단계), 한눈에 네 칸, 지시서 복사, 근거와 **확인한 날**. 실제 화면 그림에는 **번호 동그라미**로 누를 곳을 찍고 그 아래 같은 번호의 목록을 붙였다. 그림 속 글씨가 폰에서 안 보이니 **「크게 보기」** 로 원래 크기를 펼친다 |
| **아이모두** (`/iamodu/`) | 들어가기 · 안에 무엇이 있나 · 막혔을 때 · **도구 사전 46개**. 2026-11-20 교원 계정으로 직접 들어가 찍은 화면으로 다시 만들었다. 이름이나 하고 싶은 일(수업 만들기·평가·자료 찾기·소통·업무)로 찾는다 |
| **AI 알기** (`/terms/`) | 움직이는 그림 12편 + 아이모두 1편 (교사에게 먼저 필요한 순서: 프롬프트·환각·개인정보·하네스). 눌러야 재생되고, 소리 없이 자막이 늘 나온다. 「모델」 대신 ChatGPT·Claude, 하네스는 「AI에게 도구와 레시피를 주는 것」 — 연수의 김치볶음밥 로봇과 같은 세계다. |
| **AI 활용 안내** · **AI는 어떻게 답을 만들까** (`/ai/` · `/how-ai-answers/`) | JNE GPT·Gemini·Claude·ChatGPT 네 가지를 확인한 날과 함께. 답이 만들어지는 과정을 3D로(안 되면 2D 그림으로) |
| **연수 자료** (`/training/`) | 1회차 「업무 편해지기」 2026-09-14 · 덱 18장. 2회차 「AI에게 무기를 주면」 **2026-11-23 14:00** · 덱 34장 |
| **2회차 안내** (`training/s2.html`) | **하네스란?**(유래와 실제 CC0 말 사진), **오늘 쓴 부탁 모음**(지시서 복사 단추 8개), 막히면, **인쇄 안내지 PDF**(A4 2쪽) |
| **2회차 연수 자료** | [연수 목록](../training/index.html#L158-L165)에서 여는 [발표 자료](../training/s2-deck-e.html)입니다. |
| **2회차 별도 제작본** (`training/s2-deck-v2.html`) | 「먹과 놋쇠」 아트 디렉션. three.js 3D 장면, 하네스의 유래 장에 Bernard Spragg. NZ 의 CC0 사진 「Three horse power.」. 쓴 코드·글꼴·사진의 출처와 라이선스는 `training/s2-deck-v2-NOTICE.md` |
| **설치·시작 가이드** (`/start/`) | 연수에서 한 그대로, ChatGPT·Claude에 교사 스튜디오를 세 걸음으로 |
| **수업 도구** (`/studio/`) | 수업에서 바로 쓰는 퀴즈·수학·독도 활동 등. 자기 서비스 워커로 따로 오프라인이 된다 |
| **운영 층** (`/ops/`) | 홈 · 기록 · 회차 · 인수인계. noindex |

## 어떻게 만들었나 — 교사 스튜디오와 AI

직접 개발한 오픈소스 수업 자료 제작 도구 **[교사 스튜디오(Teacher Studio)](https://github.com/zln02/teacher-studio)**로 사이트를 만들고 점검했습니다. 두 번째 연수에서는 교사들과 도구 설치를 실습했습니다.

- **가독성**　본문 14~15px을 16px로 조정하고 글자 크기·줄 간격·줄 길이·대비·터치 영역을 다시 측정했습니다. [측정 기록](ux/readability-2026-11.md)
- **안내 문구**　숫자와 버튼 이름, 날짜를 유지하면서 첫 화면에서 읽을 글자 수를 줄였습니다. [문구 비교](ux/keyword-copy-2026-11.md)
- **화면 캡처**　검토 에이전트 네 개로 캡처 114장을 나눠 점검했습니다. 개인정보가 보이는 부분은 단색으로 덮고, 다른 에이전트가 사본을 재검토했습니다. 판단이 모호한 한 곳도 추가로 가렸습니다. [처리 기록](ux/iamodu-privacy-log.md)
- **퀴즈 제작**　휴대전화 세로 화면에서 글자가 약 5px인데도 검사를 통과하는 등 15가지 문제를 찾았습니다. [문제와 수정 위치](harness-testbed/2026-11-ai-quiz.md)
- **추가 검토**　Fable이 처음 방문한 교사의 동선을 검토하고 Opus로 변경안을 다시 확인했습니다. 이 과정에서 위 퀴즈의 반영을 보류했습니다. [검토 기록](ux/fable-review.md)

Claude가 코드와 문구 작성에 참여했습니다. 운영자는 학교에서 쓰는 화면과 교사 의견을 대조해 반영 범위를 결정했습니다. [주요 결정과 근거](decisions.md)

## 구조

```
noan-ai/
├── index.html                  ★ 첫 화면 = 업무별 AI 안내서 25장 (JS 없이도 보이는 정적 목록 포함)
├── guide/                      목록(home-alpine.js·찾기·찜) · 상세(home.js) · 인쇄본 PDF · 옛 주소 넘김
├── iamodu/                     아이모두 완전 정복 + 도구 사전(dict.js)
├── terms/                      AI 알기 — 카드 쪽 + anim/ 움직이는 그림 17편
├── ai/  how-ai-answers/        AI 활용 안내 · AI는 어떻게 답을 만들까(3D, scene3d.js)
├── training/                   연수 자료 — index.html · s1.html(1회차 덱 18장) · s2.html(2회차 안내)
│                                 · s2-deck-e.html(연수 목록 연결), s2-deck-v2.html(별도 제작본 34장, 한 파일 6.8MB, sw.js 미리 담기 제외)
│                                 · s2-deck-v2-NOTICE.md · assets/s2/(handout.pdf · horse.jpg)
├── start/                      설치·시작 가이드 (교사 스튜디오 세 걸음)
├── studio/                     수업 도구 (자기 sw.js·manifest)
├── library/  about/  class/  contest/  showcase/
├── ops/                        운영 층 — 홈 · log/ · sessions/
├── sw.js  manifest.webmanifest  offline.html  404.html   「홈 화면에 추가」 + 오프라인
├── data/                       ★ 모든 데이터가 여기 한 곳 (JSON 마다 .js 짝)
│   ├── tasks.json          안내서 25장의 원본 (인쇄본과 같은 원천)
│   ├── iamodu-tools.json   아이모두 도구 사전 46개
│   ├── terms.json          AI 알기 글 (그림·자막의 원천)
│   ├── ai-models.json      AI 활용 안내 네 가지
│   ├── guides.json         도구별 공식 안내 판정 12건 + 외부 연수 3건
│   ├── schedule.json  sessions.json   연수 일정 · 회차별 기록
│   ├── log.json                       활동 기록 (노션에서 내려받음)
│   └── approval.json  quicktasks.json  contest.json  showcase.json
├── shared/   tokens.css  site.css  portal.css  portal-pages.css  premium.css  app.css  readability.css(가독성 층)
│             app.js(탭바·오프라인)  site.js  motion.js  zoom.js(크게 보기)  dial.js  icons.js  config.js  feedback.js
│             deck.css  deck.js  deck-stage.js  contest.js
│             vendor/ alpine · three · webawesome · open-props (라이선스 동봉)
├── assets/   guide/(안내서 화면)  iamodu/(도구 사전 화면, 가린 사본)  terms/(썸네일)  qr-*.svg  아이콘
├── tools/    sync-notion.js  sync-data.js  gen-home-static.js  gen-terms.js  shoot-terms.py
│             guide-build.py  check-copy.js  test-portal.js
│             ux-audit.py  ux-axe-detail.py  ux-offline-check.py  ux-readability.py  ux-contact.py  CONTRACT.md  …
├── supabase/ feedback.sql  migrations/  functions/   (선택 기능, 기본은 꺼짐)
├── docs/     decisions.md  handover.md  ux/(진단·측정·전후 그림)  harness-testbed/  content/  cli/  shots/  …
├── private/  (gitignore) 학교 실물 자료
└── README.md  LICENSE
```

## 데이터 흐름

```
  ┌─────────┐   sync-notion.js    ┌──────────────┐   sync-data.js   ┌──────────────┐
  │ Notion  │ ──────────────────▶ │ data/*.json  │ ───────────────▶ │ data/*.js    │
  │ (원천)  │   토큰=환경변수      │  (원본)      │  file:// 폴백    │ window.X_DATA│
  └─────────┘   이름 잡히면 정지   └──────────────┘                  └──────────────┘
                                     │      │                               │
                     guide-build.py  │      └──────────────┬────────────────┘
                     gen-terms.js    ▼                     ▼
                       인쇄본 PDF · 움직이는 그림    페이지: fetch 먼저, 막히면 전역 변수
```

인쇄본도 같은 원천에서 나온다. `tools/guide-build.py` 가 `data/tasks.json` 하나로
A4 가로 28쪽 PDF 를 만든다. 화면과 종이의 문장이 갈라지지 않도록 같은 데이터를 사용한다.
AI 알기도 같다. `tools/gen-terms.js` 가 `data/terms.json` 의 글로 `terms/anim/*.html` 을 만든다.

## 로컬에서 보기

저장소 전체를 내려받아 압축을 풀고 최상위 폴더의 `index.html`을 브라우저로 여세요. 폴더 구조를 유지하면 별도 서버 없이 안내서를 볼 수 있습니다.

## 갱신하기

```bash
# 1. 노션에 적는다 (활동 기록 · 도구 승인 현황)
# 2. 내려받는다
NOTION_TOKEN=... NOTION_LOG_DB=... node tools/sync-notion.js
# 3. file:// 폴백 짝을 다시 만든다 (푸터의 「최종 수정」도 오늘 날짜로 찍힌다)
node tools/sync-data.js
# 4. 커밋
```

안내서나 데이터의 문장을 만졌다면:

```bash
node tools/sync-data.js --check     # JSON·JS 짝과 첫 화면 「정적 목록」(JS 없이 보이는 25장)이 맞는지
node --test tools/test-portal.js    # 포털 구조 검사
node tools/check-copy.js            # 1회차 대본이 덱에 남아 있는지
```

**2026년 11월 20일 점검 기록**　`test-portal.js` 5개 중 3개가 통과했습니다. 공유 스타일과 `'#' + t.no` 주소 검사 2개는 실패했습니다. `check-copy.js`는 24장짜리 이전 대본을 기준으로 검사하므로 18장으로 줄인 1회차 자료에서 누락을 보고했습니다.

## 화면을 고칠 때

[`docs/ux/`](ux/) 에 진단·고객 여정·정보 구조·측정 기록·전후 그림이 있다.
페이지를 추가하면 `sw.js` 의 `CORE` 목록에 넣고 `CACHE_VERSION` 숫자를 올린다(지금 `noan-guide-v14`).
큰 파일(2회차 덱, 도구 사전 그림 49장)은 일부러 미리 담지 않는다 — 한 번 열어 본 것만 담긴다.

```bash
python tools/ux-audit.py docs/ux/after http           # 콘솔 오류 · 외부 요청 · axe
python tools/ux-offline-check.py                      # 한 번 열고 인터넷을 끊어도 열리는지
PYTHONUTF8=1 py tools/ux-readability.py <출력 폴더>   # 글자 크기 · 줄 길이 · 대비 · 누르는 곳
```

## 결과

교원 연수를 9월과 11월에 한 차례씩 진행했습니다. 업무별 안내서 25장(A4 가로 인쇄본 28쪽), 아이모두 도구 사전 46개, 도구별 공식 안내 판정 12건을 정리했습니다.

교사 12명은 안내 대상입니다. 실제 참석 인원과 활동 기록 건수는 결과보고서에서 별도로 집계하는 항목입니다.

## 인수인계

인수인계 쪽은 공개 사이트에서 뺐다(2026-11). 넘길 내용은 저장소 밖에서 직접 전달한다.
큰 결정의 이유는 [`docs/decisions.md`](decisions.md) 에 날짜와 함께 적어 두었다.
요청하기(`request/`) 쪽과 요청 게시판은 2026-11 에 없앴다. 막혔을 때 보는 곳은 `start/index.html#stuck`
(자주 막히는 8가지 · 아이모두 처음 순서 7단계)이다.
아이모두 화면이 바뀌면 [`docs/ux/iamodu-manual-update.md`](ux/iamodu-manual-update.md) 의 「남은 일」부터 본다.

## 라이선스

코드는 MIT ([LICENSE](../LICENSE)). 함께 넣은 라이브러리는 `shared/vendor/` 각 폴더의 LICENSE,
2회차 별도 제작본(v2)에 들어간 코드·글꼴·CC0 자산은 `training/s2-deck-v2-NOTICE.md` 를 따른다.
학교 로고·교표는 **해당 학교 소유이며 재사용을 허락하지 않는다**
(`assets/logo.png`). 저장소를 참고하실 때 그 파일들은 빼고 보시면 된다.

---

## In English

I built and maintained this site as the AI education coordinator at Noan Middle School in Naju, Korea. Teachers can choose a task, copy an example prompt and print the same guide. Open `index.html` from a local copy of the repository. No build step is required.

The default site uses local assets. The optional feedback feature connects to Supabase only when configured. For offline use, open large training files and screenshots in advance. Exports include only approved fields and stop if the sync script detects a possible student name. Screenshots are masked and checked again.

The site and print guide share JSON data. A generated JavaScript copy loads when the browser blocks local `fetch` requests. I checked 18 pages at five viewport widths. Across the 16 pages in the comparison, the number of text elements smaller than 14px fell from 435 to 39. The design targets 16px body text, 44px touch targets and a 40em line width.

The site was built and maintained with the author's open-source agent harness,
[Teacher Studio](https://github.com/zln02/teacher-studio), and doubles as its live test bed:
vague feedback goes in, and comes out as a diagnosis, a fix and a re-measurement, all logged in `docs/`.
Much of the code and copy was produced by AI agents (Claude) under the author's direction and
review — 180 of 221 commits carry an AI co-author trailer. Decisions about what to build, what
to cut and what is true were made by a person, against the real school systems. Those decisions
and their reasons are logged in `docs/decisions.md`.

The site is split into two audiences: teachers at `/`, operations at `/ops/` (noindex, linked
from nowhere).
