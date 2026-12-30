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
create table public.members(id uuid primary key,nickname text,admin text,avatar text,avatar_photo text,last_seen_at timestamptz);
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

await db.exec("insert into public.reviews(id,author,beer,beer_type,rating) values(gen_random_uuid(),auth.uid(),'legacy','alcoholic',8.5)")
await db.exec(fs.readFileSync('migrations/honors_integer.sql','utf8'))
const renamed=await rows("select id,name from club_private.achievement_definitions where id in ('ach_104','ach_105','ach_106','ach_short') and enabled")
assert.deepEqual(Object.fromEntries(renamed.map(x=>[x.id,x.name])),{"ach_104":"Бельгийская вафля","ach_105":"Бритиш Петролиум","ach_106":"Лепрекон","ach_short":"Краткость — сестра таланта"})
assert.equal((await progress()).length,61)
assert.equal((await rows("select count(*)::int n from club_private.achievement_definitions where enabled and retired_at is null"))[0].n,61)
await db.exec(`update public.reviews set note='edit' where beer='legacy';
insert into public.club_events(id,author,kind,beer,beer_type,quantity,created_at)
select gen_random_uuid(),auth.uid(),'checkin',s,'alcoholic',10,now() from unnest(array['OVI','Ovi Original','ОВИ','OVI','Novice']) s;
insert into public.club_events(id,author,kind,beer,beer_type,rating,created_at)
select gen_random_uuid(),auth.uid(),'rating',s,'alcoholic',0,now() from unnest(array['Жигулёвское','Жигулевское','Жигулевское','Zhigulevskoe 2','Жигули Барное','А Жигулевское']) s;
insert into public.beer_wishlist(owner,beer_type,name) select auth.uid(),'nonalcoholic','name'||i from generate_series(1,9) i;
delete from public.beer_wishlist where name='name1';
insert into public.beer_wishlist(owner,beer_type,name) values(auth.uid(),'nonalcoholic','name1'),(auth.uid(),'other','cider');`)
const metric=async code=>Number((await progress()).find(x=>x.code==='ach_'+code).done)
assert.equal(await metric('ovi'),4);assert.equal(await metric('zhiga'),4);assert.equal(await metric('wish'),9);assert.equal(await metric('018'),2)
await db.exec(`insert into public.club_events(id,author,kind,beer,beer_type,created_at) values(gen_random_uuid(),auth.uid(),'checkin','OVI','alcoholic',now());
insert into public.reviews(id,author,beer,beer_type,rating,created_at) values(gen_random_uuid(),auth.uid(),'Жигулёвское 5','alcoholic',10,now());
insert into public.beer_wishlist(owner,beer_type,name) values(auth.uid(),'alcoholic','name10');`)
assert.equal((await rows("select * from public.user_achievements where achievement_id in ('ach_zhiga','ach_ovi','ach_wish')")).length,3)
for(const r of [-1,0.5,7.5,11])await assert.rejects(db.query('update public.reviews set rating=$1 where beer=\'legacy\'',[r]),/целую оценку/)

await db.exec(`insert into public.club_events(id,author,kind,beer,beer_type,created_at,consumed_at) values
(gen_random_uuid(),auth.uid(),'checkin','Светлое','alcoholic',now(),'2026-12-29 20:59+00'),
(gen_random_uuid(),auth.uid(),'checkin','Тёмное','alcoholic',now(),'2026-12-29 21:00+00'),
(gen_random_uuid(),auth.uid(),'checkin','Светлое','other',now(),'2026-12-29 21:01+00');`)
assert.equal(await metric('024'),1)
await db.exec("insert into public.club_events(id,author,kind,beer,beer_type,created_at,consumed_at) values(gen_random_uuid(),auth.uid(),'checkin','Светлый лагер','nonalcoholic',now(),'2026-12-29 21:02+00')")
assert.equal(await metric('024'),2)

const egyptAward=async()=> (await rows("select * from public.user_achievements where achievement_id='ach_egypt'")).length
const logVolume=(ml,qty,day,type='alcoholic',kind='checkin')=>db.query(
 "insert into public.club_events(id,author,kind,beer,beer_type,created_at,consumed_at,quantity,consumed_volume_ml) values(gen_random_uuid(),auth.uid(),$1,'Test',$2,now(),$3,$4,$5)",[kind,type,day,qty,ml])
const beforeMidnight='2025-08-02 20:59:00+00'
await logVolume(500,5,beforeMidnight)
await logVolume(499,1,beforeMidnight)
await logVolume(500,1,'2025-08-02 21:00:00+00')
await logVolume(500,1,beforeMidnight,'other')
await logVolume(500,1,beforeMidnight,'alcoholic','rating')
assert.equal(await metric('egypt'),5)
assert.equal(await egyptAward(),0)
await logVolume(1,1,beforeMidnight,'nonalcoholic')
assert.equal(await metric('egypt'),6)
assert.equal(await egyptAward(),1)
await logVolume(1000,1,beforeMidnight)
assert.equal(await metric('egypt'),6)
assert.equal(await egyptAward(),1)

const priorProgress=await rows('select * from public.honor_metrics() order by code')
const priorAwards=await rows('select * from public.user_achievements order by achievement_id')
await db.exec(fs.readFileSync('migrations/honors_names_180j.sql','utf8'))
const expectedNames={
  "ach_expect_below": "Я видел некоторое дерьмо",
  "ach_meter10": "Нулевой пациент",
  "ach_105": "Английский акцент",
  "ach_102": "Пан Пеныч",
  "ach_030": "Говночист",
  "ach_reply": "Байт на комменты",
  "ach_032": "Пожарник",
  "ach_025": "Солидарность"
}
const renamedAgain=await rows("select id,name from club_private.achievement_definitions where enabled")
for(const [id,name] of Object.entries(expectedNames))assert.equal(renamedAgain.find(x=>x.id===id)?.name,name,id)
assert.deepEqual(await rows('select * from public.honor_metrics() order by code'),priorProgress)
assert.deepEqual(await rows('select * from public.user_achievements order by achievement_id'),priorAwards)

const buy=(name,price,type='alcoholic',id=null)=>db.query(
 "insert into public.reviews(id,author,beer,price,beer_type,beer_id,created_at,note,rating) values(gen_random_uuid(),auth.uid(),$1,$2,$3,$4,now(),'Test',7)",[name,price,type,id])
const majorSql=fs.readFileSync('migrations/honors_major_180j.sql','utf8')
const majorAwards=async()=>await rows("select user_id from public.user_achievements where achievement_id='ach_major'")
await db.exec(`insert into public.members(id,nickname) values ('22222222-2222-2222-2222-222222222222','prior member');
 insert into public.reviews(id,author,beer,price,beer_type,created_at,note,rating)
 select gen_random_uuid(),'22222222-2222-2222-2222-222222222222','Prior '||i,301,'alcoholic',now(),'Test',7 from generate_series(1,5) i;`)
await db.exec(majorSql)
const active=await progress()
assert.equal(active.length,64)
const badgeSources=new Map()
for(const {code} of active){
 // The Russian flag and the two keycaps are rendered directly by Badges.tsx.
 if(code==='ach_101'||code==='ach_067')continue
 const svg=fs.readFileSync('honor-art/selected/'+code+'.svg','utf8').replace(/\s+/g,' ')
 assert.match(svg,/<svg\b/)
 assert.ok(!badgeSources.has(svg),code+' shares its icon with '+badgeSources.get(svg))
 badgeSources.set(svg,code)
}
assert.equal((await majorAwards()).length,1)
await buy('A',300)
await buy('B',299.99)
await buy('C',null)
await buy('D',900,'other')
assert.equal(await metric('major'),0)
await buy('A',300.01)
await buy(' a ',400)
assert.equal(await metric('major'),1)
const root='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',alias='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
await db.query("insert into public.beer_catalog(id,name,dot_parent) values($1,'Sort',null),($2,'Сорт',$1)",[root,alias])
await buy('Sort',399,'alcoholic',root)
await buy('Сорт',410,'alcoholic',alias)
assert.equal(await metric('major'),2)
await buy('C',450)
await buy('E',500)
assert.equal(await metric('major'),4)
assert.equal((await majorAwards()).length,1)
await buy('F',310,'nonalcoholic')
assert.equal(await metric('major'),5)
assert.equal((await majorAwards()).length,2)
await db.exec(majorSql)
assert.equal((await majorAwards()).length,2)

// Use an independent participant so the tests never depend on today's weekday.
const tester='33333333-3333-3333-3333-333333333333'
await db.query("insert into public.members(id,nickname) values ($1,'calendar tester')",[tester])
const earned=async id=>(await db.query('select 1 from public.user_achievements where user_id=$1 and achievement_id=$2',[tester,'ach_'+id])).rows.length
const calendarMetric=async id=>Number((await db.query('select done from club_private.progress60($1) where code=$2',[tester,'ach_'+id])).rows[0].done)
const mark=(when,ml,qty,beer,type='alcoholic',key=null,kind='checkin')=>db.query(
 "insert into public.club_events(id,author,kind,beer,beer_type,created_at,consumed_at,quantity,consumed_volume_ml,beer_id) values(gen_random_uuid(),$1,$2,$3,$4,now(),$5,$6,$7,$8)",[tester,kind,beer,type,when,qty,ml,key])
await mark('2026-01-01 21:00+00',500,2,'Friday')
await mark('2026-01-02 21:00+00',330,1,'Saturday')
await mark('2026-01-09 11:00+00',500,1,'Next Friday')
await mark('2026-01-02 13:00+00',500,1,'Other','other')
assert.equal(await calendarMetric('friday'),1000)
assert.equal(await earned('friday'),0)
await mark('2026-01-02 20:59+00',1,1,'Zero','nonalcoholic')
assert.equal(await earned('friday'),1)
for(let i=0;i<10;i++)await mark('2026-01-31 20:58+00',330,5,'Sort','alcoholic',root)
await mark('2026-01-31 21:00+00',500,1,'Sort','alcoholic',root)
await mark('2026-01-31 20:59+00',500,1,'Other')
await mark('2026-01-31 20:59+00',500,1,'Sort','alcoholic',root,'rating')
assert.equal(await calendarMetric('usual'),10)
assert.equal(await earned('usual'),0)
await mark('2026-01-31 20:59+00',500,1,'Сорт','alcoholic',alias)
assert.equal(await earned('usual'),1)
}finally{await db.close()}})().catch(e=>{console.error(e.message,e.position,e.where);process.exitCode=1})
