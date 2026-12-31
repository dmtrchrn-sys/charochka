import React from 'react'

// Ignore uniform margins only when the perimeter looks like a studio backdrop.
function isolate(img:HTMLImageElement,canvas:HTMLCanvasElement){
 const scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight))
 const w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale)
 if(Math.min(w,h)<24)return false
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 if(!ctx)return false
 ctx.drawImage(img,0,0,w,h)
 const pixels=ctx.getImageData(0,0,w,h),d=pixels.data
 const transparent=d[3]<16
 if(!transparent&&(Math.max(d[0],d[1],d[2])-Math.min(d[0],d[1],d[2])>14||d[0]<215))return false
 const match=(k:number)=>transparent?d[k+3]<16:Math.max(Math.abs(d[k]-d[0]),Math.abs(d[k+1]-d[1]),Math.abs(d[k+2]-d[2]))<18
 let edges=0
 for(let x=0;x<w;x++)edges+=Number(match(4*x))+Number(match(4*((h-1)*w+x)))
 for(let y=0;y<h;y++)edges+=Number(match(4*y*w))+Number(match(4*(y*w+w-1)))
 if(edges<1.85*(w+h))return false
 const queue=new Int32Array(w*h),seen=new Uint8Array(w*h)
 let start=0,end=0
 function add(n:number){if(!seen[n]&&match(n*4)){queue[end++]=n;seen[n]=1}}
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}
 for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 while(start<end){
  const n=queue[start++]
  if(n%w)add(n-1)
  if(n%w<w-1)add(n+1)
  if(n>=w)add(n-w)
  if(n<w*(h-1))add(n+w)
 }
 let left=w,right=0,top=h,bottom=0
 for(let n=0;n<w*h;n++){
  if(seen[n]){d[4*n+3]=0;continue}
  const x=n%w,y=Math.floor(n/w)
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
 }
 if(right-left<w*.07||bottom-top<h*.25||end>w*h*.97)return false
 canvas.width=right-left+1;canvas.height=bottom-top+1
 ctx.putImageData(pixels,-left,-top)
 return true
}
export function ProductImage({src,alt,onError}:{src:string,alt:string,onError:()=>void}){
 const canvas=React.useRef<HTMLCanvasElement>(null)
 const [plain,fallback]=React.useState(false),[cut,show]=React.useState(false)
 return <><img key={src+String(plain)} decoding="async" style={cut?{display:'none'}:undefined} crossOrigin={plain?undefined:'anonymous'} src={src} alt={alt} referrerPolicy="no-referrer" loading="lazy"
 onLoad={e=>{if(!plain&&!src.startsWith('data:')&&canvas.current)try{show(isolate(e.currentTarget,canvas.current))}catch{show(false)}}}
 onError={()=>plain?onError():fallback(true)}/>
 <canvas ref={canvas} style={{display:cut?'block':'none'}} role={alt?'img':undefined} aria-label={alt||undefined}/></>
}
