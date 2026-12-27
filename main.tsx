import {photos} from './catalogPhotos'
import {loginEmail} from './login.ts'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import {HonorWall} from './HonorWall'
import {periodRange,includesDate} from './period'
import {consumptionChart} from './chart'
import {ChevronDown,Camera,Star,Beer,MessageCircle,NotebookPen,RefreshCw,House,Users,Plus,UserRound,ArrowRight,LockKeyhole,LogOut,ChartColumn} from 'lucide-react'
const ratingDescriptions=["В раковину. Немедленно.","Даже врагу не пожелаю","Оскорбление солода","Зачем я это купил?","Деньги на ветер","Вода из-под пивного крана","Маркетинг победил пивоварение","Допью из принципа","Второго шанса не будет","Больше не поведусь","Пивовар присутствовал, но не участвовал","Без претензий. Как и без вкуса","Не шедевр, но и не уголовное дело","Сойдёт, чё уж там","Крепкий середнячок","А пивовар-то молодец","Когда вкусно — тогда вкусно","Рекомендасьён!","Благословенный нектар","Пивовара — к государственной награде","Жидкое золото"]
function ratingDescription(value:number|null|undefined){return value!=null&&Number.isInteger(value*2)?ratingDescriptions[value*2]||'':''}
const ticket=new URLSearchParams(location.hash.slice(1)).get('invite')
if(ticket)history.replaceState(null,'',location.pathname)
const db=createClient('https://ijfflhydkqxjjbdzbrfs.supabase.co','sb_publishable_izS3IquM5LHdoKStr9YfIw_nWFgY5-h',{auth:{detectSessionInUrl:false}})
type Member={id:string,nickname:string,admin:boolean,avatar?:string,avatar_photo?:string|null}
type Review={id:string,beer:string,note:string,rating:number,author:string,created_at:string}
const labels=['Лента','Клуб','Добавить','Профиль']
function Login(){
 const [join,J]=state(!!ticket),[msg,M]=state(''),[busy,B]=state(false)
 async function submit(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();B(true);M('')
 const f=new FormData(e.currentTarget), login=String(f.get('login')).normalize('NFC'),password=String(f.get('password'))
 try{
 if(join){
 const {error}=await db.functions.invoke('club-register',{body:{login,password,ticket}})
 if(error)return M(error.context?.status===403?'Ссылка недействительна. Попросите новое приглашение.':error.context?.status===409?'Имя уже занято. Войдите или выберите другое имя.':error.context?.status===422?'Выберите другой пароль длиной от 6 символов.':'Не удалось создать профиль. Попробуйте ещё раз чуть позже.')
 J(false)
 }
 const {error}=await db.auth.signInWithPassword({email:loginEmail(login),password})
 if(error)M('Не удалось войти. Проверьте имя и пароль.')
 }catch{M('Нет связи с клубом. Повторите попытку.')}finally{B(false)}
 }
 return <main className="min-h-[100svh] grid content-center text-center max-w-md">
 <img className="mx-auto w-20 club-logo" src="mug-192.png" alt=""/>
 <h1 className="text-5xl mt-5">Чарочка</h1><p className="tracking-[.24em] text-xs mt-3 uppercase">Закрытый пивной клуб</p>
 <form onSubmit={submit} className="text-left mt-8">
 <h2>{join?'Вступить в клуб':'Вход в клуб'}</h2>
 <label>Имя в клубе<input autoCapitalize="none" autoComplete="username" required pattern="[A-Za-zА-Яа-яЁё0-9_]{3,24}" name="login" placeholder="Например, Пивозавр" title="3–24 символа, русские и английские буквы, цифры и _"/></label>
 {join&&<p className="text-sm">Это имя увидят участники клуба. Используйте его для входа.</p>}
 <label>Пароль<input type="password" autoComplete={join?'new-password':'current-password'} required name="password" minLength={6} maxLength={72} placeholder="Например, 123456"/></label>
 {msg&&<p role="alert">{msg}</p>}
 <button className="cta" disabled={busy}>{busy?'Подождите…':join?'Создать профиль':'Войти'} <ArrowRight size={19}/></button>
 </form>
 {ticket?<button className="mt-5" onClick={()=>{J(!join);M('')}}>{join?'Уже в клубе? Войти':'Создать профиль'}</button>:<p className="flex justify-center items-center gap-2 mt-6 text-sm"><LockKeyhole size={15}/>Регистрация по приглашению</p>}
 </main>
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
type Item=Details&Pick<Review,'id'|'author'|'created_at'>&{kind:'review'|'rating'|'comment'|'checkin',beer:string|null,rating:number|null,note:string|null,review_id?:string,parent_event_id?:string,drink_type?:string}
type CatalogBeer={id:string,name:string,brewery:string|null,country:string|null,style:string|null,abv:number|null,beer_type:string|null,barcode:string|null,photo?:string|null,created_at:string,updated_at:string,created_by:string}
type Wish={id:string,name:string,beer_type:string|null,created_at:string}
const beerKey=(name:string,type?:string|null)=>name.trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('ru-RU')+'|'+(type||'')
type Details={consumed_volume_ml?:number|null,quantity?:number|null,consumed_at?:string|null,beer_type?:'other'|'alcoholic'|'nonalcoholic'|null,country?:string,brewery?:string,style?:string,price?:number,abv?:number,volume_ml?:number,expectation?:'below'|'met'|'above',has_photo?:boolean}
const expectations={below:'Ниже ожиданий',met:'Как ожидал',above:'Выше ожиданий'}
function ReviewDetails({r}:{r:Item}){
 const facts=[r.style,r.abv!=null?r.abv.toLocaleString('ru-RU')+'% об.':null,r.volume_ml!=null?r.volume_ml+' мл':null,r.price!=null?r.price.toLocaleString('ru-RU')+' ₽':null].filter(Boolean)
 return <>
 {(r.country||r.brewery)&&<div className="origin">{[r.brewery,r.country].filter(Boolean).join(' · ')}</div>}
 {!!facts.length&&<div className="facts">{facts.map((fact,i)=><span key={i}>{fact}</span>)}</div>}
 {r.has_photo&&<ReviewPhoto id={r.id} beer={r.beer||''}/>}
 {r.expectation&&<div className={'verdict '+r.expectation}>{expectations[r.expectation]}</div>}
 </>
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
async function compressPhoto(file:File){
 if(file.size>25*1024*1024)throw Error('Выберите фото до 25 МБ.')
 const bitmap=await createImageBitmap(file)
 try{
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!
 for(const [limit,q] of [[1280,.82],[1080,.74],[880,.68],[640,.6]]){
 const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.max(1,Math.round(bitmap.width*scale))
 canvas.height=Math.max(1,Math.round(bitmap.height*scale))
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
 const photo=canvas.toDataURL('image/jpeg',q)
 if(photo.startsWith('data:image/jpeg;base64,/9j/')&&photo.length<=400000)return photo
 }
 throw Error('Не удалось сжать фото. Выберите другое.')
 }finally{bitmap.close()}
}
function ReviewFields({active,other}:{active:boolean,other:boolean}){
 const [photo,preview]=state(''),[reading,processFile]=state(false),[warning,warn]=state('')
 async function upload(e:React.ChangeEvent<HTMLInputElement>){
 const file=e.target.files?.[0]
 if(!file)return
 e.target.value='';processFile(true);warn('')
 try{preview(await compressPhoto(file))}
 catch(err){warn(err instanceof DOMException?'Не удалось открыть фото. Попробуйте JPEG или PNG.':(err as Error).message)}
 finally{processFile(false)}
 }
 return <fieldset hidden={!active} disabled={!active}>
 <div className="upload">
 {photo&&<img src={photo} alt="Предпросмотр фото"/>}
 <div><label className="pick"><Camera size={19}/>{reading?'Обработка…':photo?'Заменить':'Добавить фото'}<input disabled={reading} type="file" accept="image/*" onChange={upload}/></label>
 {photo&&<button type="button" disabled={reading} onClick={()=>{preview('');warn('')}}>Удалить</button>}</div>
 {warning&&<p role="alert">{warning}</p>}
 <input type="hidden" name="photo" value={photo}/>
 <input type="hidden" name="reading" value={reading?'1':''}/>
 </div>
 <div className="fields">
 <label>Страна<input name="country" placeholder="Германия" maxLength={60}/></label>
 <label>Пивоварня<input name="brewery" placeholder="Schneider" maxLength={90}/></label>
 {!other&&<label>Стиль<input name="style" placeholder="Пшеничное" maxLength={60}/></label>}
 <label>Крепость, %<input name="abv" inputMode="decimal" pattern="[0-9]{1,3}([.,][0-9]{1,2})?" placeholder="5,4"/></label>
 <label>Объём, мл<input name="volume_ml" inputMode="numeric" type="number" min="1" max="100000" placeholder="500"/></label>
 <label>Цена, ₽<input name="price" inputMode="decimal" pattern="[0-9]{1,7}([.,][0-9]{1,2})?" placeholder="240"/></label>
 </div>
 <label>Ожидания<select name="expectation"><option value="">Не указаны</option>{Object.entries(expectations).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
 </fieldset>
}
const actions={review:'Опубликовал обзор',rating:'Оценил пиво',checkin:'Бахнул пивка',comment:'Оставил комментарий'}
function Reactions({id,kind,ownEvent}:{id:string,kind:Item['kind'],ownEvent:boolean}){
 const [items,S]=state<any[]>([]),[error,E]=state(''),[busy,B]=state(false),[menu,Q]=state(false)
 const options=['разъеб','угар','согласен','не согласен','клоун','провал']
 const labels:Record<string,string>={'разъеб':'🔥 Разъёб','угар':'😂 Угар','согласен':'🤝 Согласен','не согласен':'👎 Не согласен','клоун':'🤡 Клоун','провал':'💩 Провал'}
 const table=kind==='review'?'reactions':'event_reactions',target=kind==='review'?'review_id':'event_id'
 async function load(){const {data,error}=await db.from(table).select('*').eq(target,id);if(error)E('Не удалось загрузить реакции');else S(data||[])}
 useEffect(()=>{void load()},[id,kind])
 async function choose(reaction:string){
 B(true);E('')
 const {data:{user}}=await db.auth.getUser()
 if(!user){E('Войдите в клуб');B(false);return}
 const own=items.find(x=>x.author===user.id)
 if(ownEvent&&!own){E('Нельзя поставить реакцию на своё событие');B(false);return}
 const result=own?.reaction===reaction?await db.from(table).delete().eq(target,id).eq('author',user.id):own?await db.from(table).update({reaction}).eq(target,id).eq('author',user.id):await db.from(table).insert({[target]:id,reaction})
 if(result.error)E('Не удалось сохранить реакцию');else await load()
 B(false);Q(false)
 }
 return <div className="reaction-box"><button type="button" onClick={()=>Q(!menu)} aria-expanded={menu}>☺ Реакции</button><div className="reaction-list">{options.filter(x=>items.some(y=>y.reaction===x)).map(x=><button disabled={busy} key={x} onClick={()=>choose(x)}>{labels[x]} · {items.filter(y=>y.reaction===x).length}</button>)}</div>{menu&&<div className="reaction-list">{options.map(x=><button disabled={busy||ownEvent} key={x} onClick={()=>choose(x)}>{labels[x]}</button>)}</div>}{error&&<p role="alert">{error}</p>}</div>
}
function EventCard({r,name,photo,avatar,open,openProduct,product,discuss,parent,count,thread,ownEvent}:{r:Item,name:string,photo?:string|null,avatar?:string,open:()=>void,openProduct:()=>void,product?:CatalogBeer,discuss:()=>void,parent?:Item,count:number,thread:boolean,ownEvent:boolean}){
 const [expanded,toggle]=state(false)
 const long=!!r.note&&(r.note.length>220||r.note.split('\n').length>5)
 const Icon={review:NotebookPen,comment:MessageCircle,rating:Star,checkin:Beer}[r.kind]
 return <article className={'review '+r.kind}>
 <div className="byline"><button onClick={open}><Avatar name={name} avatar={avatar} photo={photo}/><span>{name}</span></button>
 <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></div>
 {!thread&&<div className="action"><Icon size={16}/>{r.beer_type==='other'&&r.kind==='rating'?'Оценил напиток':r.beer_type==='other'&&r.kind==='checkin'?'Отметил напиток':actions[r.kind]}</div>}
 {r.beer&&<div className="beer-title"><button type="button" className="beer-title-link" onClick={openProduct} aria-label={'Открыть карточку '+r.beer}>{product&&<BeerThumb product={product}/>}<span><h2>{r.beer}</h2>{product&&(product.brewery||product.style)&&<small>{[product.brewery,product.style].filter(Boolean).join(' · ')}</small>}</span></button>{r.rating!=null&&<div className="score">{r.rating.toLocaleString('ru-RU')}<span> / 10</span></div>}</div>}{r.rating!=null&&ratingDescription(r.rating)&&<small style={{display:"block",marginBottom:8}}>{ratingDescription(r.rating)}</small>}
 {r.kind==='checkin'&&(r.consumed_volume_ml!=null||r.quantity!=null)&&<p className="checkin-amount">{r.quantity||1} × {r.consumed_volume_ml!=null?r.consumed_volume_ml+' мл':'объём не указан'}</p>}
 {r.kind==='review'&&<ReviewDetails r={r}/>}
 {r.note&&<p className={long&&!expanded&&!thread?'fold':''}>{r.note}</p>}
 {long&&!thread&&<button className="more" aria-expanded={expanded} onClick={()=>toggle(!expanded)}>{expanded?'Свернуть':'Читать целиком'}</button>}
 <Reactions id={r.id} kind={r.kind} ownEvent={ownEvent}/>
 <button className="discuss" onClick={discuss}><MessageCircle size={17}/>{count?'Комментарии · '+count:'Комментировать'}</button>
 {!thread&&parent&&<small>Ответ на событие участника</small>}
 </article>
}
async function allRows(table:string){
 const records:any[]=[]
 for(let start=0;;start+=500){
 const {data,error}=await db.from(table).select(table==='reviews'?'id,author,beer,note,rating,created_at,country,brewery,style,price,abv,volume_ml,expectation,has_photo,beer_type':'*').order('created_at',{ascending:false}).order('id').range(start,start+499)
 if(error)throw error
 records.push(...data)
 if(data.length<500)return records
 }
}
function PersonalExport({id}:{id:string}){
 const [busy,Busy]=state(false),[message,Message]=state('')
 async function rows(table:string,owner:string){const result:any[]=[];for(let offset=0;;offset+=250){const {data,error}=await db.from(table).select('*').eq(owner,id).order('id').range(offset,offset+249);if(error||!data)throw error||new Error();result.push(...data);if(data.length<250)return result}}
 async function download(){Busy(true);Message('');try{
 const [{data:profile,error},reviews,events,wishes,reactions,beers]=await Promise.all([db.from('members').select('id,nickname,avatar,avatar_photo').eq('id',id).single(),rows('reviews','author'),rows('club_events','author'),rows('beer_wishlist','owner'),rows('reactions','author'),rows('beer_catalog','created_by')]);if(error||!profile)throw error||new Error()
 const data={format:'charochka-personal-data',version:1,exported_at:new Date().toISOString(),profile,reviews,events,wishes,reactions,created_beers:beers}
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='charochka-data-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);Message('Файл подготовлен. Проверьте загрузки браузера.')
 }catch{Message('Не удалось подготовить файл. Проверьте подключение и повторите попытку.')}finally{Busy(false)}}
 return <div className="personal-export"><button type="button" disabled={busy} onClick={download}>{busy?'Готовим файл…':'Скачать мои данные'}</button><p>Обзоры, отметки, оценки, комментарии, фотографии и личный список сохранятся в JSON-файл.</p>{message&&<p role="status">{message}</p>}</div>
}
function ProfileSummary({rows}:{rows:Item[]}){
 const reviews=rows.filter(r=>r.kind==='review')
 const ratedMap=new Map<string,Item>()
 for(const r of rows)if((r.kind==='review'||r.kind==='rating')&&r.rating!=null&&r.beer){const key=beerKey(r.beer,r.beer_type),previous=ratedMap.get(key);if(!previous||Date.parse(r.created_at)>Date.parse(previous.created_at))ratedMap.set(key,r)}
 const rated=[...ratedMap.values()]
 const unique=new Map<string,Item>()
 rows.filter(r=>r.beer&&r.kind!=='comment').forEach(r=>{const name=r.beer!.trim();const key=name.toLocaleLowerCase('ru-RU')+'|'+(r.beer_type||'unknown');if(!unique.has(key))unique.set(key,r)})

 const mean=rated.length?(rated.reduce((a,r)=>a+Number(r.rating),0)/rated.length).toLocaleString('ru-RU',{maximumFractionDigits:1}):'—'
 return <div className="profile-summary"><div className="stats"><div><strong>{unique.size}</strong><span>Напитков</span></div><div><strong>{reviews.length}</strong><span>Обзоров</span></div><div><strong>{mean}</strong><span>Средняя оценка</span></div></div>

 <h2 className="activity-title">Активность</h2></div>
}
type BeerKind='other'|'alcoholic'|'nonalcoholic'|'unknown'
function beerScores(list:Item[]){
 const groups=new Map<string,Map<string,Item>>()
 for(const x of list){
  if(!x.beer||x.rating==null||!['review','rating'].includes(x.kind))continue
  const key=beerKey(x.beer,x.beer_type)
  if(!groups.has(key))groups.set(key,new Map())
  const people=groups.get(key)!,prev=people.get(x.author)
  if(!prev||Date.parse(x.created_at)>Date.parse(prev.created_at))people.set(x.author,x)
 }
 return new Map([...groups].map(([key,people])=>{
  const rows=[...people.values()]
  return [key,{people,name:rows[0].beer!,type:rows[0].beer_type||null,count:rows.length,average:rows.reduce((sum,x)=>sum+Number(x.rating),0)/rows.length}] as const
 }))
}
const scoreText=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:1})+' / 10'
function OtherList({list,catalog,openBeer}:{list:Item[],catalog:CatalogBeer[],openBeer:(name:string,type:string)=>void}){
 const names=new Map<string,string>()
 for(const x of list)if(x.beer&&x.beer_type==='other')names.set(beerKey(x.beer,'other'),x.beer)
 for(const p of catalog)if(p.beer_type==='other')names.set(beerKey(p.name,'other'),p.name)
 return <>{[...names.values()].sort((a,b)=>a.localeCompare(b,'ru')).map(name=><button className="rank-row" key={name} onClick={()=>openBeer(name,'other')}>{name}<ArrowRight size={16}/></button>)}{!names.size&&<p>Пока нет других напитков.</p>}</>
}
function DrinkType({value,change,initial}:{initial?:string,value:string,change:(v:string)=>void}){
 return <><div className="filters drink-types">{[['alcoholic','Алкогольное пиво'],['nonalcoholic','Б/А пиво'],['other','Другое']].map(([id,label])=><button key={id} type="button" aria-pressed={value===id} onClick={()=>change(id)}>{label}</button>)}</div>
 <input type="hidden" name="beer_type" value={value}/>
 {value==='other'&&<label>Тип напитка<input name="drink_type" defaultValue={initial} required pattern=".*\S.*" maxLength={60} placeholder="Например, лимонад"/></label>}</>
}
function Rankings({list,catalog,kind,setKind,openBeer}:{list:Item[],catalog:CatalogBeer[],kind:BeerKind,setKind:(k:BeerKind)=>void,openBeer:(name:string,type?:string|null)=>void}){
 const products=new Map(catalog.map(p=>[beerKey(p.name,p.beer_type),p]))
 const beers=[...beerScores(list).values()].filter(x=>(x.type||'unknown')===kind).sort((a,b)=>b.average-a.average||b.count-a.count||a.name.localeCompare(b.name,'ru'))
 return <section className="rankings">
 <h2>{kind==='other'?'Другие напитки':'Лучшее пиво'}</h2><div className="filters rank-types">{([['alcoholic','Алкогольное'],['nonalcoholic','Безалкогольное'],['other','Другое']] as const).map(([k,label])=><button key={k} aria-pressed={kind===k} onClick={()=>setKind(k)}>{label}</button>)}</div>{kind==='other'?<OtherList list={list} catalog={catalog} openBeer={openBeer}/>:<><p>Средняя оценка клуба. Учитывается последняя оценка каждого участника для каждого названия.</p>
 {beers.map((b,i)=>{const key=beerKey(b.name,b.type),p=products.get(key)
 return <button className="rank-row beer-row" key={key} onClick={()=>openBeer(b.name,b.type)}><span className="rank-number">{i+1}</span><BeerThumb product={p}/><span className="rank-main"><b>{p?.name||b.name}</b><small>{[p?.brewery,p?.style,'Оценок: '+b.count].filter(Boolean).join(' · ')}</small></span><strong>{scoreText(b.average)}</strong></button>})}
 {!beers.length&&<p className="rank-empty">Пока нет оценок. Добавьте первую!</p>}</>}
 </section>
}
function Recommendations({list,id,openBeer,loading,failed,catalog,catalogError}:{list:Item[],id:string,openBeer:(name:string,type?:string|null)=>void,loading:boolean,failed:boolean,catalog:CatalogBeer[],catalogError:boolean}){
 list=list.filter(x=>x.beer_type!=='other')
 catalog=catalog.filter(p=>p.beer_type!=='other')
 const own=new Map<string,Set<string>>()
 for(const x of list)if(x.author===id&&x.beer&&x.kind!=='comment'){const name=x.beer.trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('ru-RU');if(!own.has(name))own.set(name,new Set());own.get(name)!.add(x.beer_type||'')}
 const latest=new Map<string,Item>()
 for(const x of list)if(x.author!==id&&(x.kind==='rating'||x.kind==='review')&&x.beer&&x.rating!=null){const key=x.author+'|'+beerKey(x.beer,x.beer_type),prev=latest.get(key);if(!prev||Date.parse(x.created_at)>Date.parse(prev.created_at))latest.set(key,x)}
 const groups=new Map<string,{name:string,type:string|null,ratings:number[]}>()
 for(const x of latest.values()){const name=x.beer!.trim().replace(/\s+/g,' ').normalize('NFC'),norm=name.toLocaleLowerCase('ru-RU'),type=x.beer_type||null,types=own.get(norm);if(types&&(types.has(type||'')||types.has('')||!type))continue;const key=beerKey(name,type);if(!groups.has(key))groups.set(key,{name,type,ratings:[]});groups.get(key)!.ratings.push(Number(x.rating))}
 const styleIndex=new Map<string,Map<string,string>>(),candidates=new Map<string,{name:string,type:string|null}>(),myLatest=new Map<string,Item>()
 function record(name:string,type:string|null|undefined,style:string|null|undefined){const key=beerKey(name,type),label=name.trim().replace(/\s+/g,' ').normalize('NFC');if(!candidates.has(key))candidates.set(key,{name:label,type:type||null});if(style?.trim()){const value=style.trim().replace(/\s+/g,' ').normalize('NFC'),norm=value.toLocaleLowerCase('ru-RU');if(!styleIndex.has(key))styleIndex.set(key,new Map());styleIndex.get(key)!.set(norm,value)}}
 for(const p of catalog)record(p.name,p.beer_type,p.style)
 for(const x of list)if(x.kind==='review'&&x.beer)record(x.beer,x.beer_type,x.style)
 for(const x of list)if(x.author===id&&(x.kind==='review'||x.kind==='rating')&&x.beer&&x.rating!=null){const key=beerKey(x.beer,x.beer_type),prev=myLatest.get(key);if(!prev||Date.parse(x.created_at)>Date.parse(prev.created_at))myLatest.set(key,x)}
 const preferred=new Set<string>()
 for(const [key,x] of myLatest){const st=styleIndex.get(key);if(Number(x.rating)>=7&&st?.size===1)preferred.add([...st.keys()][0]+'|'+(x.beer_type||''))}
 const similar=[...candidates.entries()].flatMap(([key,x])=>{const norm=x.name.toLocaleLowerCase('ru-RU'),types=own.get(norm),st=styleIndex.get(key);if(types&&(types.has(x.type||'')||types.has('')||!x.type)||st?.size!==1)return [];const [styleKey,styleName]=[...st.entries()][0];return preferred.has(styleKey+'|'+(x.type||''))?[{...x,style:styleName}]:[]}).sort((a,b)=>a.name.localeCompare(b.name,'ru')).slice(0,30)
 const items=[...groups.values()].map(x=>({...x,average:x.ratings.reduce((a,b)=>a+b,0)/x.ratings.length})).filter(x=>x.average>=7).sort((a,b)=>b.average-a.average||b.ratings.length-a.ratings.length||a.name.localeCompare(b.name,'ru')).slice(0,30)
 return <section className="recommendations"><h2>Друзья рекомендуют</h2><p>Напитки со средней оценкой других участников от 7 из 10. Учитывается последняя оценка каждого участника. Ваши отмеченные и оценённые напитки сюда не попадают.</p>{loading&&!list.length?<p>Загружаем рекомендации…</p>:failed&&!list.length?<p>Не удалось загрузить рекомендации. Обновите ленту.</p>:items.length?items.map(x=><button className="rank-row" key={beerKey(x.name,x.type)} onClick={()=>openBeer(x.name,x.type)}><span>🍺</span><div className="rank-main"><b>{x.name}</b><small>{x.type==='nonalcoholic'?'Б/А':x.type==='other'?'Другое':x.type==='alcoholic'?'Алкогольное':'Тип не указан'} · Оценок: {x.ratings.length}</small></div><strong>{x.average.toLocaleString('ru-RU',{maximumFractionDigits:1})} / 10</strong></button>):<p className="rank-empty">Рекомендаций пока нет. Они появятся, когда участники оценят другие напитки.</p>}<h2>Похоже на понравившееся</h2><p>Пиво того же стиля и типа, что вы оценили на 7 из 10 или выше. Подборка основана на совпадении стиля.{catalogError?' Каталог недоступен, учтены только данные обзоров.':''}</p>{!preferred.size?<p className="rank-empty">Оцените пиво с указанным стилем, чтобы увидеть подборку.</p>:similar.length?similar.map(x=><button className="rank-row" key={beerKey(x.name,x.type)} onClick={()=>openBeer(x.name,x.type)}><span>🍺</span><div className="rank-main"><b>{x.name}</b><small>{x.style} · {x.type==='nonalcoholic'?'Б/А':x.type==='other'?'Другое':x.type==='alcoholic'?'Алкогольное':'Тип не указан'}</small></div><ArrowRight size={18}/></button>):<p className="rank-empty">Пока нет других напитков с такими стилями.</p>}</section>
}
async function autoPhoto(p:CatalogBeer){
 if(photos[p.id])return photos[p.id]
 if(!p.barcode||!/^\d{8,14}$/.test(p.barcode))return ''
 try{const res=await fetch('https://world.openfoodfacts.org/api/v2/product/'+p.barcode+'.json?fields=image_front_small_url',{referrerPolicy:'no-referrer'})
 const url=(await res.json()).product?.image_front_small_url
 return typeof url==='string'&&url.startsWith('https://images.openfoodfacts.org/')?url:''}catch{return ''}
}
function BeerThumb({product}:{product?:CatalogBeer}){
 const [src,Src]=state(''),box=React.useRef<HTMLSpanElement>(null)
 useEffect(()=>{Src('');if(!product||!box.current)return;let active=true;const load=()=>db.from('beer_catalog').select('photo').eq('id',product.id).maybeSingle().then(({data})=>{if(active&&data?.photo?.startsWith('data:image/jpeg;base64,/9j/'))Src(data.photo);else if(active)void autoPhoto(product).then(u=>{if(active)Src(u)})});if(!('IntersectionObserver' in window)){void load();return ()=>{active=false}}const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){observer.disconnect();void load()}},{rootMargin:'120px'});observer.observe(box.current);return ()=>{active=false;observer.disconnect()}},[product?.id])
 return <span className="beer-thumb" ref={box} aria-hidden>{src?<img src={src} alt="" referrerPolicy="no-referrer" onError={()=>Src('')} loading="lazy"/>:'🍺'}</span>
}
function CreateBeerCard({initialName,initialType,catalog,list,onCancel,onCreated,onChooseExisting}:{initialName:string,initialType:string,catalog:CatalogBeer[],list:Item[],onCancel:()=>void,onCreated:(product:CatalogBeer)=>void,onChooseExisting:(name:string,type:string|null)=>void}){
 const [name,Name]=state(initialName),[type,Type]=state(initialType||"alcoholic"),[photo,Photo]=state(''),[reading,Reading]=state(false),[busy,Busy]=state(false),[error,SetError]=state('')
 const norm=name.trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('ru-RU')
 const duplicates=new Map<string,{name:string,type:string|null}>()
 for(const p of catalog){const n=p.name.trim().replace(/\s+/g,' ').normalize('NFC');if(norm.length>=2&&n.toLocaleLowerCase('ru-RU').includes(norm))duplicates.set(beerKey(n,p.beer_type),{name:n,type:p.beer_type})}
 for(const x of list)if(x.beer&&x.kind!=='comment'){const n=x.beer.trim().replace(/\s+/g,' ').normalize('NFC'),key=beerKey(n,x.beer_type);if(norm.length>=2&&n.toLocaleLowerCase('ru-RU').includes(norm)&&!duplicates.has(key))duplicates.set(key,{name:n,type:x.beer_type||null})}
 async function photoFile(e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';if(!file)return;Reading(true);SetError('');try{Photo(await compressPhoto(file))}catch{SetError('Не удалось обработать фото. Попробуйте другое изображение.')}finally{Reading(false)}}
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget),clean=name.trim().replace(/\s+/g,' ').normalize('NFC');if(!clean){SetError('Введите название напитка.');return}const value=(k:string)=>String(f.get(k)||'').trim()||null,abv=value('abv');Busy(true);SetError('');try{const {data,error}=await db.from('beer_catalog').insert({name:clean,beer_type:type||null,brewery:value('brewery'),country:value('country'),style:type==="other"?value("drink_type"):value("style"),abv:abv?Number(abv):null,barcode:value('barcode'),photo:photo||null}).select('id,name,beer_type,brewery,country,style,abv,barcode,created_at,updated_at,created_by').single();if(error||!data)throw error||Error();onCreated(data)}catch{SetError('Не удалось создать карточку. Проверьте подключение и штрихкод.')}finally{Busy(false)}}
 return <section className="create-beer"><button type="button" onClick={onCancel} disabled={busy}>← Вернуться к записи</button><h2>Новая карточка напитка</h2><p>Название обязательно. Остальные данные можно заполнить сейчас или позже. Карточка появится в общем списке клуба.</p><form className="composer" onSubmit={submit}><DrinkType value={type} change={Type}/><label>Фото<div className="upload"><label className="pick"><Camera size={18}/>{reading?'Обрабатываем…':photo?'Заменить фото':'Добавить фото'}<input type="file" accept="image/*" disabled={reading||busy} onChange={photoFile}/></label></div></label>{photo&&<div className="new-photo"><img src={photo} alt="Фото пива"/><button type="button" onClick={()=>Photo('')}>Удалить фото</button></div>}<label>Название напитка<input required value={name} onChange={e=>Name(e.target.value)} maxLength={90} placeholder="Например, Жигулёвское"/></label>{duplicates.size>0&&<div className="beer-suggestions"><p>Похожие напитки уже есть в клубе. Возможно, нужный уже добавлен:</p>{[...duplicates.values()].slice(0,5).map(x=><button type="button" key={beerKey(x.name,x.type)} onClick={()=>onChooseExisting(x.name,x.type)}>{x.name}<small>{x.type==='other'?'Другое':x.type==='alcoholic'?'Алкогольное':x.type==='nonalcoholic'?'Б/А':'Тип не указан'}</small></button>)}</div>}{type!=="other"&&<label>Сорт<input name="style" maxLength={60} placeholder="Например, лагер, IPA"/></label>}<label>Крепкость, %<input name="abv" type="number" min="0" max="100" step="0.01" placeholder="Например, 5"/></label><label>Производитель<input name="brewery" maxLength={90}/></label><label>Страна производства<input name="country" maxLength={60}/></label><details className="optional-beer-fields"><summary>Дополнительные сведения</summary><label>Штрихкод<input name="barcode" inputMode="numeric" pattern="[0-9]{8,14}"/></label></details>{error&&<p role="alert">{error}</p>}<button className="cta" disabled={busy||reading}>{reading?'Обрабатываем фото…':busy?'Сохраняем…':'Создать карточку и продолжить'}</button></form></section>
}
function Catalog({category,Category,list,members,select,catalog,refresh,query,Q,recent,Recent}:{category:string,Category:(v:string)=>void,query:string,Q:(v:string)=>void,recent:boolean,Recent:(v:boolean)=>void,list:Item[],members:Member[],select:(key:string,type?:string|null)=>void,catalog:CatalogBeer[],refresh:()=>Promise<void>}){
 const [newType,NewType]=state(category)
 const [expanded,Expand]=state(false),[limit,Limit]=state(24)
 const empty={country:'',style:'',brewery:'',min:'',max:'',rating:''}
 const [filters,Filters]=state(empty)
 const count=Object.values(filters).filter(Boolean).length
 const reset=()=>{Filters(empty);Limit(24)}
 const options=(key:'country'|'style'|'brewery')=>Array.from(new Set(catalog.filter(p=>p.beer_type===category).map(p=>p[key]).filter((v):v is string=>!!v))).sort((a,b)=>a.localeCompare(b,'ru'))
 const change=(key:keyof typeof empty,v:string)=>{Filters({...filters,[key]:v});Expand(true);Limit(24)}
 const [adding,A]=state(false),[error,E]=state(''),[saving,B]=state(false),[photo,Photo]=state(''),[reading,Reading]=state(false),[newName,NewName]=state('')
 async function photoFile(e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;Reading(true);E('');try{Photo(await compressPhoto(file))}catch{E('Не удалось обработать фото. Выберите другое изображение.')}finally{Reading(false);e.target.value=''}}
 async function createBeer(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim();const get=(k:string)=>String(f.get(k)||'').trim()||null;const abv=get('abv');if(!name)return;B(true);E('');const {error}=await db.from('beer_catalog').insert({name,brewery:get('brewery'),country:get('country'),style:newType==='other'?get('drink_type'):get('style'),abv:abv?Number(abv.replace(',','.')):null,beer_type:get('beer_type'),barcode:get('barcode'),photo:photo||null});if(error)E('Не удалось сохранить. Проверьте данные и уникальность штрихкода.');else{await refresh();Category(newType);A(false);Photo('');NewName('')}B(false)}
 const groups=new Map<string,{name:string,count:number,type:string|null,added?:string}>()
 for(const r of list){if(!r.beer||r.kind==='comment')continue
 const name=r.beer.trim().replace(/\s+/g,' '),key=beerKey(name,r.beer_type)
 if(!groups.has(key))groups.set(key,{name,count:0,type:r.beer_type||null})
 groups.get(key)!.count++
 }
 for(const item of catalog){const key=beerKey(item.name,item.beer_type);groups.set(key,{name:item.name,type:item.beer_type,added:item.created_at,count:groups.get(key)?.count||0})}
 const products=new Map(catalog.map(p=>[beerKey(p.name,p.beer_type),p])),scores=beerScores(list)
 const candidate=newName.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')
 const matches=candidate.length>=2?[...groups.values()].filter(x=>x.name.toLocaleLowerCase('ru-RU').includes(candidate)).slice(0,5):[]
 const beers=[...groups.entries()].filter(([key,v])=>{
 const p=products.get(key)
 return (!filters.country||p?.country===filters.country)&&(!filters.brewery||p?.brewery===filters.brewery)&&(!filters.style||p?.style===filters.style)&&(!filters.min||(p?.abv!=null&&p.abv>=Number(filters.min)))&&(!filters.max||(p?.abv!=null&&p.abv<=Number(filters.max)))&&(!filters.rating||(scores.get(key)?.average??-1)>=Number(filters.rating))&&(v.type||"alcoholic")===category&&(!recent||!!v.added)&&[v.name,p?.brewery,p?.style,p?.country].join(' ').toLocaleLowerCase('ru-RU').includes(query.trim().toLocaleLowerCase('ru-RU'))
 }).sort((a,b)=>recent?Date.parse(b[1].added!)-Date.parse(a[1].added!):a[1].name.localeCompare(b[1].name,'ru'))
 return <section><div className="filters drink-types">{[["alcoholic","Пиво"],["nonalcoholic","Б/А пиво"],["other","Другое"]].map(([id,label])=><button key={id} aria-pressed={category===id} onClick={()=>{Category(id);NewType(id);A(false);reset();Expand(true)}}>{label}</button>)}</div><label>Поиск напитка<input value={query} onChange={e=>{Q(e.target.value);Expand(true);Limit(24)}} placeholder="Название, пивоварня, стиль, страна"/></label>
 <details className="optional-beer-fields catalog-options"><summary>Фильтры {count?'· '+count:''}</summary>
 {([['country','Страна'],['style',category==='other'?'Тип напитка':'Стиль'],['brewery','Производитель']] as const).map(([key,label])=>{const values=options(key);return values.length?<label key={key}>{label}<select value={filters[key]} onChange={e=>change(key,e.target.value)}><option value="">Все</option>{values.map(v=><option key={v}>{v}</option>)}</select></label>:null})}
 {category!=='other'&&<div className="catalog-range">{([['min','Крепость от, %'],['max','До, %'],['rating','Оценка от']] as const).map(([k,label])=><label key={k}>{label}<input type="number" min="0" max={k==='rating'?10:100} step="0.1" inputMode="decimal" value={filters[k]} onChange={e=>change(k,e.target.value)}/></label>)}</div>}
 {filters.min&&filters.max&&+filters.min>+filters.max&&<p role="alert">Минимальная крепость выше максимальной</p>}
 <button type="button" onClick={()=>{reset();Q('');Recent(false);Expand(true)}}>Сбросить всё</button></details>
 <div className="filters"><button type="button" aria-pressed={recent} onClick={()=>{Recent(!recent);Expand(true);Limit(24)}}>Недавно добавленные</button></div><button type="button" onClick={()=>A(!adding)}>{adding?'Закрыть':'＋ Добавить напиток в каталог'}</button>{adding&&<form className="composer" onSubmit={createBeer}><DrinkType value={newType} change={NewType}/><label>Фото<div className="upload"><label className="pick"><Camera size={18}/>{reading?'Обрабатываем…':photo?'Заменить фото':'Добавить фото'}<input type="file" accept="image/*" onChange={photoFile}/></label></div></label>{photo&&<div className="new-photo"><img src={photo} alt="Фото пива"/><button type="button" onClick={()=>Photo('')}>Удалить фото</button></div>}<label>Название пива<input name="name" required maxLength={90} value={newName} onChange={e=>NewName(e.target.value)}/></label>{matches.length>0&&<div className="beer-suggestions"><p>Похожие напитки уже есть в клубе:</p>{matches.map(x=><button type="button" key={x.name+'|'+x.type} onClick={()=>select(x.name,x.type)}>{x.name}<small>{x.type==='other'?'Другое':x.type==='alcoholic'?'Алкогольное':x.type==='nonalcoholic'?'Б/А':'Тип не указан'}</small></button>)}</div>}{newType!=="other"&&<label>Сорт<input name="style" maxLength={60} placeholder="Например, лагер, IPA"/></label>}<label>Крепкость, %<input name="abv" type="number" min="0" max="100" step="0.01"/></label><label>Производитель<input name="brewery" maxLength={90}/></label><label>Страна производства<input name="country" maxLength={60}/></label><details className="optional-beer-fields"><summary>Дополнительные сведения</summary><label>Штрихкод<input name="barcode" pattern="[0-9]{8,14}" inputMode="numeric"/></label></details>{error&&<p role="alert">{error}</p>}<button className="cta" disabled={saving||reading}>{reading?'Обрабатываем фото…':'Добавить в каталог'}</button></form>}
 <button type="button" className="rank-row" aria-expanded={expanded} onClick={()=>Expand(!expanded)}><b>{query||count?'Найдено':'Все напитки'} · {beers.length}</b><span>{expanded?'−':'+'}</span></button>
 {expanded&&beers.slice(0,limit).map(([key,b])=>{const p=products.get(key),score=scores.get(key)
 return <button className="rank-row beer-row" key={key} onClick={()=>select(b.name,b.type)}><BeerThumb product={p}/><span className="rank-main"><b>{b.name}</b><small>{[p?.brewery,p?.style,b.type==='other'?'Другое':b.type==='nonalcoholic'?'Б/А':b.type==='alcoholic'?'Алкогольное':'Тип не указан'].filter(Boolean).join(' · ')}</small><small>Записей: {b.count}{recent&&b.added?' · '+new Date(b.added).toLocaleDateString('ru-RU'):''}</small></span>{score?<strong>{scoreText(score.average)}<small>Оценок: {score.count}</small></strong>:<ArrowRight size={18}/>}</button>})}
 {expanded&&beers.length>limit&&<button type="button" className="rank-row" onClick={()=>Limit(limit+24)}>Показать ещё · осталось {beers.length-limit}</button>}
 {expanded&&!beers.length&&<p className="rank-empty">{query||count?'Ничего не найдено':'Пока нет напитков'}</p>}</section>
}
function CatalogPhoto({product}:{product:CatalogBeer}){
 const [photo,Photo]=state(''),[status,Status]=state<'loading'|'ready'|'missing'|'error'>('loading'),[attempt,Attempt]=state(0)
 useEffect(()=>{let active=true;Status('loading');db.from('beer_catalog').select('photo').eq('id',product.id).maybeSingle().then(({data,error})=>{if(!active)return;const value=data?.photo;if(error)Status('error');else if(value?.startsWith('data:image/jpeg;base64,/9j/')){Photo(value);Status('ready')}else void autoPhoto(product).then(url=>{if(active){Photo(url);Status(url?'ready':'missing')}})});return ()=>{active=false}},[product.id,product.barcode,attempt])
 return <div className="beer-hero-photo">{status==='ready'?<img referrerPolicy="no-referrer" src={photo} alt={'Фото: '+product.name} onError={()=>Status('error')}/>:status==='loading'?<span>Загружаем фото…</span>:status==='error'?<button type="button" onClick={()=>Attempt(attempt+1)}>Фото не загрузилось · Повторить</button>:<span>Фото не добавлено</span>}</div>
}
function BeerDetail({name,beerType,list,members,card,back,add,catalog,userId,refresh,wish,wishBusy,wishError,toggleWish,backLabel}:{name:string,beerType:string|null,list:Item[],members:Member[],card:(r:Item)=>React.ReactNode,back:()=>void,add:(kind:'checkin'|'rating'|'review',item:Item)=>void,catalog:CatalogBeer[],userId:string,refresh:()=>Promise<void>,wish:boolean,wishBusy:boolean,wishError:string,toggleWish:(name:string,type:string|null)=>void,backLabel:string}){
 const [tab,T]=state(0),[editing,Edit]=state(false),[error,E]=state(''),[busy,Busy]=state(false),[history,History]=state<any[]|null>(null),[cardPhoto,CardPhoto]=state<string|null|undefined>(undefined),[photoBusy,PhotoBusy]=state(false)
 const key=beerKey(name,beerType)
 const items=list.filter(r=>r.beer&&beerKey(r.beer,r.beer_type)===key&&r.kind!=='comment')
 const product=catalog.find(x=>beerKey(x.name,x.beer_type)===key)
 async function showHistory(){if(!product)return;const {data,error}=await db.from('beer_catalog_history').select('id,changed_at,old_values,new_values').eq('beer_id',product.id).order('changed_at',{ascending:false}).limit(20);if(error)E('Не удалось загрузить историю изменений.');else History(data||[])}
 async function editCardPhoto(e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';if(!file)return;PhotoBusy(true);E('');try{CardPhoto(await compressPhoto(file))}catch{E('Не удалось обработать фото. Выберите другое изображение.')}finally{PhotoBusy(false)}}
 async function updateProduct(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!product)return;const f=new FormData(e.currentTarget);const get=(k:string)=>String(f.get(k)||'').trim()||null;Busy(true);E('');try{const patch:Record<string,unknown>={brewery:get('brewery'),country:get('country'),style:get('style'),abv:get('abv')?Number(get('abv')):null,barcode:get('barcode')};if(cardPhoto!==undefined)patch.photo=cardPhoto;const {data,error}=await db.from('beer_catalog').update(patch).eq('id',product.id).eq('updated_at',product.updated_at).select('id');if(error||!data?.length)throw error||Error();await refresh();back()}catch{E('Не удалось сохранить. Возможно, карточка уже изменилась. Откройте её заново.')}finally{Busy(false)}}
 const fallback={style:product?.style,beer:product?.name||name,beer_type:beerType} as Item
 const review=items.find(x=>x.kind==='review')
 const score=beerScores(items).get(key),last=score?.people||new Map<string,Item>()
 const heroTitle=product?.name||items[0]?.beer||name
 const heroFacts=[[beerType==='other'?'Тип напитка':'Сорт',product?.style||review?.style||items[0]?.drink_type||'Не указан'],['Крепкость',product?.abv!=null?product.abv.toLocaleString('ru-RU')+'%':review?.abv!=null?review.abv.toLocaleString('ru-RU')+'%':'Не указана'],['Производитель',product?.brewery||review?.brewery||'Не указан'],['Страна производства',product?.country||review?.country||'Не указана']]
 return <section><button className="my-5" onClick={back}>← {backLabel}</button><article className="beer-hero">{product&&<CatalogPhoto product={product}/>}<h1>{heroTitle}</h1><p className="beer-average">{score?<><strong>{scoreText(score.average)}</strong> · Оценок: {score.count}</>:"Пока нет оценок"}</p>{beerType&&<p>{beerType==='other'?'Другое':beerType==='nonalcoholic'?'Безалкогольное':'Алкогольное'}</p>}<dl className="beer-hero-facts">{heroFacts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></article>
 {product?.created_by===userId&&<button type="button" onClick={()=>Edit(!editing)}>{editing?'Закрыть редактирование':'Редактировать карточку'}</button>}{editing&&product&&<form className="composer" onSubmit={updateProduct}><p>Название и тип сохранены для связи с записями клуба. Остальные сведения необязательны.</p><label>Фото<div className="upload"><label className="pick"><Camera size={18}/>{photoBusy?'Обрабатываем…':'Добавить или заменить фото'}<input type="file" accept="image/*" disabled={busy||photoBusy} onChange={editCardPhoto}/></label></div></label><div className="fields"><label>{beerType==="other"?"Тип напитка":"Сорт"}<input required={beerType==="other"} name="style" maxLength={60} defaultValue={product.style||''}/></label><label>Крепкость, %<input name="abv" type="number" min="0" max="100" step="0.01" defaultValue={product.abv??''}/></label><label>Производитель<input name="brewery" maxLength={90} defaultValue={product.brewery||''}/></label><label>Страна производства<input name="country" maxLength={60} defaultValue={product.country||''}/></label></div><details className="optional-beer-fields"><summary>Дополнительные сведения</summary><label>Штрихкод<input name="barcode" pattern="[0-9]{8,14}" defaultValue={product.barcode||''}/></label></details><div className="upload"><button type="button" onClick={()=>CardPhoto(null)}>Удалить фото</button>{cardPhoto!==undefined&&<button type="button" onClick={()=>CardPhoto(undefined)}>Отменить изменение</button>}<p>{cardPhoto===null?'Фото будет удалено после сохранения.':cardPhoto?'Новое фото будет сохранено.':'Фото останется без изменений.'}</p></div>{error&&<p role="alert">{error}</p>}<button className="cta" disabled={busy||photoBusy}>Сохранить изменения</button></form>}
 <div className="beer-actions"><button onClick={()=>add('checkin',items[0]||fallback)}>{beerType==='other'?'Отметить напиток':'🍺 Бахнул пивка'}</button><button onClick={()=>add('rating',items[0]||fallback)}>⭐ Оценить</button><button onClick={()=>add('review',items[0]||fallback)}>✍️ Написать обзор</button></div>
 <button type="button" className="wish-toggle" disabled={wishBusy} aria-pressed={wish} onClick={()=>toggleWish(items[0]?.beer||product?.name||name,beerType)}>{wish?'✓ В списке «Хочу попробовать»':'♡ Хочу попробовать'}</button>{wishError&&<p role="status">{wishError}</p>}
 <div className="filters beer-tabs">{['Описание','Оценки','Обзоры'].map((x,i)=><button key={x} aria-pressed={tab===i} onClick={()=>T(i)}>{x}</button>)}</div>
 {tab===0&&<div className="card">{product&&<><button type="button" onClick={showHistory}>История изменений</button>{history&&(!history.length?<p>Изменений пока нет.</p>:history.map(h=><div key={h.id}><small>{new Date(h.changed_at).toLocaleString('ru-RU')}</small>{Object.entries({name:'Название',brewery:'Производитель',country:'Страна производства',style:'Сорт',abv:'Крепкость',beer_type:'Тип',barcode:'Штрихкод'}).filter(([key])=>h.old_values[key]!==h.new_values[key]).map(([key,label])=><p key={key}>{label}: {h.old_values[key]??'не указано'} → {h.new_values[key]??'не указано'}</p>)}</div>))}</>}{product?.barcode&&<p>Штрихкод: {product.barcode}</p>}{review&&!product&&<ReviewDetails r={review}/>}</div>}
 {tab===1&&<>{[...last.values()].map(x=><div className="rank-row" key={x.author}><div className="rank-main"><b>{members.find(m=>m.id===x.author)?.nickname||'Участник'}</b></div><strong>{scoreText(Number(x.rating))}</strong></div>)}{!last.size&&<p>Пока нет оценок.</p>}</>}
 {tab===2&&<>{items.filter(x=>x.kind==='review').map(card)}{!items.some(x=>x.kind==='review')&&<p>Пока нет обзоров.</p>}</>}
 </section>
}
function localDateTime(d:Date){const pad=(n:number)=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
function Statistics({list,members,id,catalog,catalogError}:{list:Item[],members:Member[],id:string,catalog:CatalogBeer[],catalogError:boolean}){
 const [menu,Menu]=state(false)
 const [period,P]=state<'day'|'week'|'month'|'year'|'custom'>('week'),[type,T]=state<'all'|'alcoholic'|'nonalcoholic'>('all'),[scope,S]=state(id),[offset,O]=state(0),[from,F]=state(''),[to,U]=state('')
 const range=periodRange(period,offset,from,to)
 const periodItems=list.filter(x=>x.beer_type!=='other'&&x.author===scope&&(type==='all'||x.beer_type===type)).filter(x=>includesDate(range,x.kind==='checkin'?(x.consumed_at||x.created_at):x.created_at))
 const scored=periodItems.filter(x=>(x.kind==='rating'||x.kind==='review')&&x.rating!=null)
 const latestScores=new Map<string,Item>()
 for(const x of scored)if(x.beer){const key=x.author+'|'+beerKey(x.beer,x.beer_type),previous=latestScores.get(key);if(!previous||Date.parse(x.created_at)>Date.parse(previous.created_at))latestScores.set(key,x)}
 const average=latestScores.size?[...latestScores.values()].reduce((sum,x)=>sum+Number(x.rating),0)/latestScores.size:null
 const uniqueBeers=new Set(periodItems.filter(x=>x.kind!=='comment'&&x.beer).map(x=>beerKey(x.beer!,x.beer_type)))
 const logs=periodItems.filter(x=>x.kind==='checkin')
 const chart=consumptionChart(period,range,logs),chartMax=Math.max(1,...(chart?.buckets.map(x=>x.value)||[]))
 const portions=logs.reduce((sum,x)=>sum+(x.quantity??1),0)
 const known=logs.filter(x=>x.consumed_volume_ml!=null)
 const amount=known.reduce((sum,x)=>sum+Number(x.consumed_volume_ml)*(x.quantity??1),0)
 const absent=logs.length-known.length
 const unique=new Set(logs.filter(x=>x.beer).map(x=>x.beer!.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')))
 const drinks=new Map<string,{name:string,portions:number,ml:number,unknown:number}>()
 for(const x of logs){const name=x.beer||'Без названия',key=name.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');if(!drinks.has(key))drinks.set(key,{name,portions:0,ml:0,unknown:0});const v=drinks.get(key)!;v.portions+=x.quantity??1;if(x.consumed_volume_ml!=null)v.ml+=Number(x.consumed_volume_ml)*(x.quantity??1);else v.unknown++}
 const styleIndex=new Map<string,Map<string,string>>()
 function rememberStyle(name:string,type:string|null|undefined,style:string|null|undefined){if(!style?.trim())return;const key=beerKey(name,type),label=style.trim().replace(/\s+/g,' '),norm=label.normalize('NFC').toLocaleLowerCase('ru-RU');if(!styleIndex.has(key))styleIndex.set(key,new Map());if(!styleIndex.get(key)!.has(norm))styleIndex.get(key)!.set(norm,label)}
 for(const x of catalog)rememberStyle(x.name,x.beer_type,x.style)
 for(const x of list)if(x.kind==='review'&&x.beer)rememberStyle(x.beer,x.beer_type,x.style)
 const styles=new Map<string,{name:string,portions:number,ml:number,unknownVolume:number}>()
 for(const x of logs){const options=x.beer?styleIndex.get(beerKey(x.beer,x.beer_type)):undefined;const label=options?.size===1?[...options.values()][0]:'Не указан или есть расхождения',key=options?.size===1?label.normalize('NFC').toLocaleLowerCase('ru-RU'):'__unknown__';if(!styles.has(key))styles.set(key,{name:label,portions:0,ml:0,unknownVolume:0});const row=styles.get(key)!;row.portions+=x.quantity??1;if(x.consumed_volume_ml!=null)row.ml+=Number(x.consumed_volume_ml)*(x.quantity??1);else row.unknownVolume++}
 const preferences=new Map<string,{name:string,count:number,total:number}>()
 for(const x of latestScores.values()){const options=x.beer?styleIndex.get(beerKey(x.beer,x.beer_type)):undefined;if(options?.size!==1)continue;const name=[...options.values()][0],key=name.normalize('NFC').toLocaleLowerCase('ru-RU');if(!preferences.has(key))preferences.set(key,{name,count:0,total:0});const group=preferences.get(key)!;group.count++;group.total+=Number(x.rating)}
 const litres=(n:number)=>(n/1000).toLocaleString('ru-RU',{maximumFractionDigits:2})+' л'
 const dateText=(d:Date)=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})+' '+d.getFullYear()+'\u00a0года'
 const lastDay=range.end?new Date(range.end):null;if(lastDay)lastDay.setDate(lastDay.getDate()-1)
 const dateLabel=!range.valid?'Некорректный период':range.start&&lastDay?dateText(range.start)+' — '+dateText(lastDay):range.start?'С '+dateText(range.start):lastDay?'До '+dateText(lastDay):'За всё время'
 return <section className="statistics">
 <div className="filters stat-filters period-filters" role="group" aria-label="Период">{([['day','День'],['week','Неделя'],['month','Месяц'],['year','Год'],['custom','Период']] as const).map(([key,label])=><button key={key} aria-pressed={period===key} onClick={()=>{P(key);O(0)}}>{label}</button>)}</div>
 {period==='custom'?<div className="fields"><label>С<input type="date" value={from} onChange={e=>F(e.target.value)}/></label><label>По<input type="date" min={from||undefined} value={to} onChange={e=>U(e.target.value)}/></label></div>:<div className="filters"><button onClick={()=>O(offset-1)} aria-label="Предыдущий период">←</button><button onClick={()=>O(0)}>Текущий период</button><button onClick={()=>O(offset+1)} aria-label="Следующий период">→</button></div>}
 <div className="stat-member member-menu" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))Menu(false)}} onKeyDown={e=>{if(e.key==='Escape')Menu(false)}}>
 Участник <button aria-expanded={menu} onClick={()=>Menu(!menu)}>{members.find(m=>m.id===scope)?.nickname}<ChevronDown size={16}/></button>
 {menu&&<div className="event-filter-menu">{[...members].sort((a,b)=>a.nickname.localeCompare(b.nickname,'ru')).map(m=><button key={m.id} aria-pressed={m.id===scope} onClick={()=>{S(m.id);Menu(false)}}>{m.nickname}</button>)}</div>}</div>
 <div className="filters stat-filters" role="group" aria-label="Тип пива">{([['all','Всё'],['alcoholic','Алкогольное'],['nonalcoholic','Б/А']] as const).map(([key,label])=><button key={key} aria-pressed={type===key} onClick={()=>T(key)}>{label}</button>)}</div>
 <p className="statistics-date">{dateLabel}{period==='week'&&<span>Понедельник — воскресенье</span>}</p>
 {chart?<section className="consumption-chart" aria-label="График отмеченных порций"><div className="chart-heading"><h2>Порции по времени</h2><strong>{portions}</strong></div><p>Количество порций по отметкам «Бахнул пивка»</p><div className="chart-scroll"><div className="chart-bars" style={{minWidth:Math.max(280,chart.buckets.length*36)}}>{chart.buckets.map((bucket,i)=><div className="chart-column" key={bucket.start.toISOString()} title={`${bucket.description}: ${bucket.value} порций`} aria-label={`${bucket.description}: ${bucket.value} порций`}><span className="chart-value">{bucket.value||''}</span><div className="chart-track"><div className="chart-bar" style={{height:`${bucket.value/chartMax*100}%`}}/></div><span className="chart-label">{bucket.label}</span></div>)}</div></div>{!portions&&<p className="chart-empty">За выбранный период отметок пока нет.</p>}</section>:<p role="status">Выберите корректный период для графика.</p>}
 <div className="stats stat-totals"><div><strong>{uniqueBeers.size}</strong><span>Уникальных сортов</span></div><div><strong>{periodItems.filter(x=>x.kind==='review').length}</strong><span>Обзоров</span></div><div><strong>{periodItems.filter(x=>x.kind==='rating').length}</strong><span>Оценок</span></div><div><strong>{average===null?'—':average.toLocaleString('ru-RU',{maximumFractionDigits:1})}</strong><span>Средняя оценка</span></div></div>
 <p className="stat-note">Средняя оценка: последняя оценка каждого участника для каждого сорта за выбранный период.</p>
 <div className="stats stat-totals"><div><strong>{known.length?litres(amount):'—'}</strong><span>Объём</span></div><div><strong>{portions}</strong><span>Порций</span></div><div><strong>{unique.size}</strong><span>Напитков</span></div></div>
 <p className="stat-note">{absent?'Записей без указанного объёма: '+absent+'. Литры рассчитаны только по остальным.':'Объём рассчитан по отметкам «Бахнул пивка».'} {type==='all'&&logs.some(x=>!x.beer_type)?'Некоторые записи без типа пива.':''}</p>
 <h2>Напитки</h2>{[...drinks.values()].sort((a,b)=>b.portions-a.portions||a.name.localeCompare(b.name,'ru')).map(x=><div className="rank-row" key={x.name}><div className="rank-main"><b>{x.name}</b><small>Порций: {x.portions}{x.unknown?' · без объёма: '+x.unknown:''}</small></div><strong>{x.ml?litres(x.ml):'—'}</strong></div>)}{!logs.length&&<p className="rank-empty">Отметок за этот период пока нет.</p>}
 {logs.length>0&&<><h2>Стили пива</h2><p className="stat-note">По данным карточек и обзоров клуба. Если стиль не указан или данные расходятся, порции показаны отдельно.{catalogError?' Каталог не загружен, учтены только данные обзоров.':''}</p><div className="style-statistics">{[...styles.entries()].sort((a,b)=>a[0]==='__unknown__'?1:b[0]==='__unknown__'?-1:b[1].portions-a[1].portions||a[1].name.localeCompare(b[1].name,'ru')).map(([key,x])=><div className="rank-row" key={key}><div className="rank-main"><b>{x.name}</b><small>Порций: {x.portions}{x.unknownVolume?' · без объёма: '+x.unknownVolume:''}</small></div><strong>{x.ml?litres(x.ml):'—'}</strong></div>)}</div></>}
 {preferences.size>0&&<><h2>Предпочтения по стилям</h2><p className="stat-note">Средняя оценка по последним оценкам участников за период.</p>{[...preferences.values()].sort((a,b)=>b.total/b.count-a.total/a.count||a.name.localeCompare(b.name,'ru')).map(x=><div className="rank-row" key={x.name}><div className="rank-main"><b>{x.name}</b><small>Оценок: {x.count}</small></div><strong>{(x.total/x.count).toLocaleString('ru-RU',{maximumFractionDigits:1})} / 10</strong></div>)}</>}
 </section>
}
function ProfileHonors({rows,catalog,profileId,own}:{rows:Item[],catalog:CatalogBeer[],profileId:string,own:boolean}){
 const reviews=rows.filter(x=>x.kind==='review'),rated=rows.filter(x=>(x.kind==='rating'||x.kind==='review')&&x.rating!=null)
 const distinct=new Map(rated.filter(x=>x.beer).map(x=>[beerKey(x.beer!,x.beer_type),x]))
 const styles=new Set([...distinct.values()].map(x=>catalog.find(c=>beerKey(c.name,c.beer_type)===beerKey(x.beer!,x.beer_type))?.style||x.style).filter(Boolean))
 const sour=[...distinct.values()].filter(x=>/саур|sour|gose|гозе/i.test(catalog.find(c=>beerKey(c.name,c.beer_type)===beerKey(x.beer!,x.beer_type))?.style||x.style||'')).length
 const statuses=[sour>=3?'Саурный дегустатор':'',reviews.length>=10?'Пивной корреспондент':'',styles.size>=5?'Исследователь стилей':'',rows.filter(x=>x.kind==='comment').length>=10?'Душа дискуссии':''].filter(Boolean).slice(0,3)
 return <>{statuses.length>0&&<div className="filters">{statuses.map(x=><span key={x} className="card">{x}</span>)}</div>}<HonorWall db={db} profileId={profileId} own={own}/></>
}
function Pivatar({user,own,onSaved}:{user:Member,own:boolean,onSaved:()=>Promise<void>}){
 const [preview,setPreview]=state(''),[busy,setBusy]=state(false),[message,setMessage]=state('')
 async function choose(e:React.ChangeEvent<HTMLInputElement>){
 const file=e.target.files?.[0];e.target.value=''
 if(!file)return
 setBusy(true);setMessage('')
 try{
 if(file.size>25*1024*1024)throw Error('Выберите фото до 25 МБ.')
 const bitmap=await createImageBitmap(file)
 try{
 const canvas=document.createElement('canvas'),side=Math.min(bitmap.width,bitmap.height),ctx=canvas.getContext('2d')!
 canvas.width=320;canvas.height=320
 ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320)
 ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,320,320)
 let image=canvas.toDataURL('image/jpeg',.8)
 if(image.length>100000)image=canvas.toDataURL('image/jpeg',.55)
 if(image.length>100000)throw Error('Не удалось подготовить фото. Попробуйте другое.')
 setPreview(image)
 }finally{bitmap.close()}
 }catch{setMessage('Не удалось открыть фото. Попробуйте JPEG или PNG размером до 25 МБ.')}
 finally{setBusy(false)}
 }
 async function save(photo:string|null){
 setBusy(true);setMessage('')
 try{
 const {data,error}=await db.from('members').update({avatar_photo:photo}).eq('id',user.id).select('id').single()
 if(error||!data)throw error
 setPreview('');await onSaved();setMessage(photo?'Пиватар сохранён':'Фото удалено')
 }catch{setMessage('Не удалось сохранить Пиватар. Попробуйте ещё раз.')}
 finally{setBusy(false)}
 }
 return <section className="pivatar"><h2>Пиватар</h2><div className="pivatar-content"><Avatar name={user.nickname} avatar={user.avatar} photo={preview||user.avatar_photo}/>
 {own&&<div className="pivatar-actions"><label className="pivatar-upload">{busy?'Подождите…':user.avatar_photo?'Выбрать другое фото':'Добавить фото'}<input type="file" accept="image/*" disabled={busy} onChange={choose}/></label>
 {preview&&<><button disabled={busy} onClick={()=>save(preview)}>Сохранить</button><button disabled={busy} onClick={()=>setPreview('')}>Отмена</button></>}
 {!preview&&user.avatar_photo&&<button disabled={busy} onClick={()=>save(null)}>Удалить фото</button>}</div>}</div>
 {preview&&<p>Предпросмотр. Фото будет обрезано до квадрата.</p>}{message&&<p role="status">{message}</p>}</section>
}
function EditEntry({item,onCancel,onSaved}:{item:Item,onCancel:()=>void,onSaved:(deleted?:boolean)=>Promise<void>}){
 const [busy,B]=state(false),[error,E]=state(''),[photo,P]=state<string|null|undefined>(undefined)
 const [working,W]=state(false),[rating,R]=state(Number(item.rating??7)),[ratingChanged,RatingChanged]=state(false),[confirmDelete,C]=state(false)
 const table=item.kind==='review'?'reviews':'club_events'
 async function choose(e:React.ChangeEvent<HTMLInputElement>){
 const file=e.target.files?.[0];e.target.value=''
 if(!file)return
 W(true);E('')
 try{P(await compressPhoto(file))}catch{E('Не удалось обработать фото. Выберите другое.')}
 finally{W(false)}
 }
 async function save(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();B(true);E('')
 const f=new FormData(e.currentTarget)
 const val=(k:string)=>String(f.get(k)||'').trim()||null
 const num=(k:string)=>val(k)===null?null:Number(val(k)!.replace(',','.'))
 const beer=val('beer'),note=val('note')
 if((item.kind!=='comment'&&!beer)||((item.kind==='comment'||item.kind==='review')&&!note)||((num('abv')??0)>100)){E('Проверьте заполнение полей и крепость до 100%.');B(false);return}
 let patch:Record<string,unknown>=item.kind==='comment'?{note}:item.kind==='checkin'?{beer,beer_type:val('beer_type'),consumed_volume_ml:num('consumed_volume_ml'),quantity:num('quantity'),consumed_at:val('consumed_at')?new Date(val('consumed_at')!).toISOString():null}:item.kind==='rating'?{beer,beer_type:val('beer_type')}:{beer,note,beer_type:val('beer_type'),country:val('country'),brewery:val('brewery'),style:val('style'),abv:num('abv'),volume_ml:num('volume_ml'),price:num('price'),expectation:val('expectation')}
 if((item.kind==='review'||item.kind==='rating')&&ratingChanged)patch.rating=rating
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
 {item.kind!=='comment'&&<><label>Название пива<input name="beer" required maxLength={90} defaultValue={item.beer||''}/></label>
 {item.beer_type==="other"?<input type="hidden" name="beer_type" value="other"/>:<label>Тип пива<select name="beer_type" defaultValue={item.beer_type||''}><option value="">Не указано</option><option value="alcoholic">Алкогольное</option><option value="nonalcoholic">Безалкогольное</option></select></label>}</>}
 {item.kind==='checkin'&&<div className="fields"><label>Объём одной порции, мл<input type="number" name="consumed_volume_ml" min="1" max="100000" defaultValue={item.consumed_volume_ml??''}/></label><label>Количество порций<input type="number" name="quantity" min="1" max="1000" defaultValue={item.quantity??''}/></label><label className="consumption-date">Дата и время<input type="datetime-local" name="consumed_at" defaultValue={localDateTime(new Date(item.consumed_at||item.created_at))}/></label></div>}
 {(item.kind==='review'||item.kind==='comment')&&<label>{item.kind==='review'?'Особенность':'Комментарий'}<textarea name="note" maxLength={800} required rows={4} defaultValue={item.note||''}/></label>}
 {(item.kind==='review'||item.kind==='rating')&&<label>Оценка <strong className="float-right">{rating.toLocaleString('ru-RU',{maximumFractionDigits:10})} / 10</strong><input type="range" min="0" max="10" step=".5" value={rating} onChange={e=>{R(+e.target.value);RatingChanged(true)}}/><small style={{display:"block"}}>{ratingDescription(rating)||'Историческая оценка сохранится, если не менять ползунок.'}</small></label>}
 {item.kind==='review'&&<><div className="fields">
 <label>Страна<input name="country" maxLength={60} defaultValue={item.country||''}/></label>
 <label>Пивоварня<input name="brewery" maxLength={90} defaultValue={item.brewery||''}/></label>
 <label>{item.beer_type==="other"?"Тип напитка":"Стиль"}<input required={item.beer_type==="other"} name="style" maxLength={60} defaultValue={item.style||''}/></label>
 <label>Крепость, %<input name="abv" inputMode="decimal" pattern="[0-9]{1,3}([.,][0-9]{1,2})?" defaultValue={item.abv??''}/></label>
 <label>Объём, мл<input name="volume_ml" type="number" min="1" max="100000" defaultValue={item.volume_ml??''}/></label>
 <label>Цена, ₽<input name="price" inputMode="decimal" pattern="[0-9]{1,7}([.,][0-9]{1,2})?" defaultValue={item.price??''}/></label></div>
 <label>Ожидания<select name="expectation" defaultValue={item.expectation||''}><option value="">Не указаны</option>{Object.entries(expectations).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
 <div className="upload edit-photo">{photo&&<img src={photo} alt="Предпросмотр нового фото"/>}<div><label className="pick"><Camera size={19}/>{working?'Обработка…':'Выбрать фото'}<input type="file" accept="image/*" disabled={working} onChange={choose}/></label>
 {(item.has_photo||photo)&&photo!==null&&<button type="button" onClick={()=>P(null)}>Удалить фото</button>}
 {photo!==undefined&&<button type="button" onClick={()=>P(undefined)}>Отменить замену</button>}</div>
 <p>{photo===null?'Фото будет удалено после сохранения.':photo?'Новое фото будет сохранено с обзором.':item.has_photo?'Текущее фото сохранится.':'Фото не добавлено.'}</p></div></>}
 {error&&<p role="alert">{error}</p>}
 <button className="cta" disabled={busy||working}>Сохранить изменения</button>
 <div className="edit-buttons"><button type="button" onClick={onCancel} disabled={busy}>Отмена</button><button className="danger" type="button" disabled={busy} onClick={()=>C(true)}>Удалить запись</button></div>
 {confirmDelete&&<div className="delete-confirm" role="alert"><p>{item.kind==='review'?'Удалить обзор? Вместе с ним удалятся комментарии и реакции участников.':'Удалить эту запись?'}</p><div className="edit-buttons"><button type="button" disabled={busy} onClick={()=>C(false)}>Отмена</button><button type="button" className="danger" disabled={busy} onClick={remove}>Да, удалить</button></div></div>}
 </form></section>
}
function EntryActions({item,onEdit,onRemoved}:{item:Item,onEdit:()=>void,onRemoved:()=>Promise<void>}){
 const [confirm,Confirm]=state(false),[busy,Busy]=state(false),[error,SetError]=state('')
 const title=item.kind==='review'?'обзор':item.kind==='rating'?'оценку':item.kind==='checkin'?'отметку «Бахнул пивка»':'комментарий'
 async function remove(){Busy(true);SetError('');try{const table=item.kind==='review'?'reviews':'club_events';const {data,error}=await db.from(table).delete().eq('id',item.id).select('id').maybeSingle();if(error||!data)throw error||new Error();await onRemoved()}catch{SetError('Не удалось удалить запись. Проверьте соединение и повторите попытку.')}finally{Busy(false)}}
 return <div className="entry-actions"><div className="entry-action-buttons"><button type="button" onClick={onEdit}>Изменить</button><button type="button" className="danger" onClick={()=>{SetError('');Confirm(true)}}>Удалить</button></div>{confirm&&<div className="delete-confirm" role="alert"><p>Удалить {title}?{item.kind==='review'?' Комментарии и реакции к обзору также будут удалены.':''}</p><div className="edit-buttons"><button type="button" disabled={busy} onClick={()=>Confirm(false)}>Отмена</button><button type="button" className="danger" disabled={busy} onClick={remove}>{busy?'Удаляем…':'Да, удалить'}</button></div></div>}{error&&<p role="status">{error}</p>}</div>
}
function Club({id}:{id:string}){
 const [page,P]=state(0),[members,U]=state<Member[]>([]),[list,L]=state<Item[]>([]),[rating,R]=state(7),[msg,M]=state(''),[busy,B]=state(false),[who,W]=state(id)
 const [category,Category]=state('alcoholic')
 const [kind,setKind]=state<BeerKind>('alcoholic'),[query,Q]=state(''),[recent,Recent]=state(false)
 const [clubTab,setClubTab]=state(0),[catalog,setCatalog]=state<CatalogBeer[]>([]),[catalogError,setCatalogError]=state(false),[catalogLoaded,setCatalogLoaded]=state(false),[addingCard,setAddingCard]=state(false)
 const [wishes,setWishes]=state<Wish[]>([]),[wishBusy,setWishBusy]=state(false),[wishError,setWishError]=state(''),[wishLoaded,setWishLoaded]=state(false)
 async function loadWishes(){const {data,error}=await db.from('beer_wishlist').select('id,name,beer_type,created_at').order('created_at',{ascending:false});if(error)setWishError('Не удалось загрузить список. Попробуйте позже.');else{setWishes(data||[]);setWishError('')}setWishLoaded(true)}
 async function toggleWish(name:string,type:string|null){if(wishBusy||!wishLoaded)return;setWishBusy(true);setWishError('');try{const existing=wishes.find(x=>beerKey(x.name,x.beer_type)===beerKey(name,type));const result=existing?await db.from('beer_wishlist').delete().eq('id',existing.id).select('id').maybeSingle():await db.from('beer_wishlist').insert({name:name.trim().replace(/\s+/g,' ').normalize('NFC'),beer_type:type}).select('id').maybeSingle();if(result.error||!result.data)throw result.error||Error();await loadWishes()}catch{setWishError('Не удалось изменить список. Попробуйте ещё раз.')}finally{setWishBusy(false)}}
 const catalogSeq=React.useRef(0)
 async function loadCatalog(){const stamp=++catalogSeq.current;try{const all:CatalogBeer[]=[];for(let start=0;;start+=500){const {data,error}=await db.from('beer_catalog').select('id,name,brewery,country,style,abv,beer_type,barcode,created_at,updated_at,created_by').order('created_at',{ascending:false}).order('id').range(start,start+499);if(error||!data)throw error||Error();all.push(...data);if(data.length<500)break}if(stamp===catalogSeq.current){setCatalog(all);setCatalogError(false)}}catch{if(stamp===catalogSeq.current)setCatalogError(true)}finally{if(stamp===catalogSeq.current)setCatalogLoaded(true)}}
 const eventTypes=[['review','Обзоры'],['rating','Оценки'],['checkin','Отметки'],['comment','Комментарии']] as const
 const [eventFilter,setEventFilter]=state<Item['kind'][]>(['review','rating','checkin','comment']),[loading,setLoading]=state(true),[failed,setFailed]=state(false)
 const [editing,setEditing]=state<Item|null>(null)
 const [selectedBeer,setBeer]=state(''),[selectedType,setSelectedType]=state<string|null>(null)
 const [drink,Drink]=state('')
 const [beerInput,setBeerInput]=state(''),[beerType,setBeerType]=state('alcoholic'),[prefilled,setPrefilled]=state('')
 const [barcode,setBarcode]=state(''),[barcodeBusy,setBarcodeBusy]=state(false),[barcodeError,setBarcodeError]=state(''),[barcodeProduct,setBarcodeProduct]=state<any>(null)
 const [externalResults,setExternalResults]=state<any[]>([]),[externalBusy,setExternalBusy]=state(false),[externalError,setExternalError]=state('')
 const lastExternalSearch=React.useRef(0),externalSeq=React.useRef(0)
 async function searchExternal(){const query=beerInput.trim();if(query.length<3){setExternalError('Введите хотя бы 3 символа.');return}if(Date.now()-lastExternalSearch.current<6500){setExternalError('Подождите несколько секунд перед повторным поиском.');return}lastExternalSearch.current=Date.now();const n=++externalSeq.current;setExternalBusy(true);setExternalError('');setExternalResults([]);try{const url=new URL('https://world.openfoodfacts.org/cgi/search.pl');url.search=new URLSearchParams({search_terms:query,search_simple:'1',action:'process',json:'1',page_size:'10',fields:'code,product_name,brands,quantity'}).toString();const response=await fetch(url);if(!response.ok)throw Error();const data=await response.json();if(n!==externalSeq.current)return;const products=Array.isArray(data.products)?data.products.filter((p:any)=>p.product_name&&/^[0-9]{8,14}$/.test(p.code||'')):[];setExternalResults(products);if(!products.length)setExternalError('Ничего не найдено. Можно ввести название вручную.')}catch{if(n===externalSeq.current)setExternalError('Поиск временно недоступен. Можно ввести название вручную.')}finally{if(n===externalSeq.current)setExternalBusy(false)}}
 const [scanning,setScanning]=state(false),scanGeneration=React.useRef(0),videoRef=React.useRef<HTMLVideoElement>(null),scanRef=React.useRef<MediaStream|null>(null),barcodeSeq=React.useRef(0),formRef=React.useRef<HTMLFormElement>(null)
 function stopScan(){scanGeneration.current++;scanRef.current?.getTracks().forEach(track=>track.stop());scanRef.current=null;setScanning(false)}
 useEffect(()=>()=>{scanRef.current?.getTracks().forEach(track=>track.stop());barcodeSeq.current++},[])
 useEffect(()=>{if(page!==2)stopScan()},[page])
 async function startScan(){
  const Detector=(window as any).BarcodeDetector
  if(!Detector||!navigator.mediaDevices?.getUserMedia){setBarcodeError('Сканер недоступен в этом браузере. Введите цифры вручную.');return}
  const generation=++scanGeneration.current
  try{const supported=await Detector.getSupportedFormats();const formats=['ean_13','ean_8','upc_a','upc_e','itf'].filter(x=>supported.includes(x));if(!formats.length)throw Error();const detector=new Detector({formats});const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(generation!==scanGeneration.current){stream.getTracks().forEach(track=>track.stop());return}scanRef.current=stream;setScanning(true);setBarcodeError('');requestAnimationFrame(async function scan(){if(!scanRef.current)return;try{const video=videoRef.current;if(video){if(video.srcObject!==stream){video.srcObject=stream;await video.play()}if(video.readyState>=2){const codes=await detector.detect(video);const code=codes.find((x:any)=>/^[0-9]{8,14}$/.test(x.rawValue));if(code){setBarcode(code.rawValue);setBarcodeProduct(null);stopScan();return}}}requestAnimationFrame(scan)}catch{stopScan();setBarcodeError('Не удалось считать код. Введите цифры вручную.')}})}catch{if(generation===scanGeneration.current){stopScan();setBarcodeError('Не удалось включить камеру. Проверьте доступ или введите цифры вручную.')}}
 }
 function selectBarcodeProduct(){clearRememberedVolume();clearAutoFields();const p=barcodeProduct;setBeerInput(p.product_name.slice(0,90));setPrefilled('');const abv=Number(p.nutriments?.alcohol_value),volume=Number(p.product_quantity);const values:Record<string,number>={};if(p.nutriments?.alcohol_value!=null&&Number.isFinite(abv)&&abv>=0&&abv<=100)values.abv=abv;if(p.product_quantity_unit==='ml'&&Number.isFinite(volume)&&volume>0&&volume<=100000)values.volume_ml=volume;if(values.volume_ml)values.consumed_volume_ml=values.volume_ml;for(const [key,value] of Object.entries(values))setAutoField(key,value);setBarcodeProduct(null)}
 async function lookupBarcode(code=barcode){
  if(!/^[0-9]{8,14}$/.test(code)){setBarcodeError('Введите штрихкод из 8–14 цифр.');return}
  const stamp=++barcodeSeq.current;setBarcodeBusy(true);setBarcodeError('');setBarcodeProduct(null)
  try{const response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,brands,quantity,product_quantity,product_quantity_unit,ingredients_text,nutriments');if(!response.ok)throw Error();const data=await response.json();if(stamp!==barcodeSeq.current)return;if(data.status!==1||!data.product?.product_name){setBarcodeError('Товар не найден. Можно ввести название вручную.');return}setBarcodeProduct(data.product)}catch{if(stamp===barcodeSeq.current)setBarcodeError('Не удалось получить данные. Попробуйте позже или введите название вручную.')}finally{if(stamp===barcodeSeq.current)setBarcodeBusy(false)}
 }
 const [mode,modeTo]=state<'review'|'checkin'|'rating'>('review'),[thread,T]=state('')
 const seq=React.useRef(0)
 async function load(){
 const stamp=++seq.current
 setLoading(true)
 try{
 const [u,reviews,events]=await Promise.all([db.from('members').select('*'),allRows('reviews'),allRows('club_events')])
 if(stamp!==seq.current)return
 if(u.error)throw u.error
 U(u.data)
 L([...reviews.map(r=>({...r,kind:'review'})),...events].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)))
 setFailed(false)
 }catch{if(stamp===seq.current)setFailed(true)}
 finally{if(stamp===seq.current)setLoading(false)}
 }
 useEffect(()=>{void load();void loadCatalog();void loadWishes()
 const refresh=()=>{if(!document.hidden){void load();void loadCatalog();void loadWishes()}}
 const timer=setInterval(refresh,30000)
 document.addEventListener('visibilitychange',refresh)
 return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
 },[])
 function go(i:number,user=id){setAddingCard(false);setEditing(null);M('');P(i);W(user);T('');setBeer('');window.scrollTo(0,0);if(i!==2)void load()}
 function add(kind:typeof mode,item?:Item){Drink(item?.drink_type||item?.style||catalog.find(p=>p.name===item?.beer&&p.beer_type==="other")?.style||"");applied.current='';modeTo(kind);R(7);setBeerInput(item?.beer||'');setBeerType(item?.beer_type||'alcoholic');setPrefilled('');go(2)}
 function openBeer(name:string,type?:string|null){setSelectedType(type||null);setBeer(name.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU'));window.scrollTo(0,0)}
 const prior=list.find(x=>x.author===id&&(x.kind==='rating'||x.kind==='review')&&x.rating!=null&&(!beerType||x.beer_type===beerType)&&x.beer?.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')===beerInput.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU'))
 const suggestions=new Map<string,Item>()
 const queryBeer=beerInput.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')
 if(queryBeer.length>=2)for(const item of list)if(item.beer_type===beerType&&item.beer&&item.kind!=='comment'){
 const name=item.beer.trim().replace(/\s+/g,' '),norm=name.toLocaleLowerCase('ru-RU')
 const key=norm+'|'+(item.beer_type||'')
 if(norm.includes(queryBeer)&&!suggestions.has(key))suggestions.set(key,item)
 }
 if(queryBeer.length>=2)for(const product of catalog){if(product.beer_type!==beerType)continue;const norm=product.name.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU'),key=norm+'|'+(product.beer_type||'');if(norm.includes(queryBeer)&&!suggestions.has(key))suggestions.set(key,{beer:product.name,beer_type:product.beer_type} as Item)}
 const filledVolume=React.useRef('')
 function clearRememberedVolume(){const field=formRef.current?.elements.namedItem('consumed_volume_ml') as HTMLInputElement|null;if(field&&filledVolume.current&&field.value===filledVolume.current)field.value='';filledVolume.current=''}
 function chooseRecent(item:Item){clearAutoFields();setBeerInput(item.beer||'');setBeerType(item.beer_type||'');const norm=(item.beer||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');const previous=list.find(x=>x.author===id&&x.kind==='checkin'&&x.consumed_volume_ml!=null&&(x.beer_type||'')===(item.beer_type||'')&&x.beer?.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')===norm);const field=formRef.current?.elements.namedItem('consumed_volume_ml') as HTMLInputElement|null;if(field){field.value=previous?.consumed_volume_ml!=null?String(previous.consumed_volume_ml):'';filledVolume.current=field.value}}
 const recentCheckins=new Map<string,Item>()
 for(const item of list)if(item.author===id&&(item.kind==='checkin'||item.kind==='rating'||item.kind==='review')&&item.beer){
 const key=item.beer.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')+'|'+(item.beer_type||'')
 if(item.beer_type===beerType&&!recentCheckins.has(key))recentCheckins.set(key,item)
 }
 const priorKey=beerInput.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')
 const applied=React.useRef('')
 useEffect(()=>{
 if(page===2&&mode==='review'&&prior&&priorKey&&applied.current!==priorKey){
 R(Number(prior.rating));setBeerType(prior.beer_type||'');setPrefilled(beerInput);applied.current=priorKey
 }
 if(!priorKey)applied.current=''
 },[page,mode,priorKey,prior?.id])
 const autoFields=React.useRef<Record<string,string>>({})
 function clearAutoFields(){for(const [key,value] of Object.entries(autoFields.current)){const field=formRef.current?.elements.namedItem(key) as HTMLInputElement|null;if(field&&field.value===value)field.value=''}autoFields.current={}}
 function setAutoField(key:string,value:string|number){const field=formRef.current?.elements.namedItem(key) as HTMLInputElement|null;if(field&&!field.value){field.value=String(value);autoFields.current[key]=field.value}}
 function fillProductFields(product:CatalogBeer){clearAutoFields();for(const key of ['brewery','country','style','abv'] as const){const value=product[key];if(value!=null)setAutoField(key,value)}}
 function fillCatalogFields(item:Item){const product=catalog.find(p=>beerKey(p.name,p.beer_type)===beerKey(item.beer||'',item.beer_type));if(product)fillProductFields(product);else clearAutoFields()}
 function usePrevious(){if(prior){R(Number(prior.rating));setBeerType(prior.beer_type||'');setPrefilled(beerInput)}}

 async function post(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault()
 const form=e.currentTarget,f=new FormData(form),beer=String(f.get('beer')||'').trim(),note=String(f.get('note')||'').trim()
 const value=(key:string)=>String(f.get(key)||'').trim()||null
 const number=(key:string)=>value(key)?Number(value(key)!.replace(',','.')):null
 if(value('reading'))return M('Дождитесь обработки фото и нажмите ещё раз.')
 if((number('abv')??0)>100)return M('Крепость должна быть от 0 до 100%.')
 if(!thread&&mode==='review'&&!note)return M('Опишите впечатления или выберите «Оценка».')
 if(thread?!note:!beer)return M(thread?'Напишите комментарий.':'Введите название пива.')
 B(true);M('')
 try{
 const {error}=mode==='review'&&!thread?await db.from('reviews').insert({beer,note,rating,
 country:value('country'),brewery:value('brewery'),style:beerType==='other'?value('drink_type'):value('style'),abv:number('abv'),price:number('price'),
 volume_ml:number('volume_ml'),expectation:value('expectation'),beer_type:value('beer_type'),photo:value('photo')})
 :await db.from('club_events').insert(thread?{kind:'comment',...(list.find(x=>x.id===thread)?.kind==='review'?{review_id:thread}:{parent_event_id:thread}),note}:mode==='rating'?{kind:mode,beer,rating,drink_type:value('drink_type'),beer_type:value('beer_type')}:{kind:mode,beer,drink_type:value('drink_type'),beer_type:value('beer_type'),consumed_volume_ml:number('consumed_volume_ml'),quantity:number('quantity'),consumed_at:value('consumed_at')?new Date(value('consumed_at')!).toISOString():null})
 if(error)throw error
 if(thread){form.reset();await load()}
 else{R(7);setBeerInput('');setBeerType('alcoholic');setPrefilled('');go(0)}
 }catch{M('Не удалось опубликовать. Проверьте подключение и повторите попытку.')}
 finally{B(false)}
 }
 const person=(x:string)=>members.find(m=>m.id===x),user=person(who)
 const rows=page===3?list.filter(r=>r.author===who):list.filter(r=>eventFilter.includes(r.kind))
 const reviews=new Map(list.map(r=>[r.id,r]))
 const comments=new Map<string,Item[]>()
 for(const r of list){const parent=r.review_id||r.parent_event_id;if(parent){
 if(!comments.has(parent))comments.set(parent,[])
 comments.get(parent)!.push(r)
 }}
 function card(r:Item){return <div key={r.id}>{editing?.id===r.id?<EditEntry item={r} onCancel={()=>setEditing(null)} onSaved={async deleted=>{await load();if(deleted&&thread===r.id)T('')}}/>:<><EventCard key={r.id} r={r} name={person(r.author)?.nickname||'Участник'} avatar={person(r.author)?.avatar} photo={person(r.author)?.avatar_photo} product={r.beer?catalog.find(p=>beerKey(p.name,p.beer_type)===beerKey(r.beer!,r.beer_type)):undefined} open={()=>go(3,r.author)} openProduct={()=>r.beer&&openBeer(r.beer,r.beer_type)} thread={!!thread} ownEvent={r.author===id}
 discuss={()=>{setBeer('');T(r.id);M('');window.scrollTo(0,0)}} parent={reviews.get(r.review_id||r.parent_event_id||'')} count={comments.get(r.id)?.length||0}/>
 {r.author===id&&<EntryActions item={r} onEdit={()=>setEditing(r)} onRemoved={async()=>{await load();if(thread===r.id)T('')}}/>}</>}</div>}
 const me=person(id)?.nickname||'Я'
 return <main className="club">
 <header><button className="brand" onClick={()=>go(0)}><img width="42" height="42" src="mug-180.png" alt=""/>Чарочка</button>
 <button aria-label="Мой профиль" onClick={()=>go(3)}><Avatar name={me} avatar={person(id)?.avatar} photo={person(id)?.avatar_photo}/></button></header>
 {failed&&<button className="my-4" onClick={load}>Не удалось обновить ленту. Повторить</button>}
 {selectedBeer?<BeerDetail catalog={catalog} backLabel={thread?'Обсуждение':page===0?'Лента':page===3?'Профиль':page===6?'Хочу попробовать':page===1&&clubTab===1?'Рейтинг':page===1&&clubTab===4?'Рекомендации':'Каталог'} wish={wishes.some(x=>beerKey(x.name,x.beer_type)===beerKey(selectedBeer,selectedType))} wishBusy={wishBusy||!wishLoaded} wishError={wishError} toggleWish={toggleWish} userId={id} refresh={loadCatalog} key={selectedBeer} name={selectedBeer} beerType={selectedType} list={list} members={members} card={card} back={()=>setBeer('')} add={add}/>:thread?<><button className="my-5" onClick={()=>{T('');M('')}}>← Назад</button>
 {reviews.has(thread)&&card(reviews.get(thread)!)}
 <h2 className="mt-6">Комментарии</h2>
 <form className="reply" onSubmit={post}><textarea name="note" aria-label="Комментарий" placeholder="Ваш комментарий" maxLength={800} required rows={2}/><button disabled={busy}>Отправить</button></form>
 {msg&&<p role="status">{msg}</p>}
 {comments.get(thread)?.map(card)}
 </>:<>
 {page===0&&<div className="heading"><h1>Лента</h1></div>}<div className={'heading'+(page===0?' feed-heading':'')}>{page===0&&<button type="button" className="refresh" onClick={()=>add('checkin')} aria-label="Добавить событие"><Plus size={20}/></button>}{page===0&&<details className="event-filter"><summary>{eventFilter.length===eventTypes.length?'Все события':`События · ${eventFilter.length} из ${eventTypes.length}`} <span aria-hidden="true"><ChevronDown size={16}/></span></summary><div className="event-filter-menu" role="group" aria-label="Фильтр событий"><label><input type="checkbox" aria-label="Все события" checked={eventFilter.length===eventTypes.length} onChange={e=>setEventFilter(e.target.checked?eventTypes.map(([kind])=>kind):[])}/>Все события</label>{eventTypes.map(([kind,name])=><label key={kind}><input type="checkbox" aria-label={name} checked={eventFilter.includes(kind)} onChange={e=>setEventFilter(current=>e.target.checked?[...current,kind]:current.filter(x=>x!==kind))}/>{name}</label>)}</div></details>}{page!==0&&<h1>{page===3?user?.nickname||'Профиль':page===2?'Добавить':page===0?'Лента':page===4?'Каталог пива':page===5?'Пивомер':page===6?'Хочу попробовать':labels[page]}</h1>}
 {page===0&&<button className="refresh" onClick={()=>{M('');void load()}} disabled={loading} aria-label="Обновить ленту"><RefreshCw size={18}/></button>}</div>

 {page===3&&user&&<Pivatar key={'pivatar:'+user.id} user={user} own={who===id} onSaved={load}/>}
 {page===3&&<p>{user?.admin?'Администратор':'Участник'} · Обзоров {rows.filter(r=>r.kind==='review').length}</p>}
 {page===3&&who===id&&<button className="wishlist-link" onClick={()=>go(6)}>♡ Хочу попробовать <ArrowRight size={17}/></button>}
 {page===3&&<ProfileHonors key={'honors:'+who} rows={rows.filter(x=>x.beer_type!=='other')} catalog={catalog.filter(p=>p.beer_type!=='other')} profileId={who} own={who===id}/>}
 {page===3&&<ProfileSummary rows={rows}/>}
 {msg&&page!==2&&<p role="status">{msg}</p>}
 {page===5&&<Statistics list={list} members={members} id={id} catalog={catalog} catalogError={catalogError}/>}
 {page===6&&<section><p>Личный список напитков, которые хочется попробовать.</p>{wishError&&<p role="status">{wishError}</p>}{!wishLoaded?<p>Загружаем список…</p>:wishes.length?wishes.map(x=><button key={x.id} className="rank-row" onClick={()=>openBeer(x.name,x.beer_type)}><span>♡</span><div className="rank-main"><b>{x.name}</b><small>{x.beer_type==='other'?'Другое':x.beer_type==='nonalcoholic'?'Б/А':x.beer_type==='alcoholic'?'Алкогольное':'Тип не указан'}</small></div><ArrowRight size={18}/></button>):<p className="rank-empty">Здесь пока пусто. Откройте напиток в каталоге и нажмите «Хочу попробовать».</p>}</section>}
 {page===1&&<><div className="filters club-filters" role="group" aria-label="Разделы клуба">{['Участники','Рейтинг','Каталог'].map((x,i)=><button key={x} aria-pressed={clubTab===i} onClick={()=>setClubTab(i)}>{x}</button>)}</div>
 {clubTab===2?<><Catalog category={category} Category={Category} query={query} Q={Q} recent={recent} Recent={Recent} list={list} members={members} select={openBeer} catalog={catalog} refresh={loadCatalog}/>{catalogError&&<p role="status">Не удалось загрузить карточки каталога.</p>}</>:clubTab===0?members.map(m=><button className="card w-full member" key={m.id} onClick={()=>go(3,m.id)}><Avatar name={m.nickname} avatar={m.avatar} photo={m.avatar_photo}/>{m.nickname}<ArrowRight className="ml-auto"/></button>):loading&&list.length===0?<p>Загружаем рейтинг…</p>:!failed&&<Rankings list={list} catalog={catalog} kind={kind} setKind={setKind} openBeer={openBeer}/>}</>}
 {page===2?<><div hidden={addingCard}><div className="filters modes">{(['checkin','rating','review'] as const).map((k,i)=><button key={k} aria-pressed={mode===k} onClick={()=>{M('');modeTo(k);if(k==='review'&&prior){R(Number(prior.rating));setBeerType(prior.beer_type||'');setPrefilled(beerInput)}}}>{[beerType==='other'?'Отметка':'Бахнул пивка','Оценка','Обзор'][i]}</button>)}</div>
 <form ref={formRef} className="composer" onSubmit={post}><DrinkType value={beerType} initial={drink} change={setBeerType}/><details onToggle={e=>{if(!e.currentTarget.open)stopScan()}}><summary>Найти по штрихкоду</summary><label>Штрихкод<input inputMode="numeric" value={barcode} onChange={e=>{barcodeSeq.current++;setBarcodeBusy(false);setBarcode(e.target.value.replace(/[^0-9]/g,''));setBarcodeProduct(null);setBarcodeError('')}} maxLength={14} placeholder="Цифры под штрихкодом"/></label><button type="button" onClick={scanning?stopScan:startScan}>{scanning?'Закрыть камеру':'Сканировать камерой'}</button>{scanning&&<video ref={videoRef} playsInline muted style={{width:'100%',maxHeight:240,objectFit:'contain'}}/>}<button type="button" disabled={barcodeBusy} onClick={()=>lookupBarcode()}>{barcodeBusy?'Ищем…':'Найти'}</button>{barcodeError&&<p role="status">{barcodeError}</p>}</details>{barcodeProduct&&<div><p>{barcodeProduct.product_name}{barcodeProduct.brands?' · '+barcodeProduct.brands:''}{barcodeProduct.quantity?' · '+barcodeProduct.quantity:''}</p>{barcodeProduct.ingredients_text&&<p>Состав: {barcodeProduct.ingredients_text}</p>}<p>Данные Open Food Facts. Проверьте название и сведения на упаковке. Крепость и объём подставятся в пустые поля обзора, если они указаны.</p><button type="button" onClick={selectBarcodeProduct}>Выбрать напиток</button></div>}<p><a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">Open Food Facts</a></p><label>{beerType==='other'?'Название напитка':mode==='review'?'Название пива':'Какое пиво?'}<input required name="beer" maxLength={90} value={beerInput} onChange={e=>{clearRememberedVolume();clearAutoFields();setBeerInput(e.target.value);setPrefilled('');externalSeq.current++;setExternalBusy(false);setExternalResults([]);setExternalError('')}} placeholder={beerType==='other'?'Название напитка':mode==='review'?'Название пива':'Название пива и страна'}/></label>

 {queryBeer.length>=2&&<div className="beer-suggestions"><p>{!catalogLoaded?'Ищем в каталоге…':catalogError?'Не удалось загрузить каталог. Можно повторить поиск или ввести название вручную.':suggestions.size?'Выберите напиток из клуба':'В клубе пока нет такого напитка'}</p>{[...suggestions.entries()].slice(0,6).map(([key,item])=>{const product=catalog.find(p=>beerKey(p.name,p.beer_type)===beerKey(item.beer!,item.beer_type));return <button className="suggestion-card" key={key} type="button" onClick={()=>{clearRememberedVolume();setBeerInput(item.beer!);setBeerType(item.beer_type||'');setPrefilled('');fillCatalogFields(item)}}><BeerThumb product={product}/><span className="suggestion-info"><b>{item.beer}</b><small>{[product?.brewery,product?.style,product?.abv!=null?product.abv+'%':null,item.beer_type==='other'?'Другое':item.beer_type==='nonalcoholic'?'Б/А':item.beer_type==='alcoholic'?'Алкогольное':'Тип не указан'].filter(Boolean).join(' · ')}</small></span><ArrowRight size={16}/></button>})}{catalogError&&<button type="button" onClick={()=>void loadCatalog()}>Повторить загрузку</button>}{catalogLoaded&&!catalogError&&<button type="button" className="create-card-link" onClick={()=>{stopScan();setAddingCard(true);window.scrollTo(0,0)}}>＋ Не нашли? Создать карточку</button>}</div>}
 <div className="external-search"><button type="button" disabled={externalBusy} onClick={searchExternal}>{externalBusy?'Ищем…':'Поискать в Open Food Facts'}</button>{externalError&&<p role="status">{externalError}</p>}{externalResults.length>0&&<div className="beer-suggestions"><p>Выберите подходящий напиток</p>{externalResults.map((p:any)=><button type="button" key={p.code} onClick={()=>{setBarcode(p.code);setExternalResults([]);void lookupBarcode(p.code)}}>{p.product_name}<small>{[p.brands,p.quantity].filter(Boolean).join(' · ')}</small></button>)}</div>}</div>
 {mode==='review'&&prior&&<div className="previous-rating"><p>Ваша последняя оценка: {prior.rating} / 10</p>{prefilled!==beerInput&&<button type="button" onClick={usePrevious}>Подставить оценку</button>}{prefilled===beerInput&&<small>Оценка подставлена, её можно изменить.</small>}</div>}
 {mode==='checkin'&&recentCheckins.size>0&&<div className="recent-drinks"><p>Уже пробовал</p><div>{[...recentCheckins.entries()].filter(([,item])=>!beerInput||item.beer!.toLocaleLowerCase('ru-RU').includes(beerInput.toLocaleLowerCase('ru-RU'))).slice(0,12).map(([key,item])=><button type="button" key={key} onClick={()=>chooseRecent(item)}>{item.beer}{item.beer_type==='nonalcoholic'?' · Б/А':''}</button>)}</div></div>}
 {mode==='checkin'&&<div className="fields consumption-fields"><label>Объём одной порции, мл<input type="number" name="consumed_volume_ml" min="1" max="100000" inputMode="numeric" onChange={()=>{filledVolume.current=''}} placeholder="500"/></label><label>Количество порций<input type="number" name="quantity" min="1" max="1000" defaultValue="1" inputMode="numeric"/></label><label className="consumption-date">Дата и время<input type="datetime-local" name="consumed_at" defaultValue={localDateTime(new Date())}/></label><p>Объём необязателен. Укажи его, чтобы учитывать литры.</p></div>}
 <ReviewFields other={beerType==="other"} active={mode==='review'}/>
 <label hidden={mode!=='review'} style={{display:mode==='review'?'block':'none'}}>Особенность<textarea required={mode==='review'} name="note" rows={4} maxLength={800} placeholder="Чем запомнилось?"/></label>
 {mode!=='checkin'&&<label>Оценка <strong className="float-right">{rating.toFixed(1).replace('.',',')} / 10</strong>
 <input type="range" min="0" max="10" step=".5" value={rating} onChange={e=>R(+e.target.value)}/><small style={{display:"block"}}>{ratingDescription(rating)}</small></label>}
 {msg&&<p role="status">{msg}</p>}
 <button className="cta" disabled={busy}>{mode==='checkin'?'Отметиться':mode==='rating'?'Поставить оценку':'Опубликовать обзор'}</button></form></div>{addingCard&&<CreateBeerCard initialName={beerInput} initialType={beerType} catalog={catalog} list={list} onCancel={()=>setAddingCard(false)} onChooseExisting={(name,type)=>{setBeerInput(name);setBeerType(type||'');setPrefilled('');fillCatalogFields({beer:name,beer_type:type} as Item);setAddingCard(false)}} onCreated={product=>{setBeerInput(product.name);setBeerType(product.beer_type||'');setPrefilled('');fillProductFields(product);setAddingCard(false);void loadCatalog()}}/>}</>:page!==1&&page!==5&&page!==6&&<>
 {rows.map(card)}
 {!rows.length&&(loading?<p className="my-8 text-center">Загружаем события…</p>:!failed&&<div className="empty"><ToastArt/>
 <h2>{page===0&&eventFilter.length<eventTypes.length?'Нет событий по выбранным фильтрам':page===3?'Событий пока нет':'Что в бокале?'}</h2>
 {page===0&&eventFilter.length<eventTypes.length?<p>Измените выбор в фильтре событий.</p>:(page===0||who===id)&&<><p>Отметь пиво, поставь оценку или напиши обзор.</p>
 <button className="cta" onClick={()=>add('checkin')}><Plus size={20}/>Добавить событие</button></>}</div>)}</>}</>}
 {page===3&&who===id&&!thread&&!selectedBeer&&<div className="profile-footer"><PersonalExport id={id}/><button onClick={()=>db.auth.signOut({scope:'local'})}><LogOut size={16}/> Выйти</button></div>}
 <nav aria-label="Разделы">{([{Icon:House,index:0,label:'Лента'},{Icon:Users,index:1,label:'Клуб'},{Icon:Plus,index:2,label:'Добавить'},{Icon:ChartColumn,index:5,label:'Пивомер'},{Icon:UserRound,index:3,label:'Профиль'}]).map(({Icon,index,label})=><button key={index} aria-current={page===index?'page':undefined} onClick={()=>index===2?page!==2&&add('checkin'):go(index)}><span><Icon size={22}/></span>{label}</button>)}</nav>
 </main>
}
function App(){
 const [id,I]=state<string|null>(null)
 useEffect(()=>{const {data}=db.auth.onAuthStateChange((_,s)=>I(s?.user.id||''));return ()=>data.subscription.unsubscribe()},[])
 return id===null?null:id?<Club key={id} id={id}/>:<Login/>
}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')

