import {findDuplicateCandidates,type ReviewBeer} from './dotDuplicateReview.ts'
import React,{useState,useEffect} from 'react'
export function DotPanel({db,catalog,refresh}:{db:any,catalog:ReviewBeer[],refresh:()=>Promise<void>}){
 const [data,set]=useState<any>(),[open,show]=useState(false)
 useEffect(()=>{if(!open)return;let live=true;db.rpc('dot_dashboard').then(({data,error}:any)=>{if(live)set(error?null:data)});return()=>{live=false}},[open])
 const [busy,lock]=useState(false),[note,msg]=useState('')
 async function decide(item:string,approve:boolean){
 if(!item||busy)return
 lock(true)
 try{
 const result=await db.rpc('dot_decide',{item,approve})
 if(result.error)throw result.error
 msg(result.data?'Решение записано. Карточки не изменены.':'Уже рассмотрено')
 const latest=await db.rpc('dot_dashboard')
 if(latest.error)throw latest.error
 set(latest.data)
 }catch{msg('Проверьте соединение и откройте панель заново')}
 finally{lock(false)}
 }
 const candidates=React.useMemo(()=>open?findDuplicateCandidates(catalog):[],[open,catalog])
 async function merge(keep_id:string,duplicate_id:string){
  if(busy)return
  lock(true)
  try{const r=await db.rpc('dot_link120',{keep_id,duplicate_id})
   if(r.error||!r.data)throw Error()
   await refresh();msg('Карточки объединены')
  }catch{msg('Не удалось объединить карточки')}finally{lock(false)}
 }
 const r=data?.runs?.[0]?.report
 return <section><button className="rank-row" aria-expanded={open} onClick={()=>show(!open)}>Dot · Управление каталогом<span>{open?'−':'+'}</span></button>
 {open&&<div className="card">{!r?<p>{data===null?'Нет доступа к отчёту':'Загружаем…'}</p>:<>
 <h2>Возможные дубли · {candidates.length}</h2>
 {candidates.map(c=><div className="card" key={c.a+c.b}>{[c.a,c.b].map(id=>{
 const p=catalog.find(x=>x.id===id)!
 return <p key={id}>{p.name} · {p.brewery} · {p.style} · {p.abv} % <button disabled={busy} onClick={()=>merge(id,id===c.a?c.b:c.a)}>Объединить и оставить эту{c.preferred===id?' ★':''}</button></p>})}</div>)}
 <h2>Качество каталога</h2><p>Заполнены 4 характеристики у {r.complete} из {r.total}. С ценами за месяц — {r.priced}.</p>
 <progress max={r.total||1} value={r.complete}/>
 <h3>На проверке · {data.queue?.length||0}</h3><p>Решение сохраняется для Dot. Объединение карточек выполняется отдельно.</p><p role="status">{note}</p>{(data.queue||[]).map((q:any,i:number)=><div className="dot-offer" key={q.review_id||i}><span><b>{q.candidate}</b><small>{q.reason} · {q.details}</small><button disabled={busy||!q.review_id} onClick={()=>decide(q.review_id,true)}>Подтвердить</button> <button disabled={busy||!q.review_id} onClick={()=>decide(q.review_id,false)}>Отклонить</button></span></div>)}
 <details><summary>Журнал проверок</summary>{data.runs.map((x:any)=><p key={x.started}>{new Date(x.started).toLocaleString('ru-RU')} · {x.report.total} карточек · {x.report.pending} на проверке</p>)}</details></>}</div>}</section>
}

