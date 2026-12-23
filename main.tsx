import {loginEmail} from './login.ts'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {createClient} from '@supabase/supabase-js'
import {Beer,House,Users,Plus,UserRound,ArrowRight,LockKeyhole,Copy,LogOut} from 'lucide-react'
const ticket=new URLSearchParams(location.hash.slice(1)).get('invite')
if(ticket)history.replaceState(null,'',location.pathname)
const db=createClient('https://ijfflhydkqxjjbdzbrfs.supabase.co','sb_publishable_izS3IquM5LHdoKStr9YfIw_nWFgY5-h',{auth:{detectSessionInUrl:false}})
type Member={id:string,nickname:string,admin:boolean}
type Review={id:string,beer:string,note:string,rating:number,author:string,created_at:string}
const labels=['Лента','Клуб','Обзор','Профиль']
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
function Club({id}:{id:string}){
 const [page,P]=state(0),[members,U]=state<Member[]>([]),[list,L]=state<Review[]>([]),[rating,R]=state(7),[msg,M]=state(''),[busy,B]=state(false),[who,W]=state(id)
 async function load(){
 const [u,r]=await Promise.all([db.from('members').select('*'),db.from('reviews').select('*').order('created_at',{ascending:false})])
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
 R(7);go(0)
 }
 const person=(x:string)=>members.find(m=>m.id===x),user=person(who)
 const rows=page===3?list.filter(r=>r.author===who):list
 return <main className="pb-32">
 <header className="flex items-center gap-3 mb-10"><img width="40" src="icon.svg" alt=""/><h2>Чарочка</h2><small className="ml-auto">КЛУБ / 0.1</small></header>
 <h1>{page===3?user?.nickname:page===2?'Новый обзор':labels[page]}</h1>
 {page===3&&<><p>{user?.admin?'Администратор':'Участник'} · Обзоров {rows.length}</p>
 {who===id&&<div className="flex gap-5 my-5">{user?.admin&&<button onClick={async()=>{
 try{const {data}=await db.rpc('invite_link');if(!data)throw Error();await navigator.clipboard.writeText(location.origin+location.pathname+'#invite='+data);M('Ссылка для друзей скопирована')}catch{M('Не удалось скопировать приглашение')}}}><Copy size={16}/> Пригласить</button>}
 <button onClick={()=>db.auth.signOut({scope:'local'})}><LogOut size={16}/> Выйти</button></div>}</>}
 {msg&&<p role="status">{msg}</p>}
 {page===1&&members.map(m=><button className="card w-full" key={m.id} onClick={()=>go(3,m.id)}>{m.nickname}<ArrowRight className="ml-auto"/></button>)}
 {page===2?<form onSubmit={post}><label>ФИО<input required name="beer" maxLength={90} placeholder="Название пива и страна"/></label>
 <label>Особенность<textarea name="note" rows={4} maxLength={800} placeholder="Чем запомнилось?"/></label>
 <label>Оценка <strong className="float-right">{rating.toFixed(1).replace('.',',')} / 10</strong>
 <input type="range" min="0" max="10" step=".5" value={rating} onChange={e=>R(+e.target.value)}/></label>
 <button className="cta" disabled={busy}>Опубликовать</button></form>:page!==1&&<>
 {rows.map(r=><article key={r.id} className="card"><strong className="float-right">{r.rating} / 10</strong><button onClick={()=>go(3,r.author)}>{person(r.author)?.nickname}</button><h2 className="my-3">{r.beer}</h2><p className="whitespace-pre-wrap">{r.note}</p><small>{new Date(r.created_at).toLocaleDateString('ru-RU')}</small></article>)}
 {!rows.length&&<div className="card text-center"><Beer className="mx-auto my-4" size={42}/><h2>Обзоров пока нет</h2>{(page===0||who===id)&&<button className="cta" onClick={()=>go(2)}>Написать обзор</button>}</div>}</>}
 <nav>{[House,Users,Plus,UserRound].map((Icon,i)=><button key={i} aria-current={page===i} onClick={()=>go(i)}><Icon/>{labels[i]}</button>)}</nav>
 </main>
}
function App(){
 const [id,I]=state<string|null>(null)
 useEffect(()=>{const {data}=db.auth.onAuthStateChange((_,s)=>I(s?.user.id||''));return ()=>data.subscription.unsubscribe()},[])
 return id===null?null:id?<Club key={id} id={id}/>:<Login/>
}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')
