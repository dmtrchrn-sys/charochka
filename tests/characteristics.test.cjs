const {PGlite}=require('@electric-sql/pglite')
const fs=require('node:fs')
const assert=require('node:assert/strict');
(async()=>{
const db=new PGlite()
const id='00000000-0000-0000-0000-000000000001'
try{
await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema club_private;
create table public.beer_catalog(id uuid primary key,name text,style text,beer_type text,created_by uuid,dot_parent uuid);
insert into beer_catalog(id,name,style,beer_type) values ('${id}','Test','IPA','alcoholic'),('00000000-0000-0000-0000-000000000002','Светлое непастеризованное','Светлое непастеризованное','alcoholic'),('00000000-0000-0000-0000-000000000003','Фрукты','Фруктовое','alcoholic'),('00000000-0000-0000-0000-000000000004','IPA lemonade','IPA','other');
alter table beer_catalog enable row level security;
grant select on beer_catalog to authenticated;
create policy test_member on beer_catalog for select to authenticated using (current_setting('test.member',true)='yes');`)
await db.exec(fs.readFileSync(__dirname+'/../migrations/beer_characteristics_v1.sql','utf8'))
await db.exec(`set role service_role;insert into beer_characteristics(beer_id,style_family,field_evidence) values('${id}','ipa','{"style_family":{"status":"derived","method":"style","dictionary_version":"1","checked_at":"2027-01-01"}}')`)
for(const change of ["style_family='bad'","style_subtype='helles'","sensory='{\"body\":4}'","flavor_tags='{citrus}'","ibu=-3","field_evidence='{}'","field_evidence=jsonb_set(field_evidence,'{style_family,status}','\"user_submitted\"')"]){
 await assert.rejects(db.exec('update beer_characteristics set '+change))
}
await db.exec(`update beer_characteristics set flavor_tags='{citrus}',field_evidence=field_evidence||'{"flavor_tags":{"status":"verified","method":"label","checked_at":"2027-01-01"}}'`)
await assert.rejects(db.exec(`update beer_characteristics set field_evidence=jsonb_set(field_evidence,'{flavor_tags,status}','"style_estimate"')`))
await db.exec('reset role')
const seed=fs.readFileSync(__dirname+'/../migrations/beer_characteristics_seed_v1.sql','utf8')
await db.exec(seed)
await db.exec(seed)
const resultSeed=(await db.query("select beer_id,style_family,color,pasteurization,flavor_tags,derived_fields from beer_characteristics order by beer_id")).rows
assert.equal(resultSeed.length,2)
assert.deepEqual(resultSeed[0].flavor_tags,['citrus'])
assert.deepEqual(resultSeed[1].derived_fields,['color','pasteurization'])
assert.equal(resultSeed[1].style_family,null)
assert.equal(resultSeed[1].pasteurization,'unpasteurized')
assert.equal((await db.query("select count(*)::int as n from club_private.beer_characteristics_history")).rows[0].n,1)
await db.exec('set role anon')
const read='select style_family from beer_characteristics'
await assert.rejects(db.query(read),/permission denied/)
await db.exec('set role authenticated')
assert.equal((await db.query(read)).rows.length,0)
await db.exec("set test.member='yes'")
assert.equal((await db.query(read)).rows[0].style_family,'ipa')
for(const cmd of ['select field_evidence from beer_characteristics','delete from beer_characteristics','insert into beer_characteristics default values',"update beer_characteristics set style_family='lager'"])await assert.rejects(db.exec(cmd),/permission denied/)
const source=fs.readFileSync(__dirname+'/../useBeerFacts.ts','utf8')
const fields=source.match(/profileFields='([^']+)'/)[1]
const extended=fields+source.match(/detailFields=profileFields\+'([^']+)'/)[1]
assert(!fields.includes('ingredients')&&!extended.includes('field_evidence'))
const result=await db.query('select '+extended+' from beer_characteristics order by beer_id')
assert.equal(result.rows[0].source,'label')
assert.deepEqual(result.rows[0].flavor_tags,['citrus'])
console.log('Characteristics and RLS OK')
}finally{await db.close()}

})().catch(e=>{console.error(e);process.exitCode=1})
