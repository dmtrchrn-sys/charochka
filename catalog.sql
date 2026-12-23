-- Applied as migration beer_catalog_member_entries.
create table public.beer_catalog (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(trim(name)) between 1 and 90),
 brewery text check (char_length(brewery) <= 90),
 country text check (char_length(country) <= 60),
 style text check (char_length(style) <= 60),
 abv numeric check (abv between 0 and 100),
 beer_type text check (beer_type in ('alcoholic','nonalcoholic')),
 barcode text unique check (barcode is null or barcode ~ '^[0-9]{8,14}$'),
 created_by uuid not null default auth.uid() references public.members(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index beer_catalog_name_idx on public.beer_catalog (lower(name));
alter table public.beer_catalog enable row level security;
create policy beer_catalog_member_read on public.beer_catalog for select to authenticated using (exists(select 1 from public.members where id=(select auth.uid())));
create policy beer_catalog_member_insert on public.beer_catalog for insert to authenticated with check (created_by=(select auth.uid()) and exists(select 1 from public.members where id=(select auth.uid())));
create policy beer_catalog_owner_update on public.beer_catalog for update to authenticated using (created_by=(select auth.uid())) with check (created_by=(select auth.uid()));
grant select on public.beer_catalog to authenticated;
grant insert(name,brewery,country,style,abv,beer_type,barcode) on public.beer_catalog to authenticated;
grant update(name,brewery,country,style,abv,beer_type,barcode,updated_at) on public.beer_catalog to authenticated;
-- Applied as migration beer_catalog_user_photos.
alter table public.beer_catalog add column photo text check (photo is null or (octet_length(photo) <= 400000 and left(photo,27) = 'data:image/jpeg;base64,/9j/'));
grant insert(photo), update(photo) on public.beer_catalog to authenticated;
