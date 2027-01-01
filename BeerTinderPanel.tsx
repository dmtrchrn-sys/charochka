import {foldOpen,rememberFold,FoldChevron} from './personalFold'
import React from 'react'
import {ArrowRight,Heart,ThumbsDown,RotateCcw,Layers3,Beer,Check,RefreshCw} from 'lucide-react'
import {db,type CatalogBeer} from './club'
import {BeerThumb} from './BeerControls'
import {formatAbv} from './abv'
import type {ProfileKind} from './beerDna'
import {primaryId} from './duplicates'
import {canonicalVotes,tinderDeck,tinderRank,swipeDirection,type SwipeVote,type SwipeTotal} from './beerTinder'

export async function ownVotes(user:string,signal:AbortSignal){
 const rows:SwipeVote[]=[]
 for(let offset=0;;offset+=500){
  const {data,error}=await db.from('beer_swipes').select('beer_id,liked,voted_at').eq('owner',user).order('beer_id').range(offset,offset+499).abortSignal(signal)
  if(error||!data)throw error||Error('empty response')
  rows.push(...data);if(data.length<500)return rows
 }
}
async function clubTotals(signal:AbortSignal){
 const rows:SwipeTotal[]=[]
 for(let offset=0;;offset+=500){
  const {data,error}=await db.rpc('beer_tinder_totals').order('beer_id').range(offset,offset+499).abortSignal(signal)
  if(error||!Array.isArray(data))throw error||Error('empty response')
  rows.push(...data);if(data.length<500)return rows
 }
}
export function BeerTinderPanel({catalog,user,ready,error,openBeer,type,onType}:{catalog:CatalogBeer[];user:string;ready:boolean;error:boolean;openBeer:(name:string,type?:string|null)=>void;type:ProfileKind;onType:(type:ProfileKind)=>void}){
 const [votes,setVotes]=React.useState<SwipeVote[]|null>(null)
 const [totals,setTotals]=React.useState<SwipeTotal[]|null>(null)
 const [voteError,setVoteError]=React.useState('')
 const [totalError,setTotalError]=React.useState(false)
 const [busy,setBusy]=React.useState(false),[reload,setReload]=React.useState(0),[dx,setDx]=React.useState(0)
 const active=React.useRef(true),locked=React.useRef(false),totalAbort=React.useRef<AbortController|null>(null)
 const start=React.useRef<{x:number;y:number;pointer:number}|null>(null)
 const refreshTotals=React.useCallback(async()=>{
  totalAbort.current?.abort()
  const controller=new AbortController();totalAbort.current=controller
  try{const rows=await clubTotals(controller.signal);if(!controller.signal.aborted&&active.current){setTotals(rows);setTotalError(false)}}
  catch{if(!controller.signal.aborted&&active.current)setTotalError(true)}
 },[])
 React.useEffect(()=>{
  active.current=true
  const ctl=new AbortController()
  setVoteError('')
  ownVotes(user,ctl.signal).then(rows=>{if(!ctl.signal.aborted)setVotes(rows)}).catch(()=>{if(!ctl.signal.aborted)setVoteError('Не удалось загрузить твои голоса.')})
  void refreshTotals()
  const timer=window.setInterval(()=>{if(!document.hidden)void refreshTotals()},45000)
  return ()=>{active.current=false;ctl.abort();totalAbort.current?.abort();window.clearInterval(timer)}
 },[user,reload,refreshTotals])
 const deck=React.useMemo(()=>votes?tinderDeck(catalog,votes,type,user,primaryId):[],[catalog,votes,type,user])
 const product=ready&&!error&&votes?deck[0]:undefined
 const ranked=React.useMemo(()=>tinderRank(catalog,totals||[],type,primaryId),[catalog,totals,type])
 const products=React.useMemo(()=>new Map(catalog.map(b=>[b.id,b])),[catalog])
 const personal=React.useMemo(()=>[...canonicalVotes(votes||[],primaryId)].filter(([id])=>products.get(id)?.beer_type===type).map(([,v])=>v),[votes,products,type])
 const last=personal.slice().sort((a,b)=>Date.parse(b.voted_at)-Date.parse(a.voted_at)||b.beer_id.localeCompare(a.beer_id))[0]
 const likeCount=personal.filter(v=>v.liked).length
 async function vote(liked:boolean){
  if(!product||locked.current)return
  locked.current=true;setBusy(true);setVoteError('')
  try{
   const {data,error}=await db.from('beer_swipes').upsert({owner:user,beer_id:product.id,liked},{onConflict:'owner,beer_id'}).select('beer_id,liked,voted_at').single()
   if(error||!data)throw error||Error('missing vote')
   if(active.current){setVotes(old=>[...(old||[]).filter(v=>v.beer_id!==product.id),data]);void refreshTotals()}
  }catch{if(active.current)setVoteError('Голос не сохранён. Повтори попытку.')}
  finally{locked.current=false;if(active.current){setBusy(false);setDx(0)}}
 }
 async function undo(){
  if(!last||locked.current)return
  locked.current=true;setBusy(true);setVoteError('')
  try{
   const {data,error}=await db.from('beer_swipes').delete().eq('owner',user).eq('beer_id',last.beer_id).eq('voted_at',last.voted_at).select('beer_id')
   if(error||!data?.length)throw error||Error('vote changed')
   if(active.current){setVotes(old=>(old||[]).filter(v=>v.beer_id!==last.beer_id));void refreshTotals()}
  }catch{if(active.current)setVoteError('Не удалось отменить голос. Обнови данные.')}
  finally{locked.current=false;if(active.current)setBusy(false)}
 }
 function pointerDown(e:React.PointerEvent<HTMLDivElement>){
  if(busy||!product||!e.isPrimary||e.button!==0)return
  start.current={x:e.clientX,y:e.clientY,pointer:e.pointerId}
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function pointerMove(e:React.PointerEvent<HTMLDivElement>){
  const s=start.current;if(!s||s.pointer!==e.pointerId)return
  const x=e.clientX-s.x,y=e.clientY-s.y
  if(Math.abs(x)>Math.abs(y))setDx(Math.max(-130,Math.min(130,x)))
 }
 function pointerEnd(e:React.PointerEvent<HTMLDivElement>){
  const s=start.current;start.current=null;setDx(0)
  if(!s||s.pointer!==e.pointerId)return
  const direction=swipeDirection(e.clientX-s.x,e.clientY-s.y)
  if(direction!==null)void vote(direction)
 }
 function resetPointer(){start.current=null;setDx(0)}
 const rows=(kind:'likes'|'dislikes')=><section className="tinder-top">
  <h3>{kind==='likes'?<Heart size={17}/>:<ThumbsDown size={17}/>} {kind==='likes'?'Топ-5 лайков':'Топ-5 дизлайков'}</h3>
  {ranked[kind].length?<table><tbody>{ranked[kind].map((r,i)=><tr key={r.product.id}><td>{i+1}</td><td><button type="button" onClick={()=>openBeer(r.product.name,r.product.beer_type)}>{r.product.name}</button></td><td>{r[kind]}</td></tr>)}</tbody></table>:<p>{totals?'Пока нет голосов.':totalError?'Не удалось загрузить рейтинг.':'Загружаем рейтинг…'}</p>}
 </section>
 return <details className="card beer-tinder personal-fold" open={foldOpen('BeerTinderPanel')} onToggle={e=>rememberFold('BeerTinderPanel',e.currentTarget.open)}>
  <summary className="match-title"><span className="match-title-icon"><Layers3 size={23}/></span><span className="fold-copy"><strong>Пивной тиндер</strong><small>Листай карточки и голосуй за напитки.</small></span><FoldChevron size={18}/></summary>
  <div className="match-type" role="group" aria-label="Вид пива в тиндере">
   <button type="button" aria-pressed={type==='alcoholic'} disabled={busy} onClick={()=>onType('alcoholic')}>Пиво</button>
   <button type="button" aria-pressed={type==='nonalcoholic'} disabled={busy} onClick={()=>onType('nonalcoholic')}>Б/А</button>
  </div>
  <div className="tinder-game">
   <div className="tinder-progress"><span><Heart size={15}/> {likeCount}</span><span>{votes?personal.length+' голосов':'—'}</span><span><ThumbsDown size={15}/> {personal.length-likeCount}</span></div>
   {product?<div className="tinder-stage">
    <div className="tinder-swipecard" key={product.id} data-beer-id={product.id} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={resetPointer} onLostPointerCapture={resetPointer}
     style={{transform:'translateX('+dx+'px) rotate('+dx/22+'deg)'}}>
      <span className={'tinder-swipe-indicator '+(dx>0?'yes':'no')} style={{opacity:Math.min(Math.abs(dx)/75,1)}} aria-hidden="true">{dx>0?'Нравится':'Не нравится'}</span>
      <BeerThumb key={product.id} product={product}/>
      <h3>{product.name}</h3>
      <p>{[product.brewery,product.country].filter(Boolean).join(' · ')}</p>
      <p className="tinder-spec">{[product.style,product.abv!=null?formatAbv(product):null].filter(Boolean).join(' · ')}</p>
      <button type="button" className="tinder-open" disabled={busy} onPointerDown={e=>e.stopPropagation()} onClick={()=>openBeer(product.name,product.beer_type)}>Карточка напитка <ArrowRight size={14}/></button>
    </div>
   </div>:<div className="tinder-empty" role="status">{ready&&!error&&votes?<Check size={32}/>:<Beer size={32}/>}<p>{error?'Каталог недоступен.':!votes?voteError||'Загружаем твои голоса…':!ready?'Загружаем каталог…':'Все напитки этого раздела просмотрены.'}</p></div>}
   <div className="tinder-actions">
    <button type="button" className="tinder-no" disabled={!product||busy} onClick={()=>void vote(false)}><ThumbsDown size={21}/> Не нравится</button>
    <button type="button" className="tinder-yes" disabled={!product||busy} onClick={()=>void vote(true)}><Heart size={21}/> Нравится</button>
   </div>
   <p className="tinder-hint">Смахни влево или вправо</p>
   <button type="button" className="tinder-undo" disabled={!last||busy} onClick={()=>void undo()}><RotateCcw size={14}/> Отменить последний</button>
   {voteError&&<div role="status" className="tinder-error">{voteError}<button type="button" disabled={busy} onClick={()=>setReload(n=>n+1)}>Обновить данные</button></div>}
  </div>
  <div className="tinder-club-title"><h3>Выбор клуба</h3><button type="button" title="Обновить рейтинг клуба" aria-label="Обновить рейтинг клуба" onClick={()=>void refreshTotals()}><RefreshCw size={15}/></button></div>
  {totalError&&totals&&<p className="tinder-error" role="status">Не удалось обновить рейтинг. Показаны последние данные.</p>}
  {rows('likes')}{rows('dislikes')}
 </details>
}
