-- New real paper rooms are discoverable on other computers. Preserve the
-- operator-pinned listing and never publish historical or practice rooms.
create table if not exists private.vote_channels (
  room text primary key references private.vote_access(room) on delete cascade,
  tag text not null unique check (tag ~ '^[a-f0-9]{32}$' and tag <> room),
  school text not null check (length(school) between 1 and 30),
  title text not null check (length(title) between 1 and 36),
  wall_salt text not null check (wall_salt ~ '^[a-f0-9]{32}$'),
  wall_box text not null check (length(wall_box) between 128 and 512 and wall_box ~ '^[A-Za-z0-9_-]+$'),
  listed_at timestamptz not null default clock_timestamp()
);
alter table private.vote_channels enable row level security;
revoke all on private.vote_channels from public, anon, authenticated;

create or replace view private.vote_directory as
  select l.room,l.tag,l.school,l.title,l.wall_salt,l.wall_box,l.listed_at,
         r.phase,r.paused,a.code
    from (
      select room,tag,school,title,wall_salt,wall_box,'infinity'::timestamptz as listed_at
        from private.vote_listing where slot
      union all
      select room,tag,school,title,wall_salt,wall_box,listed_at from private.vote_channels
    ) l
    join private.vote_room r on r.id=l.room
    join private.vote_access a on a.room=l.room
    where not r.practice and r.expires_at>clock_timestamp()
      and r.phase in ('ready','counting','review','announced');
revoke all on private.vote_directory from public, anon, authenticated;

create or replace function public.vote_lobby(p jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  op text := p->>'op';
  rid text := p->>'id';
  org text := btrim(p->>'school');
  election text := btrim(p->>'title');
  item record;
  result jsonb;
  opened jsonb;
  denied constant jsonb := '{"ok":false,"reason":"denied"}';
  invalid constant jsonb := '{"ok":false,"reason":"invalid"}';
begin
  if (jsonb_typeof(p)='object' and octet_length(p::text)<8192
      and op in ('list','wall','chair','create','edit')) is not true then return denied; end if;
  if op='list' then
    select coalesce(jsonb_agg(jsonb_build_object('tag',tag,'school',school,'title',title,
      'phase',phase,'paused',paused,'ref',upper(right(room,5))) order by listed_at desc,tag),'[]'::jsonb)
      into result from private.vote_directory;
    -- Keep the single-channel response for older cached clients.
    return jsonb_build_object('ok',true,'channel',result->0,'channels',result);
  end if;

  if op in ('create','edit') then
    if (jsonb_typeof(p->'school')='string' and length(org) between 1 and 30
        and jsonb_typeof(p->'title')='string' and length(election) between 1 and 36
        and (org||election) !~ '[[:cntrl:]]') is not true then return invalid; end if;
    if op='edit' then
      -- Only the verified operator can edit a ready room at its current version.
      result:=public.vote_room(p);
      if result->>'ok'='true' then
        update private.vote_listing set school=org,title=election where room=rid;
        update private.vote_channels set school=org,title=election where room=rid;
      end if;
      return result;
    end if;
    if (p->'practice'='false'::jsonb and p->>'tag' ~ '^[a-f0-9]{32}$'
        and p->>'tag'<>rid and p->>'wall_salt' ~ '^[a-f0-9]{32}$'
        and length(p->>'wall_box') between 128 and 512 and p->>'wall_box' ~ '^[A-Za-z0-9_-]+$')
      is not true then return invalid; end if;
    -- Same lock as vote_room. A retry must match the original creator and tag.
    perform pg_advisory_xact_lock(73643173);
    if exists(select 1 from private.vote_room where id=rid) and not exists(
      select 1 from private.vote_directory where room=rid and tag=p->>'tag'
    ) then return denied; end if;
    if exists(select 1 from private.vote_listing where tag=p->>'tag') then return denied; end if;
    result:=public.vote_room(p);
    if result->>'ok' is distinct from 'true' then return result; end if;
    opened:=public.vote_room_access(p || '{"op":"register"}'::jsonb);
    if opened->>'ok' is distinct from 'true' then
      -- Roll back the entire creation, including the operator and access code.
      raise exception using errcode='P7501';
    end if;
    insert into private.vote_channels(room,tag,school,title,wall_salt,wall_box)
      values(rid,p->>'tag',org,election,p->>'wall_salt',p->>'wall_box')
      on conflict (room) do nothing;
    return result || jsonb_build_object('code',opened->>'code');
  end if;

  select * into item from private.vote_directory where tag=p->>'tag';
  if not found then return denied; end if;
  opened:=public.vote_room_access(jsonb_build_object('op','open','code',item.code,'pin',p->'pin'));
  if opened->>'ok' is distinct from 'true' then return denied; end if;
  if op='wall' then
    return jsonb_build_object('ok',true,'salt',item.wall_salt,'box',item.wall_box);
  end if;
  return opened || jsonb_build_object('code',item.code);
exception
  when sqlstate 'P7501' or unique_violation then return '{"ok":false,"reason":"retry"}';
end;
$$;
revoke all on function public.vote_lobby(jsonb) from public;
grant execute on function public.vote_lobby(jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
