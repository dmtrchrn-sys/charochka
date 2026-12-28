type RecordItem={author:string,beer:string|null,beer_type?:string|null,kind:string,rating:number|null,created_at:string,score_changed_at?:string|null}
export function personalScores(items:RecordItem[],id:string,key:(name:string,type?:string|null)=>string){
 const scores=new Map<string,number>(),latest=new Map<string,number>()
 for(const x of items){
  if(x.author!==id||!x.beer||x.rating==null||!['rating','review'].includes(x.kind))continue
  const k=key(x.beer,x.beer_type),time=Date.parse(x.score_changed_at||x.created_at)
  if(time>(latest.get(k)??-Infinity)){scores.set(k,Number(x.rating));latest.set(k,time)}
 }
 return scores
}
