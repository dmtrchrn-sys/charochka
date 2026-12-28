import {ProductImage} from './ProductImage'
import {choosePhoto} from './photoQuality'
import {db,beerKey,beerScores,scoreText,type Member,type Review,type Item,type CatalogBeer,type Wish,type Details,type BeerKind} from './club'
import React,{useEffect,useState as state} from 'react'
import {photos} from './catalogPhotos'
// Detail at 160 px, weighted by original resolution.
const detail={"0e8db81a-b8d3-4a41-b938-619a44cfe187":8,"7f516bdf-6709-4eb8-a52d-41bf1e8b6e06":31,"0be08f71-29a4-4eff-97f4-638eef7091d3":7,"200cb10a-fb6e-4677-9db0-1c830af80d95":32,"394f9948-a22f-4c61-a61c-3e302169f90b":8,"77ac7d7f-ec65-4988-80e2-6db4b89a0ab8":24,"28610301-6b15-4d59-a3ad-3ce2a57fb507":30,"c92f7a8a-f87d-462d-b28e-c5b1c13daea3":7,"d03533eb-4aa0-4950-9742-5e53aa60d7e2":16,"41842f9e-a58a-4250-9dc1-776b3a445ec4":36,"75d39f4a-00b2-428b-bd68-1e50f557d7b0":48,"fc6f1e4d-87c5-4b83-b9f4-fdc1ff769d9f":32,"ef32b54b-f2cf-4e29-8a16-316c4012eaa7":60,"5f195207-7bcb-4cf7-b097-81756c032e33":37,"1be08e94-0048-4c89-bebe-c70e7e231388":34,"7467f1e4-080d-43ac-9c56-fda3819f1a9c":11} as Record<string,number>
import {offerIds} from './duplicates'
function bestPhoto(id:string){
 return offerIds(id).filter(k=>photos[k]).sort((a,b)=>(detail[b]||0)-(detail[a]||0)).map(k=>photos[k])[0]
}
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
export function DrinkType({value,change,initial,locked,searchOnly}:{locked?:boolean,searchOnly?:boolean,initial?:string,value:string,change:(v:string)=>void}){
 return <><div className="filters drink-types">{[['alcoholic','Алкогольное пиво'],['nonalcoholic','Б/А пиво'],['other','Другое']].map(([id,label])=><button key={id} type="button" disabled={locked} aria-pressed={value===id} onClick={()=>change(id)}>{label}</button>)}</div>
 <input type="hidden" name="beer_type" value={value}/>
 {!searchOnly&&value==='other'&&<label>Тип напитка<input name="drink_type" defaultValue={initial} required pattern=".*\S.*" maxLength={60} placeholder="Например, лимонад"/></label>}</>
}
export async function autoPhoto(p:CatalogBeer){
 if(bestPhoto(p.id))return choosePhoto([bestPhoto(p.id),...offerIds(p.id).map(id=>photos[id])])
 if(!p.barcode||!/^\d{8,14}$/.test(p.barcode))return ''
 try{const res=await fetch('https://world.openfoodfacts.org/api/v2/product/'+p.barcode+'.json?fields=image_front_small_url',{referrerPolicy:'no-referrer'})
 const url=(await res.json()).product?.image_front_small_url
 return typeof url==='string'&&url.startsWith('https://images.openfoodfacts.org/')?url:''}catch{return ''}
}
export function BeerThumb({product}:{product?:CatalogBeer}){
 const [src,Src]=state(''),box=React.useRef<HTMLSpanElement>(null)
 useEffect(()=>{Src('');if(!product||!box.current)return;let active=true;const load=()=>product.created_by===null&&bestPhoto(product.id)?(Src(bestPhoto(product.id)),void autoPhoto(product).then(url=>{if(active&&url)Src(url)})):db.from('beer_catalog').select('photo').eq('id',product.id).maybeSingle().then(({data})=>{if(active&&data?.photo?.startsWith('data:image/jpeg;base64,/9j/'))Src(data.photo);else if(active)void autoPhoto(product).then(u=>{if(active)Src(u)})});if(!('IntersectionObserver' in window)){void load();return ()=>{active=false}}const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){observer.disconnect();void load()}},{rootMargin:'120px'});observer.observe(box.current);return ()=>{active=false;observer.disconnect()}},[product?.id])
 return <span className="beer-thumb" ref={box} aria-hidden>{src?<ProductImage key={src} src={src} alt="" onError={()=>Src('')}/>:'🍺'}</span>
}
