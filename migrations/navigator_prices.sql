create function public.navigator_prices(ids uuid[]) returns jsonb language sql stable security invoker set search_path='' as $$
select coalesce(jsonb_object_agg(id,offers),'{}'::jsonb) from (
 select id,jsonb_agg(to_jsonb(o)-'source') offers from unnest(ids[1:300]) id cross join lateral public.dot_offers(id) o where o.terms='обычная' group by id
) s
$$;
revoke all on function public.navigator_prices(uuid[]) from public,anon;
grant execute on function public.navigator_prices(uuid[]) to authenticated;
