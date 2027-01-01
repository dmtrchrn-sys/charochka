const {chromium}=require('playwright'),{setup}=require('./mobile-forms')
const assert=require('node:assert/strict')
const day='2027-01-01'
const questions=[
 {position:496,kind:'country',beer_id:'b1',clue:'OVI Original',options:['Германия','Россия','Чехия','Бельгия']},
 {position:497,kind:'style',beer_id:'b1',clue:'OVI Original',options:['Лагер','IPA','Пшеничное','Саур']},
 {position:498,kind:'finish',beer_id:'b1',clue:'OVI Original',options:['4%','5%','6%','4,7%']},
 {position:499,kind:'odd',beer_id:'b1',clue:'OVI Original',options:['Пивоварня с очень длинным названием для проверки мобильного экрана','Пивоварни Бочкарёв','Тестовая','Бета']},
 {position:500,kind:'label',beer_id:'b1',clue:'Пивоварни Бочкарёв · Россия · Лагер',options:['OVI Original','Другой сорт','Напиток','Другой 2']}
]
const correct=[2,1,4,2,1]
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
 try{for(const w of [320,375,390,430]){
  const {page:p,errors,writes}=await setup(browser,w,w===430?932:844,47,34,w===430,w===430)
  const answers=new Map()
  const state=start=>{
   const points=[...answers.values()].filter(a=>a.correct).length
   return {day,total:500,answered:answers.size+495,points,question:start||answers.size?questions[answers.size]||null:null,leaders:answers.size?[{place:1,member_id:'u1',nickname:'Максим',points,answered:answers.size}]:[]}
  }
  await p.route('**/rest/v1/rpc/beer_expert_state*',r=>r.fulfill({json:state(r.request().postDataJSON()?.p_start)}))
  await p.route('**/rest/v1/rpc/beer_expert_answer*',r=>{
   const {p_day,p_position,p_choice}=r.request().postDataJSON()
   assert.equal(p_day,day);assert.equal(p_position,answers.size+496)
   const actual=p_choice-([498,499].includes(p_position)?4:0);const res={choice:actual,correct_index:correct[p_position-496],correct:actual===correct[p_position-496],beer_name:'OVI Original',beer_type:'alcoholic'}
   answers.set(p_position,res)
   return r.fulfill({json:{...res,state:state(true)}})
  })
  await p.reload();await p.locator('nav button').nth(1).click();await p.getByRole('button',{name:'Для тебя',exact:true}).click()
  await p.locator('.beer-expert > summary').click()
  const panel=p.locator('.beer-expert')
  await panel.waitFor()
  assert.deepEqual(await p.locator('.dna,.beer-expert,.beer-tinder,.taste-match').evaluateAll(nodes=>nodes.map(e=>e.className.split(' ')[1])),['dna','beer-expert','beer-tinder','taste-match'])
  await panel.getByRole('button',{name:'Начать викторину'}).click()
  await panel.getByText('Вопрос 496 из 500').waitFor()
  await panel.locator('.expert-options button').nth(1).click()
  await panel.getByText('Верно! +1 балл').waitFor()
  assert.equal(await panel.locator('.expert-options button.correct').count(),1)
  assert.equal(await panel.locator('.expert-options button:enabled').count(),0)
  await panel.getByRole('button',{name:'Следующий вопрос'}).click()
  await panel.getByText('Вопрос 497 из 500').waitFor()
  await panel.locator('.expert-options button').nth(1).click()
  await panel.getByText('Не угадал').waitFor()
  assert.equal(await panel.locator('.expert-options button.wrong').count(),1)
  // Leaving and returning resumes from server state, without repeating a question.
  await p.locator('nav button').first().click();await p.locator('nav button').nth(1).click()
  if(!await panel.isVisible())await p.getByRole('button',{name:'Для тебя',exact:true}).click()
  await panel.getByText('Вопрос 498 из 500').waitFor()
  for(let n=2;n<5;n++){
   await panel.locator('.expert-options button').nth(correct[n]-1).click()
   await panel.getByText('Верно! +1 балл').waitFor()
   assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   assert(await panel.locator('.expert-options').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   if(w===430&&n===3&&process.env.EXPERT_SHOT){await panel.evaluate(e=>document.querySelector('.club-scroll').scrollTop+=e.getBoundingClientRect().top-135);await p.screenshot({path:process.env.EXPERT_SHOT})}
   await panel.getByRole('button',{name:n===4?'Результат':'Следующий вопрос'}).click()
  }
  await panel.getByText('Все 500 вопросов пройдены!').waitFor()
  assert.equal(answers.size,5);assert.match(await panel.innerText(),/Твой результат: 4 из 500.*Скоро будут новые вопросы/)
  assert.match(await panel.locator('.expert-ranking').innerText(),/Максим · ты/)
  await panel.getByRole('button',{name:'Проверить новые вопросы'}).click()
  await panel.getByText('Все 500 вопросов пройдены!').waitFor()
  assert.equal(writes.length,0);assert.deepEqual(errors,[])
  await p.close();console.log(w,'Beer expert OK')
 }}finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
