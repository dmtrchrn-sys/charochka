// Confirmed variants only. Keep both source IDs for prices and historical events.
const pairs=[
 [
  [
   "0e8db81a-b8d3-4a41-b938-619a44cfe187",
   "Лидское Пилснер"
  ],
  [
   "7f516bdf-6709-4eb8-a52d-41bf1e8b6e06",
   "Лiдскае Pilsner"
  ]
 ],
 [
  [
   "0be08f71-29a4-4eff-97f4-638eef7091d3",
   "Leffe Blonde"
  ],
  [
   "200cb10a-fb6e-4677-9db0-1c830af80d95",
   "Leffe Blond"
  ]
 ],
 [
  [
   "394f9948-a22f-4c61-a61c-3e302169f90b",
   "Schofferhofer Hefeweizen"
  ],
  [
   "77ac7d7f-ec65-4988-80e2-6db4b89a0ab8",
   "Shofferhofer Hefeweizen"
  ]
 ],
 [
  [
   "c92f7a8a-f87d-462d-b28e-c5b1c13daea3",
   "Афанасий, ЭкоБир"
  ],
  [
   "28610301-6b15-4d59-a3ad-3ce2a57fb507",
   "Афанасий ЭкоBeer"
  ]
 ],
 [
  [
   "41842f9e-a58a-4250-9dc1-776b3a445ec4",
   "Панзер Михаил"
  ],
  [
   "d03533eb-4aa0-4950-9742-5e53aa60d7e2",
   "PANZER Михаил"
  ]
 ],
 [
  [
   "75d39f4a-00b2-428b-bd68-1e50f557d7b0",
   "Чибис Хэлл Мэн Сальса"
  ],
  [
   "fc6f1e4d-87c5-4b83-b9f4-fdc1ff769d9f",
   "Hell man salsa"
  ]
 ],
 [
  [
   "ef32b54b-f2cf-4e29-8a16-316c4012eaa7",
   "Чибис Хэлл Мэн: Кимчи"
  ],
  [
   "5f195207-7bcb-4cf7-b097-81756c032e33",
   "Hell man kimchi"
  ]
 ],
 [
  [
   "1be08e94-0048-4c89-bebe-c70e7e231388",
   "Четыре Пивовара Кислота Грейпфрут"
  ],
  [
   "7467f1e4-080d-43ac-9c56-fda3819f1a9c",
   "Кислота grapefruit"
  ]
 ]
]

import {catalogCompleteness,findDuplicateCandidates,type ReviewBeer} from './dotDuplicateReview.ts'
const ids=new Map<string,string>(),names=new Map<string,string>()
export const primaryId=(id:string)=>ids.get(id)||id
export const offerIds=(id:string)=>[id,...[...ids].filter(([,v])=>v===id).map(([k])=>k)]
export const primaryName=(name:string,type?:string|null)=>names.get((type||'')+'|'+name.trim().toLowerCase())||name
export function uniqueCatalog<T extends ReviewBeer & {dot_parent?:string|null}>(rows:T[]){
 const byId=new Map(rows.map(row=>[row.id,row]))
 ids.clear();names.clear()
 for(const [[key,label],[old,alias]] of pairs){
  ids.set(old,key);names.set('alcoholic|'+alias.toLowerCase(),label)
 }
 function link(key:string,old:string){
  const row=byId.get(key),other=byId.get(old)
  if(!row||!other||key===old)return
  const aliases=[...new Set([...(row.aliases||[]),other.name,...(other.aliases||[])])]
  if(row.name==='Лидское Пилснер')aliases.push('Лідскае Pilsner','Лидское Pilsner','Лидскае Пилснер','Лидское Пилзнер')
  const better=catalogCompleteness(other)>catalogCompleteness(row)?other:row
  const merged={...row,aliases}
  for(const field of ['brewery','country','style','abv'] as const)Object.assign(merged,{[field]:better[field]??row[field]??other[field]})
  byId.set(key,merged);byId.delete(old);ids.set(old,key)
  names.set((row.beer_type||'alcoholic')+'|'+other.name.toLowerCase(),row.name)
 }
 for(const [[key],[old]] of pairs)link(key,old)
 for(const row of rows)if(row.dot_parent)link(primaryId(row.dot_parent),row.id)
 for(const c of findDuplicateCandidates([...byId.values()])){
  const a=byId.get(c.a),b=byId.get(c.b)
  if(!a||!b||!a.brewery||!a.country||a.country!==b.country||a.abv==null||a.abv!==b.abv||a.brewery.toLowerCase()!==b.brewery?.toLowerCase()||!a.style||a.style!==b.style||a.beer_type==='other'||offerIds(a.id).length>1||offerIds(b.id).length>1)continue
  const cyrillic=(n:string)=>/[а-яё]/i.test(n)&&!/[a-z]/i.test(n)
  const keep=cyrillic(a.name)!==cyrillic(b.name)?(cyrillic(a.name)?a.id:b.id):c.preferred||[a.id,b.id].sort()[0]
  link(keep,keep===a.id?b.id:a.id)
 }
 return [...byId.values()]
}
export function minimumPrices(rows:{product:string,price:number|string}[]){
 const out=new Map<string,number>()
 for(const row of rows){
  const id=primaryId(row.product)
  out.set(id,Math.min(out.get(id)??Infinity,Number(row.price)))
 }
 return out
}
