import {foldOpen,rememberFold,FoldChevron} from './personalFold'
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
 const {archetype}=portrait
 const {directions}=dna.tastePortrait
 const pendingFacts=!!read&&count>0&&!facts&&!loaded
 const tasteCount=coverage.get('Вкусы')||0
 const hasTaste=rows('Вкусы').length>0&&!loaded?.failed
 const hasAxes=directions.some(d=>d.average!==null)
 const strength=rows('Крепость')
 const bands=['До 4,5%','4,5–<5,5%','5,5–<7%','От 7%']
 const extra=[...coverage.keys()].filter(k=>!['Стили','Вкусы','Крепость'].includes(k)&&rows(k).length)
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
 return <details className="card dna personal-fold" open={foldOpen('BeerDnaPanel')} onToggle={e=>rememberFold('BeerDnaPanel',e.currentTarget.open)}>
  <summary className="dna-title"><span className="dna-title-icon"><Dna size={23}/></span><span className="fold-copy"><strong>Пивное ДНК</strong><small>Узнай, какие стили и вкусы ты оцениваешь выше.</small></span><FoldChevron size={18}/></summary>
  <div role="group" aria-label="Вид пива">{(['alcoholic','nonalcoholic'] as const).map(k=><button key={k} aria-pressed={type===k} onClick={()=>set(k)}>{k==='alcoholic'?'Пиво':'Б/А'}</button>)}</div>
  {error?<p>Не удалось загрузить данные для профиля.</p>:!ready?<p>Собираем твои оценки…</p>:<>
   <div className="dna-hero">
    <div className="dna-archetype-label"><Sparkles size={14}/> Твой пивной архетип</div>
    <h3>{archetype.title}</h3>
    <p>{archetype.description}</p>
    {archetype.preliminary&&count>=5&&archetype.title!=='Портрет формируется'&&<span className="dna-provisional">Предварительный портрет</span>}
    <div className="dna-stat-pair">
     <div><span><Layers3 size={14}/> Оценено сортов</span><strong>{count}</strong></div>
     <div><span><Star size={14}/> Средняя оценка</span><strong>{dna.mean==null?'—':score(dna.mean)}{dna.mean!=null&&<small> / 10</small>}</strong></div>
    </div>
    <div className="dna-pentagram"><BeerDnaRadar portrait={dna.tastePortrait}/></div>
    <div className="dna-radar-caption">{pendingFacts?'Загружаем характеристики…':count<5?'Для ДНК пока мало оценок.':hasAxes?'Средние оценки по вкусовым направлениям (0–10)':tasteCount===0?'Характеристики вкуса пока не заполнены.':'Недостаточно оценок сортов с общими вкусовыми нотами.'}</div>
    {hasAxes&&directions.some(d=>d.average===null)&&<div className="dna-radar-caption">— мало данных для направления</div>}
    {directions.some(d=>d.average!==null&&!d.stable)&&<div className="dna-radar-caption">* предварительная оценка</div>}
   </div>
   {loaded?.failed&&<p role="status">Дополнительные характеристики недоступны. Используем данные каталога.</p>}
   {count>0&&<div className="dna-infographic">
    <h3>Палитра стилей</h3>
    <div className="dna-style-circles">{dna.styleCircles.map(d=><div className="dna-style-circle" key={d.id}>
     <div className="dna-style-ring" role="img" aria-label={d.label+': '+d.n+' '+sorts(d.n)+' из '+count} style={{background:'conic-gradient('+d.color+' '+(d.n/count*100)+'%, #ffffff10 0)'}}>
      <div><strong>{d.n}</strong><span>{sorts(d.n)}</span></div>
     </div>
     <b>{d.label}</b><span className="dna-style-average">{score(d.average)} / 10</span>
    </div>)}</div>
    <div className="dna-radar-caption">Дуга — доля оценённых сортов, под кругом — средняя оценка.</div>
   </div>}
   {count>0&&<div className="dna-infographic">
    <h3>Любимые вкусовые ноты</h3>
    <div className="dna-coverage"><div><span>{tasteCount}/{count} сортов с описанием вкуса</span><div className="dna-track"><div style={{width:tasteCount/count*100+'%'}}/></div></div></div>
    {hasTaste?<div className="dna-tastes">{rows('Вкусы').slice(0,3).map(t=><div key={t.label}><Sparkles size={15}/><b>{t.label}</b><strong>{score(t.average)}<small> / 10</small></strong><span>{t.n} {sorts(t.n)}{!t.stable?' · предварительно':''}</span></div>)}</div>:<p>Пока мало оценок сортов с общими подтверждёнными вкусовыми нотами.</p>}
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
   <p>Пять осей ДНК — хмелевые, фруктовые, кислые, жареные и солодовые ноты. Учитываем только явные вкусовые теги каталога: IPA не автоматически хмелевое, а стаут не автоматически жареное. Один сорт может относиться к нескольким направлениям, но внутри каждого учитывается один раз. Значение — средняя оценка сортов с этими нотами, а не интенсивность вкуса. Ось появляется при пяти оценённых сортах в профиле и трёх в направлении; до десяти сортов в профиле или пяти в направлении помечаем результат как предварительный.</p>
   <p>Архетип определяется по группам стилей и сглаженной оценке: добавляем три условные оценки на уровне личной средней. Для выделения лидера его сглаженная оценка должна превышать среднюю и следующую доступную группу как минимум на 0,25. При трёх устойчивых направлениях с разбросом меньше 0,65 возможен «Всеядный критик».</p>
   <p>Круги показывают число сортов по отдельным семействам стилей и их долю среди всех оценённых, а под кругом — среднюю оценку, даже если она единичная. В разделе вкусов приводим оценки и количество сортов с соответствующими описаниями.</p></details>
  </>}
 </details>
}
