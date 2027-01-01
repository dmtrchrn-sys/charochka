import React from 'react'
import {createRoot} from 'react-dom/client'
import {BeerCharacteristicsSummary} from '../BeerCharacteristicsSummary'
import {BeerDnaPanel} from '../BeerDnaPanel'
const examples=[
 ['Жигулёвское непастеризованное (Рязань)','Светлое непастеризованное',4],
 ['Янтарный берег','IPA - American',6.2],
 ['Тёмный лес','Стаут',5.5],
 ['Северный ветер','IPA',0.5,'nonalcoholic'],
 ['Лимонад','Лимонад',0,'other'],
 ['Новый сорт',null,null]
]
const cat=[...examples,...Array.from({length:10},(_,i)=>['Сорт '+(i+1),i<4?'IPA':'Лагер',i<4?6:5])].map(([name,style,abv,beer_type='alcoholic'],i)=>({name,id:String(i),style,beer_type,abv,abv_ceiling:i===3,brewery:i?'Пивоварня № 1':'Хмелёфф',country:'Россия'}))
const facts=Object.fromEntries(cat.map((p,i)=>[p.id,i===1||i>=6&&i<10?{flavor_tags:['citrus','hoppy','dry'],sensory:{bitterness:3,body:2},ibu:55,original_extract_plato:14,source:'label'}:i===2?{flavor_tags:['roasted','coffee_chocolate'],sensory:{body:3},color:'dark'}:i>=10?{flavor_tags:['malty','grainy']} :{}]))
const items=cat.map((p,i)=>({author:'demo',kind:'rating',beer_id:p.id,rating:[10,9,8,7,7,6,8,9,8,9,7,7,8,7,8,8][i],id:p.id,created_at:'2026-12-01'}))
function Demo(){
 const [tab,T]=React.useState(0),[index,I]=React.useState(0)
 const product=cat[index]
 return <main><small>ЧАРОЧКА · ТЕСТОВЫЕ ДАННЫЕ</small><h1>Подборка</h1>
 <div className="pick">{['Для тебя','Карточки'].map((t,i)=><button key={t} aria-pressed={i===tab} onClick={()=>T(i)}>{t}</button>)}</div>
 {tab===0?<BeerDnaPanel catalog={cat} user="demo" items={items} ready error={false} facts={facts}/>:<>
 <label>Выбери пример<select value={index} onChange={e=>I(Number(e.target.value))}>{examples.map(([n],i)=><option key={i} value={i}>{n}</option>)}</select></label>
 <article className="beer-hero"><h1>{product.name}</h1><p className="beer-average"><strong>{items[index].rating} / 10</strong> · 1 оценка</p>
 <BeerCharacteristicsSummary key={index} type={product.beer_type} product={product} facts={facts[product.id]}/></article></>}
 </main>
}
createRoot(document.getElementById('root')).render(<Demo/>)
