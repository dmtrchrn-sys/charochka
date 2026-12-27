import React from 'react'
import {Award} from 'lucide-react'

export function Badge({code}:{code:string}){
 const [failed,setFailed]=React.useState(false)
 return <span className="badge-art" aria-hidden="true">
  {failed?<Award size={22}/>:<img src={'./honor-art/'+encodeURIComponent(code)+'.svg'} width="48" height="48" alt="" decoding="async" loading="lazy" onError={()=>setFailed(true)}/>}
 </span>
}
