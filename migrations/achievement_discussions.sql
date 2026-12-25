-- Candidate migration. Requires event_discussions.sql and achievement_wall.sql.
begin;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
 ('ach_031','Диалог','Ответить на чужой комментарий','Общение','serious','badge_031',true),
 ('ach_032','Разжигатель','Получить комментарии трёх разных участников к одному обзору','Общение','humorous','badge_032',true);
create function club_private.award_discussion_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
declare recipient uuid; reward text; participant_count bigint;
begin
 if new.kind<>'comment' then return new; end if;
 if new.parent_event_id is not null then
  if exists(select 1 from public.club_events p where p.id=new.parent_event_id and p.kind='comment' and p.author<>new.author) then
   recipient:=new.author; reward:='ach_031';
  end if;
 elsif new.review_id is not null then
  select r.author into recipient from public.reviews r where r.id=new.review_id;
  if recipient is not null then
   perform pg_advisory_xact_lock(hashtextextended(recipient::text,971));
   select count(distinct c.author) into participant_count from public.club_events c
    where c.kind='comment' and c.review_id=new.review_id and c.author<>recipient;
   if participant_count>=3 then reward:='ach_032'; end if;
  end if;
 end if;
 if recipient is null or reward is null then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(recipient::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select recipient,d.id,new.created_at,d.rule_version,jsonb_build_object('event_id',new.id)
 from club_private.achievement_definitions d
 where d.id=reward and d.enabled and d.retired_at is null and d.effective_at<=new.created_at
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_discussion_achievements() from public,anon,authenticated;
create trigger events_award_discussion_achievements after insert on public.club_events
 for each row when (new.kind='comment') execute function club_private.award_discussion_achievements();
commit;

