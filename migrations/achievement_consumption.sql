-- Candidate migration. Requires achievement_wall.sql; no archive import.
begin;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
 ('ach_volume_total','Первый литр в журнале','Отметить суммарно один литр по записям с указанным объёмом','Учёт','serious','badge_volume',true),
 ('ach_portions_total','Бухгалтер бокалов','Отметить в дневнике десять порций','Учёт','humorous','badge_portions',true);
create function club_private.award_consumption_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
declare known_ml bigint; portions bigint;
begin
 if new.kind<>'checkin' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 select coalesce(sum(e.consumed_volume_ml::bigint*coalesce(e.quantity,1)),0),coalesce(sum(coalesce(e.quantity,1)),0)
 into known_ml,portions from public.club_events e
 where e.author=new.author and e.kind='checkin' and e.created_at<=new.created_at;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('event_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
  and ((d.id='ach_volume_total' and known_ml>=1000) or (d.id='ach_portions_total' and portions>=10))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_consumption_achievements() from public,anon,authenticated;
create trigger events_award_consumption_achievements after insert on public.club_events
 for each row when (new.kind='checkin') execute function club_private.award_consumption_achievements();
commit;

