update club_private.achievement_definitions set name='Потрачено' where id='ach_018';
update club_private.achievement_definitions set enabled=false,retired_at=now() where id='ach_023';
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled)
values ('ach_cheap','Скупой платит пердежом','Бахнуть, оценить или написать обзор на пиво дешевле 100 ₽','Учёт','humorous','badge_cheap',true);
create function club_private.award139() returns trigger language plpgsql security definer set search_path='' as $$
declare cost numeric;
begin
 if tg_table_name='reviews' then cost:=new.price; end if;
 if cost is null and new.beer_id is not null then
 with recent as (
 select distinct on (ml,lower(trim(package)),lower(trim(terms)),region,lower(trim(store_name)))
 ml,lower(trim(package)) pack,lower(trim(terms)) term,rub
 from public.dot_offers(new.beer_id)
 where terms<>'ориентир сети' and rub>0
 order by ml,lower(trim(package)),lower(trim(terms)),region,lower(trim(store_name)),observed desc,source)
 select percentile_cont(0.5) within group(order by rub) into cost from recent group by ml,pack,term
 order by (term='обычная') desc,count(*) desc,ml,pack,term limit 1;
 end if;
 if cost>0 and cost<100 then
 insert into public.user_achievements(user_id,achievement_id,rule_version,evidence)
 select new.author,id,rule_version,jsonb_build_object('record_id',new.id,'source',tg_table_name) from club_private.achievement_definitions where id='ach_cheap' and enabled and retired_at is null on conflict do nothing;
 end if;
 return new;
end$$;
revoke all on function club_private.award139() from public,anon,authenticated;
create trigger reviews_award139 after insert on public.reviews for each row when(new.beer_type in ('alcoholic','nonalcoholic')) execute function club_private.award139();
create trigger events_award139 after insert on public.club_events for each row when(new.kind in ('checkin','rating') and new.beer_type in ('alcoholic','nonalcoholic')) execute function club_private.award139();
