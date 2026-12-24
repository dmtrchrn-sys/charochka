const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema club_private;
 create table public.members(id uuid primary key,nickname text not null,avatar_photo text);
 create table club_private.achievement_definitions(id text primary key,name text,description text,category text,tone text,icon_key text,enabled boolean,retired_at timestamptz,effective_at timestamptz default now(),rule_version integer default 1);
 create table public.user_achievements(user_id uuid references public.members(id),achievement_id text references club_private.achievement_definitions(id),earned_at timestamptz,rule_version integer,evidence jsonb,primary key(user_id,achievement_id));`);
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/achievement_profile.sql'),'utf8'));
 await db.exec(`insert into public.members values ('00000000-0000-0000-0000-000000000001','Пивозавр',null);`);
 let ids=(await db.query("select achievement_id from public.user_achievements order by achievement_id")).rows.map(x=>x.achievement_id);assert.deepEqual(ids,['ach_049']);
 await db.exec(`update public.members set avatar_photo='image' where id='00000000-0000-0000-0000-000000000001'; update public.members set avatar_photo='image' where id='00000000-0000-0000-0000-000000000001';`);
 ids=(await db.query("select achievement_id from public.user_achievements order by achievement_id")).rows.map(x=>x.achievement_id);assert.deepEqual(ids,['ach_049','ach_050']);
 console.log('Profile awards, missing photo and duplicate update: OK');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1});

