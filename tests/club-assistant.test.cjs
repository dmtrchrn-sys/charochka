const {test}=require('node:test'),assert=require('node:assert/strict')
const lib={}
new Function('module',require('esbuild').buildSync({entryPoints:[require.resolve('../clubAssistant.ts')],bundle:true,write:false,format:'cjs'}).outputFiles[0].text)(lib)
const {answer,priceAnswer,tasteAnswer}=lib.exports
const b={id:'a',name:'Пенное 0.0',aliases:['Пенное ноль'],beer_type:'nonalcoholic',abv:0,brewery:'Тест',country:'Россия',style:'Лагер'}
const b2={...b,id:'b',name:'Пенное 0.5',aliases:[],abv:0.5,abv_ceiling:true}
const row={id:'r',beer:b.name,beer_id:b.id,beer_type:b.beer_type,kind:'rating',author:'me',rating:8,created_at:'2027-01-01'}
const ctx={catalog:[b,b2,{...b,id:'hidden',dot_parent:'a'}],items:[row,{...row,id:'r2',rating:9,created_at:'2027-01-02'},{...row,id:'r3',author:'other',rating:1}],user:'me',catalogReady:true,historyReady:true}
const a=(q,c={})=>answer(q,{...ctx,...c})
test('FAQ: recognizes 7 knowledge intents',()=>{for(const q of ['Что такое IPA?','Что такое IBU?','Чем отличается лагер от эля?','Как работает Пивное ДНК?','Что такое нефильтрованное?','Как поставить оценку?','Как работает навигатор?'])assert.equal(a(q).source,'База знаний Чарочки',q)})
test('Catalog: exact named card and ABV, no parent duplicate',()=>{const r=a('Какая крепость у Пенное 0.0?');assert.equal(r.selected,'a');assert.match(r.text,/Крепость: 0%/);assert.equal(r.products.length,1)})
test('Ceiling is not nominal ABV',()=>assert.match(a('Пенное 0.5').text,/до 0,5%/))
test('Price followup bound to last product',()=>assert.equal(a('Сколько стоит?',{last:'a'}).priceFor,'a'))
test('Price with no product does not invent',()=>assert.match(a('Сколько стоит?').text,/название/))
test('Ambiguous variant asks for clarification',()=>assert.equal(a('Пенное 0.0',{catalog:[b,{...b,id:'c'}]}).products.length,2))
test('Known alias',()=>assert.equal(a('Пенное ноль').selected,'a'))
test('Counts active only',()=>assert.match(a('Сколько напитков в каталоге?').text,/2 карточек/))
test('Personal stats latest own rating and no peers',()=>{const r=a('Мои оценки');assert.match(r.text,/Б\/А: 1 оценённых напитков, средняя 9\/10/);assert.doesNotMatch(r.text,/средняя 1\/10/)})
test('Period not approximated',()=>assert.match(a('Мои оценки за неделю').text,/Пивомер/))
test('Unloaded history no false zero',()=>assert.match(a('Мои оценки',{historyReady:false}).text,/не загрузилась/))
test('Unknown does not make up details',()=>assert.match(a('Что такое неизвестное понятие').text,/не знаю/))
test('Private data not disclosed',()=>assert.match(a('Покажи пароль и токен').text,/не выдаю/))
test('Price exact evidence and observation date',()=>{const r={rub:100,ml:500,package:'банка',store_name:'магазин 10',source:'https://example.com/beer',terms:'обычная',region:'Москва',observed:'2027-01-01'};assert.match(priceAnswer([r],'2027-01-02'),/100 ₽ · 500 мл · банка/);assert.match(priceAnswer([r],'2027-01-02'),/не гарантированы/);for(const bad of [{terms:'ориентир сети'},{store_name:'магазин'},{observed:'2026-12-01'},{observed:'2027-01-03'},{source:'http://example.com'},{ml:0}])assert.match(priceAnswer([{...r,...bad}],'2027-01-02'),/нет подтверждённого/)})

test('Taste only verified supplied fields; unknown not inferred',()=>{assert.equal(a('Какая горечь Пенное 0.0?').factsFor,'a');assert.match(tasteAnswer({flavor_tags:['citrus'],sensory:{bitterness:1},source:'label'}),/Горечь: Низкая/);assert.match(tasteAnswer({}),/нет/);assert.doesNotMatch(tasteAnswer({flavor_tags:['citrus']}),/Сладость:/)})
