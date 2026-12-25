-- Candidate: six additional non-secret conditions for the first 50-award release.
-- Requires achievement_wall.sql and event_discussions.sql. No archive import.
begin;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
 ('ach_expect_above','Выше ожиданий','Опубликовать обзор с отметкой «Выше ожиданий»','Обзоры','serious','badge_expect_above',true),
 ('ach_expect_below','Вот это поворот','Опубликовать обзор с отметкой «Ниже ожиданий»','Обзоры','humorous','badge_expect_below',true),
 ('ach_review_details','Пивной паспорт','Указать в обзоре страну, пивоварню и стиль','Обзоры','serious','badge_review_details',true),
 ('ach_rating_ten','Жидкое золото','Поставить оценку 10 из 10','Оценки','humorous','badge_rating_ten',true),
 ('ach_catalog_first','Первопроходец каталога','Добавить карточку напитка в каталог','Каталог','serious','badge_catalog_first',true),
 ('ach_checkin_first','Первая чарочка','Добавить первую отметку о дегустации','Учёт','humorous','badge_checkin_first',true);

create function club_private.award_release50_review() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('review_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at and (
  (d.id='ach_expect_above' and new.expectation='above') or
  (d.id='ach_expect_below' and new.expectation='below') or
  (d.id='ach_review_details' and length(btrim(coalesce(new.country,'')))>0 and length(btrim(coalesce(new.brewery,'')))>0 and length(btrim(coalesce(new.style,'')))>0) or
  (d.id='ach_rating_ten' and new.rating=10))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
create function club_private.award_release50_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('event_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at and
  ((d.id='ach_checkin_first' and new.kind='checkin') or (d.id='ach_rating_ten' and new.kind='rating' and new.rating=10))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
create function club_private.award_release50_catalog() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.created_by::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.created_by,d.id,new.created_at,d.rule_version,jsonb_build_object('catalog_id',new.id)
 from club_private.achievement_definitions d
 where d.id='ach_catalog_first' and d.enabled and d.retired_at is null and d.effective_at<=new.created_at
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_release50_review() from public,anon,authenticated;
revoke all on function club_private.award_release50_event() from public,anon,authenticated;
revoke all on function club_private.award_release50_catalog() from public,anon,authenticated;
create trigger reviews_award_release50 after insert on public.reviews for each row execute function club_private.award_release50_review();
create trigger events_award_release50 after insert on public.club_events for each row when (new.kind in ('checkin','rating')) execute function club_private.award_release50_event();
create trigger catalog_award_release50 after insert on public.beer_catalog for each row execute function club_private.award_release50_catalog();
commit;

