-- A correction belongs to the shared tally, not to an arbitrary counting phone.
-- Require a paused room, a chair session and the exact version that was confirmed.
create or replace function public.vote_room_remove(p jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  r private.vote_room%rowtype;
  actor integer;
  slot integer := array_position(array['a','b','invalid','hold'],p->>'kind');
  denied constant jsonb := '{"ok":false,"reason":"denied"}';
  changed constant jsonb := '{"ok":false,"reason":"changed"}';
begin
  if (jsonb_typeof(p)='object' and octet_length(p::text)<1024 and
      p->>'id' ~ '^[0-9a-f]{32}$' and p->>'device' ~ '^[0-9a-f]{64}$'
      and slot is not null) is not true then return denied; end if;
  select * into r from private.vote_room where id=p->>'id' for update;
  if not found or r.expires_at<=clock_timestamp() then return denied; end if;
  select num into actor from private.vote_operator
    where room=r.id and token=extensions.digest(p->>'device','sha256') and is_admin;
  if not found then return denied; end if;
  if r.phase<>'counting' or not r.paused or r.counts[slot]<=0
      or p->'version' is distinct from to_jsonb(r.version) then return changed; end if;

  -- Prevent a subsequent undo for the same pile from removing a second ballot.
  update private.vote_operator set undo_index=null where room=r.id and undo_index=slot;
  update private.vote_room set counts[slot]=counts[slot]-1, version=version+1,
      updated_at=clock_timestamp() where id=r.id returning * into r;
  insert into private.vote_change(room,version,num,action,counts,at_time)
    values(r.id,r.version,actor,'remove/'||(p->>'kind'),r.counts,clock_timestamp());
  return public.vote_room(jsonb_build_object('op','read','id',r.id,'device',p->>'device'));
end;
$$;
revoke all on function public.vote_room_remove(jsonb) from public;
grant execute on function public.vote_room_remove(jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
