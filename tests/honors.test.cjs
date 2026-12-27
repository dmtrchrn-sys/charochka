const {test}=require('node:test')
const assert=require('node:assert/strict')
const {newestEarned}=require('../honors.ts')
test('Wall shows earned achievements only, latest first',()=>{
 const award=(achievement_id,earned_at,enabled=true)=>({achievement_id,earned_at,enabled})
 const rows=[award('old','2026-01-01'),award('locked',null),award('hidden','2026-02-01',false),award('new','2026-03-01')]
 assert.deepEqual(newestEarned(rows).map(x=>x.achievement_id),['new','old'])
 assert.deepEqual(newestEarned([rows[1]]),[])
})

test('Every released achievement has its own local SVG',()=>{
 const fs=require('node:fs'),path=require('node:path')
 const art=require('../catalog/release50.public.json').items.map(({id})=>fs.readFileSync(path.join(__dirname,'../honor-art',id+'.svg'),'utf8'))
 assert.equal(new Set(art).size,50)
 for(const svg of art){assert.match(svg,/<svg /);assert.doesNotMatch(svg,/<script|<foreignObject|onload=|href=["']https?:/i)}
})
