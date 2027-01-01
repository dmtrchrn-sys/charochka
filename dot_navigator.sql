-- Read-only shortlist. Run with the existing authorized Dot connection only.
with rated as (
 select beer_id from public.reviews where rating is not null
 union all select beer_id from public.club_events where rating is not null
), popularity as (
 select beer_id,count(*) as n from rated group by beer_id
), pool as (
 select b.id,b.name,b.brewery,b.country,b.beer_type,b.style,b.abv,
 coalesce(p.n,0) as weight, c.sensory->>'bitterness' is null as needs_bitterness,
 coalesce(cardinality(c.flavor_tags),0)=0 as needs_tags,
 case when b.beer_type='nonalcoholic' then 'Б/А'
 when c.style_family='ipa' then 'IPA'
 when c.style_family='sour' then 'Сауры'
 when c.style_family='stout_porter' then 'Стауты и портеры'
 when c.style_family in ('lager','wheat') then 'Лагеры и пшеничное'
 else 'Прочие' end as segment
 from public.beer_catalog b left join public.beer_characteristics c on c.beer_id=b.id
 left join popularity p on p.beer_id=b.id
 where b.dot_parent is null and b.created_by is null and b.beer_type in ('alcoholic','nonalcoholic')
 and replace(lower(b.name),'ё','е') not like '%черный русский%'
 and (coalesce(cardinality(c.flavor_tags),0)=0 or c.sensory->>'bitterness' is null)
), ranked as (
 select *,row_number() over(partition by segment order by needs_tags desc,weight desc,
 md5(id::text||(now() at time zone 'Europe/Moscow')::date::text)) as priority from pool
)
select id,name,brewery,country,beer_type,style,abv,segment,needs_bitterness,needs_tags
from ranked order by priority,weight desc,id limit 20
