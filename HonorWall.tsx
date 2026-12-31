import {Trophy,ChevronDown,Plus} from 'lucide-react'
import {clubScroll} from './clubScroll'
import React,{useEffect,useRef,useState} from 'react'
import {newestEarned} from './honors'
import {Badge} from './Badges'

type WallItem={owners?:number,total?:number,done?:number,goal?:number,achievement_id:string,name:string,description:string,category:string,tone:'serious'|'humorous',icon_key:string,secret:boolean,enabled:boolean,earned_at:string|null,seen_at:string|null}
type Favorite={slot:number,honor_id:string}
type Props={header:(status:React.ReactNode)=>React.ReactNode,db:any,profileId:string,own:boolean}

function HonorIcon({item}:{item:WallItem}){return <Badge code={item.achievement_id}/>}

function WallCard({item,own,onVisible}:{item:WallItem,own:boolean,onVisible:(id:string)=>void}){
 const ref=useRef<HTMLDivElement>(null)
 const goal=Math.max(1,Number(item.goal)||1)
 const done=Math.max(0,Math.min(goal,Number(item.done)||0))
 const isNew=own&&!!item.earned_at&&!item.seen_at
 useEffect(()=>{
  const element=ref.current;if(!element||!isNew)return
  if(typeof IntersectionObserver!=='undefined'){
   const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){onVisible(item.achievement_id);observer.disconnect()}})
   observer.observe(element);return ()=>observer.disconnect()
  }
  const viewport=clubScroll()
  const check=()=>{const box=element.getBoundingClientRect(),bounds=viewport.getBoundingClientRect();if(box.bottom>bounds.top&&box.top<bounds.bottom&&box.right>0&&box.left<innerWidth)onVisible(item.achievement_id)}
  check();viewport.addEventListener('scroll',check,{passive:true});window.addEventListener('resize',check)
  return ()=>{viewport.removeEventListener('scroll',check);window.removeEventListener('resize',check)}
 },[isNew,item.achievement_id,onVisible])
 return <article className={'honor-card'+(isNew?' honor-new':'')} ref={ref}>
  <HonorIcon item={item}/>
  <div className="award-copy"><b>{item.name}{isNew&&<em>Новое</em>}</b><small>{item.description}</small>
  {item.earned_at?<div className="award-meta">{!!item.total&&item.owners!=null&&<small className="rarity">{item.owners===0?'Пока ни у кого':item.owners/item.total<=.1?'Очень редкое':item.owners/item.total<=.3?'Редкое':'Участники'} · {Math.round(item.owners*100/item.total)}%</small>}
  <small>{new Date(item.earned_at!).toLocaleDateString('ru-RU')}</small></div>:own&&<div className="honor-progress">
   {item.goal!=null?<><progress aria-label={item.name} value={done} max={goal}/><span>{done} / {goal}{['ach_volume_total','ach_friday'].includes(item.achievement_id)?' мл':''}</span></>:<small>Прогресс недоступен</small>}
  </div>}</div>

 </article>
}

export function HonorWall({header,db,profileId,own}:Props){
 const [wall,Wall]=useState(false),[items,Items]=useState<WallItem[]>([]),[favorites,Favorites]=useState<Favorite[]>([]),[error,ErrorMessage]=useState(''),[busy,Busy]=useState(false)
 const [slotPicker,setSlotPicker]=useState<number|null>(null)
 const [locked,setLocked]=useState<WallItem[]>([])
 const [closed,setClosed]=useState(false)
 const [ready,Ready]=useState(false)
 const displayed=useRef(new Set<string>()),pending=useRef(new Set<string>()),flushing=useRef(false),mounted=useRef(true)
 const storageKey='charochka.honors.seen.'+profileId
 function persist(){try{if(pending.current.size)localStorage.setItem(storageKey,JSON.stringify([...pending.current]));else localStorage.removeItem(storageKey)}catch{}}
 function queueDisplayed(){if(!own)return;displayed.current.forEach(id=>pending.current.add(id));displayed.current.clear();persist()}
 async function flush(){
  if(!own||flushing.current||!pending.current.size)return
  flushing.current=true;const sent=[...pending.current]
  try{const {error}=await db.rpc('mark_achievements_seen',{p_ids:sent});if(error)throw error;sent.forEach(id=>pending.current.delete(id));persist();if(mounted.current)Items(old=>old.map(x=>sent.includes(x.achievement_id)&&x.earned_at?{...x,seen_at:new Date().toISOString()}:x))}catch{}finally{flushing.current=false}
 }
 const request=useRef(0)
 async function load(){
  const stamp=++request.current
  try{
   const [wallResult,favoriteResult,metricResult]=await Promise.all([
    db.rpc('honor_wall',{p_user:profileId}),
    db.from('favorite_honors').select('slot,honor_id').eq('owner',profileId).order('slot'),
    Promise.resolve(db.rpc('honor_metrics')).catch(()=>null)
   ])
   if(!mounted.current||stamp!==request.current)return
   if(wallResult.error||favoriteResult.error)throw Error()
   const metrics=new Map<string,Partial<WallItem>>((metricResult?.data||[]).map((m:Partial<WallItem>&{code:string})=>[m.code,m]))
   const list:WallItem[]=wallResult.data||[]
   const next=newestEarned<WallItem>(list).map(item=>({...item,...metrics.get(item.achievement_id)}))
   const lockedItems=list.filter(x=>x.enabled&&!x.secret&&!x.earned_at).map(x=>own?{...x,...metrics.get(x.achievement_id)}:x)
   const progress=(x:WallItem)=>x.goal?Number(x.done||0)/x.goal:-1
   setLocked(lockedItems.sort((a,b)=>progress(b)-progress(a)||a.name.localeCompare(b.name,'ru')))
   Ready(true);Items(next)
   Favorites((favoriteResult.data||[]).filter((f:Favorite)=>next.some(x=>x.achievement_id===f.honor_id)))
   ErrorMessage('')
  }catch{
   if(mounted.current&&stamp===request.current)ErrorMessage('Не удалось загрузить достижения. Попробуйте ещё раз.')
  }
 }
 useEffect(()=>{
  mounted.current=true
  if(own){try{const value=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(value))pending.current=new Set(value.filter(x=>typeof x==='string'))}catch{};void flush()}
  void load();const retry=()=>{void flush();void load()},timer=window.setInterval(()=>{if(!document.hidden)retry()},30000),onPageHide=()=>{queueDisplayed();void flush()}
  window.addEventListener('online',retry);window.addEventListener('pagehide',onPageHide)
  return ()=>{queueDisplayed();void flush();mounted.current=false;clearInterval(timer);window.removeEventListener('online',retry);window.removeEventListener('pagehide',onPageHide)}
 },[profileId,own])
 const onVisible=React.useCallback((id:string)=>{if(own)displayed.current.add(id)},[own])
 function toggleWall(){
  setClosed(false);if(wall){queueDisplayed();void flush()}
  Wall(!wall)
 }
 async function favorite(id:string,target?:number){
  if(!own||busy)return;const existing=favorites.find(x=>x.honor_id===id),slot=target||existing?.slot||[1,2,3].find(n=>!favorites.some(x=>x.slot===n))
  if(!slot){ErrorMessage('Можно выбрать не больше трёх достижений.');return}
  Busy(true);try{const {error}=await db.rpc('set_favorite_honor',{p_slot:slot,p_achievement_id:existing?null:id});if(error)throw error;await load();setSlotPicker(null)}catch{ErrorMessage('Не удалось обновить достижения.')}finally{if(mounted.current)Busy(false)}
 }
 const selected=new Set(favorites.map(x=>x.honor_id)),chosen=favorites.map(x=>items.find(y=>y.achievement_id===x.honor_id)).filter((x):x is WallItem=>!!x&&!!x.earned_at)
 const newCount=own?items.filter(x=>!x.seen_at).length:0
 const available=items.filter(x=>!selected.has(x.achievement_id))
 const visible=closed?locked:items
 const status=<div className="top-awards">
 {!own&&!chosen.length?<span className="no-pins">{ready?"Пока не выбраны":"Загрузка…"}</span>:[1,2,3].map(slot=>{
 const item=chosen.find(x=>x.achievement_id===favorites.find(f=>f.slot===slot)?.honor_id)
 const icon=item?<><HonorIcon item={item}/><small>{item.name}</small></>:own?<span className="award-add"><Plus size={24}/></span>:null
 return own?<button type="button" key={slot} disabled={busy} aria-expanded={slotPicker===slot}
 aria-label={item?'Изменить достижение «'+item.name+'»':'Добавить достижение '+slot}
 onClick={()=>{if(wall)toggleWall();setSlotPicker(slotPicker===slot?null:slot)}}>{icon}</button>:<span key={slot} title={item?.name} aria-label={item?.name}>{icon}</span>
 })}
 </div>
 return <>{header(status)}<section className="statistics wall-section">
  <button type="button" className="rank-row wall-title" aria-expanded={wall||slotPicker!==null} onClick={()=>{if(slotPicker!==null)setSlotPicker(null);else toggleWall()}}>
   <Trophy size={19}/><span>Стена почёта</span>{newCount>0&&<span role="status" aria-label={'Новых достижений: '+newCount} className="wall-count">+{newCount}</span>}
   <span className="wall-total">{ready?items.length:'…'}<ChevronDown size={18}/></span>
  </button>
  {own&&slotPicker!==null&&<section className="card award-picker">
 <h3>{available.length?'Выберите достижение':'Топ 3 ачивки'}</h3>
 {!ready?<p>Загружаем…</p>:!items.length?<p>Здесь появятся ваши первые достижения.</p>:!available.length?<p>Все полученные достижения уже в топе. Здесь появятся новые, когда вы их откроете.</p>:available.map(x=><button key={x.achievement_id} className="rank-row" disabled={busy} onClick={()=>favorite(x.achievement_id,slotPicker)}><HonorIcon item={x}/>{x.name}</button>)}
 {favorites.some(x=>x.slot===slotPicker)&&<button disabled={busy} onClick={()=>favorite(favorites.find(x=>x.slot===slotPicker)!.honor_id)}>Убрать из топа</button>}
 <button onClick={()=>setSlotPicker(null)}>Закрыть</button>
 </section>}{error&&<p role="status">{error} <button type="button" onClick={()=>void load()}>Повторить</button></p>}
  {wall&&ready&&<div className="honor-tabs" role="group" aria-label="Фильтр достижений">
   <button type="button" aria-pressed={!closed} onClick={()=>setClosed(false)}>Открытые · {items.length}</button>
   <button type="button" aria-pressed={closed} onClick={()=>{queueDisplayed();void flush();setClosed(true)}}>Закрытые · {locked.length}</button>
  </div>}
  {wall&&ready&&(visible.length?<>
  <div className="honor-grid">{visible.map(item=><WallCard key={item.achievement_id} item={item} own={own} onVisible={onVisible}/>)}</div></>:<p>{closed?'Все достижения открыты.':own?'Здесь появятся ваши первые достижения.':'Пока нет достижений.'}</p>)}
 </section></>
}

