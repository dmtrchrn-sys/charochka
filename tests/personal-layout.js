const {chromium}=require('playwright')
const {setup}=require('./mobile-forms')
const assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']})
 try{
  for(const [w,h,top,bottom] of [[430,932,59,34],[390,844,47,34],[375,812,44,34],[320,568,20,0]]){
   const {page,errors}=await setup(browser,w,h,top,bottom,true,true)
   await page.locator('nav button').nth(1).click()
   await page.getByText('Для тебя',{exact:true}).first().click()
   const cards=page.locator('.personal-sections>details')
   await cards.first().waitFor()
   const boxes=await cards.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()))
   const dock=await page.locator('nav').boundingBox()
   const last=boxes.at(-1)
   console.log(w,boxes.map(b=>b.height),dock.y-last.bottom)
   assert.equal(boxes.length,5)
   assert(boxes.every((b,i)=>Math.abs(b.height-last.height)<1 && b.right<=w && (!i || Math.abs(b.y-boxes[i-1].bottom-(boxes[1].y-boxes[0].bottom))<1)))
   assert.equal(Math.round(h-dock.y-dock.height),bottom+9)
   if(h>=812)assert(Math.abs(dock.y-last.bottom-22)<1)
   await cards.last().locator('summary').click()
   assert(await cards.last().evaluate(n=>n.open))
   assert.deepEqual(await page.locator('nav').boundingBox(),dock)
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
