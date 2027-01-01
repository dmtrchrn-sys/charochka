-- A daily quiz: immutable question snapshots, server-graded attempts, club-only leaderboard.
create schema expert_private;
revoke all on schema expert_private from public,anon,authenticated;
grant usage on schema expert_private to authenticated;
create table expert_private.days (
 day date primary key
);
create table expert_private.questions (
 day date not null references expert_private.days(day) on delete cascade,
 position smallint not null check(position between 1 and 5),
 kind text not null check(kind in ('country','style','abv','brewery','label')),
 beer_id uuid not null, -- snapshot survives catalog changes/deletions
 beer_name text not null,
 beer_type text not null,
 clue text not null,
 options text[] not null check(cardinality(options)=4),
 correct_index smallint not null check(correct_index between 1 and 4),
 primary key(day,position)
);
create table expert_private.answers (
 owner uuid not null references public.members(id) on delete cascade,
 day date not null,
 position smallint not null,
 choice smallint not null check(choice between 1 and 4),
 correct boolean not null,
 answered_at timestamptz not null default now(),
 primary key(owner,day,position),
 foreign key(day,position) references expert_private.questions(day,position) on delete cascade
);
create index expert_answers_day on expert_private.answers(day,owner);
alter table expert_private.days enable row level security;
alter table expert_private.questions enable row level security;
alter table expert_private.answers enable row level security;
revoke all on all tables in schema expert_private from public,anon,authenticated;

-- Only canonical system beers, and only unambiguous names. Style clues require supported evidence.
create view expert_private.candidates with (security_invoker=true) as
with base as (
 select b.id,b.name,b.beer_type,b.brewery,b.country,b.abv,b.abv_ceiling,
  count(*) over(partition by lower(regexp_replace(trim(b.name),'\s+',' ','g'))) as name_count,
  case when c.field_evidence->'style_family'->>'status' in ('verified','derived') then
   case c.style_family when 'lager' then 'Лагер' when 'ipa' then 'IPA' when 'pale_ale' then 'Пейл-эль'
    when 'wheat' then 'Пшеничное' when 'stout_porter' then 'Стаут / портер' when 'sour' then 'Саур'
    when 'belgian' then 'Бельгийский эль' when 'strong_ale' then 'Крепкий эль' end end as family,
  nullif(trim(b.style),'') as raw_style
 from public.beer_catalog b left join public.beer_characteristics c on b.id=c.beer_id
 where b.dot_parent is null and b.created_by is null and b.beer_type in ('alcoholic','nonalcoholic')
 and length(trim(b.name)) between 2 and 96
)
select * from base where name_count=1;
revoke all on expert_private.candidates from public,anon,authenticated;

create function expert_private.make_day(d date) returns void language plpgsql set search_path='' as $$
declare
 k text; b record; answer text; choices text[]; shuffled text[]; pos smallint:=0; clues text;
begin
 -- Serialize the single common daily set; generation runs only on Start.
 perform pg_catalog.pg_advisory_xact_lock(1273618,(d-date '2000-01-01'));
 if exists(select 1 from expert_private.days where day=d) then return; end if;
 insert into expert_private.days values(d);
 foreach k in array array['country','style','abv','brewery','label'] loop
  select q.* into b from expert_private.candidates q
  where not exists(select 1 from expert_private.questions x where x.day=d and x.beer_id=q.id)
  and case k
   when 'country' then q.country in ('Россия','Германия','Бельгия','Чехия','Великобритания','США','Ирландия','Нидерланды','Австрия','Польша','Италия','Испания','Франция','Китай','Япония','Беларусь','Сербия','Черногория','Дания','Швеция','Финляндия','Мексика','Казахстан','Армения','Грузия','Литва','Латвия','Эстония')
   when 'style' then q.family is not null
   when 'abv' then q.beer_type='alcoholic' and q.abv between 2 and 12 and not coalesce(q.abv_ceiling,false)
   when 'brewery' then length(trim(q.brewery)) between 2 and 80
   when 'label' then length(trim(q.brewery)) between 2 and 80 and length(trim(q.country)) between 2 and 40 and length(q.raw_style) between 2 and 60
   else false end
  order by exists(select 1 from expert_private.questions x where x.day between d-7 and d-1 and x.beer_id=q.id),md5(d::text||k||q.id::text) limit 1;
  if not found then continue; end if;
  answer:=case k when 'country' then b.country when 'style' then b.family
   when 'abv' then replace(trim_scale(b.abv)::text,'.',',')||'%'
   when 'brewery' then trim(b.brewery) when 'label' then b.name end;
  if k='abv' then
   choices:=array[replace(trim_scale(b.abv-1.3)::text,'.',',')||'%',replace(trim_scale(b.abv-0.6)::text,'.',',')||'%',replace(trim_scale(b.abv+0.9)::text,'.',',')||'%'];
  elsif k='style' then
   select array_agg(v) into choices from (
    select v from unnest(array['Лагер','IPA','Пейл-эль','Пшеничное','Стаут / портер','Саур','Бельгийский эль','Крепкий эль']) v
    where v<>answer order by md5(d::text||k||v) limit 3
   ) s;
  elsif k='country' then
   select array_agg(v) into choices from (
    select v from unnest(array['Россия','Германия','Бельгия','Чехия','Великобритания','США','Ирландия','Нидерланды','Австрия','Польша','Италия','Испания','Франция','Китай','Япония','Беларусь','Сербия','Черногория','Дания','Швеция','Финляндия','Мексика','Казахстан','Армения','Грузия','Литва','Латвия','Эстония']) v
    where v<>answer order by md5(d::text||k||v) limit 3
   ) s;
  else
   select array_agg(v) into choices from (
    select v from (
     select distinct on(lower(v)) v from (
      select case when k='brewery' then trim(q.brewery) else q.name end v
      from expert_private.candidates q
      where q.id<>b.id and q.beer_type=b.beer_type
      and length(trim(q.brewery)) between 2 and 80
      and lower(trim(q.brewery))<>lower(trim(b.brewery))
      and (k<>'brewery' or (position(lower(trim(q.brewery)) in lower(answer))=0 and position(lower(answer) in lower(trim(q.brewery)))=0))
     ) x where lower(v)<>lower(answer) order by lower(v),v
    ) dedup order by md5(d::text||k||v) limit 3
   ) s;
  end if;
  if coalesce(cardinality(choices),0)<>3 then continue; end if;
  select array_agg(v order by md5(d::text||k||'order'||v)) into shuffled from unnest(choices||answer) v;
  clues:=case k when 'label' then concat_ws(' · ',b.brewery,b.country,b.raw_style) else b.name end;
  pos:=pos+1;
  insert into expert_private.questions values(d,pos,k,b.id,b.name,b.beer_type,clues,shuffled,array_position(shuffled,answer));
 end loop;
end
$$;
revoke all on function expert_private.make_day(date) from public,anon,authenticated;

create function expert_private.quiz_state(p_start boolean) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); d date:=(now() at time zone 'Europe/Moscow')::date;
 week_start date:=d-(extract(isodow from d)::int-1);
 n int; points int; total int; next_q jsonb; leaders jsonb;
begin
 if u is null or not club_private.member() then raise exception 'Club membership required' using errcode='42501'; end if;
 if p_start then perform expert_private.make_day(d); end if;
 select count(*),count(*) filter(where correct) into n,points from expert_private.answers a where a.owner=u and a.day=d;
 select count(*) into total from expert_private.questions q where q.day=d;
 if p_start or n>0 then
  select jsonb_build_object('position',q.position,'kind',q.kind,'beer_id',q.beer_id,'clue',q.clue,'options',q.options)
  into next_q from expert_private.questions q where q.day=d
  and not exists(select 1 from expert_private.answers a where a.owner=u and a.day=d and a.position=q.position)
  order by q.position limit 1;
 end if;
 select coalesce(jsonb_agg(to_jsonb(l) order by l.place,l.nickname,l.member_id),'[]'::jsonb) into leaders from (
  select rank() over(order by count(*) filter(where a.correct) desc)::int as place,
   m.id member_id,m.nickname,count(*) filter(where a.correct)::int as points,count(*)::int as answered
  from expert_private.answers a join public.members m on a.owner=m.id
  where a.day between week_start and d group by m.id,m.nickname
  order by points desc,m.nickname,m.id limit 10
 ) l;
 return jsonb_build_object('day',d,'total',case when exists(select 1 from expert_private.days where day=d) then total else 5 end,'answered',n,'points',points,'question',next_q,'leaders',leaders);
end
$$;
revoke all on function expert_private.quiz_state(boolean) from public,anon,authenticated;
grant execute on function expert_private.quiz_state(boolean) to authenticated;

create function expert_private.quiz_answer(p_day date,p_position int,p_choice int) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); d date:=(now() at time zone 'Europe/Moscow')::date;
 q expert_private.questions%rowtype; a expert_private.answers%rowtype; expected int;
begin
 if u is null or not club_private.member() then raise exception 'Club membership required' using errcode='42501'; end if;
 if p_day is distinct from d or p_position is null or p_choice is null or p_choice not between 1 and 4 then raise exception 'Invalid quiz answer'; end if;
 perform pg_catalog.pg_advisory_xact_lock(1273619,hashtext(u::text));
 select * into q from expert_private.questions where day=d and position=p_position;
 if not found then raise exception 'Question unavailable'; end if;
 select * into a from expert_private.answers where owner=u and day=d and position=p_position;
 if not found then
  select min(x.position) into expected from expert_private.questions x where x.day=d
   and not exists(select 1 from expert_private.answers y where y.owner=u and y.day=d and y.position=x.position);
  if p_position is distinct from expected then raise exception 'Answer the current question first'; end if;
  insert into expert_private.answers(owner,day,position,choice,correct) values(u,d,p_position,p_choice,p_choice=q.correct_index) returning * into a;
 end if;
 return jsonb_build_object('choice',a.choice,'correct_index',q.correct_index,'correct',a.correct,'beer_name',q.beer_name,'beer_type',q.beer_type,'state',expert_private.quiz_state(true));
end
$$;
revoke all on function expert_private.quiz_answer(date,int,int) from public,anon,authenticated;
grant execute on function expert_private.quiz_answer(date,int,int) to authenticated;

create function public.beer_expert_state(p_start boolean default false) returns jsonb
 language sql security invoker set search_path='' as $$select expert_private.quiz_state(p_start)$$;
create function public.beer_expert_answer(p_day date,p_position int,p_choice int) returns jsonb
 language sql security invoker set search_path='' as $$select expert_private.quiz_answer(p_day,p_position,p_choice)$$;
revoke all on function public.beer_expert_state(boolean),public.beer_expert_answer(date,int,int) from public,anon,authenticated;
grant execute on function public.beer_expert_state(boolean),public.beer_expert_answer(date,int,int) to authenticated;
