-- After honors180f.sql. Preserve historical scores and unrelated awards.
begin;
update club_private.achievement_definitions set name='Бельгийская вафля' where id='ach_104';
update club_private.achievement_definitions set name='Бритиш Петролиум' where id='ach_105';
update club_private.achievement_definitions set name='Лепрекон' where id='ach_106';
update club_private.achievement_definitions set name='Краткость — сестра таланта' where id='ach_short';
update club_private.achievement_definitions set name='Яромир Ягр' where id='ach_102';
update club_private.achievement_definitions set name='Грязнулька клуба' where id='ach_027';
update club_private.achievement_definitions set name='Достоевский' where id='ach_002';
update club_private.achievement_definitions set name='Пивозавр' where id='ach_meter5';
update club_private.achievement_definitions set name='Роднулька' where id='ach_ring';
update club_private.achievement_definitions set name='Стендапер' where id='ach_026';
update club_private.achievement_definitions set name='Корзина на ВБ' where id='ach_wish';
update club_private.achievement_definitions set name='Бульбаш' where id='ach_by';
update club_private.achievement_definitions set enabled=false,retired_at=now() where id in ('ach_pines','ach_tomsk');
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
 ('ach_zhiga','Жига','Оценить 5 разных сортов или марок «Жигулёвского»','Пиво','humorous','badge_zhiga',true),
 ('ach_egypt','Египетская сила','Собрать 6 полных кружек в Пивомере за один день (3 л)','Пивомер','humorous','badge_egypt',true),
 ('ach_ovi','Мама, я - хоккеист','Сделать 5 отметок «Бахнул» с пивом OVI','Пивомер','humorous','badge_ovi',true);
update club_private.achievement_definitions set category='Пивомер' where id='ach_024';
update club_private.achievement_definitions set rule_version=rule_version+1,description=case id
 when 'ach_024' then 'Отметить светлое и тёмное пиво в один день'
 when 'ach_wish' then 'Добавить 10 разных сортов пива в «Хочу попробовать»'
 end where id in ('ach_024','ach_wish');

-- Keep a set of distinct wishlist additions, including items removed after tasting.
create table club_private.wish_added(
 owner uuid references public.members(id) on delete cascade,
 drink text not null,primary key(owner,drink)
);
revoke all on club_private.wish_added from public,anon,authenticated;
insert into club_private.wish_added
select w.owner,club_private.drink136(w.beer_id,w.name,w.beer_type) from public.beer_wishlist w
where w.beer_type in ('alcoholic','nonalcoholic') and trim(w.name)<>''
union select owner,drink from club_private.wish_tasted136;

-- Prefer explicit style, then product name. An ambiguous label cannot count as both.
create function club_private.beer_shade(style text,title text) returns int language sql immutable set search_path='' as $$
 with labels as (
  select priority,replace(lower(label),'ё','е') val from (values (1,style),(2,title)) s(priority,label)
 ), matches as (
  select priority,
   val ~ '(^|[^а-яa-z])(светл(ое|ый|ая|ого|ые)?|helles|pilsner|pils|пилснер|пилзнер|пильзнер|blonde|pale lager)($|[^а-яa-z])' pale,
   val ~ '(^|[^а-яa-z])(темн(ое|ый|ая|ого|ые)?|черн(ое|ый|ая)|стаут|портер|дункель|шварцбир|stout|porter|dark|dunkel|schwarzbier)($|[^а-яa-z])' dark
  from labels
 )
 select case when pale then 1 else 2 end from matches where pale<>dark order by priority limit 1
$$;
revoke all on function club_private.beer_shade(text,text) from public,anon,authenticated;

create or replace function club_private.progress60(u uuid) returns table(code text,done bigint,goal int)
language sql stable set search_path='' as $$
with c as materialized (
 select e.id,club_private.beer_shade(b.style,coalesce(b.name,e.beer)) shade,coalesce(nullif(trim(b.name),''),e.beer) display_name,e.beer_type,e.quantity,club_private.drink136(e.beer_id,e.beer,e.beer_type) k,
 (coalesce(e.consumed_at,e.created_at) at time zone 'Europe/Moscow')::date logged_day,
 e.consumed_volume_ml::bigint*coalesce(e.quantity,1) ml,trim(b.country) country,trim(b.brewery) brewery
 from public.club_events e left join public.beer_catalog b on b.id=e.beer_id
 where e.author=u and e.kind='checkin' and e.beer_type in ('alcoholic','nonalcoholic') and trim(e.beer)<>''
),r as materialized (
 select a.id,club_private.drink136(a.beer_id,a.beer,a.beer_type) k,a.price,a.rating,length(trim(a.note)) len,
 coalesce(nullif(trim(a.country),''),trim(b.country)) country,coalesce(nullif(trim(a.brewery),''),trim(b.brewery)) brewery,coalesce(nullif(trim(a.style),''),trim(b.style)) style
 from public.reviews a left join public.beer_catalog b on b.id=a.beer_id where a.author=u and a.beer_type in ('alcoholic','nonalcoholic')
),hist as materialized (
 select id,author,created_at,rating,beer_id,beer,club_private.drink136(beer_id,beer,beer_type) k from public.reviews where beer_type in ('alcoholic','nonalcoholic') and rating is not null
 union all select id,author,created_at,rating,beer_id,beer,club_private.drink136(beer_id,beer,beer_type) from public.club_events where kind='rating' and beer_type in ('alcoholic','nonalcoholic') and rating is not null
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
 ('ach_024',(select max(n) from (select count(distinct shade) n from c group by logged_day) days),2),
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
 ('ach_wish',(select count(*) from club_private.wish_added where owner=u),10),
 ('ach_wish5',(select count(distinct drink) from club_private.wish_tasted136 where owner=u),12),
 ('ach_style',least(10,(select count(*) from public.user_achievements a join club_private.achievement_definitions d on d.id=a.achievement_id where a.user_id=u and d.enabled and d.retired_at is null and d.id<>'ach_style'))+(select count(*) from public.favorite_honors where owner=u),13),
 ('ach_mpk',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_mpk'),5),
 ('ach_importer',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_importer'),5),
 ('ach_boch',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_boch'),5),
 ('ach_zhiga',(select count(distinct s.k) from scores s left join public.beer_catalog b on b.id=s.beer_id where lower(coalesce(nullif(trim(b.name),''),s.beer)) ~ '(^|[^a-zа-яё0-9])(жигул[её]вск|zhigul(e|yo)vsk|jigulevsk)'),5),
 ('ach_baltika',(select count(distinct k) from c where club_private.brewery137(brewery)='ach_baltika'),5),
 ('ach_ovi',(select count(*) from c where lower(display_name) ~ '(^|[^a-zа-яё0-9])(ovi|ови)($|[^a-zа-яё0-9])'),5),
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
 ('ach_egypt',(select max(full_mugs) from (select floor(sum(ml)/500)::bigint full_mugs from c where ml>0 group by logged_day) daily),6),
 ('ach_meter10',(select count(distinct logged_day) from c where beer_type='nonalcoholic'),5)
) v(id,n,g)
$$;

create function club_private.record_wish() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.beer_type in ('alcoholic','nonalcoholic') and trim(new.name)<>'' then
  insert into club_private.wish_added values(new.owner,club_private.drink136(new.beer_id,new.name,new.beer_type)) on conflict do nothing;
  if found then perform club_private.grant60(new.owner); end if;
 end if;
 return new;
end $$;
revoke all on function club_private.record_wish() from public,anon,authenticated;
create trigger record_wish after insert or update of name,beer_type,beer_id on public.beer_wishlist for each row execute function club_private.record_wish();

create function club_private.whole_score() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and new.rating is not distinct from old.rating then return new; end if;
 if new.rating is not null and (new.rating not between 0 and 10 or new.rating<>trunc(new.rating)) then
  raise exception 'Выберите целую оценку от 0 до 10' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function club_private.whole_score() from public,anon,authenticated;
create trigger whole_score before insert or update of rating on public.club_events for each row execute function club_private.whole_score();
create trigger whole_score before insert or update of rating on public.reviews for each row execute function club_private.whole_score();

do $$ declare m uuid; invalid text[]; begin
 for m in select id from public.members loop
  select array['ach_pines','ach_tomsk'] || array(select code from club_private.progress60(m)
   where code in ('ach_024','ach_wish') and done<goal) into invalid;
  delete from public.favorite_honors where owner=m and honor_id=any(invalid);
  delete from public.user_achievements where user_id=m and achievement_id=any(invalid);
  perform club_private.grant60(m);
 end loop;
end $$;
commit;
