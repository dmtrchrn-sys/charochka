const {PGlite}=require('@electric-sql/pglite')
const fs=require('node:fs'),assert=require('node:assert/strict')
const uid=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0')
;(async()=>{
 const db=new PGlite()
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema club_private;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 create table public.members(id uuid primary key,nickname text not null);
 insert into public.members values ('${uid(1)}','Максим'),('${uid(2)}','Даниил');
 create function club_private.member() returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.members where id=auth.uid())$$;
 create table public.beer_catalog(id uuid primary key,name text,beer_type text,dot_parent uuid,created_by uuid,brewery text,country text,abv numeric,abv_ceiling bool,style text);
 create table public.beer_characteristics(beer_id uuid primary key,style_family text,field_evidence jsonb);`)
 for(let n=0;n<12;n++){
  const id=uid(100+n),family=['lager','ipa','sour','wheat'][n%4]
  await db.query('insert into beer_catalog values($1,$2,$3,null,null,$4,$5,$6,false,$7)',[id,'Напиток '+n,'alcoholic',['Альфа','Бета','Гамма','Дельта','Эпсилон','Зета'][n%6],['Россия','Германия','Чехия','Бельгия'][n%4],4+n/10,family])
  await db.query('insert into beer_characteristics values($1,$2,$3)',[id,family,JSON.stringify({style_family:{status:'derived'}})])
 }
 await db.exec(fs.readFileSync(__dirname+'/../migrations/beer_expert_v1.sql','utf8'))
 const state=async start=>(await db.query('select beer_expert_state($1) v',[start])).rows[0].v
 const answer=async(d,p,c)=>(await db.query('select beer_expert_answer($1,$2,$3) v',[d,p,c])).rows[0].v
 const who=async n=>db.exec("set role authenticated;set test.uid='"+uid(n)+"'")
 await db.exec('set role anon')
 await assert.rejects(state(true),/permission denied/)
 await who(3);await assert.rejects(state(true),/membership required/)
 await who(1);const initial=await state(false);assert.equal(initial.question,null)
 let s=await state(true);assert.equal(s.total,5);assert.equal(s.question.options.length,4);assert.equal(s.question.correct_index,undefined)
 const day=s.day
 await assert.rejects(db.query('select * from expert_private.questions'),/permission denied/)
 await assert.rejects(db.query('select * from expert_private.answers'),/permission denied/)
 await assert.rejects(answer(day,2,1),/current question/)
 await assert.rejects(answer(day,1,0),/Invalid quiz answer/)
 await assert.rejects(answer('2000-01-01',1,1),/Invalid quiz answer/)
 await db.exec('reset role')
 const qs=(await db.query('select * from expert_private.questions order by position')).rows
 assert.equal(qs.length,5);assert.equal(new Set(qs.map(q=>q.beer_id)).size,5)
 for(const q of qs){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert(q.correct_index>=1&&q.correct_index<=4)}
 await who(1)
 let response=await answer(day,1,qs[0].correct_index);assert(response.correct);assert.equal(response.state.points,1)
 response=await answer(day,1,qs[0].correct_index%4+1);assert(response.correct);assert.equal(response.state.answered,1)
 await who(2);let other=await state(true);assert.equal(other.answered,0);assert.deepEqual(other.question,s.question)
 response=await answer(day,1,qs[0].correct_index%4+1);assert(!response.correct);assert.equal(response.state.points,0)
 await who(1)
 for(const q of qs.slice(1)){response=await answer(day,q.position,q.correct_index);assert(response.correct)}
 assert.equal(response.state.points,5);assert.equal(response.state.answered,5);assert.equal(response.state.question,null)
 assert.deepEqual(response.state.leaders.map(x=>[x.nickname,x.points,x.answered]),[['Максим',5,5],['Даниил',0,1]])
 const final=await state(false);assert.equal(final.points,5);assert.equal(final.answered,5);assert.equal(final.question,null)
 await db.exec('reset role')
 // Catalog edits do not change today's accepted answers.
 await db.exec("update beer_catalog set country='Япония',abv=7")
 assert.deepEqual((await db.query('select * from expert_private.questions order by position')).rows,qs)
 console.log('Daily quiz: private snapshots, 5 different questions, server grading, idempotence, weekly club ranking and denied direct writes OK')
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
