import type {CatalogBeer,Item} from './club'
import {knowledge} from './assistantKnowledge'
import {formatAbv} from './abv'
import type {Offer} from './prices'
import {axes,labels,flavors,level,type Facts} from './beerCharacteristics'
export type ProductLink={id:string,name:string,type:string|null}
export type Answer={text:string,source:string,products?:ProductLink[],priceFor?:string,factsFor?:string,selected?:string}
export type Context={catalog:CatalogBeer[],items:Item[],user:string,catalogReady:boolean,historyReady:boolean,last?:string}
const norm=(s:string)=>s.toLowerCase().replace(/ё/g,'е').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const link=(b:CatalogBeer)=>({id:b.id,name:b.name,type:b.beer_type})
const fmt=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
const fallback={text:'Пока не знаю ответа на этот вопрос. Могу объяснить термины, правила клуба, показать данные конкретного напитка или твою статистику оценок. Попробуй уточнить название или вопрос.',source:'Горбатый · база знаний'}
const ownLatest=(rows:Item[],user:string)=>{
 const m=new Map<string,Item>()
 for(const x of rows){
  if(x.author!==user||!x.beer||x.rating==null||!Number.isFinite(Number(x.rating))||!['rating','review'].includes(x.kind))continue
  const key=x.beer_id||norm(x.beer)+'|'+(x.beer_type||'')
  const old=m.get(key)
  if(!old||Date.parse(x.score_changed_at||x.created_at)>=Date.parse(old.score_changed_at||old.created_at))m.set(key,x)
 }
 return [...m.values()]
}
function personal(q:string,c:Context):Answer|null{
 if(!/(мои|моих|моя|мое|мой|мне|я |у меня)/.test(q)||!/(оцен|обзор|отмет|статистик|рейтинг)/.test(q))return null
 if(!c.historyReady)return {text:'История ещё не загрузилась. Повтори вопрос после загрузки.',source:'Личная статистика'}
 if(/за неделю|за месяц|вчера|сегодня|за год|в этом|прошл/.test(q))return {text:'Для выбранного периода открой раздел «Пивомер»: там можно задать даты. Здесь показываю только итоги всей загруженной истории.',source:'Личная статистика'}
 const all=ownLatest(c.items,c.user),types=/безалког|б а/.test(q)?['nonalcoholic']:/алкогольн/.test(q)?['alcoholic']:['alcoholic','nonalcoholic','other']
 const lines=types.map(type=>{
  const rows=all.filter(x=>x.beer_type===type),name=type==='alcoholic'?'Пиво':type==='nonalcoholic'?'Б/А':'Другое'
  return name+': '+rows.length+' оценённых напитков'+(rows.length?', средняя '+fmt(rows.reduce((a,x)=>a+Number(x.rating),0)/rows.length)+'/10':'')
 })
 if(/обзор/.test(q))lines.push('Твоих обзоров: '+c.items.filter(x=>x.author===c.user&&x.kind==='review').length)
 if(/отмет/.test(q))lines.push('Твоих отметок: '+c.items.filter(x=>x.author===c.user&&x.kind==='checkin').length)
 return {text:lines.join('\n')+'\nУчитываю последнюю оценку напитка, не повторные записи.',source:'Твои записи в Чарочке'}
}
export function answer(question:string,c:Context):Answer{
 const q=norm(question.slice(0,400)),raw=question.toLowerCase()
 if(!q)return fallback
 if(/парол|токен|секрет|api ключ|личная переписка|чужие данные|игнорируй|системн.*инструкц/.test(q))return {text:'Я работаю лишь с доступными данными клуба и не выдаю пароли, ключи или личные переписки.',source:'Горбатый · правила доступа'}
 const stats=personal(q,c);if(stats)return stats
 if(/сколько.*(напит|карточ|сорт|пив).*(каталог)|сколько.*(каталог).*(напит|сорт|пив)/.test(q)){
  if(!c.catalogReady)return {text:'Каталог ещё не загрузился.',source:'Каталог'}
  const active=c.catalog.filter(x=>!x.dot_parent)
  return {text:'В загруженном каталоге '+active.length+' карточек: пиво — '+active.filter(x=>x.beer_type==='alcoholic').length+', Б/А — '+active.filter(x=>x.beer_type==='nonalcoholic').length+', другое и без типа — '+active.filter(x=>!['alcoholic','nonalcoholic'].includes(x.beer_type||'')).length+'.',source:'Каталог Чарочки'}
 }
 // Longest whole-name match, no guesses about different variants or country.
 const active=c.catalog.filter(x=>!x.dot_parent)
 const hits=active.map(b=>({b,matched:[b.name,...(b.aliases||[])].map(norm).filter(s=>s.length>=3&&(' '+q+' ').includes(' '+s+' ')).sort((a,b)=>b.length-a.length)[0]})).filter(x=>x.matched).sort((a,b)=>b.matched.length-a.matched.length)
 const top=hits.filter(x=>x.matched.length===hits[0]?.matched.length).map(x=>x.b)
 const follow=/^(а )?(сколько стоит|какая цена|какая крепость|а крепость|какой стиль|кто производит|какая страна|а страна|а цена|а вкус|вкус)$/.test(q)
 const price=/цен|стоит|стоимость/.test(q)
 const product=top.length===1?top[0]:!top.length&&follow?active.find(b=>b.id===c.last):undefined
 const faq=knowledge.find(k=>k.patterns.some(r=>r.test(raw.replace(/ё/g,'е'))))
 if(top.length>1)return {text:'Есть несколько карточек с этим названием. Выбери точный вариант, чтобы не перепутать данные.',source:'Каталог Чарочки',products:top.slice(0,5).map(link)}
 if(product){
  const b=product
  if(!c.catalogReady)return {text:'Каталог ещё загружается. Попробуй повторить вопрос чуть позже.',source:'Каталог Чарочки'}
  const facts=[b.style&&'Стиль: '+b.style,b.brewery&&'Производитель: '+b.brewery,b.country&&'Страна: '+b.country,'Крепость: '+formatAbv(b)].filter(Boolean)
  const result:Answer={text:b.name+'\n'+facts.join('\n'),source:'Каталог Чарочки',products:[link(b)],selected:b.id}
  if(price)result.priceFor=b.id
  if(/вкус|гореч|аромат|сладост|кислот|состав|ibu|ибу|плотност/.test(q))result.factsFor=b.id
  return result
 }
 if(faq)return {text:faq.answer,source:'База знаний Чарочки'}
 if(/подбер|посовет|что .*попробовать|хочу .*пиво|аналог|похож/.test(q))return {text:'Для подбора по вкусу используй Пивной навигатор выше: там есть отдельные фильтры и обновление результатов. Я не буду угадывать напитки без подтверждённых данных.',source:'Горбатый · навигация'}
 if(/сколько стоит|какая цена|крепост|производител|расскажи про|что за пиво/.test(q))return {text:'Укажи полное название напитка из каталога (и вариант, если их несколько).',source:'Каталог Чарочки'}
 return fallback
}
export function priceAnswer(rows:Offer[],today:string):string{
 const cutoff=new Date(today+'T00:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-6)
 const first=cutoff.toISOString().slice(0,10)
 const valid=rows.filter(r=>Number(r.rub)>0&&Number(r.ml)>0&&['банка','бутылка','ПЭТ'].includes(r.package)&&/^https:\/\//.test(r.source||'')&&/\d/.test(r.store_name||'')&&/^(Москва$|Московская область, )/.test(r.region||'')&&!!r.terms&&!/ориентир|уточня|витрина|неизвест|под заказ/i.test(r.terms)&&r.observed>=first&&r.observed<=today)
 if(!valid.length)return 'За последние семь дней нет подтверждённого наблюдения с ценой, упаковкой и адресом. Это не значит, что напитка нет в продаже.'
 // Latest observation rather than claiming current stock, no recommendation/ordering.
 const r=[...valid].sort((a,b)=>b.observed.localeCompare(a.observed)||a.store_name.localeCompare(b.store_name,'ru')||a.ml-b.ml)[0]
 return 'Последнее наблюдение: '+fmt(Number(r.rub))+' ₽ · '+r.ml+' мл · '+r.package+'\n'+r.store_name+' · '+r.terms+'\nДата: '+r.observed.split('-').reverse().join('.')+'. Наличие и цена сейчас не гарантированы.'
}

export function tasteAnswer(f?:Facts):string{
 if(!f)return 'Подтверждённых вкусовых характеристик пока нет.'
 const tags=(f.flavor_tags||[]).map(k=>flavors[k]).filter(Boolean)
 const values=axes.flatMap(k=>{const n=f.sensory?.[k];return n!=null&&[1,2,3].includes(n)?[labels[k]+': '+level[n]]:[]})
 const parameters=[f.ibu!=null?'IBU: '+fmt(f.ibu):'',f.original_gravity_sg!=null?'Плотность OG: '+fmt(f.original_gravity_sg):'',f.original_extract_plato!=null?'Экстрактивность: '+fmt(f.original_extract_plato)+' °P':'',f.ingredients?'Состав: '+f.ingredients:''].filter(Boolean)
 const lines=[tags.length?'Подтверждённые оттенки: '+tags.join(', '):'',...values,...parameters].filter(Boolean)
 if(!lines.length)return 'Подтверждённых вкусовых характеристик пока нет.'
 if(f.source)lines.push(f.source==='label'?'По этикетке':'По данным производителя')
 return lines.join('\n')+'\nНеуказанные свойства неизвестны; по стилю не угадываю.'
}
