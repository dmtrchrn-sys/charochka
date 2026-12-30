// Optional browser regression test. Build app.js first, then run from the repo root
// with Playwright and its WebKit browser available: node scripts/check-portions.cjs
// All HTTP requests are handled locally, including auth and write operations.
const {chromium,webkit,devices}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
const platform=process.argv[2]||'webkit'
const b=await(platform==='webkit'?webkit.launch():chromium.launch({channel:'chrome'}))
let p
try{
p=await b.newPage({...devices['iPhone 13'],serviceWorkers:'block'})
p.setDefaultTimeout(6000)
const errors=[],posts=[]
const products=['Моршанское светлое','Балтика №3 Классическое','OVI Original','Жигулёвское светлое (Рязань)','Хадыженское']
 .map((name,i)=>({name,id:'sample-'+i,beer_type:'alcoholic',style:'Светлое',brewery:'Тест',country:'Россия',aliases:[],created_at:new Date().toISOString()}))
const id='22222222-1111-1111-1111-111111111111'
const user={id,app_metadata:{},user_metadata:{},role:'authenticated',aud:'authenticated'}
const now=new Date().toISOString()
p.on('pageerror',err=>errors.push(err.message))
await p.route("**/*",async r=>{
const req=r.request(),url=new URL(req.url()),path=url.pathname
if(url.hostname==='localhost'){
 let f=path.slice(1)||'index.html'
 if(['app.js','index.html','app.css','mug-192.png'].includes(f))return r.fulfill({path:f})
 return r.fulfill({status:404})
}
const headers={'access-control-allow-origin':'https://localhost','access-control-allow-headers':req.headers()['access-control-request-headers']||'*','access-control-allow-methods':'POST, GET, PATCH, OPTIONS, DELETE','access-control-allow-credentials':'true'}
const send=json=>r.fulfill({json,headers})
if(req.method()==='OPTIONS')return r.fulfill({status:204,headers})
if(path.endsWith('/auth/v1/token'))return send({user,token_type:'bearer',access_token:'local-fixture',refresh_token:'local-only',expires_in:3600})
if(path.endsWith('/auth/v1/user'))return send(user)
if(!path.startsWith('/rest/v1/'))return r.abort()

if(path.endsWith('/members'))return send([{id,nickname:'Проверка',admin:false,last_seen_at:now}])
if(path.endsWith('/beer_catalog')){let offset=Number(url.searchParams.get('offset')||0);return send(products.slice(offset,offset+500))}
if(path.endsWith('/club_events')){
 if(req.method()==='POST'){posts.unshift({...req.postDataJSON(),author:id,id:require('crypto').randomUUID(),created_at:now});return send(null)}
 return send(posts)
}
return send([])
})
await p.goto('https://localhost/')
const nav=t=>p.locator('nav button').filter({hasText:t}).click()
const txt=t=>p.getByText(t,{exact:true}).and(p.locator(':visible')).last()
await p.locator('[name=login]').fill('Тест123')
await p.locator('[name=password]').fill('TEST-ONLY')
await txt('Войти').click()
await p.locator('nav').waitFor()
await nav('Подборка')
assert.deepEqual(await p.locator('.club-filters button').allTextContents(),['Рейтинг','Для тебя','Каталог'])
await txt('Для тебя').click()
await txt('В разработке').waitFor()
await txt('Каталог').click()
await p.locator('input:visible').first().waitFor()
const input=p.locator('input:visible').first()
for(const [q,expected] of [['Балтика 3','Балтика'],['Моршанское','Моршанское'],['OVI','OVI'],['жигуль Рязань','Жигулёвское'],['Хадыженское','Хадыженское']]){
 await input.fill(q)
 await p.locator('.catalog-product b').filter({hasText:expected}).first().waitFor()
}
await nav('Добавить')
const select=async(n,i)=>{await p.locator('.portion-toggle').nth(n).click();await p.locator('.portion-options button').nth(i).click()}
const quantity=p.locator('.portion-toggle').nth(1)
assert.equal(await quantity.innerText(),'1')
await select(1,4);await select(0,0)
await p.locator('.composer input[name=beer]').fill('Моршанское')
await p.locator('.suggestion-card').first().click()
await txt('Бахнул').click();await txt('5 × 330 мл').waitFor()
assert.equal(posts.length,1);assert.equal(posts[0].quantity,5);assert.equal(posts[0].consumed_volume_ml,330)
await nav('Пивомер');assert.equal(await p.locator('.meter-day strong').innerText(),'1,65 л')
await nav('Добавить');assert.equal(await quantity.innerText(),'1')
await p.locator('.repeat110').click();await p.locator('.checkin-amount').nth(1).waitFor()
assert.equal(posts.length,2);assert.equal(posts[1].quantity,5)
await nav('Пивомер');assert.equal(await p.locator('.meter-day strong').innerText(),'3,3 л')
assert.equal(await p.locator('.day-mugs svg').count(),6)
await p.reload();await p.locator('nav').waitFor()
console.log('Session restored after check-in and repeat,',platform)
assert.equal(errors.length,0)
}finally{await b.close()}
})()