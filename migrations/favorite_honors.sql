-- Candidate migration: apply only after isolated and integration testing.
begin;
create table public.favorite_honors (
 owner uuid not null default auth.uid() references public.members(id) on delete cascade,
 slot smallint not null check (slot between 1 and 3),
 honor_id text not null check (length(honor_id) between 1 and 100),
 primary key (owner,slot),
 unique (owner,honor_id)
);
alter table public.favorite_honors enable row level security;
grant select, insert, update, delete on public.favorite_honors to authenticated;
create policy favorite_honors_read on public.favorite_honors for select to authenticated using (club_private.member());
create policy favorite_honors_insert on public.favorite_honors for insert to authenticated with check (owner=(select auth.uid()) and club_private.member());
create policy favorite_honors_update on public.favorite_honors for update to authenticated using (owner=(select auth.uid()) and club_private.member()) with check (owner=(select auth.uid()) and club_private.member());
create policy favorite_honors_delete on public.favorite_honors for delete to authenticated using (owner=(select auth.uid()) and club_private.member());
commit;

