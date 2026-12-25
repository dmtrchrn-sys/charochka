const {PGlite}=require('@electric-sql/pglite');
const fs=require('fs');
(async()=>{const db=new PGlite();
await db.exec(`create role authenticated; create schema auth; create schema club_private;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema public,auth,club_private to authenticated;
create table public.members(id uuid primary key);
create function club_private.member() returns boolean language sql stable security definer set search_path='' as $$ select exists(select from public.members where id=auth.uid()) $$;
create table public.reviews(id uuid primary key,author uuid not null references public.members(id));
create table public.club_events(id uuid primary key, author uuid not null references public.members(id), kind text not null, review_id uuid references public.reviews(id) on delete cascade, note text, beer text, rating numeric, constraint event_fields check ((kind='comment' and review_id is not null and note is not null and beer is null and rating is null) or (kind in ('rating','checkin') and beer is not null and review_id is null and note is null and ((kind='rating')=(rating is not null)))));
alter table public.reviews enable row level security; create policy club_read on public.reviews for select to authenticated using (club_private.member());
alter table public.club_events enable row level security; create policy events_read on public.club_events for select to authenticated using (club_private.member()); create policy events_post on public.club_events for insert to authenticated with check (author=auth.uid() and club_private.member());
create table public.reactions(review_id uuid references public.reviews(id), author uuid default auth.uid() references public.members(id),reaction text,primary key(review_id,author));
alter table public.reactions enable row level security;
create policy insert_reactions on public.reactions for insert to authenticated with check (true);
create policy update_reactions on public.reactions for update to authenticated using (true) with check (true);
grant select on public.reviews,public.club_events to authenticated; grant insert on public.club_events to authenticated; grant select,insert,update,delete on public.reactions to authenticated;
insert into public.members values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into public.reviews values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001');
insert into public.club_events values ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','checkin',null,null,'beer',null),('20000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000002','comment','10000000-0000-0000-0000-000000000001','old',null,null);
alter table public.club_events add column beer_type text;
alter table public.club_events add constraint club_events_check check (beer_type in ('alcoholic','nonalcoholic') and kind in ('rating','checkin')) not valid;`);
await db.exec(fs.readFileSync(require('path').join(__dirname,'../migrations/event_discussions.sql'),'utf8'));
await db.exec(fs.readFileSync(require('path').join(__dirname,'../migrations/favorite_honors.sql'),'utf8'));
await db.exec(`set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002'; insert into public.club_events(id,author,kind,parent_event_id,note) values ('20000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','comment','20000000-0000-0000-0000-000000000001','new'); insert into public.event_reactions(event_id,reaction) values ('20000000-0000-0000-0000-000000000001','угар'); insert into public.reactions(review_id,reaction) values ('10000000-0000-0000-0000-000000000001','угар');`);
let invalid=false;try{await db.exec(`insert into public.club_events(id,author,kind,parent_event_id,note,beer_type) values (gen_random_uuid(),'00000000-0000-0000-0000-000000000002','comment','20000000-0000-0000-0000-000000000001','invalid','alcoholic')`)}catch(e){invalid=true}if(!invalid)throw Error('Comment accepted a beer type');
let denied=false;try{await db.exec(`set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001'; insert into public.event_reactions(event_id,reaction) values ('20000000-0000-0000-0000-000000000001','угар');`)}catch(e){denied=true}
if(!denied)throw Error('Self reaction was accepted');
denied=false;try{await db.exec(`insert into public.reactions(review_id,reaction) values ('10000000-0000-0000-0000-000000000001','угар');`)}catch(e){denied=true}
if(!denied)throw Error('Self review reaction was accepted');
await db.exec(`insert into public.favorite_honors(slot,honor_id) values (1,'reviews-serious-1'),(2,'reviews-fun-1'),(3,'photos-serious-1')`);
denied=false;try{await db.exec(`insert into public.favorite_honors(slot,honor_id) values (4,'invalid-fourth')`)}catch(e){denied=true}if(!denied)throw Error('Fourth favourite accepted');
denied=false;try{await db.exec(`insert into public.favorite_honors(owner,slot,honor_id) values ('00000000-0000-0000-0000-000000000002',1,'forged')`)}catch(e){denied=true}if(!denied)throw Error('Other user favourite accepted');
await db.exec(`set request.jwt.claim.sub='00000000-0000-0000-0000-000000000003'`);const outsider=await db.query('select * from public.event_reactions');if(outsider.rows.length)throw Error('Non-member can read reactions');
denied=false;try{await db.exec(`insert into public.event_reactions(event_id,reaction) values ('20000000-0000-0000-0000-000000000001','угар')`)}catch(e){denied=true}if(!denied)throw Error('Non-member can add reaction');
await db.exec('reset role');const q=await db.query("select count(*)::int as n from public.club_events where kind='comment'");if(q.rows[0].n!==2)throw Error('Comment data changed');
denied=false;try{await db.exec(`update public.club_events set parent_event_id='20000000-0000-0000-0000-000000000002' where id='20000000-0000-0000-0000-000000000003'`)}catch(e){denied=true}if(!denied)throw Error('Thread parent was changed');
await db.exec(`delete from public.club_events where id='20000000-0000-0000-0000-000000000001'`);const cascade=await db.query("select count(*)::int as n from public.event_reactions");if(cascade.rows[0].n!==0)throw Error('Reaction cascade failed');
console.log('Migration applied to isolated fixture; existing and new comments retained; own event reaction denied.'); await db.close();
})().catch(e=>{console.error(e);process.exitCode=1});



