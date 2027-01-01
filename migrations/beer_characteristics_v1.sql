-- Additive characteristics schema. Does not alter catalog, reviews or events.
create table public.beer_characteristics (
 beer_id uuid primary key references public.beer_catalog(id) on delete cascade,
 schema_version smallint not null default 1 check(schema_version=1),
 style_family text check(style_family in ('lager','pale_ale','ipa','wheat','stout_porter','sour','belgian','strong_ale','other_beer')),
 style_subtype text,
 check(style_subtype is null or (style_family is not null and (style_family,style_subtype) in (
('ipa','american_ipa'),
('ipa','cold_ipa'),
('ipa','dipa'),
('ipa','double_black_ipa'),
('ipa','double_neipa'),
('ipa','fruited_ipa'),
('ipa','milkshake_ipa'),
('ipa','neipa'),
('ipa','nz_ipa'),
('ipa','session_ipa'),
('ipa','triple_ipa'),
('ipa','wheat_ipa'),
('ipa','belgian_ipa'),
('lager','doppelbock'),
('lager','amber_lager'),
('lager','american_lager'),
('lager','czech_pale'),
('lager','dark_lager'),
('lager','dortmunder'),
('lager','fruited_lager'),
('lager','helles'),
('lager','ipl'),
('lager','japanese_rice'),
('lager','mexican_lager'),
('lager','pale_lager'),
('lager','smoked_lager'),
('lager','strong_lager'),
('lager','czech_pilsner'),
('lager','german_pilsner'),
('lager','nz_pilsner'),
('lager','pilsner'),
('lager','bock'),
('lager','euro_pale'),
('lager','euro_dark'),
('lager','kellerbier'),
('lager','maibock'),
('lager','marzen'),
('lager','munich_dark'),
('lager','schwarzbier'),
('sour','berliner_weisse'),
('sour','oud_bruin'),
('sour','fruited_sour'),
('sour','fruited_berliner'),
('sour','fruited_gose'),
('sour','gose'),
('sour','smoothie_sour'),
('sour','tomato_sour'),
('sour','gueuze'),
('sour','fruit_lambic'),
('sour','flanders_red'),
('sour','kriek'),
('sour','lambic'),
('sour','black_gose'),
('wheat','hefeweizen'),
('wheat','weissbier'),
('wheat','witbier'),
('wheat','hopfenweisse'),
('wheat','kristallweizen'),
('wheat','weizenbock'),
('wheat','dunkelweizen'),
('stout_porter','porter'),
('stout_porter','american_porter'),
('stout_porter','baltic_porter'),
('stout_porter','imperial_porter'),
('stout_porter','imperial_baltic'),
('stout_porter','coffee_stout'),
('stout_porter','english_stout'),
('stout_porter','imperial_stout'),
('stout_porter','imperial_milk'),
('stout_porter','imperial_pastry'),
('stout_porter','irish_dry'),
('stout_porter','milk_stout'),
('stout_porter','oatmeal_stout'),
('stout_porter','stout'),
('stout_porter','russian_imperial'),
('stout_porter','white_stout'),
('stout_porter','english_porter'),
('stout_porter','export_stout'),
('pale_ale','bitter'),
('pale_ale','esb'),
('pale_ale','golden_ale'),
('pale_ale','nepa'),
('pale_ale','apa'),
('pale_ale','belgian_pale'),
('pale_ale','fruit_pale'),
('pale_ale','english_pale'),
('strong_ale','english_strong'),
('belgian','belgian_dark'),
('belgian','dubbel'),
('belgian','quad'),
('belgian','tripel'),
('belgian','belgian_strong_pale'),
('belgian','belgian_strong_dark'),
('other_beer','brett'),
('other_beer','chilli'),
('other_beer','sahti'),
('other_beer','fruit_beer'),
('other_beer','grape_ale'),
('other_beer','kolsch'),
('other_beer','pumpkin'),
('other_beer','spiced'),
('other_beer','wild_ale'),
('other_beer','radler'),
('other_beer','rye_ale'),
('other_beer','fruit_ale'),
('other_beer','rye_beer'),
('lager','vienna')))),
 color text check(color in ('pale','amber','dark','other')),
 fermentation text check(fermentation in ('bottom','top','mixed','spontaneous')),
 filtration text check(filtration in ('filtered','unfiltered')),
 pasteurization text check(pasteurization in ('pasteurized','unpasteurized')),
 flavor_tags text[] not null default '{}' check(array_ndims(flavor_tags) is null or (array_ndims(flavor_tags)=1 and flavor_tags <@ array['malty','grainy','hoppy','herbal','citrus','tropical','fruity','berry','caramel','roasted','coffee_chocolate','spicy','yeasty','sour','sweet','bitter','dry','creamy'])),
 sensory jsonb not null default '{}' check(jsonb_typeof(sensory)='object'),
 ibu numeric check(ibu>=0 and ibu<'Infinity'::numeric),
 original_gravity_sg numeric check(original_gravity_sg between 1 and 2),
 original_extract_plato numeric check(original_extract_plato between 0 and 100),
 ebc numeric check(ebc>=0 and ebc<'Infinity'::numeric),
 srm numeric check(srm>=0 and srm<'Infinity'::numeric),
 ingredients text,
 short_brewery text check(length(trim(short_brewery)) between 1 and 96),
 source text check(source in ('producer','label')),
 checked_at timestamptz,
 derived_fields text[] not null default '{}',
 field_evidence jsonb not null default '{}' check(jsonb_typeof(field_evidence)='object'),
 updated_at timestamptz not null default now()
);
alter table public.beer_characteristics enable row level security;
revoke all on public.beer_characteristics from public,anon,authenticated;
grant select(beer_id,schema_version,style_family,style_subtype,color,fermentation,filtration,pasteurization,flavor_tags,sensory,ibu,original_gravity_sg,original_extract_plato,ebc,srm,ingredients,short_brewery,source,checked_at,derived_fields,updated_at) on public.beer_characteristics to authenticated;
grant select,insert,update on public.beer_characteristics to service_role;
create policy club_read on public.beer_characteristics for select to authenticated
 using(exists(select 1 from public.beer_catalog c where c.id=beer_id));
-- Only curated values go into this table. No unverified proposal can be published.
create function club_private.validate_beer_characteristics() returns trigger
 language plpgsql set search_path='' as $$
declare k text; ev jsonb; item jsonb;
begin
 if cardinality(new.flavor_tags)<>(select count(distinct t) from unnest(new.flavor_tags) t) then raise exception 'duplicate tag'; end if;
 for k,item in select * from jsonb_each(new.sensory) loop
  if k not in ('bitterness','sweetness','acidity','body') or item not in ('1'::jsonb,'2'::jsonb,'3'::jsonb) then raise exception 'invalid axis'; end if;
 end loop;
 for k in select jsonb_object_keys(new.field_evidence) loop
  if k not in ('style_family','style_subtype','color','fermentation','filtration','pasteurization','flavor_tags','sensory','ibu','original_gravity_sg','original_extract_plato','ebc','srm','ingredients','short_brewery') then raise exception 'unknown field'; end if;
 end loop;
 for k,item in select * from jsonb_each(jsonb_strip_nulls(to_jsonb(new))-array['beer_id','schema_version','updated_at','field_evidence','source','checked_at','derived_fields']) loop
  if item in ('[]'::jsonb,'{}'::jsonb) then continue; end if;
  ev:=new.field_evidence->k;
  if coalesce(ev->>'status','') not in ('verified','derived') or nullif(ev->>'checked_at','') is null
     or not isfinite((ev->>'checked_at')::timestamptz) or coalesce(nullif(trim(ev->>'method'),''),nullif(trim(ev->>'source_url'),'')) is null
  then raise exception 'missing evidence for %',k; end if;
  if ev->>'status'='derived' and (k not in ('style_family','style_subtype','color','filtration','pasteurization') or nullif(ev->>'dictionary_version','') is null)
  then raise exception 'cannot derive %',k; end if;
 end loop;
 -- Expose only the latest verified citation shortcut. URLs stay private.
 new.derived_fields:=array(select key from jsonb_each(new.field_evidence) where value->>'status'='derived' order by key);
 new.source:=null;
 new.checked_at:=null;
 for k,ev in select * from jsonb_each(new.field_evidence) loop
  if ev->>'status'='verified' and ev->>'method' in ('producer','label')
     and (to_jsonb(new)->k) not in ('null'::jsonb,'[]'::jsonb,'{}'::jsonb)
     and (new.checked_at is null or (ev->>'checked_at')::timestamptz>new.checked_at) then
   new.source:=ev->>'method';
   new.checked_at:=(ev->>'checked_at')::timestamptz;
  end if;
 end loop;
 new.updated_at:=clock_timestamp();
 return new;
end $$;
revoke all on function club_private.validate_beer_characteristics() from public,anon,authenticated;
create trigger validate_characteristics before insert or update on public.beer_characteristics for each row execute function club_private.validate_beer_characteristics();

-- Curator-only audit history. The normal club role has no grants.
create table club_private.beer_characteristics_history (
 id bigint generated always as identity primary key,
 beer_id uuid not null,
 prior jsonb not null,
 recorded_at timestamptz not null default now()
);
revoke all on club_private.beer_characteristics_history from public,anon,authenticated;
create function club_private.log_beer_characteristics() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 insert into club_private.beer_characteristics_history(beer_id,prior) values(old.beer_id,to_jsonb(old));
 return null;
end $$;
revoke all on function club_private.log_beer_characteristics() from public,anon,authenticated;
create trigger history_characteristics after update or delete on public.beer_characteristics for each row execute function club_private.log_beer_characteristics();
