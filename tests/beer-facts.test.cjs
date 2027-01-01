const {test}=require('node:test')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const lib={}
new Function('module','require',buildSync({entryPoints:[require.resolve('../useBeerFacts.ts')],bundle:true,external:['react'],write:false,format:'cjs'}).outputFiles[0].text)(lib,require)
const {loadFacts,profileFields,detailFields}=lib.exports
test('DNA reads unique IDs in small batches, excluding unknown versions and unrelated IDs',async()=>{
 const ids=Array.from({length:83},(_,i)=>String(i))
 const sizes=[]
 const result=await loadFacts([...ids,...ids],'profile',async(batch,fields)=>{
  sizes.push(batch.length)
  assert.equal(fields,profileFields)
  assert.doesNotMatch(fields,/ingredients|evidence|source_url|photo/)
  return [...batch,'extra'].map(beer_id=>({beer_id,schema_version:beer_id==='2'?2:1}))
 },new AbortController().signal)
 assert.deepEqual(sizes,[40,40,3])
 assert.equal(Object.keys(result).length,82)
 assert.equal(result.extra,undefined)
 assert.equal(result['2'],undefined)
})
test('Empty and cancelled queries never read the database', async()=>{
 let calls=0
 const controller=new AbortController()
 const read=async()=>{calls++;return []}
 await loadFacts([],'profile',read,controller.signal)
 controller.abort()
 await assert.rejects(loadFacts(['1'],'detail',read,controller.signal),{name:'AbortError'})
 assert.equal(calls,0)
 assert.match(detailFields,/ingredients/)
 assert.doesNotMatch(detailFields,/field_evidence|source_url/)
})
