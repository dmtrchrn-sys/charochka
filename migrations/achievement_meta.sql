-- Candidate migration. Requires achievement_wall.sql; do not enable the
-- final achievement until all 100 requirements exist and are validated.
begin;
create table club_private.meta_honor_requirements (
 achievement_id text primary key references club_private.achievement_definitions(id),
 check (achievement_id<>'ach_meta_100')
);
revoke all on club_private.meta_honor_requirements from public,anon,authenticated;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled)
 values ('ach_meta_100','Вся Чарочка','Получить все 100 основных достижений','Коллекция','serious','badge_meta',false);
create function club_private.award_meta_honor() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 if new.achievement_id='ach_meta_100' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,971));
 if (select count(*) from club_private.meta_honor_requirements)=100
  and exists(select 1 from club_private.achievement_definitions d where d.id='ach_meta_100' and d.enabled and d.retired_at is null)
  and not exists(select 1 from club_private.meta_honor_requirements r where not exists
   (select 1 from public.user_achievements a where a.user_id=new.user_id and a.achievement_id=r.achievement_id)) then
  insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
  select new.user_id,d.id,now(),d.rule_version,'{}'::jsonb from club_private.achievement_definitions d where d.id='ach_meta_100'
  on conflict(user_id,achievement_id) do nothing;
 end if;
 return new;
end $$;
revoke all on function club_private.award_meta_honor() from public,anon,authenticated;
create trigger achievements_award_meta after insert on public.user_achievements
 for each row execute function club_private.award_meta_honor();
commit;

