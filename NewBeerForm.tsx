import React,{useState} from 'react'
import {DrinkType} from './BeerControls'
import {PhotoPicker} from './PhotoPicker'
import {db,beerKey,type CatalogBeer} from './club'

type Props={
 initialName:string,initialType:string,catalog:CatalogBeer[],userId:string,
 onCancel?:()=>void,onCreated:(product:CatalogBeer)=>void,onChooseExisting:(name:string,type:string|null)=>void
}
const empty={name:'',type:'',photo:'',style:'',drink_type:'',abv:'',brewery:'',country:''}
type Fields=typeof empty

export function NewBeerForm({initialName,initialType,catalog,userId,onCancel,onCreated,onChooseExisting}:Props){
 const storageKey='charochka:new-beer:'+userId+(onCancel?':quick':':catalog')
 const [fields,setFields]=useState<Fields>(()=>{
  try{
   const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null')
   if(saved?.initialName===initialName&&saved.initialType===initialType&&saved.fields?.photo?.startsWith('data:image/jpeg;base64,/9j/')&&
    Object.keys(empty).every(k=>typeof saved.fields[k]==='string'))return saved.fields
  }catch{}
  return {...empty,name:initialName,type:initialType||'alcoholic'}
 })
 const {name,type,photo}=fields
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[warning,setWarning]=useState('')
 function forget(){try{sessionStorage.removeItem(storageKey)}catch{}}
 function change(part:Partial<Fields>){
  const next={...fields,...part}
  setFields(next);setError('');setWarning('')
  if(!next.photo){forget();return}
  try{sessionStorage.setItem(storageKey,JSON.stringify({initialName,initialType,fields:next}))}
  catch{setWarning('Черновик с фото доступен только до закрытия формы.')}
 }
 const input=(k:keyof Fields)=>({name:k,value:fields[k],onChange:(e:React.ChangeEvent<HTMLInputElement>)=>change({[k]:e.target.value})})
 const clean=name.trim().replace(/\s+/g,' ').normalize('NFC')
 const found=catalog.find(p=>beerKey(p.name,p.beer_type)===beerKey(clean,type))
 const matches=clean.length<2?[]:catalog.filter(p=>p.name.toLocaleLowerCase('ru-RU').includes(clean.toLocaleLowerCase('ru-RU'))).slice(0,5)
 function choose(p:CatalogBeer){
  if(photo&&!window.confirm('Перейти к готовой карточке? Выбранное фото к ней не добавится.'))return
  forget();onChooseExisting(p.name,p.beer_type)
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(busy)return
  if(!clean)return setError('Введите название напитка.')
  if(found){
   if(photo)return setError('Этот напиток уже есть в клубе. Проверьте название. Фото осталось в форме.')
   return choose(found)
  }
  setBusy(true);setError('')
  try{
   const {data,error}=await db.from('beer_catalog').insert({
    name:clean,beer_type:type,photo:photo||null,brewery:fields.brewery.trim()||null,country:fields.country.trim()||null,
    style:(type==='other'?fields.drink_type:fields.style).trim()||null,abv:type==='nonalcoholic'||!fields.abv?null:Number(fields.abv)
   }).select('id,name,beer_type,brewery,country,style,abv,barcode,created_at,updated_at,created_by').single()
   if(error||!data)throw error||Error()
   forget()
   onCreated({...data,photo:photo||null})
  }catch{setError('Не удалось создать карточку. Данные остались в форме. Проверьте подключение и повторите попытку.')}
  finally{setBusy(false)}
 }
 return <section className="create-beer">
  {onCancel&&<><button type="button" onClick={()=>{forget();onCancel()}} disabled={busy}>← Вернуться к записи</button>
   <h2>Новая карточка напитка</h2><p>Название обязательно. Остальные данные можно заполнить сейчас или позже. Карточка появится в общем списке клуба.</p></>}
  <form className="composer" onSubmit={submit}>
   <fieldset disabled={busy}>
    <DrinkType value={type} change={type=>change({type})} initial={fields.drink_type} onDrinkType={drink_type=>change({drink_type})}/>
    <div className="new-product-name">
     <label>Название напитка<input {...input('name')} required maxLength={90} placeholder="Например, Жигулёвское"/></label>
     <PhotoPicker mini value={photo} onPick={photo=>change({photo})} label="Фото напитка"/>
     {photo&&<button type="button" onClick={()=>change({photo:''})}>Удалить фото</button>}
    </div>
    {warning&&<p role="status">{warning}</p>}
    {matches.length>0&&<div className="beer-suggestions"><p>Похожие напитки уже есть в клубе</p>
     {matches.map(p=><button type="button" key={p.id} onClick={()=>choose(p)}>{p.name}<small>{p.beer_type==='other'?'Другое':p.beer_type==='alcoholic'?'Алкогольное':p.beer_type==='nonalcoholic'?'Б/А':'Тип не указан'}</small></button>)}
    </div>}
    {type!=='other'&&<label>Сорт<input {...input('style')} maxLength={60} placeholder="Например, лагер, IPA"/></label>}
    {type!=='nonalcoholic'&&<label>Крепость, %<input {...input('abv')} type="number" min="0" max="100" step="0.01"/></label>}
    <label>Производитель<input {...input('brewery')} maxLength={90}/></label>
    <label>Страна производства<input {...input('country')} maxLength={60}/></label>
    {error&&<p role="alert">{error}</p>}
    <button className="cta" disabled={busy}>{busy?'Сохраняем…':onCancel?'Создать карточку и продолжить':'Добавить в каталог'}</button>
   </fieldset>
  </form>
 </section>
}
