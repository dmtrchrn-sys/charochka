const {chromium}=require('playwright'),{setup}=require('./mobile-forms')
const assert=require('node:assert/strict')
const beers=[
 ['Жигулёвское непастеризованное (Рязань)','Светлое непастеризованное',4,'алк'],
 ['IPA','IPA - American',6],['Стаут','Стаут',7],['Безалкогольное','IPA',0.5,'nonalcoholic'],['Лимонад','Лимонад',0,'other'],['Тест',null,null],['Ноль','IPA',0,'nonalcoholic'],['NEIPA','NEIPA',6],['DIPA','DIPA',8]
].map(([name,style,abv,type],i)=>({name,style,abv,beer_type:i?type||'alcoholic':'alcoholic',id:'b'+i,brewery:'Хмелёфф',country:'Россия',abv_ceiling:i===3,created_by:null}))
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN})
 try{
 for(const w of [320,375,390,430]){
 const {page:p,errors}=await setup(b,w,844,47,34)
 await p.route('**/rest/v1/beer_catalog*',r=>r.fulfill({json:new URL(r.request().url()).searchParams.get('select')==='photo'?[]:beers}))
 await p.route('**/rest/v1/members*',r=>r.fulfill({json:[{id:'u1',nickname:'Максим',club_events:[],reviews:beers.map((v,i)=>({id:'r'+i,beer:v.name,beer_id:v.id,beer_type:v.beer_type,rating:8,created_at:'2026-12-01T00:00:00Z',author:'u1',note:'Хорошо'}))}]}))
 const requested=[]
 await p.route('**/rest/v1/beer_characteristics*',async r=>{
  const q=new URL(r.request().url()).searchParams
  const fields=q.get('select'),ids=q.get('beer_id').slice(4,-1).split(',')
  requested.push({fields,ids})
  if(w===320)return r.fulfill({status:403,json:{message:'denied'}})
  if(w===375&&!fields.includes('ingredients'))await new Promise(done=>setTimeout(done,350))
  const json=ids.filter(id=>['b1','b7','b8'].includes(id)).map(beer_id=>({beer_id,schema_version:1,flavor_tags:['citrus'],sensory:{sweetness:2},...(fields.includes('ingredients')?{ingredients:'Хмель',source:'label',checked_at:'2027-01-01'}:{})}))
  await r.fulfill({json}).catch(()=>{})
 })
 await p.reload()
 await p.locator('nav button').nth(1).click()
 const click=t=>p.getByRole('button',{name:t,exact:true}).first().click()
 assert.deepEqual(await p.locator('.club-filters button').allTextContents(),['Для тебя','Рейтинг','Каталог'])
 await click('Для тебя')
  await p.locator('.dna > summary').click()
 await p.locator('.dna-radar').waitFor()
 if(w!==320)await p.locator('.dna-radar [data-axis=fruit]').waitFor()
 assert.equal(await p.locator('.dna-radar [data-axis=ipa]').count(),0)
 assert.equal(await p.locator('.dna-style-circle').count(),3)
 assert.equal(await p.locator('.dna-radar-area').count(),0)
 assert(await p.locator('.dna').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 assert.match(await p.locator('.dna').innerText(),/Оценено сортов\s*6/)
 if(w===320)await p.locator('.dna [role=status]').waitFor()
 if(w>=390)await p.locator('.dna-tastes').getByText('Цитрусовое',{exact:true}).waitFor()
 await p.locator('.dna button').last().click()
 await p.waitForTimeout(w===375?450:100)
 assert.doesNotMatch(await p.locator('.dna').innerText(),/Цитрусовое/)
 assert(!requested[0].fields.includes('ingredients'))
 assert.equal(requested[0].ids.length,6)
 assert(!requested[0].ids.some(x=>['b3','b4','b6'].includes(x)))
 assert.match(await p.locator('.dna').innerText(),/Оценено сортов\s*2/)
 assert.equal(await p.locator('.dna-style-circle').count(),1)
 assert.equal(await p.locator('.dna-radar [data-axis]').count(),0)
 await click('Каталог')
 await click('Пиво')
 for(const i of w===390?[0,1,2,5,3,6,4]:[0]){
 if(i===3)await click('Б/А пиво')
 if(i===4)await click('Другое')
 await p.locator('.catalog-product .beer-row').filter({hasText:beers[i].name}).first().click()
 const spec=p.locator('.beer-spec')
 await spec.waitFor()
 if(i===1)await spec.getByText('Цитрусовое',{exact:true}).first().waitFor()
 const content=await spec.innerText()
 if(!i){assert.match(content,/Светлое/);assert.doesNotMatch(content,/Лагер/)}
 if(i===3)assert.match(content,/до 0,5%/)
 if(i===6)assert.match(content,/0%/)
 if(i===5)assert.match(content,/Крепость не указана/)
 if(i===4)assert.doesNotMatch(content,/Стиль/)
 if(await spec.locator('summary').count()){
  assert.equal(await spec.locator('details').getAttribute('open'),null)
  await spec.locator('summary').click()
 }
 if(i===1)assert.match(await spec.innerText(),/По данным этикетки/)
 assert(await p.locator('.beer-hero').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 if(!i&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/spec'+w+'.png'})
 await click('← Каталог')
 }
 assert(requested.every(q=>!q.fields.includes('field_evidence')&&!q.ids.includes('b4')))
 assert(requested.some(q=>q.fields.includes('ingredients')&&q.ids.length===1))
 assert.deepEqual(errors,[])
 await p.close()
 console.log(w,'OK')
 }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
