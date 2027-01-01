import {useEffect,useState} from 'react'
import type {Facts} from './beerCharacteristics'

export type Projection='profile'|'detail'
export const profileFields='beer_id,schema_version,style_family,style_subtype,color,fermentation,filtration,pasteurization,flavor_tags,sensory,short_brewery,derived_fields'
export const detailFields=profileFields+',ibu,original_gravity_sg,original_extract_plato,ebc,srm,ingredients,source,checked_at'
export type Reader=(ids:string[],fields:string,signal:AbortSignal)=>Promise<(Facts&{beer_id:string,schema_version:number})[]>
export async function loadFacts(ids:string[],mode:Projection,read:Reader,signal:AbortSignal){
 const facts:Record<string,Facts>=Object.create(null)
 const unique=[...new Set(ids)]
 for(let i=0;i<unique.length;i+=40){
  signal.throwIfAborted()
  const chunk=unique.slice(i,i+40)
  const rows=await read(chunk,mode==='detail'?detailFields:profileFields,signal)
  for(const row of rows)if(row.schema_version===1&&chunk.includes(row.beer_id)){
   const available={...row} as Facts&{derived_fields?:string[]}
   for(const field of available.derived_fields||[])if(['style_family','style_subtype','color','filtration','pasteurization'].includes(field))delete available[field as keyof Facts]
   facts[row.beer_id]=available
  }
 }
 return facts
}
export function useBeerFacts(ids:string[],mode:Projection,read?:Reader){
 const key=JSON.stringify([...new Set(ids)].sort())
 const [result,set]=useState<{key:string,data?:Record<string,Facts>,failed?:boolean}>()
 useEffect(()=>{
  if(!read||key==='[]')return
  const controller=new AbortController()
  let current=true
  const timer=window.setTimeout(()=>controller.abort(),7000)
  loadFacts(JSON.parse(key),mode,read,controller.signal).then(data=>{
   if(current)set({key,data})
  }).catch(()=>{if(current)set({key,failed:true})}).finally(()=>clearTimeout(timer))
  return ()=>{current=false;clearTimeout(timer);controller.abort()}
 },[key,read,mode])
 return result?.key===key?result:undefined
}
