import {foldOpen,rememberFold,FoldChevron} from './personalFold'
import React from 'react'
import {Brain,Check,X,ChevronRight,Trophy,RefreshCw,ArrowRight,HelpCircle} from 'lucide-react'
import {db,type CatalogBeer} from './club'
import {BeerThumb} from './BeerControls'

type Question={position:number;kind:'country'|'style'|'finish'|'odd'|'label';beer_id:string;clue:string;options:string[]}
type Leader={place:number;member_id:string;nickname:string;points:number;answered:number}
type QuizState={day:string;total:number;answered:number;points:number;question:Question|null;leaders:Leader[]}
type Answer={explanation?:string;choice:number;correct_index:number;correct:boolean;beer_name:string;beer_type:string;state:QuizState}
const prompts:Record<Question['kind'],string>={country:'В какой стране производят это пиво?',style:'К какому семейству стилей относится это пиво?',finish:'Каким словом заканчивается название?',odd:'Какое пиво лишнее?',label:'Угадай напиток по этикетке и подсказкам'}
export function BeerExpertPanel({catalog,user,openBeer}:{catalog:CatalogBeer[];user:string;openBeer:(name:string,type?:string|null)=>void}){
 const [quiz,setQuiz]=React.useState<QuizState|null>(null),[result,setResult]=React.useState<Answer|null>(null)
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[expanded,setExpanded]=React.useState(false)
 const mounted=React.useRef(true),lock=React.useRef(false)
 const question=quiz?.question
 const product=React.useMemo(()=>question?catalog.find(b=>b.id===question.beer_id):undefined,[catalog,question?.beer_id])
 const load=React.useCallback(async(start=false,signal?:AbortSignal)=>{
  if(lock.current)return
  lock.current=true;setBusy(true);setError('')
  try{
   let request=db.rpc('beer_expert_state',{p_start:start})
   if(signal)request=request.abortSignal(signal)
   const {data,error}=await request
   if(error||!data)throw error||Error('missing quiz')
   if(mounted.current&&!signal?.aborted){setQuiz(data as QuizState);setResult(null)}
  }catch{if(mounted.current&&!signal?.aborted)setError('Не удалось загрузить викторину. Попробуй ещё раз.')}
  finally{lock.current=false;if(mounted.current&&!signal?.aborted)setBusy(false)}
 },[])
 React.useEffect(()=>{
  mounted.current=true
  const ctl=new AbortController()
  void load(false,ctl.signal)
  return ()=>{mounted.current=false;ctl.abort()}
 },[user,load])
 async function answer(i:number){
  if(!quiz||!question||lock.current||result)return
  lock.current=true;setBusy(true);setError('')
  try{
   const {data,error}=await db.rpc('beer_expert_answer',{p_day:quiz.day,p_position:question.position,p_choice:i+1+(['finish','odd'].includes(question.kind)?4:0)})
   if(error||!data)throw error||Error('missing answer')
   if(mounted.current)setResult(data as Answer)
  }catch{if(mounted.current)setError('Ответ не получен. Попробуй снова или обнови викторину.')}
  finally{lock.current=false;if(mounted.current)setBusy(false)}
 }
 const live=result?.state||quiz
 const total=live?.total??500
 const answered=live?.answered??0
 const points=live?.points??0
 const completed=!!quiz&&total>0&&quiz.answered>=total&&!question
 const leaders=live?.leaders||[]
 return <details className="card beer-expert personal-fold" open={foldOpen('BeerExpertPanel')} onToggle={e=>rememberFold('BeerExpertPanel',e.currentTarget.open)}>
  <summary className="match-title"><span className="match-title-icon"><Brain size={23}/></span><span className="fold-copy"><strong>Пивной эксперт</strong><small>500 вопросов в случайном порядке. Играй в своём темпе.</small></span><FoldChevron size={18}/></summary>
  <div className="expert-game">
   <div className="expert-meta"><span>Верных ответов</span><span><Trophy size={15}/> {points} / {total}</span></div>
   <div className="expert-steps" aria-label={'Ответов '+answered+' из '+total}><i className="done" style={{flex:"none",width:(total?answered/total*100:0)+"%"}}/></div>
   {question?<div className="expert-question" key={quiz?.day+':'+question.position}>
    <span className="expert-question-count">Вопрос {question.position} из {total}</span>
    <h3>{prompts[question.kind]}</h3>
    <div className={'expert-clue'+(question.kind==='label'?' expert-label':'')}>
     {product&&!['finish','odd'].includes(question.kind)&&<BeerThumb key={product.id} product={product}/>}
     <strong>{question.clue}</strong>
    </div>
    <div className="expert-options">{question.options.map((option,i)=>{
     const correct=result?.correct_index===i+1,wrong=result&&result.choice===i+1&&!correct
     return <button type="button" key={i} className={correct?'correct':wrong?'wrong':''} disabled={busy||!!result} onClick={()=>void answer(i)}><span>{String.fromCharCode(65+i)}</span><b>{option}</b>{correct?<Check size={19}/>:wrong?<X size={19}/>:null}</button>
    })}</div>
    {result&&<div className={'expert-answer '+(result.correct?'correct':'wrong')} role="status">
     <strong>{result.correct?'Верно! +1 балл':'Не угадал'}</strong>
     <p>Правильный ответ: {question.options[result.correct_index-1]}</p>{result.explanation&&<p>{result.explanation}</p>}
     <button className="expert-open" type="button" onClick={()=>openBeer(result.beer_name,result.beer_type)}>Подробнее о напитке <ArrowRight size={14}/></button>
     <button className="expert-primary" type="button" onClick={()=>{setQuiz(result.state);setResult(null)}}>{result.state.answered>=result.state.total?'Результат':'Следующий вопрос'} <ChevronRight size={17}/></button>
    </div>}
   </div>:<div className="expert-intro">
    <div className="expert-symbol">{completed?<Trophy size={33}/>:<HelpCircle size={33}/>}</div>
    <h3>{completed?'Все 500 вопросов пройдены!':quiz&&total===0?'Вопросы пока недоступны':'Проверь свои пивные знания'}</h3>
    <p>{completed?'Твой результат: '+points+' из '+total+'. Скоро будут новые вопросы.':quiz&&total===0?'В каталоге недостаточно подходящих данных.':'За каждый верный ответ — один балл. Прогресс сохраняется автоматически.'}</p>
    {!completed&&(!quiz||total>0)&&<button type="button" className="expert-primary" disabled={busy} onClick={()=>void load(true)}>{busy?'Загрузка…':'Начать викторину'} <ChevronRight size={17}/></button>}
    {completed&&<button className="expert-open" type="button" disabled={busy} onClick={()=>void load(false)}><RefreshCw size={14}/> Проверить новые вопросы</button>}
   </div>}
   {error&&<div className="tinder-error" role="status">{error}<button disabled={busy} type="button" onClick={()=>void load(!!question)}>Обновить викторину</button></div>}
  </div>
  <div className="expert-ranking-title"><h3><Trophy size={17}/> Знатоки клуба</h3><small>Эта неделя</small></div>
  {leaders.length?<div className="expert-ranking"><table><thead><tr><th scope="col">Место</th><th scope="col">Участник</th><th scope="col">Баллы</th></tr></thead><tbody>{leaders.slice(0,expanded?10:5).map(l=><tr key={l.member_id} className={l.member_id===user?'me':''}><td>{l.place}</td><td>{l.nickname}{l.member_id===user?' · ты':''}</td><td>{l.points}</td></tr>)}</tbody></table>{leaders.length>5&&<button className="expert-open" type="button" onClick={()=>setExpanded(v=>!v)}>{expanded?'Свернуть':'Показать топ-10'}</button>}</div>:<p className="expert-rank-empty">{quiz?'Пока нет ответов за эту неделю.':'Загружаем рейтинг…'}</p>}
 </details>
}
