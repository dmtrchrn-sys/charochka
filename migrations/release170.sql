-- Apply transactionally before deploying 1.7.
alter table public.members add column last_seen_at timestamptz;
grant select(last_seen_at) on public.members to authenticated;
create function public.touch_presence170() returns void language sql security definer set search_path='' as $$
 update public.members set last_seen_at=statement_timestamp()
 where id=auth.uid() and (last_seen_at is null or last_seen_at < statement_timestamp()-interval '25 seconds')
$$;
revoke all on function public.touch_presence170() from public,anon;
grant execute on function public.touch_presence170() to authenticated;

-- Roles are read from members, not from client metadata.
create function club_private.moderator170() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.members where id=auth.uid() and admin is true)
$$;
revoke all on function club_private.moderator170() from public,anon;
grant execute on function club_private.moderator170() to authenticated;
create policy moderate_reviews170 on public.reviews for update to authenticated
 using ((select club_private.moderator170())) with check ((select club_private.moderator170()));
create policy remove_reviews170 on public.reviews for delete to authenticated
 using ((select club_private.moderator170()));
create policy moderate_events170 on public.club_events for update to authenticated
 using (kind in ('rating','comment') and (select club_private.moderator170()))
 with check (kind in ('rating','comment') and (select club_private.moderator170()));
create policy remove_events170 on public.club_events for delete to authenticated
 using (kind in ('rating','comment') and (select club_private.moderator170()));

-- Changing a score must not reorder the original feed.
alter table public.reviews add column score_changed_at timestamptz;
alter table public.club_events add column score_changed_at timestamptz;
grant select(score_changed_at) on public.reviews,public.club_events to authenticated;
create function club_private.stamp_score170() returns trigger language plpgsql set search_path='' as $$
begin
 -- UPDATE OF rating also covers restoring the original review score
 -- after a newer, separate rating. Text-only edits omit rating.
 new.score_changed_at:=clock_timestamp();
 return new;
end $$;
revoke all on function club_private.stamp_score170() from public,anon,authenticated;
create trigger stamp_rating170 before update of rating on public.club_events for each row execute function club_private.stamp_score170();
create trigger stamp_review170 before update of rating on public.reviews for each row execute function club_private.stamp_score170();
