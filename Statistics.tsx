import React,{useState} from 'react'
import {ChevronLeft,ChevronRight,CalendarDays,ChevronDown} from 'lucide-react'
import type {Item,Member} from './club'
import {periodRange} from './period'
import {consumptionChart} from './chart'

const periods={day:'День',week:'Неделя',month:'Месяц'}
type Mode=keyof typeof periods
const num=(ml:number)=> (ml/1000).toLocaleString('ru',{maximumFractionDigits:3})
const date=(d:Date)=>d.toLocaleDateString('ru',{day:'numeric',month:'short'})
const iso=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const ml=(x:Item)=>Number(x.consumed_volume_ml||0)*(x.quantity||1)
const days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']

export function Statistics({list,members,id}:{list:Item[],members:Member[],id:string}){
 const [mode,setMode]=useState<Mode>('day'),[who,user]=useState(id),[cursor,go]=useState(new Date())
 const [type,filter]=useState('all')
 const dialog=React.useRef<HTMLDialogElement>(null)
 const today=new Date(),range=periodRange(mode,0,'','',cursor)
 const start=range.start!,end=range.end!,last=new Date(+end-1)
 const allLogs=list.filter(x=>x.kind==='checkin'&&x.beer_type!=='other'&&(type==='all'||(x.beer_type||'alcoholic')===type))
 const logs=allLogs.filter(x=>x.author===who)
 const totals=new Map(members.map(m=>[m.id,{m,volume:0,missing:0,count:0}]))
 for(const x of allLogs){
  const t=new Date(x.consumed_at||x.created_at),row=totals.get(x.author)
  if(!row||!(t>=start&&t<end))continue
  row.count++
  if(x.consumed_volume_ml)row.volume+=ml(x)
  else row.missing++
 }
 const summary=[...totals.values()].sort((a,b)=>b.volume-a.volume||a.m.nickname.localeCompare(b.m.nickname,'ru'))
 const within=(a:Date,b:Date)=>logs.filter(x=>{const t=new Date(x.consumed_at||x.created_at);return t>=a&&t<b})
 const rows=within(start,end),total=rows.reduce((s,x)=>s+ml(x),0)
 const zero=rows.reduce((s,x)=>s+(x.beer_type==='nonalcoholic'?ml(x):0),0)
 const unknown=rows.filter(x=>!x.consumed_volume_ml).length
 const amount=unknown&&unknown===rows.length?'—':num(total)+' л'
 const buckets=consumptionChart(mode,range,rows.map(x=>({...x,quantity:ml(x)})))!.buckets
 const max=Math.max(1,...buckets.map(b=>b.value))
 const label=mode==='week'?date(start)+' – '+date(last)+' '+last.getFullYear():start.toLocaleDateString('ru',{month:'long',year:'numeric',day:mode==='day'?'numeric':undefined})
 const trend=Array.from({length:mode==='month'?12:7},(_,i)=>{
  const r=periodRange(mode,i-(mode==='month'?11:6),'','',cursor)
  return {day:r.start!,value:within(r.start!,r.end!).reduce((s,x)=>s+ml(x),0)}
 })
 const peak=Math.max(1,...trend.map(t=>t.value))
 const points=trend.map((t,i)=>[6+i*288/(trend.length-1),62-t.value*54])
 const line=points.map(p=>p.join(',')).join(' ')
 const detail=(d:Date)=>{go(d);setMode('day')}
 return <section className="meter18">
 <div className="mtop"><button onClick={()=>dialog.current?.showModal()} aria-label="Участник, дата и тип пива">{members.find(m=>m.id===who)?.nickname}<ChevronDown size={15}/></button><button aria-label="Выбрать дату" onClick={()=>dialog.current?.showModal()}><CalendarDays size={20}/></button></div>
 <div className="mtabs">{(Object.keys(periods) as Mode[]).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{periods[m]}</button>)}</div>
 {type!=='all'&&<button onClick={()=>filter('all')}>{type==='alcoholic'?'Алкогольное':'Б/А'} ×</button>}
 <div className="mdate"><button aria-label="Назад по времени" onClick={()=>go(periodRange(mode,-1,'','',cursor).start!)}><ChevronLeft/></button><button onClick={()=>dialog.current?.showModal()}>{label}</button><button aria-label="Вперёд по времени" disabled={end>today} onClick={()=>go(end)}><ChevronRight/></button></div>
 {mode==='day'?<>
 <div className="mring" style={{background:total?'conic-gradient(#ffb22d,#ffe094 '+(100-zero*100/total)+'%,#80d4be 0)':'#ffffff12'}}>
 <div><small>За день</small><strong>{amount}</strong><span>{rows.length?'Отметок · '+rows.length:'Нет отметок'}</span></div></div>
 <div className="mlegend">Пиво <span>Б/А</span></div></>:<>
 <strong>{amount}</strong>
 <div className="mgrid">{days.map(d=><small key={d}>{d}</small>)}
 {mode==='month'&&Array.from({length:(start.getDay()+6)%7},(_,i)=><i key={i}/>)}
 {buckets.map(b=><button key={+b.start} disabled={b.start>today} aria-label={b.description+' · '+num(b.value)+' л'} onClick={()=>detail(b.start)}>
 {mode==='week'?<><small>{b.value?num(b.value):''}</small><i style={{height:10+125*b.value/max}}/></>:null}
 <span style={mode==='month'&&b.value?{background:'conic-gradient(#ffc35a '+100*b.value/max+'%,#ffffff10 0)'}:{}}><b>{b.start.getDate()}</b></span></button>)}</div></>}
 <div className="mstats">{[['Отметки',rows.length],['Порции',rows.reduce((s,x)=>s+(x.quantity||1),0)],['Пиво, л',num(total-zero)],['Б/А, л',num(zero)]].map(([k,v])=><div key={k}><b>{v}</b><small>{k}</small></div>)}</div>
 {!!unknown&&<p>Без данных об объёме · {unknown}</p>}
 <div className="mtrend"><b>{mode==='day'?'7 дней':mode==='week'?'7 недель':'12 месяцев'} · л</b>
 <svg viewBox="0 0 300 72" aria-hidden="true"><defs><linearGradient id="amber18" x2="0" y2="1"><stop stopColor="#ffbe46" stopOpacity=".38"/><stop offset="1" stopColor="#ffbe46" stopOpacity="0"/></linearGradient></defs><polygon points={'6,72 '+line+' 294,72'} fill="url(#amber18)"/><polyline points={line} stroke="#ffc45b" strokeWidth="3" strokeLinejoin="round" fill="none"/>{points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3" fill="white"/>)}</svg>
 <div>{trend.map((t,i)=><button key={i} aria-label={date(t.day)+' · '+num(t.value)+' л'} onClick={()=>go(t.day)}>{mode==='month'?t.day.toLocaleDateString('ru',{month:'short'}).slice(0,1):mode==='week'?t.day.toLocaleDateString('ru',{day:'2-digit',month:'2-digit'}):t.day.getDate()}</button>)}</div></div>
 <section className="meter-members">
 <h2>Участники</h2><small>{label} · {type==='all'?'Всё пиво':type==='alcoholic'?'Алкогольное':'Б/А'}</small>
 {summary.map(({m,volume,missing,count})=><button key={m.id} aria-pressed={who===m.id} onClick={()=>{user(m.id);window.scrollTo(0,0)}}>
 <span className="avatar">{m.avatar_photo?<img loading="lazy" alt="" src={m.avatar_photo}/>:m.nickname.slice(0,1).toUpperCase()}</span>
 <span>{m.nickname}{m.id===id&&<small> · Я</small>}{missing>0&&<small className="block">Без объёма · {missing}</small>}</span>
 <b>{count&&missing===count?'—':num(volume)+' л'}</b>
 </button>)}
 </section>
 <dialog ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}><div>
 <label>Участник<select value={who} onChange={e=>user(e.target.value)}>{[...members].sort((a,b)=>a.nickname.localeCompare(b.nickname,'ru')).map(m=><option key={m.id} value={m.id}>{m.nickname}</option>)}</select></label>
 <label>Дата<input type="date" max={iso(today)} value={iso(cursor)} onChange={e=>{if(e.target.value&&e.target.validity.valid)go(new Date(e.target.value+'T12:00:00'))}}/></label>
 <div className="mtabs">{['all','alcoholic','nonalcoholic'].map((v,i)=><button key={v} aria-pressed={v===type} onClick={()=>filter(v)}>{['Всё','Пиво','Б/А'][i]}</button>)}</div>
 <button onClick={()=>{go(today);dialog.current?.close()}}>К сегодняшней дате</button><button onClick={()=>dialog.current?.close()}>Готово</button></div></dialog>
 </section>
}
