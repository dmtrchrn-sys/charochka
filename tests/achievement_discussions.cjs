const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema club_private;
 create table public.members(id uuid primary key);
 create table club_private.achievement_definitions(id text primary key,name text,description text,category text,tone text,icon_key text,enabled boolean,retired_at timestamptz,effective_at timestamptz default now(),rule_version integer default 1);
 create table public.user_achievements(user_id uuid references public.members(id),achievement_id text references club_private.achievement_definitions(id),earned_at timestamptz,rule_version integer,evidence jsonb,primary key(user_id,achievement_id));
 create table public.reviews(id uuid primary key,author uuid references public.members(id));
 create table public.club_events(id uuid primary key,author uuid references public.members(id),kind text,review_id uuid references public.reviews(id),parent_event_id uuid references public.club_events(id),created_at timestamptz default now());
 insert into public.members select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid from generate_series(1,4)n;
 insert into public.reviews values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001');`);
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/achievement_discussions.sql'),'utf8'));
 await db.exec(`insert into public.club_events values
 ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','comment','10000000-0000-0000-0000-000000000001',null,now()),
 ('20000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000002','comment','10000000-0000-0000-0000-000000000001',null,now()),
 ('20000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','comment','10000000-0000-0000-0000-000000000001',null,now()),
 ('20000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000003','comment','10000000-0000-0000-0000-000000000001',null,now());`);
 assert.equal((await db.query("select count(*)::int n from public.user_achievements where achievement_id='ach_032'")).rows[0].n,0);
 await db.exec(`insert into public.club_events values ('20000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000004','comment','10000000-0000-0000-0000-000000000001',null,now());
 insert into public.club_events values ('20000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000003','comment',null,'20000000-0000-0000-0000-000000000001',now());
 insert into public.club_events values ('20000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000002','comment',null,'20000000-0000-0000-0000-000000000001',now());`);
 const rows=(await db.query('select user_id::text,achievement_id from public.user_achievements order by achievement_id')).rows;
 assert.equal(rows.filter(x=>x.achievement_id==='ach_032'&&x.user_id.endsWith('0001')).length,1);
 assert.equal(rows.filter(x=>x.achievement_id==='ach_031'&&x.user_id.endsWith('0003')).length,1);
 assert(!rows.some(x=>x.achievement_id==='ach_031'&&x.user_id.endsWith('0002')));
 console.log('Discussion awards: distinct non-author comments, foreign reply and self-reply: OK');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1});

