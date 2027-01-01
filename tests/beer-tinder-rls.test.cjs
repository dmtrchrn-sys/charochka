const {PGlite}=require('@electric-sql/pglite')
const fs=require('node:fs'),assert=require('node:assert/strict')
const uid=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0')
;(async()=>{
 const db=new PGlite()
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema club_private;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 create table public.members(id uuid primary key);
 insert into public.members values ('${uid(1)}'),('${uid(2)}');
 create function club_private.member() returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.members where id=auth.uid())$$;
 create table public.beer_catalog(id uuid primary key,beer_type text,dot_parent uuid);
 insert into public.beer_catalog values ('${uid(10)}','alcoholic',null),('${uid(11)}','alcoholic',null),('${uid(12)}','nonalcoholic',null),('${uid(13)}','other',null),('${uid(14)}','alcoholic',null);
 grant select on public.beer_catalog to authenticated;`)
 await db.exec(fs.readFileSync(__dirname+'/../migrations/beer_swipes_v1.sql','utf8'))
 const select=()=>db.query('select beer_id,liked from beer_swipes order by beer_id')
 const totals=()=>db.query('select beer_id,likes::int,dislikes::int from beer_tinder_totals() order by beer_id')
 const who=async n=>db.exec("set role authenticated;set test.uid='"+uid(n)+"'")
 const cast=(u,p,liked)=>db.exec(`insert into beer_swipes(owner,beer_id,liked) values ('${uid(u)}','${uid(p)}',${liked}) on conflict(owner,beer_id) do update set liked=excluded.liked`)
 await db.exec('set role anon')
 await assert.rejects(select(),/permission denied/)
 await assert.rejects(totals(),/permission denied/)
 await who(3)
 await assert.rejects(cast(3,10,true),/row-level security/)
 assert.deepEqual((await totals()).rows,[])
 await who(1)
 await cast(1,10,true);await cast(1,11,false)
 await assert.rejects(cast(2,10,true),/row-level security/)
 await assert.rejects(cast(1,13,true),/row-level security/)
 assert.equal((await select()).rows.length,2)
 await who(2)
 assert.deepEqual((await select()).rows,[])
 await cast(2,10,false);await cast(2,11,true)
 assert.deepEqual((await totals()).rows,[{beer_id:uid(10),likes:1,dislikes:1},{beer_id:uid(11),likes:1,dislikes:1}])
 await cast(2,10,true)
 assert.equal((await totals()).rows[0].likes,2)
 await db.exec(`delete from beer_swipes where owner='${uid(1)}'`)
 assert.equal((await totals()).rows[0].likes,2)
 await db.exec(`delete from beer_swipes where owner='${uid(2)}' and beer_id='${uid(10)}'`)
 assert.equal((await totals()).rows[0].likes,1)
 await cast(2,14,true)
 await db.exec("reset role;update beer_catalog set dot_parent='"+uid(11)+"' where id='"+uid(14)+"'")
 await who(2)
 const merged=(await totals()).rows.find(r=>r.beer_id===uid(11))
 assert.deepEqual(merged,{beer_id:uid(11),likes:1,dislikes:1})
 await assert.rejects(cast(2,14,false),/row-level security/)
 console.log('Tinder RLS: closed club, owner-only votes, anonymous aggregates, one vote, undo, canonical merges OK')
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
