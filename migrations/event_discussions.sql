-- Candidate migration. Do not run until tested against a disposable copy of the schema.
-- Existing review_id references and reactions are retained without rewriting data.
begin;
alter table public.club_events add column parent_event_id uuid references public.club_events(id) on delete cascade;
alter table public.club_events drop constraint event_fields;
alter table public.club_events add constraint event_fields check (
 (kind = 'comment' and ((review_id is not null)::integer + (parent_event_id is not null)::integer = 1) and note is not null and beer is null and rating is null)
 or (kind in ('rating','checkin') and beer is not null and review_id is null and parent_event_id is null and note is null and ((kind = 'rating') = (rating is not null)))
);
create index club_events_parent_event_idx on public.club_events(parent_event_id);
create table public.event_reactions (
 event_id uuid not null references public.club_events(id) on delete cascade,
 author uuid not null default auth.uid() references public.members(id) on delete cascade,
 reaction text not null check (reaction in ('разъеб','угар','согласен','не согласен','клоун','провал')),
 primary key(event_id, author)
);
alter table public.event_reactions enable row level security;
grant select, insert, update, delete on public.event_reactions to authenticated;
create policy event_reactions_read on public.event_reactions for select to authenticated using (club_private.member());
create policy event_reactions_insert on public.event_reactions for insert to authenticated with check (
 author = (select auth.uid()) and club_private.member() and exists (select 1 from public.club_events e where e.id = event_id and e.author <> (select auth.uid()))
);
create policy event_reactions_update on public.event_reactions for update to authenticated using (
 author = (select auth.uid()) and club_private.member()
) with check (
 author = (select auth.uid()) and club_private.member() and exists (select 1 from public.club_events e where e.id = event_id and e.author <> (select auth.uid()))
);
create policy event_reactions_delete on public.event_reactions for delete to authenticated using (author = (select auth.uid()) and club_private.member());
commit;

