// Local Playwright test, no network or Telegram traffic.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {setup}=require('./mobile-forms')
async function test(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
 try{
  const {page:p,errors}=await setup(browser,375,812,44,34)
  const id='321f953a-4bcd-4a20-8aa9-0409e880ca58'
  const url='http://localhost:4178/?review='+id
  const review={id,author:'u1',created_at:'2026-12-30T19:00:00Z',beer:'OVI Original',beer_type:'alcoholic',rating:8,note:'Нужный обзор'}
  await p.route('**/rest/v1/members*',r=>r.fulfill({json:[{id:'u1',nickname:'Максим',reviews:[review],club_events:[]}]}))
  await p.route('**/auth/v1/token*',r=>r.fulfill({json:{access_token:'mock',refresh_token:'mock',expires_in:3600,user:{id:'u1'}}}))
  await p.addInitScript(()=>{
   if(location.search.includes('login-test'))localStorage.clear()
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}})
  })
  await p.goto(url+'&v=login-test')
  await p.locator('input[name=login]').waitFor()
  assert.equal(await p.locator('.review').count(),0)
  await p.locator('input[name=login]').fill('Максим')
  await p.locator('input[name=password]').fill('mock-test')
  await p.getByRole('button',{name:'Войти',exact:true}).click()
  await p.locator('.reply').waitFor()
  assert.equal(await p.locator('.review-event>p').innerText(),review.note)
  await p.locator('.review-link button').click()
  assert.equal(await p.evaluate(()=>window.copied),url)
  await p.locator('.beer-title-link').click()
  await p.getByRole('button',{name:'← Обсуждение'}).click()
  await p.locator('.reply').waitFor()
  await p.locator('.discussion-head>button').click()
  await p.locator('.feed-heading').waitFor()
  assert.equal(new URL(p.url()).search,'')
  await p.goto(url.replace('321f','721f'))
  await p.getByText('Обзор удалён или недоступен.').waitFor()
  assert.equal(await p.locator('.reply').count(),0)
  await p.goto(url)
  await p.locator('.reply').waitFor()
  assert.equal(await p.locator('.review-event>p').innerText(),review.note)
  assert.deepEqual(errors,[])
  console.log('OK: signed-out link, login, copy, product, back, deleted review, signed-in link')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
