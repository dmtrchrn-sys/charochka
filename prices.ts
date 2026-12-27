export type Offer={store_name:string,source:string,region:string,package:string,terms:string,ml:number,rub:number,observed:string}
export function priceGroups(rows:Offer[],moscow?:boolean){
 const groups=new Map<string,Map<string,Offer>>()
 for(const row of rows){
  if(!(moscow===undefined?(row.region==='Москва'||row.region.startsWith('Московская область, ')):moscow?row.region==='Москва':row.region.startsWith('Московская область, '))||!(row.rub>0))continue
  const key=JSON.stringify([row.ml,row.package.trim().toLowerCase(),row.terms.trim().toLowerCase()])
  const stores=groups.get(key)||new Map<string,Offer>()
  const store=row.region+'|'+row.store_name.trim().toLowerCase()
  if(!stores.has(store)||stores.get(store)!.observed<row.observed)stores.set(store,row)
  groups.set(key,stores)
 }
 return [...groups.entries()].map(([key,stores])=>{
  const offers=[...stores.values()].sort((a,b)=>a.rub-b.rub),mid=Math.floor(offers.length/2)
  const median=(Number(offers[mid].rub)+Number(offers[Math.floor((offers.length-1)/2)].rub))/2
  return {key,offers,median,first:offers[0]}
 }).sort((a,b)=>b.offers.length-a.offers.length||a.first.ml-b.first.ml)
}
