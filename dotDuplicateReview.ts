import {fold} from './search.ts'
export type ReviewBeer={id:string,name:string,aliases?:string[]|null,brewery?:string|null,country?:string|null,style?:string|null,abv?:number|null,beer_type?:string|null,photo?:string|null}
const normalized=(s:string)=>fold(s.replace(/і/g,'и').replace(/ё/g,'е')).replace(/pilsner|pilzner|pilsener/g,'pils').replace(/^pivo/,'')
function distinctiveNames(p:ReviewBeer){
 const name=normalized(p.name)
 return [...new Set([name,...(p.aliases||[]).map(normalized).filter(v=>v.length>=Math.ceil(name.length*.75))])]
}
export function duplicateEvidence(a:ReviewBeer,b:ReviewBeer){
 if(a.id===b.id||!a.beer_type||a.beer_type!==b.beer_type)return null
 if(a.abv!=null&&b.abv!=null&&Math.abs(Number(a.abv)-Number(b.abv))>.2)return null
 if(a.country&&b.country&&normalized(a.country)!==normalized(b.country))return null
 const aa=distinctiveNames(a),bb=distinctiveNames(b)
 const matched=(aa[0]?.length>=6&&bb.includes(aa[0]))||(bb[0]?.length>=6&&aa.includes(bb[0]))
 if(!matched)return null
 return 'Совпадают название или вариант написания, тип и известные характеристики'
}
export function catalogCompleteness(p:ReviewBeer){
 return [p.name,p.brewery,p.country,p.style,p.abv!=null?String(p.abv):null].filter(Boolean).length
}
export function findDuplicateCandidates(rows:ReviewBeer[]){
 const groups=new Map<string,ReviewBeer[]>(),result:{a:string,b:string,reason:string,preferred:string|null}[]=[],seen=new Set<string>()
 for(const r of rows)for(const k of distinctiveNames(r)){;if(k.length<6)continue
  const prev=groups.get(k)||[]
  for(const p of prev){
   const pair=[p.id,r.id].sort().join('|');if(seen.has(pair))continue
   const reason=duplicateEvidence(p,r);if(!reason)continue
   seen.add(pair);const d=catalogCompleteness(p)-catalogCompleteness(r)
   result.push({a:p.id,b:r.id,reason,preferred:d>0?p.id:d<0?r.id:null})
  }
  prev.push(r);groups.set(k,prev)
 }
 return result
}
