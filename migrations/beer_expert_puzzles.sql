alter table expert_private.questions drop constraint questions_kind_check;
create temporary table quiz_source on commit drop as
select *,regexp_replace(trim(name),' +[^ ]+$','') as stem,substring(trim(name) from '[^ ]+$') as ending from expert_private.candidates;
do $$
declare q record; b record; other text; ans text; opts text[]; k text; hint text;
begin
 for q in select * from expert_private.questions where kind in ('abv','brewery') order by position loop
 if q.kind='abv' then
  k:='finish';
  select * into strict b from quiz_source c where c.ending ~ '^[А-Яа-яЁёA-Za-z]{4,18}$' and length(c.stem)>4
  and not exists(select from expert_private.bank z where z.beer_id=c.id)
  and not exists(select from expert_private.questions z where z.clue=c.stem||' …')
  order by random() limit 1;
  hint:=b.stem||' …';ans:=b.ending;
  select array_agg(v) into opts from (select v from (select min(ending) v from quiz_source c
   where c.ending ~ '^[А-Яа-яЁёA-Za-z]{4,18}$' and (c.ending ~ '[а-яА-Я]')=(ans ~ '[а-яА-Я]')
   and lower(c.ending) not in(select lower(z.ending) from quiz_source z where lower(z.stem)=lower(b.stem))
   group by lower(ending)) t order by random() limit 3) x;
 else
  k:='odd';
  select * into strict b from quiz_source c where c.family is not null and length(c.name)<45 and not exists(select from expert_private.bank z where z.beer_id=c.id) order by random() limit 1;
  select family into strict other from quiz_source where family<>b.family and length(name)<45 group by family having count(*)>=5 order by random() limit 1;
  ans:=b.name;hint:='Три напитка из одной стилевой группы. Найди четвёртый.';
  select array_agg(name) into opts from (select name from quiz_source where family=other and length(name)<45 order by random() limit 3) x;
 end if;
 select array_agg(v order by random()) into opts from unnest(opts||ans) v;
 if cardinality(opts)<>4 or array_position(opts,ans) is null then raise exception 'Invalid choices';end if;
 update expert_private.bank set beer_id=b.id,beer_name=b.name,beer_type=b.beer_type,kind=k,clue=hint,options=opts,correct_index=array_position(opts,ans) where beer_id=q.beer_id;
 update expert_private.questions set beer_id=b.id,beer_name=b.name,beer_type=b.beer_type,kind=k,clue=hint,options=opts,correct_index=array_position(opts,ans) where day=q.day and position=q.position;
 end loop;
end $$;
alter table expert_private.questions add constraint questions_kind_check check(kind in ('country','style','label','finish','odd'));
create or replace function expert_private.quiz_answer(p_day date,p_position int,p_choice int) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); d date:=(select min(day) from expert_private.days);
 q expert_private.questions%rowtype; a expert_private.answers%rowtype; expected int;
begin
 if u is null or not club_private.member() then raise exception 'Club membership required' using errcode='42501'; end if;
 if p_day is distinct from d or p_position is null or p_choice is null or p_choice not between 1 and 8 then raise exception 'Invalid quiz answer'; end if;
 perform pg_catalog.pg_advisory_xact_lock(1273619,hashtext(u::text));
 select * into q from expert_private.questions where day=d and position=p_position;
 if not found then raise exception 'Question unavailable'; end if;
 if q.kind in ('finish','odd') then p_choice:=p_choice-4; end if;
 if p_choice not between 1 and 4 then raise exception 'Refresh question'; end if;
 select * into a from expert_private.answers where owner=u and day=d and position=p_position;
 if not found then
  select min(x.position) into expected from expert_private.questions x where x.day=d
   and not exists(select 1 from expert_private.answers y where y.owner=u and y.day=d and y.position=x.position);
  if p_position is distinct from expected then raise exception 'Answer the current question first'; end if;
  insert into expert_private.answers(owner,day,position,choice,correct) values(u,d,p_position,p_choice,p_choice=q.correct_index) returning * into a;
 end if;
 return jsonb_build_object('choice',a.choice,'correct_index',q.correct_index,'correct',a.correct,'beer_name',q.beer_name,'beer_type',q.beer_type,'explanation',case when q.kind='odd' then (select 'У трёх вариантов группа «'||max(family) filter(where id<>q.beer_id)||'», у «'||q.beer_name||'» — «'||max(family) filter(where id=q.beer_id)||'».' from expert_private.candidates where name=any(q.options)) when q.kind='finish' then q.beer_name end,'state',expert_private.quiz_state(true));
end
$$;
revoke all on function expert_private.quiz_answer(date,int,int) from public,anon,authenticated;
grant execute on function expert_private.quiz_answer(date,int,int) to authenticated;


