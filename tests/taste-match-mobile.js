const {chromium}=require('playwright'),{setup}=require('./mobile-forms')
const assert=require('node:assert/strict')
const catalog=[
 ['a','Тестовый лагер №1','Лагер',4.8],['b','Тестовый лагер №2','Лагер',4.7],
 ['c','Тестовый лагер №3','Лагер',5],['d','Тестовый лагер №4','Лагер',4.5],
 ['e','Тестовый стаут','Стаут',6],['na','Тестовое Б/А','Лагер',0.5,'nonalcoholic']
].map(([id,name,style,abv,beer_type])=>({id,name,style,abv,beer_type:beer_type||'alcoholic',brewery:'Тестовая пивоварня',country:'Россия',created_by:null}))
const rating=(author,id,score)=>({id:author+id,author,beer_id:id,beer:catalog.find(b=>b.id===id).name,beer_type:catalog.find(b=>b.id===id).beer_type,rating:score,created_at:'2027-01-01T00:00:00Z',note:null})
const members=[
 {id:'u1',nickname:'Максим',reviews:[rating('u1','a',9),rating('u1','b',8.5),rating('u1','na',8)],club_events:[]},
 {id:'u2',nickname:'Даниил',reviews:[rating('u2','a',8.5),rating('u2','b',9),rating('u2','na',9)],club_events:[]},
 {id:'u3',nickname:'Михаил',reviews:[],club_events:[]}
]
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
 try{
  for(const w of [320,375,390,430]){
   const {page:p,errors,writes}=await setup(browser,w,w===430?932:844,47,34,w===430,w===430)
   await p.route('**/rest/v1/beer_catalog*',r=>r.fulfill({json:new URL(r.request().url()).searchParams.get('select')==='photo'?[]:catalog}))
   await p.route('**/rest/v1/members*',r=>r.fulfill({json:members}))
   await p.route('**/rest/v1/beer_characteristics*',r=>{
    const ids=new URL(r.request().url()).searchParams.get('beer_id').slice(4,-1).split(',')
    return r.fulfill({json:ids.map(beer_id=>({beer_id,schema_version:1,flavor_tags:['malty','grainy']}))})
   })
   await p.reload()
   await p.locator('nav button').nth(1).click()
   await p.getByRole('button',{name:'Для тебя',exact:true}).click()
  await p.locator('.taste-match > summary').click()
   const panel=p.locator('.taste-match'),select=panel.getByRole('combobox',{name:'Выбрать собутыльника'}),refresh=panel.getByRole('button',{name:'Обновить выбор'})
   await panel.waitFor()
   assert.deepEqual(await p.locator('.dna,.beer-tinder,.taste-match').evaluateAll(nodes=>nodes.map(e=>e.classList.contains('dna')?'dna':e.classList.contains('beer-tinder')?'tinder':'match')),['dna','tinder','match'])
   assert(await panel.locator('.match-avatar').first().evaluate(e=>e.getBoundingClientRect().width>=44))
   assert.equal(await select.locator('option').count(),3)
   assert.equal(await refresh.isDisabled(),true)
   await select.selectOption('u2')
   await panel.locator('.match-product').waitFor()
   assert.match(await panel.innerText(),/Даниил/)
   assert(await panel.locator('.match-product .beer-thumb').evaluate(e=>e.getBoundingClientRect().height<=72))
   assert(await panel.locator('.match-product').evaluate(e=>e.getBoundingClientRect().width<=e.parentElement.clientWidth*.53))
   const first=await panel.locator('.match-product strong').textContent()
   await refresh.click()
   const second=await panel.locator('.match-product strong').textContent()
   assert.notEqual(first,second)
   assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   assert(await panel.locator('.match-people').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   if(w===430&&process.env.MATCH_SHOT){await panel.evaluate(e=>document.querySelector('.club-scroll').scrollTop+=e.getBoundingClientRect().top-140);await p.screenshot({path:process.env.MATCH_SHOT})}
   await panel.locator('.match-product').click()
   await p.locator('.beer-hero').waitFor()
   await p.getByRole('button',{name:'← Для тебя',exact:true}).click()
   await panel.locator('.match-product').waitFor()
   assert.equal(await select.inputValue(),'u2')
   assert.equal(await panel.locator('.match-product strong').textContent(),second)
   await panel.getByRole('button',{name:'Б/А',exact:true}).click()
   await panel.getByText('Тестовое Б/А',{exact:true}).waitFor()
   assert(await refresh.isDisabled())
   await select.selectOption('u3')
   await panel.getByText('Пока мало оценок у одного из вас.').waitFor()
   assert(await refresh.isDisabled())
   assert.equal(writes.length,0)
   assert.deepEqual(errors,[])
   await p.close()
   console.log(w,'Taste match OK')
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
