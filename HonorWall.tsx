import React,{useEffect,useRef,useState} from 'react'
import {Badge} from './Badges'

type WallItem={owners?:number,total?:number,done?:number,goal?:number,achievement_id:string,name:string,description:string,category:string,tone:'serious'|'humorous',icon_key:string,secret:boolean,enabled:boolean,earned_at:string|null,seen_at:string|null}
type Favorite={slot:number,honor_id:string}
type Props={db:any,profileId:string,own:boolean}

function HonorIcon({item}:{item:WallItem}){return <Badge code={item.achievement_id} earned={!!item.earned_at}/>}

function WallCard({item,own,onVisible,onFavorite,selected,busy}:{item:WallItem,own:boolean,onVisible:(id:string)=>void,onFavorite:(id:string)=>void,selected:boolean,busy:boolean}){
 const ref=useRef<HTMLDivElement>(null)
 const isNew=own&&!!item.earned_at&&!item.seen_at
 useEffect(()=>{
  const element=ref.current;if(!element||!isNew)return
  if(typeof IntersectionObserver!=='undefined'){
   const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){onVisible(item.achievement_id);observer.disconnect()}})
   observer.observe(element);return ()=>observer.disconnect()
  }
  const check=()=>{const box=element.getBoundingClientRect();if(box.bottom>0&&box.top<innerHeight&&box.right>0&&box.left<innerWidth)onVisible(item.achievement_id)}
  check();window.addEventListener('scroll',check,{passive:true});window.addEventListener('resize',check)
  return ()=>{window.removeEventListener('scroll',check);window.removeEventListener('resize',check)}
 },[isNew,item.achievement_id,onVisible])
 return <article className={'honor-card'+(isNew?' honor-new':'')} ref={ref}>
  <HonorIcon item={item}/>
  {isNew&&<small>Новое</small>}<b>{item.name}</b><small>{item.description}</small>
  {!!item.total&&item.owners!=null&&<small className="rarity">{item.owners===0?'Пока ни у кого':item.owners/item.total<=.1?'Очень редкое':item.owners/item.total<=.3?'Редкое':'Участники'} · {Math.round(item.owners*100/item.total)}%</small>}
  {own&&!!item.goal&&<><progress aria-label={item.name} value={item.earned_at?item.goal:Math.min(item.goal,Number(item.done||0))} max={item.goal}/><small>{item.earned_at?item.goal:Math.min(item.goal,Number(item.done||0))} / {item.goal}{item.goal===1000?' мл':''}</small></>}
  {item.earned_at?<small>Получено {new Date(item.earned_at).toLocaleDateString('ru-RU')}</small>:<small>Пока не получено</small>}
  {own&&item.earned_at&&<button type="button" disabled={busy} aria-pressed={selected} onClick={()=>onFavorite(item.achievement_id)}>{selected?'★ Убрать':'☆ В избранное'}</button>}
 </article>
}

export function HonorWall({db,profileId,own}:Props){
 const [wall,Wall]=useState(false),[items,Items]=useState<WallItem[]>([]),[favorites,Favorites]=useState<Favorite[]>([]),[filter,Filter]=useState<'all'|'earned'|'locked'>('all'),[tone,Tone]=useState<'all'|'serious'|'humorous'>('all'),[error,ErrorMessage]=useState(''),[busy,Busy]=useState(false)
 const [sort,Sort]=useState('new')
 const [search,Search]=useState('')
 const [notice,Notice]=useState('')
 const displayed=useRef(new Set<string>()),pending=useRef(new Set<string>()),flushing=useRef(false),mounted=useRef(true),initialized=useRef(false),previous=useRef(new Set<string>())
 const storageKey='charochka.honors.seen.'+profileId
 function persist(){try{if(pending.current.size)localStorage.setItem(storageKey,JSON.stringify([...pending.current]));else localStorage.removeItem(storageKey)}catch{}}
 function queueDisplayed(){if(!own)return;displayed.current.forEach(id=>pending.current.add(id));displayed.current.clear();persist()}
 async function flush(){
  if(!own||flushing.current||!pending.current.size)return
  flushing.current=true;const sent=[...pending.current]
  try{const {error}=await db.rpc('mark_achievements_seen',{p_ids:sent});if(error)throw error;sent.forEach(id=>pending.current.delete(id));persist();if(mounted.current)Items(old=>old.map(x=>sent.includes(x.achievement_id)&&x.earned_at?{...x,seen_at:new Date().toISOString()}:x))}catch{}finally{flushing.current=false}
 }
 async function load(){
  const [wallResult,favoriteResult]=await Promise.all([db.rpc('honor_wall',{p_user:profileId}),db.from('favorite_honors').select('slot,honor_id').eq('owner',profileId).order('slot')])
  if(!mounted.current)return
  if(wallResult.error||favoriteResult.error){ErrorMessage('Не удалось загрузить достижения. Попробуйте ещё раз.');return}
  const {data:metrics}=await Promise.resolve(db.rpc('honor_metrics')).catch(()=>({data:[]}))||{}
 if(!mounted.current)return
 const next:WallItem[]=(wallResult.data||[]).map((item:WallItem)=>({...item,...(metrics||[]).find((m:any)=>m.code===item.achievement_id)})),earned=new Set(next.filter(x=>x.earned_at).map(x=>x.achievement_id))
  if(own&&initialized.current){const added=next.filter(x=>x.earned_at&&!x.seen_at&&!previous.current.has(x.achievement_id)).length;if(added)Notice('Новых достижений: '+added)}
  previous.current=earned;initialized.current=true;Items(next);Favorites(favoriteResult.data||[]);ErrorMessage('')
 }
 useEffect(()=>{
  mounted.current=true
  if(own){try{const value=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(value))pending.current=new Set(value.filter(x=>typeof x==='string'))}catch{};void flush()}
  void load();const retry=()=>{void flush();void load()},timer=window.setInterval(retry,30000),onPageHide=()=>{queueDisplayed();void flush()}
  window.addEventListener('online',retry);window.addEventListener('pagehide',onPageHide)
  return ()=>{queueDisplayed();void flush();mounted.current=false;clearInterval(timer);window.removeEventListener('online',retry);window.removeEventListener('pagehide',onPageHide)}
 },[profileId,own])
 const onVisible=React.useCallback((id:string)=>{if(own)displayed.current.add(id)},[own])
 function toggleWall(){if(wall){queueDisplayed();void flush()}else {Sort('new');Filter('all');Tone('all');Search('')}Wall(!wall)}
 async function favorite(id:string){
  if(!own||busy)return;const existing=favorites.find(x=>x.honor_id===id),slot=existing?.slot||[1,2,3].find(n=>!favorites.some(x=>x.slot===n))
  if(!slot){ErrorMessage('Можно выбрать не больше трёх достижений.');return}
  Busy(true);try{const {error}=await db.rpc('set_favorite_honor',{p_slot:slot,p_achievement_id:existing?null:id});if(error)throw error;await load()}catch{ErrorMessage('Не удалось сохранить избранное.')}finally{if(mounted.current)Busy(false)}
 }
 const selected=new Set(favorites.map(x=>x.honor_id)),chosen=favorites.map(x=>items.find(y=>y.achievement_id===x.honor_id)).filter((x):x is WallItem=>!!x&&!!x.earned_at)
 const active=items.filter(x=>x.enabled),earnedActive=active.filter(x=>x.earned_at).length,newCount=own?items.filter(x=>x.earned_at&&!x.seen_at).length:0
 const normalize=(text:string)=>text.toLowerCase().replace(/ё/g,'е')
 const query=normalize(search.trim())
 const visible=items.filter(x=>normalize([x.name,x.description,x.category].join(' ')).includes(query)&&(filter==='all'||(filter==='earned'?!!x.earned_at:!x.earned_at))&&(tone==='all'||x.tone===tone)).sort((a,b)=>{if(sort==='rare')return (a.owners??Infinity)-(b.owners??Infinity)||a.name.localeCompare(b.name,'ru');if(sort==='date')return Date.parse(b.earned_at||'1970-01-01')-Date.parse(a.earned_at||'1970-01-01');const rank=(x:WallItem)=>own&&x.earned_at&&!x.seen_at?0:x.earned_at?1:2;return rank(a)-rank(b)||(a.earned_at&&b.earned_at?Date.parse(b.earned_at)-Date.parse(a.earned_at):0)||a.achievement_id.localeCompare(b.achievement_id)})
 return <section className="statistics">
  {chosen.length>0&&<div className="favorite-honors" aria-label="Любимые достижения">{chosen.map(x=><span className="card" key={x.achievement_id}><HonorIcon item={x}/> {x.name}</span>)}</div>}
  <button type="button" className="rank-row" aria-expanded={wall} onClick={toggleWall}><b>Стена почёта</b><span>{earnedActive} / {active.length}{newCount?' · Новых: '+newCount:''} {wall?'−':'+'}</span></button>
  {notice&&<p role="status">{notice}</p>}{error&&<p role="status">{error} <button type="button" onClick={()=>void load()}>Повторить</button></p>}
  {wall&&<><p>{own?`В избранном ${chosen.length} из 3. Выбирайте из полученных достижений.`:'Достижения участника.'}</p><div className="filters" role="group" aria-label="Достижения">{([['all','Все'],['earned','Полученные'],['locked','Закрытые']] as const).map(([value,label])=><button key={value} aria-pressed={filter===value} onClick={()=>Filter(value)}>{label}</button>)}</div><div className="filters" role="group" aria-label="Тип достижения">{([['all','Все типы'],['serious','Серьёзные'],['humorous','Шуточные']] as const).map(([value,label])=><button type="button" key={value} aria-pressed={tone===value} onClick={()=>Tone(value)}>{label}</button>)}</div>
  <div className="filters" aria-label="Порядок наград"><button aria-pressed={sort==='new'} onClick={()=>Sort('new')}>Новые</button><button aria-pressed={sort==='rare'} onClick={()=>Sort('rare')}>По редкости</button><button aria-pressed={sort==='date'} onClick={()=>{Filter('earned');Sort('date')}}>История</button></div>
  <input type="search" aria-label="Поиск достижений" placeholder="Название, условие или категория" value={search} onChange={e=>Search(e.target.value)}/>
  <div className="honor-results"><small role="status">Найдено {visible.length}</small>{(search||tone!=='all'||filter!=='all')&&<button type="button" onClick={()=>{Search('');Sort('new');Tone('all');Filter('all')}}>Сбросить фильтры</button>}</div><div className="honor-grid">{visible.map(item=><WallCard key={item.achievement_id} item={item} own={own} selected={selected.has(item.achievement_id)} busy={busy} onVisible={onVisible} onFavorite={favorite}/>)}</div>{!visible.length&&<p>Нет достижений по этим условиям.</p>}</>}
 </section>
}
