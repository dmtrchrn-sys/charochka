const {PGlite}=require('@electric-sql/pglite'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const db=new PGlite()
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema club_private;
 create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub')::uuid$$;
 create table members(id uuid primary key, admin boolean);
 insert into members values('00000000-0000-0000-0000-000000000001',true),('00000000-0000-0000-0000-000000000002',false);
 create table reviews(id int primary key,rating numeric,note text);
 insert into reviews values(1,8,'Тест');
 create table club_events(id int primary key,kind text,rating numeric,note text);
 insert into club_events values(1,'rating',8,null),(2,'comment',null,'Тест'),(3,'checkin',null,null);
 alter table reviews enable row level security;alter table club_events enable row level security;
 create policy read_reviews on reviews for select using(true);
 create policy read_events on club_events for select using(true);
 grant select,update(rating,note),delete on reviews,club_events to authenticated;
 grant select on members to authenticated;`)
 await db.exec(fs.readFileSync(require.resolve('../migrations/release170.sql'),'utf8'))
 await db.exec("set role authenticated;set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';select public.touch_presence170()")
 const rows=async q=>(await db.query(q)).rows
 assert.deepEqual(await rows('select admin from members where last_seen_at is not null'),[{admin:false}])
 assert.equal((await rows('update reviews set rating=1 returning id')).length,0)
 assert.equal((await rows('delete from club_events returning id')).length,0)
 await db.exec("set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001'")
 assert.equal((await rows("update reviews set note='текст' returning score_changed_at"))[0].score_changed_at,null)
 assert.ok((await rows('update reviews set rating=8 returning score_changed_at'))[0].score_changed_at)
 assert.equal((await rows('update reviews set rating=6 returning score_changed_at'))[0].score_changed_at!=null,true)
 assert.equal((await rows("update club_events set note='новый' where kind='comment' returning id")).length,1)
 assert.equal((await rows("update club_events set rating=7 where kind='rating' returning score_changed_at"))[0].score_changed_at!=null,true)
 assert.equal((await rows("delete from reviews returning id")).length,1)
 assert.equal((await rows('delete from club_events returning id')).length,2)
 assert.deepEqual(await rows('select kind from club_events'),[{kind:'checkin'}])
 await db.exec("reset role")
 await db.exec(fs.readFileSync(require.resolve('../migrations/moderate_checkins.sql'),'utf8'))
 await db.exec("set role authenticated;set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002'")
 assert.equal((await rows("delete from club_events returning id")).length,0)
 await db.exec("set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001'")
 assert.equal((await rows("update club_events set note='проверка' returning id")).length,1)
 assert.equal((await rows("delete from club_events returning id")).length,1)
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
