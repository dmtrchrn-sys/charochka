import type {CatalogBeer} from './club'
import type {ProfileKind} from './beerDna'
export type SwipeVote={beer_id:string;liked:boolean;voted_at:string}
export type SwipeTotal={beer_id:string;likes:number;dislikes:number}
export const swipeDirection=(dx:number,dy:number):boolean|null=>Math.abs(dx)>=65&&Math.abs(dx)>Math.abs(dy)*1.25?dx>0:null
function hash(s:string){let n=2166136261;for(let i=0;i<s.length;i++){n^=s.charCodeAt(i);n=Math.imul(n,16777619)}return n>>>0}
export function canonicalVotes(votes:SwipeVote[],canonical:(id:string)=>string){
 const byId=new Map<string,SwipeVote>()
 for(const v of votes){const id=canonical(v.beer_id),old=byId.get(id);if(!old||Date.parse(v.voted_at)>Date.parse(old.voted_at)||v.voted_at===old.voted_at&&v.beer_id>old.beer_id)byId.set(id,v)}
 return byId
}
export function tinderDeck(catalog:CatalogBeer[],votes:SwipeVote[],type:ProfileKind,user:string,canonical:(id:string)=>string=(id)=>id){
 const seen=canonicalVotes(votes,canonical)
 return catalog.filter(b=>b.beer_type===type&&!b.dot_parent&&!seen.has(b.id)).sort((a,b)=>hash(user+'|'+a.id)-hash(user+'|'+b.id)||a.id.localeCompare(b.id))
}
export function tinderRank(catalog:CatalogBeer[],totals:SwipeTotal[],type:ProfileKind,canonical:(id:string)=>string=(id)=>id){
 const products=new Map(catalog.filter(p=>p.beer_type===type&&!p.dot_parent).map(p=>[p.id,p]))
 const byId=new Map<string,{product:CatalogBeer;likes:number;dislikes:number}>()
 for(const t of totals){
  const id=canonical(t.beer_id),product=products.get(id)
  if(!product)continue
  const current=byId.get(id)||{product,likes:0,dislikes:0}
  current.likes+=Number.isSafeInteger(Number(t.likes))&&Number(t.likes)>=0?Number(t.likes):0
  current.dislikes+=Number.isSafeInteger(Number(t.dislikes))&&Number(t.dislikes)>=0?Number(t.dislikes):0
  byId.set(id,current)
 }
 const all=[...byId.values()]
 const top=(key:'likes'|'dislikes')=>all.filter(x=>x[key]>0).sort((a,b)=>b[key]-a[key]||a.product.name.localeCompare(b.product.name,'ru')||a.product.id.localeCompare(b.product.id)).slice(0,5)
 return {likes:top('likes'),dislikes:top('dislikes')}
}
