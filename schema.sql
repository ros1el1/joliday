-- Run once in a new Supabase project as the database owner.
create schema joliday;
create table joliday.trips(id uuid primary key, owner uuid not null, code uuid unique default gen_random_uuid(), rev integer default 1, body jsonb not null);
create table joliday.profiles(id uuid primary key, body jsonb not null);
revoke all on schema joliday from public, anon, authenticated;

create function public.joliday(action text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u text := auth.uid()::text;
 t joliday.trips;
 old jsonb;
 m jsonb;
begin
 if action in ('preview','join') then
  select * into t from joliday.trips where code=(payload->>'code')::uuid for update;
  if not found then raise exception 'Invite unavailable. Request a new link.'; end if;
  if t.body->>'status' in ('Cancelled','Archived','Idea') then raise exception 'Trip is no longer open.'; end if;
  if action='preview' then
   return jsonb_build_object('name',t.body->'name','place',t.body->'place','start',t.body->'start','end',t.body->'end','host',t.body#>>array['members',t.owner::text,'name'],'plans',
    (select coalesce(jsonb_agg(jsonb_build_object('title',p->'title','day',p->'day','time',p->'time')),'[]') from jsonb_array_elements(t.body->'plans') p));
  end if;
 end if;
 if u is null then raise exception 'Sign in first'; end if;
 if action='profile' then
  insert into joliday.profiles values(u::uuid,payload) on conflict(id) do update set body=excluded.body;
 elsif action='load' then
  return jsonb_build_object('profile',(select body from joliday.profiles where id=u::uuid),'trips',
  (select coalesce(jsonb_agg(case when owner::text<>u and body#>>array['members',u,'rsvp']='Not going'
  then jsonb_build_object('id',id,'name',body->'name','members',jsonb_build_object(u,body#>array['members',u]),'rev',rev)
  else body||jsonb_build_object('rev',rev,'code',case when owner::text=u then code end) end),'[]') from joliday.trips where body->'members' ? u));
 elsif action='join' then
  m=coalesce(t.body#>array['members',u],payload->'member') || jsonb_build_object('rsvp',payload->>'rsvp');
  if m is null or (m->>'rsvp') is null or not (m->>'rsvp' in ('Going','Tentative','Not going')) then raise exception 'Invalid RSVP'; end if;
  update joliday.trips set body=jsonb_set(body,array['members',u],m),rev=rev+1 where id=t.id;
  return to_jsonb(t.id);
 elsif action='create' then
  if payload->>'owner' is distinct from u or ((payload->'members') - u) is distinct from '{}'::jsonb or payload#>array['members',u] is null then raise exception 'Invalid organizer'; end if;
  insert into joliday.trips(id,owner,body) values((payload->>'id')::uuid,u::uuid,payload);
 elsif action in ('save','revoke') then
  select * into t from joliday.trips where id=(payload->>'id')::uuid for update;
  old=t.body;
  if not found or old#>array['members',u] is null then raise exception 'No access'; end if;
  if t.rev is distinct from (payload->>'rev')::int then raise exception 'Trip changed. Reload and try again.'; end if;
  if action='revoke' then
   if t.owner::text<>u then raise exception 'Organizer only'; end if;
   update joliday.trips set code=gen_random_uuid(),rev=rev+1 where id=t.id;
   return 'true';
  end if;
  payload=payload-'code'-'rev';
  if t.owner::text<>u then
   m=payload#>array['members',u];
   if m is null or (m->>'rsvp') is null or m->>'rsvp' not in ('Going','Tentative','Not going') then raise exception 'Invalid RSVP'; end if;
   if old#>>array['members',u,'rsvp']='Not going' then
    payload=jsonb_set(old,array['members',u,'rsvp'],m->'rsvp');
   else
    old=jsonb_set(old,array['members',u],m);
    if old->>'mode'='Collaborate' then
     old=old||(select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(payload) where key=any(array['plans','stays','tasks','place','description','start','end','days']));
    end if;
    if old is distinct from payload then raise exception 'Organizer only'; end if;
   end if;
  end if;
  update joliday.trips set body=payload,rev=rev+1 where id=t.id;
 else raise exception 'Unknown action';
 end if;
 return 'true';
end $$;

revoke all on function public.joliday(text,jsonb) from public;
grant execute on function public.joliday(text,jsonb) to anon, authenticated;
