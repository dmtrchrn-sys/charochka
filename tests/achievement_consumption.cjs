const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema club_private;
 create table public.members(id uuid primary key);
 create table club_private.achievement_definitions(id text primary key,name text,description text,category text,tone text,icon_key text,enabled boolean,retired_at timestamptz,effective_at timestamptz default now(),rule_version integer default 1);
 create table public.user_achievements(user_id uuid references public.members(id),achievement_id text references club_private.achievement_definitions(id),earned_at timestamptz,rule_version integer,evidence jsonb,primary key(user_id,achievement_id));
 create table public.club_events(id uuid primary key,author uuid references public.members(id),kind text,consumed_volume_ml integer,quantity integer,created_at timestamptz default now());
 insert into public.members values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/achievement_consumption.sql'),'utf8'));
 await db.exec(`insert into public.club_events values (gen_random_uuid(),'00000000-0000-0000-0000-000000000001','checkin',250,3,now()),(gen_random_uuid(),'00000000-0000-0000-0000-000000000001','checkin',null,5,now()),(gen_random_uuid(),'00000000-0000-0000-0000-000000000002','checkin',null,1,now());`);
 assert.equal((await db.query('select count(*)::int n from public.user_achievements')).rows[0].n,0);
 await db.exec(`insert into public.club_events values (gen_random_uuid(),'00000000-0000-0000-0000-000000000001','checkin',250,1,now())`);
 assert.deepEqual((await db.query('select achievement_id from public.user_achievements')).rows.map(x=>x.achievement_id),['ach_volume_total']);
 await db.exec(`insert into public.club_events values (gen_random_uuid(),'00000000-0000-0000-0000-000000000001','checkin',null,1,now())`);
 assert.equal((await db.query('select count(*)::int n from public.user_achievements')).rows[0].n,2);
 assert.equal((await db.query("select count(*)::int n from public.user_achievements where user_id='00000000-0000-0000-0000-000000000002'")).rows[0].n,0);
 console.log('Volume excludes missing data; quantity and per-user thresholds: OK');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1});

