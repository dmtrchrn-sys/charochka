-- Independent private preference votes; club members only see aggregate results.
create table public.beer_swipes (
 owner uuid not null references public.members(id) on delete cascade,
 beer_id uuid not null references public.beer_catalog(id) on delete cascade,
 liked boolean not null,
 voted_at timestamptz not null default now(),
 primary key (owner,beer_id)
);
create index beer_swipes_beer_id_idx on public.beer_swipes(beer_id);
alter table public.beer_swipes enable row level security;
revoke all on table public.beer_swipes from public,anon,authenticated;
grant select,insert,update,delete on public.beer_swipes to authenticated;

create policy beer_swipes_read on public.beer_swipes for select to authenticated
 using (owner=(select auth.uid()) and (select club_private.member()));
create policy beer_swipes_insert on public.beer_swipes for insert to authenticated
 with check (owner=(select auth.uid()) and (select club_private.member())
 and exists(select 1 from public.beer_catalog b where b.id=beer_id and b.beer_type in ('alcoholic','nonalcoholic') and b.dot_parent is null));
create policy beer_swipes_update on public.beer_swipes for update to authenticated
 using (owner=(select auth.uid()) and (select club_private.member()))
 with check (owner=(select auth.uid()) and (select club_private.member())
 and exists(select 1 from public.beer_catalog b where b.id=beer_id and b.beer_type in ('alcoholic','nonalcoholic') and b.dot_parent is null));
create policy beer_swipes_delete on public.beer_swipes for delete to authenticated
 using (owner=(select auth.uid()) and (select club_private.member()));

-- A dedicated non-exposed schema, rather than granting access to existing private club functions.
create schema tinder_private;
revoke all on schema tinder_private from public,anon,authenticated;
grant usage on schema tinder_private to authenticated;

create function tinder_private.stamp_vote() returns trigger language plpgsql
 set search_path='' as $$
begin
 new.voted_at=now();
 return new;
end
$$;
revoke all on function tinder_private.stamp_vote() from public,anon,authenticated;
create trigger beer_swipes_stamp before insert or update on public.beer_swipes
 for each row execute function tinder_private.stamp_vote();

create function tinder_private.swipe_totals()
 returns table(beer_id uuid,likes bigint,dislikes bigint)
 language sql stable security definer set search_path='' as $$
 with recursive walk as (
  select s.owner,s.beer_id as original_id,s.beer_id as root,s.liked,s.voted_at,b.beer_type,array[s.beer_id] as path
  from public.beer_swipes s join public.beer_catalog b on b.id=s.beer_id
  where (select auth.uid()) is not null and (select club_private.member())
    and b.beer_type in ('alcoholic','nonalcoholic')
  union all
  select w.owner,w.original_id,b.dot_parent,w.liked,w.voted_at,w.beer_type,w.path||b.dot_parent
  from walk w join public.beer_catalog b on b.id=w.root and b.beer_type=w.beer_type
  where b.dot_parent is not null and not(b.dot_parent=any(w.path)) and cardinality(w.path)<32
 ), latest as (
  select distinct on(w.owner,w.root) w.root,w.liked
  from walk w join public.beer_catalog b on b.id=w.root and b.beer_type=w.beer_type
  where b.dot_parent is null
  order by w.owner,w.root,w.voted_at desc,w.original_id desc
 )
 select root,count(*) filter(where liked),count(*) filter(where not liked)
 from latest group by root order by root
$$;
revoke all on function tinder_private.swipe_totals() from public,anon,authenticated;
grant execute on function tinder_private.swipe_totals() to authenticated;

-- The Data API callable wrapper is security invoker; the private helper has a membership check
-- and returns only anonymous counts, not member IDs or timestamps.
create function public.beer_tinder_totals()
 returns table(beer_id uuid,likes bigint,dislikes bigint)
 language sql stable security invoker set search_path='' as $$
 select * from tinder_private.swipe_totals()
$$;
revoke all on function public.beer_tinder_totals() from public,anon,authenticated;
grant execute on function public.beer_tinder_totals() to authenticated;
