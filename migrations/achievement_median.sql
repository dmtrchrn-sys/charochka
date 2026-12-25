-- Candidate migration. Requires achievement_wall.sql. No retrospective import.
begin;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled)
 values ('ach_023','Взвешенный выбор','Оценить сорт на уровне медианы своих предыдущих оценок (минимум 5)','Оценки','serious','badge_023',true);

create or replace function club_private.award_rating_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
declare previous_count bigint; previous_median numeric;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 select count(*),percentile_cont(0.5) within group (order by x.rating::double precision)::numeric
 into previous_count,previous_median
 from (
  select r.rating from public.reviews r where r.author=new.author and r.created_at<new.created_at
  union all
  select e.rating from public.club_events e where e.author=new.author and e.kind='rating' and e.rating is not null and e.created_at<new.created_at
 ) x;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('source',tg_table_name,'record_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
   and (d.id='ach_017' or (d.id='ach_018' and new.rating=0) or (d.id='ach_024' and mod(new.rating,1)=0.5)
        or (d.id='ach_023' and previous_count>=5 and new.rating=previous_median))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_rating_achievements() from public,anon,authenticated;
commit;

