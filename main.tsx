import {loginEmail} from './login.ts'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import {RefreshCw,House,Users,Plus,UserRound,ArrowRight,LockKeyhole,Copy,LogOut} from 'lucide-react'
const ticket=new URLSearchParams(location.hash.slice(1)).get('invite')
if(ticket)history.replaceState(null,'',location.pathname)
const db=createClient('https://ijfflhydkqxjjbdzbrfs.supabase.co','sb_publishable_izS3IquM5LHdoKStr9YfIw_nWFgY5-h',{auth:{detectSessionInUrl:false}})
type Member={id:string,nickname:string,admin:boolean}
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
 <img className="mx-auto w-20 -rotate-6" src="icon.svg" alt=""/>
 <h1 className="text-5xl mt-5">Чарочка</h1><p className="tracking-[.24em] text-xs mt-3 uppercase">Закрытый пивной клуб</p>
 <form onSubmit={submit} className="text-left mt-8">
 <h2>{join?'Вступить в клуб':'Вход в клуб'}</h2>
 <label>Имя в клубе<input autoCapitalize="none" autoComplete="username" required pattern="[A-Za-zА-Яа-яЁё0-9_]{3,24}" name="login" placeholder="Например, Митрич" title="3–24 символа, русские и английские буквы, цифры и _"/></label>
 {join&&<p className="text-sm">Это имя увидят участники клуба. Используйте его для входа.</p>}
 <label>Пароль<input type="password" autoComplete={join?'new-password':'current-password'} required name="password" minLength={6} maxLength={72} placeholder="От 6 символов"/></label>
 {msg&&<p role="alert">{msg}</p>}
 <button className="cta" disabled={busy}>{busy?'Подождите…':join?'Создать профиль':'Войти'} <ArrowRight size={19}/></button>
 </form>
 {ticket?<button className="mt-5" onClick={()=>{J(!join);M('')}}>{join?'Уже в клубе? Войти':'Создать профиль'}</button>:<p className="flex justify-center items-center gap-2 mt-6 text-sm"><LockKeyhole size={15}/>Регистрация по приглашению</p>}
 </main>
}
function Avatar({name}:{name:string}){
 return <span aria-hidden className="avatar">{name.slice(0,1).toUpperCase()}</span>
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
function ReviewCard({r,name,open}:{r:Review,name:string,open:()=>void}){
 const [expanded,toggle]=state(false)
 const long=r.note.length>240||r.note.split('\n').length>5
 return <article className="review">
 <div className="byline"><button onClick={open}><Avatar name={name}/><span>{name}</span></button>
 <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})}</time></div>
 <div className="beer-title"><h2>{r.beer}</h2><div className="score">{r.rating.toLocaleString('ru-RU')}<span> / 10</span></div></div>
 {r.note&&<p className={long&&!expanded?'fold':''}>{r.note}</p>}
 {long&&<button className="more" aria-expanded={expanded} onClick={()=>toggle(!expanded)}>{expanded?'Свернуть':'Читать целиком'}</button>}
 </article>
}
function Club({id}:{id:string}){
 const [page,P]=state(0),[members,U]=state<Member[]>([]),[list,L]=state<Review[]>([]),[rating,R]=state(7),[msg,M]=state(''),[busy,B]=state(false),[who,W]=state(id)
 const [filter,setFilter]=state(0),[loading,setLoading]=state(true),[failed,setFailed]=state(false)
 async function load(){
 setLoading(true)
 const [u,r]=await Promise.all([db.from('members').select('*'),db.from('reviews').select('*').order('created_at',{ascending:false})])
 setLoading(false);setFailed(!!(u.error||r.error))
 if(u.error||r.error)return M('Не удалось загрузить данные. Обновите страницу.')
 U(u.data);L(r.data)
 }
 useEffect(()=>{void load()},[])
 function go(i:number,user=id){M('');P(i);W(user);window.scrollTo(0,0);if(i!==2)void load()}
 async function post(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();B(true)
 const f=new FormData(e.currentTarget)
 const {error}=await db.from('reviews').insert({beer:String(f.get('beer')).trim(),note:f.get('note'),rating})
 B(false);if(error)return M('Не удалось сохранить обзор. Проверьте название и соединение.')
 setFilter(0);R(7);go(0)
 }
 const person=(x:string)=>members.find(m=>m.id===x),user=person(who)
 const mine=page===0&&filter===2
 const rows=page===3||mine?list.filter(r=>r.author===(mine?id:who)):page===0&&filter===1?[...list].sort((a,b)=>b.rating-a.rating):list
 const me=person(id)?.nickname||'Я'
 return <main className="club">
 <header><button className="brand" onClick={()=>go(0)}><img width="34" src="icon.svg" alt=""/>Чарочка</button>
 <button aria-label="Мой профиль" onClick={()=>go(3)}><Avatar name={me}/></button></header>
 <div className="heading"><h1>{page===3?user?.nickname||'Профиль':page===2?'Новый обзор':page===0?'Лента клуба':labels[page]}</h1>
 {page===0&&<button className="refresh" onClick={()=>{M('');void load()}} disabled={loading} aria-label="Обновить ленту"><RefreshCw size={18}/></button>}</div>
 {page===0&&<div className="filters" role="group" aria-label="Обзоры">{['Свежие','Лучшие','Мои'].map((name,i)=><button key={i} aria-pressed={filter===i} onClick={()=>setFilter(i)}>{name}</button>)}</div>}
 {page===3&&<><p>{user?.admin?'Администратор':'Участник'} · Обзоров {rows.length}</p>
 {who===id&&<div className="flex gap-5 my-5">{user?.admin&&<button onClick={async()=>{
 try{const {data}=await db.rpc('invite_link');if(!data)throw Error();await navigator.clipboard.writeText(location.origin+location.pathname+'#invite='+data);M('Ссылка для друзей скопирована')}catch{M('Не удалось скопировать приглашение')}}}><Copy size={16}/> Пригласить</button>}
 <button onClick={()=>db.auth.signOut({scope:'local'})}><LogOut size={16}/> Выйти</button></div>}</>}
 {msg&&<p role="status">{msg}</p>}
 {page===1&&members.map(m=><button className="card w-full member" key={m.id} onClick={()=>go(3,m.id)}><Avatar name={m.nickname}/>{m.nickname}<ArrowRight className="ml-auto"/></button>)}
 {page===2?<form onSubmit={post}><label>ФИО<input required name="beer" maxLength={90} placeholder="Название пива и страна"/></label>
 <label>Особенность<textarea name="note" rows={4} maxLength={800} placeholder="Чем запомнилось?"/></label>
 <label>Оценка <strong className="float-right">{rating.toFixed(1).replace('.',',')} / 10</strong>
 <input type="range" min="0" max="10" step=".5" value={rating} onChange={e=>R(+e.target.value)}/></label>
 <button className="cta" disabled={busy}>Опубликовать</button></form>:page!==1&&<>
 {rows.map(r=><ReviewCard key={r.id} r={r} name={person(r.author)?.nickname||'Участник'} open={()=>go(3,r.author)}/>)}
 {!rows.length&&(loading?<p className="my-8 text-center">Загружаем обзоры…</p>:!failed&&<div className="empty"><ToastArt/>
 <h2>{page===3&&who!==id?'Обзоров пока нет':list.length?'Твой первый обзор':'За первый обзор!'}</h2>
 {(page===0||who===id)&&<><p>Что пробовал в последнее время? Поделись впечатлениями с клубом.</p>
 <button className="cta" onClick={()=>go(2)}><Plus size={20}/>Написать обзор</button></>}</div>)}</>}
 <nav aria-label="Разделы">{[House,Users,Plus,UserRound].map((Icon,i)=><button key={i} aria-current={page===i?'page':undefined} onClick={()=>go(i)}><span><Icon size={22}/></span>{labels[i]}</button>)}</nav>
 </main>
}
function App(){
 const [id,I]=state<string|null>(null)
 useEffect(()=>{const {data}=db.auth.onAuthStateChange((_,s)=>I(s?.user.id||''));return ()=>data.subscription.unsubscribe()},[])
 return id===null?null:id?<Club key={id} id={id}/>:<Login/>
}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')
