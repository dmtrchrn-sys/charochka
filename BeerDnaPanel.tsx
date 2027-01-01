import React from 'react'
import {useBeerFacts,type Reader} from './useBeerFacts'
import {selectScores,summarize,type ProfileKind} from './beerDna'
import type {Item,CatalogBeer} from './club'
const score=(n:number)=>n.toFixed(1).replace('.',',')
export function BeerDnaPanel({items,catalog,user,ready,error,facts,read}:{read?:Reader,items:Item[],catalog:CatalogBeer[],user:string,ready:boolean,error:boolean,facts?:Record<string,import('./beerCharacteristics').Facts>}){
 const [type,set]=React.useState<ProfileKind>('alcoholic')
 const selected=React.useMemo(()=>selectScores(items,catalog,user,type),[items,catalog,user,type])
 const loaded=useBeerFacts(ready&&!error?[...selected.scores.keys()]:[],'profile',read)
 const dna=React.useMemo(()=>summarize(selected,facts||loaded?.data),[selected,facts,loaded?.data])
 const {count,coverage,rows}=dna
 function section(name:string){
  const data=rows(name)
  if(!data.length)return null
  const line=(r:typeof data[number])=><div className="dna-line" key={r.label}>
   <div><span>{r.label}</span><b>{score(r.average)}/10 · {r.n} {r.n%10===1&&r.n%100!==11?'сорт':r.n%10>=2&&r.n%10<=4&&!(r.n%100>=12&&r.n%100<=14)?'сорта':'сортов'}</b></div>
   {count>=10&&!r.stable&&<small>Предварительно</small>}
   <div className="dna-track"><div style={{width:r.average*10+'%'}}/></div>
  </div>
  return <section key={name}><h3>{name} <span>{coverage.get(name)}/{count}</span></h3>{data.slice(0,3).map(line)}
   {data.length>3&&<details><summary>Ещё {data.length-3}</summary>{data.slice(3).map(line)}</details>}</section>
 }
 const more=[...coverage.keys()].filter(k=>!['Стили','Вкусы','Крепость'].includes(k)&&rows(k).length)
 return <article className="card dna">
  <h2>Пивное ДНК</h2>
  <div role="group" aria-label="Вид пива">{(['alcoholic','nonalcoholic'] as const).map(k=><button key={k} aria-pressed={type===k} onClick={()=>set(k)}>{k==='alcoholic'?'Пиво':'Б/А'}</button>)}</div>
  {error?<p>Не удалось загрузить данные для профиля.</p>:!ready?<p>Собираем твои оценки…</p>:<>
   <p>Оценено сортов <strong>{count}</strong>{dna.mean!=null&&<> · В среднем <strong>{score(dna.mean)}/10</strong></>}</p>
   {loaded?.failed&&<p role="status">Дополнительные характеристики недоступны. Используем данные каталога.</p>}
   {count<5?<p>Пока мало данных для профиля. Нужны оценки пяти разных сортов.</p>:<>
    <p>{[...coverage.keys()].some(k=>rows(k).some(r=>r.stable))?'Твой вкусовой портрет':'Предварительный портрет'}</p>
    {section('Стили')||<p>Пока нет трёх оценённых сортов одного стиля.</p>}
    {!loaded?.failed&&(section('Вкусы')||<p>Сорта с описанием вкуса · {coverage.get('Вкусы')||0}/{count}</p>)}
    {section('Крепость')}
    {!!more.length&&<details><summary>Свойства, производители и страны</summary>{more.map(section)}</details>}
   </>}
   <details><summary>Как рассчитан профиль</summary><p>Для каждого сорта берём последнюю твою оценку из обзора или быстрой оценки. Количество порций не влияет. Сорта, которые не удалось однозначно найти в каталоге, пропускаем.</p>
   <p>Показываем группы от трёх сортов. Рядом с названием раздела указано, для скольких сортов известен признак. Полоса показывает среднюю оценку. Для сортировки добавляем три условные оценки на уровне твоей средней.</p></details>
  </>}
 </article>
}
