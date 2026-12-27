alter table public.beer_catalog add column aliases text[] not null default '{}';
alter table public.reviews add column beer_id uuid references public.beer_catalog(id) on delete restrict;
alter table public.club_events add column beer_id uuid references public.beer_catalog(id) on delete restrict;
alter table public.beer_wishlist add column beer_id uuid references public.beer_catalog(id) on delete restrict;
create index reviews_beer_ref on public.reviews(beer_id);
create index events_beer_ref on public.club_events(beer_id);
create index wishes_beer_ref on public.beer_wishlist(beer_id);
create index catalog_normal_name on public.beer_catalog(lower(trim(name)),beer_type);
create function club_private.bind_product() returns trigger language plpgsql security definer set search_path='' as $$
declare label text; begin
 label:=case when tg_table_name='beer_wishlist' then to_jsonb(new)->>'name' else to_jsonb(new)->>'beer' end;
 select case when count(*)=1 then (array_agg(b.id))[1] end into new.beer_id from public.beer_catalog b
 where b.beer_type=new.beer_type and (lower(trim(b.name))=lower(trim(label)) or lower(trim(label))=any(b.aliases));
 return new;end$$;
revoke all on function club_private.bind_product() from public,anon,authenticated;
create trigger beer_binding before insert or update of beer,beer_type,beer_id on public.reviews for each row execute function club_private.bind_product();
create trigger beer_binding before insert or update of beer,beer_type,beer_id on public.club_events for each row execute function club_private.bind_product();
create trigger beer_binding before insert or update of name,beer_type,beer_id on public.beer_wishlist for each row execute function club_private.bind_product();
create table public.beer_stars(owner uuid not null default auth.uid() references public.members(id) on delete cascade, product uuid not null references public.beer_catalog(id) on delete cascade,primary key(owner,product));
alter table public.beer_stars enable row level security;
revoke all on public.beer_stars from public,anon,authenticated;
grant select,insert,delete on public.beer_stars to authenticated;
create policy own_stars on public.beer_stars for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
create function public.honor_metrics() returns table(code text,owners int,total int,done bigint,goal int)
language sql stable security definer set search_path='' as $$
with stats as (select coalesce(sum(consumed_volume_ml::bigint*coalesce(quantity,1)),0)::bigint vol,coalesce(sum(coalesce(quantity,1)),0)::bigint portions from public.club_events where author=auth.uid() and beer_type is distinct from 'other' and kind='checkin')
select d.id::text,(select count(distinct user_id)::int from public.user_achievements where achievement_id=d.id),(select count(*)::int from public.members),
case d.id when 'ach_portions_total' then portions when 'ach_volume_total' then vol when 'ach_002' then (select coalesce(max(char_length(trim(note))),0) from public.reviews where author=auth.uid() and beer_type is distinct from 'other') when 'ach_032' then (select coalesce(max(n),0) from (select count(distinct e.author) n from public.club_events e join public.reviews r on r.id=e.review_id where e.kind='comment' and r.author=auth.uid() and e.author<>r.author and r.beer_type is distinct from 'other' group by r.id) t) end,
case d.id when 'ach_portions_total' then 10 when 'ach_volume_total' then 1000 when 'ach_002' then 501 when 'ach_032' then 3 end
from club_private.achievement_definitions d cross join stats where d.enabled and not d.secret and d.retired_at is null and club_private.member()$$;
create function public.catalog_prices() returns table(product uuid,area text,price numeric) language sql stable security definer set search_path='' as $$
with latest as (select distinct on(p.product,p.region,coalesce(p.shop,p.source),p.ml,p.package,p.terms) p.*,case when region='Москва' then 'Москва' else 'Область' end zone from club_private.dot_prices p where (region='Москва' or region like 'Московская область, %') and package not in ('','не указана') and observed between (now() at time zone 'Europe/Moscow')::date-29 and (now() at time zone 'Europe/Moscow')::date and club_private.member() order by p.product,p.region,coalesce(p.shop,p.source),p.ml,p.package,p.terms,p.observed desc)
select product,zone,min(med)::numeric from (select product,zone,ml,package,terms,percentile_cont(.5) within group(order by rub) med from latest group by product,zone,ml,package,terms) m group by product,zone$$;
create table club_private.dot_runs(started timestamptz primary key default now(),report jsonb not null);
alter table club_private.dot_runs enable row level security;
revoke all on club_private.dot_runs from public,anon,authenticated;
create function club_private.dot_audit() returns void language plpgsql security definer set search_path='' as $$
begin
insert into club_private.dot_review(reason,candidate,source,details)
select 'Возможный дубль',b.name,b.dot_source,'Сравнить с '||a.name from public.beer_catalog a join public.beer_catalog b on a.id<b.id and a.beer_type=b.beer_type and regexp_replace(lower(replace(a.name,'ё','е')),'[^а-яa-z0-9]','','g')=regexp_replace(lower(replace(b.name,'ё','е')),'[^а-яa-z0-9]','','g') where b.dot_source is not null on conflict do nothing;
insert into club_private.dot_runs(report) select jsonb_build_object('total',count(*),'complete',count(*) filter(where abv is not null and brewery is not null and country is not null and style is not null),'priced',(select count(distinct product) from club_private.dot_prices where (region='Москва' or region like 'Московская область, %') and observed>=current_date-29),'pending',(select count(*) from club_private.dot_review where resolved_at is null)) from public.beer_catalog;
end$$;
revoke all on function club_private.dot_audit() from public,anon,authenticated;
create function public.dot_dashboard() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin if not exists(select from public.members where id=auth.uid() and admin) then raise exception 'admin only';end if;
return jsonb_build_object('runs',(select jsonb_agg(t) from (select * from club_private.dot_runs order by started desc limit 14)t),'queue',(select jsonb_agg(q) from (select reason,candidate,details from club_private.dot_review where resolved_at is null order by first_seen desc limit 50)q));end$$;
revoke all on function public.dot_dashboard(),public.catalog_prices(),public.honor_metrics() from public,anon;
grant execute on function public.dot_dashboard(),public.catalog_prices(),public.honor_metrics() to authenticated;
select club_private.dot_audit();

grant select(aliases) on public.beer_catalog to authenticated;
grant select(beer_id) on public.reviews,public.club_events,public.beer_wishlist to authenticated;
create extension if not exists pg_cron;
select cron.schedule('charochka-dot-audit','30 2 * * *','select club_private.dot_audit()');
