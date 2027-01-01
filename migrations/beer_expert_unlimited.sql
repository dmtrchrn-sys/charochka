alter table expert_private.questions drop constraint questions_position_check, add constraint questions_position_check check(position between 1 and 500);
-- A single persistent randomized deck, independent of the calendar.
do $$
declare d date:=(now() at time zone 'Europe/Moscow')::date;
begin
 perform pg_catalog.pg_advisory_xact_lock(1273618,0);
 insert into expert_private.days values(d) on conflict do nothing;
 select min(day) into d from expert_private.days;
 insert into expert_private.questions(day,position,kind,beer_id,beer_name,beer_type,clue,options,correct_index)
 select d,((select count(*) from expert_private.questions where day=d)+row_number() over(order by random()))::smallint,
 b.kind,b.beer_id,b.beer_name,b.beer_type,b.clue,b.options,b.correct_index from expert_private.bank b
 where not exists(select from expert_private.questions q where q.day=d and q.beer_id=b.beer_id);
 if (select count(distinct beer_id) from expert_private.questions where day=d)<>500 then raise exception 'Invalid deck';end if;
end $$;
create or replace function expert_private.quiz_state(p_start boolean) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); d date:=(select min(day) from expert_private.days);
 week_start timestamptz:=date_trunc('week',now() at time zone 'Europe/Moscow') at time zone 'Europe/Moscow';
 n int; points int; total int; next_q jsonb; leaders jsonb;
begin
 if u is null or not club_private.member() then raise exception 'Club membership required' using errcode='42501'; end if;
 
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
  where a.answered_at>=week_start group by m.id,m.nickname
  order by points desc,m.nickname,m.id limit 10
 ) l;
 return jsonb_build_object('day',d,'total',total,'answered',n,'points',points,'question',next_q,'leaders',leaders);
end
$$;
revoke all on function expert_private.quiz_state(boolean) from public,anon,authenticated;
grant execute on function expert_private.quiz_state(boolean) to authenticated;

create or replace function expert_private.quiz_answer(p_day date,p_position int,p_choice int) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); d date:=(select min(day) from expert_private.days);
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

