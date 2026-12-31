import React,{useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Camera,Crop,RotateCcw} from 'lucide-react'

type Size={w:number,h:number}
type View={x:number,y:number,zoom:number}
const center:View={x:.5,y:.5,zoom:1}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max))

// Use one source rectangle for both the interactive preview and the saved JPEG.
function frame(size:Size,ratio:number,view:View){
 const w=Math.min(size.w,size.h*ratio)/view.zoom,h=w/ratio
 const x=clamp(view.x*size.w-w/2,0,size.w-w)
 const y=clamp(view.y*size.h-h/2,0,size.h-h)
 return {x,y,w,h}
}
function encode(image:HTMLImageElement,rect:ReturnType<typeof frame>,avatar:boolean){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error()
 const steps=avatar?[[384,.87],[320,.8],[288,.67],[240,.58]]:[[1440,.86],[1200,.8],[1024,.72],[840,.64],[640,.55]]
 try{
  for(const [side,quality] of steps){
   const scale=Math.min(1,side/Math.max(rect.w,rect.h))
   canvas.width=Math.max(1,Math.round(rect.w*scale))
   canvas.height=Math.max(1,Math.round(rect.h*scale))
   ctx.fillStyle='#fff'
   ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(image,rect.x,rect.y,rect.w,rect.h,0,0,canvas.width,canvas.height)
   const jpeg=canvas.toDataURL('image/jpeg',quality)
   if(jpeg.startsWith('data:image/jpeg;base64,/9j/')&&jpeg.length<=(avatar?100000:400000))return jpeg
  }
  throw Error()
 }finally{canvas.width=canvas.height=0}
}

type Point={x:number,y:number}
function gesture(points:Map<number,Point>){
 const [a,b]=points.values()
 if(!b)return {...a,distance:0}
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)}
}
function CropDialog({src,avatar,close,apply}:{src:string,avatar:boolean,close:()=>void,apply:(photo:string)=>void}){
 const dialog=useRef<HTMLDialogElement>(null),image=useRef<HTMLImageElement>(null)
 const points=useRef(new Map<number,Point>())
 const [size,setSize]=useState<Size|null>(null),[error,setError]=useState('')
 const [ratio,setRatio]=useState(avatar?1:0),[view,setView]=useState(center)
 useLayoutEffect(()=>{
  const el=dialog.current!
  el.showModal()
  return ()=>el.close()
 },[])
 const aspect=ratio||(size?size.w/size.h:1)
 const rect=size&&frame(size,aspect,view)
 function adjust(target:number|((zoom:number)=>number),dx=0,dy=0,ax=.5,ay=.5){
  if(!size)return
  // Both fingers can move during one render. Keep the source point under their midpoint.
  setView(previous=>{
   const old=frame(size,aspect,previous)
   const zoom=clamp(typeof target==='number'?target:target(previous.zoom),1,5)
   const scale=previous.zoom/zoom
   const x=(old.x+old.w*(ax+(.5-ax-dx)*scale))/size.w
   const y=(old.y+old.h*(ay+(.5-ay-dy)*scale))/size.h
   const next=frame(size,aspect,{zoom,x,y})
   return {zoom,x:(next.x+next.w/2)/size.w,y:(next.y+next.h/2)/size.h}
  })
 }
 function move(e:React.PointerEvent<HTMLDivElement>){
  const active=points.current
  if(!active.has(e.pointerId))return
  const before=gesture(active)
  active.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const after=gesture(active)
  const bounds=e.currentTarget.getBoundingClientRect()
  adjust(zoom=>zoom*(before.distance?after.distance/before.distance:1),
   (after.x-before.x)/bounds.width,(after.y-before.y)/bounds.height,
   (before.x-bounds.left)/bounds.width,(before.y-bounds.top)/bounds.height)
 }
 function accept(){
  if(!rect||!image.current)return
  let jpeg:string
  try{jpeg=encode(image.current,rect,avatar)}
  catch{setError('Не удалось подготовить кадр. Попробуйте уменьшить масштаб или выбрать другое фото.');return}
  apply(jpeg)
 }
 return createPortal(<dialog ref={dialog} className="photo-crop" aria-label="Обрезать фото" onCancel={e=>{e.preventDefault();close()}}>
  <div className="crop-title"><h2>{avatar?'Пиватар':'Обрезать фото'}</h2>
   <button type="button" onClick={()=>{setView(center);setRatio(avatar?1:0)}}><RotateCcw size={16}/>Сбросить</button>
  </div>
  <p>Перемещайте фото пальцем. Для увеличения разведите два пальца или сдвиньте ползунок.</p>
  <div className={'crop-frame'+(avatar?' round':'')} style={{aspectRatio:String(aspect),width:'min(100%, '+(Math.min(1.6,aspect)*39)+'dvh)'}}
   tabIndex={0} role="group" aria-label="Положение фото. Для перемещения используйте стрелки"
   onKeyDown={e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    adjust(view.zoom,e.key==='ArrowLeft'?-.05:e.key==='ArrowRight'?.05:0,e.key==='ArrowUp'?-.05:e.key==='ArrowDown'?.05:0)
   }}
   onPointerDown={e=>{
    if(e.button!==0||points.current.size>=2)return
    e.currentTarget.setPointerCapture(e.pointerId)
    points.current.set(e.pointerId,{x:e.clientX,y:e.clientY})
   }}
   onPointerMove={move} onLostPointerCapture={e=>points.current.delete(e.pointerId)}
   onPointerUp={e=>points.current.delete(e.pointerId)} onPointerCancel={e=>points.current.delete(e.pointerId)}>
   <img ref={image} src={src} alt="Предпросмотр кадра" draggable={false}
    onLoad={e=>setSize({w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})}
    onError={()=>setError('Не удалось открыть фото. Выберите JPEG, PNG или другой поддерживаемый снимок.')}
    style={size&&rect?{width:100*size.w/rect.w+'%',height:100*size.h/rect.h+'%',left:-100*rect.x/rect.w+'%',top:-100*rect.y/rect.h+'%'}:{visibility:'hidden'}}/>
   {!size&&<span>{error?'Фото недоступно':'Загружаем…'}</span>}
  </div>
  {!avatar&&<div className="crop-formats" role="group" aria-label="Пропорции">
   {([['Оригинал',0],['3:4',.75],['1:1',1],['4:3',4/3]] as const).map(([name,r])=>
    <button type="button" key={name} aria-pressed={ratio===r} onClick={()=>{setRatio(r);setView(center)}}>{name}</button>)}
  </div>}
  <label>Масштаб <b>{Math.round(view.zoom*100)}%</b>
   <input type="range" aria-label="Масштаб" min="1" max="5" step=".01" value={view.zoom} onChange={e=>adjust(+e.target.value)}/>
  </label>
  {error&&<p role="alert">{error}</p>}
  <div className="crop-actions">
   <button type="button" onClick={close}>Отмена</button>
   <button type="button" className="cta" disabled={!size} onClick={accept}>{avatar?'Сохранить Пиватар':'Применить'}</button>
  </div>
 </dialog>,document.body)
}

type Props={value?:string|null,onPick:(photo:string)=>void,disabled?:boolean,avatar?:boolean,mini?:boolean,label:string}
export function PhotoPicker({value,onPick,disabled,avatar=false,mini=false,label}:Props){
 const [src,setSrc]=useState(''),[error,setError]=useState('')
 useLayoutEffect(()=>()=>{if(src.startsWith('blob:'))URL.revokeObjectURL(src)},[src])
 function choose(e:React.ChangeEvent<HTMLInputElement>){
  const input=e.currentTarget,file=input.files?.[0]
  if(!file)return
  setError('')
  try{
   if(!file.size||file.size>25*1024*1024){setError('Выберите непустое фото до 25 МБ.');return}
   // Keep the original alive until the dialog closes, even if the file input is cleared.
   setSrc(URL.createObjectURL(file))
  }catch{setError('Не удалось открыть фото. Попробуйте ещё раз.')}
  finally{input.value=''}
 }
 return <>
  <label className={mini?'mini-photo':avatar?'pivatar-upload':'pick'} aria-label={label}>
   {mini&&value?<img src={value} alt="Фото напитка"/>:<Camera size={19} aria-hidden="true"/>}{!mini&&label}
   <input type="file" accept="image/*" aria-label={label} disabled={disabled} onChange={choose}/>
  </label>
  {value&&<button type="button" className="recrop" disabled={disabled} onClick={()=>{setError('');setSrc(value)}}><Crop size={16}/>Обрезать</button>}
  {error&&<span role="alert" className="photo-error">{error}</span>}
  {src&&<CropDialog src={src} avatar={avatar} close={()=>setSrc('')} apply={photo=>{setSrc('');onPick(photo)}}/>}
 </>
}
