import React,{useEffect,useState} from 'react'
import {priceGroups,type Offer} from './prices'
const money=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽'
const date=(s:string)=>s.split('-').reverse().join('.')
const store=(s:string)=>({'amwine.ru':'Ароматный Мир','lenta.com':'Лента','perekrestok.ru':'Перекрёсток','krasnoeibeloe.ru':'Красное&Белое'} as Record<string,string>)[s.replace(/^www\./,'')]||s
function Addresses({offers,children}:{offers:Offer[],children:(o:Offer)=>React.ReactNode}){
 const [q,set]=useState('')
 const norm=(s:string)=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ')
 const matches=q.trim()?offers.filter(o=>norm(q).trim().split(' ').every(t=>norm(store(o.store_name)+' '+o.region).includes(t))):offers
 return <>{offers.length>=6&&<input type="search" aria-label="Поиск по адресу или магазину" placeholder="Город, улица или магазин" value={q} onChange={e=>set(e.target.value)}/>}{matches.map(children)}{!matches.length&&<button type="button" onClick={()=>set('')}>Ничего не найдено · Сбросить</button>}</>
}
export function DotPrices({db,id}:{db:any,id:string}){
 const [limited,partial]=useState(false)
 const [rows,setRows]=useState<Offer[]|null>(null),[failed,fail]=useState(false),[retry,again]=useState(0)
 useEffect(()=>{let active=true
 async function fetchPrices(){
  try{const [{data,error},extra]=await Promise.all([db.rpc('dot_offers',{p_product:id}),db.rpc('dot_estimates',{p_product:id})])
   if(error)throw error
   if(active){setRows([...(data||[]),...(extra.data||[])]);partial(!!extra.error)}
  }catch{if(active)fail(true)}
 }
 void fetchPrices()
 return ()=>{active=false}
 },[id,retry])
 return <section className="dot-prices" aria-label="Цены в магазинах"><h2>Цены в магазинах</h2>
 {failed?<button onClick={()=>{fail(false);again(retry+1)}}>Не удалось загрузить цены · Повторить</button>:!rows?<p>Загружаем цены…</p>:<>
 <p>Последние 30 дней · за одну упаковку</p>
 {['Москва','Московская область'].map((area,i)=>{
 const groups=priceGroups(rows.filter(o=>o.terms!=='ориентир сети'),i===0)
 const estimates=priceGroups(rows.filter(o=>o.terms==='ориентир сети'),i===0)
 return <div key={area}><h3>{area}</h3>
 {!groups.length&&<small>Пока нет подтверждённых цен</small>}
 {groups.map(({key,offers,median,first})=><details key={key}><summary>
 <span>{first.ml} мл · {first.package}<small>{first.terms} · {offers.length===1?'1 магазин':'магазинов: '+offers.length}</small></span>
 <span><strong>{money(median)}</strong><small>{offers.length>1?'Медиана':'Цена'}</small></span></summary>
 <Addresses offers={offers}>{o=><div className="dot-offer" key={o.region+o.store_name}><span>{store(o.store_name)}<small>{i&&!o.store_name.includes('Московская область,')?o.region.replace('Московская область, ','')+' · ':''}{o.ml} мл · {date(o.observed)}</small></span><span><b>{money(Number(o.rub))}</b>{(o.source.startsWith("https://amwine.ru/catalog/pivo/")||o.source.startsWith("https://mestopivo.ru/assortment/"))&&<small><a href={o.source} target="_blank" rel="noreferrer">Источник</a></small>}</span></div>}</Addresses>
 </details>)}
 {limited&&<small>Данные о наличии сети временно недоступны</small>}
 {estimates.map(({key,offers,first})=><details key={key}><summary><span>{first.ml} мл · {first.package}<small>Пробки &amp; Бутылки</small></span><span><strong>от {money(Number(first.rub))}</strong><small>Ориентир сети</small></span></summary><p>На сайте указана общая цена. В этих магазинах товар отмечен в наличии. Уточните цену на месте.</p><Addresses offers={offers}>{o=><div className="dot-offer" key={o.region+o.store_name}><span>{o.region}<small>{o.store_name} · {date(o.observed)}</small></span>{o.source.startsWith("https://probkibutylki.ru/shop/pivo/")&&<a href={o.source} target="_blank" rel="noreferrer">Источник</a>}</div>}</Addresses></details>)}
 </div>})}</>}</section>
}
