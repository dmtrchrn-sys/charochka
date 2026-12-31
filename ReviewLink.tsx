import React,{useState} from 'react'
import {Check,Link2} from 'lucide-react'

export function reviewFromUrl(){
 const id=new URLSearchParams(location.search).get('review')?.toLowerCase()||''
 return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)?id:''
}

// Only the review ID is shared, never other parameters, text, or an invitation.
export function ReviewLink({id}:{id:string}){
 const url=location.origin+location.pathname+'?review='+encodeURIComponent(id)
 const [result,setResult]=useState<'ready'|'copied'|'manual'>('ready')
 async function copy(){
  try{await navigator.clipboard.writeText(url);setResult('copied')}
  catch{setResult('manual')}
 }
 return <div className="review-link">
  <button type="button" onClick={copy} aria-live="polite">
   {result==='copied'?<><Check size={17}/>Скопировано</>:<><Link2 size={17}/>Скопировать ссылку</>}
  </button>
  {result==='manual'&&<input aria-label="Ссылка на обзор" readOnly value={url} ref={el=>{el?.select()}} onClick={e=>e.currentTarget.select()}/>}
 </div>
}
