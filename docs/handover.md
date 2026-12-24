# 이어받는 분께

이 사이트를 처음 맡은 분이 읽는 글입니다. 개발자가 아니어도 글과 그림은 고칠 수 있습니다.

## 1. 열어 보기

저장소를 내려받아 `index.html`을 두 번 누르면 열립니다. 설치할 것은 없습니다.
사이트는 GitHub Pages가 `main` 가지를 그대로 보여 줍니다. `main`에 올리면 몇 분 뒤 바뀝니다.

## 2. 무엇을 고치려면 어디를 여나

| 고칠 것 | 여는 파일 |
| --- | --- |
| 만들 것 목록과 AI에게 할 말 | `make/data.js`의 `ITEMS` |
| 선거, 행사 도구 설명 | `make/data.js`의 `EVENTS` |
| 요금, 환율, 사용량 | `make/data.js`의 `PLANS`, `WON`, `TASKS` |
| 만드는 순서 | `make/build.js` |
| 추천 사이트 59곳 | `make/sites-data.js` |
| AI 알기 열두 가지 | `terms/play.js`의 `L` 표 |
| 처음부터 따라가기, 막히면 이 네 문장 | `make/follow.js`의 `SCENES`, `FIXES`, `PLAN` |
| 나눠 주는 방법 | `make/share.js` |
| 학생에게 주기 전 확인표 | `make/safe.js`, 설명은 `safe.html` |
| 업무 안내서 25장 | `data/tasks.json` 고친 뒤 `node tools/sync-data.js` |
| 위쪽과 아래쪽 메뉴 | `shared/app.js`의 `TABS` |
| 꼬리말 | `tools/build.js`의 `FOOTER` |
| 옛 주소가 갈 곳 | `tools/build.js`의 `MOVED` |

## 3. 고친 뒤에 꼭 하기

```bash
node tools/build.js                # 꼬리말, 옛 주소, 오프라인 목록 다시 만들기
node --test tools/test-portal.js   # 화면과 링크 시험
```

`build.js`를 빼먹으면 예전에 와 본 기기에 옛 화면이 남을 수 있습니다.

## 4. 폴더

| 폴더 | 내용 |
| --- | --- |
| 맨 위의 `.html` | 선생님이 보는 쪽 |
| `make/` | 만들기 쪽의 글, 움직임, 모양, 보기 영상 |
| `terms/`, `how-ai-answers/` | AI 알기 |
| `studio/` | 학교 프로그램(선거, 독도, 퀴즈쇼, 내 그림 살리기) |
| `training/` | 연수 자료 두 번 |
| `guide/`, `data/` | 업무 안내서(`work.html`) |
| `shared/` | 여러 쪽이 함께 쓰는 모양과 동작. 새 쪽은 `tokens.css`, `app.css`, `base.css`를 씁니다 |
| `supabase/` | 내 그림 살리기와 선거 함께 개표가 쓰는 서버 |
| `tools/` | 만들기와 점검 도구. 사이트는 읽지 않습니다 |
| `docs/` | 기록. [결정 기록](decisions.md)에 이유가 있습니다 |
| `guide/index.html`, `sueopseoga/`, `start/`, `library/`, `iamodu/`, `contest/`, `showcase/`, `class/`, `ai/` | 옛 주소를 새 쪽으로 보내는 파일. 인쇄한 QR 때문에 남겨 두었습니다 |

## 5. 때마다 볼 것

- **요금과 화면 그림**: AI 회사가 자주 바꿉니다. 고치면 화면에 적힌 확인 날짜도 함께 바꿉니다.
- **추천 사이트**: 학기마다 한 번 `node tools/check-links.js`를 돌립니다. 「없어짐」이 나온 곳은 눌러 보고, 정말 열리지 않으면 `make/sites-data.js`에서 뺍니다.
- **교사 스튜디오**: 새 판이 나오면 `make/teacher-studio.zip`을 바꿉니다. 원본은 [teacher-studio](https://github.com/zln02/teacher-studio)의 `dist/teacher-studio-bag.zip`입니다.

## 6. 서버가 필요한 두 가지

「내 그림 살리기」와 「선거 함께 개표」만 Supabase를 씁니다. 계정 주인이 바뀌면 [supabase/README.md](../supabase/README.md)를 보고 새 계정에 다시 설치해야 합니다. 나머지는 서버 없이 돕니다.

## 7. 지키기로 한 것

- 학생 이름, 사진, 성적이 들어간 보기를 넣지 않습니다.
- 외부 글꼴, 광고, 방문자 추적을 넣지 않습니다. 교실 인터넷이 끊겨도 열려야 합니다.
- 누르는 곳은 44px 이상, 설명 글은 16px 이상으로 둡니다.
- 비밀번호와 열쇠를 저장소에 올리지 않습니다.
