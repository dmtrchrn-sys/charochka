import {foldOpen,rememberFold,FoldChevron} from './personalFold'
import React from 'react'
import {ChevronDown,HeartHandshake,RefreshCw,UserRoundPlus,ArrowRight,Beer} from 'lucide-react'
import type {CatalogBeer,Item,Member} from './club'
import {BeerThumb} from './BeerControls'
import {formatAbv} from './abv'
import {useBeerFacts,type Reader} from './useBeerFacts'
import {getMatchScores,rankMatch,matchFactIds,matchExplanation,type MatchState} from './tasteMatch'

function MatchAvatar({member,choose=false}:{member?:Member,choose?:boolean}){
 return <span className={'match-avatar'+(choose?' match-avatar-select':'')} aria-hidden="true">
  {member?.avatar_photo?<img src={member.avatar_photo} alt=""/>:member?<span>{member.nickname.slice(0,1).toUpperCase()}</span>:<UserRoundPlus size={26}/>}
  {choose&&<i><ChevronDown size={12}/></i>}
 </span>
}
export function TasteMatchPanel({members,items,catalog,user,ready,error,read,state,onChange,openBeer}:{
 members:Member[];items:Item[];catalog:CatalogBeer[];user:string;ready:boolean;error:boolean;read:Reader;
 state:MatchState;onChange:(state:MatchState)=>void;openBeer:(name:string,type?:string|null)=>void
}){
 const me=members.find(m=>m.id===user)
 const others=React.useMemo(()=>members.filter(m=>m.id!==user).sort((a,b)=>a.nickname.localeCompare(b.nickname,'ru')),[members,user])
 const partner=others.find(m=>m.id===state.partner)
 const {type,index}=state
 const profiles=React.useMemo(()=>partner?getMatchScores(items,catalog,user,partner.id,type):null,[items,catalog,user,partner?.id,type])
 const factIds=React.useMemo(()=>profiles&&ready&&!error?matchFactIds(catalog,profiles):[],[catalog,profiles,ready,error])
 const facts=useBeerFacts(factIds,'profile',read)
 const base=React.useMemo(()=>profiles?rankMatch(catalog,profiles):[],[catalog,profiles])
 const matches=React.useMemo(()=>profiles&&facts?.data?rankMatch(catalog,profiles,facts.data):base,[catalog,profiles,facts?.data,base])
 const loading=!!partner&&(!ready||factIds.length>0&&!facts)
 const selected=partner&&ready&&!error&&!loading&&matches.length?matches[index%matches.length]:null
 const lack=!profiles?.left.scores.size||!profiles?.right.scores.size
 const message=error?'Не удалось загрузить оценки.':!partner?'Выбери собутыльника':loading?'Ищем совпадения…':lack?'Пока мало оценок у одного из вас.':'Пока нет подходящего варианта для вас обоих.'
 const preliminary=!!selected&&[selected.left,selected.right].some(p=>!p.direct&&p.n<3)
 return <details className="card taste-match personal-fold" open={foldOpen('TasteMatchPanel')} onToggle={e=>rememberFold('TasteMatchPanel',e.currentTarget.open)}>
  <summary className="match-title"><span className="match-title-icon"><HeartHandshake size={23}/></span><span className="fold-copy"><strong>Вкусовой мэтч</strong><small>Выбери собутыльника и найди пиво по вкусу обоим.</small></span><FoldChevron size={18}/></summary>
  <div className="match-type" role="group" aria-label="Тип пива для мэтча">
   <button type="button" aria-pressed={type==='alcoholic'} onClick={()=>onChange({...state,type:'alcoholic',index:0})}>Пиво</button>
   <button type="button" aria-pressed={type==='nonalcoholic'} onClick={()=>onChange({...state,type:'nonalcoholic',index:0})}>Б/А</button>
  </div>
  <div className="match-hero">
   <div className="match-people">
    <div className="match-person"><MatchAvatar member={me}/><b>{me?.nickname||'Ты'}</b><small>Ты</small></div>
    {selected?<button type="button" className="match-product" aria-label={'Открыть карточку '+selected.product.name} onClick={()=>openBeer(selected.product.name,selected.product.beer_type)}>
     <BeerThumb key={selected.product.id} product={selected.product}/>
     <strong>{selected.product.name}</strong>
     {selected.product.brewery&&<small>{selected.product.brewery}</small>}
     <span>{[selected.product.style,selected.product.abv!=null?formatAbv(selected.product):null].filter(Boolean).join(' · ')}</span>
     <span className="match-open">Карточка <ArrowRight size={13}/></span>
    </button>:<div role="status" className="match-placeholder"><Beer size={32}/><span>{message}</span></div>}
    <label className="match-person match-choice">
     <MatchAvatar member={partner} choose/>
     <b>{partner?.nickname||'Выбрать'}</b><small>{partner?'Собутыльник':'Участник'}</small>
     <select aria-label="Выбрать собутыльника" value={partner?.id||''} disabled={!others.length} onChange={e=>onChange({...state,partner:e.target.value,index:0})}>
      <option value="">Выбрать</option>{others.map(m=><option key={m.id} value={m.id}>{m.nickname}</option>)}
     </select>
    </label>
   </div>
   {selected&&<div className="match-context" aria-live="polite">
    <strong>{preliminary?'Предварительный мэтч':'Вкусовой мэтч'}</strong><p>{matchExplanation(selected)}</p>
   </div>}
   {!others.length&&<p className="match-note">Других участников пока нет.</p>}
   {partner&&facts?.failed&&<p className="match-note" role="status">Подбор по стилям: вкусовые характеристики недоступны.</p>}
   <button type="button" className="match-refresh" disabled={!selected||matches.length<2} onClick={()=>onChange({...state,index:index+1})}><RefreshCw size={17}/> Обновить выбор</button>
   {selected&&matches.length===1&&<p className="match-note">Пока найден один подходящий вариант.</p>}
  </div>
 </details>
}
