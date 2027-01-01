import React from 'react'
import {MessageCircle,ChevronRight} from 'lucide-react'
import {db,readBeerFacts} from './club'
import {foldOpen,rememberFold,FoldChevron} from './personalFold'
import {answer,priceAnswer,tasteAnswer,type Answer,type Context} from './clubAssistant'
import {knowledgeVersion} from './assistantKnowledge'
import {offerIds} from './duplicates'
import type {Offer} from './prices'
import {loadFacts} from './useBeerFacts'

type Turn={q:string,a:Answer}
export type AssistantMemory={turns:Turn[],last?:string}
const examples=['Что такое IPA?','Сколько напитков в каталоге?','Мои оценки','Как работает Пивное ДНК?']
export function ClubAssistantPanel({catalog,items,user,catalogReady,historyReady,openBeer,memory}:Omit<Context,'last'>&{openBeer:(name:string,type?:string|null)=>void,memory:React.MutableRefObject<AssistantMemory>}){
 const [text,setText]=React.useState(''),[turns,setTurns]=React.useState<Turn[]>(memory.current.turns),[busy,setBusy]=React.useState(false)
 const current=React.useRef<AbortController|null>(null),seq=React.useRef(0),input=React.useRef<HTMLTextAreaElement>(null)
 React.useEffect(()=>()=>{seq.current++;current.current?.abort()},[])
 function save(next:Turn[],last?:string){memory.current={turns:next.slice(-12),last};setTurns(memory.current.turns)}
 async function ask(q:string){
  q=q.trim().slice(0,400)
  if(!q||busy)return
  const stamp=++seq.current,c=new AbortController();current.current=c
  let a=answer(q,{catalog,items,user,catalogReady,historyReady,last:memory.current.last})
  setText('')
  if(a.priceFor){
   setBusy(true)
   const timer=setTimeout(()=>c.abort(),10000)
   try{
    const all=await Promise.all(offerIds(a.priceFor).map(async p_product=>{
     const {data,error}=await db.rpc('dot_offers',{p_product}).abortSignal(c.signal)
     if(error)throw error
     return (Array.isArray(data)?data:[]) as Offer[]
    }))
    const d=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),p=Object.fromEntries(d.map(x=>[x.type,x.value])),today=p.year+'-'+p.month+'-'+p.day
    a={...a,text:a.text+'\n'+priceAnswer(all.flat(),today),source:'Каталог и наблюдения цен Чарочки'}
   }catch{a={...a,text:a.text+'\nЦены сейчас не загрузились. Повтори вопрос позже.'}}
   finally{clearTimeout(timer)}
  }
  if(a.factsFor&&!c.signal.aborted){
   setBusy(true)
   const timer=setTimeout(()=>c.abort(),7000)
   try{
    const f=await loadFacts([a.factsFor],'detail',readBeerFacts,c.signal)
    a={...a,text:a.text+'\n'+tasteAnswer(f[a.factsFor]),source:'Каталог и проверенные характеристики Чарочки'}
   }catch{a={...a,text:a.text+'\nХарактеристики не загрузились, попробуй ещё раз.'}}
   finally{clearTimeout(timer)}
  }
  if(stamp!==seq.current)return
  save([...memory.current.turns,{q,a}],a.selected||memory.current.last)
  setBusy(false)
 }
 return <details className="card personal-fold club-assistant" open={foldOpen('club-assistant')} onToggle={e=>rememberFold('club-assistant',e.currentTarget.open)}>
  <summary className="match-title"><span className="match-title-icon"><MessageCircle size={23}/></span><span className="fold-copy"><strong>Горбатый</strong><small>Спроси о Чарочке или напитке</small></span><FoldChevron size={18}/></summary>
  <p className="assistant-intro">Клубный помощник на основе каталога и базы знаний. Если ответа нет, не буду выдумывать. Работает без платного ИИ; вопросы не отправляются в ChatGPT.</p>
  <div role="log" aria-live="polite" className="assistant-log">
   {turns.map((t,i)=><div key={i} className="assistant-turn"><p className="assistant-q">{t.q}</p><div className="assistant-a"><b>Горбатый</b><p>{t.a.text}</p><small>{t.a.source}</small>{t.a.products?.map(p=><button className="assistant-product" key={p.id} onClick={()=>openBeer(p.name,p.type)}>{p.name}<ChevronRight size={16}/></button>)}</div></div>)}
   {busy&&<p role="status">Проверяю данные…</p>}
  </div>
  <div className="navigator-ideas">{examples.map(q=><button key={q} type="button" disabled={busy} onClick={()=>void ask(q)}>{q}</button>)}</div>
  <form onSubmit={e=>{e.preventDefault();void ask(text)}}>
   <textarea ref={input} aria-label="Вопрос Горбатому" placeholder="Например, чем лагер отличается от эля?" maxLength={400} rows={2} value={text} onChange={e=>setText(e.target.value)} disabled={busy}/>
   <button className="expert-primary" type="submit" disabled={busy||!text.trim()}>Спросить</button>
  </form>
  {turns.length>0&&<button type="button" className="expert-open" disabled={busy} onClick={()=>{save([]);setText('')}}>Очистить диалог</button>}
  <small className="assistant-version">База знаний {knowledgeVersion} · вопросы хранятся только до закрытия приложения</small>
 </details>
}
