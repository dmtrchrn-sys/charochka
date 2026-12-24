const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),catalog=JSON.parse(fs.readFileSync(path.join(root,'catalog/achievements.public.json'),'utf8'));
assert.equal(catalog.items.length,91);assert.equal(catalog.secret_slots,10);
assert.equal(catalog.items.filter(x=>x.tone==='serious').length,46);
assert.equal(catalog.items.filter(x=>x.tone==='humorous').length,45);
assert.equal(catalog.items.filter(x=>x.id==='ach_meta_100').length,1);
assert.equal(new Set(catalog.items.map(x=>x.id)).size,91);
for(const x of catalog.items){assert.equal(x.secret,false);assert.equal(x.enabled,false);assert(!('condition' in x));assert(!('evidence' in x))}
const sql=fs.readFileSync(path.join(root,'migrations/achievement_review_catalog.sql'),'utf8');
const ids=[...sql.matchAll(/\('(?:ach_)(\d+)'/g)].map(x=>'ach_'+x[1]);
assert.equal(ids.length,24);for(const id of ids)assert(catalog.items.some(x=>x.id===id));
console.log('101-award catalog counts, unique IDs and public metadata: OK');

