alter table club_private.dot_prices add column if not exists shop text;
create or replace function public.dot_offers(p_product uuid)
returns table(store_name text,region text,ml integer,package text,terms text,rub numeric,observed date,source text)
language sql stable security definer set search_path='' as $$
 select coalesce(nullif(trim(p.shop),''),lower(split_part(p.source,'/',3))),p.region,p.ml,p.package,p.terms,p.rub,p.observed,p.source
 from club_private.dot_prices p join public.beer_catalog b on b.id=p.product
 where auth.uid() is not null and club_private.member() and b.beer_type in ('alcoholic','nonalcoholic')
 and p.product=p_product and (p.region='Москва' or p.region ~ '^Московская область, [^[:space:]]')
 and p.observed between (now() at time zone 'Europe/Moscow')::date-29 and (now() at time zone 'Europe/Moscow')::date
 and p.package not in ('','не указана') and p.terms not in ('','витрина, условия не уточнены')
 order by p.observed desc,p.source
$$;
revoke all on function public.dot_offers(uuid) from public,anon;
grant execute on function public.dot_offers(uuid) to authenticated;
