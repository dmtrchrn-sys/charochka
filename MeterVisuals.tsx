import React from 'react'
import {periodRange} from './period'
import {curve,stack} from './meter'

export function Mug({level,large=false,day}:{level:number,large?:boolean,day?:number}){
 const id=React.useId().replace(/[^a-zA-Z0-9]/g,'')
 const surface=84-level*68
 const ink=large?'#ebd4ad':'#f7ce83'
 return <svg aria-hidden="true" className={large?'mug mug-large':'mug'} viewBox="0 0 100 96" width={large?230:40} height={large?221:38.4} preserveAspectRatio="xMidYMid meet">
  <defs>
   <linearGradient id={id+'glass'}>
    <stop stopColor="#fff2d6" stopOpacity=".25"/><stop offset=".22" stopColor="#fff" stopOpacity=".07"/>
    <stop offset=".75" stopColor="#fff" stopOpacity=".03"/><stop offset="1" stopColor="#ffe9bc" stopOpacity=".24"/>
   </linearGradient>
   <linearGradient id={id+'ale'} x2="0" y2="1">
    <stop stopColor="#ffd451"/><stop offset="1" stopColor="#db6806"/>
   </linearGradient>
   <linearGradient id={id+'foam'} x2="0" y2="1">
    <stop stopColor="#fffef7"/><stop offset=".62" stopColor="#fff3d3"/><stop offset="1" stopColor="#f2cb83"/>
   </linearGradient>
   <clipPath id={id+'body'}><rect x="9" y="7" width="62" height="77" rx="5"/></clipPath>
  </defs>
  <path d="M75 24H83Q94 24 94 36V53Q94 68 75 70" stroke={ink} strokeOpacity=".72" strokeWidth={large?5:7} fill="none"/>
  <rect x="5" y="4" width="70" height="87" rx="8" fill={'url(#'+id+'glass)'} stroke={ink} strokeOpacity=".82" strokeWidth={large?1.6:4}/>
  {level>0&&<g clipPath={'url(#'+id+'body)'}>
    <rect x="9" y={surface} width="62" height={84-surface} fill={'url(#'+id+'ale)'}/>

    {large&&[[19,72],[25,61],[56,77],[61,65],[22,28],[45,39],[56,20]].map(([x,y])=>y>surface+4&&<circle key={x} cx={x} cy={y} r="1.25" fill="#fff6bf" opacity=".7"/>)}
  </g>}
  {large&&<path d="M14 13V76M66 13V76M12 87H68" stroke="white" strokeOpacity=".26" strokeWidth="2.5" strokeLinecap="round"/>}
  {level>0&&<g className="mug-foam" transform={'translate(0 '+surface+') scale(1 '+Math.min(1,level*4)+')'}>
   <path fill={'url(#'+id+'foam)'} d="M9 0Q7 -9 17 -8C19 -15 28 -16 33 -11C39 -18 50 -16 53 -10Q61 -13 64 -7Q73 -7 71 0Q66 3 59 1Q48 -1 41 2Q33 4 26 1Q16 -1 9 2Z"/>
   {large&&<>
    <path d="M19 -7Q23 -14 30 -10M37 -10Q43 -16 49 -10" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" fill="none"/>
    <g fill="#edca89"><circle cx="17" cy="-3" r="1.1"/><circle cx="22" cy="-5" r=".75"/><circle cx="47" cy="-4" r="1.25"/><circle cx="51" cy="-6" r=".7"/></g>
   </>}
  </g>}
  {day!=null&&<text x="40" y="60" textAnchor="middle" fontSize="37" fontWeight="750" fill={level===1?'#301700':'white'} stroke={level===1?'none':'#382510'} strokeWidth="5" paintOrder="stroke">{day}</text>}
 </svg>
}

export function MugStack({value}:{value:number}){
 const {full,partial}=stack(value)
 // Keep tall stacks usable even for unusually large imported quantities.
 return <span className="mstack" aria-hidden="true">
  {partial&&<Mug level={.5}/>}
  {full>10?<><b>×{full}</b><Mug level={1}/></>:Array.from({length:full},(_,i)=><Mug key={i} level={1}/>)}
 </span>
}

const months=['янв.','фев.','мар.','апр.','май','июн.','июл.','авг.','сен.','окт.','ноя.','дек.']
const weekdays=['Вс','Пн','Вт','Ср','Чт','Пт','Сб']
type Mode='day'|'week'|'month'
export function Trend({mode,cursor,go,amount}:{mode:Mode,cursor:Date,go:(d:Date)=>void,amount:(start:Date,end:Date)=>number}){
 const n=mode==='day'?7:mode==='week'?8:12
 const selected=+periodRange(mode,0,'','',cursor).start!
 const today=new Date()
 // Keep the selected point in the window when tapping earlier dates.
 const anchor=selected>=+periodRange(mode,1-n,'','',today).start!?today:cursor
 const series=Array.from({length:n},(_,i)=>{
  const range=periodRange(mode,i+1-n,'','',anchor)
  const day=range.start!,end=range.end!
  const midpoint=new Date(day)
  if(mode==='week')midpoint.setDate(day.getDate()+3)
  const month=midpoint.getMonth()
  const value=amount(day,end)
  const fmt=(d:Date)=>d.toLocaleDateString('ru',{day:mode==='month'?undefined:'numeric',month:'long',year:'numeric'})
  const title=fmt(day)+(mode==='week'?' – '+fmt(new Date(+end-1)):'')+' · '+(value/1000).toLocaleString('ru')+' л'
  return {day,value,month,title,active:+day===selected}
 })
 const {points,mean,path}=curve(series.map(t=>t.value))
 const active=series.findIndex(t=>t.active)
 const labels=series.map((t,i)=>{
  if(mode==='day')return weekdays[t.day.getDay()]
  if(t.active)return months[t.month]
  if(Math.abs(i-active)<2)return ''
  if(mode==='month')return (n-1-i)%2===0?months[t.month]:''
  if(t.month===series[active].month)return ''
  const first=series.findIndex(x=>x.month===t.month)
  const count=series.filter(x=>x.month===t.month).length
  return i===first+Math.floor((count-1)/2)?months[t.month]:''
 })
 return <div className="mtrend" data-mode={mode} role="group" aria-label={['7 дней','8 недель','12 месяцев'][['day','week','month'].indexOf(mode)]+' · объём в литрах'}>
  <svg viewBox="0 0 320 82" preserveAspectRatio="none" aria-hidden="true">
   <defs><linearGradient id="amber18" x2="0" y2="1"><stop stopColor="#ffbe46" stopOpacity=".43"/><stop offset="1" stopColor="#ffbe46" stopOpacity="0"/></linearGradient></defs>
   {points.map(p=><path key={p.x} d={'M'+p.x+' 1V81'} stroke="#ffffff18"/>)}
   <path d={path+'V82H'+points[0].x+'Z'} fill="url(#amber18)"/>
   <path d={'M'+points[0].x+' '+mean+'H'+points[n-1].x} stroke="#fff3d3" strokeDasharray="1 4" strokeLinecap="round" strokeWidth="1.5"/>
   <path d={path} stroke="#ffbf44" strokeWidth="4" strokeLinecap="round" fill="none"/>
  </svg>
  {series.map((t,i)=><button key={+t.day} title={t.title} aria-label={t.title} aria-pressed={t.active} onClick={()=>go(t.day)}>
   {mode!=='month'&&<span>{labels[i]}</span>}<i style={{top:points[i].y}}/>
  </button>)}
  {mode==='month'&&<div aria-hidden="true" className="month-labels">
   {labels.map((label,i)=>label&&<span key={i} data-active={series[i].active} style={{left:points[i].x/3.2+'%'}}>{label}</span>)}
  </div>}
 </div>
}
