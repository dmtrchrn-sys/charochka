export const portionSizes=[330,500,1000]
export const portionCounts=[1,2,3,4,5]
export const defaultQuantity=1

export function draftQuantity(value:unknown){
 const n=Number(value)
 return portionCounts.includes(n)?n:defaultQuantity
}

// Historical entries can have arbitrary volumes and counts. Never silently change them on repeat.
export function canRepeatPortion(item:{consumed_volume_ml?:number|null,quantity?:number|null}){
 return portionSizes.includes(item.consumed_volume_ml??0)&&portionCounts.includes(item.quantity??defaultQuantity)
}
