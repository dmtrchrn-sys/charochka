import React from 'react'
import {derive,labels,flavors,level,axes,type Facts} from './beerCharacteristics'
import type {CatalogBeer,Item} from './club'
import {formatAbv} from './abv'

type Row=[string,string|null|undefined]
function Rows({rows}:{rows:Row[]}){
 return <dl className="beer-hero-facts">{rows.map(([k,v])=>v&&<div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
// Only a curated projection may supply facts. No estimates or personal tasting notes.
export function BeerCharacteristicsSummary({product,review,type,drink,facts={}}:{
 product?:CatalogBeer,review?:Item,type:string|null,drink?:string,facts?:Facts
}){
 const raw=product?.style||(!product&&review?.style)||''
 const beer=type==='alcoholic'||type==='nonalcoholic'
 const d=derive(raw,product?.name, type||'unknown')
 const f=beer?facts:{}
 const family=f.style_family||d.style_family,sub=f.style_subtype||(!f.style_family?d.style_subtype:null)
 const tech=[f.color||d.color,f.filtration||d.filtration,f.pasteurization||d.pasteurization].map(k=>k&&labels[k]).filter(Boolean)
 const tags=(f.flavor_tags||[]).map(k=>flavors[k]).filter(Boolean)
 const brand=product?.brewery||(!product&&review?.brewery)||''
 const short=f.short_brewery||brand.replace('Лидское пиво (Лідскае піва)','Лидское пиво')
 const country=product?.country||(!product&&review?.country)
 const abv=product||{abv:review?.abv??null}
 const style=beer?(sub&&labels[sub]||family&&labels[family]):raw||drink
 const unit=(v:number|undefined,u:string)=>v==null?null:v.toLocaleString('ru-RU')+u
 const groups:[string,Row[]][]=[
 ['Характеристики',[['В каталоге',raw!==style?raw:null],['Производитель',brand!==short?brand:null],['Брожение',f.fermentation&&labels[f.fermentation]],['Свойства',tech.filter(v=>v&&!raw.toLowerCase().includes(v.toLowerCase())).join(' · ')]]],
 ['Вкус',[['Оттенки',tags.join(' · ')],...axes.map((k):Row=>[labels[k],level[f.sensory?.[k]||0]])]],
 ['Параметры',[['Экстрактивность',unit(f.original_extract_plato,' °P')],['Плотность OG',unit(f.original_gravity_sg,'')],['IBU',unit(f.ibu,'')],['EBC',unit(f.ebc,'')],['SRM',unit(f.srm,'')],['Состав',f.ingredients],['Штрихкод',product?.barcode]]]
 ]
 const populated=groups.filter(([,rows])=>rows.some(([,v])=>v))
 return <div className="beer-spec">
  <p>{type==='other'?'Другое':type==='nonalcoholic'?'Безалкогольное':type==='alcoholic'?'Алкогольное':'Тип не указан'}{abv.abv!=null?' · '+formatAbv(abv):beer?' · Крепость не указана':''}</p>
  <Rows rows={[[beer?'Стиль':'Тип напитка',style],['Производитель',[short,country].filter(Boolean).join(' · ')]]}/>
  <div className="spec-tags">{[...tech,...tags].slice(0,4).map((v,i)=><span key={i} className={i>=tech.length?'taste':''}>{v}</span>)}</div>
  {populated.length?<details><summary>Подробнее о напитке</summary>
   {populated.map(([title,rows])=><section key={title}><b>{title}</b><Rows rows={rows}/></section>)}
   {f.source&&<p>{f.source==='label'?'По данным этикетки':'По данным производителя'}{f.checked_at?' · '+new Date(f.checked_at).toLocaleDateString('ru-RU'):''}</p>}
  </details>:<p className="spec-note">Характеристики уточняются</p>}
 </div>
}
