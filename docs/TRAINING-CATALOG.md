# 수업서가 연수 자료 운영

- K-MOOC의 정적 사본은 `data/kmooc-courses.json`이다. 종전 GitHub Actions와 Supabase에서 같은 수집 함수를 쓴다.
- 배움누리터에서 확인한 공개 목록과 KERIS에서 확인한 모집 공고는 `data/teacher-training.json`에 기록한다. 명시된 접수 시작일과 마감일이 있는 AI 과정만 추가한다. 날짜는 한국 시간 기준이다. 배움누리터 상세보기는 로그인이 필요하므로 과정명으로 바로 검색한 공식 목록 주소를 넣는다.
- 수강료와 직무연수 인정 시간은 기관이 해당 과정에 명시한 값만 넣는다. 이수증, 학점은행, 평생학습계좌 인정 표시는 직무연수 인정의 근거로 쓰지 않는다. KERIS는 공개 공고의 접수 기간과 신청 자격을 대조한다. 접수 중인 공고를 확인하지 못했으면 그 출처의 강좌 배열을 비운다.
- 배움누리터의 웹 크롤러 안내가 `.do` 경로를 제한한다. 배움누리터·KERIS는 수동 원문 확인과 원본 링크를 쓴다. 로그인 영역·학교 공문·나이스 개인 이력은 수집하지 않는다.
- 수동 목록 갱신 후 `node tools/sync-data.js --only data/teacher-training.json`을 실행한다. 종료된 과정은 남아 있어도 화면에서 자동으로 빠진다.

## Supabase에서 두 공개 API 실행

1. 기존 프로젝트의 관리자 권한으로 `20261214153000_training_catalog.sql`을 적용한다.
2. 공공데이터포털에서 [K-MOOC](https://www.data.go.kr/data/15042355/openapi.do)와 [전국평생학습강좌](https://www.data.go.kr/data/15013110/standard.do)를 각각 활용 신청한다. GitHub Actions에 넣은 키는 Supabase에 자동 전달되지 않는다. 동일한 일반 인증키여도 서비스별 활용 신청을 확인한다.
3. Edge Function 비밀값에 `KMOOC_SERVICE_KEY`, `LIFELONG_SERVICE_KEY`와 새로 생성한 무작위 `TRAINING_SYNC_TOKEN`을 저장한다. 같은 `TRAINING_SYNC_TOKEN`을 데이터베이스 Vault에 `training_sync_token`이라는 이름으로 저장한다. 실제 값은 문서나 SQL 파일에 쓰지 않는다.
4. `supabase functions deploy training-sync --project-ref dovpodhwmredayldjrvb --use-api`를 실행한다. 공개 GET은 강좌 자료만 읽고, 수집 POST는 별도 토큰으로 확인한다.
5. Supabase Cron에서 다음 SQL을 실행한다. 분리한 두 작업은 한국 시간으로 07:23과 07:28에 돈다. 처음 한 번은 각 작업의 SQL을 수동 실행해 HTTP 성공과 `checked_at` 갱신을 확인한다. Vault 항목이 없으면 HTTP 호출이 발생하지 않는다.

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('training-kmooc', '23 22 * * *', $$
  select net.http_post(
    url := 'https://dovpodhwmredayldjrvb.supabase.co/functions/v1/training-sync?provider=kmooc',
    headers := jsonb_build_object('authorization', 'Bearer ' || decrypted_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 130000
  ) from vault.decrypted_secrets where name = 'training_sync_token';
$$);

select cron.schedule('training-lifelong', '28 22 * * *', $$
  select net.http_post(
    url := 'https://dovpodhwmredayldjrvb.supabase.co/functions/v1/training-sync?provider=lifelong',
    headers := jsonb_build_object('authorization', 'Bearer ' || decrypted_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 130000
  ) from vault.decrypted_secrets where name = 'training_sync_token';
$$);
```

6. K-MOOC GET 응답과 평생학습 후보 저장을 확인한 뒤 `sueopseoga/index.html`에 `<meta name="training-feed" content="https://dovpodhwmredayldjrvb.supabase.co/functions/v1/training-sync">`를 추가하고 배포한다. 이후에는 Supabase 데이터 갱신만으로 K-MOOC 온라인 목록이 바뀐다. 서버 응답 실패 시 정적 사본이 보이고 마감된 과정은 계속 숨겨진다.

전국평생학습강좌 API는 검토 후보를 비공개로 저장한다. 전국 데이터에 접수일과 교육일이 뒤바뀐 사례를 확인했으므로 공개 화면에는 운영기관에서 실제 접수 중임을 대조한 과정만 수동 목록에 추가한다. 기관 공고에서 확인한 신청 주소와 조건을 우선한다. 이 API에는 정원 소진이나 교원 직무연수 인정 상태가 없다.

[Supabase Cron·Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions) · [배움누리터 연수 안내](https://www.neti.go.kr/hp/hm/htmlConvert.do?menuId=3000000036) · [KERIS 공고](https://cet.keris.or.kr/usr/community/selectNoticeListPageVw.do?menuNo=42100)
