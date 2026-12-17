-- Paper election, two teams. Apply after vote_live. Only the RPC can see the tables.
create table if not exists private.vote_room (
  id text primary key,
  admin_key bytea not null, join_key bytea not null, pin_hash text not null,
  labels text not null, practice boolean not null, eligible integer not null,
  signed integer, papers integer, phase text not null default 'ready',
  version integer not null default 1,
  counts integer[] not null default array[0,0,0,0],
  epoch integer not null default 0, paused boolean not null default false, fails integer not null default 0, blocked_until timestamptz,
  updated_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '7 days'
);
create table if not exists private.vote_operator (
  room text references private.vote_room on delete cascade, token bytea not null,
  num integer not null, is_admin boolean not null, seq integer not null default 0,
  last_kind text, last_event text, undo_index integer, subtotal integer not null default 0,
  primary key(room,token), unique(room,num)
);
create table if not exists private.vote_change (
  room text references private.vote_room on delete cascade, version integer, num integer,
  action text not null, counts integer[] not null, at_time timestamptz not null default now(),
  primary key(room,version)
);
alter table private.vote_room enable row level security;
alter table private.vote_operator enable row level security;
alter table private.vote_change enable row level security;
revoke all on private.vote_room, private.vote_operator, private.vote_change from public, anon, authenticated;

create or replace function public.vote_room(p jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  r private.vote_room%rowtype;
  d private.vote_operator%rowtype;
  op text := p->>'op';
  rid text := p->>'id';
  kind text := p->>'kind';
  key_hash bytea := extensions.digest(p->>'device','sha256');
  is_owner boolean := false;
  bad constant jsonb := '{"ok":false,"reason":"invalid"}';
  denied constant jsonb := '{"ok":false,"reason":"denied"}';
  conflict constant jsonb := '{"ok":false,"reason":"changed"}';
  total integer;
  ix integer;
  tag text;
  result jsonb;
begin
  if (jsonb_typeof(p)='object' and octet_length(p::text)<8192 and rid ~ '^[0-9a-f]{32}$'
      and op in ('create','read','join','edit','start','count','resolve','review','reopen','announce','correct','pause','resume','close')
      and (op='read' or (p->>'device') ~ '^[0-9a-f]{64}$')) is not true then return bad; end if;
  if op in ('create','edit') and ((p->'eligible')::text ~ '^[1-9][0-9]{0,4}$'
      and (p->>'labels') ~ '^[A-Za-z0-9_-]+$' and length(p->>'labels') between 40 and 4096) is not true then return bad; end if;
  if op='create' then
    if ((p->>'admin') ~ '^[0-9a-f]{64}$' and (p->>'join') ~ '^[0-9a-f]{64}$'
        and (p->>'admin')<>(p->>'join') and (p->>'device') not in (p->>'admin',p->>'join')
        and jsonb_typeof(p->'practice')='boolean' and (p->>'pin') ~ '^[0-9]{6,8}$'
        and (p->>'pin') not in ('123456','12345678','654321','87654321')
        and length(replace(p->>'pin',left(p->>'pin',1),''))>0) is not true then return bad; end if;
    perform pg_advisory_xact_lock(73643173);
    delete from private.vote_room where expires_at<=now();
    if exists(select 1 from private.vote_room where id=rid) then
      if not exists(select 1 from private.vote_operator where room=rid and token=key_hash and num=1)
        then return denied; end if;
    else
      if (select count(*) from private.vote_room)>=250 then return '{"ok":false,"reason":"full"}'; end if;
      insert into private.vote_room(id,admin_key,join_key,pin_hash,labels,practice,eligible)
        values(rid,extensions.digest(p->>'admin','sha256'),extensions.digest(p->>'join','sha256'),
          extensions.crypt(p->>'pin',extensions.gen_salt('bf',9)),p->>'labels',(p->>'practice')::boolean,(p->>'eligible')::integer);
      insert into private.vote_operator(room,token,num,is_admin) values(rid,key_hash,1,true);
    end if;
    op:='read';
  end if;
  -- Serialize increments and reconciliation. Never accept a client's running total.
  if op='read' then
    select * into r from private.vote_room where id=rid;
  else
    select * into r from private.vote_room where id=rid for update;
  end if;
  if r.id is null or r.expires_at<=clock_timestamp() then return '{"ok":false,"reason":"gone"}'; end if;
  select * into d from private.vote_operator where room=rid and token=key_hash;
  if op='join' then
    is_owner:=coalesce(extensions.digest(p->>'admin','sha256')=r.admin_key,false);
    if not is_owner and extensions.digest(p->>'join','sha256') is distinct from r.join_key then return denied; end if;
    if (not is_owner and (r.paused or r.phase='announced') and d.num is null) or key_hash in (r.admin_key,r.join_key) or (d.num is not null and d.is_admin<>is_owner) then return denied; end if;
  elsif op<>'read' and (d.num is null or (op<>'count' and not d.is_admin)) then return denied;
  end if;
  if op in ('join','announce','close') then
    if r.blocked_until>clock_timestamp() then return '{"ok":false,"reason":"locked"}'; end if;
    if (p->>'pin') is null or length(p->>'pin')>8 or extensions.crypt(p->>'pin',r.pin_hash) is distinct from r.pin_hash then
      update private.vote_room set fails=(fails+1)%5,
        blocked_until=case when fails>=4 then clock_timestamp()+interval '2 minutes' end where id=rid;
      return '{"ok":false,"reason":"pin"}';
    end if;
    update private.vote_room set fails=0, blocked_until=null where id=rid;
  end if;
  if op='join' and d.num is null then
    select count(*)+1 into ix from private.vote_operator where room=rid;
    if ix>24 then return '{"ok":false,"reason":"full"}'; end if;
    insert into private.vote_operator(room,token,num,is_admin) values(rid,key_hash,ix,is_owner) returning * into d;
  end if;
  if op='close' then
    if p->'version' is distinct from to_jsonb(r.version) then return conflict; end if;
    delete from private.vote_room where id=rid;
    return '{"ok":true,"phase":"closed"}';
  end if;
  if op not in ('read','join','count') and p->'version' is distinct from to_jsonb(r.version) then return conflict; end if;
  total:=r.counts[1]+r.counts[2]+r.counts[3]+r.counts[4];
  ix:=array_position(array['a','b','invalid','hold'],kind);
  if op in ('pause','resume') and r.phase='counting' then
    r.paused:=(op='pause'); r.epoch:=r.epoch+1;
  elsif op='edit' and r.phase='ready' then
    r.labels:=p->>'labels'; r.eligible:=(p->>'eligible')::integer;
  elsif op='start' and r.phase='ready' then
    if ((p->'signed')::text ~ '^[1-9][0-9]{0,4}$' and p->'signed'=p->'papers'
        and (p->>'signed')::integer<=r.eligible) is not true then return '{"ok":false,"reason":"mismatch"}'; end if;
    r.signed:=(p->>'signed')::integer; r.papers:=r.signed; r.phase:='counting';
  elsif op='count' then
    if p->'seq'=to_jsonb(d.seq) and kind=d.last_kind and p->>'event' is not distinct from d.last_event then
      op:='read';
    else
      if p->'epoch' is distinct from to_jsonb(r.epoch) or (p->>'event' ~ '^[0-9a-f]{32}$') is not true then return conflict; end if;
      if r.paused then return '{"ok":false,"reason":"paused"}'; end if;
      if r.phase<>'counting' or p->'seq' is distinct from to_jsonb(d.seq+1) then return conflict; end if;
      if kind='undo' and d.undo_index is not null and r.counts[d.undo_index]>0 then
        r.counts[d.undo_index]:=r.counts[d.undo_index]-1; d.undo_index:=null; d.subtotal:=d.subtotal-1;
      elsif ix is not null and total<r.papers then
        r.counts[ix]:=r.counts[ix]+1; d.undo_index:=ix; d.subtotal:=d.subtotal+1;
      elsif ix is not null then return '{"ok":false,"reason":"limit"}';
      else return bad; end if;
      update private.vote_operator set seq=d.seq+1,last_kind=kind,last_event=p->>'event',
        undo_index=d.undo_index,subtotal=d.subtotal where room=rid and token=key_hash returning * into d;
    end if;
  elsif op in ('resolve','correct') and r.phase='counting' and ix between 1 and 3 then
    tag:=case when op='resolve' then 'hold' else p->>'from' end;
    if tag is null or tag=kind or tag not in ('a','b','invalid','hold') then return bad; end if;
    if r.counts[array_position(array['a','b','invalid','hold'],tag)]<=0 then return bad; end if;
    update private.vote_operator set undo_index=null where room=rid and undo_index=array_position(array['a','b','invalid','hold'],tag);
    r.counts[array_position(array['a','b','invalid','hold'],tag)]:=r.counts[array_position(array['a','b','invalid','hold'],tag)]-1;
    r.counts[ix]:=r.counts[ix]+1;
  elsif op='review' and r.phase='counting' and total=r.papers and r.counts[4]=0 then
    r.phase:='review'; r.epoch:=r.epoch+1;
  elsif op='reopen' and r.phase='review' then
    r.phase:='counting';
  elsif op='announce' and r.phase='review' and total=r.signed and total=r.papers and r.counts[4]=0 and r.counts[1]<>r.counts[2] then
    r.phase:='announced';
  elsif op not in ('read','join') then return conflict;
  end if;
  if op not in ('read','join') then
    update private.vote_room set epoch=r.epoch,paused=r.paused,labels=r.labels,eligible=r.eligible,signed=r.signed,papers=r.papers,phase=r.phase,
      counts=r.counts,version=r.version+1,updated_at=clock_timestamp() where id=rid returning * into r;
    insert into private.vote_change values(rid,r.version,d.num,concat_ws('/',op,tag,case when op in ('count','resolve','correct') then kind end),r.counts,now());
  end if;
  result:=jsonb_build_object('ok',true,'phase',r.phase,'practice',r.practice,'labels',r.labels,'papers',r.papers,
    'version',r.version,'epoch',r.epoch,'paused',r.paused,'counts',case when r.phase='review' and d.num is null then null else r.counts end,
    'updated',r.updated_at,'expires',r.expires_at);
  if d.num is not null then
    result:=result||jsonb_build_object('eligible',r.eligible,'signed',r.signed,'mine',jsonb_build_object(
      'admin',d.is_admin,'num',d.num,'seq',d.seq,'subtotal',d.subtotal,'undo',d.undo_index,'event',d.last_event));
    if d.is_admin then
      result:=result||jsonb_build_object('devices',(select jsonb_agg(jsonb_build_array(num,subtotal) order by num)
        from private.vote_operator where room=rid));
      if p->>'log'='true' then
        result:=result||jsonb_build_object('log',(select jsonb_agg(jsonb_build_array(version,num,action,counts,at_time) order by version)
          from private.vote_change where room=rid));
      end if;
    end if;
  end if;
  return result;
end;
$$;
revoke all on function public.vote_room(jsonb) from public;
grant execute on function public.vote_room(jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
