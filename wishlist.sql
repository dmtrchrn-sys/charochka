-- Applied as migration beer_wishlist.
create table public.beer_wishlist (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references public.members(id) on delete cascade,
 name text not null check (char_length(trim(name)) between 1 and 90),
 beer_type text check (beer_type in ('alcoholic','nonalcoholic')),
 created_at timestamptz not null default now()
);
create unique index beer_wishlist_unique on public.beer_wishlist(owner,lower(regexp_replace(trim(name),'\s+',' ','g')),coalesce(beer_type,''));
alter table public.beer_wishlist enable row level security;
create policy beer_wishlist_read on public.beer_wishlist for select to authenticated using (owner=(select auth.uid()) and exists(select 1 from public.members where id=(select auth.uid())));
create policy beer_wishlist_insert on public.beer_wishlist for insert to authenticated with check (owner=(select auth.uid()) and exists(select 1 from public.members where id=(select auth.uid())));
create policy beer_wishlist_delete on public.beer_wishlist for delete to authenticated using (owner=(select auth.uid()) and exists(select 1 from public.members where id=(select auth.uid())));
grant select,delete on public.beer_wishlist to authenticated;
grant insert(name,beer_type) on public.beer_wishlist to authenticated;
