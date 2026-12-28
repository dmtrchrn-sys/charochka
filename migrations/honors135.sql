update club_private.achievement_definitions set enabled=false,retired_at=now()
where review_field='style' or id in ('ach_107','ach_108','ach_109','ach_110','ach_111','ach_112','ach_050');
update club_private.achievement_definitions set name='Патриот' where id='ach_101';
update club_private.achievement_definitions set name='Новобранец',description='Установить имя и загрузить фото пиватара',rule_version=rule_version+1 where id='ach_049';
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled,review_field,review_value) values
('ach_by','Белорусская карта','Опубликовать обзор пива из Беларуси','География','serious','badge_by',true,'country','Беларусь'),
('ach_067','67','Отметить 67 уникальных сортов пива','Учёт','humorous','badge_067',true,null,null);
create or replace function club_private.award_profile_achievements() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if length(btrim(new.nickname))>0 and new.avatar_photo is not null then
 insert into public.user_achievements(user_id,achievement_id,rule_version,evidence)
 select new.id,id,rule_version,'{"source":"profile"}'::jsonb from club_private.achievement_definitions where id='ach_049' and enabled and retired_at is null
 on conflict do nothing;
 end if;
 return new;
end$$;
create function club_private.award_67() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 if exists(select from public.user_achievements where user_id=new.author and achievement_id='ach_067') then return new; end if;
 if (select count(distinct coalesce(coalesce(b.dot_parent,e.beer_id)::text,lower(regexp_replace(trim(e.beer),'\s+',' ','g'))||'|'||e.beer_type))
 from public.club_events e left join public.beer_catalog b on b.id=e.beer_id
 where e.author=new.author and e.kind='checkin' and e.beer_type in ('alcoholic','nonalcoholic') and length(trim(e.beer))>0)>=67 then
 insert into public.user_achievements(user_id,achievement_id,rule_version,evidence)
 select new.author,id,rule_version,jsonb_build_object('event_id',new.id) from club_private.achievement_definitions where id='ach_067' and enabled and retired_at is null on conflict do nothing;
 end if;
 return new;
end$$;
revoke all on function club_private.award_67() from public,anon,authenticated;
create trigger events_award_67 after insert on public.club_events for each row when(new.kind='checkin' and new.beer_type in ('alcoholic','nonalcoholic')) execute function club_private.award_67();
insert into public.user_achievements(user_id,achievement_id,rule_version,evidence)
select m.id,d.id,d.rule_version,'{"source":"profile"}'::jsonb from public.members m cross join club_private.achievement_definitions d where d.id='ach_049' and length(trim(m.nickname))>0 and m.avatar_photo is not null on conflict do nothing;