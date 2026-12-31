// Run after npm run build with Playwright. All requests use local test data.
const {setup}=require('./mobile-forms')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

async function test(browser,view){
 const {page:p,errors,writes}=await setup(browser,...view)
 const loc=s=>p.locator(s)
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 const capture=async name=>{if(process.env.PHOTO_SHOTS)await p.screenshot({path:process.env.PHOTO_SHOTS+'/'+name+view[0]+'.png'})}
 const checkPhoto=async (jpeg,aspect,limit)=>{
  assert(jpeg.startsWith('data:image/jpeg;base64,/9j/')&&jpeg.length<=limit)
  const dims=await p.evaluate(async src=>{
   const image=new Image()
   image.src=src
   await image.decode()
   const c=document.createElement('canvas'),ctx=c.getContext('2d')
   ctx.drawImage(image,0,0,1,1)
   return [image.width/image.height,...ctx.getImageData(0,0,1,1).data]
  },jpeg)
  assert(Math.abs(dims[0]-aspect)<.005)
  return dims
 }
 const png=await p.evaluate(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=1600;canvas.height=800
  const ctx=canvas.getContext('2d')
  for(const [i,c] of ['#ec6511','#f5cf70','#4f9b81','#173aaf'].entries()){
   ctx.fillStyle=c;ctx.fillRect(i*400,0,400,800)
   ctx.fillStyle='white';ctx.font='bold 180px system-ui';ctx.fillText(i+1,i*400+140,480)
  }
  return canvas.toDataURL().split(',')[1]
 })
 const choose=async selector=>{
  await loc(selector+' input[type=file]').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  await loc('dialog.photo-crop .cta:enabled').waitFor()
 }
 const products=[]
 let avatar=null,failNext=false,stamp=0
 await p.route('**/rest/v1/**',async route=>{
  const req=route.request(),url=new URL(req.url()),table=url.pathname.split('/').pop()
  const respond=json=>route.fulfill({status:200,json})
  if(req.method()==='GET'){
   const published=writes.find(([table,method])=>table==='reviews'&&method==='POST')?.[2]
   if(published&&table==='members'&&url.searchParams.get('select')?.includes('reviews!')){
    const {photo,...fields}=published
    const row={...fields,id:'r2',author:'u1',has_photo:!!photo,created_at:'2026-12-31T09:00:00Z'}
    return respond([{id:'u1',nickname:'Максим',reviews:[row],club_events:[],admin:false}])
   }
   if(published&&table==='reviews'&&url.searchParams.get('select')==='photo')return respond({photo:published.photo})
   if(table==='beer_catalog'){
    if(url.searchParams.get('select')==='photo')return respond(products.filter(row=>'eq.'+row.id===url.searchParams.get('id')).map(row=>({photo:row.photo})))
    return respond(products.map(({photo,...row})=>row))
   }
   if(table==='members'&&url.searchParams.get('select')==='id,avatar_photo')return respond([{id:'u1',avatar_photo:avatar}])
  }
  if(['POST','PATCH'].includes(req.method())&&['beer_catalog','members'].includes(table)){
   if(failNext){failNext=false;return route.fulfill({status:403,json:{message:'Test failure'}})}
   const data=req.postDataJSON()
   if(table==='members'){
    avatar=data.avatar_photo
    return respond({id:'u1',avatar_photo:avatar})
   }
   const row=req.method()==='POST'?{id:'new'+products.length,created_by:'u1'}:products.find(row=>'eq.'+row.id===url.searchParams.get('id'))
   Object.assign(row,data,{updated_at:String(++stamp)})
   if(req.method()==='POST')products.push(row)
   const {photo,...metadata}=row
   return respond(metadata)
  }
  return route.fallback()
 })
 try{
  // An iPhone returning from its picker can refresh the app before the photo is ready.
  await loc('nav .add-tab').click()
  await click('Обзор')
  if(view[0]===390){
   await choose('.review-attachment')
   await click('Применить')
   const first=await loc('.review-attachment img').getAttribute('src')
   await p.reload()
   await loc('nav .add-tab').click()
   assert.equal(await loc('.review-attachment img').getAttribute('src'),first)
   await click('Б/А пиво')
   await click('Алкогольное пиво')
   assert.equal(await loc('.review-attachment img').getAttribute('src'),first)
   await click('Удалить фото')
  }
  await loc('input[name=beer]').fill('Фото тест')
  await loc('.create-card-link').last().click()
  await choose('.create-beer')
  await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  await click('1:1')
  const box=await loc('.crop-frame').boundingBox()
  await p.mouse.move(box.x+box.width*.9,box.y+box.height/2)
  await p.mouse.down()
  await p.mouse.move(box.x+box.width*.1,box.y+box.height/2,{steps:7})
  await p.mouse.up()
  await capture('crop')
  await click('Применить')
  const source=await loc('.mini-photo img').getAttribute('src')
  const pixels=await checkPhoto(source,1,400000)
  assert(pixels[3]>pixels[1],'Drag should select the blue half')
  await choose('.create-beer')
  await click('Отмена')
  assert.equal(await loc('.mini-photo img').getAttribute('src'),source)
  await loc('.create-beer input[name=brewery]').fill('Тестовый завод')
  await capture('create')
  await p.reload()
  await loc('nav .add-tab').click()
  await loc('.create-card-link').last().click()
  assert.equal(await loc('.mini-photo img').getAttribute('src'),source)
  assert.equal(await loc('.create-beer input[name=brewery]').inputValue(),'Тестовый завод')
  failNext=true
  await click('Создать карточку и продолжить')
  await loc('.create-beer [role=alert]').waitFor()
  assert.equal(await loc('.mini-photo img').getAttribute('src'),source)
  await click('Создать карточку и продолжить')
  await loc('.open-product img').waitFor()
  assert.equal(products[0].photo,source)
  assert.equal(await loc('.open-product img').getAttribute('src'),source)
  await capture('review')
  await choose('.review-attachment')
  await click('3:4')
  await loc('.photo-crop input[type=range]').focus()
  await p.keyboard.press('ArrowRight')
  await click('Применить')
  const review=await loc('.review-attachment img').getAttribute('src')
  await checkPhoto(review,.75,400000)
  await capture('attached')
  await loc('[name=note]').fill('Вкус мягкий, с лёгкой горчинкой. В аромате немного цитрусов. Попробовал бы ещё раз.')
  await loc('.open-product').click()
  assert.equal(await loc('.beer-hero-photo img').getAttribute('src'),source)
  await click('Редактировать карточку')
  await loc('.photo-tools .recrop').click()
  await click('4:3')
  await click('Применить')
  await click('Сохранить изменения')
  await loc('.open-product img').waitFor()
  assert.equal(await loc('.open-product img').getAttribute('src'),products[0].photo)
  await checkPhoto(products[0].photo,4/3,400000)
  assert.equal(await loc('.review-attachment img').getAttribute('src'),review)
  await p.reload()
  await loc('nav .add-tab').click()
  assert.equal(await loc('.review-attachment img').getAttribute('src'),review)
  await click('Опубликовать обзор')
  await loc('.feed-heading').waitFor()
  assert.equal(writes.at(-1)[2].photo,review)
  assert.equal(await loc('.picture img').getAttribute('src'),review)
  await loc('.review-event .beer-thumb img').waitFor()
  assert.equal(await loc('.review-event .beer-thumb img').getAttribute('src'),products[0].photo)
  assert(await loc('.review-event>.picture+.beer-title+p').isVisible())
  await capture('feed')
  await loc('.review-event>.beer-title').evaluate(el=>el.scrollIntoView({block:'center'}))
  await capture('post')
  await loc('.entry-more summary').click()
  await click('Изменить')
  await loc('.edit-entry .recrop').click()
  await click('1:1')
  await click('Применить')
  await click('Сохранить изменения')
  await loc('.edit-entry').waitFor({state:'detached'})
  await checkPhoto(writes.at(-1)[2].photo,1,400000)
  // Save a Pivatar even when the first upload fails, then check both profile and navigation.
  await loc('nav button').last().click()
  await loc('.photo-edit').click()
  await choose('.pivatar')
  await capture('avatar')
  const area=await loc('.crop-frame').boundingBox()
  const cdp=await p.context().newCDPSession(p)
  const pinch=(type,offset)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:offset?[-1,1].map((dir,id)=>({
   x:area.x+area.width/2+dir*offset,y:area.y+area.height/2,id:id+1})):[]})
  await pinch('touchStart',25)
  await pinch('touchMove',48)
  await pinch('touchEnd',0)
  await cdp.detach()
  assert(Number(await loc('.photo-crop input[type=range]').inputValue())>1.5)
  await click('Сбросить')
  assert.equal(await loc('.photo-crop input[type=range]').inputValue(),'1')
  failNext=true
  await click('Сохранить Пиватар')
  await p.getByText('Не удалось сохранить Пиватар.',{exact:false}).waitFor()
  const preview=await loc('.pivatar .avatar img').getAttribute('src')
  await click('Повторить сохранение')
  await p.getByText('Пиватар сохранён').waitFor()
  assert.equal(avatar,preview)
  await checkPhoto(avatar,1,100000)
  assert.equal(await loc('nav .avatar img').getAttribute('src'),avatar)
  await p.reload()
  await loc('nav .avatar img').waitFor()
  await loc('nav button').last().click()
  assert.equal(await loc('.pivatar .avatar img').getAttribute('src'),avatar)
  await click('Подборка')
  await click('Каталог')
  await click('＋ Добавить напиток в каталог')
  await loc('.create-beer [name=name]').fill('Фото тест')
  await choose('.create-beer')
  await click('Применить')
  await click('Добавить в каталог')
  await loc('.create-beer [role=alert]').waitFor()
  assert.equal(products.length,1)
  await loc('.create-beer [name=name]').fill('Новое название')
  await click('Добавить в каталог')
  await loc('.catalog-product img').first().waitFor()
  await checkPhoto(products[1].photo,2,400000)
  assert.equal(await loc('.catalog-product img').first().getAttribute('src'),products[1].photo)
  assert.deepEqual(errors,[])
  console.log(view[0],'OK: drag, zoom, cancellation, draft, retry, reload, product creation and editing, review, Pivatar, duplicates')
 }catch(e){await capture('failed');throw e}
 finally{await p.close()}
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
 try{for(const view of [[390,844,47,34],[320,568,20,0],[430,932,59,34]])await test(browser,view)}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
