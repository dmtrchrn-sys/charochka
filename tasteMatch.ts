import type {CatalogBeer,Item} from './club'
import {selectScores,type ProfileKind} from './beerDna'
import {derive,flavors,labels,type Facts} from './beerCharacteristics'

export type MatchState={partner:string;type:ProfileKind;index:number}
export type Preference={value:number;n:number;direct:boolean;signals:string[]}
export type Match={product:CatalogBeer;left:Preference;right:Preference;rank:number}

type Feature={id:string;label:string;weight:number}
const own=(value:object,key:string)=>Object.prototype.hasOwnProperty.call(value,key)
function features(product:CatalogBeer,facts:Facts={}):Feature[]{
 const d=derive(product.style||'',product.name,product.beer_type||'')
 const family=facts.style_family||d.style_family,sub=facts.style_subtype||(!facts.style_family?d.style_subtype:null)
 const result:Feature[]=[]
 if(family&&family!=='other_beer'&&own(labels,family))result.push({id:'family:'+family,label:labels[family],weight:2})
 if(sub&&own(labels,sub))result.push({id:'sub:'+sub,label:labels[sub],weight:3})
 for(const tag of new Set(facts.flavor_tags||[]))if(own(flavors,tag))result.push({id:'tag:'+tag,label:flavors[tag],weight:2.5})
 return result
}
export function getMatchScores(items:Item[],catalog:CatalogBeer[],me:string,partner:string,type:ProfileKind){
 return {left:selectScores(items,catalog,me,type),right:selectScores(items,catalog,partner,type)}
}
function model(profile:ReturnType<typeof selectScores>,facts:Record<string,Facts>){
 const byFeature=new Map<string,{id:string;rating:number}[]>()
 for(const [id,{rating}] of profile.scores){
  const p=profile.byId.get(id)
  if(!p)continue
  for(const f of features(p,facts[id])){
   const entries=byFeature.get(f.id)||[]
   entries.push({id,rating});byFeature.set(f.id,entries)
  }
 }
 const mean=profile.scores.size?[...profile.scores.values()].reduce((a,b)=>a+b.rating,0)/profile.scores.size:0
 return {byFeature,mean,scores:profile.scores}
}
function predict(p:CatalogBeer,fs:Feature[],m:ReturnType<typeof model>):Preference|null{
 const direct=m.scores.get(p.id)
 if(direct)return direct.rating>=7?{value:direct.rating,n:1,direct:true,signals:[]}:null
 const votes=new Map<string,{rating:number;weight:number}>()
 const signals:string[]=[]
 for(const f of fs){
  const entries=m.byFeature.get(f.id)||[]
  if(entries.some(e=>e.rating>=7))signals.push(f.label)
  for(const e of entries){
   const old=votes.get(e.id)
   if(!old||old.weight<f.weight)votes.set(e.id,{rating:e.rating,weight:f.weight})
  }
 }
 if(!votes.size||!signals.length)return null
 let sum=0,weight=0
 for(const v of votes.values()){sum+=v.rating*v.weight;weight+=v.weight}
 const raw=sum/weight
 // Don't recommend a category whose observed ratings are low. One small personal-mean prior.
 const smoothed=(raw*votes.size+m.mean)/(votes.size+1)
 if(raw<7||smoothed<6.5)return null
 return {value:smoothed,n:votes.size,direct:false,signals:[...new Set(signals)]}
}
export function rankMatch(catalog:CatalogBeer[],profiles:ReturnType<typeof getMatchScores>,facts:Record<string,Facts>={},candidateIds?:Set<string>){
 if(!profiles.left.scores.size||!profiles.right.scores.size)return []
 const a=model(profiles.left,facts),b=model(profiles.right,facts)
 const result:Match[]=[]
 for(const p of catalog){
  if(p.beer_type!==profiles.left.type||p.dot_parent||candidateIds&&!candidateIds.has(p.id))continue
  const fs=features(p,facts[p.id]),left=predict(p,fs,a),right=predict(p,fs,b)
  if(!left||!right)continue
  const novelty=Number(!left.direct)+Number(!right.direct)
  const support=Math.min(left.direct?5:left.n,right.direct?5:right.n,5)
  const rank=.7*Math.min(left.value,right.value)+.3*(left.value+right.value)/2+.12*novelty+.04*support
  result.push({product:p,left,right,rank})
 }
 return result.sort((a,b)=>b.rank-a.rank||a.product.name.localeCompare(b.product.name,'ru')||a.product.id.localeCompare(b.product.id))
}
// A bounded shortlist avoids downloading characteristics/photos for the entire catalog.
export function matchFactIds(catalog:CatalogBeer[],profiles:ReturnType<typeof getMatchScores>,limit=40){
 const rated=new Set([...profiles.left.scores.keys(),...profiles.right.scores.keys()])
 if(!profiles.left.scores.size||!profiles.right.scores.size)return []
 const preliminary=rankMatch(catalog,profiles)
 // Also include promising one-sided style matches to allow verified taste overlap to change the ranking.
 const a=model(profiles.left,{}),b=model(profiles.right,{})
 const chosen=new Set(preliminary.slice(0,Math.floor(limit*.75)).map(m=>m.product.id))
 const rotation=catalog.filter(p=>p.beer_type===profiles.left.type&&!p.dot_parent&&!chosen.has(p.id)&&!rated.has(p.id))
  .map(p=>{const fs=features(p),l=predict(p,fs,a),r=predict(p,fs,b);return {p,value:Math.max(l?.value||0,r?.value||0)}})
  .sort((x,y)=>y.value-x.value||x.p.id.localeCompare(y.p.id))
 for(const {p} of rotation){if(chosen.size>=limit)break;chosen.add(p.id)}
 return [...new Set([...rated,...chosen])]
}
export function matchExplanation(m:Match){
 if(m.left.direct&&m.right.direct)return 'Оба уже оценили этот сорт на 7/10 или выше.'
 const common=m.left.signals.filter(s=>m.right.signals.includes(s))
 if(common.length)return 'Вам обоим близки: '+common.slice(0,3).join(', ')+'.'
 if(m.left.direct||m.right.direct)return 'Одному сорт уже понравился, другому близки его стиль или вкусовые ноты.'
 return 'Стиль или подтверждённые вкусовые ноты близки вам обоим.'
}
