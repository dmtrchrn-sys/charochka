const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema club_private;
 create table public.members(id uuid primary key);
 create table club_private.achievement_definitions(id text primary key,name text,description text,category text,tone text,icon_key text,enabled boolean,retired_at timestamptz,effective_at timestamptz default now(),rule_version integer default 1);
 create table public.user_achievements(user_id uuid references public.members(id),achievement_id text references club_private.achievement_definitions(id),earned_at timestamptz,rule_version integer,evidence jsonb,primary key(user_id,achievement_id));
 create table public.reviews(id uuid primary key,author uuid references public.members(id),created_at timestamptz default now(),expectation text,country text,brewery text,style text,rating numeric);
 create table public.club_events(id uuid primary key,author uuid references public.members(id),created_at timestamptz default now(),kind text,rating numeric);
 create table public.beer_catalog(id uuid primary key,created_by uuid references public.members(id),created_at timestamptz default now());
 insert into public.members values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/achievement_release50.sql'),'utf8'));
 await db.exec(`insert into public.reviews(id,author,expectation,country,brewery,style,rating) values
 (gen_random_uuid(),'00000000-0000-0000-0000-000000000001','above','Германия','Пивоварня','Лагер',10),
 (gen_random_uuid(),'00000000-0000-0000-0000-000000000002','below','Германия','Пивоварня',null,7);
 insert into public.club_events(id,author,kind,rating) values
 (gen_random_uuid(),'00000000-0000-0000-0000-000000000002','checkin',null),
 (gen_random_uuid(),'00000000-0000-0000-0000-000000000002','rating',10),
 (gen_random_uuid(),'00000000-0000-0000-0000-000000000001','rating',10);
 insert into public.beer_catalog(id,created_by) values
 (gen_random_uuid(),'00000000-0000-0000-0000-000000000001'),(gen_random_uuid(),'00000000-0000-0000-0000-000000000001');`);
 const rows=(await db.query('select user_id::text,achievement_id from public.user_achievements')).rows;
 const own=id=>new Set(rows.filter(x=>x.user_id.endsWith(id)).map(x=>x.achievement_id));
 assert.deepEqual(own('0001'),new Set(['ach_expect_above','ach_review_details','ach_rating_ten','ach_catalog_first']));
 assert.deepEqual(own('0002'),new Set(['ach_expect_below','ach_checkin_first','ach_rating_ten']));
 assert.equal(rows.filter(x=>x.achievement_id==='ach_catalog_first').length,1);
 console.log('Six release awards: positive, negative, user isolation and idempotency OK');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1});

