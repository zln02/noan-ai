# 미술 수업용 생성 서버

`studio/art-motion/`의 유료 생성 요청만 처리한다. 브라우저에는 Luma 키를 넣지 않는다.

## 배포 순서

1. Supabase SQL Editor에서 `migrations/202610120001_art_motion.sql` 실행
2. 마지막 주석의 `insert into art_sessions...`를 수업 코드·종료 시각에 맞춰 실행. 기본값은 20명, 1인당 이미지 1회·540p 영상 1회다.
3. Edge Function Secrets에 `LUMA_AGENTS_API_KEY` 저장
4. `supabase functions deploy art-motion --project-ref dovpodhwmredayldjrvb --no-verify-jwt`
5. `studio/art-motion/index.html`에서 수업 코드로 실제 그림 1장만 시험

학생 이름은 받지 않는다. 그림은 Supabase Storage에 저장하지 않으며 Luma에 인라인으로 전달한다. 생성 결과 URL은 내려받기용으로만 보여 준다.

# 학생 선거 투표: 학교 선거 목록

`studio/vote/`의 「학교 선거 목록」(사이트 어디서나 보이는 선거 목록)만 처리한다. 저장하는 것은 선거 제목·방식·상태·시각뿐이다. 후보자 이름, 표, 투표자 수, 선관위 번호는 받지 않는다(후보자가 학생이라 이름을 서버에 두지 않는다).

## 켜는 순서

1. Supabase SQL Editor에서 `migrations/20261202120000_vote_board.sql` 실행
2. 교사용 번호를 한 번 정한다(숫자 8~16자리). 번호는 저장소·문서에 적지 않는다: `select public.vote_board_set_code('…');`
3. 선거 도구에서 선거를 만들 때 「학교 선거 목록에 올리기」를 켜고 교사용 번호를 넣어 본다

## 알아 둘 것

- 페이지는 표를 직접 읽거나 쓰지 못하고 `vote_board_list / publish / update / remove` 함수만 부른다. 올리려면 교사용 번호가 맞아야 하고, 상태 바꾸기·내리기는 올린 기기가 가진 값이 맞아야 한다.
- 틀린 교사용 번호가 15분에 10번 들어오면 올리기가 15분 잠긴다.
- 올린 지 60일, 마감한 지 14일이 지나면 목록에서 사라지고 지워진다. 통째로 비우려면 `delete from public.vote_board;`
- 선거 제목에 학생 이름을 넣지 않는다(제목은 누구나 본다).
- 이 SQL을 실행하기 전에는 선거 도구 첫 화면에 「학교 선거 목록을 불러오지 못했어요」가 보이고, 나머지 기능은 그대로 동작한다.


## 수업서가 연수 자동 갱신

K-MOOC와 전국평생학습 API를 기존 Supabase 프로젝트에서 매일 읽을 수 있다. 화면은 GitHub Pages에 둔다. 세부 절차와 수동 공고 관리 방법은 [연수 자료 운영](../docs/TRAINING-CATALOG.md)에 있다.
