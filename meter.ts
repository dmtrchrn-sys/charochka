export function dayMugs(ml:number){
 const count=Math.max(1,Math.min(10,Math.ceil(ml/500)))
 return Array.from({length:count},(_,i)=>Math.min(1,Math.max(0,(ml-500*i)/500)))
}
export const monthFill=(ml:number)=>ml>1000 ? 1 : ml>=500 ? 0.5 : ml>0 ? 0.14 : 0
export function stack(ml:number){
 const full=Math.floor(ml/500)
 return {full,partial:ml%500>0}
}

export function curve(values:number[]){
 const max=Math.max(1,...values)
 const height=(value:number)=>69-57*(value/max)
 const points=values.map((value,i)=>({x:320*(i+.5)/values.length,y:height(value)}))
 const mean=height(values.reduce((s,x)=>s+x,0)/values.length)
 // Horizontal tangents at extrema keep the entire curve inside the plot.
 const path=points.map(({x,y},i)=>{
  if(!i)return 'M'+x+' '+y
  const prev=points[i-1],mid=(x+prev.x)/2
  return 'C'+mid+' '+prev.y+' '+mid+' '+y+' '+x+' '+y
 }).join(' ')
 return {points,mean,path}
}

