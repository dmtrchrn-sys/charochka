const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{const db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema auth;create schema club_private;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.members(id uuid primary key,nickname text not null,avatar_photo text);
 create function club_private.member() returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.members where id=auth.uid())$$;
 grant usage on schema public,auth,club_private to authenticated;
 create table public.reviews(id uuid primary key default gen_random_uuid(),author uuid not null default auth.uid() references public.members(id),created_at timestamptz not null default now(),beer text not null,beer_type text,note text not null,rating numeric not null,expectation text,country text,brewery text,style text);
 create table public.club_events(id uuid primary key default gen_random_uuid(),author uuid not null default auth.uid() references public.members(id),created_at timestamptz not null default now(),kind text not null,beer text,beer_type text,rating numeric,review_id uuid references public.reviews(id) on delete cascade,note text,consumed_volume_ml integer,quantity integer,consumed_at timestamptz,constraint event_fields check ((kind='comment' and review_id is not null and note is not null and beer is null and rating is null) or (kind in ('rating','checkin') and beer is not null and review_id is null and note is null and ((kind='rating')=(rating is not null)))));
 alter table public.club_events add constraint club_events_check check (beer_type in ('alcoholic','nonalcoholic') and kind in ('rating','checkin'));
 create table public.reactions(review_id uuid references public.reviews(id) on delete cascade,author uuid default auth.uid() references public.members(id),reaction text,primary key(review_id,author));
 create table public.beer_catalog(id uuid primary key default gen_random_uuid(),created_by uuid default auth.uid() references public.members(id),created_at timestamptz default now());
 alter table public.reviews add constraint reviews_beer_type_check check(beer_type in ('alcoholic','nonalcoholic'));
 alter table public.beer_catalog add column style text,add column beer_type text constraint beer_catalog_beer_type_check check(beer_type in ('alcoholic','nonalcoholic'));
 create table public.beer_wishlist(beer_type text constraint beer_wishlist_beer_type_check check(beer_type in ('alcoholic','nonalcoholic')));
 alter table public.reviews enable row level security;create policy club_read on public.reviews for select to authenticated using (club_private.member());create policy club_post on public.reviews for insert to authenticated with check(author=auth.uid() and club_private.member());
 alter table public.club_events enable row level security;create policy events_read on public.club_events for select to authenticated using (club_private.member());create policy events_post on public.club_events for insert to authenticated with check(author=auth.uid() and club_private.member());
 alter table public.reactions enable row level security;create policy insert_reactions on public.reactions for insert to authenticated with check(author=auth.uid() and club_private.member());create policy update_reactions on public.reactions for update to authenticated using(author=auth.uid()) with check(author=auth.uid());
 grant select,insert on public.reviews,public.club_events to authenticated;grant select,insert,update,delete on public.reactions to authenticated;
 insert into public.members select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'Тест '||n,null from generate_series(1,4)n;`);
 const migrations=['event_discussions.sql','favorite_honors.sql','achievement_wall.sql','achievement_review_catalog.sql','achievement_profile.sql','achievement_median.sql','achievement_rating_relations.sql','achievement_discussions.sql','achievement_consumption.sql','achievement_release50.sql','other_drinks.sql','release_1_retry.sql'];
 for(const file of migrations)await db.exec(fs.readFileSync(path.join(__dirname,'../migrations',file),'utf8'));
 await db.exec(`begin;
 set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
 set local role authenticated;
 insert into public.club_events(kind,beer,beer_type,rating,client_request) values ('rating','Тест','alcoholic',8,'11111111-1111-4111-8111-111111111111');
 insert into public.reviews(beer,beer_type,note,rating,client_request) values ('Тест','alcoholic','Тест',8,'11111111-1111-4111-8111-111111111111');
 do $$begin begin
 insert into public.club_events(kind,beer,beer_type,rating,client_request) values ('rating','Тест','alcoholic',8,'11111111-1111-4111-8111-111111111111');
 raise exception 'duplicate accepted';
 exception when unique_violation then null;end;end$$;`);
 const visible=async()=> (await db.query("select submission_saved('11111111-1111-4111-8111-111111111111',true) r,submission_saved('11111111-1111-4111-8111-111111111111',false) e")).rows[0];
 assert.deepEqual(await visible(),{r:true,e:true});
 await db.exec("set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002'");
 assert.deepEqual(await visible(),{r:false,e:false});
 await db.exec("rollback");
 await db.exec(`begin;
 set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
 insert into public.beer_catalog(beer_type,style) values ('other','Сок');
 set local role authenticated;
 insert into public.reviews(beer,beer_type,style,note,rating) values ('Яблоко','other','Сок','Обзор',10);
 insert into public.club_events(kind,beer,beer_type,drink_type,rating) values ('rating','Яблоко','other','Сок',10);
 insert into public.club_events(kind,beer,beer_type,drink_type,consumed_volume_ml,quantity) values ('checkin','Яблоко','other','Сок',500,2);
 reset role;`);
 assert.deepEqual((await db.query('select achievement_id from public.user_achievements')).rows,[],'Other drinks must not earn achievements');
 await db.exec('rollback');
 let definitions=await db.query('select tone,count(*)::int n from club_private.achievement_definitions where enabled and not secret group by tone');assert.deepEqual(Object.fromEntries(definitions.rows.map(x=>[x.tone,x.n])),{serious:25,humorous:25});
 await db.exec(`set role authenticated;set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
 insert into public.reviews(id,beer,beer_type,note,rating,expectation,country,brewery,style) values ('10000000-0000-0000-0000-000000000001','Тестовый лагер','alcoholic','Тестовый обзор',10,'above','Германия','Тест','Лагер');
 insert into public.club_events(kind,beer,beer_type,consumed_volume_ml,quantity) values ('checkin','Тестовый лагер','alcoholic',500,2);
 set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
 insert into public.reactions(review_id,reaction) values ('10000000-0000-0000-0000-000000000001','согласен');
 insert into public.club_events(kind,review_id,note) values ('comment','10000000-0000-0000-0000-000000000001','Комментарий 2');
 set request.jwt.claim.sub='00000000-0000-0000-0000-000000000003';insert into public.club_events(kind,review_id,note) values ('comment','10000000-0000-0000-0000-000000000001','Комментарий 3');
 set request.jwt.claim.sub='00000000-0000-0000-0000-000000000004';insert into public.club_events(kind,review_id,note) values ('comment','10000000-0000-0000-0000-000000000001','Комментарий 4');
 set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';`);
 const wall=(await db.query("select * from public.honor_wall('00000000-0000-0000-0000-000000000001')")).rows;assert.equal(wall.length,50);assert(wall.every(x=>!x.secret));
 const earned=new Set(wall.filter(x=>x.earned_at).map(x=>x.achievement_id));
 for(const id of ['ach_001','ach_017','ach_025','ach_032','ach_volume_total','ach_checkin_first','ach_rating_ten','ach_expect_above','ach_review_details'])assert(earned.has(id),id+' not awarded');
 await db.exec("select public.set_favorite_honor(1::smallint,'ach_001')");assert.equal((await db.query('select count(*)::int n from public.favorite_honors')).rows[0].n,1);
 assert.equal((await db.query("select public.mark_achievements_seen(array['ach_001']) n")).rows[0].n,1);
 const updated=(await db.query("select * from public.honor_wall('00000000-0000-0000-0000-000000000001')")).rows;assert(updated.find(x=>x.achievement_id==='ach_001').seen_at);
 await db.exec("select public.set_favorite_honor(2::smallint,'ach_017');select public.set_favorite_honor(3::smallint,'ach_025');commit")
 const owner='00000000-0000-0000-0000-000000000001'
 for(const viewer of [owner,'00000000-0000-0000-0000-000000000002']){
 await db.exec("set request.jwt.claim.sub='"+viewer+"';set role authenticated")
 const saved=await db.query('select honor_id from public.favorite_honors where owner=$1 order by slot',[owner])
 assert.deepEqual(saved.rows.map(x=>x.honor_id),['ach_001','ach_017','ach_025'])
 const visible=await db.query('select achievement_id from public.honor_wall($1) where earned_at is not null',[owner])
 assert(saved.rows.every(x=>visible.rows.some(y=>y.achievement_id===x.honor_id)))
 }
 await db.exec("reset role;alter table public.beer_catalog add column dot_parent uuid;alter table public.club_events add column beer_id uuid")
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/honors135.sql'),'utf8'))
 await db.exec("update public.members set avatar_photo='test' where id='"+owner+"'")
 const count=async()=> (await db.query("select count(*)::int n from public.user_achievements where user_id=$1 and achievement_id='ach_067'",[owner])).rows[0].n
 await db.exec("set request.jwt.claim.sub='"+owner+"';insert into public.club_events(kind,beer,beer_type) select 'checkin','Сорт '||n,'alcoholic' from generate_series(1,65)n")
 assert.equal(await count(),0)
 await db.exec("insert into public.club_events(kind,beer,beer_type) values ('checkin','Сорт 1','alcoholic'),('checkin','Сорт 66','alcoholic')")
 assert.equal(await count(),1)
 await db.exec("alter table public.beer_wishlist add column owner uuid,add column name text,add column created_at timestamptz default now(),add column beer_id uuid;alter table public.reviews add column beer_id uuid;alter table public.beer_catalog add column country text,add column brewery text")
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/honors136.sql'),'utf8'))
 await db.exec("insert into public.beer_wishlist(owner,name,beer_type) select '"+owner+"','Б/А '||n,'nonalcoholic' from generate_series(1,5)n;insert into public.club_events(kind,beer,beer_type) select 'checkin','Б/А '||n,'nonalcoholic' from generate_series(1,5)n;insert into public.reviews(beer,beer_type,note,rating) values ('Тест','alcoholic','Коротко',5);insert into public.club_events(kind,beer,beer_type,rating) select 'rating','Оценка '||n,'alcoholic',7 from generate_series(1,50)n;insert into public.club_events(kind,beer,beer_type,rating) values ('rating','Оценка 1','alcoholic',5);select public.set_favorite_honor(3::smallint,'ach_025')")
 await db.exec("set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';insert into public.club_events(kind,beer,beer_type,rating) values ('rating','Оценка 1','alcoholic',5)")
 assert.equal((await db.query("select count(*)::int n from public.user_achievements where achievement_id='ach_second'")).rows[0].n,1)
 const actual=(await db.query("select achievement_id from public.user_achievements where user_id=$1",[owner])).rows.map(x=>x.achievement_id)
 for(const id of ['ach_five','ach_driver','ach_short','ach_legend','ach_change','ach_wish','ach_wish5','ach_style'])assert(actual.includes(id),id)
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/honors137.sql'),'utf8'))
 await db.exec("insert into public.beer_catalog(brewery) values ('Балтика'),('ООО ПК Балтика'),('ООО Пивоваренная компания Балтика'),('Бочкари');insert into public.club_events(kind,beer,beer_type,beer_id) select 'checkin',id::text,'alcoholic',id from public.beer_catalog where brewery like '%Балтика%'")
 assert.equal((await db.query("select count(*)::int n from public.user_achievements where achievement_id='ach_baltika'")).rows[0].n,1)
 for(const f of [138,139])await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/honors'+f+'.sql'),'utf8'))
 await db.exec("alter table public.reviews add column price numeric;create function public.dot_offers(uuid) returns table(ml int,package text,terms text,region text,store_name text,observed date,source text,rub numeric) language sql as $$select 500,'банка','обычная','Москва','Тест',current_date,'test',99::numeric$$")
 const cheap=async()=> (await db.query("select count(*)::int n from public.user_achievements where achievement_id='ach_cheap'")).rows[0].n
 await db.exec("insert into public.reviews(beer,beer_type,note,rating,price) values ('Ровно сто','alcoholic','Тест',7,100)")
 assert.equal(await cheap(),0)
 await db.exec("insert into public.reviews(beer,beer_type,note,rating,price) values ('Бюджетное','alcoholic','Тест',7,99)")
 assert.equal(await cheap(),1)
 await db.exec("set request.jwt.claim.sub='"+owner+"';insert into public.club_events(kind,beer,beer_type,beer_id) select 'checkin','Проверка','alcoholic',id from public.beer_catalog limit 1")
 assert.equal(await cheap(),2)
 await db.exec(fs.readFileSync(path.join(__dirname,'../migrations/multi_reactions151.sql'),'utf8'))
 const viewer='00000000-0000-0000-0000-000000000004'
 for(const [table,col,parent] of [['reactions','review_id','reviews'],['event_reactions','event_id','club_events']]){
  const target=(await db.query("select id from public."+parent+" where author<>'"+viewer+"' limit 1")).rows[0].id
  const match=" from public."+table+" where "+col+"='"+target+"' and author='"+viewer+"'"
  const count=async()=> (await db.query("select count(*)::int n"+match)).rows[0].n
  const before=await count()
  const add=async reaction=>db.exec("insert into public."+table+"("+col+",author,reaction) values ('"+target+"','"+viewer+"','"+reaction+"')")
  await add('угар');await add('клоун')
  assert.equal(await count(),before+2)
  await assert.rejects(add('угар'),e=>e.code==='23505')
  await db.exec("delete"+match+" and reaction='угар'")
  assert.equal(await count(),before+1)
 }
 console.log('All release migrations together: 50 awards, real actions, RLS, favorites and seen: OK');await db.close();
})().catch(e=>{console.error(e);process.exitCode=1});

