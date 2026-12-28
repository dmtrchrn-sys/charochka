update club_private.achievement_definitions set name='Взял и бахнул',description='Впервые отметить выпитое пиво кнопкой «Бахнул»' where id='ach_checkin_first';
insert into club_private.achievement_definitions(id,name,description,category,tone,icon_key,enabled) values
('ach_five','Садись, пять!','Отметить 5 разных сортов','Учёт','humorous','badge_five',true),
('ach_legend','Легенда','Оценить 50 разных напитков','Оценки','serious','badge_legend',true),
('ach_short','В двух словах','Написать обзор длиной до 50 знаков','Обзоры','humorous','badge_short',true),
('ach_second','Второе мнение','Оценить пиво, которое уже оценил или обозрел другой участник','Оценки','serious','badge_second',true),
('ach_change','Переменчивый вкус','Изменить оценку одного сорта минимум на 2 балла','Оценки','humorous','badge_change',true),
('ach_driver','За рулем','Отметить 5 разных безалкогольных сортов','Учёт','humorous','badge_driver',true),
('ach_ring','Золотое кольцо','Попробовать пиво 5 российских пивоварен','Учёт','serious','badge_ring',true),
('ach_wish','Список дел','Отметить напиток из «Хочу попробовать»','Учёт','serious','badge_wish',true),
('ach_wish5','Галочка за галочкой','Попробовать 5 разных напитков из «Хочу попробовать»','Учёт','humorous','badge_wish5',true),
('ach_reply','Разговор завязался','Получить ответ на свой комментарий','Общение','serious','badge_reply',true),
('ach_style','Стиляга','Заполнить все три места в топе','Профиль','humorous','badge_style',true);
create table club_private.wish_tasted136(owner uuid references public.members(id) on delete cascade,drink text, primary key(owner,drink));
revoke all on club_private.wish_tasted136 from public,anon,authenticated;
create function club_private.drink136(p_id uuid,p_name text,p_type text) returns text language sql stable set search_path='' as $$
 select coalesce((select coalesce(dot_parent,id)::text from public.beer_catalog where id=p_id),lower(regexp_replace(trim(p_name),'\s+',' ','g'))||'|'||p_type)
$$;
create function club_private.award136() returns trigger language plpgsql security definer set search_path='' as $$
declare uid uuid; ids text[]:='{}'; drink text; prior numeric; other_count int; n int;
begin
 if tg_table_name='favorite_honors' then
 uid:=new.owner;
 if (select count(*) from public.favorite_honors f join public.user_achievements a on a.user_id=f.owner and a.achievement_id=f.honor_id join club_private.achievement_definitions d on d.id=f.honor_id and d.enabled and d.retired_at is null where f.owner=uid)=3 then ids:=array['ach_style']; end if;
 elsif tg_table_name='club_events' and to_jsonb(new)->>'kind'='comment' then
 select author into uid from public.club_events where id=new.parent_event_id and kind='comment' and author<>new.author;
 if uid is not null then ids:=array['ach_reply']; end if;
 else
 if new.beer_type not in ('alcoholic','nonalcoholic') or new.beer_type is null then return new; end if;
 uid:=new.author;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,971));
 drink:=club_private.drink136(new.beer_id,new.beer,new.beer_type);
 if tg_table_name='club_events' and to_jsonb(new)->>'kind'='checkin' then
 select count(distinct club_private.drink136(beer_id,beer,beer_type)) into n from public.club_events where author=uid and kind='checkin' and beer_type in ('alcoholic','nonalcoholic');
 if n>=5 then ids:=array_append(ids,'ach_five'); end if;
 if new.beer_type='nonalcoholic' and (select count(distinct club_private.drink136(beer_id,beer,beer_type)) from public.club_events where author=uid and kind='checkin' and beer_type='nonalcoholic')>=5 then ids:=array_append(ids,'ach_driver');end if;
 if (select count(distinct lower(trim(b.brewery))) from public.club_events e join public.beer_catalog b on b.id=e.beer_id where e.author=uid and e.kind='checkin' and e.beer_type in ('alcoholic','nonalcoholic') and b.country='Россия' and trim(b.brewery)<>'')>=5 then ids:=array_append(ids,'ach_ring');end if;
 if exists(select from public.beer_wishlist w where w.owner=uid and w.beer_type=new.beer_type and w.created_at<=new.created_at and club_private.drink136(w.beer_id,w.name,w.beer_type)=drink) then
 insert into club_private.wish_tasted136 values(uid,drink) on conflict do nothing;
 ids:=array_append(ids,'ach_wish');
 if (select count(*) from club_private.wish_tasted136 where owner=uid)>=5 then ids:=array_append(ids,'ach_wish5'); end if;
 end if;
 else
 if tg_table_name='reviews' and length(trim(to_jsonb(new)->>'note')) between 1 and 50 then ids:=array_append(ids,'ach_short');end if;
 if new.rating is not null then
 with scores as (select id,author,created_at,rating,club_private.drink136(beer_id,beer,beer_type) key from public.reviews where beer_type in ('alcoholic','nonalcoholic') union all select id,author,created_at,rating,club_private.drink136(beer_id,beer,beer_type) from public.club_events where kind='rating' and beer_type in ('alcoholic','nonalcoholic'))
 select count(distinct key) filter(where author=uid), (array_agg(rating order by created_at desc,id desc) filter(where author=uid and key=drink and id<>new.id and created_at<=new.created_at))[1],count(*) filter(where author<>uid and key=drink and created_at<=new.created_at) into n,prior,other_count from scores;
 if n>=50 then ids:=array_append(ids,'ach_legend');end if;
 if other_count>0 then ids:=array_append(ids,'ach_second');end if;
 if abs(prior-new.rating)>=2 then ids:=array_append(ids,'ach_change');end if;
 end if;
 end if;
 end if;
 insert into public.user_achievements(user_id,achievement_id,rule_version,evidence)
 select uid,id,rule_version,jsonb_build_object('source',tg_table_name) from club_private.achievement_definitions where id=any(ids) and enabled and retired_at is null on conflict do nothing;
 return new;
end$$;
revoke all on function club_private.award136() from public,anon,authenticated;
create trigger events_award136 after insert on public.club_events for each row execute function club_private.award136();
create trigger reviews_award136 after insert on public.reviews for each row execute function club_private.award136();
create trigger top_award136 after insert or update on public.favorite_honors for each row execute function club_private.award136();