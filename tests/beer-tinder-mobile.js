const {chromium}=require('playwright'),{setup}=require('./mobile-forms')
const assert=require('node:assert/strict')
const catalog=Array.from({length:9},(_,i)=>({id:'b'+i,name:'Тестовый сорт '+i,brewery:'Тестовая пивоварня',country:'Россия',style:i%2===0?'Лагер':'IPA',beer_type:i===8?'nonalcoholic':'alcoholic',abv:i===8?0.5:5,created_by:null}))
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
 try{for(const w of [320,375,390,430]){
 const {page:p,errors,writes}=await setup(browser,w,w===430?932:844,47,34,w===430,w===430)
 const votes=new Map()
 const totals=()=>catalog.map((b,i)=>({beer_id:b.id,likes:(i<8?i+1:0)+(votes.get(b.id)?.liked===true?1:0),dislikes:(i<8?8-i:0)+(votes.get(b.id)?.liked===false?1:0)}))
 await p.route('**/rest/v1/beer_catalog*',r=>r.fulfill({json:new URL(r.request().url()).searchParams.get('select')==='photo'?[]:catalog}))
 await p.route('**/rest/v1/beer_swipes*',r=>{
  const req=r.request()
  if(req.method()==='POST'){
   const {beer_id,liked,owner}=req.postDataJSON()
   assert.equal(owner,'u1');assert.equal(typeof liked,'boolean')
   const vote={beer_id,liked,voted_at:new Date().toISOString()};votes.set(beer_id,vote)
   return r.fulfill({json:vote})
  }
  if(req.method()==='DELETE'){
   const id=new URL(req.url()).searchParams.get('beer_id').slice(3);votes.delete(id);return r.fulfill({json:[{beer_id:id}]})
  }
  return r.fulfill({json:[...votes.values()]})
 })
 await p.route('**/rest/v1/rpc/beer_tinder_totals*',r=>r.fulfill({json:totals()}))
 await p.reload();await p.locator('nav button').nth(1).click();await p.getByRole('button',{name:'Для тебя',exact:true}).click()
  await p.locator('.beer-tinder > summary').click()
 const panel=p.locator('.beer-tinder'),card=panel.locator('.tinder-swipecard')
 await card.waitFor()
 const first=await card.getAttribute('data-beer-id')
 await panel.getByRole('button',{name:'Нравится',exact:true}).click()
 await p.waitForFunction(id=>document.querySelector('.tinder-swipecard')?.dataset.beerId!==id,first)
 assert.equal(votes.get(first).liked,true)
 const second=await card.getAttribute('data-beer-id')
 await card.scrollIntoViewIfNeeded()
 const rect=await card.boundingBox()
 if(w===430){
  const client=await p.context().newCDPSession(p)
  const y=Math.round(rect.y+rect.height/3),x=Math.round(rect.x+rect.width*.75)
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  for(let i=1;i<=5;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-18*i,y}]})
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await client.detach()
 }else{
  await p.mouse.move(rect.x+rect.width*.75,rect.y+rect.height/3);await p.mouse.down();await p.mouse.move(rect.x+rect.width*.75-90,rect.y+rect.height/3,{steps:7});await p.mouse.up()
 }
 await p.waitForFunction(id=>document.querySelector('.tinder-swipecard')?.dataset.beerId!==id,second)
 assert.equal(votes.get(second).liked,false)
 await panel.locator('.tinder-top table').first().waitFor()
 assert.equal(await panel.locator('.tinder-top').first().locator('tr').count(),5)
 assert.equal(await panel.locator('.tinder-top').last().locator('tr').count(),5)
 assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 if(w===430&&process.env.TINDER_SHOT){await panel.locator('.tinder-game').evaluate(e=>document.querySelector('.club-scroll').scrollTop+=e.getBoundingClientRect().top-180);await p.screenshot({path:process.env.TINDER_SHOT});if(process.env.TINDER_RANK_SHOT){await panel.locator('.tinder-club-title').evaluate(e=>document.querySelector('.club-scroll').scrollTop+=e.getBoundingClientRect().top-115);await p.screenshot({path:process.env.TINDER_RANK_SHOT})}}
 await panel.getByRole('button',{name:'Отменить последний'}).click()
 await p.waitForFunction(id=>document.querySelector('.tinder-swipecard')?.dataset.beerId===id,second)
 assert(!votes.has(second))
 await panel.getByRole('button',{name:'Б/А',exact:true}).click()
 await card.getByText('Тестовый сорт 8',{exact:true}).waitFor()
 await panel.getByRole('button',{name:'Карточка напитка'}).click()
 await p.locator('.beer-hero').waitFor()
 await p.getByRole('button',{name:'← Для тебя',exact:true}).click()
 await card.getByText('Тестовый сорт 8',{exact:true}).waitFor()
 assert.equal(writes.length,0);assert.deepEqual(errors,[])
 await p.close();console.log(w,'Tinder OK')
 }}finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
