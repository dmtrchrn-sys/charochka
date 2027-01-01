import {createClient} from '@supabase/supabase-js'
export const db=createClient('https://ijfflhydkqxjjbdzbrfs.supabase.co','sb_publishable_izS3IquM5LHdoKStr9YfIw_nWFgY5-h',{
 auth:{detectSessionInUrl:false},
 global:{fetch:(input,init)=>{
  // Bound stalled reads including the response body on WebKit.
  if(init?.signal || typeof AbortSignal.timeout!=='function')return fetch(input,init)
  return fetch(input,{...init,signal:AbortSignal.timeout(init?.method==='GET'?12000:25000)})
 }}
})
export type Member={last_seen_at?:string|null,id:string,nickname:string,admin:boolean,avatar?:string,avatar_photo?:string|null}
export type Review={id:string,beer:string,note:string,rating:number,author:string,created_at:string}
export type Item={score_changed_at?:string|null,beer_id?:string|null}&Details&Pick<Review,'id'|'author'|'created_at'>&{kind:'review'|'rating'|'comment'|'checkin',beer:string|null,rating:number|null,note:string|null,review_id?:string,parent_event_id?:string,drink_type?:string}
export type CatalogBeer={dot_parent?:string|null,abv_ceiling?:boolean,aliases?:string[],id:string,name:string,brewery:string|null,country:string|null,style:string|null,abv:number|null,beer_type:string|null,barcode:string|null,photo?:string|null,created_at:string,updated_at:string,created_by:string|null}
export type Wish={id:string,name:string,beer_type:string|null,created_at:string}
export const beerKey=(name:string,type?:string|null)=>name.trim().replace(/\s+/g,' ').normalize('NFC').toLocaleLowerCase('ru-RU')+'|'+(type||'')
export type Details={consumed_volume_ml?:number|null,quantity?:number|null,consumed_at?:string|null,beer_type?:'other'|'alcoholic'|'nonalcoholic'|null,country?:string,brewery?:string,style?:string,price?:number,abv?:number,volume_ml?:number,expectation?:'below'|'met'|'above',has_photo?:boolean}
export type BeerKind='other'|'alcoholic'|'nonalcoholic'|'unknown'
export const scoreText=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:1})+' / 10'
export function beerScores(list:Item[]){
 const groups=new Map<string,Map<string,Item>>()
 for(const x of list){
  if(!x.beer||x.rating==null||!['review','rating'].includes(x.kind))continue
  const key=beerKey(x.beer,x.beer_type)
  if(!groups.has(key))groups.set(key,new Map())
  const people=groups.get(key)!,prev=people.get(x.author)
  if(!prev||Date.parse(x.score_changed_at||x.created_at)>Date.parse(prev.score_changed_at||prev.created_at))people.set(x.author,x)
 }
 return new Map([...groups].map(([key,people])=>{
  const rows=[...people.values()]
  return [key,{people,name:rows[0].beer!,type:rows[0].beer_type||null,count:rows.length,average:rows.reduce((sum,x)=>sum+Number(x.rating),0)/rows.length}] as const
 }))
}

export const readBeerFacts:import('./useBeerFacts').Reader=async(ids,fields,signal)=>{
 const {data,error}=await db.from('beer_characteristics').select(fields).in('beer_id',ids).abortSignal(signal)
 if(error||!data)throw error||Error('Missing response')
 return data as unknown as (import('./beerCharacteristics').Facts&{beer_id:string,schema_version:number})[]
}
