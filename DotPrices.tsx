import React from 'react'
import {priceGroups,type Offer} from './prices'
import {offerIds} from './duplicates'

export function DotPrices({db,id}:{db:any,id:string}){
 const [rows,setRows]=React.useState<Offer[]>([])
 React.useEffect(()=>{
  let active=true
  setRows([])
  Promise.all(offerIds(id).map(async product=>{
   const {data,error}=await db.rpc('dot_offers',{p_product:product})
   return error?[]:data||[]
  })).then(results=>{if(active)setRows(results.flat())}).catch(()=>{if(active)setRows([])})
  return ()=>{active=false}
 },[db,id])
 const groups=priceGroups(rows.filter(o=>o.terms!=='ориентир сети'))
 const primary=groups.find(g=>g.first.terms==='обычная')||groups[0]
 if(!primary)return null
 const price=primary.median.toLocaleString('ru-RU',{maximumFractionDigits:2})
 return <div className="price116"><dt>Цена</dt><dd><strong>≈ {price} ₽</strong> · {primary.first.ml} мл{primary.first.terms.startsWith('скидка')&&<small>по регистрации</small>}</dd></div>
}
