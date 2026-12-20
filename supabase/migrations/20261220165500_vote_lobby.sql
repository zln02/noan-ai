-- Only the site operator may feature one real paper election. A room ID alone is
-- never published. Use a new random tag when changing the featured election.
create table if not exists private.vote_listing (
  slot boolean primary key default true check (slot),
  room text not null unique references private.vote_access(room) on delete cascade,
  tag text not null unique check (tag ~ '^[a-f0-9]{32}$'),
  school text not null check (length(school) between 1 and 30),
  title text not null check (length(title) between 1 and 36),
  wall_salt text not null check (wall_salt ~ '^[a-f0-9]{32}$'),
  wall_box text not null check (length(wall_box) between 128 and 512 and wall_box ~ '^[A-Za-z0-9_-]+$')
);
alter table private.vote_listing enable row level security;
revoke all on private.vote_listing from public, anon, authenticated;

create or replace function public.vote_lobby(p jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  op text := p->>'op';
  item record;
  opened jsonb;
  denied constant jsonb := '{"ok":false,"reason":"denied"}';
begin
  if (jsonb_typeof(p)='object' and octet_length(p::text)<8192
      and op in ('list','wall','chair')) is not true then return denied; end if;
  select l.*, r.phase, r.paused, a.code into item
    from private.vote_listing l
    join private.vote_room r on r.id=l.room
    join private.vote_access a on a.room=l.room
    where l.slot and not r.practice and r.expires_at>clock_timestamp()
      and r.phase in ('ready','counting','review','announced');
  if op='list' then
    if not found then return '{"ok":true,"channel":null}'; end if;
    return jsonb_build_object('ok',true,'channel',jsonb_build_object(
      'tag',item.tag,'school',item.school,'title',item.title,'phase',item.phase,'paused',item.paused));
  end if;
  if not found or item.tag is distinct from p->>'tag' then return denied; end if;
  -- The same server-side PIN check and lockout covers home, number and school links.
  opened:=public.vote_room_access(jsonb_build_object('op','open','code',item.code,'pin',p->'pin'));
  if (opened->>'ok') is distinct from 'true' then return denied; end if;
  if op='wall' then
    return jsonb_build_object('ok',true,'salt',item.wall_salt,'box',item.wall_box);
  end if;
  return opened || jsonb_build_object('code',item.code);
end;
$$;
revoke all on function public.vote_lobby(jsonb) from public;
grant execute on function public.vote_lobby(jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
