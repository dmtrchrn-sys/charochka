import {personalScores} from './personalScores'
import {formatAbv} from './abv'
import {db,beerKey,beerScores,scoreText,type Member,type Review,type Item,type CatalogBeer,type Wish,type Details,type BeerKind} from './club'
import {DrinkType,BeerThumb,compressPhoto,autoPhoto} from './BeerControls'
import React,{useState as state,useEffect} from 'react'
import {Camera,ArrowRight} from 'lucide-react'
import {searchProduct} from './search'
export function Catalog({cache,id,wishes,category,Category,list,members,select,catalog,refresh,query,Q,recent,Recent}:{cache:React.MutableRefObject<any>,id:string,wishes:Wish[],category:string,Category:(v:string)=>void,query:string,Q:(v:string)=>void,recent:boolean,Recent:(v:boolean)=>void,list:Item[],members:Member[],select:(key:string,type?:string|null)=>void,catalog:CatalogBeer[],refresh:()=>Promise<void>}){
 const saved=cache.current
 React.useLayoutEffect(()=>{if(saved){window.scrollTo(0,saved.top);cache.current=null}},[])
 const [newType,NewType]=state(category)
 const [expanded,Expand]=state<boolean>(saved?.expanded??false),[limit,Limit]=state<number>(saved?.limit??24)
 const empty={country:'',style:'',brewery:'',min:'',max:'',rating:'',mode:'',sort:'',maxPrice:'',priced:'',area:''}
 const [filters,Filters]=state<typeof empty>(saved?.filters??empty)
 const count=Object.values(filters).filter(Boolean).length
 const reset=()=>{Filters(empty);Limit(24)}
 const options=(key:'country'|'style'|'brewery')=>Array.from(new Set(catalog.filter(p=>p.beer_type===category).map(p=>p[key]).filter((v):v is string=>!!v))).sort((a,b)=>a.localeCompare(b,'ru'))
 const change=(key:keyof typeof empty,v:string)=>{Filters({...filters,[key]:v});Expand(true);Limit(24)}
 const [adding,A]=state(false),[error,E]=state(''),[saving,B]=state(false),[photo,Photo]=state(''),[reading,Reading]=state(false),[newName,NewName]=state('')
 async function photoFile(e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;Reading(true);E('');try{Photo(await compressPhoto(file))}catch{E('Не удалось обработать фото. Выберите другое изображение.')}finally{Reading(false);e.target.value=''}}
 async function createBeer(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim();const get=(k:string)=>String(f.get(k)||'').trim()||null;const abv=get('abv');if(!name)return;B(true);E('');const {error}=await db.from('beer_catalog').insert({name,brewery:get('brewery'),country:get('country'),style:newType==='other'?get('drink_type'):get('style'),abv:abv?Number(abv.replace(',','.')):null,beer_type:get('beer_type'),photo:photo||null});if(error)E('Не удалось сохранить. Проверьте данные.');else{await refresh();Category(newType);A(false);Photo('');NewName('')}B(false)}
 const [stars,Stars]=state<string[]>(saved?.stars??[]),[pending,Pending]=state(false),[issue,Issue]=state('')
 const [prices,Prices]=state<{product:string,area:string,price:number}[]>(saved?.prices??[])
 const [compare,Compare]=state<string[]>(saved?.compare??[])
 useEffect(()=>{let live=true
 db.from('beer_stars').select('product').eq('owner',id).then(({data,error})=>{if(live){Stars((data||[]).map(x=>x.product));if(error)Issue('Не удалось загрузить избранное')}})
 db.rpc('catalog_prices').then(({data,error})=>{if(live){Prices(data||[]);if(error)Issue('Цены недоступны')}})
 return ()=>{live=false}},[id])
 async function star(product:string){
 if(pending)return
 Pending(true);Issue('')
 try{const saved=stars.includes(product)
 const r=saved?await db.from('beer_stars').delete().eq('owner',id).eq('product',product):await db.from('beer_stars').insert({product})
 if(r.error)throw r.error
 Stars(old=>saved?old.filter(x=>x!==product):[...old,product])}catch{Issue('Не удалось изменить избранное')}finally{Pending(false)}}
 const cost=new Map(prices.filter(x=>x.area===(filters.area||'Москва')).map(x=>[x.product,Number(x.price)]))
 const mine=personalScores(list,id,beerKey)
 const tried=new Set(list.filter(x=>x.author===id&&x.beer&&x.kind!=='comment').map(x=>beerKey(x.beer!,x.beer_type)))
 const wanted=new Set(wishes.map(x=>beerKey(x.name,x.beer_type)))
 const groups=new Map<string,{name:string,count:number,type:string|null,added?:string}>()
 for(const r of list){if(!r.beer||r.kind==='comment')continue
 const name=r.beer.trim().replace(/\s+/g,' '),key=beerKey(name,r.beer_type)
 if(!groups.has(key))groups.set(key,{name,count:0,type:r.beer_type||null})
 groups.get(key)!.count++
 }
 for(const item of catalog){const key=beerKey(item.name,item.beer_type);groups.set(key,{name:item.name,type:item.beer_type,added:item.created_at,count:groups.get(key)?.count||0})}
 const products=new Map(catalog.map(p=>[beerKey(p.name,p.beer_type),p])),scores=beerScores(list)
 const candidate=newName.trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU')
 const matches=candidate.length>=2?[...groups.values()].filter(x=>x.name.toLocaleLowerCase('ru-RU').includes(candidate)).slice(0,5):[]
 const beers=[...groups.entries()].filter(([key,v])=>{
 const p=products.get(key)
 if(filters.mode==='unrated'&&(!tried.has(key)||mine.has(key)))return false
 if(filters.mode==='yes'&&!tried.has(key)||filters.mode==='no'&&tried.has(key)||filters.mode==='wish'&&!wanted.has(key)||filters.mode==='star'&&(!p||!stars.includes(p.id)))return false
 if(filters.priced&&(!p||!cost.has(p.id)))return false
 if(filters.maxPrice&&(!p||(cost.get(p.id)??Infinity)>Number(filters.maxPrice)))return false
 return (!filters.country||p?.country===filters.country)&&(!filters.brewery||p?.brewery===filters.brewery)&&(!filters.style||p?.style===filters.style)&&(!filters.min||(p?.abv!=null&&(p.abv_ceiling?0:p.abv)>=Number(filters.min)))&&(!filters.max||(p?.abv!=null&&p.abv<=Number(filters.max)))&&(!filters.rating||(scores.get(key)?.average??-1)>=Number(filters.rating))&&(v.type||"alcoholic")===category&&(!recent||!!v.added)&&searchProduct(v.name,[p?.brewery,p?.style,p?.country,...p?.aliases||[]],query)
 }).sort((a,b)=>filters.sort==='price'?(cost.get(products.get(a[0])?.id||'')??Infinity)-(cost.get(products.get(b[0])?.id||'')??Infinity):filters.sort==='score'?(scores.get(b[0])?.average??-1)-(scores.get(a[0])?.average??-1):filters.sort==='pop'?b[1].count-a[1].count:recent?Date.parse(b[1].added!)-Date.parse(a[1].added!):a[1].name.localeCompare(b[1].name,'ru'))
 return <section><div className="filters drink-types">{[["alcoholic","Пиво"],["nonalcoholic","Б/А пиво"],["other","Другое"]].map(([id,label])=><button key={id} aria-pressed={category===id} onClick={()=>{Category(id);Compare([]);NewType(id);A(false);reset();Expand(true)}}>{label}</button>)}</div><label>Поиск напитка<input type="search" enterKeyHint="search" value={query} onChange={e=>{Q(e.target.value);Expand(true);Limit(24)}} placeholder="Название или пивоварня"/></label>
 {issue&&<p role="status">{issue}</p>}
 {compare.length>0&&<section className="card"><h2>Сравнение · {compare.length}/3</h2>
 {compare.map(key=>{const p=products.get(key);return p?<div className="dot-offer" key={key}><span><b>{p.name}</b><small>{[p.country,p.brewery,p.style,p.abv!=null?formatAbv(p):null,scores.has(key)?scoreText(scores.get(key)!.average):null,cost.has(p.id)?'от '+cost.get(p.id)+' ₽':null].filter(Boolean).join(' · ')}</small></span><button aria-label={'Убрать '+p.name} onClick={()=>Compare(compare.filter(v=>v!==key))}>Убрать</button></div>:null})}</section>}
 <details className="optional-beer-fields catalog-options"><summary>Фильтры {count?'· '+count:''}</summary>
 <label>Моя коллекция<select value={filters.mode} onChange={e=>change('mode',e.target.value)}><option value="">Все напитки</option><option value="yes">Уже пробовал</option><option value="unrated">Пробовал без оценки</option><option value="no">Ещё не пробовал</option><option value="wish">Хочу попробовать</option><option value="star">Избранное</option></select></label>
 <label>Сортировка<select value={filters.sort} onChange={e=>{Recent(false);change('sort',e.target.value)}}><option value="">{recent?'Сначала новые':'По названию'}</option><option value="pop">По числу записей</option>{category!=='other'&&<><option value="score">По оценке</option><option value="price">По цене за упаковку</option></>}</select></label>
 {category!=='other'&&<><label>Регион цен<select value={filters.area} onChange={e=>change('area',e.target.value)}><option value="">Москва</option><option value="Область">Московская область</option></select></label><label>Наличие цены<select value={filters.priced} onChange={e=>change('priced',e.target.value)}><option value="">Все напитки</option><option value="yes">Только с ценой</option></select></label><label>Цена упаковки до, ₽<input type="number" min="0" inputMode="decimal" value={filters.maxPrice} onChange={e=>change('maxPrice',e.target.value)}/></label><small>Минимальная из медиан по фасовкам за 30 дней</small></>}
 {([['country','Страна'],['style',category==='other'?'Тип напитка':'Стиль'],['brewery','Производитель']] as const).map(([key,label])=>{const values=options(key);return values.length?<label key={key}>{label}<select value={filters[key]} onChange={e=>change(key,e.target.value)}><option value="">Все</option>{values.map(v=><option key={v}>{v}</option>)}</select></label>:null})}
 {category!=='other'&&<div className="catalog-range">{([['min','Крепость от, %'],['max','До, %'],['rating','Оценка от']] as const).map(([k,label])=><label key={k}>{label}<input type="number" min="0" max={k==='rating'?10:100} step="0.1" inputMode="decimal" value={filters[k]} onChange={e=>change(k,e.target.value)}/></label>)}</div>}
 {filters.min&&filters.max&&+filters.min>+filters.max&&<p role="alert">Минимальная крепость выше максимальной</p>}
 <button type="button" onClick={()=>{reset();Q('');Recent(false);Expand(true)}}>Сбросить всё</button></details>
 <div className="filters"><button type="button" aria-pressed={recent} onClick={()=>{Filters({...filters,sort:''});Recent(!recent);Expand(true);Limit(24)}}>Недавно добавленные</button></div><button type="button" onClick={()=>A(!adding)}>{adding?'Закрыть':'＋ Добавить напиток в каталог'}</button>{adding&&<form className="composer" onSubmit={createBeer}><DrinkType value={newType} change={NewType}/><label>Фото<div className="upload"><label className="pick"><Camera size={18}/>{reading?'Обрабатываем…':photo?'Заменить фото':'Добавить фото'}<input type="file" accept="image/*" onChange={photoFile}/></label></div></label>{photo&&<div className="new-photo"><img src={photo} alt="Фото пива"/><button type="button" onClick={()=>Photo('')}>Удалить фото</button></div>}<label>Название пива<input name="name" required maxLength={90} value={newName} onChange={e=>NewName(e.target.value)}/></label>{matches.length>0&&<div className="beer-suggestions"><p>Похожие напитки уже есть в клубе:</p>{matches.map(x=><button type="button" key={x.name+'|'+x.type} onClick={()=>select(x.name,x.type)}>{x.name}<small>{x.type==='other'?'Другое':x.type==='alcoholic'?'Алкогольное':x.type==='nonalcoholic'?'Б/А':'Тип не указан'}</small></button>)}</div>}{newType!=="other"&&<label>Сорт<input name="style" maxLength={60} placeholder="Например, лагер, IPA"/></label>}<label>Крепкость, %<input name="abv" type="number" min="0" max="100" step="0.01"/></label><label>Производитель<input name="brewery" maxLength={90}/></label><label>Страна производства<input name="country" maxLength={60}/></label>{error&&<p role="alert">{error}</p>}<button className="cta" disabled={saving||reading}>{reading?'Обрабатываем фото…':'Добавить в каталог'}</button></form>}
 <button type="button" className="rank-row" aria-expanded={expanded} onClick={()=>Expand(!expanded)}><b>{query||count?'Найдено':'Все напитки'} · {beers.length}</b><span>{expanded?'−':'+'}</span></button>
 {expanded&&beers.slice(0,limit).map(([key,b])=>{const p=products.get(key),score=scores.get(key)
 return <div className="catalog-product" key={key}><button className="rank-row beer-row" onClick={()=>{cache.current={filters,expanded,limit,stars,prices,compare,top:window.scrollY};select(b.name,b.type)}}><BeerThumb product={p}/><span className="rank-main"><b>{b.name}</b><small>{[p?.brewery,p?.style,b.type==='other'?'Другое':b.type==='nonalcoholic'?'Б/А':b.type==='alcoholic'?'Алкогольное':'Тип не указан'].filter(Boolean).join(' · ')}</small><small>{mine.has(key)?'Моя оценка: '+scoreText(mine.get(key)!):'Записей: '+b.count}{recent&&b.added?' · '+new Date(b.added).toLocaleDateString('ru-RU'):''}</small></span>{score?<strong>{scoreText(score.average)}<small>Оценок: {score.count}</small></strong>:<ArrowRight size={18}/>}</button>{p&&<div className="product-tools">{cost.has(p.id)&&<small>{filters.area||'Москва'} · от {cost.get(p.id)} ₽</small>}<button aria-pressed={stars.includes(p.id)} disabled={pending} onClick={()=>star(p.id)}>{stars.includes(p.id)?'★ В избранном':'☆ В избранное'}</button><button aria-pressed={compare.includes(key)} disabled={compare.length>=3&&!compare.includes(key)} onClick={()=>Compare(compare.includes(key)?compare.filter(k=>k!==key):[...compare,key])}>{compare.includes(key)?'✓ В сравнении':'Сравнить'}</button></div>}</div>})}
 {expanded&&beers.length>limit&&<button type="button" className="rank-row" onClick={()=>Limit(limit+24)}>Показать ещё · осталось {beers.length-limit}</button>}
 {expanded&&!beers.length&&<p className="rank-empty">{query||count?'Ничего не найдено':'Пока нет напитков'}{(query||count>0||recent)&&<button type="button" className="rank-row" onClick={()=>{reset();Q('');Recent(false)}}>Сбросить всё</button>}</p>}</section>
}
