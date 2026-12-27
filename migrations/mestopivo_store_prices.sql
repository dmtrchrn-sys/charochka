create table club_private.mp_products(
 code int primary key, product uuid not null references public.beer_catalog on delete cascade,
 title text not null, strength text not null, volume text not null, pack text not null check(pack in ('бутылка','банка')), checked timestamptz,status text);
revoke all on club_private.mp_products from public,anon,authenticated;
create function club_private.mp_text(s text) returns text language sql immutable set search_path='' as $$
select trim(regexp_replace(string_agg(case when m[1] like '&#x%;' then chr(('x'||lpad(substr(m[1],4,length(m[1])-4),8,'0'))::bit(32)::int) else m[1] end,'' order by i),'\s+',' ','g'))
from regexp_matches(s,'(&#x[0-9a-fA-F]{2,6};|.)','g') with ordinality t(m,i)$$;
create function club_private.mp_fetch(n int) returns text language plpgsql set search_path=pg_catalog,extensions as $$
declare f club_private.mp_products; u text; body text; part text; addr text; city text; zone text; val numeric; d date; total int:=0;
begin
 select * into strict f from club_private.mp_products where code=n for update;
 u:='https://mestopivo.ru/assortment/'||n;
 select content into body from extensions.http_get(u::varchar) where status=200;
 if body is null or club_private.mp_text(substring(body from '<h1 id="product-title">([^<]+)')) is distinct from f.title
 or position('<dd>'||f.strength||'%</dd>' in body)=0 or position('<dd>'||f.volume||' &#x43B;</dd>' in body)=0 and position('<dd>'||f.volume||' л</dd>' in body)=0 then raise exception 'Mismatch';end if;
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
 total:=total+1;
 end if;
 end loop;
 update club_private.mp_products set checked=now(),status='ok:'||total where code=n;
 return 'ok:'||total;
 exception when others then update club_private.mp_products set checked=now(),status='error:'||sqlstate where code=n;return sqlerrm;
end$$;
revoke execute on function club_private.mp_text(text),club_private.mp_fetch(int) from public,anon,authenticated;
select cron.schedule('dot-mestopivo','*/3 * * * *',$job$select club_private.mp_fetch(code) from club_private.mp_products where checked is null or checked<now()-interval '12 hours' order by checked nulls first,code limit 1$job$);
insert into club_private.mp_products(code,product,title,strength,volume,pack) select m.code,b.id,m.title,m.strength,m.volume,m.pack from (values (2273,'Blanche de Namur','Blanche de Namur','4,5','0,75','бутылка'),
(2488,'Budweiser Budvar','Budweiser Budvar original lager','5','0,5','банка'),
(2489,'Budweiser Budvar','Budweiser Budvar original lager','5','0,5','бутылка'),
(2755,'Chimay Blue Cap','CHIMAY Blue Cap','9','0,33','бутылка'),
(2756,'Chimay Cinq Cents Triple','CHIMAY Cinq Cents','8','0,75','бутылка'),
(2758,'Chimay Grand Reserve Blue','CHIMAY Grand Reserve','9','0,75','бутылка'),
(2760,'Chimay Red Cap','CHIMAY Red Cap','7','0,33','бутылка'),
(2761,'Chimay Triple','CHIMAY Tripl','8','0,33','бутылка'),
(2827,'Corsendonk Blanche','Corsendonk Blanche','4,3','0,75','бутылка'),
(4965,'Schneider Weisse, TAP 04 Meine Festweisse','Schneider Weisse Tap 4 Meine Festweisse','6,2','0,5','бутылка'),
(4966,'Schneider Weisse, TAP 5 Mein Hopfenweisse','Schneider Weisse Tap 5 Meine Hopfenweisse','8,2','0,5','бутылка'),
(4968,'Schneider Weisse, TAP 7 Mein Original','Schneider Weisse Tap 7 Mein Original','5,4','0,5','бутылка'),
(820,'Budweiser Budvar','Budweiser Budvar original lager','5','0,33','бутылка')) m(code,name,title,strength,volume,pack) join public.beer_catalog b on b.name=m.name and b.created_by is null and b.abv=replace(m.strength,',','.')::numeric;
