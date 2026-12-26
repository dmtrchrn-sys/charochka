alter table public.reviews drop constraint reviews_beer_type_check, add constraint reviews_beer_type_check check (beer_type is null or (beer_type in ('alcoholic','nonalcoholic','other')));
alter table public.beer_catalog drop constraint beer_catalog_beer_type_check, add constraint beer_catalog_beer_type_check check (beer_type is null or (beer_type in ('alcoholic','nonalcoholic','other')));
alter table public.beer_wishlist drop constraint beer_wishlist_beer_type_check, add constraint beer_wishlist_beer_type_check check (beer_type is null or (beer_type in ('alcoholic','nonalcoholic','other')));
alter table public.club_events drop constraint club_events_check, add constraint club_events_check check (beer_type is null or (kind in ('rating','checkin') and beer_type in ('alcoholic','nonalcoholic','other')));
alter table public.club_events add column drink_type text, add constraint event_drink_type check (beer_type is distinct from 'other' or coalesce(length(trim(drink_type)),0) between 1 and 60);
alter table public.reviews add constraint review_drink_type check (beer_type is distinct from 'other' or coalesce(length(trim(style)),0) between 1 and 60);
alter table public.beer_catalog add constraint catalog_drink_type check (beer_type is distinct from 'other' or coalesce(length(trim(style)),0) between 1 and 60);
CREATE OR REPLACE FUNCTION club_private.award_consumption_achievements()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare known_ml bigint; portions bigint;
begin
 if new.beer_type='other' then return new; end if;
 if new.kind<>'checkin' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 select coalesce(sum(e.consumed_volume_ml::bigint*coalesce(e.quantity,1)),0),coalesce(sum(coalesce(e.quantity,1)),0)
 into known_ml,portions from public.club_events e
 where e.beer_type is distinct from 'other' and e.author=new.author and e.kind='checkin' and e.created_at<=new.created_at;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('event_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
  and ((d.id='ach_volume_total' and known_ml>=1000) or (d.id='ach_portions_total' and portions>=10))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_discussion_achievements()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare recipient uuid; reward text; participant_count bigint;
begin
 if new.kind<>'comment' then return new; end if;
 if new.parent_event_id is not null then
  if exists(select 1 from public.club_events p where p.id=new.parent_event_id and p.kind='comment' and p.author<>new.author) then
   recipient:=new.author; reward:='ach_031';
  end if;
 elsif new.review_id is not null then
  select r.author into recipient from public.reviews r where r.beer_type is distinct from 'other' and r.id=new.review_id;
  if recipient is not null then
   perform pg_advisory_xact_lock(hashtextextended(recipient::text,971));
   select count(distinct c.author) into participant_count from public.club_events c
    where c.kind='comment' and c.review_id=new.review_id and c.author<>recipient;
   if participant_count>=3 then reward:='ach_032'; end if;
  end if;
 end if;
 if recipient is null or reward is null then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(recipient::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select recipient,d.id,new.created_at,d.rule_version,jsonb_build_object('event_id',new.id)
 from club_private.achievement_definitions d
 where d.id=reward and d.enabled and d.retired_at is null and d.effective_at<=new.created_at
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_rating_achievements()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare previous_count bigint; previous_median numeric;
begin
 if new.beer_type='other' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 select count(*),percentile_cont(0.5) within group (order by x.rating::double precision)::numeric
 into previous_count,previous_median
 from (
  select r.rating from public.reviews r where r.beer_type is distinct from 'other' and r.author=new.author and r.created_at<new.created_at
  union all
  select e.rating from public.club_events e where e.beer_type is distinct from 'other' and e.author=new.author and e.kind='rating' and e.rating is not null and e.created_at<new.created_at
 ) x;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('source',tg_table_name,'record_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
   and (d.id='ach_017' or (d.id='ach_018' and new.rating=0) or (d.id='ach_024' and mod(new.rating,1)=0.5)
        or (d.id='ach_023' and previous_count>=5 and new.rating=previous_median))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_rating_relations()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare found_equal boolean; found_gap boolean;
begin
 if new.beer_type='other' then return new; end if;
 if new.beer is null or new.rating is null then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 select coalesce(bool_or(other.rating=new.rating),false),coalesce(bool_or(abs(other.rating-new.rating)>=6),false)
 into found_equal,found_gap
 from (
  select distinct on (x.author) x.rating
  from (
   select r.id,r.author,r.rating,r.created_at from public.reviews r
    where r.author<>new.author and r.created_at<new.created_at and r.rating is not null
     and r.beer_type is not distinct from new.beer_type
     and lower(regexp_replace(btrim(r.beer),'\s+',' ','g'))=lower(regexp_replace(btrim(new.beer),'\s+',' ','g'))
   union all
   select e.id,e.author,e.rating,e.created_at from public.club_events e
    where e.kind='rating' and e.author<>new.author and e.created_at<new.created_at and e.rating is not null
     and e.beer_type is not distinct from new.beer_type
     and lower(regexp_replace(btrim(e.beer),'\s+',' ','g'))=lower(regexp_replace(btrim(new.beer),'\s+',' ','g'))
  ) x order by x.author,x.created_at desc,x.id desc
 ) other;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('source',tg_table_name,'record_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
  and ((d.id='ach_019' and found_equal) or (d.id='ach_020' and found_gap))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_reaction_achievements()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare recipient uuid; award_id text;
begin
 if tg_table_name='reactions' then
  select r.author into recipient from public.reviews r where r.beer_type is distinct from 'other' and r.id=new.review_id;
 else
  select e.author into recipient from public.club_events e where e.beer_type is distinct from 'other' and e.id=new.event_id;
 end if;
 if recipient is null or recipient=new.author then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(recipient::text,971));
 award_id:=case new.reaction when 'согласен' then 'ach_025' when 'угар' then 'ach_026' when 'разъеб' then 'ach_027' when 'клоун' then 'ach_028' when 'не согласен' then 'ach_029' when 'провал' then 'ach_030' end;
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select recipient,d.id,now(),d.rule_version,jsonb_build_object('source',tg_table_name,'reactor',new.author)
 from club_private.achievement_definitions d where d.id=award_id and d.enabled and d.retired_at is null and d.effective_at<=now()
 on conflict (user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_release50_catalog()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.beer_type='other' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.created_by::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.created_by,d.id,new.created_at,d.rule_version,jsonb_build_object('catalog_id',new.id)
 from club_private.achievement_definitions d
 where d.id='ach_catalog_first' and d.enabled and d.retired_at is null and d.effective_at<=new.created_at
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_release50_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.beer_type='other' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('event_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at and
  ((d.id='ach_checkin_first' and new.kind='checkin') or (d.id='ach_rating_ten' and new.kind='rating' and new.rating=10))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_release50_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.beer_type='other' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('review_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at and (
  (d.id='ach_expect_above' and new.expectation='above') or
  (d.id='ach_expect_below' and new.expectation='below') or
  (d.id='ach_review_details' and length(btrim(coalesce(new.country,'')))>0 and length(btrim(coalesce(new.brewery,'')))>0 and length(btrim(coalesce(new.style,'')))>0) or
  (d.id='ach_rating_ten' and new.rating=10))
 on conflict(user_id,achievement_id) do nothing;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION club_private.award_review_achievements()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.beer_type='other' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author::text,971));
 insert into public.user_achievements(user_id,achievement_id,earned_at,rule_version,evidence)
 select new.author,d.id,new.created_at,d.rule_version,jsonb_build_object('review_id',new.id)
 from club_private.achievement_definitions d
 where d.enabled and d.retired_at is null and d.effective_at<=new.created_at
 and (d.id='ach_001' or (d.id='ach_002' and char_length(new.note)>500)
 or (d.review_field='style' and lower(regexp_replace(btrim(new.style),'\s+',' ','g'))=lower(regexp_replace(btrim(d.review_value),'\s+',' ','g')))
 or (d.review_field='country' and lower(regexp_replace(btrim(new.country),'\s+',' ','g'))=lower(regexp_replace(btrim(d.review_value),'\s+',' ','g'))))
 on conflict (user_id,achievement_id) do nothing;
 return new;
end $function$
;
grant insert (drink_type) on public.club_events to authenticated;
