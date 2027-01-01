create table expert_private.bank (
 beer_id uuid primary key, kind text not null, beer_name text not null, beer_type text not null,
 clue text not null, options text[] not null check(cardinality(options)=4),
 correct_index smallint not null check(correct_index between 1 and 4), last_used date
);
alter table expert_private.bank enable row level security;
revoke all on expert_private.bank from public,anon,authenticated;
create policy bank_private on expert_private.bank for all to authenticated using(false) with check(false);
do $$
declare k text; b record; answer text; choices text[]; shuffled text[]; clues text;
begin
 create temporary table quiz_pool on commit drop as select * from expert_private.candidates;
 foreach k in array array['style','country','abv','label','brewery'] loop
  for j in 1..100 loop
  select q.* into b from pg_temp.quiz_pool q
  where not exists(select 1 from expert_private.bank x where x.beer_id=q.id)
  and case k
   when 'country' then q.country in ('Россия','Германия','Бельгия','Чехия','Великобритания','США','Ирландия','Нидерланды','Австрия','Польша','Италия','Испания','Франция','Китай','Япония','Беларусь','Сербия','Черногория','Дания','Швеция','Финляндия','Мексика','Казахстан','Армения','Грузия','Литва','Латвия','Эстония')
   when 'style' then q.family is not null
   when 'abv' then q.beer_type='alcoholic' and q.abv between 2 and 12 and not coalesce(q.abv_ceiling,false)
   when 'brewery' then length(trim(q.brewery)) between 2 and 80
   when 'label' then length(trim(q.brewery)) between 2 and 80 and length(trim(q.country)) between 2 and 40 and length(q.raw_style) between 2 and 60
   else false end
  order by random() limit 1;
  if not found then continue; end if;
  answer:=case k when 'country' then b.country when 'style' then b.family
   when 'abv' then replace(trim_scale(b.abv)::text,'.',',')||'%'
   when 'brewery' then trim(b.brewery) when 'label' then b.name end;
  if k='abv' then
   choices:=array[replace(trim_scale(b.abv-1.3)::text,'.',',')||'%',replace(trim_scale(b.abv-0.6)::text,'.',',')||'%',replace(trim_scale(b.abv+0.9)::text,'.',',')||'%'];
  elsif k='style' then
   select array_agg(v) into choices from (
    select v from unnest(array['Лагер','IPA','Пейл-эль','Пшеничное','Стаут / портер','Саур','Бельгийский эль','Крепкий эль']) v
    where v<>answer order by md5(j::text||k||v) limit 3
   ) s;
  elsif k='country' then
   select array_agg(v) into choices from (
    select v from unnest(array['Россия','Германия','Бельгия','Чехия','Великобритания','США','Ирландия','Нидерланды','Австрия','Польша','Италия','Испания','Франция','Китай','Япония','Беларусь','Сербия','Черногория','Дания','Швеция','Финляндия','Мексика','Казахстан','Армения','Грузия','Литва','Латвия','Эстония']) v
    where v<>answer order by md5(j::text||k||v) limit 3
   ) s;
  else
   select array_agg(v) into choices from (
    select v from (
     select distinct on(lower(v)) v from (
      select case when k='brewery' then trim(q.brewery) else q.name end v
      from pg_temp.quiz_pool q
      where q.id<>b.id and q.beer_type=b.beer_type
      and length(trim(q.brewery)) between 2 and 80
      and lower(trim(q.brewery))<>lower(trim(b.brewery))
      and (k<>'brewery' or (position(lower(trim(q.brewery)) in lower(answer))=0 and position(lower(answer) in lower(trim(q.brewery)))=0))
     ) x where lower(v)<>lower(answer) order by lower(v),v
    ) dedup order by md5(j::text||k||v) limit 3
   ) s;
  end if;
  if coalesce(cardinality(choices),0)<>3 then continue; end if;
  select array_agg(v order by md5(j::text||k||'order'||v)) into shuffled from unnest(choices||answer) v;
  clues:=case k when 'label' then concat_ws(' · ',b.brewery,b.country,b.raw_style) else b.name end;

  insert into expert_private.bank(beer_id,kind,beer_name,beer_type,clue,options,correct_index)
  values(b.id,k,b.name,b.beer_type,clues,shuffled,array_position(shuffled,answer));
  end loop;
 end loop;
 if (select count(*) from expert_private.bank)<>500 or exists(select from expert_private.bank bq where (select count(distinct lower(t)) from unnest(bq.options) t)<>4)
 then raise exception 'Invalid quiz bank'; end if;
end $$;
create or replace function expert_private.make_day(d date) returns void language plpgsql set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(1273618,0);
 if exists(select 1 from expert_private.days where day=d) then return; end if;
 insert into expert_private.days values(d);
 with picked as (
  select distinct on(kind) * from expert_private.bank order by kind,last_used nulls first,random()
 ), added as (
  insert into expert_private.questions(day,position,kind,beer_id,beer_name,beer_type,clue,options,correct_index)
  select d,row_number() over(order by random())::smallint,kind,beer_id,beer_name,beer_type,clue,options,correct_index from picked
  returning beer_id
 )
 update expert_private.bank set last_used=d where beer_id in(select beer_id from added);
end $$;
