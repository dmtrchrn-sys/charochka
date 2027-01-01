const assert=require('node:assert/strict'),{buildSync}=require('esbuild')
const lib={}
new Function('module',buildSync({entryPoints:[require.resolve('../beerTinder.ts')],bundle:true,write:false,format:'cjs'}).outputFiles[0].text)(lib)
const {tinderDeck,tinderRank,canonicalVotes,swipeDirection}=lib.exports
const catalog=Array.from({length:9},(_,i)=>({id:String(i),name:'Пиво '+i,beer_type:i===7?'nonalcoholic':i===8?'other':'alcoholic'}))
const votes=[{beer_id:'1',liked:true,voted_at:'2027-01-01'},{beer_id:'2',liked:false,voted_at:'2027-01-01'}]
assert.equal(tinderDeck(catalog,votes,'alcoholic','me').length,5)
assert(tinderDeck(catalog,votes,'alcoholic','me').every(p=>!['1','2','7','8'].includes(p.id)))
assert.equal(tinderDeck(catalog,votes,'nonalcoholic','me')[0].id,'7')
assert.deepEqual(tinderDeck(catalog,votes,'alcoholic','me'),tinderDeck(catalog,votes,'alcoholic','me'))
assert.equal(swipeDirection(100,5),true);assert.equal(swipeDirection(-100,5),false)
assert.equal(swipeDirection(60,0),null);assert.equal(swipeDirection(100,110),null)
const totals=catalog.map((p,i)=>({beer_id:p.id,likes:i,dislikes:9-i}))
const r=tinderRank(catalog,totals,'alcoholic')
assert.deepEqual(r.likes.map(x=>x.product.id),['6','5','4','3','2'])
assert.deepEqual(r.dislikes.map(x=>x.product.id),['0','1','2','3','4'])
assert.equal(tinderRank(catalog,totals,'nonalcoholic').likes[0].product.id,'7')
assert.equal(canonicalVotes([...votes,{beer_id:'alias',liked:false,voted_at:'2027-01-02'}],id=>id==='alias'?'1':id).get('1').liked,false)
console.log('Tinder deck and top-5 rankings OK')
