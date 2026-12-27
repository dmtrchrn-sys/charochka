CREATE OR REPLACE FUNCTION public.market_prices()
 RETURNS TABLE(product uuid, price numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with latest as (select distinct on(p.product,p.region,coalesce(p.shop,p.source),p.ml,p.package,p.terms) p.* from club_private.dot_prices p where (region='Москва' or region like 'Московская область, %') and terms not in ('','витрина, условия не уточнены','ориентир сети') and package not in ('','не указана') and observed between (now() at time zone 'Europe/Moscow')::date-29 and (now() at time zone 'Europe/Moscow')::date and club_private.member() order by p.product,p.region,coalesce(p.shop,p.source),p.ml,p.package,p.terms,p.observed desc)
select product,min(med)::numeric from (select product,ml,package,terms,percentile_cont(.5) within group(order by rub) med from latest group by product,ml,package,terms) m group by product$function$
; revoke all on function public.market_prices() from public,anon;grant execute on function public.market_prices() to authenticated;create index if not exists dot_recent110 on club_private.dot_prices(observed,product);
begin;
create table club_private.live110(code integer references club_private.mp_products(code),shop text,observed date,checked timestamptz,primary key(code,shop));
revoke all on club_private.live110 from public,anon,authenticated;
CREATE OR REPLACE FUNCTION club_private.mp_fetch(n integer)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'extensions'
AS $function$
declare f club_private.mp_products; u text; body text; part text; addr text; city text; zone text; val numeric; d date; total int:=0;
begin
 select * into strict f from club_private.mp_products where code=n for update;
 u:='https://mestopivo.ru/assortment/'||n;
 select content into body from extensions.http_get(u::varchar) where status=200;
 if body is null or f.photo_url is null or position(f.photo_url in body)=0 or club_private.mp_text(substring(body from '<h1 id="product-title">([^<]+)')) is distinct from f.title
 or position('<dd>'||f.strength||'%</dd>' in body)=0 or position('<dd>'||f.volume||' &#x43B;</dd>' in body)=0 and position('<dd>'||f.volume||' л</dd>' in body)=0 then raise exception 'Mismatch';end if;
 delete from club_private.live110 where code=n;
 for part in select split_part(t,'</article>',1) from unnest(string_to_array(body,'<article class="product-shop"')) t where t like ' id="product-shop-%' loop
 addr:=club_private.mp_text(substring(part from '<p>([^<]+)</p>'));
 city:=club_private.mp_text(substring(part from 'class="product-shop__city">([^<]+)</p>'));
 if city='Москва' and addr ~ '^Москва[ ,]' then zone:='Москва';
 elsif city='Московская область' and addr like 'Московская область, %' then
 zone:='Московская область, '||substring(addr from '^Московская область, (?:[^,]*округ[^,]*, )?([^,]+),');
 else continue;end if;
 val:=substring(part from '<strong>([0-9]+) ₽</strong><span>В наличии</span>')::numeric;
 d:=substring(part from '<time datetime="([0-9-]{10})T')::date;
 if zone is not null and val>0 and d between (now() at time zone 'Europe/Moscow')::date-29 and (now() at time zone 'Europe/Moscow')::date then
 insert into club_private.dot_prices(product,source,region,shop,ml,package,rub,terms,observed)
 values(f.product,u,zone,'МестоПиво · '||addr,round(replace(f.volume,',','.')::numeric*1000),f.pack,val,'обычная',d)
 on conflict(product,source,region,ml,package,terms,observed,(coalesce(shop,''))) do update set rub=excluded.rub;
 insert into club_private.live110 values(n,'МестоПиво · '||addr,d,now()) on conflict(code,shop) do update set observed=excluded.observed,checked=now();
 total:=total+1;
 end if;
 end loop;
 update club_private.mp_products set checked=now(),status='ok:'||total where code=n;
 return 'ok:'||total;
 exception when others then update club_private.mp_products set checked=now(),status='error:'||sqlstate where code=n;return sqlerrm;
end$function$
;
create function public.in_stock110(p_product uuid) returns table(store_name text,observed date,source text,checked timestamptz)
language sql stable security definer set search_path='' as $$
select l.shop,l.observed,'https://mestopivo.ru/assortment/'||m.code,l.checked from club_private.live110 l join club_private.mp_products m using(code) where m.product=p_product and m.status like 'ok:%' and l.checked>now()-interval '24 hours' and club_private.member() and auth.uid() is not null
$$;
revoke all on function public.in_stock110(uuid) from public,anon;
grant execute on function public.in_stock110(uuid) to authenticated;
select cron.alter_job(jobid,command:=replace(command,'limit 1','limit 2')) from cron.job where jobname='dot-mestopivo';
commit;
