const cache=new Map<string,Promise<number>>()
export function photoQuality(url:string):Promise<number>{
 if(cache.has(url))return cache.get(url)!
 const job=new Promise<number>(resolve=>{
 const img=new Image();img.crossOrigin='anonymous'
 const timeout=setTimeout(()=>resolve(0),6000)
 img.onerror=()=>{clearTimeout(timeout);resolve(0)}
 img.onload=()=>{clearTimeout(timeout);try{
 const c=document.createElement('canvas');c.width=c.height=160
 const g=c.getContext('2d');if(!g){resolve(0);return}
 g.fillStyle='white';g.fillRect(0,0,160,160);g.drawImage(img,0,0,160,160)
 const d=g.getImageData(0,0,160,160).data;let s=0
 for(let n=644;n<d.length-644;n+=4)s+=Math.abs(4*d[n]-d[n-4]-d[n+4]-d[n-640]-d[n+640])
 resolve(s/25600*Math.min(1,Math.min(img.width,img.height)/500))
 }catch{resolve(0)}}
 img.src=url
 });cache.set(url,job);return job
}
export async function choosePhoto(urls:string[]){
 const list=[...new Set(urls.filter(Boolean))];if(list.length<2)return list[0]||''
 const scores=await Promise.all(list.map(photoQuality))
 return list[scores.indexOf(Math.max(...scores))]
}
