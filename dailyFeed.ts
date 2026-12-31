import type {Item} from './club'

// Feed arrives newest first. Keep each group where its latest publication appears.
export function dailyFeed(items:Item[]){
 const posts:{key:string,entries:Item[]}[]=[]
 const groups=new Map<string,Item[]>()
 for(const r of items){
  if(r.kind!=='checkin'){posts.push({key:r.id,entries:[r]});continue}
  const day=new Date(r.consumed_at||r.created_at)
  const key=r.author+':'+day.getFullYear()+'-'+day.getMonth()+'-'+day.getDate()
  const entries=groups.get(key)
  if(entries)entries.push(r)
  else{
   const first=[r]
   groups.set(key,first)
   posts.push({key,entries:first})
  }
 }
 return posts
}
export function dailyTotal(entries:Item[]){
 let portions=0,ml=0,missing=0,zero=0
 for(const r of entries){
  const n=r.quantity||1
  portions+=n
  if(!r.consumed_volume_ml)missing+=n
  else ml+=n*r.consumed_volume_ml
  if(r.beer_type==='nonalcoholic')zero+=n
 }
 return {portions,ml,missing,zero}
}
