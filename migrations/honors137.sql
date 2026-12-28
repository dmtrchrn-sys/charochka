insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
('ach_baltika','Балтийской пловец','Отметить три разных сорта «Балтики»','Пивоварни','humorous','badge_baltika',true),
('ach_mpk','Московская прописка','Отметить три разных сорта Московской пивоваренной компании','Пивоварни','serious','badge_mpk',true),
('ach_importer','Импортер','Отметить три разных сорта «Напитки Вместе»','Пивоварни','humorous','badge_importer',true),
('ach_boch','Любитель бочи','Отметить три разных сорта «Пивоварни Бочкарёв»','Пивоварни','humorous','badge_boch',true),
('ach_pines','Три сосны','Отметить три разных сорта «Трёхсосенского»','Пивоварни','serious','badge_pines',true);
create function club_private.brewery137(label text) returns text language sql immutable set search_path='' as $$
select case replace(lower(trim(label)),'ё','е')
when 'балтика' then 'ach_baltika'
when 'ооо пивоваренная компания балтика' then 'ach_baltika'
when 'ооо пк балтика' then 'ach_baltika'
when 'московская пивоваренная компания' then 'ach_mpk'
when 'напитки вместе' then 'ach_importer'
when 'пивоварни бочкарев' then 'ach_boch'
when 'пивоварки бочкарев' then 'ach_boch'
when 'трехсосенский' then 'ach_pines' end
$$;
create function club_private.award137() returns trigger language plpgsql security definer set search_path='' as $$
declare award text;
begin
 select club_private.brewery137(brewery) into award from public.beer_catalog where id=new.beer_id;
 if award is null then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 if (select count(distinct coalesce(b.dot_parent,b.id)) from public.club_events e join public.beer_catalog b on b.id=e.beer_id where e.author=new.author and e.kind='checkin' and e.beer_type in ('alcoholic','nonalcoholic') and club_private.brewery137(b.brewery)=award)>=3 then
 insert into public.user_achievements(user_id,achievement_id,rule_version,evidence)
 select new.author,id,rule_version,jsonb_build_object('event_id',new.id) from club_private.achievement_definitions where id=award and enabled and retired_at is null on conflict do nothing;
 end if;
 return new;
end$$;
revoke all on function club_private.award137() from public,anon,authenticated;
create trigger events_award137 after insert on public.club_events for each row when(new.kind='checkin' and new.beer_type in ('alcoholic','nonalcoholic')) execute function club_private.award137();