-- Adjust the verified paper total without changing any ballot or reopening a result.
-- The chair, version and PIN checks run while holding the same row lock as counting.
create or replace function public.vote_room_revise(p jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  r private.vote_room%rowtype;
  actor integer;
  pin text := p->>'pin';
  reason text := p->>'reason';
  target integer;
  previous integer;
  denied constant jsonb := '{"ok":false,"reason":"denied"}';
  changed constant jsonb := '{"ok":false,"reason":"changed"}';
  mismatch constant jsonb := '{"ok":false,"reason":"mismatch"}';
begin
  if (jsonb_typeof(p)='object' and octet_length(p::text)<8192
      and p->>'id' ~ '^[0-9a-f]{32}$' and p->>'device' ~ '^[0-9a-f]{64}$') is not true
    then return denied; end if;
  select * into r from private.vote_room where id=p->>'id' for update;
  if not found or r.expires_at<=clock_timestamp() then return denied; end if;
  select num into actor from private.vote_operator
    where room=r.id and token=extensions.digest(p->>'device','sha256') and is_admin;
  if not found then return denied; end if;
  if r.phase<>'counting' or not r.paused or p->'version' is distinct from to_jsonb(r.version)
    then return changed; end if;

  -- Only fixed reasons enter the log. No names, free text or PIN in the CSV.
  if (reason in ('entry','recount','register')
      and (p->'signed')::text ~ '^[1-9][0-9]{0,4}$'
      and (p->'papers')::text ~ '^[1-9][0-9]{0,4}$'
      and p->'signed'=p->'papers') is not true then return mismatch; end if;
  target := (p->>'papers')::integer;
  previous := r.papers;
  if target=previous or target>r.eligible or target<r.counts[1]+r.counts[2]+r.counts[3]+r.counts[4]
    then return mismatch; end if;

  -- Share lockout and long-number handling with vote_room (20261218031500).
  if r.blocked_until>clock_timestamp() then return '{"ok":false,"reason":"locked"}'; end if;
  if (jsonb_typeof(p->'pin')='string' and pin ~ '^[0-9]{4,}$') is not true
    then return '{"ok":false,"reason":"pin"}'; end if;
  if length(pin)>64 then pin:='#'||encode(extensions.digest(pin,'sha256'),'hex'); end if;
  if extensions.crypt(pin,r.pin_hash) is distinct from r.pin_hash then
    update private.vote_room set fails=(fails+1)%5,
      blocked_until=case when fails>=4 then clock_timestamp()+interval '2 minutes' end where id=r.id;
    return '{"ok":false,"reason":"pin"}';
  end if;

  update private.vote_room set signed=target,papers=target,version=version+1,epoch=epoch+1,
    updated_at=clock_timestamp(),fails=0,blocked_until=null where id=r.id returning * into r;
  insert into private.vote_change(room,version,num,action,counts,at_time)
    values(r.id,r.version,actor,concat_ws('/','revise',previous,target,reason),r.counts,r.updated_at);
  return public.vote_room(jsonb_build_object('op','read','id',r.id,'device',p->>'device'));
end;
$$;
revoke all on function public.vote_room_revise(jsonb) from public;
grant execute on function public.vote_room_revise(jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
