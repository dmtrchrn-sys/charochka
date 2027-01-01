import React from 'react'
import {Compass,ChevronRight} from 'lucide-react'
import {db,type CatalogBeer,type Item} from './club'
import {BeerThumb} from './BeerControls'
import {formatAbv} from './abv'
import {foldOpen,rememberFold,FoldChevron} from './personalFold'
import {parse,navigate,type Prices} from './navigator'
import {canonicalVotes} from './beerTinder'
import {ownVotes} from './BeerTinderPanel'
import {offerIds,primaryId} from './duplicates'
import {priceGroups,type Offer} from './prices'
import type {Facts} from './beerCharacteristics'
import type {ProfileKind} from './beerDna'
async function getFacts(signal:AbortSignal){
 const result:Record<string,Facts>={}
 for(let offset=0;;offset+=800){
  const {data,error}=await db.from('beer_characteristics').select('beer_id,style_family,style_subtype,color,filtration,pasteurization,flavor_tags,sensory').eq('schema_version',1).order('beer_id').range(offset,offset+799).abortSignal(signal)
  if(error||!data)throw Error()
  for(const f of data)result[f.beer_id]=f
  if(data.length<800)return result
 }
}
async function getPrices(cat:CatalogBeer[],signal:AbortSignal){
 const ids=[...new Set(cat.flatMap(b=>offerIds(b.id)))],offers:Record<string,Offer[]>={},prices:Prices={}
 async function worker(){
  while(ids.length){
   const {data,error}=await db.rpc('navigator_prices',{ids:ids.splice(0,300)}).abortSignal(signal)
   if(error||!data)throw Error()
   Object.assign(offers,data)
  }
 }
 await Promise.all([worker(),worker(),worker()])
 for(const b of cat){
  const g=priceGroups(offerIds(b.id).flatMap(id=>offers[id]||[]))[0]
  if(g)prices[b.id]={rub:g.median,ml:g.first.ml}
 }
 return prices
}
type State={text:string,type:ProfileKind,rows?:ReturnType<typeof navigate>,tags?:string[],extra?:ReturnType<typeof navigate>,offset:number,notice?:string}
export function NavigatorPanel({catalog,items,user,ready,openBeer,memory}:{catalog:CatalogBeer[],items:Item[],user:string,ready:boolean,openBeer:(name:string,type?:string|null)=>void,memory:React.MutableRefObject<State|null>}){
 const input=React.useRef<HTMLTextAreaElement>(null)
 const [s,set]=React.useState<State>(memory.current||{text:'',type:'alcoholic',offset:0})
 const [busy,wait]=React.useState(false),ctl=React.useRef<AbortController|null>(null)
 function save(next:State){memory.current=next;set(next)}
 React.useEffect(()=>()=>ctl.current?.abort(),[])
 function reset(text:string,type=s.type){save({text,type,offset:0})}
 async function run(){
  const c=new AbortController();ctl.current=c;wait(true)
  const timer=setTimeout(()=>c.abort(),18000)
  try{
   const q=parse(s.text,catalog,s.type),needs=q.price!=null||q.yes.includes('cheap')
   const [facts,votes,prices]=await Promise.all([getFacts(c.signal).catch(()=>null),ownVotes(user,c.signal).catch(()=>null),needs?getPrices(catalog.filter(b=>b.beer_type===q.type),c.signal).catch(()=>null):Promise.resolve({})])
   if(c.signal.aborted||!prices)throw Error('Не удалось загрузить данные. Повтори подбор.')
   const likes=new Map([...canonicalVotes(votes||[],primaryId)].map(([id,v])=>[id,v.liked]))
   const rows=navigate(q,catalog,items,user,facts||{},likes,prices)
   const extra=rows.length<3?navigate(q,catalog,items,user,facts||{},likes,prices,true).filter(x=>x.approx):[]
   save({...s,type:q.type,tags:q.tags,rows,extra,offset:0,notice:[!facts?'Характеристики недоступны, использованы данные каталога.':'',!votes?'Лайки не загрузились.':''].join(' ').trim()})
  }catch(e){save({...s,rows:undefined,tags:undefined,notice:(e as Error).message})}
  finally{clearTimeout(timer);wait(false)}
 }
 return <details className="card nav-beer personal-fold" open={foldOpen('navigator')} onToggle={e=>rememberFold('navigator',e.currentTarget.open)}>
 <summary className="match-title"><span className="match-title-icon"><Compass size={23}/></span><span className="fold-copy"><strong>Пивной навигатор</strong><small>Опиши вкус и получи до трёх вариантов из каталога.</small></span><FoldChevron size={18}/></summary>
 <div className="match-type">{(['alcoholic','nonalcoholic'] as const).map(t=><button key={t} disabled={busy} aria-pressed={s.type===t} onClick={()=>reset(s.text,t)}>{t==='alcoholic'?'Пиво':'Б/А'}</button>)}</div>
 <textarea ref={input} disabled={busy} aria-label="Какого пива хочется?" placeholder="Например, светлый лагер до 200 ₽" rows={3} maxLength={240} value={s.text} onChange={e=>reset(e.target.value)}/>
 <div className="navigator-ideas">{['Без горечи','До 200 ₽','Пшеничное','До 5%','На мой вкус'].map(x=><button key={x} disabled={busy} onClick={()=>reset((s.text+' '+x).trim())}>{x}</button>)}{s.text&&<button disabled={busy} onClick={()=>reset('')}>Очистить</button>}</div>
 <button className="expert-primary" disabled={!ready||busy||!s.text.trim()} onClick={run}>{busy?'Подбираю…':'Подобрать пиво'}</button>
 <div aria-live="polite">{s.tags&&<p>Учтено · {s.tags.join(' · ')}</p>}{s.notice&&<p>{s.notice}</p>}
 {s.rows?.length===0&&<p>Точных совпадений нет. Измени условие или убери ограничение.</p>}
 {s.rows&&s.rows.length>0&&s.rows.length<3&&<p>Подходит только {s.rows.length} из 3.</p>}
 {s.rows?.slice(s.offset,s.offset+3).map(({b,price,why,missing,approx})=><button className="navigator-result" key={b.id} onClick={()=>openBeer(b.name,b.beer_type)}><BeerThumb product={b}/><span><strong>{b.name}</strong>{approx&&<small>Ориентир по стилю или названию · вкус не подтверждён</small>}<small>{[b.style,b.abv!=null&&formatAbv(b),b.brewery,b.country].filter(Boolean).join(' · ')}</small>{price&&<small>≈ {price.rub} ₽ · {price.ml} мл</small>}<em>{why.join(' · ')}</em>{missing.length>0&&<small>Не подтверждено · {missing.join(", ")}</small>}</span><ChevronRight size={16}/></button>)}
 {s.rows&&!!s.extra?.length&&<button type="button" className="expert-open" onClick={()=>save({...s,rows:[...s.rows!,...s.extra!],extra:[]})}>Показать похожие по названию и стилю</button>}
 {s.rows&&s.rows.length>3&&<button className="expert-open" onClick={()=>save({...s,offset:s.offset+3>=s.rows!.length?0:s.offset+3})}>{s.offset+3>=s.rows.length?'К первым вариантам':'Обновить подборку'}</button>}
 {s.rows&&<button type="button" className="expert-open" onClick={()=>{const el=input.current;if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);el.scrollIntoView({block:'center'})}}}>Дополнить запрос</button>}</div>
 </details>
}
