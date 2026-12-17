-- 종이 개표 전광판. 20261202120000_vote_board.sql 다음에 적용한다.
-- 시청 링크에는 랜덤 ID와 브라우저 전용 라벨키를 넣는다. 라벨키는 서버에 보내지 않는다.
-- 관리자 연결키(p_secret)는 앞 32자리 링크 난수와 뒤 32자리 PIN 파생값을 합친다.
-- 쓰기 키, 관리자 링크 난수, 연결키 전체는 SHA-256 해시만 보관한다.
-- labels와 backup은 브라우저에서 암호화한 값이다. PIN 확인과 암복호화는 기기에서 한다.
-- 시청자는 labels만, 관리자 연결키로 재개하는 기기는 backup까지 받을 수 있다.
-- 전광판마다 최신 집계 한 건만 유지한다. 시작 24시간 뒤 접근을 막고 다음 시작 때 삭제한다.

create table if not exists private.vote_live (
  id         text collate "C" primary key check (id ~ '^[0-9a-f]{32}$'),
  owner_hash bytea not null check (octet_length(owner_hash) = 32),
  admin_hash bytea not null check (octet_length(admin_hash) = 32),
  secret_hash bytea not null check (octet_length(secret_hash) = 32 and secret_hash <> owner_hash),
  resume_fails smallint not null default 0 check (resume_fails between 0 and 4),
  resume_locked_until timestamptz,
  labels     text not null,
  backup     text not null,
  seq        integer not null default 0 check (seq >= 0),
  state      jsonb not null,
  delayed_locked boolean not null default false,
  updated_at timestamptz not null,
  expires_at timestamptz not null
);

alter table private.vote_live enable row level security;
revoke all on private.vote_live from public, anon, authenticated;

-- JSON 숫자는 -> 로 꺼내 JSON 표기 그대로 검사한다. 문자열 "1", 소수, 큰 수를
-- 정수로 변환하기 전에 거른다. 객체 두 단계 모두 허용한 필드만 받는다.
create or replace function private.vote_live_valid(p_state jsonb)
returns boolean
language plpgsql immutable set search_path = ''
as $$
declare
  uint_pattern constant text := '^(0|[1-9][0-9]{0,5}|1000000)$';
  phase text := p_state ->> 'phase';
  races jsonb := p_state -> 'races';
  race jsonb;
  item jsonb;
  numbers integer[];
  count_length integer;
  tally integer;
begin
  if jsonb_typeof(p_state) is distinct from 'object' or pg_column_size(p_state) > 32768 then
    return false;
  end if;
  if (p_state - array['phase','practice','voters','expected','delayed','focus','races'] = '{}'::jsonb
      and phase in ('ready','counting','checking','review','announced','closed')
      and jsonb_typeof(p_state -> 'practice') = 'boolean'
      and (p_state -> 'voters')::text ~ uint_pattern
      and (not (p_state ? 'expected') or (p_state -> 'expected')::text ~ uint_pattern)
      and (not (p_state ? 'delayed') or jsonb_typeof(p_state -> 'delayed') = 'boolean')
      and (p_state -> 'focus')::text ~ '^(0|[1-9]|1[0-9])$'
      and jsonb_typeof(races) = 'array') is not true then
    return false;
  end if;
  if jsonb_array_length(races) not between 1 and 20
     or (p_state ->> 'focus')::integer >= jsonb_array_length(races) then
    return false;
  end if;

  for race in select value from jsonb_array_elements(races) loop
    if jsonb_typeof(race) <> 'object' then
      return false;
    end if;
    if (race - array['total','kind','numbers','counts'] = '{}'::jsonb
        and (race -> 'total')::text ~ uint_pattern
        and race ->> 'kind' in ('pick','yesno')
        and jsonb_typeof(race -> 'numbers') = 'array'
        and race ? 'counts') is not true then
      return false;
    end if;

    if race ->> 'kind' = 'pick' then
      if jsonb_array_length(race -> 'numbers') not between 1 and 20 then
        return false;
      end if;
      numbers := '{}';
      for item in select value from jsonb_array_elements(race -> 'numbers') loop
        if item::text !~ '^[1-9][0-9]?$' then
          return false;
        end if;
        if item::integer = any(numbers) then
          return false;
        end if;
        numbers := array_append(numbers, item::integer);
      end loop;
      count_length := cardinality(numbers) + 1;  -- 기호 순서대로, 마지막은 무효표
    else
      if race -> 'numbers' <> '[]'::jsonb then
        return false;
      end if;
      count_length := 3;  -- 찬성, 반대, 무효
    end if;

    if phase = 'announced' then
      if jsonb_array_length(races) <> 1 or race ->> 'kind' <> 'pick' or count_length <> 3
         or race -> 'total' is distinct from p_state -> 'expected'
         or (race ->> 'total')::integer = 0
         or ((p_state ->> 'voters')::integer > 0
             and (race ->> 'total')::integer > (p_state ->> 'voters')::integer)
         or race -> 'counts' = 'null'::jsonb then
        return false;
      end if;
    elsif race -> 'counts' = 'null'::jsonb then
      continue;
    elsif phase in ('ready','checking','review') or p_state -> 'delayed' = 'true'::jsonb then
      return false;
    end if;
    if jsonb_typeof(race -> 'counts') <> 'array' then
      return false;
    end if;
    if jsonb_array_length(race -> 'counts') <> count_length then
      return false;
    end if;
    tally := 0;
    for item in select value from jsonb_array_elements(race -> 'counts') loop
      if item::text !~ uint_pattern then
        return false;
      end if;
      tally := tally + item::integer;
    end loop;
    if tally <> (race ->> 'total')::integer
       or (phase = 'announced' and race -> 'counts' -> 0 = race -> 'counts' -> 1) then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

-- 패딩 없는 base64url 문자와 길이만 검사한다. 암호문 자체는 해석하지 않는다.
create or replace function private.vote_live_cipher(p_value text, p_max integer)
returns boolean
language sql immutable set search_path = ''
as $$
  select p_value is not null and octet_length(p_value) between 32 and p_max
    and p_value collate "C" ~ '^[A-Za-z0-9_-]+$';
$$;

revoke all on function private.vote_live_valid(jsonb), private.vote_live_cipher(text,integer)
  from public, anon, authenticated;

create or replace function public.vote_live_start(
  p_code text, p_id text, p_owner text, p_state jsonb, p_secret text, p_backup text, p_labels text
)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  secret text;
  owner_digest bytea;
  secret_digest bytea;
  live private.vote_live%rowtype;
  stamp timestamptz;
begin
  -- 시작끼리는 한 줄에서 차례로 잠금 횟수와 정원을 확인한다. 전송과 조회는 이 줄을 잠그지 않는다.
  select code_hash into secret from private.vote_board_secret where id = 1 for update;
  if secret is null then
    return jsonb_build_object('ok', false, 'reason', 'not_set');
  end if;
  stamp := clock_timestamp();
  delete from private.vote_board_fail where at < stamp - interval '1 day';
  if (select count(*) from private.vote_board_fail where at > stamp - interval '15 minutes') >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;
  if p_code is null or char_length(p_code) > 64 or extensions.crypt(p_code, secret) is distinct from secret then
    insert into private.vote_board_fail(at) values (clock_timestamp());
    return jsonb_build_object('ok', false, 'reason', 'bad_code');
  end if;
  if p_id is null or p_id collate "C" !~ '^[0-9a-f]{32}$'
     or p_owner is null or p_owner collate "C" !~ '^[0-9a-f]{64}$'
     or p_secret is null or p_secret collate "C" !~ '^[0-9a-f]{64}$' or p_owner = p_secret
     or not private.vote_live_valid(p_state)
     or not private.vote_live_cipher(p_backup, 260000) or not private.vote_live_cipher(p_labels, 120000) then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;

  owner_digest := extensions.digest(p_owner, 'sha256');
  secret_digest := extensions.digest(p_secret, 'sha256');
  stamp := clock_timestamp();
  delete from private.vote_live where expires_at <= stamp;
  select * into live from private.vote_live where id = p_id for update;
  if found then
    -- 시작 응답 유실도 안전하게 재시도한다. 진행 중인 판을 0으로 되돌리지 않는다.
    if live.owner_hash <> owner_digest or live.secret_hash <> secret_digest or live.seq <> 0
       or live.state <> p_state or live.backup <> p_backup or live.labels <> p_labels then
      return jsonb_build_object('ok', false, 'reason', 'taken');
    end if;
  else
    if (select count(*) from private.vote_live) >= 200 then
      return jsonb_build_object('ok', false, 'reason', 'full');
    end if;
    insert into private.vote_live(id, owner_hash, admin_hash, secret_hash, state, delayed_locked,
                                  backup, labels, updated_at, expires_at)
      values (p_id, owner_digest, extensions.digest(left(p_secret, 32), 'sha256'), secret_digest,
              p_state, p_state ->> 'phase' <> 'ready', p_backup, p_labels, stamp, stamp + interval '24 hours')
      returning * into live;
  end if;
  return jsonb_build_object('ok', true, 'seq', live.seq, 'updated_at', live.updated_at);
end;
$$;

create or replace function public.vote_live_send(
  p_id text, p_owner text, p_seq integer, p_state jsonb, p_backup text, p_next_owner text default null
)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  live private.vote_live%rowtype;
  next_hash bytea;
begin
  if p_id is null or p_id collate "C" !~ '^[0-9a-f]{32}$' then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  select * into live from private.vote_live where id = p_id for update;
  if not found or live.expires_at <= clock_timestamp() then
    return jsonb_build_object('ok', false, 'reason', 'gone');
  end if;
  if p_owner is null or p_owner collate "C" !~ '^[0-9a-f]{64}$'
     or live.owner_hash <> extensions.digest(p_owner, 'sha256') then
    return jsonb_build_object('ok', false, 'reason', 'denied');
  end if;
  if p_seq is null or p_seq < 0 or not private.vote_live_valid(p_state)
     or not private.vote_live_cipher(p_backup, 260000) or p_next_owner collate "C" !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  next_hash := coalesce(extensions.digest(p_next_owner, 'sha256'), live.owner_hash);
  if next_hash = live.secret_hash then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  -- 기기 전환은 집계·백업과 함께 한 번만 반영한다. 이전 키는 즉시 만료한다.
  -- 전환 응답 유실 시에는 관리자 연결키로 resume을 호출해 새 백업을 확인한다.
  if p_seq - 1 = live.seq then
    -- 준비 화면으로 돌아와도 공개 방식은 잠긴다. 발표 후에는 같은 상태로 인계할 수 있다.
    if (live.state ->> 'phase' = 'announced' and p_state <> live.state)
       or ((live.delayed_locked or p_state ->> 'phase' <> 'ready')
           and coalesce(live.state -> 'delayed', 'false'::jsonb)
               <> coalesce(p_state -> 'delayed', 'false'::jsonb)) then
      return jsonb_build_object('ok', false, 'reason', 'bad_input');
    end if;
    update private.vote_live set seq = p_seq, state = p_state, backup = p_backup,
        delayed_locked = live.delayed_locked or p_state ->> 'phase' <> 'ready',
        owner_hash = next_hash, updated_at = clock_timestamp()
      where id = p_id returning * into live;
  elsif p_seq <> live.seq or p_state <> live.state or p_backup <> live.backup or next_hash <> live.owner_hash then
    return jsonb_build_object('ok', false, 'reason', 'conflict');
  end if;
  return jsonb_build_object('ok', true, 'seq', live.seq, 'updated_at', live.updated_at);
end;
$$;

create or replace function public.vote_live_read(p_id text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('ok', true, 'seq', seq, 'updated_at', updated_at, 'state', state, 'labels', labels)
       from private.vote_live where id = p_id and expires_at > statement_timestamp()),
    jsonb_build_object('ok', false, 'reason', 'gone')
  );
$$;

create or replace function public.vote_live_resume(p_id text, p_secret text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  live private.vote_live%rowtype;
  stamp timestamptz;
begin
  -- 링크 난수가 일치하는 요청만 해당 행을 잠근다. 시청 ID만으로는 실패를 누적하거나
  -- 잠금 상태를 확인할 수 없다. 동시 요청은 직전 요청이 끝난 뒤의 횟수를 읽는다.
  select * into live from private.vote_live
    where id = p_id and p_secret collate "C" ~ '^[0-9a-f]{64}$'
      and admin_hash = extensions.digest(left(p_secret, 32), 'sha256')
    for update;
  if not found then
    if exists (select 1 from private.vote_live where id = p_id and expires_at > clock_timestamp()) then
      return jsonb_build_object('ok', false, 'reason', 'denied');
    end if;
    return jsonb_build_object('ok', false, 'reason', 'gone');
  end if;
  stamp := clock_timestamp();
  if live.expires_at <= stamp then
    return jsonb_build_object('ok', false, 'reason', 'gone');
  end if;
  if live.resume_locked_until > stamp then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;

  -- 앞부분이 확인됐으므로 전체 해시 불일치는 PIN 파생값 오류다.
  -- 다섯 번째 오류부터 5분 잠금. 잠금 중 요청으로 기한을 연장하지 않는다.
  if live.secret_hash <> extensions.digest(p_secret, 'sha256') then
    if live.resume_fails = 4 then
      update private.vote_live set resume_fails = 0, resume_locked_until = stamp + interval '5 minutes'
        where id = p_id;
      return jsonb_build_object('ok', false, 'reason', 'locked');
    end if;
    update private.vote_live set resume_fails = resume_fails + 1, resume_locked_until = null
      where id = p_id;
    return jsonb_build_object('ok', false, 'reason', 'denied');
  end if;
  if live.resume_fails > 0 or live.resume_locked_until is not null then
    update private.vote_live set resume_fails = 0, resume_locked_until = null where id = p_id;
  end if;
  return jsonb_build_object('ok', true, 'seq', live.seq, 'backup', live.backup,
                            'state', live.state, 'labels', live.labels);
end;
$$;

create or replace function public.vote_live_stop(p_id text, p_owner text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  live private.vote_live%rowtype;
begin
  if p_id is null or p_id collate "C" !~ '^[0-9a-f]{32}$' then
    return jsonb_build_object('ok', false, 'reason', 'bad_input');
  end if;
  select * into live from private.vote_live where id = p_id for update;
  if not found or live.expires_at <= clock_timestamp() then
    return jsonb_build_object('ok', false, 'reason', 'gone');
  end if;
  if p_owner is null or p_owner collate "C" !~ '^[0-9a-f]{64}$'
     or live.owner_hash <> extensions.digest(p_owner, 'sha256') then
    return jsonb_build_object('ok', false, 'reason', 'denied');
  end if;
  delete from private.vote_live where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.vote_live_start(text,text,text,jsonb,text,text,text),
  public.vote_live_send(text,text,integer,jsonb,text,text), public.vote_live_read(text),
  public.vote_live_resume(text,text),
  public.vote_live_stop(text,text) from public, anon, authenticated;
grant execute on function public.vote_live_start(text,text,text,jsonb,text,text,text),
  public.vote_live_send(text,text,integer,jsonb,text,text), public.vote_live_read(text),
  public.vote_live_resume(text,text),
  public.vote_live_stop(text,text) to anon, authenticated;
