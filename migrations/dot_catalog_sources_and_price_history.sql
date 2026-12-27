-- Dot imports run only under the database owner. Member RLS still requires created_by=auth.uid().
alter table public.beer_catalog alter column created_by drop not null;
alter table public.beer_catalog add column dot_source text;
alter table public.beer_catalog add constraint catalog_origin check (
 (created_by is not null and dot_source is null) or
 (created_by is null and dot_source is not null and dot_source like 'https://%' and beer_type is not null and beer_type in ('alcoholic','nonalcoholic')));
create unique index catalog_dot_source on public.beer_catalog(dot_source) where dot_source is not null;
create unique index catalog_dot_name on public.beer_catalog(lower(trim(name)),beer_type) where created_by is null;
drop trigger catalog_award_release50 on public.beer_catalog;
create trigger catalog_award_release50 after insert on public.beer_catalog for each row
 when (new.created_by is not null) execute function club_private.award_release50_catalog();
create table club_private.dot_prices (
 product uuid not null references public.beer_catalog(id) on delete cascade,
 source text not null check(source like 'https://%'),
 region text not null, ml integer not null check(ml between 1 and 100000),
 package text not null, terms text not null, rub numeric(10,2) not null check(rub>0),
 observed date not null default current_date,
 primary key(product,source,region,ml,package,terms,observed));
create table club_private.dot_review (
 reason text not null, candidate text not null, source text not null, details text not null,
 first_seen timestamptz not null default now(), resolved_at timestamptz,
 primary key(reason,candidate,source));
alter table club_private.dot_prices enable row level security;
alter table club_private.dot_review enable row level security;
revoke all on club_private.dot_prices,club_private.dot_review from public,anon,authenticated;

