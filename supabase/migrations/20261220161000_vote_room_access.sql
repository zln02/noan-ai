-- Private chair entry number, independent of the identifiers in viewer and counter links.
create table if not exists private.vote_access (
  room text primary key references private.vote_room(id) on delete cascade,
  code text unique not null check (code ~ '^[0-9]{8}$'),
  salt text not null, box text not null,
  fails integer not null default 0, blocked_until timestamptz
);
alter table private.vote_access enable row level security;
revoke all on private.vote_access from public, anon, authenticated;

create or replace function public.vote_room_access(p jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  op text := p->>'op';
  rid text := p->>'id';
  number_in text := p->>'code';
  pin text := p->>'pin';
  entry record;
  denied constant jsonb := '{"ok":false,"reason":"denied"}';
begin
  if (jsonb_typeof(p)='object' and octet_length(p::text)<8192) is not true then return denied; end if;

  if op in ('register','status') then
    if (rid ~ '^[0-9a-f]{32}$' and p->>'device' ~ '^[0-9a-f]{64}$'
        and p->>'admin' ~ '^[0-9a-f]{64}$') is not true then return denied; end if;
    perform 1 from private.vote_room r join private.vote_operator d on d.room=r.id
      where r.id=rid and r.expires_at>clock_timestamp() and d.is_admin
        and d.token=extensions.digest(p->>'device','sha256')
        and r.admin_key=extensions.digest(p->>'admin','sha256') for key share of r;
    if not found then return denied; end if;
    if op='register' then
      if (jsonb_typeof(p->'code')='string' and number_in ~ '^[0-9]{8}$'
          and p->>'salt' ~ '^[a-f0-9]{32}$' and length(p->>'box') between 128 and 512 and p->>'box' ~ '^[a-zA-Z0-9_-]+$') is not true
        then return denied; end if;
      -- Idempotent retries cannot overwrite an entry or reset its attempt limit.
      insert into private.vote_access(room,code,salt,box)
        values(rid,number_in,p->>'salt',p->>'box') on conflict do nothing;
    end if;
    select a.code into number_in from private.vote_access a where a.room=rid;
    if not found and op='register' then return '{"ok":false,"reason":"retry"}'; end if;
    return jsonb_build_object('ok',true,'code',number_in);
  end if;

  if (op='open' and jsonb_typeof(p->'code')='string' and number_in ~ '^[0-9]{8}$'
      and jsonb_typeof(p->'pin')='string' and pin ~ '^[0-9]{4,}$') is not true then return denied; end if;
  if length(pin)>64 then pin:='#'||encode(extensions.digest(pin,'sha256'),'hex'); end if;
  select a.*,r.pin_hash into entry from private.vote_access a join private.vote_room r on r.id=a.room
    where a.code=number_in and r.expires_at>clock_timestamp() for update of a;
  if not found or entry.blocked_until>clock_timestamp() then
    perform extensions.crypt(pin,extensions.gen_salt('bf',9));
    return denied;
  end if;
  if extensions.crypt(pin,entry.pin_hash) is distinct from entry.pin_hash then
    update private.vote_access set fails=(fails+1)%5,
      blocked_until=case when fails>=4 then clock_timestamp()+interval '2 minutes' end where room=entry.room;
    return denied;
  end if;
  update private.vote_access set fails=0, blocked_until=null where room=entry.room;
  return jsonb_build_object('ok',true,'salt',entry.salt,'box',entry.box);
end;
$$;
revoke all on function public.vote_room_access(jsonb) from public;
grant execute on function public.vote_room_access(jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
