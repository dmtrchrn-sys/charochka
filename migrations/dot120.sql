alter table public.beer_catalog add column dot_parent uuid references public.beer_catalog(id) check(dot_parent<>id);
grant select(dot_parent) on public.beer_catalog to authenticated;
create function public.dot_link120(keep_id uuid, duplicate_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from public.members where id=auth.uid() and admin) then raise exception 'admin only'; end if;
 perform pg_advisory_xact_lock(120734);
 update public.beer_catalog d set dot_parent=k.id from public.beer_catalog k
 where d.id=duplicate_id and k.id=keep_id and k.id<>d.id and k.dot_parent is null and d.dot_parent is null and k.beer_type=d.beer_type and d.beer_type<>'other'
 and not exists(select from public.beer_catalog c where c.dot_parent=d.id);
 return found;
end$$;
revoke all on function public.dot_link120(uuid,uuid) from public,anon;
grant execute on function public.dot_link120(uuid,uuid) to authenticated;