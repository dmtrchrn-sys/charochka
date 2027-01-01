// After npm run build, run with Playwright available: node tests/mobile-forms.js
// All requests, including the local HTML and the API, are intercepted. No real user or club data.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')
const root = path.resolve(__dirname,'..')
const sessionKey = 'sb-' + fs.readFileSync(path.join(root,'club.ts'),'utf8').match(/https:\/\/([^.]+)\.supabase/)[1] + '-auth-token'
const local = 'http://localhost:4178/'
const beer = {id:'b1',name:'OVI Original',brewery:'Пивоварни Бочкарёв',style:'Лагер',beer_type:'alcoholic',abv:4.7,country:'Россия',created_by:null}
const now = '2026-12-30T19:00:00Z'
async function setup(browser,width,height,top,bottom,standalone=false,iphone=false){
 const page = await browser.newPage({timezoneId:'Europe/Moscow',viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 if(iphone)await page.addInitScript(()=>{
  Object.defineProperty(navigator,'userAgent',{value:'iPhone'})
  Object.defineProperty(navigator,'standalone',{value:true})
  Object.defineProperty(screen,'height',{value:932})
 })
 page.setDefaultTimeout(4200)
 const writes=[],errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
  access_token:'mock',refresh_token:'mock',expires_at:2100000000,user:{id:'u1'}
 })),sessionKey)
 const reviews=[{id:'r1',author:'u1',created_at:now,beer:'Другой сорт',beer_type:'alcoholic',rating:8.5,note:'История',volume_ml:450,price:99.5}]
 const catalog=[beer,{...beer,name:'Другой сорт',id:'b2'},...Array.from({length:26},(_,i)=>({...beer,id:'extra'+i,name:'Другой '+i}))]
 await page.route('**/*',route=>{
  const req=route.request(), url=new URL(req.url()), table=url.pathname.split('/').pop()
  if(url.origin+'/'===local){
   if(!table)return route.fulfill({path:path.join(root,'index.html')})
   if(table==='app.js')return route.fulfill({path:path.join(root,table)})
   if(table==='app.css'){
    const css=fs.readFileSync(path.join(root,table),'utf8')
     .replace(/env\(safe-area-inset-top[^)]*\)/g,top+'px').replace(/env\(safe-area-inset-bottom[^)]*\)/g,bottom+'px')
    // Simulate a standalone launch with a stale dynamic height.
    if(standalone)return route.fulfill({body:css.replace(/display-mode:\s*standalone/g,'min-width:0px').replaceAll('100dvh','calc(100vh - 50px)'),contentType:'text/css'})
    return route.fulfill({body:css,contentType:'text/css'})
   }
   return route.fulfill({status:404,body:''})
  }
  if(!url.hostname.endsWith('.supabase.co'))return route.abort()
  if(['reviews','club_events'].includes(table)&&req.method()!=='GET'){
   writes.push([table,req.method(),req.postDataJSON()])
   return route.fulfill({status:200,json:{id:'r1'}})
  }
  if(table==='members')return route.fulfill({json:[{id:'u1',nickname:'Максим',reviews,club_events:[],admin:false}]})
  if(table==='beer_catalog')return route.fulfill({json:url.searchParams.get('select')==='photo'?[]:catalog})
  return route.fulfill({json:[]})
 })
 await page.goto(local)
 await page.locator('nav').waitFor()
 return {page,writes,errors}
}
async function tabLayout(page,bottom){
 const layout=await page.evaluate(()=>{
  const nav=document.querySelector('nav'), viewport=document.querySelector('.club-scroll')
  const buttons=Array.from(nav.children)
  const labels=buttons.map(btn=>{const r=document.createRange();r.selectNodeContents(btn.lastChild);return r.getBoundingClientRect().top+(btn.querySelector(".nav-caption")?2:0)-(btn.classList.contains("add-tab")?2:0)})
  const mask=getComputedStyle(viewport).maskImage
  return {mask,navMask:getComputedStyle(nav).maskImage,gap:innerHeight-nav.getBoundingClientRect().bottom,space:nav.getBoundingClientRect().top-viewport.getBoundingClientRect().bottom,
   overflow:viewport.scrollWidth-viewport.clientWidth,scroll:document.documentElement.scrollHeight-innerHeight,
   aligned:Math.max(...labels)-Math.min(...labels),fit:buttons.every(btn=>btn.scrollWidth<=btn.clientWidth+1)}
 })
 assert(layout.space>=6 && layout.gap>=bottom && layout.gap<=Math.max(bottom,18)+1,JSON.stringify(layout))
 assert(layout.mask.includes('linear-gradient') && layout.navMask==='none',JSON.stringify(layout))
 assert(layout.overflow<=1&&layout.scroll<=1&&layout.fit&&layout.aligned<=1,JSON.stringify(layout))
}
async function formTest(browser,view,mode){
 const [width,height,top,bottom]=view
 const {page:p,writes,errors}=await setup(browser,...view)
 const loc=s=>p.locator(s)
 const btn=(s,t)=>loc(s).getByRole('button',{name:t,exact:true})
 const scroll=()=>loc('.club-scroll').evaluate(el=>el.scrollTop)
 const fadeStart=()=>loc('.club-scroll').evaluate(el=>el.getBoundingClientRect().bottom-parseFloat(getComputedStyle(el).paddingBottom))
 const waitLayout=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))))
 const choose=async (name,label)=>{
  await loc('.portion:has(input[name='+name+']) .portion-toggle').click()
  const options=loc('.portion-options')
  const bounds=await options.boundingBox(),limit=await fadeStart()
  assert(bounds.y>=top-1 && bounds.y+bounds.height<=limit+1,JSON.stringify({bounds,limit}))
  await btn('.portion-options',label).click()
 }
 try{
 await tabLayout(p,bottom)
 await loc('nav .add-tab').click()
 await btn('.modes',mode).click()
 await loc('input[name=beer]').fill('OVI')
 await loc('.suggestion-card').first().click()
 await loc('.open-product').waitFor()
 await tabLayout(p,bottom)
 const submit=loc('.composer .cta')
 const initial=await submit.boundingBox(),nav=await loc('nav').boundingBox()
 console.log(width,mode,initial.y+initial.height<nav.y?'fits':'scrolls')
 if(height>=812)assert(initial.y+initial.height<=await fadeStart()+1)
 const isReview=mode==='Обзор', isCheckin=mode==='Отметка'
 if(isReview){
  await choose('volume_ml','330 мл')
  await loc('textarea[name=note]').fill('Вкус и аромат')
  await loc('input[name=price]').fill('149,90')
 }else if(isCheckin){
  await choose('consumed_volume_ml','1 л')
  await choose('quantity','3')
  await loc('[name=consumed_at]').fill('2026-12-29T20:15')
 }
 if(!isCheckin){
  await loc('[type=range]').focus()
  await p.keyboard.press('ArrowRight')
 }
 const values=()=>loc('.composer').evaluate(f=>[Object.fromEntries(new FormData(f)),f.querySelector('[type=range]')?.value])
 const before=await values()
 for(const method of ['button','browser']){
  await loc('.open-product').scrollIntoViewIfNeeded()
  await waitLayout()
  const y=await scroll()
  await loc(method==='button'?'.open-product .beer-thumb':'.open-product span:nth-child(2)').click()
  await loc('.beer-hero').waitFor()
  assert.equal(await loc('.beer-hero h1').innerText(),beer.name)
  const back=p.getByRole('button',{name:'← К '+({Обзор:'обзору',Отметка:'отметке',Оценка:'оценке'})[mode],exact:true})
  await back.waitFor()
  await waitLayout()
  assert.equal(await scroll(),0)
  if(method==='button')await back.click()
  else await p.goBack()
  await loc('.open-product').waitFor()
  await waitLayout()
  assert.deepEqual(await values(),before)
  assert(Math.abs(await scroll()-y)<2,JSON.stringify([await scroll(),y]))
  assert.equal(writes.length,0)
 }
 if(isReview)await loc('input[name=price]').fill('')
 await loc('.club-scroll').evaluate(el=>el.scrollTop=el.scrollHeight)
 const last=await submit.boundingBox()
 assert(last.y+last.height<=await fadeStart()+1)
 await submit.click()
 await loc('.feed-heading').waitFor()
 assert.equal(writes.length,1)
 const [table,method,record]=writes[0]
 assert.equal(table,isReview?'reviews':'club_events')
 assert.equal(method,'POST')
 assert.equal(record.beer,beer.name)
 if(isReview){
  assert.equal(record.volume_ml,330)
  assert.equal(record.price,null)
  assert.equal(record.note,'Вкус и аромат')
  assert(!('consumed_volume_ml' in record))
 }else{
  assert(!('volume_ml' in record))
  assert.equal(record.kind,isCheckin?'checkin':'rating')
 }
 if(isCheckin){
  assert.equal(record.consumed_volume_ml,1000)
  assert.equal(record.quantity,3)
  assert.equal(record.consumed_at,'2026-12-29T17:15:00.000Z')
 }else assert.equal(record.rating,8)
 assert.deepEqual(errors,[])
 }finally{await p.close()}
}
async function otherFlows(browser){
 const {page:p,writes,errors}=await setup(browser,390,844,47,34)
 const click=async t=>p.getByRole('button',{name:t,exact:true}).first().click()
 const loc=s=>p.locator(s)
 const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))))
 await loc('.entry-more summary').click()
 await click('Изменить')
 assert.equal(await loc('input[name=volume_ml]').inputValue(),'450')
 assert.equal(await loc('input[name=price]').inputValue(),'99.5')
 await loc('.edit-entry textarea').fill('Исправленный текст')
 await click('Сохранить изменения')
 await loc('.edit-entry').waitFor({state:'detached'})
 assert.deepEqual(writes.shift(),['reviews','PATCH',{note:'Исправленный текст',price:99.5,volume_ml:450}])
 await click('Подборка')
 await click('Каталог')
 await click('Пиво')
 await loc('.catalog-product').first().waitFor()
 const row=loc('.catalog-product .beer-row').nth(12)
 await row.scrollIntoViewIfNeeded()
 const originalY=await loc('.club-scroll').evaluate(el=>el.scrollTop)
 assert(originalY>0)
 await row.click()
 await click('← Каталог')
 await loc('.catalog-product').first().waitFor()
 await wait()
 assert(Math.abs(await loc('.club-scroll').evaluate(el=>el.scrollTop)-originalY)<2)
 for(const number of [3,4,0]){
  await loc('nav button').nth(number).click()
  await wait()
  await tabLayout(p,34)
 }
 await loc('nav .add-tab').click()
 await click('Обзор')
 await loc('input[name=beer]').fill('OVI')
 await loc('.suggestion-card').first().click()
 await loc('.clear-product').click()
 assert.equal(await loc('input[name=beer]').inputValue(),'')
 assert.equal(await loc('.beer-hero').count(),0)
 await loc('input[name=beer]').fill('OVI')
 await loc('.suggestion-card').first().click()
 await loc('.review-fields .portion-toggle').click()
 await click('Другой…')
 await loc('input[name=volume_ml]').fill('450')
 await loc('textarea[name=note]').fill('Тест')
 await loc('input[name=price]').fill('120,50')
 await loc('.open-product').click()
 await loc('.beer-hero').waitFor()
 await loc('.add-tab').click()
 await loc('.open-product').waitFor()
 assert.equal(await loc('input[name=volume_ml]').inputValue(),'450')
 await p.reload()
 await loc('nav .add-tab').click()
 await loc('.open-product').waitFor()
 assert.equal(await loc('input[name=volume_ml]').inputValue(),'450')
 assert.equal(await loc('[name=price]').inputValue(),'120,50')
 await loc('.custom-volume button').click()
 await loc('.review-fields .portion-toggle').click()
 await click('500 мл')
 await loc('.review-fields .portion-toggle').click()
 await click('Не указан')
 await click('Опубликовать обзор')
 await loc('.feed-heading').waitFor()
 assert.equal(writes[0][2].volume_ml,null)
 assert.equal(writes[0][2].price,120.5)
 assert.deepEqual(errors,[])
 await p.close()
 console.log('Old review, catalog scroll, other tabs, clear product, custom volume, reload, optional volume and decimal price: OK')
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
 try{
  const {page}=await setup(browser,430,932,59,34,true)
  for(const height of [932,844,932]){
   await page.setViewportSize({width:430,height})
   const nav=await page.locator('nav').boundingBox()
   assert(Math.abs(height-nav.y-nav.height-43)<1,'Unexpected gap below standalone navigation')
  }
  await page.close()
  // The screen is 932px tall but iOS can clip the WebView at 873px.
  for(const [height,inset,top=59] of [[873,34],[873,34,0],[882,34],[932,84],[932,34],[932,0]]){
   const {page:p}=await setup(browser,430,height,top,inset,true,true)
   const nav=await p.locator('nav').boundingBox()
   const gap=height-Math.round(nav.y+nav.height)
   assert.equal(gap,height===873 && top===59?0:inset+9)
   if(height===873)assert.equal(932-(top===0?59:0)-height+gap,top===0?43:59)
   assert.equal(await p.locator('nav').evaluate(n=>getComputedStyle(n).position),'fixed')
   const visible=await p.locator('nav button').evaluateAll(buttons=>buttons.map(button=>{
    const rect=button.getBoundingClientRect()
    return rect.bottom<=visualViewport.height && button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.bottom-8))
   }))
   assert.deepEqual(visible,[true,true,true,true,true])
   await p.setViewportSize({width:430,height:550})
   assert((await p.locator('nav').boundingBox()).y<550)
   await p.setViewportSize({width:430,height:932})
   // A stale visualViewport must not lift a fixed dock above the safe area.
   await p.evaluate(()=>{
    Object.defineProperty(visualViewport,'height',{value:873})
    visualViewport.dispatchEvent(new Event('resize'))
   })
   assert.equal(Math.round((await p.locator('nav').boundingBox()).y+nav.height),932-inset-9)
   await p.close()
  }
  console.log('iPhone startup and keyboard OK')
  await otherFlows(browser)
  for(const view of [[430,932,59,34],[375,812,44,34],[393,852,59,34],[440,956,62,34],[320,568,20,0],[390,844,47,34],[1280,860,0,0]]){
   for(const mode of ['Обзор','Отметка','Оценка'])await formTest(browser,view,mode)
  }
 }finally{await browser.close()}
}
module.exports={setup}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
