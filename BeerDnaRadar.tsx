import React from 'react'
import type {stylePortrait} from './beerDna'
type Portrait=ReturnType<typeof stylePortrait>
const center=[160,135],radius=100
const point=(index:number,r:number)=>[center[0]+Math.cos(-Math.PI/2+2*Math.PI*index/5)*r,center[1]+Math.sin(-Math.PI/2+2*Math.PI*index/5)*r]
const coord=(i:number,r:number)=>point(i,r).map(n=>n.toFixed(2)).join(',')
const vertices=(r:number)=>Array.from({length:5},(_,i)=>coord(i,r)).join(' ')
const anchor=[
 {x:160,y:16,align:'middle',lines:['IPA']},
 {x:306,y:69,align:'end',lines:['Лагеры']},
 {x:264,y:230,align:'middle',lines:['Стауты','и портеры']},
 {x:56,y:230,align:'middle',lines:['Сауры']},
 {x:12,y:59,align:'start',lines:['Эли и','пшеничное']}
] as const
const format=(n:number)=>n.toFixed(1).replace('.',',')
export function BeerDnaRadar({portrait}:{portrait:Portrait}){
 const id=React.useId().replace(/[^a-zA-Z0-9_-]/g,'')
 const ds=portrait.directions,complete=ds.every(d=>d.average!==null)
 const scale=(i:number)=>radius*(ds[i].average??0)/10
 const label=ds.map(d=>d.label+': '+(d.average===null?'мало данных':format(d.average)+' из 10, '+d.n+' сортов')).join('; ')
 return <svg className="dna-radar" viewBox="0 0 320 269" role="img" aria-label={'Пентаграмма вкусовых предпочтений. '+label}>
  <defs><radialGradient id={id+'halo'}><stop stopColor="#ffbd50" stopOpacity=".15"/><stop offset="1" stopColor="#ffbd50" stopOpacity="0"/></radialGradient>
   <linearGradient id={id+'fill'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffd889" stopOpacity=".46"/><stop offset="1" stopColor="#ffaf37" stopOpacity=".15"/></linearGradient></defs>
  <circle cx={center[0]} cy={center[1]} r="115" fill={'url(#'+id+'halo)'}/>
  {[10,8,6,4,2].map(n=><polygon key={n} points={vertices(radius*n/10)} fill={n===10?'#ffffff03':'none'} stroke={n===10?'#967348':'#ffffff16'} strokeWidth={n===10?1.2:1}/>)}
  <polygon points={[0,2,4,1,3].map(i=>coord(i,radius)).join(' ')} fill="none" stroke="#c39a5b70" strokeWidth="1" strokeDasharray="3 5"/>
  {ds.map((d,i)=><line key={d.id} x1={center[0]} y1={center[1]} x2={point(i,radius)[0]} y2={point(i,radius)[1]} stroke="#ffffff14"/>)}
  {complete&&<polygon className="dna-radar-area" points={ds.map((_,i)=>coord(i,scale(i))).join(' ')} fill={'url(#'+id+'fill)'} stroke="#ffca6c" strokeWidth="2.2" strokeLinejoin="round"/>}
  {!complete&&ds.map((d,i)=>{
   const j=(i+1)%5
   if(d.average===null||ds[j].average===null)return null
   return <line key={d.id} x1={point(i,scale(i))[0]} y1={point(i,scale(i))[1]} x2={point(j,scale(j))[0]} y2={point(j,scale(j))[1]} stroke="#ffca6c" strokeWidth="2.2" strokeLinecap="round"/>
  })}
  {ds.map((d,i)=>d.average!==null&&<g key={d.id}><circle cx={point(i,scale(i))[0]} cy={point(i,scale(i))[1]} r="6" fill="#ffc35d" opacity=".22"/><circle data-axis={d.id} cx={point(i,scale(i))[0]} cy={point(i,scale(i))[1]} r="3.6" stroke="#ffefd0" strokeWidth="1.2" fill="#ffbd50"/></g>)}
  <circle cx={center[0]} cy={center[1]} r="2" fill="#e9c17d"/>
  {ds.map((d,i)=><g key={d.id} textAnchor={anchor[i].align}>
   {anchor[i].lines.map((l,j)=><text key={j} x={anchor[i].x} y={anchor[i].y+j*12} fontSize="11.4" fontWeight="600" fill="#e8dfd1">{l}</text>)}
   <text x={anchor[i].x} y={anchor[i].y+anchor[i].lines.length*12+3} fontSize="13" fontWeight="700" fill={d.average===null?'#8f867b':'#ffcc78'}>{d.average===null?'—':format(d.average)+(d.stable?'':'*')}</text>
  </g>)}
 </svg>
}
