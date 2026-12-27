import React,{useEffect,useState} from 'react'
import {priceGroups,type Offer} from './prices'
const money=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽'
const date=(s:string)=>s.split('-').reverse().join('.')
const store=(s:string)=>({'amwine.ru':'Ароматный Мир','lenta.com':'Лента','perekrestok.ru':'Перекрёсток','krasnoeibeloe.ru':'Красное&Белое'} as Record<string,string>)[s.replace(/^www\./,'')]||s
export function DotPrices({db,id}:{db:any,id:string}){
 const [rows,setRows]=useState<Offer[]|null>(null),[failed,fail]=useState(false),[retry,again]=useState(0)
 useEffect(()=>{let active=true
 async function fetchPrices(){
  try{const {data,error}=await db.rpc('dot_offers',{p_product:id})
   if(error)throw error
   if(active)setRows(data||[])
  }catch{if(active)fail(true)}
 }
 void fetchPrices()
 return ()=>{active=false}
 },[id,retry])
 return <section className="dot-prices" aria-label="Цены в магазинах"><h2>Цены в магазинах</h2>
 {failed?<button onClick={()=>{fail(false);again(retry+1)}}>Не удалось загрузить цены · Повторить</button>:!rows?<p>Загружаем цены…</p>:<>
 <p>Последние 30 дней · за одну упаковку</p>
 {['Москва','Московская область'].map((area,i)=>{
 const groups=priceGroups(rows,i===0)
 return <div key={area}><h3>{area}</h3>
 {!groups.length&&<small>Пока нет подтверждённых цен</small>}
 {groups.map(({key,offers,median,first})=><details key={key}><summary>
 <span>{first.ml} мл · {first.package}<small>{first.terms} · {offers.length===1?'1 магазин':'магазинов: '+offers.length}</small></span>
 <span><strong>{money(median)}</strong><small>{offers.length>1?'Медиана':'Цена'}</small></span></summary>
 {offers.map(o=><div className="dot-offer" key={o.region+o.store_name}><span>{store(o.store_name)}<small>{i?o.region.replace('Московская область, ','')+' · ':''}{o.ml} мл · {date(o.observed)}</small></span><b>{money(Number(o.rub))}</b></div>)}
 </details>)}</div>})}</>}</section>
}
