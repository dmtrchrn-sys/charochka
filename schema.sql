create schema club_private;
revoke all on schema club_private from public,anon,authenticated;
create table club_private.invites(token uuid primary key default gen_random_uuid(),admin boolean not null);
insert into club_private.invites(admin) values(true),(false);
create table public.members(id uuid primary key references auth.users on delete cascade,nickname text unique not null check(length(nickname) between 2 and 28),admin boolean not null);
create table public.reviews(id uuid primary key default gen_random_uuid(),author uuid not null default auth.uid() references public.members on delete cascade, beer text not null check(length(trim(beer)) between 1 and 90),note text not null check(length(note)<=800),rating numeric not null check(rating between 0 and 10 and rating*2=round(rating*2)),created_at timestamptz default now() not null);
alter table public.members enable row level security;
alter table public.reviews enable row level security;
revoke all on public.members,public.reviews from public,anon,authenticated;
grant select on public.members,public.reviews to authenticated;
grant insert(beer,note,rating) on public.reviews to authenticated;
create function club_private.member() returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.members where id=auth.uid())$$;
create policy club_read on public.members for select to authenticated using (club_private.member());
create policy club_read on public.reviews for select to authenticated using (club_private.member());
create policy club_post on public.reviews for insert to authenticated with check (author=auth.uid() and club_private.member());
create table club_private.registrations(
 id uuid primary key default gen_random_uuid(),
 email text not null, nickname text not null,
 ticket uuid not null references club_private.invites(token) on delete cascade,
 expires timestamptz not null default now()+interval '2 minutes'
);
revoke all on club_private.registrations from public,anon,authenticated;
create function public.prepare_signup(p_ticket uuid,p_email text,p_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare registration_id uuid;
begin
 delete from club_private.registrations where expires<=now();
 insert into club_private.registrations(email,nickname,ticket)
 select p_email,p_name,token from club_private.invites where token=p_ticket
 returning id into registration_id;
 return registration_id;
end;$$;
revoke all on function public.prepare_signup(uuid,text,text) from public,anon,authenticated;
grant execute on function public.prepare_signup(uuid,text,text) to service_role;
create or replace function club_private.join_club() returns trigger language plpgsql security definer set search_path='' as $$
declare role_admin boolean; reg club_private.registrations;
begin
 select * into strict reg from club_private.registrations
 where id=new.id and email=new.email and expires>now();
 select admin into strict role_admin from club_private.invites where token=reg.ticket for update;
 delete from club_private.registrations where id=new.id;
 if role_admin then delete from club_private.invites where token=reg.ticket; end if;
 insert into public.members(id,nickname,admin) values(new.id,reg.nickname,role_admin);
 return new;
end;$$;
create trigger club_registration after insert on auth.users for each row execute function club_private.join_club();
create function public.valid_ticket(ticket uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select from club_private.invites where token=ticket)$$;
revoke all on function public.valid_ticket(uuid) from public,anon,authenticated;
grant execute on function public.valid_ticket(uuid) to service_role;
create function public.invite_link() returns uuid language sql stable security definer set search_path='' as $$select token from club_private.invites where not admin and exists(select from public.members where id=auth.uid() and admin)$$;
revoke all on function public.invite_link() from public,anon;
grant execute on function public.invite_link() to authenticated;
create table public.club_events(
 id uuid primary key default gen_random_uuid(),
 author uuid not null default auth.uid() references public.members on delete cascade,
 created_at timestamptz not null default now(),
 kind text not null check(kind in ('checkin','rating','comment')),
 beer text check(length(trim(beer)) between 1 and 90),
 rating numeric check(rating between 0 and 10 and rating*2=round(rating*2)),
 review_id uuid references public.reviews on delete cascade,
 note text check(length(trim(note)) between 1 and 800),
 constraint event_fields check(
 (kind='comment' and review_id is not null and note is not null and beer is null and rating is null) or
 (kind in ('rating','checkin') and beer is not null and review_id is null and note is null and (kind='rating')=(rating is not null)))
);
create index club_events_time on public.club_events(created_at desc,id);
create index club_events_review on public.club_events(review_id) where review_id is not null;
alter table public.club_events enable row level security;
revoke all on public.club_events from public,anon,authenticated;
grant select, insert(kind,beer,rating,review_id,note) on public.club_events to authenticated;
create policy events_read on public.club_events for select to authenticated using (club_private.member());
create policy events_post on public.club_events for insert to authenticated with check (author=auth.uid() and club_private.member());
alter table public.reviews
 add column country text check(length(country) between 1 and 60),
 add column brewery text check(length(brewery) between 1 and 90),
 add column style text check(length(style) between 1 and 60),
 add column abv numeric(5,2) check(abv between 0 and 100),
 add column volume_ml integer check(volume_ml between 1 and 100000),
 add column price numeric(9,2) check(price>=0),
 add column expectation text check(expectation in ('below','met','above')),
 add column photo text check(octet_length(photo) between 30 and 400000 and left(photo,27)='data:image/jpeg;base64,/9j/'),
 add column has_photo boolean generated always as (photo is not null) stored;
grant insert(country,brewery,style,abv,volume_ml,price,expectation,photo) on public.reviews to authenticated;
create table public.reactions (review_id uuid not null references public.reviews on delete cascade, author uuid not null default auth.uid() references public.members on delete cascade, reaction text not null check(reaction in ('разъеб','угар','согласен','не согласен','клоун','провал')), primary key(review_id,author));
alter table public.reactions enable row level security;
grant select,insert(review_id,reaction),update(reaction),delete on public.reactions to authenticated;
create policy read_reactions on public.reactions for select to authenticated using (club_private.member());
create policy insert_reactions on public.reactions for insert to authenticated with check(author=auth.uid() and club_private.member());
create policy update_reactions on public.reactions for update to authenticated using(author=auth.uid() and club_private.member()) with check(author=auth.uid() and club_private.member());
create policy delete_reactions on public.reactions for delete to authenticated using(author=auth.uid() and club_private.member());
alter table public.members add column avatar text check(avatar in ('🍺','🍻','😎','🦊','🐻','🍺🍺'));
grant update(avatar) on public.members to authenticated;
create policy member_avatar_update on public.members for update to authenticated using(id=auth.uid() and club_private.member()) with check(id=auth.uid() and club_private.member());
alter table public.members add column avatar_photo text check(avatar_photo is null or (octet_length(avatar_photo)<=100000 and left(avatar_photo,27)='data:image/jpeg;base64,/9j/'));
grant update(avatar_photo) on public.members to authenticated;
alter table public.reviews add column beer_type text check(beer_type in ('alcoholic','nonalcoholic'));
alter table public.club_events add column beer_type text check(beer_type in ('alcoholic','nonalcoholic') and kind in ('rating','checkin'));
grant insert(beer_type) on public.reviews,public.club_events to authenticated;
alter table public.club_events add column consumed_volume_ml integer check(consumed_volume_ml between 1 and 100000), add column quantity integer check(quantity between 1 and 1000), add column consumed_at timestamptz, add constraint consumption_details_check check(kind='checkin' or (consumed_volume_ml is null and quantity is null and consumed_at is null));
grant insert(consumed_volume_ml,quantity,consumed_at) on public.club_events to authenticated;
grant update(beer,note,rating,country,brewery,style,abv,volume_ml,price,expectation,photo,beer_type),delete on public.reviews to authenticated;
grant update(beer,note,rating,beer_type,consumed_volume_ml,quantity,consumed_at),delete on public.club_events to authenticated;
create policy reviews_update_own on public.reviews for update to authenticated using(author=auth.uid() and club_private.member()) with check(author=auth.uid() and club_private.member());
create policy reviews_delete_own on public.reviews for delete to authenticated using(author=auth.uid() and club_private.member());
create policy events_update_own on public.club_events for update to authenticated using(author=auth.uid() and club_private.member()) with check(author=auth.uid() and club_private.member());
create policy events_delete_own on public.club_events for delete to authenticated using(author=auth.uid() and club_private.member());
