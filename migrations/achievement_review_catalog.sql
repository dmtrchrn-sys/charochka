-- Candidate migration; non-secret public metadata only. Requires achievement_wall.sql.
begin;
alter table club_private.achievement_definitions add column review_field text check (review_field in ('style','country'));
alter table club_private.achievement_definitions add column review_value text;
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,review_field,review_value) values
('ach_051','Пшеничная школа','Опубликовать обзор стиля Хефевайцен','Стили','serious','badge_051','style','Хефевайцен'),
('ach_101','Российская карта','Иметь обзор пива производства: Россия','География','serious','badge_101','country','Россия'),
('ach_053','Чешская классика','Опубликовать обзор стиля Чешский пилснер','Стили','serious','badge_053','style','Чешский пилснер'),
('ach_103','Немецкая традиция','Иметь обзор пива производства: Германия','География','serious','badge_103','country','Германия'),
('ach_055','Ирландская традиция','Опубликовать обзор стиля Ирландский сухой стаут','Стили','serious','badge_055','style','Ирландский сухой стаут'),
('ach_105','Британская карта','Иметь обзор пива производства: Великобритания','География','serious','badge_105','country','Великобритания'),
('ach_057','Бельгийская школа','Опубликовать обзор стиля Дюббель','Стили','serious','badge_057','style','Дюббель'),
('ach_107','Французская карта','Иметь обзор пива производства: Франция','География','serious','badge_107','country','Франция'),
('ach_059','Английская классика','Опубликовать обзор стиля Биттер','Стили','serious','badge_059','style','Биттер'),
('ach_109','Испанская карта','Иметь обзор пива производства: Испания','География','serious','badge_109','country','Испания'),
('ach_061','Американский хмель','Опубликовать обзор стиля American IPA','Стили','serious','badge_061','style','American IPA'),
('ach_111','Скандинавская карта','Иметь обзор пива производства: Швеция','География','serious','badge_111','country','Швеция'),
('ach_052','Банановый отдел','Опубликовать обзор стиля Вайценбок','Стили','humorous','badge_052','style','Вайценбок'),
('ach_102','Чешский паспорт','Иметь обзор пива производства: Чехия','География','humorous','badge_102','country','Чехия'),
('ach_054','Хмельной немец','Опубликовать обзор стиля Немецкий пилснер','Стили','humorous','badge_054','style','Немецкий пилснер'),
('ach_104','Бельгийский кабинет','Иметь обзор пива производства: Бельгия','География','humorous','badge_104','country','Бельгия'),
('ach_056','Кофе без кофемашины','Опубликовать обзор стиля Кофейный стаут','Стили','humorous','badge_056','style','Кофейный стаут'),
('ach_106','Ирландский привет','Иметь обзор пива производства: Ирландия','География','humorous','badge_106','country','Ирландия'),
('ach_058','Тройной агент','Опубликовать обзор стиля Трипель','Стили','humorous','badge_058','style','Трипель'),
('ach_108','Итальянская пауза','Иметь обзор пива производства: Италия','География','humorous','badge_108','country','Италия'),
('ach_060','Портер в пальто','Опубликовать обзор стиля Портер','Стили','humorous','badge_060','style','Портер'),
('ach_110','Португальский маршрут','Иметь обзор пива производства: Португалия','География','humorous','badge_110','country','Португалия'),
('ach_062','Туман над бокалом','Опубликовать обзор стиля NEIPA','Стили','humorous','badge_062','style','NEIPA'),
('ach_112','Датский поворот','Иметь обзор пива производства: Дания','География','humorous','badge_112','country','Дания');
update club_private.achievement_definitions set enabled=true where review_field in ('style','country') and review_value is not null;
create or replace function club_private.award_review_achievements() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('review_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
 and (d.id='ach_001' or (d.id='ach_002' and char_length(new.note)>500)
 or (d.review_field='style' and lower(regexp_replace(btrim(new.style),'\s+',' ','g'))=lower(regexp_replace(btrim(d.review_value),'\s+',' ','g')))
 or (d.review_field='country' and lower(regexp_replace(btrim(new.country),'\s+',' ','g'))=lower(regexp_replace(btrim(d.review_value),'\s+',' ','g'))))
 on conflict (user_id,achievement_id) do nothing;
 return new;
end $$;
revoke all on function club_private.award_review_achievements() from public,anon,authenticated;
commit;

