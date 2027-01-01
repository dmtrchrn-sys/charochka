create temporary table quiz_source on commit drop as
select *,regexp_replace(trim(name),' +[^ ]+$','') as stem,substring(trim(name) from '[^ ]+$') as ending from expert_private.candidates;
do $$
declare q record; b record; other text; ans text; opts text[]; k text; hint text;
begin
 for q in select * from expert_private.questions where kind='finish' and trim(beer_name) not like '% %' order by position loop
 if q.kind='finish' then
  k:='finish';
  select * into strict b from quiz_source c where c.stem||' '||c.ending=trim(c.name) and c.ending ~ '^[А-Яа-яЁёA-Za-z]{4,18}$' and length(c.stem)>4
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

