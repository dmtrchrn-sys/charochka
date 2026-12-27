create extension if not exists http with schema extensions;
do $$declare fn regprocedure;begin
 for fn in select p.oid::regprocedure from pg_proc p join pg_depend d on d.objid=p.oid and d.classid='pg_proc'::regclass and d.deptype='e' join pg_extension e on e.oid=d.refobjid where e.extname='http'
 loop execute format('revoke execute on function %s from public,anon,authenticated',fn);end loop;
end$$;
create table club_private.dot_feeds(
 url text primary key,product uuid references public.beer_catalog on delete cascade,
 ml integer,pack text,checked timestamptz,status text,
 check(url ~ '^https://(probkibutylki\.ru/shop/pivo/[a-z0-9_./-]+\.html|amwine\.ru/catalog/pivo/(\?page=[0-9]+)?)$' and url not like '%..%'));
create table club_private.dot_stock(
 url text references club_private.dot_feeds on delete cascade,region text,shop text,rub numeric check(rub>0),observed date,primary key(url,shop));
revoke all on club_private.dot_feeds,club_private.dot_stock from public,anon,authenticated;
insert into club_private.dot_feeds(url) select 'https://amwine.ru/catalog/pivo/'||case when i=1 then '' else '?page='||i end from generate_series(1,38)i;
create function club_private.dot_fetch(target text) returns text language plpgsql set search_path=pg_catalog,extensions as $$
declare
 f club_private.dot_feeds; body text; code int; rowtext text; point text; area text; addr text; product_id uuid; link text; amount numeric; volume int; container text; conditions text; saved int:=0; today date:=(now() at time zone 'Europe/Moscow')::date;
begin
 select * into strict f from club_private.dot_feeds where url=target for update;
 select status,content into code,body from extensions.http_get(f.url::varchar);
 if code<>200 or body is null then raise exception 'unexpected http response';end if;
 if f.url like 'https://amwine.ru/%' then
 if position('Ваш магазин:<br> Генерала Кузнецова ул., д. 14, к. 1, г. Москва ' in body)=0 or position('window.products = [' in body)=0 then raise exception 'unexpected shop';end if;
 for rowtext in select unnest(string_to_array(split_part(split_part(body,'window.products = [',2),E'\n',1),$x$'position':$x$)) loop
 continue when rowtext not like '%''available'':true,%' or rowtext not like '%''store'':''y''%' or coalesce(substring(rowtext from $x$'available_quantity':'([0-9]+)'$x$)::int,0)<1;
 link:='https://amwine.ru'||substring(rowtext from $x$'link':'(/catalog/pivo/[a-z0-9_-]+/)'$x$);
 select id into product_id from public.beer_catalog where dot_source=link and created_by is null and beer_type in ('alcoholic','nonalcoholic');
 continue when product_id is null;
 volume:=round(1000*substring(rowtext from $x$'value':'([0-9.]+)'$x$)::numeric);
 container:=case substring(rowtext from $x$'bootle_type':'([0-9]+)'$x$) when '102' then 'банка' when '64' then 'бутылка' when '63' then 'ПЭТ' end;
 amount:=substring(rowtext from $x$'featuredPrice':'([0-9.]+)'$x$)::numeric;
 conditions:=case when rowtext like '%Для держателей карт%' then 'по карте' when rowtext like '%''message'':%' then null when rowtext like '%''discount'':%' then 'акция −'||substring(rowtext from $x$'percent':'([0-9]+)'$x$)||'%' else 'обычная' end;
 if amount between 1 and 100000 and volume between 100 and 10000 and container is not null and conditions is not null then
 insert into club_private.dot_prices(product,source,region,shop,ml,package,rub,terms,observed)
 values(product_id,link,'Москва','Ароматный Мир · ул. Генерала Кузнецова, 14, к. 1',volume,container,amount,conditions,today)
 on conflict(product,source,region,ml,package,terms,observed,(coalesce(shop,''))) do update set rub=excluded.rub;
 saved:=saved+1;
 end if;
 end loop;
 else
 body:=replace(body,chr(160),' ');
 amount:=replace(substring(body from 'class="product__full-price"><span itemprop="price">([0-9 ]+)</span>'),' ','')::numeric;
 if amount is null or amount<=0 or position('product-wineries__title' in body)=0 then raise exception 'missing offers';end if;
 delete from club_private.dot_stock where url=f.url;
 for rowtext in select unnest(string_to_array(body,'class="product-wineries__title">')) loop
 continue when rowtext !~ '^[^<]{1,50}</div>\s*<div class="product-wineries__much[^"]*">В наличии</div>';
 point:=split_part(rowtext,'<',1);
 area:=case when point like 'Москва,%' then 'Москва' else 'Московская область, '||point end;
 addr:=case point when 'Москва, Люблино' then 'ул. Люблинская, 80, к. 3' when 'Москва, ТЦ Бухта' then 'Дмитровское ш., 165, к. 1' when 'Балашиха' then 'Первомайский проезд, 1' when 'Мытищи' then '2-я Институтская ул., 24' when 'Сергиев Посад' then 'Инженерная ул., 8' end;
 if addr is not null then
 insert into club_private.dot_stock values(f.url,area,'Пробки & Бутылки · '||addr,amount,today) on conflict do nothing;
 saved:=saved+1;
 end if;
 end loop;
 end if;
 update club_private.dot_feeds set checked=now(),status='ok:'||saved where url=target;
 return 'ok:'||saved;
exception when others then
 update club_private.dot_feeds set checked=now(),status='error:'||sqlstate where url=target;
 return sqlstate||':'||sqlerrm;
end$$;
revoke all on function club_private.dot_fetch(text) from public,anon,authenticated;
create function public.dot_estimates(p_product uuid) returns table(store_name text,region text,ml int,package text,terms text,rub numeric,observed date,source text)
language sql stable security definer set search_path='' as $$
 select s.shop,s.region,f.ml,f.pack,'ориентир сети'::text,s.rub,s.observed,s.url from club_private.dot_stock s join club_private.dot_feeds f using(url)
 where f.product=p_product and club_private.member() and s.observed between (now() at time zone 'Europe/Moscow')::date-2 and (now() at time zone 'Europe/Moscow')::date
$$;
revoke all on function public.dot_estimates(uuid) from public,anon;
grant execute on function public.dot_estimates(uuid) to authenticated;
select cron.schedule('dot-refresh-offers','* * * * *',$job$select club_private.dot_fetch(url) from club_private.dot_feeds where checked is null or checked<now()-interval '12 hours' order by checked nulls first,url limit 1$job$);