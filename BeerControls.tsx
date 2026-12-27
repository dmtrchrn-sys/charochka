import {db,beerKey,beerScores,scoreText,type Member,type Review,type Item,type CatalogBeer,type Wish,type Details,type BeerKind} from './club'
import React,{useEffect,useState as state} from 'react'
import {photos} from './catalogPhotos'
export async function compressPhoto(file:File){
 if(file.size>25*1024*1024)throw Error('Выберите фото до 25 МБ.')
 const bitmap=await createImageBitmap(file)
 try{
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!
 for(const [limit,q] of [[1280,.82],[1080,.74],[880,.68],[640,.6]]){
 const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.max(1,Math.round(bitmap.width*scale))
 canvas.height=Math.max(1,Math.round(bitmap.height*scale))
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
 const photo=canvas.toDataURL('image/jpeg',q)
 if(photo.startsWith('data:image/jpeg;base64,/9j/')&&photo.length<=400000)return photo
 }
 throw Error('Не удалось сжать фото. Выберите другое.')
 }finally{bitmap.close()}
}
export function DrinkType({value,change,initial}:{initial?:string,value:string,change:(v:string)=>void}){
 return <><div className="filters drink-types">{[['alcoholic','Алкогольное пиво'],['nonalcoholic','Б/А пиво'],['other','Другое']].map(([id,label])=><button key={id} type="button" aria-pressed={value===id} onClick={()=>change(id)}>{label}</button>)}</div>
 <input type="hidden" name="beer_type" value={value}/>
 {value==='other'&&<label>Тип напитка<input name="drink_type" defaultValue={initial} required pattern=".*\S.*" maxLength={60} placeholder="Например, лимонад"/></label>}</>
}
export async function autoPhoto(p:CatalogBeer){
 if(photos[p.id])return photos[p.id]
 if(!p.barcode||!/^\d{8,14}$/.test(p.barcode))return ''
 try{const res=await fetch('https://world.openfoodfacts.org/api/v2/product/'+p.barcode+'.json?fields=image_front_small_url',{referrerPolicy:'no-referrer'})
 const url=(await res.json()).product?.image_front_small_url
 return typeof url==='string'&&url.startsWith('https://images.openfoodfacts.org/')?url:''}catch{return ''}
}
export function BeerThumb({product}:{product?:CatalogBeer}){
 const [src,Src]=state(''),box=React.useRef<HTMLSpanElement>(null)
 useEffect(()=>{Src('');if(!product||!box.current)return;let active=true;const load=()=>product.created_by===null&&photos[product.id]?Src(photos[product.id]):db.from('beer_catalog').select('photo').eq('id',product.id).maybeSingle().then(({data})=>{if(active&&data?.photo?.startsWith('data:image/jpeg;base64,/9j/'))Src(data.photo);else if(active)void autoPhoto(product).then(u=>{if(active)Src(u)})});if(!('IntersectionObserver' in window)){void load();return ()=>{active=false}}const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){observer.disconnect();void load()}},{rootMargin:'120px'});observer.observe(box.current);return ()=>{active=false;observer.disconnect()}},[product?.id])
 return <span className="beer-thumb" ref={box} aria-hidden>{src?<img src={src} alt="" referrerPolicy="no-referrer" onError={()=>Src('')} loading="lazy"/>:'🍺'}</span>
}
