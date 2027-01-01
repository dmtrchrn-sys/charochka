const assert=require('node:assert/strict'),{buildSync}=require('esbuild')
const lib={}
new Function('module',buildSync({entryPoints:[require.resolve('../tasteMatch.ts')],bundle:true,write:false,format:'cjs'}).outputFiles[0].text)(lib)
const {getMatchScores,rankMatch,matchFactIds,matchExplanation}=lib.exports
const cat=[
 ['a','IPA - American','alcoholic'],['b','IPA - American','alcoholic'],['c','IPA - American','alcoholic'],['d','IPA - American','alcoholic'],
 ['e','Лагер','alcoholic'],['f','Стаут','alcoholic'],['na','IPA','nonalcoholic'],['other','IPA','other'],
 ['alias','IPA - American','alcoholic','a']
].map(([id,style,beer_type,dot_parent])=>({id,name:id,style,beer_type,dot_parent}))
const row=(id,author,rating,extra={})=>({id:id+author,beer_id:id,beer_type:'alcoholic',author,rating,kind:'rating',created_at:'2027-01-01',...extra})
const list=[row('a','me',9),row('b','friend',8),row('c','me',3),row('e','friend',2),row('a','outsider',0),row('d','me',10,{kind:'checkin'})]
const pair=getMatchScores(list,cat,'me','friend','alcoholic')
assert.deepEqual([...pair.left.scores.keys()],['a','c'])
const matches=rankMatch(cat,pair)
assert(matches.every(m=>!['c','e','na','other','alias'].includes(m.product.id)))
assert.deepEqual(matches.map(m=>m.product.id),['a'],'low observed style scores should not recommend new sorts; direct positive may still qualify')
const good=getMatchScores([row('a','me',9),row('b','friend',8),row('c','me',2,{kind:'checkin'})],cat,'me','friend','alcoholic')
const result=rankMatch(cat,good)
assert(result.some(m=>m.product.id==='d'))
assert.equal(result.filter(m=>m.product.id==='alias').length,0)
assert(!result.some(m=>m.product.beer_type!=='alcoholic'))
assert(result.every(m=>m.left.value>=6.5&&m.right.value>=6.5))
assert.deepEqual(rankMatch(cat,getMatchScores(list,cat,'me','missing','alcoholic')),[])
const n=getMatchScores([row('na','me',9,{beer_type:'nonalcoholic'}),row('na','friend',8,{beer_type:'nonalcoholic'})],cat,'me','friend','nonalcoholic')
assert.equal(rankMatch(cat,n)[0].product.id,'na')
const cross=getMatchScores([row('e','me',9),row('f','friend',9)],cat,'me','friend','alcoholic')
assert.equal(rankMatch(cat,cross).length,0)
const tags={e:{flavor_tags:['malty']},f:{flavor_tags:['citrus']},d:{flavor_tags:['malty','citrus']}}
assert.equal(rankMatch(cat,cross,tags)[0].product.id,'d')
assert(matchExplanation(rankMatch(cat,cross,tags)[0]).includes('близки'))
const edit=getMatchScores([row('a','me',9),row('b','friend',8),row('a','me',4,{id:'later',score_changed_at:'2027-01-02'})],cat,'me','friend','alcoholic')
assert(!rankMatch(cat,edit).some(m=>m.product.id==='a'))
assert(matchFactIds(cat,good).includes('a'))
assert(matchFactIds(cat,good,2).length<=good.left.scores.size+good.right.scores.size+2)
console.log('Taste match: separate profiles, positive evidence, novelty, verified flavors, edits, types and shortlist OK')
