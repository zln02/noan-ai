-- 학생 선거 투표: 학교 선거 목록 (사이트 어디서나 보이는 목록)
-- 소유자가 Supabase SQL Editor 에서 직접 실행한다. 실행 뒤 맨 아래 안내대로 교사용 번호를 한 번 정한다.
--
-- 저장하는 것: 선거 제목, 방식(전자·종이), 상태(준비·투표 중·개표 중·마감), 시각.
-- 저장하지 않는 것: 후보자 이름, 학생 이름·학번, 표, 투표자 수, 선관위 번호, IP·기기 정보.
-- 후보자 정보와 표는 선거 도구가 기기 안에만 둔다 (studio/vote/). 그래서 이 표에는 학생 개인정보가 없다.
--
-- 페이지(anon)는 표를 직접 읽거나 쓰지 못한다. 아래 함수 네 개로만 다룬다.
--   vote_board_list()                          목록 읽기 (누구나)
--   vote_board_publish(교사용 번호, …)          선거 올리기 (교사용 번호가 맞아야)
--   vote_board_update(선거 id, 소유 값, 상태)   상태 바꾸기 (선거를 올린 기기가 가진 소유 값이 맞아야)
--   vote_board_remove(선거 id, 소유 값)         내리기
-- 선거는 올린 지 60일, 마감한 지 14일이 지나면 목록에서 사라지고 지워진다.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;   -- API 로 드러나지 않는 곳
revoke all on schema private from anon, authenticated;

create table if not exists private.vote_board_secret (
  id         smallint primary key default 1 check (id = 1),
  code_hash  text        not null,                       -- 교사용 번호의 bcrypt 해시. 번호 자체는 저장하지 않는다
  updated_at timestamptz not null default now()
);

create table if not exists private.vote_board_fail (     -- 틀린 교사용 번호 시도 (시각만). 잠금 판단에 쓴다
  at timestamptz not null default now()
);

create table if not exists public.vote_board (
  id         text        primary key check (id ~ '^[A-Za-z0-9_-]{6,40}$'),
  title      text        not null check (char_length(title) between 1 and 60 and title !~ '[[:cntrl:]]'),
  mode       text        not null check (mode in ('e', 'paper')),
  status     text        not null check (status in ('ready', 'open', 'counting', 'closed')),
  owner_hash text        not null,                       -- 올린 기기가 가진 소유 값의 SHA-256. 값 자체는 저장하지 않는다
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '60 days'
);

comment on table public.vote_board is '학생 선거 투표의 학교 선거 목록. 제목·방식·상태만. 후보자·학생 정보 없음. 페이지는 vote_board_* 함수로만 접근.';

alter table public.vote_board enable row level security;   -- 정책 없음: 함수(security definer)만 접근
revoke all on public.vote_board from anon, authenticated;

-- 목록 읽기: 누구나. 소유 값 해시와 만료 시각은 내보내지 않는다.
create or replace function public.vote_board_list()
returns table (id text, title text, mode text, status text, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select b.id, b.title, b.mode, b.status, b.created_at, b.updated_at
  from public.vote_board b
  where b.expires_at > now()
  order by b.created_at desc
  limit 100;
$$;

-- 선거 올리기. 결과: {"ok": true} 또는 {"ok": false, "reason": "..."}
--   not_set  교사용 번호를 아직 정하지 않음      locked   틀린 번호가 잇달아 들어와 15분 동안 잠김
--   bad_code 교사용 번호가 틀림                  bad_input 값이 형식에 맞지 않음
--   taken    같은 id 를 다른 기기가 이미 올림     full     목록이 가득 참 (200개)
create or replace function public.vote_board_publish(p_code text, p_id text, p_title text, p_mode text, p_status text, p_owner text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_hash  text;
  v_owner text;
  v_title text := btrim(coalesce(p_title, ''));
  v_old   text;
begin
  delete from private.vote_board_fail where at < now() - interval '1 day';
  delete from public.vote_board where expires_at <= now();
  select code_hash into v_hash from private.vote_board_secret where id = 1;
  if v_hash is null then
    return jsonb_build_object('ok', false, 'reason', 'not_set');
  end if;
  if (select count(*) from private.vote_board_fail where at > now() - interval '15 minutes') >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;
  if p_code is null or char_length(p_code) > 64 or extensions.crypt(p_code, v_hash) <> v_hash then
    insert into private.vote_board_fail default values;
    return jsonb_build_object('ok', false, 'reason', 'bad_code');
  end if;
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{6,40}$' or char_length(v_title) not between 1 and 60 or v_title ~ '[[:cntrl:]]'
     or p_mode is null or p_mode not in ('e', 'paper') or p_status is null or p_status not in ('ready', 'open', 'counting', 'closed')
     or p_owner is null or char_length(p_owner) not between 16 and 80 then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  v_owner := encode(extensions.digest(p_owner, 'sha256'), 'hex');
  select owner_hash into v_old from public.vote_board where id = p_id;
  if v_old is not null and v_old <> v_owner then
    return jsonb_build_object('ok', false, 'reason', 'taken');
  end if;
  if v_old is null and (select count(*) from public.vote_board) >= 200 then
    return jsonb_build_object('ok', false, 'reason', 'full');
  end if;
  insert into public.vote_board (id, title, mode, status, owner_hash)
  values (p_id, v_title, p_mode, p_status, v_owner)
  on conflict (id) do update
    set title = excluded.title, mode = excluded.mode, status = excluded.status, updated_at = now(),
        expires_at = now() + case when excluded.status = 'closed' then interval '14 days' else interval '60 days' end;
  return jsonb_build_object('ok', true);
end;
$$;

-- 상태 바꾸기. reason: gone (목록에 없음) · denied (소유 값이 다름) · bad_input
create or replace function public.vote_board_update(p_id text, p_owner text, p_status text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_old text;
begin
  if p_status is null or p_status not in ('ready', 'open', 'counting', 'closed') or p_owner is null or char_length(p_owner) > 80 then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  select owner_hash into v_old from public.vote_board where id = p_id and expires_at > now();
  if v_old is null then
    return jsonb_build_object('ok', false, 'reason', 'gone');
  end if;
  if v_old <> encode(extensions.digest(p_owner, 'sha256'), 'hex') then
    return jsonb_build_object('ok', false, 'reason', 'denied');
  end if;
  update public.vote_board
     set status = p_status, updated_at = now(),
         expires_at = now() + case when p_status = 'closed' then interval '14 days' else interval '60 days' end
   where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 목록에서 내리기. 이미 없으면 그것도 성공으로 본다.
create or replace function public.vote_board_remove(p_id text, p_owner text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_old text;
begin
  if p_owner is null or char_length(p_owner) > 80 then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  select owner_hash into v_old from public.vote_board where id = p_id;
  if v_old is null then
    return jsonb_build_object('ok', true);
  end if;
  if v_old <> encode(extensions.digest(p_owner, 'sha256'), 'hex') then
    return jsonb_build_object('ok', false, 'reason', 'denied');
  end if;
  delete from public.vote_board where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 교사용 번호 정하기·바꾸기: 소유자만 (SQL Editor). 페이지에서는 부를 수 없다.
create or replace function public.vote_board_set_code(p_code text)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_code is null or p_code !~ '^[0-9]{8,16}$' then
    raise exception '교사용 번호는 숫자 8~16자리로 정해 주세요';
  end if;
  insert into private.vote_board_secret (id, code_hash) values (1, extensions.crypt(p_code, extensions.gen_salt('bf', 10)))
  on conflict (id) do update set code_hash = excluded.code_hash, updated_at = now();
  delete from private.vote_board_fail;
  return '교사용 번호를 저장했어요';
end;
$$;

revoke all on function public.vote_board_list() from public;
revoke all on function public.vote_board_publish(text, text, text, text, text, text) from public;
revoke all on function public.vote_board_update(text, text, text) from public;
revoke all on function public.vote_board_remove(text, text) from public;
revoke all on function public.vote_board_set_code(text) from public, anon, authenticated;
grant execute on function public.vote_board_list() to anon, authenticated;
grant execute on function public.vote_board_publish(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.vote_board_update(text, text, text) to anon, authenticated;
grant execute on function public.vote_board_remove(text, text) to anon, authenticated;

-- 실행한 뒤 한 번만 (번호는 직접 정해서 넣는다. 이 파일이나 저장소에 적지 않는다):
--   select public.vote_board_set_code('여기에 숫자 8자리 이상');
-- 목록을 통째로 비우려면:
--   delete from public.vote_board;
-- 지금 목록을 보려면:
--   select id, title, mode, status, created_at, expires_at from public.vote_board order by created_at desc;
