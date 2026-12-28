update club_private.achievement_definitions set name='Балтийский пловец' where id='ach_baltika';
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_tomsk','Томский маршрут','Отметить три разных сорта «Томского пива»','Пивоварни','serious','badge_tomsk',true);
create or replace function club_private.brewery137(label text) returns text language sql immutable set search_path='' as $$
select case replace(lower(trim(label)),'ё','е')
when 'томское пиво' then 'ach_tomsk'
when 'оао томское пиво' then 'ach_tomsk'
when 'балтика' then 'ach_baltika'
when 'ооо пивоваренная компания балтика' then 'ach_baltika'
when 'ооо пк балтика' then 'ach_baltika'
when 'московская пивоваренная компания' then 'ach_mpk'
when 'напитки вместе' then 'ach_importer'
when 'пивоварни бочкарев' then 'ach_boch'
when 'пивоварки бочкарев' then 'ach_boch'
when 'трехсосенский' then 'ach_pines' end
$$;
