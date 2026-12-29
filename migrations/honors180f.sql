-- Recalculate only the active release. One rule source for unlocks and progress.
begin;
update club_private.achievement_definitions set description='Написать первый обзор от 150 знаков с оценкой',rule_version=rule_version+1 where id='ach_001';
update club_private.achievement_definitions set description='Написать по обзору от 700 знаков на 3 разных сорта',rule_version=rule_version+1 where id='ach_002';
update club_private.achievement_definitions set description='Оценить первый сорт и написать о нём хотя бы 50 знаков',rule_version=rule_version+1 where id='ach_017';
update club_private.achievement_definitions set description='Оценить 7 сортов с половиной балла',rule_version=rule_version+1 where id='ach_024';
update club_private.achievement_definitions set description='Поставить 0 двум сортам',rule_version=rule_version+1 where id='ach_018';
update club_private.achievement_definitions set description='Оценить 3 разных сорта на 10',rule_version=rule_version+1 where id='ach_rating_ten';
update club_private.achievement_definitions set description='Оценить 100 разных сортов',rule_version=rule_version+1 where id='ach_legend';
update club_private.achievement_definitions set description='Изменить оценку на 2 балла или больше у 3 сортов',rule_version=rule_version+1 where id='ach_change';
update club_private.achievement_definitions set description='Совпасть с предыдущей оценкой другого участника у 5 сортов',rule_version=rule_version+1 where id='ach_019';
update club_private.achievement_definitions set description='Разойтись минимум на 6 баллов с другим участником у 3 сортов',rule_version=rule_version+1 where id='ach_020';
update club_private.achievement_definitions set description='Оценить 10 сортов после других участников',rule_version=rule_version+1 where id='ach_second';
update club_private.achievement_definitions set description='Получить реакцию «согласен» на 3 разных публикации',rule_version=rule_version+1 where id='ach_025';
update club_private.achievement_definitions set description='Получить реакцию «угар» на 3 разных публикации',rule_version=rule_version+1 where id='ach_026';
update club_private.achievement_definitions set description='Получить реакцию «разъёб» на 3 разных публикации',rule_version=rule_version+1 where id='ach_027';
update club_private.achievement_definitions set description='Получить реакцию «клоун» на 3 разных публикации',rule_version=rule_version+1 where id='ach_028';
update club_private.achievement_definitions set description='Получить реакцию «не согласен» на 3 разных публикации',rule_version=rule_version+1 where id='ach_029';
update club_private.achievement_definitions set description='Получить реакцию «провал» на 3 разных публикации',rule_version=rule_version+1 where id='ach_030';
update club_private.achievement_definitions set description='Написать обзоры на 10 разных сортов из страны «Россия»',rule_version=rule_version+1 where id='ach_101';
update club_private.achievement_definitions set description='Написать обзоры на 3 разных сортов из страны «Чехия»',rule_version=rule_version+1 where id='ach_102';
update club_private.achievement_definitions set description='Написать обзоры на 3 разных сортов из страны «Германия»',rule_version=rule_version+1 where id='ach_103';
update club_private.achievement_definitions set description='Написать обзоры на 3 разных сортов из страны «Бельгия»',rule_version=rule_version+1 where id='ach_104';
update club_private.achievement_definitions set description='Написать обзоры на 3 разных сортов из страны «Великобритания»',rule_version=rule_version+1 where id='ach_105';
update club_private.achievement_definitions set description='Написать обзоры на 3 разных сортов из страны «Ирландия»',rule_version=rule_version+1 where id='ach_106';
update club_private.achievement_definitions set description='Написать обзоры на 3 разных сортов из страны «Беларусь»',rule_version=rule_version+1 where id='ach_by';
update club_private.achievement_definitions set description='Ответить на комментарии 3 разных участников',rule_version=rule_version+1 where id='ach_031';
update club_private.achievement_definitions set description='Получить ответы от 3 разных участников',rule_version=rule_version+1 where id='ach_reply';
update club_private.achievement_definitions set description='Собрать 5 разных комментаторов под одним обзором',rule_version=rule_version+1 where id='ach_032';
update club_private.achievement_definitions set description='Отметить 3 разных сорта через «Бахнул»',rule_version=rule_version+1 where id='ach_checkin_first';
update club_private.achievement_definitions set description='Записать первый литр, учитывая до 250 мл каждого сорта',rule_version=rule_version+1 where id='ach_volume_total';
update club_private.achievement_definitions set description='Записать порции с указанным объёмом у 15 сортов',rule_version=rule_version+1 where id='ach_portions_total';
update club_private.achievement_definitions set description='Обозреть 3 сорта с оценкой от 9 и текстом от 100 знаков',rule_version=rule_version+1 where id='ach_expect_above';
update club_private.achievement_definitions set description='Обозреть 3 сорта с оценкой до 4 и текстом от 100 знаков',rule_version=rule_version+1 where id='ach_expect_below';
update club_private.achievement_definitions set description='Написать 5 коротких обзоров разных сортов от 20 до 50 знаков',rule_version=rule_version+1 where id='ach_short';
update club_private.achievement_definitions set description='Написать обзоры на 7 сортов с указанными страной, производителем и стилем',rule_version=rule_version+1 where id='ach_review_details';
update club_private.achievement_definitions set description='Добавить 3 карточки пива с фото и производителем',rule_version=rule_version+1 where id='ach_catalog_first';
update club_private.achievement_definitions set description='Указать имя, загрузить пиватар и написать обзор',rule_version=rule_version+1 where id='ach_049';
update club_private.achievement_definitions set description='Отметить 67 разных сортов с указанным объёмом',rule_version=rule_version+1 where id='ach_067';
update club_private.achievement_definitions set description='Отметить 5 разных сортов от 5 производителей',rule_version=rule_version+1 where id='ach_five';
update club_private.achievement_definitions set description='Отметить 12 разных безалкогольных сортов',rule_version=rule_version+1 where id='ach_driver';
update club_private.achievement_definitions set description='Отметить пиво 12 российских производителей',rule_version=rule_version+1 where id='ach_ring';
update club_private.achievement_definitions set description='Отметить 3 разных сорта из «Хочу попробовать»',rule_version=rule_version+1 where id='ach_wish';
update club_private.achievement_definitions set description='Отметить 12 разных сортов из «Хочу попробовать»',rule_version=rule_version+1 where id='ach_wish5';
update club_private.achievement_definitions set description='Открыть 10 достижений и заполнить 3 места в топе',rule_version=rule_version+1 where id='ach_style';
update club_private.achievement_definitions set description='Отметить 5 разных сортов Московской пивоваренной компании',rule_version=rule_version+1 where id='ach_mpk';
update club_private.achievement_definitions set description='Отметить 5 разных сортов «Напитки Вместе»',rule_version=rule_version+1 where id='ach_importer';
update club_private.achievement_definitions set description='Отметить 5 разных сортов «Пивоварни Бочкарёв»',rule_version=rule_version+1 where id='ach_boch';
update club_private.achievement_definitions set description='Отметить 5 разных сортов «Трёхсосенского»',rule_version=rule_version+1 where id='ach_pines';
update club_private.achievement_definitions set description='Отметить 5 разных сортов «Балтики»',rule_version=rule_version+1 where id='ach_baltika';
update club_private.achievement_definitions set description='Отметить 5 разных сортов «Томского пива»',rule_version=rule_version+1 where id='ach_tomsk';
update club_private.achievement_definitions set description='Написать обзоры 3 разных сортов с указанной ценой ниже 100 ₽',rule_version=rule_version+1 where id='ach_cheap';
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter1','По календарю','Сделать отметки в 7 разных датах','Пивомер','serious','badge_meter1',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter2','Неделя за неделей','Сделать отметки в 6 разных календарных неделях','Пивомер','serious','badge_meter2',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter3','Смена сезона','Вести дневник в 3 разных месяцах','Пивомер','serious','badge_meter3',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter4','Карта мира','Отметить пиво из 7 стран','Пивомер','serious','badge_meter4',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter5','Широкий круг','Отметить пиво 20 производителей','Пивомер','serious','badge_meter5',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter6','Две стороны','Отметить обычное и Б/А пиво от 3 общих производителей','Пивомер','serious','badge_meter6',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter7','Точный учёт','Указать объём и число порций в 20 отметках','Пивомер','serious','badge_meter7',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter8','Месячный отчёт','Отметить 8 сортов в одном календарном месяце','Пивомер','serious','badge_meter8',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter9','Из дневника','Написать обзоры на 10 отмеченных сортов','Пивомер','serious','badge_meter9',true);
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values ('ach_meter10','Без градуса','Отметить Б/А пиво в 5 разных датах','Пивомер','serious','badge_meter10',true);
create function club_private.progress60(u uuid) returns table(code text,done bigint,goal int)
language sql stable set search_path='' as $$
with c as materialized (
 select e.id,e.beer_type,e.quantity,club_private.drink136(e.beer_id,e.beer,e.beer_type) k,
 (coalesce(e.consumed_at,e.created_at) at time zone 'Europe/Moscow')::date logged_day,
 e.consumed_volume_ml::bigint*coalesce(e.quantity,1) ml,trim(b.country) country,trim(b.brewery) brewery
 from public.club_events e left join public.beer_catalog b on b.id=e.beer_id
 where e.author=u and e.kind='checkin' and e.beer_type in ('alcoholic','nonalcoholic') and trim(e.beer)<>''
),r as materialized (
 select a.id,club_private.drink136(a.beer_id,a.beer,a.beer_type) k,a.price,a.rating,length(trim(a.note)) len,
 coalesce(nullif(trim(a.country),''),trim(b.country)) country,coalesce(nullif(trim(a.brewery),''),trim(b.brewery)) brewery,coalesce(nullif(trim(a.style),''),trim(b.style)) style
 from public.reviews a left join public.beer_catalog b on b.id=a.beer_id where a.author=u and a.beer_type in ('alcoholic','nonalcoholic')
),hist as materialized (
 select id,author,created_at,rating,club_private.drink136(beer_id,beer,beer_type) k from public.reviews where beer_type in ('alcoholic','nonalcoholic') and rating is not null
 union all select id,author,created_at,rating,club_private.drink136(beer_id,beer,beer_type) from public.club_events where kind='rating' and beer_type in ('alcoholic','nonalcoholic') and rating is not null
),scores as materialized (
 select h.*,lag(rating) over(partition by h.k order by created_at,id) prev,z.* from hist h cross join lateral
 (select bool_or(v.rating=h.rating) same,bool_or(abs(v.rating-h.rating)>=6) gap,count(*)>0 has_prior from
 (select distinct on (author) rating from hist p where p.author<>u and p.k=h.k and p.created_at<h.created_at order by author,created_at desc,id desc) v) z where h.author=u
),rx as (
 select a.review_id k,a.reaction from public.reactions a join r on r.id=a.review_id where a.author<>u
 union all select a.event_id,a.reaction from public.event_reactions a join public.club_events e on e.id=a.event_id where e.author=u and a.author<>u and e.beer_type is distinct from 'other'
),replies as (
 select e.author,p.author other from public.club_events e join public.club_events p on p.id=e.parent_event_id where e.kind='comment' and p.kind='comment' and e.author<>p.author
)
select v.id,least(coalesce(v.n,0),v.g)::bigint,v.g from (values
 ('ach_001',(select count(distinct k) from r where len>=150 and rating is not null),1),
 ('ach_002',(select count(distinct k) from r where len>=700),3),
 ('ach_017',(select count(distinct k) from r where rating is not null and len>=50),1),
 ('ach_024',(select count(distinct k) from scores where rating%1=0.5),7),
 ('ach_018',(select count(distinct k) from scores where rating=0),2),
 ('ach_rating_ten',(select count(distinct k) from scores where rating=10),3),
 ('ach_legend',(select count(distinct k) from scores where true),100),
 ('ach_change',(select count(distinct k) from scores where abs(rating-prev)>=2),3),
 ('ach_019',(select count(distinct k) from scores where same),5),
 ('ach_020',(select count(distinct k) from scores where gap),3),
 ('ach_second',(select count(distinct k) from scores where has_prior),10),
 ('ach_025',(select count(distinct k) from rx where reaction='согласен'),3),
 ('ach_026',(select count(distinct k) from rx where reaction='угар'),3),
 ('ach_027',(select count(distinct k) from rx where reaction='разъеб'),3),
 ('ach_028',(select count(distinct k) from rx where reaction='клоун'),3),
 ('ach_029',(select count(distinct k) from rx where reaction='не согласен'),3),
 ('ach_030',(select count(distinct k) from rx where reaction='провал'),3),
 ('ach_101',(select count(distinct k) from r where country='Россия' and len>0),10),
 ('ach_102',(select count(distinct k) from r where country='Чехия' and len>0),3),
 ('ach_103',(select count(distinct k) from r where country='Германия' and len>0),3),
 ('ach_104',(select count(distinct k) from r where country='Бельгия' and len>0),3),
 ('ach_105',(select count(distinct k) from r where country='Великобритания' and len>0),3),
 ('ach_106',(select count(distinct k) from r where country='Ирландия' and len>0),3),
 ('ach_by',(select count(distinct k) from r where country='Беларусь' and len>0),3),
 ('ach_031',(select count(distinct other) from replies where author=u),3),
 ('ach_reply',(select count(distinct author) from replies where other=u),3),
 ('ach_032',(select max(n) from (select count(distinct e.author) n from public.club_events e join r on r.id=e.review_id where e.kind='comment' and e.author<>u group by r.id) z),5),
 ('ach_checkin_first',(select count(distinct k) from c where true),3),
 ('ach_volume_total',(select sum(v) from (select least(250,sum(ml)) v from c where ml>0 group by k) z),1000),
 ('ach_portions_total',(select count(distinct k) from c where ml>0),15),
 ('ach_expect_above',(select count(distinct k) from r where rating>=9 and len>=100),3),
 ('ach_expect_below',(select count(distinct k) from r where rating<=4 and len>=100),3),
 ('ach_short',(select count(distinct k) from r where len between 20 and 50),5),
 ('ach_review_details',(select count(distinct k) from r where country<>'' and brewery<>'' and style<>'' and len>0),7),
 ('ach_catalog_first',(select count(distinct id) from public.beer_catalog where created_by=u and beer_type in ('alcoholic','nonalcoholic') and dot_parent is null and trim(brewery)<>'' and trim(photo::text)<>''),3),
 ('ach_049',(select (trim(coalesce(nickname,''))<>'')::int+(avatar_photo is not null)::int+(exists(select from r where len>0))::int from public.members where id=u),3),
 ('ach_067',(select count(distinct k) from c where ml>0),67),
 ('ach_five',least((select count(distinct k) from c),(select count(distinct lower(brewery)) from c where brewery<>'')),5),
 ('ach_driver',(select count(distinct k) from c where beer_type='nonalcoholic'),12),
 ('ach_ring',(select count(distinct lower(brewery)) from c where country='Россия' and brewery<>''),12),
 ('ach_wish',(select count(distinct drink) from club_private.wish_tasted136 where owner=u),3),
 ('ach_wish5',(select count(distinct drink) from club_private.wish_tasted136 where owner=u),12),
 ('ach_style',least(10,(select count(*) from public.user_achievements a join club_private.achievement_definitions d on d.id=a.achievement_id where a.user_id=u and d.enabled and d.retired_at is null and d.id<>'ach_style'))+(select count(*) from public.favorite_honors where owner=u),13),
 ('ach_mpk',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_mpk'),5),
 ('ach_importer',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_importer'),5),
 ('ach_boch',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_boch'),5),
 ('ach_pines',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_pines'),5),
 ('ach_baltika',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_baltika'),5),
 ('ach_tomsk',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_tomsk'),5),
 ('ach_cheap',(select count(distinct k) from r where price>0 and price<100 and len>0),3),
 ('ach_meter1',(select count(distinct logged_day) from c where true),7),
 ('ach_meter2',(select count(distinct date_trunc('week',logged_day)) from c where true),6),
 ('ach_meter3',(select count(distinct date_trunc('month',logged_day)) from c where true),3),
 ('ach_meter4',(select count(distinct country) from c where country<>''),7),
 ('ach_meter5',(select count(distinct lower(brewery)) from c where brewery<>''),20),
 ('ach_meter6',(select count(distinct lower(brewery)) from c where brewery<>'' and lower(brewery) in (select lower(brewery) from c group by lower(brewery) having count(distinct beer_type)=2)),3),
 ('ach_meter7',(select count(distinct id) from c where ml>0 and quantity>0),20),
 ('ach_meter8',(select max(n) from (select count(distinct k) n from c group by date_trunc('month',logged_day)) z),8),
 ('ach_meter9',(select count(distinct k) from c where k in (select k from r where len>0)),10),
 ('ach_meter10',(select count(distinct logged_day) from c where beer_type='nonalcoholic'),5)
) v(id,n,g)
$$;
revoke all on function club_private.progress60(uuid) from public,anon,authenticated;
create or replace function public.honor_metrics() returns table(code text,owners int,total int,done bigint,goal int)
language sql stable security definer set search_path='' as $$
select p.code,coalesce(a.n,0),(select count(*)::int from public.members),p.done,p.goal
from club_private.progress60(auth.uid()) p left join (select achievement_id,count(*)::int n from public.user_achievements group by achievement_id) a on a.achievement_id=p.code where club_private.member()
$$;
drop trigger if exists reviews_award_achievements on public.reviews;
drop trigger if exists reviews_award_rating_achievements on public.reviews;
drop trigger if exists events_award_rating_achievements on public.club_events;
drop trigger if exists reactions_award_achievements on public.reactions;
drop trigger if exists event_reactions_award_achievements on public.event_reactions;
drop trigger if exists members_award_profile_insert on public.members;
drop trigger if exists members_award_profile_photo on public.members;
drop trigger if exists reviews_award_rating_relations on public.reviews;
drop trigger if exists events_award_rating_relations on public.club_events;
drop trigger if exists events_award_discussion_achievements on public.club_events;
drop trigger if exists events_award_consumption_achievements on public.club_events;
drop trigger if exists reviews_award_release50 on public.reviews;
drop trigger if exists events_award_release50 on public.club_events;
drop trigger if exists catalog_award_release50 on public.beer_catalog;
drop trigger if exists events_award_67 on public.club_events;
drop trigger if exists events_award136 on public.club_events;
drop trigger if exists reviews_award136 on public.reviews;
drop trigger if exists top_award136 on public.favorite_honors;
drop trigger if exists events_award137 on public.club_events;
drop trigger if exists reviews_award139 on public.reviews;
drop trigger if exists events_award139 on public.club_events;
create function club_private.grant60(u uuid) returns void language plpgsql set search_path='' as $$
begin
 if u is null then return; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,971));
 insert into public.user_achievements(user_id,achievement_id,rule_version,evidence)
 select u,d.id,d.rule_version,jsonb_build_object('goal',p.goal) from club_private.progress60(u) p
 join club_private.achievement_definitions d on d.id=p.code where d.enabled and d.retired_at is null and p.done>=p.goal
 on conflict do nothing;
end $$;
revoke all on function club_private.grant60(uuid) from public,anon,authenticated;
create function club_private.event60() returns trigger language plpgsql security definer set search_path='' as $$
declare u uuid; recipient uuid; drink text;
begin
 case tg_table_name
 when 'reviews' then u:=new.author;
 when 'club_events' then
 u:=new.author;
 if new.kind='comment' then
 if new.parent_event_id is not null then select author into recipient from public.club_events where id=new.parent_event_id;
 else select author into recipient from public.reviews where id=new.review_id; end if;
 elsif new.kind='checkin' and new.beer_type in ('alcoholic','nonalcoholic') then
 drink:=club_private.drink136(new.beer_id,new.beer,new.beer_type);
 if exists(select from public.beer_wishlist w where w.owner=u and w.beer_type=new.beer_type and w.created_at<=new.created_at and club_private.drink136(w.beer_id,w.name,w.beer_type)=drink) then
 insert into club_private.wish_tasted136 values(u,drink) on conflict do nothing;
 end if;
 end if;
 when 'favorite_honors' then u:=new.owner;
 when 'members' then u:=new.id;
 when 'beer_catalog' then u:=new.created_by;
 when 'reactions' then select author into u from public.reviews where id=new.review_id;
 when 'event_reactions' then select author into u from public.club_events where id=new.event_id;
 end case;
 perform club_private.grant60(least(u,recipient));
 if recipient is not null and u<>recipient then perform club_private.grant60(greatest(u,recipient));end if;
 return new;
end $$;
revoke all on function club_private.event60() from public,anon,authenticated;
create trigger recalc60 after insert or update on public.reviews for each row execute function club_private.event60();
create trigger recalc60 after insert or update on public.club_events for each row execute function club_private.event60();
create trigger recalc60 after insert or update on public.favorite_honors for each row execute function club_private.event60();
create trigger recalc60 after insert or update of nickname,avatar_photo on public.members for each row execute function club_private.event60();
create trigger recalc60 after insert or update on public.beer_catalog for each row execute function club_private.event60();
create trigger recalc60 after insert or update on public.reactions for each row execute function club_private.event60();
create trigger recalc60 after insert or update on public.event_reactions for each row execute function club_private.event60();
-- Drop obsolete awards and invalid pins. Re-evaluate top-three last.
delete from public.user_achievements a using club_private.achievement_definitions d where d.id=a.achievement_id and d.enabled and d.retired_at is null;
do $$ declare m uuid; begin
 for m in select id from public.members loop perform club_private.grant60(m); end loop;
 delete from public.favorite_honors f where not exists(select from public.user_achievements a where a.user_id=f.owner and a.achievement_id=f.honor_id);
 for m in select id from public.members loop perform club_private.grant60(m); end loop;
end $$;
commit;


