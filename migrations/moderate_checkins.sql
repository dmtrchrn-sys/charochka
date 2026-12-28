create policy moderate_checkins on public.club_events for update to authenticated
 using (kind='checkin' and (select club_private.moderator170()))
 with check (kind='checkin' and (select club_private.moderator170()));
create policy remove_checkins on public.club_events for delete to authenticated
 using (kind='checkin' and (select club_private.moderator170()));
