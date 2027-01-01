import aliases from './styleAliases'
export const dictionaryVersion='2027-01-01.1'
export const flavors={malty:'Солодовое',grainy:'Зерновое / хлебное',hoppy:'Хмелевое',herbal:'Травянистое',citrus:'Цитрусовое',tropical:'Тропическое',fruity:'Фруктовое',berry:'Ягодное',caramel:'Карамельное',roasted:'Жареное',coffee_chocolate:'Кофе / шоколад',spicy:'Пряное',yeasty:'Дрожжевое',sour:'Кислое',sweet:'Сладкое',bitter:'Горькое',dry:'Сухое',creamy:'Сливочное'}
const key=(s:string)=>s.normalize('NFC').toLowerCase().replaceAll('ё','е').replace(/[–—]/g,'-').replace(/\s+/g,' ').trim()
const dict=new Map<string,(string|null)[]>()
for(const [name,value] of Object.entries(aliases)){
 const old=dict.get(key(name))
 if(old&&JSON.stringify(old)!==JSON.stringify(value))throw Error('Alias conflict '+name)
 dict.set(key(name),value)
}
export function derive(style:string,name='',type='alcoholic'){
 const beer=['alcoholic','nonalcoholic'].includes(type)
 const [style_family,style_subtype]=beer?dict.get(key(style))??[null,null]:[null,null]
 const words=new Set(beer?key(style+' '+name).split(/[^а-яa-z]+/):[])
 const conflicts:string[]=[]
 function pick(field:string,variants:Record<string,string>){
  const found=Object.keys(variants).filter(k=>variants[k].split(' ').some(w=>words.has(w)))
  if(found.length>1)conflicts.push(field)
  return found.length===1?found[0]:null
 }
 const color=pick('color',{pale:'светлое светлый',dark:'темное темный dark',amber:'янтарное янтарный amber'})
 const filtration=pick('filtration',{filtered:'фильтрованное фильтрованный',unfiltered:'нефильтрованное нефильтрованный'})
 const pasteurization=pick('pasteurization',{pasteurized:'пастеризованное пастеризованный',unpasteurized:'непастеризованное непастеризованный'})
 return {style_family,style_subtype,color,filtration,pasteurization,conflicts,status:conflicts.length?'conflict':style_family?'mapped':'unknown'}
}
export const labels:Record<string,string>={
 lager:'Лагер',ipa:'IPA',pale_ale:'Светлый эль',strong_ale:'Крепкий эль',sour:'Кислое пиво',wheat:'Пшеничное',belgian:'Бельгийский эль',stout_porter:'Стаут и портер',other_beer:'Другие стили',
 american_ipa:'Американский IPA',neipa:'NEIPA',dipa:'Двойной IPA',fruited_sour:'Фруктовый саур',tomato_sour:'Томатный саур',gose:'Гозе',stout:'Стаут',porter:'Портер',helles:'Хеллес',pilsner:'Пилснер',witbier:'Витбир',weissbier:'Вайсбир',russian_imperial:'Русский имперский стаут',
 pale:'Светлое',dark:'Тёмное',amber:'Янтарное',filtered:'Фильтрованное',unfiltered:'Нефильтрованное',pasteurized:'Пастеризованное',unpasteurized:'Непастеризованное',top:'Верховое',bottom:'Низовое',mixed:'Смешанное',spontaneous:'Спонтанное',
 bitterness:'Горечь',sweetness:'Сладость',acidity:'Кислотность',body:'Полнота тела'
}
export type Facts={
 style_family?:string|null,style_subtype?:string|null,color?:string|null,filtration?:string|null,pasteurization?:string|null,fermentation?:string|null,
 flavor_tags?:(keyof typeof flavors)[],sensory?:Record<string,number>,ibu?:number,original_gravity_sg?:number,original_extract_plato?:number,ebc?:number,srm?:number,ingredients?:string,
 source?:'label'|'producer',checked_at?:string,short_brewery?:string
}
export const axes=['bitterness','sweetness','acidity','body']
export const level=['','Низкая','Средняя','Высокая']
