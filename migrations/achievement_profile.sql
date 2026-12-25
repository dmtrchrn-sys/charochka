-- Candidate migration. Requires achievement_wall.sql. No backfill or Telegram import.
begin;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
 ('ach_049','Лицо клуба','Установить отображаемое имя','Профиль','serious','badge_049',true),
 ('ach_050','Пиватар','Установить собственный аватар','Профиль','humorous','badge_050',true);

create function club_private.award_profile_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.id::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.id,d.id,now(),d.rule_version,jsonb_build_object('source','profile')
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=now()
  and ((d.id='ach_049' and tg_op='INSERT' and length(btrim(new.nickname))>0)
    or (d.id='ach_050' and new.avatar_photo is not null
       and (tg_op='INSERT' or new.avatar_photo is distinct from old.avatar_photo)))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_profile_achievements() from public,anon,authenticated;
create trigger members_award_profile_insert after insert on public.members
 for each row execute function club_private.award_profile_achievements();
create trigger members_award_profile_photo after update of avatar_photo on public.members
 for each row execute function club_private.award_profile_achievements();
commit;

