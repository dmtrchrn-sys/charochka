import type {CatalogBeer,Item} from './club'
import {derive,labels,flavors,axes,level,type Facts} from './beerCharacteristics'
export type ProfileKind='alcoholic'|'nonalcoholic'
type Product=CatalogBeer&{dot_parent?:string|null}
// Style directions used only for the archetype.
export const dnaDirections=[
 {id:'ipa',label:'IPA',families:['ipa'],archetype:'Хмельной профессор',description:'Твои оценки особенно выделяют семейство IPA.',color:'#ffc35d'},
 {id:'lager',label:'Лагеры',families:['lager'],archetype:'Лагерный консерватор',description:'В личных оценках особенно выделяются лагеры.',color:'#eb9f62'},
 {id:'stout',label:'Стауты и портеры',families:['stout_porter'],archetype:'Стаутовый эстет',description:'Ты выше оцениваешь стауты и портеры.',color:'#a88cce'},
 {id:'sour',label:'Сауры',families:['sour'],archetype:'Кислотный аристократ',description:'Твои оценки выделяют семейство кислых стилей.',color:'#89b6a0'},
 {id:'ale',label:'Эли и пшеничное',families:['pale_ale','strong_ale','belgian','wheat'],archetype:'Элевый ценитель',description:'Твои оценки выделяют эли и пшеничные стили.',color:'#e5d398'}
] as const
export function stylePortrait(values:Map<string,number[]>,count:number,mean:number|null){
 const directions=dnaDirections.map(d=>{
  const samples=values.get(d.id)||[],n=samples.length,sum=samples.reduce((a,b)=>a+b,0)
  return {...d,n,average:count>=5&&n>=3?sum/n:null,rank:count>=5&&n>=3?(sum+3*(mean??0))/(n+3):null,stable:count>=10&&n>=5}
 })
 const ranked=directions.filter(d=>d.rank!==null).sort((a,b)=>b.rank!-a.rank!||b.n-a.n)
 const top=ranked[0],next=ranked[1]
 let archetype={title:'Портрет формируется',description:'ДНК уточняется по мере появления оценок разных сортов.',preliminary:true}
 if(top&&mean!==null&&top.rank!>=mean+.25&&(!next||top.rank!-next.rank!>=.25)){
  archetype={title:top.archetype,description:top.description,preliminary:!top.stable}
 }else if(ranked.length>=3&&ranked.filter(d=>d.stable).length>=3&&ranked[0].rank!-ranked[ranked.length-1].rank!<.65){
  archetype={title:'Всеядный критик',description:'Несколько разных семейств стилей получают сопоставимые оценки.',preliminary:false}
 }
 const known=directions.reduce((s,d)=>s+d.n,0)
 return {directions,archetype,known}
}
// Taste axes use only explicit catalog flavor tags, not assumptions from styles.
export const tasteDirections=[
 {id:'hops',label:'Хмелевое',tags:['hoppy','herbal']},
 {id:'fruit',label:'Фруктовое',tags:['fruity','berry','citrus','tropical']},
 {id:'acid',label:'Кислое',tags:['sour']},
 {id:'roast',label:'Жареное',tags:['roasted','coffee_chocolate']},
 {id:'malt',label:'Солодовое',tags:['malty','grainy','caramel']}
] as const
export function tastePortrait(values:Map<string,number[]>,count:number){
 return {directions:tasteDirections.map(d=>{
  const samples=values.get(d.id)||[],n=samples.length
  return {...d,n,average:count>=5&&n>=3?samples.reduce((a,b)=>a+b,0)/n:null,stable:count>=10&&n>=5}
 })}
}
const styleColors:Record<string,string>={
 ipa:'#ffc35d',lager:'#eb9f62',stout_porter:'#a88cce',sour:'#89b6a0',
 wheat:'#e5d398',pale_ale:'#d9aa78',belgian:'#d0a5c6',strong_ale:'#c9867c',
 other_beer:'#96a7ae',unknown:'#90877a'
}
const norm=(s:string)=>s.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()
export function selectScores(items:Item[],catalog:Product[],user:string,type:ProfileKind){
 const byId=new Map(catalog.map(p=>[p.id,p]))
 const aliases=new Map<string,Set<string>>()
 function canonical(id:string){
  const seen=new Set<string>()
  let p=byId.get(id)
  while(p?.dot_parent){
   if(p.beer_type!==type||seen.has(p.id))return
   seen.add(p.id)
   p=byId.get(p.dot_parent)
  }
  return p?.beer_type===type?p:undefined
 }
 for(const p of catalog){
  if(p.beer_type!==type)continue
  const id=canonical(p.id)?.id
  for(const name of [p.name,...(p.aliases||[])]){
   const k=norm(name)
   if(!k)continue
   if(!aliases.has(k))aliases.set(k,new Set())
   aliases.get(k)!.add(id||'')
  }
 }
 const scores=new Map<string,{rating:number,time:number,id:string}>()
 for(const x of items){
  if(x.author!==user||!['review','rating'].includes(x.kind)||x.rating==null||!Number.isFinite(x.rating)||x.rating<0||x.rating>10)continue
  const names=aliases.get(norm(x.beer||''))
  const id=x.beer_id||(x.beer_type===type&&names?.size===1?[...names][0]:null)
  const p=id&&canonical(id)
  if(!p)continue
  const old=scores.get(p.id),time=Date.parse(x.score_changed_at||x.created_at)
  if(!old||time>old.time||time===old.time&&x.id>old.id)scores.set(p.id,{rating:x.rating,time,id:x.id})
 }
 return {scores,byId,type}
}
export function calculateDna(items:Item[],catalog:Product[],user:string,type:ProfileKind,facts:Record<string,Facts>={}){
 return summarize(selectScores(items,catalog,user,type),facts)
}
export function summarize({scores,byId,type}:ReturnType<typeof selectScores>,facts:Record<string,Facts>={}){
 const count=scores.size
 const mean=count?[...scores.values()].reduce((s,x)=>s+x.rating,0)/count:null
 const groups=new Map<string,Map<string,number[]>>()
 const coverage=new Map<string,number>()
 const directions=new Map<string,number[]>()
 const tastes=new Map<string,number[]>()
 const styleSamples=new Map<string,number[]>()
 for(const [id,{rating}] of scores){
  const p=byId.get(id)!,f=facts[id]||{},d=derive(p.style||'',p.name,type)
  function add(group:string,...values:(string|null|undefined)[]){
   const keys=new Set(values.filter((v):v is string=>!!v))
   if(!keys.size)return
   coverage.set(group,(coverage.get(group)||0)+1)
   if(!groups.has(group))groups.set(group,new Map())
   const g=groups.get(group)!
   for(const k of keys)g.set(k,[...(g.get(k)||[]),rating])
  }
  const family=f.style_family||d.style_family
  add('Стили',family&&labels[family])
  const familyKey=family&&Object.prototype.hasOwnProperty.call(styleColors,family)?family:'unknown'
  styleSamples.set(familyKey,[...(styleSamples.get(familyKey)||[]),rating])
  const tags=new Set(f.flavor_tags||[])
  for(const axis of tasteDirections){
   if(axis.tags.some(tag=>tags.has(tag)))tastes.set(axis.id,[...(tastes.get(axis.id)||[]),rating])
  }
  const direction=dnaDirections.find(d=>(d.families as readonly string[]).includes(family||''))
  if(direction)directions.set(direction.id,[...(directions.get(direction.id)||[]),rating])
  const sub=f.style_subtype||(!f.style_family?d.style_subtype:null)
  if(sub&&labels[sub])add('Подстили',labels[sub])
  add('Вкусы',...(f.flavor_tags||[]).map(k=>flavors[k]))
  if(type==='alcoholic'&&p.abv!=null&&!p.abv_ceiling)add('Крепость',p.abv<4.5?'До 4,5%':p.abv<5.5?'4,5–<5,5%':p.abv<7?'5,5–<7%':'От 7%')
  for(const [name,value] of [['Цвет',f.color||d.color],['Фильтрация',f.filtration||d.filtration],['Пастеризация',f.pasteurization||d.pasteurization],['Брожение',f.fermentation]])if(value&&name)add(name,labels[value])
  for(const axis of axes)add(labels[axis],level[f.sensory?.[axis]||0])
  add('Производители',f.short_brewery||p.brewery?.trim())
  add('Страны',p.country?.trim())
 }
 function rows(group:string){
  return [...(groups.get(group)||new Map<string,number[]>())].map(([label,values])=>{
   const n=values.length,sum=values.reduce((a,b)=>a+b,0)
   return {label,n,average:sum/n,rank:(sum+3*(mean??0))/(n+3),stable:count>=10&&n>=5}
  }).filter(r=>count>=5&&r.n>=3).sort((a,b)=>b.rank-a.rank||b.n-a.n||a.label.localeCompare(b.label,'ru'))
 }
 const styleCircles=[...styleSamples].map(([id,values])=>({
  id,label:id==='unknown'?'Стиль не уточнён':labels[id],
  color:styleColors[id],n:values.length,average:values.reduce((a,b)=>a+b,0)/values.length
 })).sort((a,b)=>b.n-a.n||a.label.localeCompare(b.label,'ru'))
 return {count,mean,coverage,rows,portrait:stylePortrait(directions,count,mean),tastePortrait:tastePortrait(tastes,count),styleCircles}
}
