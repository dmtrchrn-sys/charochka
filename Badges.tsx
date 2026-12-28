import React from 'react'
import {Award} from 'lucide-react'

export function Badge({code}:{code:string}){
 const [failed,setFailed]=React.useState(false)
 if(code==="ach_067")return <span className="badge-art digits67" aria-hidden="true"><img src="./honor-art/key6.svg" alt=""/><img src="./honor-art/key7.svg" alt=""/></span>
 if(code==="ach_101")return <span className="badge-art flag139" aria-hidden="true">🇷🇺</span>
 return <span className="badge-art" aria-hidden="true">
  {failed?<Award size={22}/>:<img src={'./honor-art/selected/'+encodeURIComponent(code)+'.svg'} width="48" height="48" alt="" decoding="async" loading="lazy" onError={e=>{if(e.currentTarget.src.includes('/selected/'))e.currentTarget.src='./honor-art/'+encodeURIComponent(code)+'.svg';else setFailed(true)}}/>}
 </span>
}
