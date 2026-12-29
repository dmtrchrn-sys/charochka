const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{const db=new PGlite()
try{await db.exec(`create role anon;create role authenticated;create schema auth;create schema club_private;
create function auth.uid() returns uuid language sql stable as $$select '11111111-1111-1111-1111-111111111111'::uuid$$;
create function club_private.member() returns boolean language sql as $$select true$$;
create table club_private.achievement_definitions(id text primary key,name text,description text,category text,tone text,icon_key text,enabled bool default true,retired_at timestamptz,rule_version int default 1);
insert into club_private.achievement_definitions(id) values ('ach_001'),('ach_002'),('ach_017'),('ach_024'),('ach_025'),('ach_026'),('ach_027'),('ach_028'),('ach_029'),('ach_030'),('ach_103'),('ach_105'),('ach_101'),('ach_018'),('ach_102'),('ach_104'),('ach_106'),('ach_checkin_first'),('ach_019'),('ach_020'),('ach_031'),('ach_032'),('ach_volume_total'),('ach_portions_total'),('ach_expect_above'),('ach_expect_below'),('ach_review_details'),('ach_rating_ten'),('ach_catalog_first'),('ach_049'),('ach_by'),('ach_067'),('ach_five'),('ach_legend'),('ach_short'),('ach_second'),('ach_change'),('ach_driver'),('ach_ring'),('ach_wish'),('ach_wish5'),('ach_reply'),('ach_style'),('ach_mpk'),('ach_importer'),('ach_boch'),('ach_pines'),('ach_baltika'),('ach_tomsk'),('ach_cheap');
create table club_private.wish_tasted136(owner uuid,drink text,primary key(owner,drink));
create table public.beer_wishlist(owner uuid,beer_type text,created_at timestamptz,name text,beer_id uuid);
create table public.beer_catalog(id uuid,name text,brewery text,country text,style text,abv text,beer_type text,barcode text,created_by uuid,created_at timestamptz,updated_at timestamptz,photo text,dot_source text,aliases text,abv_ceiling text,dot_parent uuid);
create table public.club_events(id uuid,author uuid,created_at timestamptz,kind text,beer text,rating numeric,review_id uuid,note text,beer_type text,consumed_volume_ml int,quantity int,consumed_at timestamptz,parent_event_id uuid,drink_type text,beer_id uuid,client_request text,score_changed_at timestamptz);
create table public.event_reactions(event_id uuid,author uuid,reaction text);
create table public.favorite_honors(owner uuid,slot int,honor_id text);
create table public.members(id uuid,nickname text,admin text,avatar text,avatar_photo text,last_seen_at timestamptz);
create table public.reactions(review_id uuid,author uuid,reaction text);
create table public.reviews(id uuid,author uuid,beer text,note text,rating numeric,created_at timestamptz,country text,brewery text,style text,abv text,volume_ml text,price numeric,expectation text,photo text,has_photo text,beer_type text,beer_id uuid,client_request text,score_changed_at timestamptz);
create table public.user_achievements(user_id uuid,achievement_id text,earned_at timestamptz,seen_at timestamptz,rule_version int,evidence jsonb,primary key(user_id,achievement_id));
CREATE OR REPLACE FUNCTION club_private.drink136(p_id uuid, p_name text, p_type text)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select coalesce((select coalesce(dot_parent,id)::text from public.beer_catalog where id=p_id),lower(regexp_replace(trim(p_name),'\\s+',' ','g'))||'|'||p_type)
$function$
;
CREATE OR REPLACE FUNCTION club_private.brewery137(label text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select case replace(lower(trim(label)),'ё','е')
when 'томское пиво' then 'ach_tomsk'
when 'оао томское пиво' then 'ach_tomsk'
when 'балтика' then 'ach_baltika'
when 'ооо пивоваренная компания балтика' then 'ach_baltika'
when 'ооо пк балтика' then 'ach_baltika'
when 'московская пивоваренная компания' then 'ach_mpk'
when 'напитки вместе' then 'ach_importer'
when 'пивоварни бочкарев' then 'ach_boch'
when 'пивоварки бочкарев' then 'ach_boch'
when 'трехсосенский' then 'ach_pines' end
$function$
;
insert into public.members(id,nickname) values(auth.uid(),'tester');
insert into public.user_achievements(user_id,achievement_id) values(auth.uid(),'ach_five');
insert into public.favorite_honors(owner,slot,honor_id) values(auth.uid(),1,'ach_five');`)
await db.exec(fs.readFileSync('migrations/honors180f.sql','utf8'))
const rows=async q=>(await db.query(q)).rows
assert.equal((await rows('select * from public.favorite_honors')).length,0)
assert.equal((await rows('select * from public.user_achievements')).length,0)
const progress=async()=>await rows('select * from public.honor_metrics()')
assert.equal((await progress()).length,60);assert.ok((await progress()).every(x=>x.goal>0))
await db.exec(`insert into public.club_events(id,author,kind,beer,beer_type,created_at,quantity,consumed_volume_ml)
select gen_random_uuid(),auth.uid(),'checkin','one'||i,'nonalcoholic',now()-i*interval '1 day',1,330 from generate_series(1,7) i;
insert into public.club_events(id,author,kind,beer,beer_type,created_at) values(gen_random_uuid(),auth.uid(),'checkin','cider','other',now());
insert into public.reviews(id,author,beer,beer_type,note,rating,created_at) values(gen_random_uuid(),auth.uid(),'one1','nonalcoholic',repeat('x',180),8,now());`)
const p=await progress()
for(let [id,n] of [['meter1',7],['meter10',5],['driver',7],['meter9',1],['001',1],['067',7]])assert.equal(Number(p.find(x=>x.code==='ach_'+id).done),n)
assert.ok((await rows("select * from public.user_achievements where achievement_id='ach_meter1'")).length)
}finally{await db.close()}})().catch(e=>{console.error(e.message,e.position,e.where);process.exitCode=1})


