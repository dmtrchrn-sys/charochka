const assert=require('node:assert/strict')
const {personalScores}=require('../personalScores.ts')
const a={author:'a',kind:'rating',rating:7,beer:'Лагер',beer_type:'alcoholic',created_at:'2026-01-01'}
const key=(n,t)=>n+'|'+t
const b={...a,kind:'review',rating:9,created_at:'2026-02-01'}
const list=[b,a,{...b,author:'b',rating:2},{...a,beer_type:'nonalcoholic',rating:4},{...b,kind:'comment',rating:1,created_at:'2026-03-01'}]
for(const items of [list,[...list].reverse()]){
 const m=personalScores(items,'a',key)
 assert.equal(m.size,2)
 assert.equal(m.get('Лагер|alcoholic'),9)
 assert.equal(m.get('Лагер|nonalcoholic'),4)
}

const edited={...a,rating:6.5,score_changed_at:'2026-03-01'}
assert.equal(personalScores([b,edited],'a',key).get('Лагер|alcoholic'),6.5)
