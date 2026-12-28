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
   "28610301-6b15-4d59-a3ad-3ce2a57fb507",
   "Афанасий ЭкоBeer"
  ],
  [
   "c92f7a8a-f87d-462d-b28e-c5b1c13daea3",
   "Афанасий, ЭкоБир"
  ]
 ],
 [
  [
   "d03533eb-4aa0-4950-9742-5e53aa60d7e2",
   "PANZER Михаил"
  ],
  [
   "41842f9e-a58a-4250-9dc1-776b3a445ec4",
   "Панзер Михаил"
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
const ids=new Map(pairs.map(([[id],[old]])=>[old,id]))
const names=new Map(pairs.map(([[,name],[,old]])=>[old.toLowerCase(),name]))
export const primaryId=(id:string)=>ids.get(id)||id
export const offerIds=(id:string)=>pairs.find(([[key]])=>key===id)?.map(([key])=>key)||[id]
export const primaryName=(name:string,type?:string|null)=>type==='alcoholic'?names.get(name.trim().toLowerCase())||name:name
export function uniqueCatalog<T extends {id:string,name:string,aliases?:string[]}>(rows:T[]){
 const byId=new Map(rows.map(row=>[row.id,row]))
 for(const [[key],[old]] of pairs){
  const row=byId.get(key),other=byId.get(old)
  if(!row||!other)continue
  const aliases=[...new Set([...(row.aliases||[]),other.name,...(other.aliases||[])])]
  if(row.name==='Лидское Пилснер')aliases.push('Лідскае Pilsner','Лидское Pilsner','Лидскае Пилснер','Лидское Пилзнер')
  byId.set(key,{...row,aliases})
  byId.delete(old)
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
