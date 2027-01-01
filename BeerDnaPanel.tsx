import React from 'react'
import {Dna, Sparkles, Star, Layers3} from 'lucide-react'
import {useBeerFacts,type Reader} from './useBeerFacts'
import {selectScores,summarize,type ProfileKind} from './beerDna'
import {BeerDnaRadar} from './BeerDnaRadar'
import type {Item,CatalogBeer} from './club'
const score=(n:number)=>n.toFixed(1).replace('.',',')
const sorts=(n:number)=>n%10===1&&n%100!==11?'сорт':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'сорта':'сортов'
export function BeerDnaPanel({items,catalog,user,ready,error,facts,read}:{read?:Reader,items:Item[],catalog:CatalogBeer[],user:string,ready:boolean,error:boolean,facts?:Record<string,import('./beerCharacteristics').Facts>}){
 const [type,set]=React.useState<ProfileKind>('alcoholic')
 const selected=React.useMemo(()=>selectScores(items,catalog,user,type),[items,catalog,user,type])
 const loaded=useBeerFacts(ready&&!error?[...selected.scores.keys()]:[],'profile',read)
 const dna=React.useMemo(()=>summarize(selected,facts||loaded?.data),[selected,facts,loaded?.data])
 const {count,coverage,rows,portrait}=dna
 const {directions,archetype,known}=portrait
 const tasteCount=coverage.get('Вкусы')||0
 const hasTaste=rows('Вкусы').length>0&&!loaded?.failed
 const hasAxes=directions.some(d=>d.average!==null)
 const strength=rows('Крепость')
 const bands=['До 4,5%','4,5–<5,5%','5,5–<7%','От 7%']
 const extra=[...coverage.keys()].filter(k=>!['Стили','Вкусы','Крепость'].includes(k)&&rows(k).length)
 const composition=[...directions.map(d=>({label:d.label,n:d.n,color:d.color})),{label:'Прочее / не уточнено',n:count-known,color:'#655d56'}].filter(d=>d.n>0)
 let start=0
 const stops=composition.map(d=>{const a=start;start+=d.n/(count||1)*100;return d.color+' '+a+'% '+start+'%'})
 function section(name:string){
  const data=rows(name)
  if(!data.length)return null
  const line=(r:typeof data[number])=><div className="dna-line" key={r.label}>
   <div><span>{r.label}</span><b>{score(r.average)}/10 · {r.n} {sorts(r.n)}</b></div>
   {count>=10&&!r.stable&&<small>Предварительно</small>}
   <div className="dna-track"><div style={{width:r.average*10+'%'}}/></div>
  </div>
  return <section key={name}><h3>{name} <span>{coverage.get(name)}/{count}</span></h3>{data.map(line)}</section>
 }
 return <article className="card dna">
  <div className="dna-title"><span className="dna-title-icon"><Dna size={23}/></span><h2>Пивное ДНК</h2></div>
  <div role="group" aria-label="Вид пива">{(['alcoholic','nonalcoholic'] as const).map(k=><button key={k} aria-pressed={type===k} onClick={()=>set(k)}>{k==='alcoholic'?'Пиво':'Б/А'}</button>)}</div>
  {error?<p>Не удалось загрузить данные для профиля.</p>:!ready?<p>Собираем твои оценки…</p>:<>
   <div className="dna-hero">
    <div className="dna-archetype-label"><Sparkles size={14}/> Твой вкусовой архетип</div>
    <h3>{archetype.title}</h3>
    <p>{archetype.description}</p>
    {archetype.preliminary&&count>=5&&archetype.title!=='Портрет формируется'&&<span className="dna-provisional">Предварительный портрет</span>}
    <div className="dna-stat-pair">
     <div><span><Layers3 size={14}/> Оценено сортов</span><strong>{count}</strong></div>
     <div><span><Star size={14}/> Средняя оценка</span><strong>{dna.mean==null?'—':score(dna.mean)}{dna.mean!=null&&<small> / 10</small>}</strong></div>
    </div>
    <div className="dna-pentagram"><BeerDnaRadar portrait={portrait}/></div>
    <div className="dna-radar-caption">{count<5?'Нужны оценки пяти разных сортов.':hasAxes?'Средние оценки по пяти направлениям (0–10)':'Пока нет трёх оценённых сортов в одном направлении.'}</div>
    {hasAxes&&directions.some(d=>d.average===null)&&<div className="dna-radar-caption">— мало данных для направления</div>}
    {directions.some(d=>d.average!==null&&!d.stable)&&<div className="dna-radar-caption">* предварительная оценка</div>}
   </div>
   {loaded?.failed&&<p role="status">Дополнительные характеристики недоступны. Используем данные каталога.</p>}
   {count>0&&<div className="dna-infographic">
    <h3>Палитра оценённых сортов</h3>
    <div className="dna-donut-layout">
     <div role="img" aria-label={composition.map(d=>d.label+': '+d.n).join('; ')} className="dna-donut" style={{background:'conic-gradient('+stops.join(',')+')'}}><div><strong>{count}</strong><span>{sorts(count)}</span></div></div>
     <div className="dna-legend">{composition.map(d=><div key={d.label}><i style={{background:d.color}}/><span>{d.label}</span><b>{d.n}</b></div>)}</div>
    </div>
   </div>}
   {count>0&&<div className="dna-infographic">
    <h3>Вкусовой портрет</h3>
    <div className="dna-coverage"><div><span>{tasteCount}/{count} сортов с описанием вкуса</span><div className="dna-track"><div style={{width:tasteCount/count*100+'%'}}/></div></div></div>
    {hasTaste?<div className="dna-tastes">{rows('Вкусы').slice(0,3).map(t=><div key={t.label}><Sparkles size={15}/><b>{t.label}</b><strong>{score(t.average)}<small> / 10</small></strong><span>{t.n} {sorts(t.n)}{!t.stable?' · предварительно':''}</span></div>)}</div>:<p>Вкусы появятся, когда накопятся оценки сортов с подтверждёнными характеристиками.</p>}
   </div>}
   {type==='alcoholic'&&strength.length>0&&<div className="dna-infographic">
    <h3>Оценки по крепости</h3>
    <div className="dna-strength">{bands.map(b=>{
     const r=strength.find(r=>r.label===b)
     return <div key={b}>
      <strong>{r?score(r.average):'—'}</strong>
      <div className="dna-strength-bar">{r&&<div style={{height:r.average*10+'%'}}/>}</div>
      <b>{b}</b><span>{r?r.n+' '+sorts(r.n):'мало данных'}</span>
     </div>
    })}</div>
    <div className="dna-radar-caption">{coverage.get('Крепость')||0}/{count} сортов с точной крепостью · средняя оценка из 10</div>
   </div>}
   {count>=5&&<details className="dna-detail"><summary>Подробности предпочтений</summary>
    {section('Стили')}{!loaded?.failed&&section('Вкусы')}{extra.map(section)}
    {!hasAxes&&!hasTaste&&!rows('Крепость').length&&!extra.length&&<p>Пока мало данных для подробного сравнения.</p>}
   </details>}
   <details><summary>Как рассчитан профиль</summary><p>Для каждого сорта берём последнюю твою оценку. Количество порций не влияет. Оценки пива и Б/А учитываются отдельно.</p>
   <p>Пять осей — IPA, лагеры, стауты и портеры, сауры, а также группа пейл-элей, крепких и бельгийских элей и пшеничных сортов. Другие стили не включены в оси. Значения показывают среднюю оценку, если есть минимум пять сортов в профиле и три в направлении. До десяти сортов в профиле или пяти в направлении вывод предварительный.</p>
   <p>Архетип определяется по сглаженной оценке: добавляем три условные оценки на уровне личной средней. Для выделения лидера его сглаженная оценка должна превышать среднюю и следующую доступную группу как минимум на 0,25. При трёх устойчивых направлениях с разбросом меньше 0,65 возможен «Всеядный критик».</p>
   <p>Диаграмма распределения показывает число сортов. В разделе вкусов приводим оценки и количество сортов с соответствующими описаниями.</p></details>
  </>}
 </article>
}
