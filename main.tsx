import {ClubAssistantPanel,type AssistantMemory} from './ClubAssistantPanel'
import {NavigatorPanel} from './NavigatorPanel'
import {useBeerFacts} from './useBeerFacts'
import {readBeerFacts} from './club'
import {formatAbv} from './abv'
import {BeerCharacteristicsSummary} from './BeerCharacteristicsSummary'
import {dailyFeed,dailyTotal} from './dailyFeed'
import {portionSizes,portionCounts,draftQuantity,defaultQuantity,canRepeatPortion} from './portions'
import {ProductImage} from './ProductImage'
import {version as releaseVersion} from './package.json'
import {uniqueCatalog,primaryId,primaryName} from './duplicates'
import {flushSync} from 'react-dom'
import {BeerDnaPanel} from './BeerDnaPanel'
import {BeerExpertPanel} from './BeerExpertPanel'
import {TasteMatchPanel} from './TasteMatchPanel'
import {BeerTinderPanel} from './BeerTinderPanel'
import type {ProfileKind} from './beerDna'
import type {MatchState} from './tasteMatch'
import {matchesDrink,searchRank} from './search'
import {db,beerKey,beerScores,scoreText,type Member,type Item,type CatalogBeer,type Wish,type BeerKind} from './club'
import {DrinkType,BeerThumb,autoPhoto} from './BeerControls'
import {Catalog} from './Catalog'
import {PhotoPicker} from './PhotoPicker'
import {ReviewLink,reviewFromUrl} from './ReviewLink'
import {NewBeerForm} from './NewBeerForm'

import {DotPrices} from './DotPrices'

import {loginEmail} from './login.ts'
import {clubScroll} from './clubScroll'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {HonorWall} from './HonorWall'
import {Statistics} from './Statistics'
import {Ellipsis,X,Bell,Heart,ChevronDown,Star,Beer,MessageCircle,NotebookPen,SlidersHorizontal,RefreshCw,House,Search,Users,Plus,UserRound,ArrowRight,LockKeyhole,LogOut,ChartColumn} from 'lucide-react'
const ratingDescriptions=["В раковину. Немедленно.","Даже врагу не пожелаю","Оскорбление солода","Зачем я это купил?","Деньги на ветер","Вода из-под пивного крана","Второго шанса не будет","Допью из принципа","Без претензий, как и без вкуса","Больше не поведусь","Сойдёт, чё уж там","Без претензий. Как и без вкуса","Не шедевр, но и не уголовное дело","Сойдёт, чё уж там","Крепкий середнячок","А пивовар-то молодец","Рекомендасьен!","Рекомендасьён!","Пивовара — к государственной награде!","Пивовара — к государственной награде","Жидкое золото"]
const wholeRating=(v:unknown)=>Math.max(0,Math.min(10,Math.round(Number(v)||0)))
const portionLabel=(v:number)=>v===1000?'1 л':v+' мл'
function Portion({name='consumed_volume_ml',value,onSelect,onCustom,onClear}:{
 name?:'consumed_volume_ml'|'quantity'|'volume_ml',value:number|null,onSelect:(n:number)=>void,
 onCustom?:()=>void,onClear?:()=>void
}){
 const count=name==='quantity'
 const label=count?'Порций':name==='volume_ml'?'Объём':'Объём порции'
 const choices=count?portionCounts:portionSizes
 const format=count?String:portionLabel
 const menuHeight=(choices.length+Number(!!onCustom)+Number(!!onClear))*46+10
 const box=React.useRef<HTMLDivElement>(null)
 const toggle=React.useRef<HTMLButtonElement>(null)
 const [menu,setMenu]=state<{above:boolean,height:number}|null>(null)
 const close=()=>setMenu(null)
 const open=!!menu
 React.useEffect(()=>{
  if(!open)return
  function outside(e:PointerEvent){if(!box.current?.contains(e.target as Node))close()}
  document.addEventListener('pointerdown',outside)
  window.addEventListener('resize',close)
  return ()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',close)}
 },[open])
 function show(){
  if(open)return close()
  const r=toggle.current!.getBoundingClientRect()
  const scroller=clubScroll(),viewport=scroller.getBoundingClientRect()
  const fade=parseFloat(getComputedStyle(scroller).paddingBottom)||0
  const visible=window.visualViewport
  const bottom=Math.min(viewport.bottom-fade,visible?visible.offsetTop+visible.height:window.innerHeight)
  const top=Math.max(viewport.top,visible?.offsetTop??0)
  const up=box.current!.getBoundingClientRect().top-top-8,down=bottom-r.bottom-8
  const above=down<menuHeight&&up>down
  setMenu({above,height:Math.max(64,Math.floor(above?up:down))})
 }
 function done(){close();toggle.current?.focus({preventScroll:true})}
 return <div className="portion" ref={box} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))close()}} onKeyDown={e=>{
  if(e.key==='Escape'&&open){e.preventDefault();done()}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   if(!open)show()
   const target=e.target
   const delta=e.key==='ArrowDown'?1:-1
   requestAnimationFrame(()=>{
    const buttons=Array.from(box.current?.querySelectorAll<HTMLButtonElement>('.portion-options button')||[])
    const i=buttons.indexOf(target as HTMLButtonElement)
    buttons[i<0?(delta===1?0:buttons.length-1):(i+delta+buttons.length)%buttons.length]?.focus()
   })
  }
 }}>
 <span>{label}</span><input type="hidden" name={name} value={value??''}/>
 <button ref={toggle} type="button" className="portion-toggle" aria-label={label+', '+(value?format(value):'не указан')} aria-expanded={open} onClick={show}>
 {value?format(value):'Выбрать'}<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></button>
 {menu&&<div className="portion-options" role="group" aria-label={label} data-above={menu.above} data-compact={menu.height<menuHeight} style={{maxHeight:menu.height}}>
 {choices.map(v=><button type="button" key={v} aria-pressed={v===value} onClick={()=>{onSelect(v);done()}}>{format(v)}{v===value&&<span aria-hidden="true">✓</span>}</button>)}
 {onCustom&&<button type="button" onClick={()=>{close();onCustom()}}>Другой…</button>}
 {onClear&&<button type="button" onClick={()=>{onClear();done()}}>Не указан</button>}
 </div>}
 </div>
}
function ratingDescription(value:number|null|undefined){return value!=null&&Number.isInteger(value*2)?ratingDescriptions[value*2]||'':''}
let ticket=new URLSearchParams(location.hash.slice(1)).get('invite')
if(ticket||new URLSearchParams(location.search).has('v'))history.replaceState(null,'',location.pathname+(reviewFromUrl()?'?review='+reviewFromUrl():''))
const labels=['Лента','Подборка','Добавить','Профиль']
const collectionTabs=['Для тебя','Рейтинг','Каталог'] as const
function Login(){
 const [join,J]=state(!!ticket),[msg,M]=state(''),[busy,B]=state(false)
 async function submit(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();B(true);M('')
 const f=new FormData(e.currentTarget), login=String(f.get('login')).trim().normalize('NFC'),password=String(f.get('password'))
 try{
 if(join){
 const {error}=await db.functions.invoke('club-register',{body:{login,password,ticket}})
 if(error)return M(error.context?.status===403?'Ссылка недействительна. Попросите новое приглашение.':error.context?.status===409?'Имя уже занято. Войдите или выберите другое имя.':error.context?.status===422?'Выберите другой пароль длиной от 6 символов.':'Не удалось создать профиль. Попробуйте ещё раз чуть позже.')
 J(false)
 }
 const {error}=await db.auth.signInWithPassword({email:loginEmail(login),password})
 if(error)M(!error.status||error.status>=500?'Нет связи с клубом. Повторите попытку.':error.status===429?'Слишком много попыток входа. Попробуйте позже.':'Не удалось войти. Проверьте логин и пароль.')
 }catch{M('Нет связи с клубом. Повторите попытку.')}finally{B(false)}
 }
 return <main className="min-h-[100svh] grid content-center text-center max-w-md">
 <img className="mx-auto w-20 club-logo" src="mug-192.png" alt=""/>
 <h1 className="text-5xl mt-5">Чарочка</h1><p className="tracking-[.24em] text-xs mt-3 uppercase">Закрытый пивной клуб</p>
 <form onSubmit={submit} className="text-left mt-8">
 {join?<><h2>Кого я вижу! Новый член сообщества пивных дегустаций прибыл!</h2><p>Регистрируйся и вливайся в новое сообщество!</p></>:<h2>Вход в клуб</h2>}
 <label>Логин<input onBlur={e=>{e.currentTarget.value=e.currentTarget.value.trim()}} autoCapitalize="none" autoComplete="username" required pattern="[A-Za-zА-Яа-яЁё0-9_]{3,24}" name="login" placeholder="Например, Пивозавр" title="3–24 символа, русские и английские буквы, цифры и _"/></label>
 {join&&<p className="text-sm">Это имя увидят участники клуба. Используйте его для входа.</p>}
 <label>Пароль<input type="password" autoComplete={join?'new-password':'current-password'} required name="password" minLength={6} maxLength={72} placeholder={join?"От 6 символов":"Ваш пароль"}/></label>
 {!join&&<button type="button" onClick={()=>M('Напиши админу для восстановления (Митрич)')}>Забыл пароль</button>}
 {msg&&<p role="alert">{msg}</p>}
 <button className="cta" disabled={busy}>{busy?'Подождите…':join?'Создать профиль':'Войти'} <ArrowRight size={19}/></button>
 </form>
 {ticket?<button className="mt-5" onClick={()=>{J(!join);M('')}}>{join?'Уже в клубе? Войти':'Создать профиль'}</button>:<p className="flex justify-center items-center gap-2 mt-6 text-sm"><LockKeyhole size={15}/>Регистрация по приглашению</p>}
 </main>
}
function MemberPassword({member}:{member:Member}){
 const [password,setPassword]=state(''),[busy,setBusy]=state(false),[message,setMessage]=state('')
 async function issue(){
 if(busy||!confirm('Сменить пароль участника '+member.nickname+'? Старый пароль перестанет работать.'))return
 setBusy(true);setMessage('');setPassword('')
 try{
 const {data,error}=await db.functions.invoke('club-password',{body:{memberId:member.id}})
 if(error||!data?.password)throw Error()
 setPassword(data.password)
 }catch{setMessage('Проверьте соединение и повторите выдачу пароля.')}finally{setBusy(false)}
 }
 return <section className="member-password">
 <button className="password-trigger" disabled={busy} onClick={issue}>Временный пароль</button>
 {password&&<><p>Временный пароль для {member.nickname}</p><input readOnly value={password} onFocus={e=>e.target.select()}/>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(password);setMessage('Скопировано')}catch{setMessage('Выделите пароль и скопируйте вручную')}}}>Скопировать</button>
 <button onClick={()=>{setPassword('');setMessage('')}}>Скрыть</button></>}
 {message&&<p role="status">{message}</p>}</section>
}
function Avatar({name,avatar,photo}:{name:string,avatar?:string,photo?:string|null}){
 return <span aria-hidden className="avatar">{photo?<img src={photo} alt=""/>:name.slice(0,1).toUpperCase()}</span>
}
function ToastArt(){
 return <svg className="toast-art" viewBox="0 0 260 156" aria-hidden>
 <defs>
 <linearGradient id="ale" x2="0" y2="1"><stop stopColor="#ffcf51"/><stop offset="1" stopColor="#df6718"/></linearGradient>
 <g id="pint" stroke="#251909" strokeWidth="4" strokeLinejoin="round">
 <path d="M-35 21H-52Q-62 21-62 34V58Q-62 70-48 70H-33V59H-46Q-51 59-51 53V38Q-51 32-45 32H-35Z" fill="#ffcf72"/>
 <rect x="-40" y="7" width="72" height="90" rx="10" fill="#ffe3a4"/>
 <path fill="url(#ale)" stroke="none" d="M-32 16H24V84H-32Z"/>
 <path d="M-19 38V72M-4 38V72M11 38V72" stroke="#ffdf88" strokeWidth="5" strokeLinecap="round"/>
 <path fill="#fff1ca" d="M-36 21C-55 18-46-4-34-3Q-24-22-6-12Q9-22 19-7C38-10 44 15 29 19L22 20V31C22 41 8 41 8 31V19Q-4 27-13 19Q-24 26-36 21Z"/>
 </g></defs>
 <ellipse cx="130" cy="143" rx="85" ry="6" fill="#1a120c" opacity=".65"/>
 <g fill="none" stroke="#ffbe55" strokeWidth="3" strokeLinecap="round"><path d="M130 18V5M116 22L108 12M144 22L152 12M23 104H35M29 98V110M221 35H233M227 29V41"/></g>
 <use href="#pint" transform="translate(94 41) rotate(-16)"/>
 <use href="#pint" transform="translate(166 41) scale(-1 1) rotate(-16)"/>
 </svg>
}
function ReviewPhoto({id,beer}:{id:string,beer:string}){
 const [src,setSrc]=state(''),[retry,attempt]=state(0),[full,expand]=state(false)
 const box=React.useRef<HTMLDivElement>(null)
 useEffect(()=>{
 let active=true
 const observer=new IntersectionObserver(([e])=>{
 if(!e.isIntersecting)return
 observer.disconnect()
 db.from('reviews').select('photo').eq('id',id).single().then(({data})=>{
 if(active)setSrc(data?.photo?.startsWith('data:image/jpeg;base64,/9j/')?data.photo:'error')
 })
 },{rootMargin:'250px'})
 observer.observe(box.current!)
 return ()=>{active=false;observer.disconnect()}
 },[id,retry])
 return <div ref={box} className="picture">{src==='error'?<button onClick={()=>{setSrc('');attempt(retry+1)}}>Загрузить фото ещё раз</button>:src?
 <button type="button" aria-expanded={full} aria-label={full?'Свернуть фото':'Показать фото целиком'} onClick={()=>expand(!full)}><img className={full?'full':''} src={src} alt={beer} onError={()=>setSrc('error')}/></button>:<span>Загружаем фото…</span>}</div>
}
function ReviewFields({volume,onVolume,price}:{volume:string,onVolume:(v:string)=>void,price?:number}){
 const [custom,setCustom]=state(false)
 const manual=custom||!!volume&&!portionSizes.includes(Number(volume))
 return <>
 {manual?<div className="custom-volume">
  <label>Объём, мл<input autoFocus={custom} name="volume_ml" inputMode="numeric" type="number" min="1" max="100000" value={volume} onChange={e=>{setCustom(true);onVolume(e.target.value)}}/></label>
  <button type="button" aria-label="Вернуться к выбору объёма" onClick={()=>{onVolume('');setCustom(false)}}><X size={16}/></button>
 </div>:<Portion name="volume_ml" value={Number(volume)||null} onSelect={v=>onVolume(String(v))}
   onCustom={()=>{onVolume('');setCustom(true)}} onClear={volume?()=>onVolume(''):undefined}/>}
 <label>Цена, ₽<input name="price" inputMode="decimal" pattern="[0-9]{1,7}([.,][0-9]{1,2})?" placeholder="По желанию" defaultValue={price??''}/></label>
 </>
}

const actions={review:'Выложил обзор',rating:'Оценил пиво',checkin:'Бахнул пивка',comment:'Оставил комментарий'}
const reactionIcons:Record<string,string>={'разъеб':'🔥','угар':'😂','согласен':'🤝','не согласен':'👎','клоун':'🤡','провал':'💩'}
type ReactionRow={author:string,reaction:string,review_id?:string,event_id?:string}
const ReactionsContext=React.createContext({viewer:'',rows:new Map<string,ReactionRow[]>(),reload:async()=>{},error:false})
async function readReactions(table:string,target:string){
 const rows:ReactionRow[]=[]
 for(let i=0;;i+=500){
  const {data,error}=await db.from(table).select('*').order(target).order('author').order('reaction').range(i,i+499)
  if(error)throw error
  rows.push(...data||[])
  if(!data||data.length<500)return rows
 }
}
function Reactions({id,kind,ownEvent,discuss,count,dayIds}:{dayIds?:string[],id:string,kind:Item['kind'],ownEvent:boolean,discuss:()=>void,count:number}){
 const {viewer,rows,reload:load,error:unavailable}=React.useContext(ReactionsContext),items=rows.get(id)||[]
 const [error,E]=state(''),[busy,B]=state(false),[menu,Q]=state(false)
 const options=['разъеб','угар','согласен','не согласен','клоун','провал']
 const labels=reactionIcons
 const table=kind==='review'?'reactions':'event_reactions',target=kind==='review'?'review_id':'event_id'
 const mine=new Set(items.filter(x=>x.author===viewer).map(x=>x.reaction))
 async function choose(reaction:string){
 if(busy||ownEvent||!viewer||unavailable)return
 B(true);E('')
 try{
 const result=mine.has(reaction)
 ?await db.from(table).delete().in(target,dayIds||[id]).eq('author',viewer).eq('reaction',reaction)
 :await db.from(table).insert({[target]:id,reaction})
 if(result.error&&result.error.code!=='23505')throw result.error
 await load()
 }catch{E('Не удалось сохранить реакцию. Попробуйте ещё раз.')}
 finally{B(false)}
 }
 const shown=menu&&!ownEvent?options:options.filter(x=>items.some(y=>y.reaction===x))
 return <div className="reaction-area">
 {((menu&&!ownEvent)||items.length>0)&&<div className="reaction-list">{shown.map(x=>{const n=items.filter(y=>y.reaction===x).length;return <button type="button" aria-label={x+(n?' · '+n:'')} aria-pressed={mine.has(x)} disabled={busy||ownEvent||unavailable} key={x} onClick={()=>choose(x)}>{labels[x]}{n>0&&<span>{n}</span>}</button>})}</div>}
 <div className="event-actions">{!ownEvent&&<button type="button" disabled={unavailable} onClick={()=>Q(!menu)} aria-expanded={menu}>Реакции</button>}<button type="button" onClick={discuss}>{count?'Комментарии · '+count:kind==='comment'?'Ответить':'Комментировать'}</button></div>
 {error&&<p role="alert">{error}</p>}</div>
}
function DailyTotal({entries,other=false}:{entries:Item[],other?:boolean}){
 if(!entries.length)return null
 const {portions,ml,missing,zero}=dailyTotal(entries)
 const volume=(ml/1000).toLocaleString('ru-RU',{maximumFractionDigits:3})+' л'
 return <div className="daily-total">
  <b>{other?'Другие напитки':'Пиво за день'}</b>
  <strong>{missing===portions?'Без объёма':(missing?'от ':'')+volume}</strong>
  <span>Порций: {portions}{zero>0?' · из них Б/А: '+zero:''}{missing>0?' · без объёма: '+missing:''}</span>
 </div>
}
function EventCard({controls,r,name,photo,avatar,open,openProduct,product,discuss,parent,count,thread,ownEvent}:{controls?:React.ReactNode,r:Item,name:string,photo?:string|null,avatar?:string,open:()=>void,openProduct:()=>void,product?:CatalogBeer,discuss:()=>void,parent?:Item,count:number,thread:boolean,ownEvent:boolean}){
 const [expanded,toggle]=state(false)
 const long=!!r.note&&(r.note.length>220||r.note.split('\n').length>5)
 const review=r.kind==='review'
 const subtitle=(review?[r.brewery||product?.brewery,r.country||product?.country]:[product?.brewery,product?.style]).filter(Boolean).join(' · ')
 const specs=review?[r.style||product?.style,r.beer_type!=='nonalcoholic'&&r.abv!=null?r.abv.toLocaleString('ru-RU')+'% об.':null,r.volume_ml!=null?r.volume_ml+' мл':null,r.price!=null?r.price.toLocaleString('ru-RU')+' ₽':null].filter(Boolean).join(' · '):''
 const Icon={review:NotebookPen,comment:MessageCircle,rating:Star,checkin:Beer}[r.kind]
 return <article className={'review event160 '+(review?'review-event':r.kind)}>
 <div className="byline"><button onClick={open}><Avatar name={name} avatar={avatar} photo={photo}/><span>{name}</span></button>
 {!thread&&<div className="action"><Icon size={16}/>{r.beer_type==='other'&&r.kind==='rating'?'Оценил напиток':r.beer_type==='other'&&r.kind==='checkin'?'Отметил напиток':actions[r.kind]}</div>}
 <div className="event-end"><time dateTime={r.created_at}>{new Date(r.created_at).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</time>{controls}</div></div>
 {review&&r.has_photo&&<ReviewPhoto id={r.id} beer={r.beer||''}/>}
 {r.beer&&<div className="beer-title"><button type="button" className="beer-title-link" onClick={openProduct} aria-label={'Открыть карточку '+r.beer}>{product&&<BeerThumb product={product}/>}<span><h2>{r.beer}</h2>{subtitle&&<small>{subtitle}</small>}{specs&&<small className="specs160">{specs}</small>}</span></button>{r.rating!=null&&<div className="event-rating"><div className="score">{r.rating.toLocaleString('ru-RU')}<span> / 10</span></div>{ratingDescription(r.rating)&&<small>{ratingDescription(r.rating)}</small>}</div>}</div>}
 {r.kind==='checkin'&&(r.consumed_volume_ml!=null||r.quantity!=null)&&<p className="checkin-amount">{r.quantity||1} × {r.consumed_volume_ml!=null?r.consumed_volume_ml+' мл':'объём не указан'}</p>}
 {r.note&&<p className={long&&!expanded&&!thread?'fold':''}>{r.note}</p>}
 {long&&!thread&&<button className="more" aria-expanded={expanded} onClick={()=>toggle(!expanded)}>{expanded?'Свернуть':'Читать целиком'}</button>}

 <Reactions id={r.id} kind={r.kind} ownEvent={ownEvent} discuss={discuss} count={count}/>
 {!thread&&parent&&<small>Ответ на событие участника</small>}
 </article>
}
const feedKey='club-feed-185t'
function clearFeedCopy(){try{sessionStorage.removeItem(feedKey)}catch{}}
function readFeedCopy(id:string){
 try{
  const copy=JSON.parse(sessionStorage.getItem(feedKey)||'null')
  if(copy?.id===id&&Date.now()-copy.at<900000&&Array.isArray(copy.items)&&Array.isArray(copy.people)&&copy.people.some((m:Member)=>m.id===id))return copy
 }catch{}
 clearFeedCopy()
 return null
}
const reviewFields='id,author,beer_id,beer,note,rating,created_at,score_changed_at,country,brewery,style,price,abv,volume_ml,expectation,has_photo,beer_type'
const memberFields='id,nickname,admin,avatar,last_seen_at'
async function feedSnapshot(signal:AbortSignal){
 // Fetch small clubs in one round trip. Fall back to pagination at the page boundary.
 const snapshot=await db.from('members')
  .select(memberFields+',reviews!reviews_author_fkey('+reviewFields+'),club_events!club_events_author_fkey(*)')
  .limit(500,{referencedTable:'reviews'}).limit(500,{referencedTable:'club_events'})
  .abortSignal(signal)
 const rows=snapshot.data as unknown as (Member & {reviews:any[],club_events:any[]})[]|null
 if(!snapshot.error&&rows?.length&&rows.length<500&&rows.every(m=>Array.isArray(m.reviews)&&Array.isArray(m.club_events)&&m.reviews.length<500&&m.club_events.length<500)){
  return [{data:rows.map(({reviews,club_events,...member})=>member),error:null},rows.flatMap(m=>m.reviews),rows.flatMap(m=>m.club_events)] as const
 }
 if(signal.aborted)throw Error('Feed cancelled')
 return Promise.all([db.from('members').select(memberFields).abortSignal(signal),allRows('reviews',signal),allRows('club_events',signal)])
}
async function allRows(table:string,signal:AbortSignal){
 const records:any[]=[]
 for(let start=0;;start+=500){
 const query=db.from(table).select(table==='reviews'?reviewFields:'*').order('created_at',{ascending:false}).order('id').range(start,start+499)
 const {data,error}=await query.abortSignal(signal)
 if(error)throw error
 records.push(...data)
 if(data.length<500)return records
 }
}
function PersonalExport({id}:{id:string}){
 const [editing,setEditing]=state(false)
 const [busy,Busy]=state(false),[message,Message]=state('')
 async function rows(table:string,owner:string){const result:any[]=[];for(let offset=0;;offset+=250){const {data,error}=await db.from(table).select('*').eq(owner,id).order('id').range(offset,offset+249);if(error||!data)throw error||new Error();result.push(...data);if(data.length<250)return result}}
 async function download(){Busy(true);Message('');try{
 const [{data:profile,error},reviews,events,wishes,reactions,beers]=await Promise.all([db.from('members').select('id,nickname,avatar,avatar_photo').eq('id',id).single(),rows('reviews','author'),rows('club_events','author'),rows('beer_wishlist','owner'),rows('reactions','author'),rows('beer_catalog','created_by')]);if(error||!profile)throw error||new Error()
 const data={format:'charochka-personal-data',version:1,exported_at:new Date().toISOString(),profile,reviews,events,wishes,reactions,created_beers:beers}
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='charochka-data-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);Message('Файл подготовлен. Проверьте загрузки браузера.')
 }catch{Message('Не удалось подготовить файл. Проверьте подключение и повторите попытку.')}finally{Busy(false)}}
 return <>
 <button type="button" className="account-action" disabled={busy} onClick={download}>{busy?'Готовим файл…':'Скачать мои данные'}</button>
 <button type="button" className="account-action" aria-expanded={editing} onClick={()=>setEditing(!editing)}>Изменить пароль</button>
 {message&&<p role="status">{message}</p>}
 {editing&&<ChangePassword/>}
 </>
}
function ProfileSummary({rows,who}:{rows:Item[],who:string}){
 const {rows:signals,error}=React.useContext(ReactionsContext)
 const drinks=new Set(rows.filter(r=>r.kind!=='comment'&&r.beer).map(r=>beerKey(r.beer!,r.beer_type)))
 const reviews=rows.filter(r=>r.kind==='review'||r.kind==='rating').length
 let reactions=rows.filter(r=>r.kind==='comment').length
 for(const group of signals.values())for(const item of group)if(item.author===who)reactions++
 return <div className="profile-summary"><div className="stats"><div><strong>{drinks.size}</strong><span>Уникальных напитков</span></div><div><strong>{reviews}</strong><span>Обзоры и оценки</span></div><div><strong>{error?'—':reactions}</strong><span>Реакции</span></div></div>
 </div>
}
function OtherList({list,catalog,openBeer}:{list:Item[],catalog:CatalogBeer[],openBeer:(name:string,type:string)=>void}){
 const names=new Map<string,string>()
 for(const x of list)if(x.beer&&x.beer_type==='other')names.set(beerKey(x.beer,'other'),x.beer)
 for(const p of catalog)if(p.beer_type==='other')names.set(beerKey(p.name,'other'),p.name)
 return <>{[...names.values()].sort((a,b)=>a.localeCompare(b,'ru')).map(name=><button className="rank-row" key={name} onClick={()=>openBeer(name,'other')}>{name}<ArrowRight size={16}/></button>)}{!names.size&&<p>Пока нет других напитков.</p>}</>
}
function Rankings({list,catalog,kind,setKind,openBeer}:{list:Item[],catalog:CatalogBeer[],kind:BeerKind,setKind:(k:BeerKind)=>void,openBeer:(name:string,type?:string|null)=>void}){
 const products=new Map(catalog.map(p=>[beerKey(p.name,p.beer_type),p]))
 const beers=[...beerScores(list).values()].filter(x=>(x.type||'unknown')===kind).sort((a,b)=>b.average-a.average||b.count-a.count||a.name.localeCompare(b.name,'ru'))
 return <section className="rankings">
 <h2>{kind==='other'?'Другие напитки':'Лучшее пиво'}</h2><div className="filters rank-types">{([['alcoholic','Алкогольное'],['nonalcoholic','Б/А пиво'],['other','Другое']] as const).map(([k,label])=><button key={k} aria-pressed={kind===k} onClick={()=>setKind(k)}>{label}</button>)}</div>{kind==='other'?<OtherList list={list} catalog={catalog} openBeer={openBeer}/>:<><p>Средняя оценка клуба. Учитывается последняя оценка каждого участника для каждого названия.</p>
 {beers.map((b,i)=>{const key=beerKey(b.name,b.type),p=products.get(key)
 return <button className="rank-row beer-row" key={key} onClick={()=>openBeer(b.name,b.type)}><span className="rank-number">{i+1}</span><BeerThumb product={p}/><span className="rank-main"><b>{p?.name||b.name}</b><small>{[p?.brewery,p?.style,'Оценок: '+b.count].filter(Boolean).join(' · ')}</small></span><strong>{scoreText(b.average)}</strong></button>})}
 {!beers.length&&<p className="rank-empty">Пока нет оценок. Добавьте первую!</p>}</>}
 </section>
}
function CatalogPhoto({product,onStored}:{product:CatalogBeer,onStored:(photo:string)=>void}){
 const [photo,Photo]=state(''),[status,Status]=state<'loading'|'ready'|'missing'|'error'>('loading'),[attempt,Attempt]=state(0)
 useEffect(()=>{if(product.photo){Photo(product.photo);onStored(product.photo);Status('ready');return}let active=true;onStored('');Status('loading');db.from('beer_catalog').select('photo').eq('id',product.id).maybeSingle().then(({data,error})=>{if(!active)return;const value=data?.photo;if(error)Status('error');else if(value?.startsWith('data:image/jpeg;base64,/9j/')){Photo(value);onStored(value);Status('ready')}else void autoPhoto(product).then(url=>{if(active){Photo(url);Status(url?'ready':'missing')}})});return ()=>{active=false}},[product.id,product.barcode,product.updated_at,product.photo,attempt,onStored])
 return <div className="beer-hero-photo">{status==='ready'?<ProductImage key={photo} src={photo} alt={'Фото: '+product.name} onError={()=>Status('error')}/>:status==='loading'?<span>Загружаем фото…</span>:status==='error'?<button type="button" onClick={()=>Attempt(attempt+1)}>Фото не загрузилось · Повторить</button>:<span>Фото не добавлено</span>}</div>
}
function BeerDetail({openBeer,name,beerType,list,members,card,back,add,catalog,userId,onSaved,wish,wishBusy,wishError,toggleWish,backLabel}:{openBeer:(name:string,type:string|null)=>void,name:string,beerType:string|null,list:Item[],members:Member[],card:(r:Item)=>React.ReactNode,back:()=>void,add:(kind:'checkin'|'rating'|'review',item:Item)=>void,catalog:CatalogBeer[],userId:string,onSaved:(product:CatalogBeer)=>void,wish:boolean,wishBusy:boolean,wishError:string,toggleWish:(name:string,type:string|null)=>void,backLabel:string}){
 const [tab,T]=state(1),[editing,Edit]=state(false),[error,E]=state(''),[busy,Busy]=state(false),[cardPhoto,CardPhoto]=state<string|null|undefined>(undefined),[storedPhoto,setStoredPhoto]=state('')
 const key=beerKey(name,beerType)
 const items=list.filter(r=>r.beer&&beerKey(r.beer,r.beer_type)===key&&r.kind!=='comment')
 const product=catalog.find(x=>beerKey(x.name,x.beer_type)===key)

 async function updateProduct(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!product)return;const f=new FormData(e.currentTarget);const get=(k:string)=>String(f.get(k)||'').trim()||null;Busy(true);E('');try{const patch:Partial<CatalogBeer>={brewery:get('brewery'),country:get('country'),style:get('style'),...(beerType==='nonalcoholic'?{}:{abv:get('abv')?Number(get('abv')):null})};if(cardPhoto!==undefined)patch.photo=cardPhoto;const {data,error}=await db.from('beer_catalog').update(patch).eq('id',product.id).eq('updated_at',product.updated_at).select('id,updated_at').single();if(error||!data)throw error||Error();onSaved({...product,...patch,updated_at:data.updated_at});back()}catch{E('Не удалось сохранить. Возможно, карточка уже изменилась. Откройте её заново.')}finally{Busy(false)}}
 const fallback={style:product?.style,beer:product?.name||name,beer_type:beerType} as Item
 const review=items.find(x=>x.kind==='review')
 const score=beerScores(items).get(key),last=score?.people||new Map<string,Item>()
 const personal=items.filter(x=>x.author===userId&&x.kind!=='comment')
 const visits=personal.filter(x=>x.kind==='checkin')
 const ml=visits.reduce((n,x)=>n+Number(x.consumed_volume_ml||0)*(x.quantity||1),0)
 const related=beerType==='other'||!product?.style?[]:catalog.filter(p=>p.id!==product.id&&p.beer_type===beerType&&p.style===product.style).slice(0,4)
 const details=useBeerFacts(product&&['alcoholic','nonalcoholic'].includes(beerType||'')?[product.id]:[],'detail',readBeerFacts)
 const heroTitle=product?.name||items[0]?.beer||name
 return <section><button className="my-5" onClick={back}>← {backLabel}</button><article className="beer-hero">{product&&<CatalogPhoto product={product} onStored={setStoredPhoto}/>}<div className="product-heading"><h1>{heroTitle}</h1><button type="button" className="wish-heart" disabled={wishBusy} aria-pressed={wish} onClick={()=>toggleWish(heroTitle,beerType)}><Heart size={23} fill={wish?'currentColor':'none'}/><span>{wish?'В списке':'Хочу попробовать'}</span></button></div><p className="beer-average">{score?<><strong>{scoreText(score.average)}</strong> · Оценок: {score.count}</>:"Пока нет оценок"}</p><BeerCharacteristicsSummary facts={product?details?.data?.[product.id]:undefined} key={key} product={product} review={review} type={beerType} drink={items[0]?.drink_type}/><dl className="beer-hero-facts">{product&&beerType!=='other'&&<DotPrices key={product.id} db={db} id={product.id}/> }</dl>{last.has(userId)&&<small>Моя оценка · {last.get(userId)?.rating} / 10</small>}</article>
 {product?.created_by===userId&&<button type="button" disabled={busy} onClick={()=>Edit(!editing)}>{editing?'Закрыть редактирование':'Редактировать карточку'}</button>}{editing&&product&&<form className="composer" onSubmit={updateProduct}><p>Название и тип сохранены для связи с записями клуба. Остальные сведения необязательны.</p><div className="photo-tools">
 {cardPhoto&&<img src={cardPhoto} alt="Новое фото напитка"/>}
 <PhotoPicker value={cardPhoto===undefined?storedPhoto:cardPhoto} disabled={busy} onPick={photo=>{E('');CardPhoto(photo)}} label="Добавить или заменить фото"/>
 </div><div className="fields"><label>{beerType==="other"?"Тип напитка":"Сорт"}<input required={beerType==="other"} name="style" maxLength={60} defaultValue={product.style||''}/></label>{beerType!=='nonalcoholic'&&<label>Крепость, %<input name="abv" type="number" min="0" max="100" step="0.01" defaultValue={product.abv??''}/></label>}<label>Производитель<input name="brewery" maxLength={90} defaultValue={product.brewery||''}/></label><label>Страна производства<input name="country" maxLength={60} defaultValue={product.country||''}/></label></div><div className="upload"><button type="button" disabled={busy} onClick={()=>CardPhoto(null)}>Удалить фото</button>{cardPhoto!==undefined&&<button type="button" disabled={busy} onClick={()=>CardPhoto(undefined)}>Отменить изменение</button>}<p>{cardPhoto===null?'Фото будет удалено после сохранения.':cardPhoto?'Новое фото будет сохранено.':'Фото останется без изменений.'}</p></div>{error&&<p role="alert">{error}</p>}<button className="cta" disabled={busy}>Сохранить изменения</button></form>}
 <div className="beer-actions"><button onClick={()=>add('checkin',items[0]||fallback)}>{beerType==='other'?'Отметить напиток':'🍺 Бахнул пивка'}</button><button onClick={()=>add('rating',items[0]||fallback)}>⭐ Оценить</button><button onClick={()=>add('review',items[0]||fallback)}>✍️ Написать обзор</button></div>

{wishError&&<p role="status">{wishError}</p>}
 {personal.length>0&&<details className="market110"><summary>Моя история <small>Отметок · {visits.length}{ml?' · '+(ml/1000).toLocaleString('ru-RU')+' л':''}</small></summary>{personal.map(r=><p key={r.id}>{new Date(r.consumed_at||r.created_at).toLocaleDateString('ru-RU')} · {r.kind==='checkin'?(r.quantity||1)+' порц.'+(r.consumed_volume_ml?' × '+r.consumed_volume_ml+' мл':''):r.kind==='review'?'Обзор':'Оценка'}{r.rating!=null?' · '+r.rating+'/10':''}</p>)}</details>}
 {related.length>0&&<details className="market110"><summary>Похожие сорта <small>{product?.style}</small></summary>{related.map(p=><button key={p.id} onClick={()=>openBeer(p.name,p.beer_type)}>{p.name}</button>)}</details>}
 <div className="filters beer-tabs">{['Оценки','Обзоры'].map((x,i)=><button key={x} aria-pressed={tab===i+1} onClick={()=>T(i+1)}>{x}</button>)}</div>

 {tab===1&&<>{[...last.values()].map(x=><div className="rank-row" key={x.author}><div className="rank-main"><b>{members.find(m=>m.id===x.author)?.nickname||'Участник'}</b></div><strong>{scoreText(Number(x.rating))}</strong></div>)}{!last.size&&<p>Пока нет оценок.</p>}</>}
 {tab===2&&<>{items.filter(x=>x.kind==='review').map(card)}{!items.some(x=>x.kind==='review')&&<p>Пока нет обзоров.</p>}</>}
 </section>
}
function localDateTime(d:Date){const pad=(n:number)=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
function Pivatar({user,own,onSaved,status}:{status:React.ReactNode,user:Member,own:boolean,onSaved:(photo:string|null)=>void}){
 const [menu,setMenu]=state(false)
 const [preview,setPreview]=state(''),[busy,setBusy]=state(false),[message,setMessage]=state('')
 async function save(photo:string|null){
 setBusy(true);setMessage('')
 if(photo)setPreview(photo)
 try{
 const {data,error}=await db.from('members').update({avatar_photo:photo}).eq('id',user.id).select('id,avatar_photo').single()
 if(error||!data||data.avatar_photo!==photo)throw error||Error()
 onSaved(data.avatar_photo);setPreview('');setMenu(false);setMessage(photo?'Пиватар сохранён':'Фото удалено')
 }catch{setMessage('Не удалось сохранить Пиватар. Попробуйте ещё раз.')}
 finally{setBusy(false)}
 }
 return <section className="pivatar">
 <div className="profile-trio">
 <div><h2>Пиватар</h2><Avatar name={user.nickname} photo={preview||user.avatar_photo}/>
 {own&&<button className="photo-edit" disabled={busy} aria-expanded={menu} onClick={()=>{setMenu(!menu);setMessage('')}}>Изменить</button>}</div>
 <div><h2>Топ 3 ачивки</h2>{status}</div>
 </div>
 {own&&menu&&<div className="pivatar-actions">
 {busy?<span role="status">Сохраняем…</span>:<>
 <PhotoPicker avatar label={preview||user.avatar_photo?'Выбрать другое фото':'Добавить фото'} value={preview||user.avatar_photo} onPick={save}/>
 {preview?<><button type="button" onClick={()=>save(preview)}>Повторить сохранение</button>
 <button type="button" onClick={()=>{setPreview('');setMessage('')}}>Отменить замену</button></>:
 user.avatar_photo&&<button type="button" onClick={()=>save(null)}>Удалить фото</button>}</>}
 </div>}
 {message&&<p role="status">{message}</p>}</section>
}
function EditEntry({item,onCancel,onSaved,approveScore,linked}:{linked:boolean,approveScore:(author:string,name:string,type:string|null,next:number)=>Promise<boolean>,item:Item,onCancel:()=>void,onSaved:(deleted?:boolean)=>Promise<void>}){
 const [busy,B]=state(false),[error,E]=state(''),[photo,P]=state<string|null|undefined>(undefined)
 const [reviewVolume,setReviewVolume]=state(String(item.volume_ml??''))
 const [editCount,setEditCount]=state(item.quantity??1)
 const [editVolume,setEditVolume]=state<number|null>(item.consumed_volume_ml??null)
 const [original,setOriginal]=state(''),[rating,R]=state(Number(item.rating??7)),[ratingChanged,RatingChanged]=state(false),[confirmDelete,C]=state(false)
 const table=item.kind==='review'?'reviews':'club_events'
 useEffect(()=>{
  if(!item.has_photo||item.kind!=='review')return
  let live=true
  db.from('reviews').select('photo').eq('id',item.id).single().then(({data})=>{
   if(live&&data?.photo?.startsWith('data:image/jpeg;base64,/9j/'))setOriginal(data.photo)
  })
  return ()=>{live=false}
 },[item.id,item.has_photo,item.kind])
 async function save(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();B(true);E('')
 const f=new FormData(e.currentTarget)
 const val=(k:string)=>String(f.get(k)||'').trim()||null
 const num=(k:string)=>val(k)===null?null:Number(val(k)!.replace(',','.'))
 const beer=val('beer'),note=val('note')
 if(item.kind==='checkin'&&val('consumed_at')&&!Number.isFinite(Date.parse(val('consumed_at')!))){E('Проверьте дату и время.');B(false);return}
 if((item.kind!=='comment'&&!beer)||((item.kind==='comment'||item.kind==='review')&&!note)||((num('abv')??0)>100)){E('Проверьте заполнение полей и крепость до 100%.');B(false);return}
 let patch:Record<string,unknown>=item.kind==='comment'?{note}:item.kind==='checkin'?{beer,beer_type:val('beer_type'),consumed_volume_ml:num('consumed_volume_ml'),quantity:num('quantity'),consumed_at:val('consumed_at')?new Date(val('consumed_at')!).toISOString():null}:item.kind==='rating'?{beer,beer_type:val('beer_type')}:{beer,note,beer_type:val('beer_type'),country:val('country'),brewery:val('brewery'),style:val('style'),abv:num('abv'),volume_ml:num('volume_ml'),price:num('price')}
 if(linked&&item.kind==='review')patch={note,volume_ml:num('volume_ml'),price:num('price')}
 if((item.kind==='review'||item.kind==='rating')&&ratingChanged)patch.rating=rating
 if(item.kind==='rating'&&beer&&(ratingChanged||beer!==item.beer||val('beer_type')!==item.beer_type)&&!(await approveScore(item.author,beer,val('beer_type'),rating))){R(Number(item.rating));RatingChanged(false);B(false);return}
 if(item.kind==='review'&&photo!==undefined)patch.photo=photo
 try{const {data,error}=await db.from(table).update(patch).eq('id',item.id).select('id').maybeSingle()
 if(error||!data)throw error
 await onSaved();onCancel()
 }catch{E('Не удалось сохранить изменения. Проверьте соединение и повторите попытку.')}
 finally{B(false)}
 }
 async function remove(){
 B(true);E('')
 try{const {data,error}=await db.from(table).delete().eq('id',item.id).select('id').maybeSingle()
 if(error||!data)throw error
 await onSaved(true);onCancel()
 }catch{E('Не удалось удалить запись. Проверьте соединение и повторите попытку.')}
 finally{B(false)}
 }
 return <section className="edit-entry"><h2>Изменить запись</h2>
 <form onSubmit={save}>
 {item.kind==='review'&& <div className="upload edit-photo">
 {(photo||photo===undefined&&original)&&<img src={photo||original} alt="Предпросмотр фото обзора"/>}
 <div><PhotoPicker disabled={busy} value={photo===undefined?original:photo} onPick={photo=>{E('');P(photo)}} label="Выбрать фото"/>
 {(item.has_photo||photo)&&photo!==null&&<button type="button" onClick={()=>P(null)}>Удалить фото</button>}
 {photo!==undefined&&<button type="button" onClick={()=>P(undefined)}>Отменить замену</button>}</div>
 <p>{photo===null?'Фото будет удалено после сохранения.':photo?'Новое фото будет сохранено с обзором.':item.has_photo?'Текущее фото сохранится.':'Фото не добавлено.'}</p></div>}
 {linked&&item.kind==='review'?<><strong>{item.beer}</strong><input type="hidden" name="beer" value={item.beer||''}/></>:item.kind!=='comment'&&<><label>{item.beer_type==='other'?'Название напитка':'Название пива'}<input name="beer" required maxLength={90} defaultValue={item.beer||''}/></label>
 {item.beer_type==="other"?<input type="hidden" name="beer_type" value="other"/>:<label>Тип пива<span className="edit-type"><select name="beer_type" defaultValue={item.beer_type||''}><option value="">Не указано</option><option value="alcoholic">Алкогольное</option><option value="nonalcoholic">Безалкогольное</option></select><ChevronDown size={18} aria-hidden="true"/></span></label>}</>}
 {item.kind==='checkin'&&<div className="fields"><Portion value={editVolume} onSelect={setEditVolume}/><Portion name="quantity" value={editCount} onSelect={setEditCount}/><label className="consumption-date">Дата и время<input type="datetime-local" name="consumed_at" defaultValue={localDateTime(new Date(item.consumed_at||item.created_at))}/></label></div>}
 {(item.kind==='review'||item.kind==='comment')&&<label>{item.kind==='review'?'Обзор':'Комментарий'}<textarea name="note" maxLength={800} required rows={4} defaultValue={item.note||''}/></label>}
 {(item.kind==='review'||item.kind==='rating')&&<label>Оценка <strong className="float-right">{rating.toLocaleString('ru-RU',{maximumFractionDigits:10})} / 10</strong><input type="range" min="0" max="10" step="1" value={wholeRating(rating)} onChange={e=>{R(+e.target.value);RatingChanged(true)}}/><small style={{display:"block"}}>{ratingDescription(rating)||'Историческая оценка сохранится, если не менять ползунок.'}</small></label>}
 {item.kind==='review'&&<><div className="fields">
 {!linked&&<><label>Страна<input name="country" maxLength={60} defaultValue={item.country||''}/></label>
 <label>Производитель<input name="brewery" maxLength={90} defaultValue={item.brewery||''}/></label>
 <label>{item.beer_type==="other"?"Тип напитка":"Стиль"}<input required={item.beer_type==="other"} name="style" maxLength={60} defaultValue={item.style||''}/></label>
 {item.beer_type!=='nonalcoholic'&&<label>Крепость, %<input name="abv" inputMode="decimal" pattern="[0-9]{1,3}([.,][0-9]{1,2})?" defaultValue={item.abv??''}/></label>}</>}
 <ReviewFields volume={reviewVolume} onVolume={setReviewVolume} price={item.price}/></div>

</>}
 {error&&<p role="alert">{error}</p>}
 <button className="cta" disabled={busy}>Сохранить изменения</button>
 <div className="edit-buttons"><button type="button" onClick={onCancel} disabled={busy}>Отмена</button><button className="danger" type="button" disabled={busy} onClick={()=>C(true)}>Удалить запись</button></div>
 {confirmDelete&&<div className="delete-confirm" role="alert"><p>{item.kind==='review'?'Удалить обзор? Вместе с ним удалятся комментарии и реакции участников.':'Удалить эту запись?'}</p><div className="edit-buttons"><button type="button" disabled={busy} onClick={()=>C(false)}>Отмена</button><button type="button" className="danger" disabled={busy} onClick={remove}>Да, удалить</button></div></div>}
 </form></section>
}
function EntryActions({item,onEdit,onRemoved}:{item:Item,onEdit:()=>void,onRemoved:()=>Promise<void>}){
 const [confirm,Confirm]=state(false),[busy,Busy]=state(false),[error,SetError]=state('')
 const title=item.kind==='review'?'обзор':item.kind==='rating'?'оценку':item.kind==='checkin'?'отметку «Бахнул пивка»':'комментарий'
 async function remove(){Busy(true);SetError('');try{const table=item.kind==='review'?'reviews':'club_events';const {data,error}=await db.from(table).delete().eq('id',item.id).select('id').maybeSingle();if(error||!data)throw error||new Error();await onRemoved()}catch{SetError('Не удалось удалить запись. Проверьте соединение и повторите попытку.')}finally{Busy(false)}}
 return <details className="entry-more" onToggle={e=>{if(!e.currentTarget.open){Confirm(false);SetError('')}}} onKeyDown={e=>{if(e.key==="Escape")e.currentTarget.open=false}}><summary aria-label="Действия с записью"><Ellipsis size={20}/></summary><div className="entry-pop"><div className="entry-action-buttons"><button type="button" onClick={onEdit}>Изменить</button><button type="button" className="danger" onClick={()=>{SetError('');Confirm(true)}}>Удалить</button></div>{confirm&&<div className="delete-confirm" role="alert"><p>Удалить {title}?{item.kind==='review'?' Комментарии и реакции к обзору также будут удалены.':''}</p><div className="edit-buttons"><button type="button" disabled={busy} onClick={()=>Confirm(false)}>Отмена</button><button type="button" className="danger" disabled={busy} onClick={remove}>{busy?'Удаляем…':'Да, удалить'}</button></div></div>}{error&&<p role="status">{error}</p>}</div></details>
}
function FeedPull({refresh,busy}:{refresh:()=>Promise<void>,busy:boolean}){
 const [distance,move]=state(0),[pending,setPending]=state(false)
 const latest=React.useRef({refresh,busy})
 latest.current={refresh,busy}
 useEffect(()=>{
  const root=document.documentElement
  root.classList.add('feed-active')
  function outside(e:Event){const menu=document.querySelector<HTMLDetailsElement>('.feed-heading details[open]');if(menu&&!menu.contains(e.target as Node))menu.open=false}
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  let origin:Touch|null=null,delta=0,running=false,active=true
  function cancel(){origin=null;delta=0;move(0)}
  function start(e:TouchEvent){
   cancel()
   if(running||latest.current.busy||clubScroll().scrollTop>0||e.touches.length!==1||document.querySelector('.feed-heading details[open]')||
    (e.target instanceof Element&&e.target.closest('dialog,nav,input,textarea,select,summary,button,a,[contenteditable]')))return
   origin=e.touches[0]
  }
  function drag(e:TouchEvent){
   if(!origin)return
   if(e.touches.length!==1||clubScroll().scrollTop>0)return cancel()
   const t=e.touches[0],dy=t.clientY-origin.clientY,dx=Math.abs(t.clientX-origin.clientX)
   if(dx<4&&Math.abs(dy)<4&&!delta)return
   if(dy<=0||dx>dy||!e.cancelable)return cancel()
   e.preventDefault()
   delta=Math.min(120,dy)
   move(delta)
  }
  async function finish(){
   const trigger=origin&&delta>=76&&!running&&!latest.current.busy
   cancel()
   if(!trigger)return
   running=true;setPending(true)
   try{await latest.current.refresh()}finally{running=false;if(active)setPending(false)}
  }
  document.addEventListener('touchstart',start,{passive:true})
  document.addEventListener('touchmove',drag,{passive:false})
  document.addEventListener('touchend',finish)
  document.addEventListener('touchcancel',cancel)
  return ()=>{active=false;root.classList.remove('feed-active');document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside)
   document.removeEventListener('touchstart',start)
   document.removeEventListener('touchmove',drag)
   document.removeEventListener('touchend',finish)
   document.removeEventListener('touchcancel',cancel)}
 },[])
 return <div className="pull111" role="status" style={{height:pending?44:distance/2}}>{(pending||distance>0)&&<><RefreshCw size={16} className={pending?'turn111':''} style={{transform:'rotate('+distance*3+'deg)'}}/>{pending?'Обновляем…':distance>=76?'Отпустите для обновления':'Потяните вниз'}</>}</div>
}
function linkedScores(rows:Item[]){
 const latestScores=new Map<string,Item>()
 const stamp=(x:Item)=>Date.parse(x.score_changed_at||x.created_at)
 const key=(x:Item)=>x.author+'|'+beerKey(x.beer||'',x.beer_type)
 for(const row of rows){
  if(!row.beer||row.rating==null||!['review','rating'].includes(row.kind))continue
  const prev=latestScores.get(key(row))
  if(!prev||stamp(prev)<stamp(row))latestScores.set(key(row),row)
 }
 // Preserve the actual events and their original timestamps.
 const list=rows.map(row=>{
  if(row.kind!=='review')return row
  const latest=latestScores.get(key(row))
  return latest&&latest.rating!==row.rating?{...row,rating:latest.rating}:row
 })
 return {list,latestScores}
}
function ScoreDialog({prompt,close}:{prompt:{previous:number,next:number,resolve:(v:boolean)=>void},close:()=>void}){
 const ref=React.useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 function finish(yes:boolean){prompt.resolve(yes);close()}
 return <dialog ref={ref} className="score-dialog" aria-labelledby="confirm-rating" onCancel={()=>finish(false)}>
 <h2 id="confirm-rating">Изменить оценку в обзоре?</h2>
 <p>Оценка в обзоре этого напитка изменится с {scoreText(prompt.previous)} на {scoreText(prompt.next)}.</p>
 <button className="cta" type="button" onClick={()=>finish(true)}>Да, согласен</button>
 <button type="button" onClick={()=>finish(false)}>Не согласен</button></dialog>
}
function Presence({user,own}:{user:Member,own:boolean}){
 const last=user.last_seen_at?new Date(user.last_seen_at):null
 const online=own||!!last&&Date.now()-last.getTime()<120000
 const format=(n:number)=>String(n).padStart(2,'0')
 const since=last?format(last.getHours())+':'+format(last.getMinutes())+' '+format(last.getDate())+'.'+format(last.getMonth()+1)+'.'+format(last.getFullYear()%100):''
 return <>
  <span className={'presence170'+(online?' online':'')} aria-hidden={!online}>{online?'В сети':''}</span>
  {!online&&<small className="last-seen170">Не в сети{last&&<> с <time dateTime={last.toISOString()}>{since}</time></>}</small>}
 </>
}
function Club({id}:{id:string}){
 const catalogMemory=React.useRef<any>(null)
 const [limit,Limit]=state(20),[signals,Signals]=state(new Map<string,ReactionRow[]>()),[signalError,SignalError]=state(false)
 const reactionSeq=React.useRef(0)
 async function refreshReactions(){
  const stamp=++reactionSeq.current
  try{
   const sets=await Promise.all([readReactions('reactions','review_id'),readReactions('event_reactions','event_id')])
   if(stamp!==reactionSeq.current)return
   const map=new Map<string,ReactionRow[]>()
   for(const row of sets.flat()){const k=row.review_id||row.event_id;if(k)map.set(k,[...map.get(k)||[],row])}
   Signals(map);SignalError(false)
  }catch{if(stamp===reactionSeq.current)SignalError(true)}
 }
 const seenKey='charochka-notices-'+id
 const [seen,Seen]=state<string[]>(()=>{try{
  const items=JSON.parse(localStorage.getItem(seenKey)||'[]')
  return Array.isArray(items)?items.filter(k=>typeof k==='string'):[]
 }catch{return []}})
 const [copy,setCopy]=state(()=>readFeedCopy(id))
 const [page,P]=state(0),[members,U]=state<Member[]>(copy?.people||[]),[rawList,L]=state<Item[]>(copy?.items||[]),[rating,R]=state(7),[msg,M]=state(''),[busy,B]=state(false),[who,W]=state(id)
 const [category,Category]=state('alcoholic')
 const [kind,setKind]=state<BeerKind>('alcoholic'),[query,Q]=state('')
 const [dnaCatalog,setDnaCatalog]=state<CatalogBeer[]>([])
 const [tasteMatch,setTasteMatch]=state<MatchState>({partner:'',type:'alcoholic',index:0})
 const navMemory=React.useMemo<React.ComponentProps<typeof NavigatorPanel>["memory"]>(()=>({current:null}),[id])
 const assistantMemory=React.useMemo<React.MutableRefObject<AssistantMemory>>(()=>({current:{turns:[]}}),[id])
 const [tinderType,setTinderType]=state<ProfileKind>('alcoholic')
 const [clubTab,setClubTab]=state<typeof collectionTabs[number]>('Для тебя'),[catalog,setCatalog]=state<CatalogBeer[]>([]),[catalogError,setCatalogError]=state(false),[catalogLoaded,setCatalogLoaded]=state(false),[addingCard,setAddingCard]=state(false)
 const productsByKey=React.useMemo(()=>new Map(catalog.map(p=>[beerKey(p.name,p.beer_type),p])),[catalog])
 const byId=React.useMemo(()=>new Map(catalog.map(p=>[p.id,p])),[catalog])
 const normalizedList=React.useMemo(()=>rawList.map(x=>{const p=x.beer_id&&byId.get(primaryId(x.beer_id));return p?{...x,beer_id:p.id,beer:p.name,beer_type:(p.beer_type||x.beer_type) as Item["beer_type"]}:x.beer?{...x,beer:primaryName(x.beer,x.beer_type)}:x}),[rawList,byId])
 const {list,latestScores}=React.useMemo(()=>linkedScores(normalizedList),[normalizedList])
 useEffect(()=>{
  function closeMenus(e:Event){
   for(const menu of document.querySelectorAll<HTMLDetailsElement>('.entry-more[open],.activity170 details[open]')){
    if(!menu.contains(e.target as Node))menu.open=false
   }
  }
  document.addEventListener('pointerdown',closeMenus)
  document.addEventListener('focusin',closeMenus)
  return ()=>{document.removeEventListener('pointerdown',closeMenus);document.removeEventListener('focusin',closeMenus)}
 },[])
 const [confirmScore,ScorePrompt]=state<{previous:number,next:number,resolve:(yes:boolean)=>void}|null>(null)
 function approveScore(author:string,name:string,type:string|null,next:number){
  const key=beerKey(name,type)
  const review=list.find(x=>x.author===author&&x.kind==='review'&&x.beer&&beerKey(x.beer,x.beer_type)===key)
  if(!review||review.rating==null||Number(review.rating)===next)return Promise.resolve(true)
  return new Promise<boolean>(resolve=>ScorePrompt({previous:Number(review.rating),next,resolve}))
 }
 useEffect(()=>{let stopped=false
 const ping=()=>{if(document.visibilityState==='visible'&&!stopped)void db.rpc('touch_presence170').then(()=>{})}
 const initial=window.setTimeout(ping,3500);const timer=setInterval(ping,45000);document.addEventListener('visibilitychange',ping)
 return ()=>{stopped=true;clearTimeout(initial);clearInterval(timer);document.removeEventListener('visibilitychange',ping)}
 },[id])

 const wishlistSeq=React.useRef(0)
 const [wishes,setWishes]=state<Wish[]>([]),[wishBusy,setWishBusy]=state(false),[wishError,setWishError]=state(''),[wishLoaded,setWishLoaded]=state(false)
 async function loadWishes(){
  const stamp=++wishlistSeq.current
  try{
   const {data,error}=await db.from('beer_wishlist').select('id,name,beer_type,created_at,beer_id').order('created_at',{ascending:false})
   if(stamp!==wishlistSeq.current)return
   if(error)throw error
   setWishes((data||[]).map((x:Wish)=>({...x,name:primaryName(x.name,x.beer_type)})))
   setWishError('')
  }catch{if(stamp===wishlistSeq.current)setWishError('Не удалось загрузить список. Попробуйте позже.')}
  finally{if(stamp===wishlistSeq.current)setWishLoaded(true)}
 }
 async function toggleWish(name:string,type:string|null){if(wishBusy||!wishLoaded)return;setWishBusy(true);setWishError('');try{const existing=wishes.filter(x=>beerKey(x.name,x.beer_type)===beerKey(name,type));const result=existing.length?await db.from('beer_wishlist').delete().in('id',existing.map(x=>x.id)).select('id'):await db.from('beer_wishlist').insert({name:name.trim().replace(/\s+/g,' ').normalize('NFC'),beer_type:type}).select('id').maybeSingle();if(result.error||!result.data)throw result.error||Error();await loadWishes()}catch{setWishError('Не удалось изменить список. Попробуйте ещё раз.')}finally{setWishBusy(false)}}
 const catalogSeq=React.useRef(0)
 const lastCatalog=React.useRef(0)
 function productSaved(product:CatalogBeer){
  setDnaCatalog(old=>[product,...old.filter(p=>p.id!==product.id)])
  setCatalog(old=>[product,...old.filter(p=>p.id!==product.id)])
  void loadCatalog()
 }
 async function loadCatalog(){const stamp=++catalogSeq.current;try{const all:CatalogBeer[]=[];for(let start=0;;start+=500){const {data,error}=await db.from('beer_catalog').select('id,name,aliases,dot_parent,abv_ceiling,brewery,country,style,abv,beer_type,barcode,created_at,updated_at,created_by').order('created_at',{ascending:false}).order('id').range(start,start+499);if(stamp!==catalogSeq.current)return;if(error||!data)throw error||Error();all.push(...data);if(data.length<500)break}if(stamp===catalogSeq.current){lastCatalog.current=Date.now();setDnaCatalog(all);const next=uniqueCatalog(all)
  setCatalog(previous=>{
   // Keep a confirmed upload in the UI while refreshing the photo-free catalog index.
   const cached=new Map(previous.filter(p=>p.photo).map(p=>[p.id,p]))
   return next.map(p=>{
    const saved=cached.get(p.id)
    return saved&&p.updated_at===saved.updated_at?{...p,photo:saved.photo}:p
   })
  });setCatalogError(false)}}catch{if(stamp===catalogSeq.current)setCatalogError(true)}finally{if(stamp===catalogSeq.current)setCatalogLoaded(true)}}
 const eventTypes=[['review','Обзоры'],['rating','Оценки'],['checkin','Отметки']] as const
 const [feedFilter,setFeedFilter]=state<Item['kind'][]>(['review','rating','checkin'])
 const [activityFilter,setActivityFilter]=state<Item['kind'][]>(['review','rating','checkin']),[loading,setLoading]=state(true),[failed,setFailed]=state(false)
 const [editing,setEditing]=state<Item|null>(null)
 const [selectedBeer,setBeer]=state(''),[selectedType,setSelectedType]=state<string|null>(null)
 const [drink,Drink]=state('')
 const [beerInput,setBeerInput]=state(''),[beerType,setBeerType]=state('alcoholic')
 const formRef=React.useRef<HTMLFormElement>(null)
 const [mode,modeTo]=state<'review'|'checkin'|'rating'>('review'),[thread,T]=state(reviewFromUrl)
 useEffect(()=>{
  if(!thread&&reviewFromUrl())history.replaceState(history.state,'',location.pathname)
 },[thread])
 const avatarRevision=React.useRef(0)
 function avatarSaved(photo:string|null){
  avatarRevision.current++
  U(old=>old.map(m=>m.id===id?{...m,avatar_photo:photo}:m))
 }
 const seq=React.useRef(0)
 const refreshedAt=React.useRef(0)
 const pendingFeed=React.useRef<AbortController|null>(null)
 // Keep photos and the full catalogue off the critical path for a cold start.
 const backgroundStarted=React.useRef(false)
 async function load(){
 const stamp=++seq.current
 pendingFeed.current?.abort()
 const controller=new AbortController()
 pendingFeed.current=controller
 setLoading(true)
 let timer=0
 const timeout=new Promise<never>((_,reject)=>{
  timer=window.setTimeout(()=>{
   controller.abort()
   reject(new Error('Feed timeout'))
  },10000)
 })
 try{
 const {signal}=controller
 const requests=feedSnapshot(signal)
 const [u,reviews,events]=await Promise.race([requests,timeout])
 if(stamp!==seq.current)return
 if(u.error||!u.data)throw u.error||Error()
 refreshedAt.current=Date.now()
 U(previous=>{
  const photos=new Map(previous.map(m=>[m.id,m.avatar_photo]))
  return u.data.map(m=>({...m,avatar_photo:photos.get(m.id)}))
 })
 const requestedRevision=avatarRevision.current
 void db.from('members').select('id,avatar_photo').then(({data,error})=>{
  if(error||!data||stamp!==seq.current)return
  const photos=new Map(data.map(m=>[m.id,m.avatar_photo]))
  U(previous=>previous.map(m=>!photos.has(m.id)||(m.id===id&&requestedRevision!==avatarRevision.current)?m:{...m,avatar_photo:photos.get(m.id)}))
 })
 void refreshReactions()
 const items=[...reviews.map(r=>({...r,kind:'review'})),...events].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))
 L(items)
 setCopy(null)
 try{
  if(items.length<=500&&u.data.some(m=>m.id===id))sessionStorage.setItem(feedKey,JSON.stringify({id,at:Date.now(),people:u.data,items}))
  else clearFeedCopy()
 }catch{clearFeedCopy()}
 setFailed(false)
 }catch{
  controller.abort()
  if(stamp===seq.current)setFailed(true)
 }finally{
  window.clearTimeout(timer)
  if(stamp===seq.current){
   pendingFeed.current=null
   setLoading(false)
   if(!backgroundStarted.current){
    backgroundStarted.current=true
    void loadWishes()
    void loadCatalog()
   }
  }
 }
 }
 useEffect(()=>{
 void load()
 const refresh=()=>{
  if(document.hidden)return
  if(pendingFeed.current)return
  void load()
  if(!backgroundStarted.current)return
  if(Date.now()-lastCatalog.current>300000)void loadCatalog()
  void loadWishes()
 }
 const timer=setInterval(refresh,30000)
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('online',refresh)
 return ()=>{
  ++seq.current
  pendingFeed.current?.abort()
  pendingFeed.current=null
  clearInterval(timer)
  document.removeEventListener('visibilitychange',refresh)
  window.removeEventListener('online',refresh)
 }
 },[])
 const returns=React.useRef<Array<{key:string,composer?:Draft,restore:()=>void}>>([])
 const restoring=React.useRef(false)
 function rememberPage(eventId?:string){
  // Capture uncontrolled inputs before the product view unmounts the form.
  const fromForm=page===2&&!selectedBeer&&!thread&&!!formRef.current
  if(fromForm)remember()
  const composer=fromForm?lastDraft.current??undefined:undefined
  const anchor=eventId?document.getElementById('entry-'+eventId):null
  const top=anchor?.getBoundingClientRect().top,y=clubScroll().scrollTop
  const key=crypto.randomUUID()
  history.pushState({...history.state,charochkaBack:key},'')
  returns.current.push({key,composer,restore(){
   restoring.current=true
   P(page);W(who);T(thread);setBeer(selectedBeer);setSelectedType(selectedType);M('');setEditing(null)
   if(composer)resume(composer)
   requestAnimationFrame(()=>{
    Limit(limit)
    requestAnimationFrame(()=>{
     const row=eventId?document.getElementById('entry-'+eventId):null
     clubScroll().scrollTo(0,row&&top!=null?clubScroll().scrollTop+row.getBoundingClientRect().top-top:y)
     if(composer)formRef.current?.querySelector<HTMLButtonElement>('.open-product')?.focus({preventScroll:true})
     restoring.current=false
    })
   })
  }})
 }
 function previous(close:()=>void){
  const stack=returns.current
  if(stack.length&&stack[stack.length-1].key===history.state?.charochkaBack)history.back()
  else close()
 }
 useEffect(()=>{
  function pop(){returns.current.pop()?.restore()}
  let start:{x:number,y:number}|undefined
  function begin(e:TouchEvent){
   const point=e.touches[0]
   start=e.touches.length===1&&point.clientX<=22&&!(e.target as Element).closest('dialog,input,textarea,select,[role=slider]')?{x:point.clientX,y:point.clientY}:undefined
  }
  function finish(e:TouchEvent){
   const p=e.changedTouches[0],from=start
   start=undefined
   if(from&&p.clientX-from.x>80&&Math.abs(p.clientY-from.y)<40&&returns.current.length)history.back()
  }
  window.addEventListener('popstate',pop)
  if(matchMedia('(display-mode: standalone)').matches){
   window.addEventListener('touchstart',begin,{passive:true})
   window.addEventListener('touchend',finish,{passive:true})
  }
  return ()=>{window.removeEventListener('popstate',pop);window.removeEventListener('touchstart',begin);window.removeEventListener('touchend',finish)}
 },[])
 function go(i:number,user=id,force=false){if(i===3&&user!==id)rememberPage();else returns.current=[];catalogMemory.current=null;setAddingCard(false);setEditing(null);M('');P(i);W(user);T('');setBeer('');clubScroll().scrollTo(0,0);if(i!==2&&(force||(!loading&&(failed||Date.now()-refreshedAt.current>10000))))void load()}
 function add(kind:typeof mode,item?:Item){pickBeer(item?.beer?beerKey(item.beer,item.beer_type):'');if(!item&&pendingDraft){go(2);resume(pendingDraft);return}setReviewPhoto('');resetPortions();Drink(item?.drink_type||item?.style||catalog.find(p=>p.name===item?.beer&&p.beer_type==="other")?.style||"");applied.current='';modeTo(kind);R(7);setBeerInput(item?.beer||'');setBeerType(item?.beer_type||'alcoholic');go(2)}
 function openBeer(name:string,type?:string|null,eventId?:string){rememberPage(eventId);setSelectedType(type||null);setBeer(name.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU'));clubScroll().scrollTo(0,0)}
 const prior=latestScores.get(id+'|'+beerKey(beerInput,beerType))
 const [pickedBeer,pickBeer]=state('')
 const queryBeer=beerInput.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')
 const matchedBeer=queryBeer&&pickedBeer===beerKey(beerInput,beerType)?productsByKey.get(pickedBeer):undefined
 const showSuggestions=!matchedBeer&&queryBeer.length>=1
 const [moreQuery,moreSuggestions]=state('')
 const showMoreKey=beerType+'|'+queryBeer
 const suggestions=React.useMemo(()=>{
  const found=new Map<string,Item>()
  if(showSuggestions)for(const product of catalog){
   if((product.beer_type||'alcoholic')!==beerType||!matchesDrink(product.name,product.beer_type,product,queryBeer))continue
   const key=product.name.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')+'|'+(product.beer_type||'')
   if(!found.has(key))found.set(key,{beer:product.name,beer_type:product.beer_type} as Item)
  }
  return [...found.entries()].map(([key,item])=>({key,item,rank:searchRank(item.beer!,queryBeer)})).sort((a,b)=>a.rank-b.rank)
 },[catalog,showSuggestions,beerType,queryBeer])
 const [portion,setPortion]=state(500)
 const [reviewVolume,setReviewVolume]=state(''),[reviewPhoto,setReviewPhoto]=state('')
 const [quantity,setQuantity]=state(defaultQuantity)
 const [toast,setToast]=state('')
 const manualPortion=React.useRef(false)
 function resetPortions(){setReviewVolume('');manualPortion.current=false;setPortion(500);setQuantity(defaultQuantity)}
 function chooseRecent(item:Item){pickBeer(beerKey(item.beer!,item.beer_type));setBeerInput(item.beer||'');setBeerType(item.beer_type||'')}
 const recentCheckins=new Map<string,Item>()
 for(const item of list)if(item.author===id&&(item.kind==='checkin'||item.kind==='rating'||item.kind==='review')&&item.beer){
 const key=item.beer.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')+'|'+(item.beer_type||'')
 if(item.beer_type===beerType&&!recentCheckins.has(key))recentCheckins.set(key,item)
 }
 const priorKey=beerType+'|'+beerInput.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')
 const applied=React.useRef('')
 useEffect(()=>{
 if(page===2&&matchedBeer&&mode!=='checkin'&&prior&&priorKey&&applied.current!==priorKey){
 R(wholeRating(prior.rating));setBeerType(prior.beer_type||'');applied.current=priorKey
 }
 if(!prior&&!seed&&applied.current&&applied.current!==priorKey){R(7);applied.current=''}
 },[page,mode,matchedBeer?.id,priorKey,prior?.id])

 const sending=React.useRef(false)
 const storageKey='charochka:draft:'+id
 type Draft={mode:typeof mode,rating:number,fields:Record<string,string>,token:string}
 const [pendingDraft,pendingSet]=state<Draft|null>(()=>{
  try{
   const d=JSON.parse(sessionStorage.getItem(storageKey)||'null')
   if(!d||!['checkin','rating','review'].includes(d.mode)||!Number.isFinite(d.rating)||typeof d.token!=='string')return null
   if(!d.fields||typeof d.fields!=='object'||Array.isArray(d.fields)||Object.values(d.fields).some(v=>typeof v!=='string'))return null
   return d
  }catch{return null}
 })
 const lastDraft=React.useRef<Draft|null>(null)
 const [seed,restore]=state<Draft|null>(null)
 const [draftWarning,warningSet]=state('')
 function clearDraft(){
  lastDraft.current=null;setReviewPhoto('');pendingSet(null);restore(null);warningSet('')
  try{
   sessionStorage.removeItem(storageKey)
   sessionStorage.removeItem('charochka:new-beer:'+id+':quick')
  }catch{}
 }
 function saveDraft(form:HTMLFormElement){
  const fields:Record<string,string>={}
  new FormData(form).forEach((v,k)=>{if(typeof v==='string')fields[k]=v})
  const previous=lastDraft.current
  const token=previous&&previous.mode===mode&&previous.rating===rating&&JSON.stringify(previous.fields)===JSON.stringify(fields)?previous.token:crypto.randomUUID()
  const d={fields,mode,rating,token}
  lastDraft.current=d
  try{sessionStorage.setItem(storageKey,JSON.stringify(d));warningSet('')}catch{warningSet('Не удалось сохранить черновик. Не закрывайте вкладку.')}
  return token
 }
 const latestSave=React.useRef(saveDraft)
 React.useLayoutEffect(()=>{latestSave.current=saveDraft})
 function remember(){
  const form=formRef.current
  if(form&&!sending.current&&!pendingDraft)latestSave.current(form)
 }
 function resume(d:Draft){
  const name=d.fields.beer||''
  applied.current=(d.fields.beer_type||'alcoholic')+'|'+name.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')
  pickBeer(beerKey(name,d.fields.beer_type||'alcoholic'));setBeerInput(name);setBeerType(d.fields.beer_type||'alcoholic');Drink(d.fields.drink_type||'')
  setReviewPhoto(d.fields.photo||'')
  setReviewVolume(d.mode==='review'?d.fields.volume_ml||'':'')
  setQuantity(draftQuantity(d.fields.quantity))
  manualPortion.current=d.mode==='checkin';setPortion(portionSizes.includes(Number(d.fields.consumed_volume_ml))?Number(d.fields.consumed_volume_ml):500);modeTo(d.mode);R(wholeRating(d.rating));lastDraft.current=d;restore({...d});pendingSet(null)
 }
 React.useLayoutEffect(()=>{
  if(!seed)return
  for(const [k,value] of Object.entries(seed.fields)){
   if(k==='photo'||k==='consumed_volume_ml'||k==='quantity'||k==='volume_ml')continue
   const el=formRef.current?.elements.namedItem(k)
   if(el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement||el instanceof HTMLSelectElement)el.value=value
  }
 },[seed])
 React.useLayoutEffect(()=>{
  if(page!==2){if(lastDraft.current&&!sending.current){pendingSet(lastDraft.current);restore(null)}return}
  if(formRef.current&&(beerInput||reviewPhoto||lastDraft.current))remember()
 },[page,beerInput,beerType,rating,mode,pendingDraft,portion,quantity,reviewVolume,reviewPhoto])
 async function post(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault()
 const form=e.currentTarget,f=new FormData(form),beer=String(f.get('beer')||'').trim(),note=String(f.get('note')||'').trim()
 const value=(key:string)=>String(f.get(key)||'').trim()||null
 const number=(key:string)=>value(key)?Number(value(key)!.replace(',','.')):null
 if((number('abv')??0)>100)return M('Крепость должна быть от 0 до 100%.')
 if(!thread&&mode==='checkin'&&value('consumed_at')&&!Number.isFinite(Date.parse(value('consumed_at')!)))return M('Проверьте дату и время.')
 if(!thread&&mode==='checkin'&&!portionCounts.includes(Number(value('quantity'))))return M('Выберите от 1 до 5 порций.')
 if(!thread&&mode==='checkin'&&!portionSizes.includes(Number(value('consumed_volume_ml'))))return M('Выберите объём порции.')
 if(!thread&&mode==='review'&&!note)return M('Опишите впечатления или выберите «Оценка».')
 if(thread?!note:!beer)return M(thread?'Напишите комментарий.':'Введите название пива.')
 if(sending.current||(!thread&&pendingDraft))return
 if(!thread&&!matchedBeer){M('Выберите напиток из списка или создайте карточку.');return}
 if(!thread&&mode==='rating'&&!(await approveScore(id,beer,beerType,rating))){flushSync(()=>R(wholeRating(prior?.rating??7)));remember();return}
 if(sending.current)return
 const retryKey='reply:'+id+':'+thread
 let token:string
 if(thread){
  token=crypto.randomUUID()
  try{
   const last=JSON.parse(sessionStorage.getItem(retryKey)||'null')
   if(last?.note===note&&last.token)token=last.token
   sessionStorage.setItem(retryKey,JSON.stringify({note,token}))
  }catch{}
 }else token=saveDraft(form)
 sending.current=true;B(true);M('')
 try{
 const {error}=mode==='review'&&!thread?await db.from('reviews').insert({client_request:token,beer,note,rating,
 country:matchedBeer?.country,brewery:matchedBeer?.brewery,style:matchedBeer?.style,abv:beerType==='nonalcoholic'?null:matchedBeer?.abv,price:number('price'),
 volume_ml:number('volume_ml'),beer_type:beerType,...(reviewPhoto?{photo:reviewPhoto}:{})})
 :await db.from('club_events').insert(thread?{client_request:token,kind:'comment',...(list.find(x=>x.id===thread)?.kind==='review'?{review_id:thread}:{parent_event_id:daily.anchors.get(thread)||thread}),note}:mode==='rating'?{client_request:token,kind:mode,beer,rating,drink_type:beerType==='other'?matchedBeer?.style:null,beer_type:value('beer_type')}:{client_request:token,kind:mode,beer,drink_type:beerType==='other'?matchedBeer?.style:null,beer_type:value('beer_type'),consumed_volume_ml:number('consumed_volume_ml'),quantity:number('quantity'),consumed_at:value('consumed_at')?new Date(value('consumed_at')!).toISOString():null})
 if(error){
 if(thread&&error.code==='42501'){M('Нет доступа к обсуждению. Обновите ленту и попробуйте снова.');return}
 if(thread&&error.code==='23503'){M('Запись уже удалена. Вернитесь в ленту.');return}
 if(!token||error.code!=='23505')throw error
 const confirmed=await db.rpc('submission_saved',{token,is_review:!thread&&mode==='review'})
 if(confirmed.error||confirmed.data!==true)throw error
 }
 if(thread){try{sessionStorage.removeItem(retryKey)}catch{}form.reset();await load()}
 else{
 if(mode==='checkin'){
 const lines=['Пивомер всё записал. Почерк разборчивый!','Бахнул! Бухгалтерия пены в курсе.','Плюс одна история для собутыльников!']
 setToast(lines[Math.floor(Math.random()*lines.length)])
 await new Promise(resolve=>setTimeout(resolve,850))
 window.setTimeout(()=>setToast(''),250)
 }
 resetPortions();clearDraft();R(7);setBeerInput('');setBeerType('alcoholic');go(0,id,true)}
 }catch{M('Не удалось опубликовать. Проверьте подключение и повторите попытку.')}
 finally{sending.current=false;B(false)}
 }
 const [wishOpen,setWishOpen]=state(false)
 const wishItems=[...new Map(wishes.map(x=>[beerKey(x.name,x.beer_type),x])).values()]
 const others=members.filter(m=>m.id!==id).sort((a,b)=>a.nickname.localeCompare(b.nickname,'ru'))
 const memberById=React.useMemo(()=>new Map(members.map(m=>[m.id,m])),[members])
 const person=(x:string)=>memberById.get(x),user=person(who)
 const profileRows=list.filter(r=>r.author===who)
 const eventFilter=page===3?activityFilter:feedFilter, setEventFilter=page===3?setActivityFilter:setFeedFilter
 const rows=(page===3?profileRows:list).filter(r=>eventFilter.includes(r.kind))
 // Anchor new interactions to the first published check-in, even as newer ones arrive.
 const daily=React.useMemo(()=>{
  const groups=new Map<string,ReturnType<typeof dailyFeed>[number]>()
  const anchors=new Map<string,string>()
  for(const post of dailyFeed(list)){
   if(post.entries.length<2)continue
   const anchor=post.entries[post.entries.length-1].id
   for(const entry of post.entries){
    groups.set(entry.id,post)
    anchors.set(entry.id,anchor)
   }
  }
  return {groups,anchors}
 },[list])
 const posts=dailyFeed(rows)
 const postSignals=React.useMemo(()=>{
  const result=new Map<string,ReactionRow[]>()
  for(const [key,items] of signals){
   const anchor=daily.anchors.get(key)
   if(!anchor){result.set(key,items);continue}
   const unique=result.get(anchor)||[]
   for(const item of items){
    if(!unique.some(x=>x.author===item.author&&x.reaction===item.reaction))unique.push(item)
   }
   result.set(anchor,unique)
  }
  return result
 },[signals,daily])
 const reviews=new Map(list.map(r=>[r.id,r]))
 const linkedReview=!!thread&&thread===reviewFromUrl()
 const threadItem=reviews.get(thread)
 const threadGroup=daily.groups.get(thread)
 const comments=new Map<string,Item[]>()
 for(const r of list){const source=r.review_id||r.parent_event_id;const parent=source&&(daily.anchors.get(source)||source);if(parent){
 if(!comments.has(parent))comments.set(parent,[])
 comments.get(parent)!.push(r)
 }}
 function entryControls(r:Item){return (r.author===id||person(id)?.admin)?<EntryActions item={r} onEdit={()=>setEditing(r)} onRemoved={async()=>{await load();if(thread===r.id)T('')}}/>:null}
 function card(r:Item){return <div id={'entry-'+r.id} key={r.id}>{editing?.id===r.id?<EditEntry linked={!!r.beer&&productsByKey.has(beerKey(r.beer,r.beer_type))} approveScore={approveScore} item={r} onCancel={()=>setEditing(null)} onSaved={async deleted=>{await load();if(deleted&&thread===r.id)T('')}}/>:<><EventCard controls={entryControls(r)} key={r.id} r={r} name={person(r.author)?.nickname||'Участник'} avatar={person(r.author)?.avatar} photo={person(r.author)?.avatar_photo} product={r.beer?productsByKey.get(beerKey(r.beer,r.beer_type)):undefined} open={()=>go(3,r.author)} openProduct={()=>r.beer&&openBeer(r.beer,r.beer_type,r.id)} thread={!!thread} ownEvent={r.author===id}
 discuss={()=>{rememberPage(r.id);setBeer('');T(r.id);M('');clubScroll().scrollTo(0,0)}} parent={reviews.get(r.review_id||r.parent_event_id||'')} count={comments.get(r.id)?.length||0}/>
</>}</div>}
 function feedPost({key,entries}:ReturnType<typeof dailyFeed>[number]){
  const first=entries[0]
  if(entries.length===1)return card(first)
  const anchor=entries[entries.length-1].id
  const member=person(first.author)
  const day=new Date(first.consumed_at||first.created_at)
  const beer=entries.filter(x=>x.beer_type!=='other')
  return <article className="review event160 daily-post" key={key}>
   <div className="byline">
    <button onClick={()=>go(3,first.author)}><Avatar name={member?.nickname||'Участник'} photo={member?.avatar_photo}/><span>{member?.nickname||'Участник'}</span></button>
    <div className="action"><Beer size={16}/>{beer.length?'Бахнул пивка':'Напитки за день'}</div>
    <div className="event-end"><time dateTime={day.toISOString()}>{day.toLocaleDateString('ru-RU',{day:'numeric',month:'short',...(day.getFullYear()!==new Date().getFullYear()?{year:'2-digit'}:{})})}</time></div>
   </div>
   {entries.map(r=>{
    if(editing?.id===r.id)return card(r)
    const stamp=r.consumed_at||r.created_at
    return <div className="daily-entry" id={'entry-'+r.id} key={r.id}>
     <div className="daily-line">
      <button type="button" className="daily-product" onClick={()=>r.beer&&openBeer(r.beer,r.beer_type,r.id)}>
       <BeerThumb product={r.beer?productsByKey.get(beerKey(r.beer,r.beer_type)):undefined}/>
       <span><b>{r.beer||'Напиток'}</b>
        <small><time dateTime={stamp}>{new Date(stamp).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</time>
         {r.beer_type==='nonalcoholic'?' · Б/А':r.beer_type==='other'?' · Другое':''} · {r.quantity||1} × {r.consumed_volume_ml?r.consumed_volume_ml+' мл':'без объёма'}
        </small>
       </span>
      </button>
      {entryControls(r)}
     </div>
     {r.note&&<p>{r.note}</p>}

    </div>
   })}
   <DailyTotal entries={beer}/>
   <DailyTotal entries={entries.filter(x=>x.beer_type==='other')} other/>
   <Reactions id={anchor} dayIds={entries.map(x=>x.id)} kind="checkin" ownEvent={first.author===id}
    count={comments.get(anchor)?.length||0} discuss={()=>{
     if(thread){document.querySelector<HTMLTextAreaElement>('.reply textarea')?.focus();return}
     rememberPage(first.id);T(anchor);M('');clubScroll().scrollTo(0,0)
    }}/>
  </article>
 }
 const repeatItem=list.find(r=>r.author===id&&r.kind==='checkin'&&r.beer&&r.beer_type===beerType)
 useEffect(()=>{
  if(page!==2||mode!=='checkin'||!beerInput||seed||manualPortion.current)return
  const v=list.find(r=>r.author===id&&r.kind==='checkin'&&beerKey(r.beer||'',r.beer_type)===beerKey(beerInput,beerType))?.consumed_volume_ml
  setPortion(v&&portionSizes.includes(v)?v:500)
 },[beerInput,beerType,page,mode,list,seed])
 function repeat(item:Item){
  if(busy||!formRef.current||!canRepeatPortion(item))return
  manualPortion.current=true
  flushSync(()=>{setPortion(Number(item.consumed_volume_ml));setQuantity(item.quantity??1);chooseRecent(item);Drink(item.drink_type||'')})
  const form=formRef.current

  ;(form.elements.namedItem('consumed_at') as HTMLInputElement).value=localDateTime(new Date())
  form.requestSubmit()
 }
 const sourceDraft=selectedBeer?returns.current[returns.current.length-1]?.composer:undefined
 function backFromBeer(){
  previous(()=>{setBeer('');if(sourceDraft)resume(sourceDraft)})
 }
 const formLabels={review:'К обзору',rating:'К оценке',checkin:'К отметке'}
 const me=person(id)?.nickname||'Я'
 useEffect(()=>{if(!restoring.current)Limit(20)},[page,eventFilter,who])
 const notices=list.filter(x=>x.author===id).flatMap(x=>{
  const label=x.beer||x.note?.slice(0,50)||'событие'
  return [...(comments.get(x.id)||[]).filter(r=>r.author!==id).map(r=>({key:r.id,parent:x.id,text:(person(r.author)?.nickname||'Участник')+' · ответ на «'+label+'»'})),
  ...(postSignals.get(x.id)||[]).filter(r=>r.author!==id).map(r=>({key:x.id+r.author+r.reaction,parent:x.id,text:(person(r.author)?.nickname||'Участник')+' · '+(reactionIcons[r.reaction]||r.reaction)+' · '+label}))]
 })
 const seenKeys=React.useMemo(()=>new Set(seen),[seen])
 const unseen=notices.filter(n=>!seenKeys.has(n.key)).length
 const [showAlerts,setAlerts]=state(false)
 const [activity,expandActivity]=state(false)
 useEffect(()=>expandActivity(false),[who])
 const eventMenu=<details className="event-filter" onToggle={e=>{if(e.currentTarget.open){setAlerts(false);if(page===3)expandActivity(true)}}} onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus()}}}><summary aria-label={'Фильтр событий · '+eventFilter.length+' из '+eventTypes.length} className={eventFilter.length===eventTypes.length?'':'filtered'}><SlidersHorizontal size={20}/></summary><div className="event-filter-menu" role="group" aria-label="Фильтр событий">{eventTypes.map(([kind,name])=><label key={kind}><input type="checkbox" aria-label={name} checked={eventFilter.includes(kind)} onChange={e=>setEventFilter(current=>e.target.checked?[...current,kind]:current.filter(x=>x!==kind))}/>{name}</label>)}</div></details>

 useEffect(()=>{if(page!==0||thread)setAlerts(false)},[page,thread])
 useEffect(()=>{if(showAlerts&&unseen){const keys=notices.map(n=>n.key);Seen(keys);try{localStorage.setItem(seenKey,JSON.stringify(keys))}catch{}}},[showAlerts,unseen])
 return <ReactionsContext.Provider value={{viewer:id,rows:postSignals,reload:refreshReactions,error:signalError}}><main className="club">
 {toast&&<div className="pint-toast" role="status"><span>{toast}</span></div>}
 <div className="club-scroll">

 {copy&&page===0&&<p role="status" className="text-sm">Лента на {new Date(copy.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})} · {loading?'обновляем…':'нет свежих данных'}</p>}
 {failed&&<button className="my-4" disabled={loading} onClick={load}>{loading?"Обновляем ленту…":"Не удалось обновить ленту. Повторить"}</button>}
 {selectedBeer?<BeerDetail openBeer={openBeer} catalog={catalog} backLabel={sourceDraft?formLabels[sourceDraft.mode]:thread?'Обсуждение':page===2?'Назад':page===0?'Лента':page===3?'Профиль':page===1?clubTab:'Каталог'} wish={wishes.some(x=>beerKey(x.name,x.beer_type)===beerKey(selectedBeer,selectedType))} wishBusy={wishBusy||!wishLoaded} wishError={wishError} toggleWish={toggleWish} userId={id} onSaved={productSaved} key={selectedBeer} name={selectedBeer} beerType={selectedType} list={list} members={members} card={card} back={backFromBeer} add={(kind,item)=>{
  if(sourceDraft?.mode===kind)backFromBeer()
  else add(kind,item)
 }}/>:thread?<><div className="discussion-head">
 <button className="my-5" onClick={()=>previous(()=>{T('');M('')})}>← Назад</button>
 {threadItem?.kind==='review'&&<ReviewLink key={thread} id={thread}/>}
 </div>
 {threadItem&&(!linkedReview||threadItem.kind==='review')?<>{threadGroup?feedPost(threadGroup):card(threadItem)}
 <h2 className="mt-6">Комментарии</h2>
 {(threadGroup?comments.get(daily.anchors.get(thread)||thread)?.slice().reverse():comments.get(thread))?.map(card)}
 <form className="reply" onSubmit={post}><textarea name="note" aria-label="Комментарий" placeholder="Ваш комментарий" maxLength={800} required rows={2}/><button disabled={busy}>Отправить</button></form>
 {msg&&<p role="status">{msg}</p>}</>:<p role="status">{loading?'Открываем запись…':failed?'Не удалось загрузить запись.':linkedReview?'Обзор удалён или недоступен.':'Запись недоступна.'}</p>}
 </>:<>
 <div key={'heading:'+page+':'+who} className={'heading'+(page===0?' feed-heading':'')}>{page===0&&eventMenu}{page===0&&<><h1>Лента</h1><button type="button" className={'refresh alerts150'+(unseen?' lit':'')} aria-label={'Ответы и реакции'+(unseen?' · новых '+unseen:'')} aria-expanded={showAlerts} onClick={e=>{e.currentTarget.parentElement?.querySelector('details')?.removeAttribute('open');setAlerts(!showAlerts)}}><Bell size={20}/>{unseen>0&&<span>{unseen>99?'99+':unseen}</span>}</button></>}{page===3&&user&&<Presence key={'presence:'+who} user={user} own={who===id}/>}{page!==0&&<h1>{page===3?user?.nickname||'Профиль':page===2?'Добавить':page===0?'Лента':page===4?'Каталог пива':page===5?'Пивомер':labels[page]}</h1>}{page===3&&user&&<span className="profile-role">{user.admin?"Администратор":"Участник"}</span>}{page===3&&person(id)?.admin&&user&&!user.admin&&who!==id&&<MemberPassword key={'password:'+who} member={user}/>}
 </div>{page===0&&<FeedPull busy={loading} refresh={()=>{M('');return load()}}/>}
 {page===0&&showAlerts&&<section className="market110 panel150"><h2>Ответы и реакции</h2>{!notices.length&&<p>{loading?'Загружаем…':'Пока нет ответов и реакций.'}</p>}{notices.map(n=><button key={n.key} onClick={()=>{setAlerts(false);T(n.parent);M('');clubScroll().scrollTo(0,0)}}>{n.text}</button>)}</section>}


 {page===3&&<HonorWall db={db} header={status=><>{page===3&&user&&<Pivatar status={status} key={'pivatar:'+user.id} user={user} own={who===id} onSaved={avatarSaved}/>}
 </>} key={'honors:'+who} profileId={who} own={who===id}/>}
 {page===3&&who===id&&<details className="friends115">
 <summary><Users size={19}/>Собутыльники<span className="wall-total">{others.length}<ChevronDown size={18}/></span></summary>
 {others.map(m=><button type="button" className="card w-full member" key={m.id} onClick={()=>go(3,m.id)}><Avatar name={m.nickname} avatar={m.avatar} photo={m.avatar_photo}/><span>{m.nickname}</span><ArrowRight size={18} className="ml-auto"/></button>)}
 {!others.length&&<p className="rank-empty">Других участников пока нет.</p>}
 </details>}
 {page===3&&who===id&&<details className="friends115" open={wishOpen} onToggle={e=>setWishOpen(e.currentTarget.open)}>
 <summary><Heart size={19}/>Хочу попробовать<span className="wall-total">{wishLoaded&&!wishError?wishItems.length:'…'}<ChevronDown size={18}/></span></summary>
 <section>{wishError&&<p role="status">{wishError}</p>}{!wishLoaded?<p>Загружаем список…</p>:wishes.length?wishItems.map(x=><button key={x.id} className="rank-row" onClick={()=>openBeer(x.name,x.beer_type)}><span>♡</span><div className="rank-main"><b>{x.name}</b><small>{x.beer_type==='other'?'Другое':x.beer_type==='nonalcoholic'?'Б/А':x.beer_type==='alcoholic'?'Алкогольное':'Тип не указан'}</small></div><ArrowRight size={18}/></button>):<p className="rank-empty">Здесь пока пусто. Откройте напиток в каталоге и нажмите «Хочу попробовать».</p>}</section>
 </details>}
 
 {page===3&&<><ProfileSummary rows={profileRows} who={who}/><div className="activity170"><button type="button" aria-expanded={activity} onClick={()=>expandActivity(!activity)}>Активность <ChevronDown size={18}/></button>{eventMenu}</div></>}
 {msg&&page!==2&&<p role="status">{msg}</p>}
 {page===5&&<Statistics list={list} members={members} id={id}/>}

 {page===1&&<><div className="filters club-filters" role="group" aria-label="Разделы подборки">{collectionTabs.map(tab=><button key={tab} aria-pressed={clubTab===tab} onClick={()=>setClubTab(tab)}>{tab}</button>)}</div>
 {clubTab==='Для тебя'?<><BeerDnaPanel read={readBeerFacts} items={rawList} catalog={dnaCatalog} user={id} ready={catalogLoaded&&!loading} error={failed||catalogError}/><BeerExpertPanel catalog={catalog} user={id} openBeer={openBeer}/><NavigatorPanel key={id} memory={navMemory} catalog={catalog} items={normalizedList} user={id} ready={catalogLoaded&&!catalogError} openBeer={openBeer}/><ClubAssistantPanel key={id+"-assistant"} memory={assistantMemory} catalog={catalog} items={normalizedList} user={id} catalogReady={catalogLoaded&&!catalogError} historyReady={!loading&&!failed} openBeer={openBeer}/><BeerTinderPanel catalog={catalog} user={id} ready={catalogLoaded} error={catalogError} openBeer={openBeer} type={tinderType} onType={setTinderType}/><TasteMatchPanel members={members} items={normalizedList} catalog={catalog} user={id} ready={catalogLoaded&&!loading} error={failed||catalogError} read={readBeerFacts} state={tasteMatch} onChange={setTasteMatch} openBeer={openBeer}/></>:clubTab==='Каталог'?<><Catalog cache={catalogMemory} id={id} wishes={wishes} category={category} Category={Category} query={query} Q={Q} list={list} members={members} select={openBeer} catalog={catalog} onCreated={productSaved}/>{catalogError&&<p role="status">Не удалось загрузить карточки каталога.</p>}</>:loading&&list.length===0?<p>Загружаем рейтинг…</p>:!failed&&<Rankings list={list} catalog={catalog} kind={kind} setKind={setKind} openBeer={openBeer}/>}</>}
 {page===2?<><div hidden={addingCard}><div hidden={!!pendingDraft}><div className="filters modes" role="group" aria-label="Тип события">{(['checkin','rating','review'] as const).map((k,i)=><button key={k} disabled={busy} aria-pressed={mode===k} onClick={()=>{M('');modeTo(k);if(k!=='checkin'&&prior){R(wholeRating(prior.rating));setBeerType(prior.beer_type||'');}}}>{React.createElement([Beer,Star,NotebookPen][i],{size:18,'aria-hidden':true})}{['Отметка','Оценка','Обзор'][i]}</button>)}</div>
 </div>{pendingDraft&&<section className="card draft"><b>Черновик · {pendingDraft.fields.beer||"Без названия"}</b><button className="cta" onClick={()=>resume(pendingDraft)}>Продолжить</button><button onClick={()=>{clearDraft();resetPortions();setBeerInput('');pickBeer('');Drink('');R(7);modeTo('checkin');setBeerType('alcoholic')}}>Удалить черновик и начать новую запись</button></section>}{draftWarning&&<p role="alert">{draftWarning}</p>}<form style={pendingDraft?{display:"none"}:undefined} key={seed?.token||"new"} ref={formRef} className="composer" onInput={()=>queueMicrotask(remember)} onSubmit={post}><fieldset className="draft-fields" disabled={busy||!!pendingDraft}><DrinkType locked={!!matchedBeer} searchOnly value={beerType} initial={drink} change={type=>{if(type===beerType)return;resetPortions();pickBeer('');Drink('');setBeerType(type)}}/>
 <label className={matchedBeer?'picked-label':''}>{beerType==='other'?'Название напитка':mode==='review'?'Название пива':'Какое пиво?'}<input required name="beer" maxLength={90} value={beerInput} onChange={e=>{pickBeer('');setBeerInput(e.target.value);}} placeholder={beerType==='other'?'Название напитка':mode==='review'?'Название пива':'Название пива и страна'}/></label>

 {matchedBeer&&<div className="matched-drink">
  <button type="button" className="open-product" aria-label={'Открыть карточку: '+matchedBeer.name} onClick={()=>openBeer(matchedBeer.name,matchedBeer.beer_type)}>
   <BeerThumb key={matchedBeer.id} product={matchedBeer}/>
   <span>{matchedBeer.name}<small>{matchedBeer.brewery}</small></span><ArrowRight size={17} aria-hidden="true"/>
  </button>
  <button type="button" className="clear-product" aria-label="Убрать напиток" onClick={e=>{const input=e.currentTarget.form?.querySelector<HTMLInputElement>('input[name=beer]');flushSync(()=>{pickBeer('');setBeerInput('');Drink('');R(7);resetPortions();M('');applied.current=''});input?.focus();remember()}}><X size={19}/></button></div>}
 {(showSuggestions||!matchedBeer&&!!queryBeer)&&<div className="beer-suggestions"><p>{!catalogLoaded?'Ищем в каталоге…':catalogError?'Не удалось загрузить каталог. Повторите загрузку.':suggestions.length?'Выберите напиток из клуба':'В клубе пока нет такого напитка'}</p>{suggestions.slice(0,moreQuery===showMoreKey?undefined:6).map(({key,item})=>{const product=productsByKey.get(beerKey(item.beer!,item.beer_type));return <button className="suggestion-card" key={key} type="button" onClick={()=>{pickBeer(beerKey(item.beer!,item.beer_type));setBeerInput(item.beer!);setBeerType(item.beer_type||'');if(mode==='checkin')chooseRecent(item);queueMicrotask(remember);}}><BeerThumb product={product}/><span className="suggestion-info"><b>{item.beer}</b><small>{[product?.brewery,product?.style,product?.abv!=null&&product?.beer_type!=='nonalcoholic'?formatAbv(product):null,item.beer_type==='other'?'Другое':item.beer_type==='nonalcoholic'?'Б/А':item.beer_type==='alcoholic'?'Алкогольное':'Тип не указан'].filter(Boolean).join(' · ')}</small></span><ArrowRight size={16}/></button>})}{suggestions.length>6&&moreQuery!==showMoreKey&&<button type="button" className="create-card-link" onClick={()=>moreSuggestions(showMoreKey)}>Все результаты · {suggestions.length}</button>}{catalogError&&<button type="button" onClick={()=>void loadCatalog()}>Повторить загрузку</button>}{catalogLoaded&&!catalogError&&<button type="button" className="create-card-link" onClick={()=>{setAddingCard(true);clubScroll().scrollTo(0,0)}}>＋ Не нашли товар? Создать карточку</button>}</div>}

 {!queryBeer&&mode==='checkin'&&repeatItem&&canRepeatPortion(repeatItem)&&!seed&&(beerType!=='other'||repeatItem.drink_type)&&<button className="repeat110" type="button" disabled={busy} onClick={()=>repeat(repeatItem)}><b>Бахнул снова</b><span>{repeatItem.beer}</span><small>{repeatItem.quantity||1} × {portionLabel(Number(repeatItem.consumed_volume_ml))}</small></button>}
 {!queryBeer&&recentCheckins.size>0&&<div className="recent-drinks"><p>Недавние напитки</p><div>{[...recentCheckins.entries()].slice(0,6).map(([key,item])=><button type="button" key={key} onClick={()=>chooseRecent(item)}>{item.beer}{item.beer_type==='nonalcoholic'?' · Б/А':''}</button>)}</div></div>}
 {mode==='checkin'&&<div className="fields consumption-fields"><Portion value={portion} onSelect={v=>{manualPortion.current=true;setPortion(v)}}/><Portion name="quantity" value={quantity} onSelect={setQuantity}/><label className="consumption-date">Дата и время<input type="datetime-local" name="consumed_at" defaultValue={localDateTime(new Date())}/></label></div>}
 <fieldset hidden={mode!=='review'} disabled={mode!=='review'}><div className="fields review-fields">
  <ReviewFields volume={reviewVolume} onVolume={setReviewVolume}/>
 </div></fieldset>
 {mode==='review'&&!reviewPhoto&&<div className="review-attachment"><PhotoPicker label="Своё фото" disabled={busy} onPick={setReviewPhoto}/></div>}
 <input type="hidden" name="photo" value={reviewPhoto}/>
 {mode==='review'&&reviewPhoto&&<div className="review-attachment attached">
  <img src={reviewPhoto} alt="Фото обзора"/>
  <div className="photo-actions">
   <PhotoPicker value={reviewPhoto} disabled={busy} onPick={setReviewPhoto} label="Заменить"/>
   <button type="button" disabled={busy} aria-label="Удалить фото" onClick={()=>setReviewPhoto('')}><X size={18}/></button>
  </div>
 </div>}
 <label hidden={mode!=='review'} style={{display:mode==='review'?'block':'none'}}>Обзор<textarea required={mode==='review'} name="note" rows={4} maxLength={800} placeholder="Чем запомнилось?"/></label>
 {mode!=='checkin'&&<label>Оценка <strong className="float-right">{rating} / 10</strong>
 <input type="range" min="0" max="10" step="1" value={wholeRating(rating)} onChange={e=>R(+e.target.value)}/><small style={{display:"block"}}>{ratingDescription(rating)}</small></label>}
 {msg&&<p role="status">{msg}</p>}
 <button className="cta" disabled={busy}>{mode==='checkin'?'Бахнул':mode==='rating'?'Поставить оценку':'Опубликовать обзор'}</button></fieldset></form></div>{addingCard&&<NewBeerForm userId={id} initialName={beerInput} initialType={beerType} catalog={catalog} onCancel={()=>setAddingCard(false)} onChooseExisting={(name,type)=>{pickBeer(beerKey(name,type));setBeerInput(name);setBeerType(type||'');setAddingCard(false)}} onCreated={product=>{productSaved(product);pickBeer(beerKey(product.name,product.beer_type));setBeerInput(product.name);setBeerType(product.beer_type||'');setAddingCard(false)}}/>}</>:page!==1&&page!==5&&page!==6&&(page!==3||activity)&&<>
 {posts.slice(0,limit).map(feedPost)}{posts.length>limit&&<button className="repeat110" onClick={()=>Limit(limit+20)}>Показать ещё</button>}
 {!rows.length&&(loading&&!copy&&!failed&&!refreshedAt.current?<p className="my-8 text-center">Загружаем события…</p>:(!failed||copy)&&<div className="empty"><ToastArt/>
 <h2>{eventFilter.length<eventTypes.length?'Нет событий по выбранным фильтрам':page===3?'Событий пока нет':'Что в бокале?'}</h2>
 {eventFilter.length<eventTypes.length?<p>Измените выбор в фильтре событий.</p>:(page===0||who===id)&&<><p>Отметь пиво, поставь оценку или напиши обзор.</p>
 <button className="cta" onClick={()=>add('checkin')}><Plus size={20}/>Добавить событие</button></>}</div>)}</>}</>}
 {page===3&&who===id&&!thread&&!selectedBeer&&<div className="profile-footer"><PersonalExport id={id}/><button onClick={()=>{clearDraft();try{sessionStorage.removeItem('charochka:new-beer:'+id+':catalog')}catch{}void db.auth.signOut({scope:'local'})}}><LogOut size={16}/> Выйти</button><small className="release-label">Чарочка · версия {releaseVersion}</small></div>}
 {confirmScore&&<ScoreDialog prompt={confirmScore} close={()=>ScorePrompt(null)}/>}
 </div>
 <nav aria-label="Разделы">{([{Icon:House,index:0,label:'Лента'},{Icon:Search,index:1,label:'Подборка'},{Icon:Plus,index:2,label:'Добавить'},{Icon:ChartColumn,index:5,label:'Пивомер'},{Icon:UserRound,index:3,label:'Профиль'}]).map(({Icon,index,label})=><button className={index===2?"add-tab":undefined} key={index} aria-current={page===index?'page':undefined} onClick={()=>{
  if(index!==2)go(index)
  else if(page!==2)add('checkin')
  else if(selectedBeer)backFromBeer()
  else if(thread)previous(()=>T(''))
 }}><span>{index===3?<Avatar name={me} photo={person(id)?.avatar_photo}/>:<Icon size={22}/>}</span>{label}</button>)}</nav>
 </main></ReactionsContext.Provider>
}
function ChangePassword({required=false}:{required?:boolean}){
 const [busy,setBusy]=state(false),[message,setMessage]=state('')
 async function submit(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault()
 const form=e.currentTarget,fields=new FormData(form)
 const current=fields.get('current'),next=fields.get('next')
 if(next!==fields.get('repeat'))return setMessage('Новые пароли не совпадают.')
 if(current===next)return setMessage('Выберите другой пароль.')
 setBusy(true)
 try{
 const {error}=await db.functions.invoke('club-password',{body:{action:'change',current,next}})
 if(error)return setMessage('Проверьте текущий пароль и повторите попытку.')
 form.reset()
 setMessage('Пароль изменён.')
 if(required){
 const result=await db.auth.refreshSession()
 if(result.error)await db.auth.signOut({scope:'local'})
 }
 }catch{setMessage('Ошибка соединения. Повторите попытку.')}finally{setBusy(false)}
 }
 return <form onSubmit={submit}>
 <label>{required?'Временный пароль':'Текущий пароль'}<input type="password" name="current" required autoComplete="current-password"/></label>
 <label>Новый пароль<input type="password" name="next" required minLength={8} maxLength={72} autoComplete="new-password"/></label>
 <label>Повторите новый пароль<input type="password" name="repeat" required autoComplete="new-password"/></label>
 <button disabled={busy} className="cta">Сохранить пароль</button><p role="status">{message}</p>
 </form>
}
function App(){
 const [temporary,setTemporary]=state(false)
 const [id,I]=state<string|null>(null)
 const [slow,setSlow]=state(false)
 useEffect(()=>{
  const timer=window.setTimeout(()=>setSlow(true),10000)
  const {data}=db.auth.onAuthStateChange((_,s)=>{clearTimeout(timer);if(s?.user)ticket=null;else clearFeedCopy();setTemporary(s?.user?.app_metadata?.temporary_password===true);I(s?.user?.id||'')});return ()=>{clearTimeout(timer);data.subscription.unsubscribe()}
 },[])
 if(id===null)return <main className="min-h-[100svh] grid content-center text-center max-w-md"><p role="status">{slow?'Вход занимает больше времени, чем обычно.':'Открываем Чарочку…'}</p>{slow&&<button className="cta" onClick={()=>location.reload()}>Повторить</button>}</main>
 return id&&temporary?<main className="max-w-md"><h2>Задайте личный пароль</h2><ChangePassword required/><button onClick={()=>db.auth.signOut({scope:"local"})}>Выйти</button></main>:id?<Club key={id} id={id}/>:<Login/>
}
class StartupBoundary extends React.Component<{children:React.ReactNode}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){
  return this.state.failed?<main className="min-h-[100svh] grid content-center text-center max-w-md">
   <p role="alert">Не удалось открыть Чарочку.</p>
   <button className="cta" onClick={()=>location.reload()}>Повторить</button>
  </main>:this.props.children
 }
}
// The installed iPhone app may only be able to draw inside part of the screen.
// Use the visible height as a ceiling. Never stretch the layout past the WebView.
if(/iPhone/.test(navigator.userAgent) && ((navigator as Navigator & {standalone?:boolean}).standalone || matchMedia('(display-mode: standalone)').matches)){
 const root=document.documentElement
 const syncScreen=()=>{
  const view=window.visualViewport
  const height=Math.floor(Math.min(window.innerHeight,view?.height ?? window.innerHeight))
  const gap=screen.height-height
  const portrait=screen.height>screen.width && Math.abs(screen.width-window.innerWidth)<=1
  const full=portrait && gap>=0 && gap<=110 && (!view || Math.abs(view.scale-1)<0.01)
  root.classList.toggle('iphone-full',full)
  if(full){
   root.style.setProperty('--visible-limit',height+'px')
  }else{
   root.style.removeProperty('--visible-limit')
  }
 }
 syncScreen()
 for(const event of ['pageshow','resize','orientationchange','focus'])window.addEventListener(event,syncScreen)
 window.visualViewport?.addEventListener('resize',syncScreen)
 document.addEventListener('visibilitychange',syncScreen)
}
createRoot(document.getElementById('root')!).render(<StartupBoundary><App/></StartupBoundary>)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('Автономный режим недоступен'))

