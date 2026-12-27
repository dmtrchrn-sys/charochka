export function formatAbv(p:{abv:number|null,abv_ceiling?:boolean}){
 if(p.abv==null)return 'Не указана'
 return (p.abv_ceiling?'до ':'')+Number(p.abv).toLocaleString('ru-RU')+'%'
}
