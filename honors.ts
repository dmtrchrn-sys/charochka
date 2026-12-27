type Award={enabled:boolean,earned_at:string|null,achievement_id:string}
export function newestEarned<T extends Award>(items:T[]){
 return items.filter(x=>x.enabled&&x.earned_at&&Number.isFinite(Date.parse(x.earned_at)))
  .sort((a,b)=>Date.parse(b.earned_at!)-Date.parse(a.earned_at!)||a.achievement_id.localeCompare(b.achievement_id))
}
