alter table club_private.dot_review add column review_id uuid unique not null default gen_random_uuid(),add column accepted boolean,add column decided_by uuid;
create or replace function public.dot_dashboard() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin if not exists(select from public.members where id=auth.uid() and admin) then raise exception 'admin only';end if;
return jsonb_build_object('runs',(select jsonb_agg(t) from (select * from club_private.dot_runs order by started desc limit 14)t),'queue',(select jsonb_agg(q) from (select review_id,reason,candidate,details from club_private.dot_review where resolved_at is null order by first_seen desc limit 50)q));end$$;

create function public.dot_decide(item uuid,approve boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
if not exists(select from public.members where id=auth.uid() and admin) or approve is null then raise exception 'admin only';end if;
update club_private.dot_review set resolved_at=now(),accepted=approve,decided_by=auth.uid() where review_id=item and resolved_at is null;
return found;end$$;
revoke all on function public.dot_decide(uuid,boolean) from public,anon;
grant execute on function public.dot_decide(uuid,boolean) to authenticated;
create table club_private.catalog_snapshots(day date primary key,items jsonb not null);
revoke all on club_private.catalog_snapshots from public,anon,authenticated;
create function club_private.snapshot_catalog() returns void language sql set search_path='' as $$
insert into club_private.catalog_snapshots select current_date,jsonb_agg(b order by b.id) from public.beer_catalog b having count(*)>0 on conflict do nothing;
delete from club_private.catalog_snapshots where day<current_date-13;
$$;
revoke all on function club_private.snapshot_catalog() from public,anon,authenticated;
select club_private.snapshot_catalog();
select cron.schedule('charochka-catalog-snapshot','45 1 * * *','select club_private.snapshot_catalog()');
