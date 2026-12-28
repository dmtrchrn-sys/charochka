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
 const [rows,setRows]=useState<Offer[]>([])
 const [stock,setStock]=useState<Map<string,string>|null>(null)
 const [failed,fail]=useState(false)
 const [opened,open]=useState(false)
 useEffect(()=>{
  let active=true
  db.rpc('dot_offers',{p_product:id}).then(({data,error}:any)=>{if(active&&!error)setRows(data||[])})
  return ()=>{active=false}
 },[id])
 useEffect(()=>{
  if(!opened)return
  let active=true
  setStock(null);fail(false)
  db.rpc('in_stock110',{p_product:id}).then(({data,error}:any)=>{
   if(!active)return
   if(error)fail(true)
   else setStock(new Map((data||[]).map((r:any)=>[r.source+'|'+r.store_name+'|'+r.observed,r.checked])))
  })
  return ()=>{active=false}
 },[opened,id])
 const groups=priceGroups(rows.filter(o=>o.terms!=='ориентир сети'))
 const primary=groups.find(g=>g.first.terms==='обычная')||groups[0]
 if(!primary)return null
 const lookup=(o:Offer)=>stock?.get(o.source+'|'+o.store_name+'|'+o.observed)
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date())
 const listedToday=(o:Offer)=>o.observed===today&&(
  (o.source.startsWith('https://rusbeershop.ru/catalog/beer-')&&o.store_name.startsWith('Русбир Варшавка')&&o.terms.startsWith('скидка 7%'))||
  (o.source.startsWith('https://probkibutylki.ru/shop/pivo/')&&o.store_name.startsWith('Пробки & Бутылки · ')&&o.terms==='цену и наличие уточняйте в магазине'))
 const available=groups.flatMap(g=>g.offers).filter(o=>lookup(o)||listedToday(o)).sort((a,b)=>a.rub-b.rub)
 return <details className="market110" onToggle={e=>open(e.currentTarget.open)}>
 <summary><span><b>≈ {money(primary.median)}</b> · {primary.first.ml} мл{primary.first.terms.startsWith('скидка 7%')?' · по регистрации':primary.first.terms==='цену и наличие уточняйте в магазине'?' · по данным сайта':primary.first.terms!=='обычная'?' · '+primary.first.terms:''}</span><strong>Где купить</strong></summary>
 {opened&&<div><small>Медиана за 30 дней · {primary.first.package}. Наличие по данным магазинов за последние сутки.</small>
 {failed?<p>Не удалось проверить наличие. Откройте список повторно.</p>:!stock?<p>Проверяем наличие…</p>:!available.length?<p>Свежих подтверждений наличия пока нет.</p>:
 <Addresses offers={available}>{o=><a className="dot-offer" key={[o.source,o.store_name,o.ml,o.package].join('|')} href={o.source} target="_blank" rel="noreferrer">
 <span>{store(o.store_name).replace('Московская область, ','')}<small>{o.ml} мл · {o.package} · цена на {date(o.observed)}</small>
 {listedToday(o)?<small>{o.terms} · по данным сайта сегодня</small>:<small>Проверено {new Date(lookup(o)!).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small>}</span><b>{money(Number(o.rub))}</b></a>}</Addresses>}
 </div>}</details>
}
