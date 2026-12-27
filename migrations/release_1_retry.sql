create table club_private.release_1_catalog as select * from public.beer_catalog;
revoke all on table club_private.release_1_catalog from public,anon,authenticated;
alter table public.reviews add column client_request uuid, add constraint reviews_request_once unique(author,client_request);
alter table public.club_events add column client_request uuid, add constraint events_request_once unique(author,client_request);
grant insert(client_request) on public.reviews,public.club_events to authenticated;
create function public.submission_saved(token uuid,is_review boolean) returns boolean language sql stable security definer set search_path='' as $$
select case when is_review then exists(select from public.reviews where author=auth.uid() and client_request=token)
else exists(select from public.club_events where author=auth.uid() and client_request=token) end
$$;
revoke all on function public.submission_saved(uuid,boolean) from public,anon;
grant execute on function public.submission_saved(uuid,boolean) to authenticated;
