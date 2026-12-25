const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema club_private;
 create table public.members(id uuid primary key);
 create table club_private.achievement_definitions(id text primary key,name text,description text,category text,tone text,icon_key text,enabled boolean,retired_at timestamptz,rule_version integer default 1);
 create table public.user_achievements(user_id uuid references public.members(id),achievement_id text references club_private.achievement_definitions(id),earned_at timestamptz,rule_version integer,evidence jsonb,primary key(user_id,achievement_id));
 insert into public.members values ('00000000-0000-0000-0000-000000000001');`);
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/achievement_meta.sql'),'utf8'));
 await db.exec(`insert into club_private.achievement_definitions(id,enabled) select 'test_'||n,true from generate_series(1,100)n;
 insert into club_private.meta_honor_requirements select 'test_'||n from generate_series(1,100)n;
 update club_private.achievement_definitions set enabled=true where id='ach_meta_100';
 insert into public.user_achievements select '00000000-0000-0000-0000-000000000001','test_'||n,now(),1,'{}'::jsonb from generate_series(1,99)n;`);
 assert.equal((await db.query("select count(*)::int n from public.user_achievements where achievement_id='ach_meta_100'")).rows[0].n,0);
 await db.exec(`insert into public.user_achievements values ('00000000-0000-0000-0000-000000000001','test_100',now(),1,'{}'::jsonb)`);
 assert.equal((await db.query("select count(*)::int n from public.user_achievements where achievement_id='ach_meta_100'")).rows[0].n,1);
 console.log('Final achievement stays locked at 99 and is granted once at 100: OK');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1});

